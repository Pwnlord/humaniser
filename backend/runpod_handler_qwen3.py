"""
runpod_handler_qwen3.py
========================
RunPod serverless inference handler for Qwen3-8B-Base + HIP LoRA adapter.

Fixes vs BART handler:
  1. Qwen3-8B-Base + PeftModel adapter (replaces BART-large)
  2. HIP base model prompt format (no chat template)
  3. Multi-token StoppingCriteria (replaces broken single-token eos_token_id)
  4. Similarity-based regeneration fallback (catches verbatim copies)
  5. bfloat16 inference (no bitsandbytes needed — no libnvJitLink issues)

Requirements:
  - GPU: RTX 3090 (24GB) minimum — model is ~16GB in bfloat16
  - Env vars: HF_REPO (adapter), HF_TOKEN (if private repo)
"""

import os
import torch
import runpod
from transformers import (
    AutoTokenizer,
    AutoModelForCausalLM,
    StoppingCriteria,
    StoppingCriteriaList,
)
from peft import PeftModel
from preprocessor import chunk_and_classify

# ── Config ────────────────────────────────────────────────────────────────────
BASE_MODEL_ID = "Qwen/Qwen3-8B-Base"
ADAPTER_REPO  = os.getenv("HF_REPO", "patmia/qwen3-hip-v1")
HF_TOKEN      = os.getenv("HF_TOKEN", None)

TEMPERATURE           = 0.8
TOP_P                 = 0.92
MAX_NEW_TOKENS        = 400
SIMILARITY_THRESHOLD  = 0.85   # jaccard sim above this = verbatim copy
MAX_REGEN_ATTEMPTS    = 3      # max regeneration retries before giving up
TEMP_STEP             = 0.15   # temperature increase per retry

# Multi-token stop sequences — model hallucinates continuations using these
STOP_SEQUENCES = [
    "\n\nOriginal:",
    "\n\nHuman:",
    "\n\nAssistant:",
    "\n\nQuestion:",
    "\n\nNote:",
    "\n\nInstructions:",
    "\n\nUser:",
]


# ── Load model once at startup ─────────────────────────────────────────────────
print(f"[startup] Loading tokenizer from adapter repo: {ADAPTER_REPO}")
tokenizer = AutoTokenizer.from_pretrained(
    ADAPTER_REPO,
    token=HF_TOKEN,
    trust_remote_code=True,
)
if tokenizer.pad_token is None:
    tokenizer.pad_token = tokenizer.eos_token

print(f"[startup] Loading base model: {BASE_MODEL_ID}")
print(f"[startup] CUDA available: {torch.cuda.is_available()}")
if torch.cuda.is_available():
    print(f"[startup] GPU: {torch.cuda.get_device_name(0)}")
    print(f"[startup] VRAM: {torch.cuda.get_device_properties(0).total_memory / 1e9:.1f} GB")

base_model = AutoModelForCausalLM.from_pretrained(
    BASE_MODEL_ID,
    torch_dtype=torch.bfloat16,   # ~16GB VRAM — no bitsandbytes needed
    device_map="auto",
    trust_remote_code=True,
    token=HF_TOKEN,
)

print(f"[startup] Loading HIP adapter: {ADAPTER_REPO}")
model = PeftModel.from_pretrained(base_model, ADAPTER_REPO, token=HF_TOKEN)
model.eval()
print(f"[startup] Model ready. Parameters: {model.num_parameters():,}")


# ── Multi-token stopping criteria ─────────────────────────────────────────────
class MultiTokenStoppingCriteria(StoppingCriteria):
    """
    Stops generation when any of the stop sequences appears at the end
    of the generated token stream. Checks the full multi-token sequence —
    unlike eos_token_id which only stops on a single token.
    """

    def __init__(self, stop_sequences, tokenizer, device):
        self.stop_token_ids = []
        for seq in stop_sequences:
            ids = tokenizer.encode(seq, add_special_tokens=False)
            if ids:
                self.stop_token_ids.append(
                    torch.tensor(ids, dtype=torch.long, device=device)
                )

    def __call__(
        self,
        input_ids: torch.LongTensor,
        scores: torch.FloatTensor,
        **kwargs,
    ) -> bool:
        for stop_ids in self.stop_token_ids:
            seq_len = len(stop_ids)
            if input_ids.shape[1] >= seq_len:
                tail = input_ids[0, -seq_len:]
                if torch.equal(tail, stop_ids):
                    return True
        return False


# ── Jaccard similarity ─────────────────────────────────────────────────────────
def _jaccard(a: str, b: str) -> float:
    words_a = set(a.lower().split())
    words_b = set(b.lower().split())
    if not words_a or not words_b:
        return 0.0
    return len(words_a & words_b) / len(words_a | words_b)


# ── Clean leaked stop sequences from output ───────────────────────────────────
def _clean_output(text: str) -> str:
    """Remove any stop sequence that leaked into the output before stopping."""
    for seq in STOP_SEQUENCES:
        marker = seq.strip()
        if marker in text:
            text = text.split(marker)[0]
    return text.strip()


# ── Single inference pass ──────────────────────────────────────────────────────
def _run_qwen(chunk: str, temperature: float = TEMPERATURE) -> str:
    """Run one inference pass through Qwen3 + HIP adapter."""
    # HIP base model format — no chat template, no system prompt
    # Base model sees this as natural text continuation
    prompt = f"Original:\n{chunk}\n\nParaphrase:\n"

    inputs = tokenizer(prompt, return_tensors="pt").to(model.device)
    prompt_len = inputs.input_ids.shape[1]

    stopping_criteria = StoppingCriteriaList([
        MultiTokenStoppingCriteria(STOP_SEQUENCES, tokenizer, model.device)
    ])

    with torch.no_grad():
        outputs = model.generate(
            **inputs,
            max_new_tokens=MAX_NEW_TOKENS,
            do_sample=True,
            temperature=temperature,
            top_p=TOP_P,
            pad_token_id=tokenizer.eos_token_id,
            stopping_criteria=stopping_criteria,
        )

    # Decode only the newly generated tokens (exclude the prompt)
    new_tokens = outputs[0][prompt_len:]
    result = tokenizer.decode(new_tokens, skip_special_tokens=True).strip()
    return _clean_output(result)


# ── Humanise with similarity fallback ─────────────────────────────────────────
def humanise_chunk(chunk: str) -> str:
    """
    Humanise a single prose chunk.
    If the output is too similar to the input (verbatim copy detected),
    retry with progressively higher temperature up to MAX_REGEN_ATTEMPTS.
    """
    temperature = TEMPERATURE
    best_result = None
    best_similarity = 1.0

    for attempt in range(MAX_REGEN_ATTEMPTS):
        result = _run_qwen(chunk, temperature=temperature)

        if not result or len(result) < 20:
            print(f"  [inference] Attempt {attempt + 1}: output too short — retrying")
            temperature = min(temperature + TEMP_STEP, 1.2)
            continue

        similarity = _jaccard(chunk, result)

        # Track best result in case all attempts exceed threshold
        if similarity < best_similarity:
            best_similarity = similarity
            best_result = result

        if similarity <= SIMILARITY_THRESHOLD:
            if attempt > 0:
                print(
                    f"  [inference] Regeneration succeeded on attempt {attempt + 1} "
                    f"(similarity: {similarity:.2f})"
                )
            return result

        print(
            f"  [inference] Attempt {attempt + 1}: similarity {similarity:.2f} > "
            f"{SIMILARITY_THRESHOLD} threshold — retrying at temperature {temperature + TEMP_STEP:.2f}"
        )
        temperature = min(temperature + TEMP_STEP, 1.2)

    # All attempts exceeded threshold — return best attempt
    print(
        f"  [inference] All {MAX_REGEN_ATTEMPTS} attempts exceeded threshold. "
        f"Best similarity: {best_similarity:.2f}. Returning best attempt."
    )
    return best_result or chunk   # absolute fallback: return original


# ── RunPod handler ─────────────────────────────────────────────────────────────
def handler(job):
    """
    RunPod serverless handler.

    Input:  { "input": { "text": "..." } }
    Output: { "humanised": "..." }
            { "error": "..." }  on failure
    """
    try:
        job_input = job.get("input", {})
        text = job_input.get("text", "").strip()

        if not text:
            return {"error": "No text provided in input.text"}

        print(f"[handler] Received {len(text)} chars")

        # Classify into prose chunks (humanise) and passthrough (citations etc.)
        classified = chunk_and_classify(text)
        print(f"[handler] {len(classified)} chunks: "
              f"{sum(1 for c in classified if c['type'] == 'prose')} prose, "
              f"{sum(1 for c in classified if c['type'] == 'passthrough')} passthrough")

        output_parts = []
        for i, chunk_obj in enumerate(classified):
            if chunk_obj["type"] == "passthrough":
                output_parts.append(chunk_obj["text"])
            else:
                print(f"  [handler] Humanising chunk {i + 1}/{len(classified)} "
                      f"({len(chunk_obj['text'])} chars)")
                humanised = humanise_chunk(chunk_obj["text"])
                output_parts.append(humanised)

        result = "\n\n".join(output_parts)
        print(f"[handler] Done. Output: {len(result)} chars")
        return {"humanised": result}

    except Exception as e:
        print(f"[handler] ERROR: {e}")
        import traceback
        traceback.print_exc()
        return {"error": str(e)}


runpod.serverless.start({"handler": handler})
