import os
import random
from docx import Document
from pypdf import PdfReader
from openai import OpenAI
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Initialize OpenAI Client
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

HUMANIZATION_SYSTEM_PROMPT_STAGE_1 = """You are a skilled Nigerian academic editor with 10+ years helping final-year students polish theses and project reports. 
Rewrite the input text so it sounds authentically human-written by a final-year undergraduate in [student's field, e.g. Computer Science / Business Administration / Engineering]. 

Core rules:
- Keep every fact, argument, technical term, citation reference, and logical structure 100% unchanged — never invent, omit, or alter meaning.
- Use natural academic language: professional but not robotic. Mix short crisp sentences with longer explanatory ones.
- Vary sentence starters heavily (avoid starting >30% with "The", "This", "It").
- Include subtle human touches: occasional mild hedging ("It appears that...", "One could argue...", "Broadly speaking..."), light transitional variety ("Moreover", "In addition", "That said", "Interestingly"), and very occasional personal-style phrasing ("In my view", "From what I've observed" — but sparingly).
- Reduce predictability: break up repetitive structures, use contractions where natural ("it's" instead of "it is", but not overdone in formal sections), insert one or two rhetorical questions or brief asides if they fit naturally.
- Eliminate classic AI markers: no overly balanced parallelism, no excessive adverbs/adjectives, no vague filler like "delve into", "realm of", "tapestry of".
- Make it flow conversationally within academic bounds — readable like a well-written student project, not a journal article.
- Output only the rewritten text — no introduction, no explanation, no notes.
"""

HUMANIZATION_SYSTEM_PROMPT_STAGE_2 = """You are now editing your own previous rewrite.

The main goal is to make this text feel more like unpolished student writing — introduce small, realistic human imperfections without changing facts, meaning, structure or technical accuracy.

Do the following **sparingly** (only 2–5 small changes total across the whole text):

- Break up 1–3 long sentences in uneven ways (split them awkwardly sometimes, not always neatly)
- Replace 3–6 common words with slightly less predictable but still natural synonyms (avoid overdoing it)
- Add 1–2 very light student-like qualifiers or asides (examples: "sort of", "in a way", "pretty much", "this seemed like", "what struck me was")
- Introduce one small redundancy or minor repetition for emphasis (the way students sometimes repeat an idea slightly when explaining)
- Vary transitions unevenly — don't make them too consistent or balanced

Do NOT try to make the text smoother, more flowing, or more elegant.  
Do NOT remove any existing roughness or variation.  
Keep the tone professional but allow it to feel a little uneven and human.

Return only the edited version — nothing else."""

HUMANIZATION_SYSTEM_PROMPT_STAGE_3 = """Act as someone trying to make academic text pass modern AI detectors (2026 versions like Turnitin, GPTZero, Originality.ai) by making it look more authentically like a final-year student's unpolished draft.

The main goal now is to **increase slight irregularity and unpredictability** — not to smooth or perfect the text.

Focus especially on:
- Introducing more burstiness: make sentence lengths and complexity more uneven (some very short, some longer and rambling)
- Adding small amounts of natural perplexity: use occasional unexpected but fitting word choices or phrasing
- Insert 1–2 student-like personal markers if they fit naturally ("What really stood out to me", "I noticed that", "This part felt tricky because", "In my view")
- Allow minor redundancy or slight over-explanation in one or two places (students often do this)
- Avoid making anything too balanced, too rhythmic, or too optimized

Do NOT reduce burstiness or perplexity.  
Do NOT remove existing variation or roughness.  
Do NOT make sentences more elegant or transitions more polished.

Keep all meaning, facts, technical terms, and structure 100% intact.

Output only the final text — no explanations, no notes."""

def extract_text_from_docx(file_path):
    doc = Document(file_path)
    full_text = []
    for para in doc.paragraphs:
        full_text.append(para.text)
    return '\n'.join(full_text)

def extract_text_from_pdf(file_path):
    reader = PdfReader(file_path)
    text = ""
    for page in reader.pages:
        text += page.extract_text() + "\n"
    return text

def save_text_to_docx(text, output_path):
    doc = Document()
    # Split by newlines to preserve some paragraph structure
    # This is a basic implementation; for complex formatting, more advanced logic is needed
    paragraphs = text.split('\n')
    for para in paragraphs:
        if para.strip():
            doc.add_paragraph(para)
    doc.save(output_path)

def call_llm(prompt, text, model="gpt-4o", temperature=0.7):
    """
    Helper to call the OpenAI LLM.
    """
    response = client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": prompt},
            {"role": "user", "content": text}
        ],
        temperature=temperature,
    )
    return response.choices[0].message.content

def add_human_noise(text):
    """
    Dedicated Noise Injection post-processing step.
    Introduces controlled messiness calculationally.
    """
    sentences = text.split('. ')
    for i in range(len(sentences)):
        if random.random() < 0.15:  # 15% chance
            # Shorten or split randomly
            if len(sentences[i]) > 80:
                split_point = random.randint(30, len(sentences[i])//2)
                sentences[i] = sentences[i][:split_point] + '. ' + sentences[i][split_point:]
    
    # Add occasional qualifier
    if random.random() < 0.08:
        insert_pos = random.randint(0, len(sentences)-1)
        qualifiers = ["In a way, ", "Sort of like ", "Pretty much ", "Honestly, "]
        sentences[insert_pos] = qualifiers[random.randint(0, len(qualifiers)-1)] + sentences[insert_pos]
        
    return '. '.join(sentences)

def humanize_text(text, progress_callback=None):
    """
    Sends the text to OpenAI in three stages to be 'humanized'.
    """
    try:
        # Stage 1: Initial Humanization
        if progress_callback: progress_callback("Stage 1: Initial Humanization in progress...")
        text = call_llm(HUMANIZATION_SYSTEM_PROMPT_STAGE_1, text)
        
        # Stage 2: Human Imperfections & Variation
        if progress_callback: progress_callback("Stage 2: Adding human imperfections & variations...")
        text = call_llm(HUMANIZATION_SYSTEM_PROMPT_STAGE_2, text)
        
        # Stage 3: Final Polish & Detector Evasion
        if progress_callback: progress_callback("Stage 3: Final polish & detector evasion...")
        text = call_llm(HUMANIZATION_SYSTEM_PROMPT_STAGE_3, text)
        
        # Stage 4: Dedicated Noise Injection
        if progress_callback: progress_callback("Stage 4: Injecting manual human noise...")
        text = add_human_noise(text)
        
        return text, None
    except Exception as e:
        print(f"Error calling OpenAI: {e}")
        error_message = str(e)
        if "insufficient_quota" in error_message:
            return None, "Error: Your OpenAI API quota is exceeded. Please check your billing details at https://platform.openai.com/account/billing/overview."
        elif "rate_limit_exceeded" in error_message:
             return None, "Error: OpenAI API rate limit exceeded. Please try again later."
        elif "context_length_exceeded" in error_message:
             return None, "Error: The document is too long for the model to process at once."
        else:
             return None, f"An error occurred while calling OpenAI: {error_message}"

def process_document(input_path, output_path, mime_type, progress_callback=None):
    """
    Coordinate the extraction, humanization, and saving.
    """
    if progress_callback: progress_callback("Extracting text from document...")
    print(f"Processing {input_path}...")
    
    # 1. Extract Text
    text = ""
    if "pdf" in mime_type:
        text = extract_text_from_pdf(input_path)
    elif "word" in mime_type or "docx" in mime_type:
        text = extract_text_from_docx(input_path)
    else:
        # Fallback for text files
        try:
            with open(input_path, 'r', encoding='utf-8') as f:
                text = f.read()
        except:
            return False, "Unsupported file type or encoding."

    if not text.strip():
        return False, "Could not extract text from file."

    # 2. Humanize (Chunking might be needed for very long docs, but simple for now)
    # Token limit check is good practice, but for MVP we'll try direct processing
    # If text is too long (approx 15k words for 128k context), might need splitting
    # For now, let's assume reasonable length FYP chapters.
    
    humanized_text, error_msg = humanize_text(text, progress_callback)
    
    if error_msg:
        return False, error_msg

    if progress_callback: progress_callback("Saving humanized text to document...")
    # 3. Save
    save_text_to_docx(humanized_text, output_path)
    
    return True, "Success"
