"""
preprocessor.py — Text pre-processor for BART humanizer inference.

Takes raw user input (pasted text or file-extracted text) and returns
a list of (chunk, is_prose) tuples.

- Prose chunks   → sent to BART for humanisation
- Non-prose chunks → passed through unchanged (reference lists, tables, etc.)

This keeps the output document complete and prevents BART from
hallucinating on non-prose content (the failure patterns identified in eval).

Chunk size mirrors training:  50w min, 200w max (sentence-boundary splits).
Filter rules mirror filter_training_pairs_v4.py (Rules A–I + extras).
"""

import re
from typing import List, Tuple

# ---------------------------------------------------------------------------
# Constants — mirror training corpus settings
# ---------------------------------------------------------------------------
CHUNK_MIN_WORDS = 50
CHUNK_MAX_WORDS = 200

# ---------------------------------------------------------------------------
# Compiled regex patterns — all ported from filter_training_pairs_v4.py
# ---------------------------------------------------------------------------

# Rule A — section number prefix at chunk start (1.2 / 2.3. / 3.1 )
_SECTION_PREFIX = re.compile(r"^\d+\.\d+[\s\.]")

# Rule B — chapter headings (word or numeric form)
_CHAPTER_HEADING = re.compile(
    r"\bCHAPTER\s+(ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|\d+)\b",
    re.IGNORECASE,
)

# Rule C — sequential numbered list run ≥ 3  (1. text  2. text  3. text)
_NUMBERED_ITEM = re.compile(r"(?<!\d)(\d+)\.\s+\w")

# Rule D — structural thesis phrases in first 100 chars
_STRUCTURAL_PHRASES = re.compile(
    r"(background\s+(to|of)\s+the\s+study"
    r"|statement\s+of\s+the\s+problem"
    r"|scope\s+of\s+the\s+study"
    r"|research\s+questions?"
    r"|objectives?\s+of\s+(the\s+)?study"
    r"|significance\s+of\s+(the\s+)?study"
    r"|limitations?\s+of\s+(the\s+)?study"
    r"|delimitations?\s+of\s+(the\s+)?study"
    r"|justification\s+of\s+(the\s+)?study"
    r"|organisation\s+of\s+(the\s+)?(thesis|study|chapter)"
    r"|summary\s+of\s+(the\s+)?chapter"
    r"|theoretical\s+framework"
    r"|conceptual\s+framework"
    r"|literature\s+review"
    r"|table\s+of\s+contents"
    r"|list\s+of\s+(tables|figures|abbreviations))",
    re.IGNORECASE,
)

# Rule E — trailing artifact labels anywhere in text
_TRAILING_ARTIFACTS = re.compile(
    r"(keywords?\s*:"
    r"|word\s*count\s*:"
    r"|plate\s+\d+\.\d+"
    r"|figure\s+\d+\.\d+"
    r"|table\s+\d+\.\d+)",
    re.IGNORECASE,
)

# Rule F — reference list entry at line start: "Baker, J. A.,"
_CITATION_ENTRY = re.compile(
    r"^[A-Z][a-z]+,\s+[A-Z]\.",
    re.MULTILINE,
)

# Rule G — step-list: "Step 1: ... Step 2:" (≥ 2 steps)
_STEP_ITEM = re.compile(r"\bStep\s+(\d+)\s*:", re.IGNORECASE)

# Rule H — acknowledgement voice
_ACK_PHRASES = re.compile(
    r"(i\s+thank|i\s+am\s+grateful|i\s+give\s+thanks|almighty\s+god"
    r"|my\s+sincere\s+gratitude|i\s+wish\s+to\s+acknowledge"
    r"|to\s+my\s+(beloved|dear)\s+(parents|mother|father|family)"
    r"|i\s+owe\s+a\s+debt\s+of\s+gratitude)",
    re.IGNORECASE,
)

# Rule I — embedded mid-text subheading after sentence-final punctuation
_EMBEDDED_SUBHEAD = re.compile(
    r"(?<=[.!?])\s+\d+\.\d+[\s\.][A-Z][a-z]"
    r"|\n\d+\.\d+[\s\.][A-Z][a-z]"
)

# Extra — column artifact (DSpace multi-column bleed: single letters spaced out)
_COLUMN_ARTIFACT = re.compile(r"(?:^|\s)([A-Z]\s){4,}", re.MULTILINE)

# Extra — math / LaTeX
_MATH_LATEX = re.compile(
    r"(\$[^$]+\$"          # inline LaTeX $...$
    r"|\\[a-zA-Z]+\{"      # LaTeX commands \frac{
    r"|=\s*[\d\.]+\s*[+\-*/]"  # equations: = 3.2 +
    r"|∑|∫|√|≥|≤|≠|∞)",
)

# Extra — code block indicators
_CODE_BLOCK = re.compile(
    r"(def\s+\w+\s*\(|import\s+\w+|for\s+\w+\s+in\s+|if\s+\w+\s*==|print\s*\("
    r"|#include|<\?php|\bvar\s+\w+\s*=|\bfunction\s+\w+\s*\()",
    re.IGNORECASE,
)

# Extra — data table indicators (repeated pipe chars or tab-separated numbers)
_TABLE_PATTERN = re.compile(
    r"(\|.*\|.*\|"          # markdown table row
    r"|\t[\d\.]+\t[\d\.]+"  # tab-separated numbers
    r"|^\s*[\d\.]+\s{2,}[\d\.]+\s{2,}[\d\.])",  # columnar numbers
    re.MULTILINE,
)

# Extra — high-density acronym / abbreviation lists
_ACRONYM_DENSITY = re.compile(r"\b[A-Z]{2,6}\b")

# ---------------------------------------------------------------------------
# Individual rule checkers
# ---------------------------------------------------------------------------

def _has_sequential_numbered_list(text: str, threshold: int = 3) -> bool:
    """Rule C — finds longest run of sequential 1. 2. 3. items."""
    matches = _NUMBERED_ITEM.findall(text)
    if len(matches) < threshold:
        return False
    nums = [int(m) for m in matches]
    max_run = run = 1
    for i in range(1, len(nums)):
        if nums[i] == nums[i - 1] + 1:
            run += 1
            max_run = max(max_run, run)
        else:
            run = 1
    return max_run >= threshold


def _has_step_list(text: str, threshold: int = 2) -> bool:
    """Rule G — Step 1: Step 2: pattern."""
    matches = _STEP_ITEM.findall(text)
    if len(matches) < threshold:
        return False
    nums = [int(m) for m in matches]
    for i in range(1, len(nums)):
        if nums[i] == nums[i - 1] + 1:
            return True
    return False


def _has_high_acronym_density(text: str, threshold: float = 0.25) -> bool:
    """Extra — chunk is mostly acronyms (e.g. NIESV, NIAV, IFMA explosion)."""
    words = text.split()
    if not words:
        return False
    acronyms = _ACRONYM_DENSITY.findall(text)
    return len(acronyms) / len(words) > threshold


def is_non_prose(text: str) -> Tuple[bool, str]:
    """
    Returns (True, reason) if the chunk should NOT be sent to BART.
    Returns (False, '') if the chunk is clean prose.
    """
    stripped = text.strip()
    opening = stripped[:100]

    # Rule A — section number prefix
    if _SECTION_PREFIX.match(stripped):
        return True, "section_prefix"

    # Rule B — chapter heading
    if _CHAPTER_HEADING.search(stripped):
        return True, "chapter_heading"

    # Rule C — numbered list
    if _has_sequential_numbered_list(stripped):
        return True, "numbered_list"

    # Rule D — structural phrase in opening
    if _STRUCTURAL_PHRASES.search(opening):
        return True, "structural_phrase"

    # Rule E — trailing artifact labels
    if _TRAILING_ARTIFACTS.search(stripped):
        return True, "trailing_artifact"

    # Rule F — citation / reference entry
    if _CITATION_ENTRY.search(stripped):
        return True, "citation_entry"

    # Rule G — step list
    if _has_step_list(stripped):
        return True, "step_list"

    # Rule H — acknowledgement voice
    if _ACK_PHRASES.search(stripped):
        return True, "acknowledgement"

    # Rule I — embedded mid-text subheading
    if _EMBEDDED_SUBHEAD.search(stripped):
        return True, "embedded_subheading"

    # Extra — column artifacts
    if _COLUMN_ARTIFACT.search(stripped):
        return True, "column_artifact"

    # Extra — math / LaTeX
    if _MATH_LATEX.search(stripped):
        return True, "math_latex"

    # Extra — code
    if _CODE_BLOCK.search(stripped):
        return True, "code_block"

    # Extra — data table
    if _TABLE_PATTERN.search(stripped):
        return True, "data_table"

    # Extra — acronym explosion
    if _has_high_acronym_density(stripped):
        return True, "acronym_density"

    return False, ""


# ---------------------------------------------------------------------------
# Sentence-boundary splitter
# ---------------------------------------------------------------------------

# Sentence-end pattern — same relaxed logic used in clean_corpus_v4
_SENT_END = re.compile(r"(?<=[.!?])\s+(?=[A-Z])")


def _split_sentences(text: str) -> List[str]:
    """Split text into sentences. Falls back to word chunks if needed."""
    sentences = _SENT_END.split(text.strip())
    return [s.strip() for s in sentences if s.strip()]


def _split_into_chunks(text: str) -> List[str]:
    """
    Split text into chunks of CHUNK_MIN_WORDS–CHUNK_MAX_WORDS words,
    respecting sentence boundaries where possible.

    Strategy:
    1. Split into sentences
    2. Accumulate sentences until approaching CHUNK_MAX_WORDS
    3. If a single sentence exceeds CHUNK_MAX_WORDS, hard-split by words
    """
    sentences = _split_sentences(text)
    chunks: List[str] = []
    current: List[str] = []
    current_words = 0

    for sent in sentences:
        sent_words = len(sent.split())

        # Single sentence larger than ceiling — hard split
        if sent_words > CHUNK_MAX_WORDS:
            # Flush current buffer first
            if current:
                chunks.append(" ".join(current))
                current = []
                current_words = 0
            # Hard split the oversized sentence
            words = sent.split()
            for i in range(0, len(words), CHUNK_MAX_WORDS):
                chunks.append(" ".join(words[i : i + CHUNK_MAX_WORDS]))
            continue

        # Adding this sentence would exceed ceiling — flush and start new chunk
        if current_words + sent_words > CHUNK_MAX_WORDS:
            if current:
                chunks.append(" ".join(current))
            current = [sent]
            current_words = sent_words
        else:
            current.append(sent)
            current_words += sent_words

    # Flush remaining
    if current:
        chunks.append(" ".join(current))

    # Merge chunks below minimum back into neighbours
    merged: List[str] = []
    for chunk in chunks:
        if len(chunk.split()) < CHUNK_MIN_WORDS and merged:
            merged[-1] = merged[-1] + " " + chunk
        else:
            merged.append(chunk)

    return [c.strip() for c in merged if c.strip()]


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def chunk_and_classify(text: str) -> List[Tuple[str, bool]]:
    """
    Split input text into chunks and classify each as prose or non-prose.

    Returns a list of (chunk_text, is_prose) tuples in original order.
    Callers should:
      - Send is_prose=True chunks to BART
      - Pass is_prose=False chunks through unchanged
      - Reassemble in order to produce the final output
    """
    # Normalise whitespace first (mirrors clean_corpus normalisation)
    normalised = " ".join(text.replace("\n", " ").split())

    # But preserve paragraph breaks — split on double newline first,
    # then process each paragraph independently so references sections
    # stay together as non-prose blocks rather than being merged into prose
    paragraphs = re.split(r"\n{2,}", text.strip())

    result: List[Tuple[str, bool]] = []

    for para in paragraphs:
        para = para.strip()
        if not para:
            continue

        # Normalise within paragraph
        para_clean = " ".join(para.replace("\n", " ").split())

        # Check the whole paragraph first — if it's non-prose as a unit,
        # keep it as one block and skip chunking
        non_prose, reason = is_non_prose(para_clean)
        if non_prose:
            result.append((para_clean, False))
            continue

        # Paragraph is (probably) prose — chunk it
        chunks = _split_into_chunks(para_clean)
        for chunk in chunks:
            non_prose_chunk, _ = is_non_prose(chunk)
            result.append((chunk, not non_prose_chunk))

    return result
