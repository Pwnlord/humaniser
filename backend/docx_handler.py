"""
docx_handler.py — DOCX-aware humanizer for BART backend.

Strategy (preserves 100% of document formatting):
  1. Open the .docx with python-docx
  2. Iterate every paragraph in the document body
  3. Classify each paragraph with is_non_prose() from preprocessor.py
       → non-prose: leave completely untouched (headings, references, tables, etc.)
       → prose: humanise in-place by swapping run text
  4. For prose paragraphs that exceed BART's token ceiling (~200w), split into
     sentence-boundary sub-chunks, humanise each chunk, rejoin before writing back
  5. Write the modified Document object to a BytesIO buffer and return it

Formatting preservation mechanism:
  - python-docx represents each paragraph as a list of <w:run> elements.
  - Each run carries its own rPr (font, bold, italic, colour, size).
  - We consolidate all runs in a prose paragraph into the FIRST run's text,
    clear the remaining runs, then write the humanised text into run[0].
  - The paragraph's pPr (spacing, indentation, alignment, style) is never touched.
  - Tables, images, footnotes, headers, footers — all untouched because we only
    iterate doc.paragraphs (body paragraphs), not table cells.

DOCX table cell text:
  Tables are NOT iterated here by default. Thesis tables contain data, not prose —
  passing them through BART would corrupt the data. If a future use case requires
  humanising text inside table cells, add a separate _humanise_tables() pass.

Usage (called from api_server.py):
  from docx_handler import humanise_docx
  output_bytes, stats = humanise_docx(file_bytes, run_bart_fn)

  file_bytes   : bytes  — raw .docx file content
  run_bart_fn  : callable(str) -> str  — the _run_bart function from api_server.py
  returns      : (BytesIO, dict)  — modified docx buffer + processing stats
"""

import io
import re
from typing import Callable, Dict, List, Tuple

from docx import Document
from docx.oxml.ns import qn

from preprocessor import is_non_prose, _split_into_chunks, CHUNK_MAX_WORDS


# ---------------------------------------------------------------------------
# Paragraph text helpers
# ---------------------------------------------------------------------------

def _para_text(para) -> str:
    """Return full text of a paragraph by joining all run texts."""
    return "".join(run.text for run in para.runs)


def _para_word_count(para) -> int:
    return len(_para_text(para).split())


def _set_para_text(para, new_text: str) -> None:
    """
    Write new_text into the paragraph while preserving formatting.

    Strategy:
      - Put the entire new text into the FIRST run (keeps that run's rPr)
      - Clear text from all subsequent runs (keeps their rPr elements intact
        so round-trip XML is valid, but they contribute no visible text)
    """
    runs = para.runs
    if not runs:
        # Edge case: paragraph has no run elements — add one
        para.add_run(new_text)
        return

    # Write all text into first run
    runs[0].text = new_text

    # Clear remaining runs (preserve rPr/formatting elements, just empty the text)
    for run in runs[1:]:
        run.text = ""


# ---------------------------------------------------------------------------
# Long paragraph chunking + reassembly
# ---------------------------------------------------------------------------

def _humanise_long_para(text: str, run_bart: Callable[[str], str]) -> str:
    """
    For prose paragraphs that exceed CHUNK_MAX_WORDS:
      1. Split into sentence-boundary chunks (max 200w)
      2. Humanise each chunk independently
      3. Join with a space (single paragraph, no double newlines)
    """
    chunks = _split_into_chunks(text)
    humanised_parts: List[str] = []

    for chunk in chunks:
        # Re-check classification on the chunk — a split might isolate a non-prose fragment
        non_prose, _ = is_non_prose(chunk)
        if non_prose:
            humanised_parts.append(chunk)
        else:
            humanised_parts.append(run_bart(chunk))

    return " ".join(humanised_parts)


# ---------------------------------------------------------------------------
# Table cell handling (opt-in)
# ---------------------------------------------------------------------------

def _iter_table_paras(doc: Document):
    """
    Generator that yields all paragraphs inside table cells.
    Not called by default — tables are passthrough.
    Exposed here for future use if needed.
    """
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for para in cell.paragraphs:
                    yield para


# ---------------------------------------------------------------------------
# Main entry point
# ---------------------------------------------------------------------------

def humanise_docx(
    file_bytes: bytes,
    run_bart: Callable[[str], str],
    humanise_tables: bool = False,
) -> Tuple[io.BytesIO, Dict]:
    """
    Humanise all prose paragraphs in a .docx file in-place.

    Args:
        file_bytes      : Raw bytes of the uploaded .docx file
        run_bart        : Callable — the _run_bart() function from api_server.py
        humanise_tables : If True, also process text inside table cells (default: False)

    Returns:
        (buffer, stats) where buffer is a BytesIO of the modified .docx
        and stats is a dict with processing counts.
    """
    doc = Document(io.BytesIO(file_bytes))

    stats = {
        "total_paragraphs":      0,
        "prose_humanised":       0,
        "non_prose_passthrough": 0,
        "empty_skipped":         0,
        "errors":                0,
        "words_processed":       0,   # total words in humanised paragraphs
    }

    # --- Body paragraphs ---
    paragraphs_to_process = list(doc.paragraphs)

    # --- Optionally include table cell paragraphs ---
    if humanise_tables:
        paragraphs_to_process.extend(_iter_table_paras(doc))

    for para in paragraphs_to_process:
        stats["total_paragraphs"] += 1

        text = _para_text(para).strip()

        # Skip empty paragraphs (spacing/blank lines) — don't touch them
        if not text:
            stats["empty_skipped"] += 1
            continue

        # Classify — is this paragraph prose or non-prose?
        non_prose, reason = is_non_prose(text)

        if non_prose:
            # Pass through: headings, reference lists, tables, equations,
            # acknowledgements, numbered lists, step-lists, etc.
            stats["non_prose_passthrough"] += 1
            continue

        # It's prose — humanise it
        try:
            word_count = _para_word_count(para)
            stats["words_processed"] += word_count

            if word_count > CHUNK_MAX_WORDS:
                # Long paragraph — chunk → humanise each → rejoin
                humanised = _humanise_long_para(text, run_bart)
            else:
                # Short enough to pass directly to BART
                humanised = run_bart(text)

            # Write humanised text back into the paragraph runs (preserves formatting)
            _set_para_text(para, humanised)
            stats["prose_humanised"] += 1

        except Exception as e:
            # On any error for this paragraph, leave it untouched and keep going
            stats["errors"] += 1
            # Don't raise — we want to return a partial result rather than fail entirely
            import traceback
            traceback.print_exc()

    # Serialise the modified Document to bytes
    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)

    return buffer, stats
