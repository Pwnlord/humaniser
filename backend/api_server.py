"""
api_server.py — BART humanizer backend

Endpoints:
  POST /humanize        — plain text input, returns JSON with humanized_text
  POST /humanize_docx   — .docx file upload, returns .docx file download
  GET  /health          — liveness check

Flow for /humanize:
  1. preprocessor.chunk_and_classify(text)
       → list of (chunk, is_prose) in original order
  2. For each is_prose=True chunk  → BART generate()
     For each is_prose=False chunk → pass through unchanged
  3. Reassemble → return as humanized_text

Flow for /humanize_docx:
  1. Receive uploaded .docx file bytes
  2. docx_handler.humanise_docx(bytes, _run_bart)
       → iterates doc.paragraphs
       → classifies each with is_non_prose() from preprocessor
       → humanises prose paragraphs in-place (run text swap)
       → non-prose paragraphs untouched (headings, refs, tables, etc.)
  3. Return modified .docx as file download
     Filename: original_name_humanised.docx

RUNPOD SERVERLESS NOTE:
  When you deploy to a RunPod serverless pod, set env vars:
    HF_TOKEN=<your_huggingface_token>
    RUNPOD_API_KEY=<your_runpod_api_key>
    RUNPOD_ENDPOINT_ID=<your_endpoint_id>
  The endpoint logic stays identical — RunPod calls this handler directly.
"""

import io
import os
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from transformers import BartForConditionalGeneration, BartTokenizer
import torch

from preprocessor import chunk_and_classify
from docx_handler import humanise_docx

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
HF_REPO         = os.getenv("HF_REPO", "patmia/bart-humanizer-v2-epoch3")
HF_TOKEN        = os.getenv("HF_TOKEN", None)   # needed — repo is private
DEVICE          = "cuda" if torch.cuda.is_available() else "cpu"

MAX_SRC_TOKENS  = 512
MAX_TGT_TOKENS  = 512
MIN_TOKEN_RATIO = 0.75   # output floor = 75% of input token length
MIN_TOKEN_FLOOR = 50     # absolute minimum regardless of input
NUM_BEAMS       = 4
LENGTH_PENALTY  = 2.0
NO_REPEAT_NGRAM = 3

# ---------------------------------------------------------------------------
# Model load
# ---------------------------------------------------------------------------
print(f"Loading BART model from {HF_REPO} on {DEVICE}...")
try:
    tokenizer = BartTokenizer.from_pretrained(HF_REPO, token=HF_TOKEN)
    model = BartForConditionalGeneration.from_pretrained(
        HF_REPO,
        token=HF_TOKEN,
        torch_dtype=torch.float16 if DEVICE == "cuda" else torch.float32,
    ).to(DEVICE)
    model.eval()
    print("Model loaded.")
except Exception as e:
    print(f"ERROR: Could not load model: {e}")
    raise

# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------
app = FastAPI(title="BART Humanizer API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class HumanizeRequest(BaseModel):
    text: str
    project_type: str = "standard"
    max_length: int = 512

class HumanizeResponse(BaseModel):
    original_text: str
    humanized_text: str
    words_processed: int
    chunks_total: int
    chunks_humanised: int
    chunks_passthrough: int

# ---------------------------------------------------------------------------
# BART inference — single chunk (shared by both endpoints)
# ---------------------------------------------------------------------------
def _run_bart(chunk: str) -> str:
    """Run BART on a single prose chunk. Returns humanised text."""
    enc = tokenizer(
        chunk,
        return_tensors="pt",
        max_length=MAX_SRC_TOKENS,
        truncation=True,
        padding=False,
    ).to(DEVICE)

    input_token_len = enc["input_ids"].shape[1]

    # Dynamic minimum — 75% of input length, floor at MIN_TOKEN_FLOOR
    dynamic_min = max(MIN_TOKEN_FLOOR, int(input_token_len * MIN_TOKEN_RATIO))
    dynamic_min = min(dynamic_min, MAX_TGT_TOKENS - 1)

    with torch.no_grad():
        output_ids = model.generate(
            **enc,
            max_new_tokens=MAX_TGT_TOKENS,
            min_new_tokens=dynamic_min,
            num_beams=NUM_BEAMS,
            length_penalty=LENGTH_PENALTY,
            no_repeat_ngram_size=NO_REPEAT_NGRAM,
            # early_stopping omitted — defaults False
            # so length_penalty can score all beam candidates properly
        )

    return tokenizer.decode(output_ids[0], skip_special_tokens=True).strip()


# ---------------------------------------------------------------------------
# Endpoint — plain text
# ---------------------------------------------------------------------------
@app.post("/humanize", response_model=HumanizeResponse)
async def humanize_endpoint(request: HumanizeRequest):
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is empty.")

    try:
        classified = chunk_and_classify(text)

        if not classified:
            raise HTTPException(status_code=400, detail="No processable text found.")

        output_parts: list[str] = []
        chunks_humanised = 0
        chunks_passthrough = 0

        for chunk, is_prose in classified:
            if is_prose:
                output_parts.append(_run_bart(chunk))
                chunks_humanised += 1
            else:
                output_parts.append(chunk)
                chunks_passthrough += 1

        humanized_text = "\n\n".join(output_parts)
        words_processed = len(text.split())

        return HumanizeResponse(
            original_text=text,
            humanized_text=humanized_text,
            words_processed=words_processed,
            chunks_total=len(classified),
            chunks_humanised=chunks_humanised,
            chunks_passthrough=chunks_passthrough,
        )

    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# ---------------------------------------------------------------------------
# Endpoint — DOCX file upload → DOCX file download
# ---------------------------------------------------------------------------
@app.post("/humanize_docx")
async def humanize_docx_endpoint(file: UploadFile = File(...)):
    """
    Accepts a .docx upload.
    Returns the humanised .docx as a file download.

    The returned file has identical formatting to the input —
    only the text content of prose paragraphs is changed.
    """
    # Validate file type
    filename = file.filename or "document.docx"
    if not filename.lower().endswith(".docx"):
        raise HTTPException(
            status_code=400,
            detail="Only .docx files are supported. Please convert your file to .docx first."
        )

    try:
        file_bytes = await file.read()

        if len(file_bytes) == 0:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")

        # Humanise — docx_handler does all the paragraph-level work
        output_buffer, stats = humanise_docx(file_bytes, _run_bart)

        # Build download filename:  thesis.docx → thesis_humanised.docx
        base_name = filename[:-5]  # strip .docx
        download_name = f"{base_name}_humanised.docx"

        # Log stats server-side for debugging
        print(
            f"[/humanize_docx] file={filename} "
            f"total={stats['total_paragraphs']} "
            f"humanised={stats['prose_humanised']} "
            f"passthrough={stats['non_prose_passthrough']} "
            f"errors={stats['errors']}"
        )

        return StreamingResponse(
            output_buffer,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={
                "Content-Disposition": f'attachment; filename="{download_name}"',
                "X-Words-Processed": str(stats.get("words_processed", 0)),
            },
        )

    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------
@app.get("/health")
async def health():
    return {"status": "ok", "device": DEVICE, "model": HF_REPO}


# ---------------------------------------------------------------------------
# Local dev entrypoint
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
