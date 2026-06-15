# backend/runpod_handler.py
import os
import runpod
import torch
import traceback

HF_REPO  = os.getenv("HF_REPO", "patmia/bart-humanizer-v3-epoch3")
HF_TOKEN = os.getenv("HF_TOKEN", None)
DEVICE   = "cuda" if torch.cuda.is_available() else "cpu"

# ── Startup diagnostics ─────────────────────────────────────────────────────
print(f"[startup] HF_REPO={HF_REPO}")
print(f"[startup] HF_TOKEN present={bool(HF_TOKEN)}")
print(f"[startup] DEVICE={DEVICE}")
print(f"[startup] torch={torch.__version__}")

# ── Imports ──────────────────────────────────────────────────────────────────
try:
    from transformers import BartForConditionalGeneration, BartTokenizer
    print("[startup] transformers imported OK")
except Exception as e:
    print(f"[startup] FAILED to import transformers: {e}")
    traceback.print_exc()
    raise

try:
    from preprocessor import chunk_and_classify
    print("[startup] preprocessor imported OK")
except Exception as e:
    print(f"[startup] FAILED to import preprocessor: {e}")
    traceback.print_exc()
    raise

# ── Model load ───────────────────────────────────────────────────────────────
try:
    print(f"[startup] Loading tokenizer from {HF_REPO}...")
    tokenizer = BartTokenizer.from_pretrained(HF_REPO, token=HF_TOKEN)
    print("[startup] Tokenizer loaded.")

    print(f"[startup] Loading model from {HF_REPO}...")
    model = BartForConditionalGeneration.from_pretrained(
        HF_REPO,
        token=HF_TOKEN,
        torch_dtype=torch.float16 if DEVICE == "cuda" else torch.float32,
    ).to(DEVICE)
    model.eval()
    print(f"[startup] Model loaded on {DEVICE}. Ready.")

except Exception as e:
    print(f"[startup] FAILED to load model: {e}")
    traceback.print_exc()
    raise

# ── BART inference ────────────────────────────────────────────────────────────
def _run_bart(chunk: str) -> str:
    enc = tokenizer(
        chunk,
        return_tensors="pt",
        max_length=512,
        truncation=True,
    ).to(DEVICE)
    n = enc["input_ids"].shape[1]
    min_tok = min(max(50, int(n * 0.75)), 511)
    with torch.no_grad():
        out = model.generate(
            **enc,
            max_new_tokens=512,
            min_new_tokens=min_tok,
            # ── Sampling instead of beam search ──────────────────────────────
            # Beam search finds the MOST PROBABLE sequence = lowest perplexity
            # = most AI-like. Sampling introduces controlled randomness that
            # creates the perplexity spikes detectors expect in human writing.
            do_sample=True,
            temperature=0.8,        # controls randomness — 0.8 is sweet spot
            top_p=0.92,             # nucleus sampling — keeps coherence
            no_repeat_ngram_size=3, # prevent repetition loops
        )
    return tokenizer.decode(out[0], skip_special_tokens=True).strip()


# ── Handler ───────────────────────────────────────────────────────────────────
def handler(job):
    try:
        inp = job.get("input", {})
        text = inp.get("text", "").strip()

        print(f"[handler] Received job. Text length: {len(text)} chars")

        if not text:
            return {"error": "No text provided"}

        classified = chunk_and_classify(text)
        if not classified:
            return {"error": "No processable content found"}

        print(f"[handler] Chunks to process: {len(classified)}")

        parts = []
        humanised = 0
        passthrough = 0

        for i, (chunk, is_prose) in enumerate(classified):
            if is_prose:
                print(f"[handler] Humanising chunk {i+1}/{len(classified)}...")
                parts.append(_run_bart(chunk))
                humanised += 1
            else:
                parts.append(chunk)
                passthrough += 1

        result = {
            "humanized_text":     "\n\n".join(parts),
            "words_processed":    len(text.split()),
            "chunks_humanised":   humanised,
            "chunks_passthrough": passthrough,
        }

        print(f"[handler] Done. humanised={humanised} passthrough={passthrough}")
        return result

    except Exception as e:
        print(f"[handler] ERROR: {e}")
        traceback.print_exc()
        return {"error": str(e)}


# ── Start ─────────────────────────────────────────────────────────────────────
runpod.serverless.start({"handler": handler})