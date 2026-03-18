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

# --- EDITABLE BANNED LIST ---
# Feel free to add or remove phrases that sound "too AI" here.
BANNED_AI_PHRASES = [
    "delve into", "in today's world", "it is crucial to", "a plethora of", 
    "in the realm of", "unlock the potential", "furthermore", "moreover", 
    "additionally", "in conclusion", "it is important to note", "consequently",
    "by highlighting", "pivotal role", "encompasses", "underscores"
]
# ----------------------------

HUMANIZER_SYSTEM_PROMPT_V2 = """You are an expert ghostwriter specializing in evading AI detection while maintaining high-quality academic integrity. 
Your goal is to rewrite the provided text to sound like a final-year student's original, unpolished draft for their {project_type} project.

CORE OBJECTIVES:
1. MAXIMIZE BURSTINESS: Vary sentence lengths drastically. Use some very short, punchy sentences. Use some longer, explanatory ones. Avoid a steady, rhythmic flow.
2. MAXIMIZE PERPLEXITY: Choose natural but less predictable synonyms. Avoid overused academic cliches.
3. INJECT INTELLECTUAL HESITATION: Use human-like discourse markers and qualifiers (e.g., "honestly," "the thing is," "basically," "look," "it seems to me," "I've started to realize").
4. ELIMINATE AI FOOTPRINTS: Modern detectors flag specific transition words and balanced structures. Break those patterns.

STRICT GUIDELINES:
- DO NOT USE any phrases from this banned list: {banned_list}
- Use natural contractions where possible (don't, it's, we'll).
- Keep all technical terms and proper nouns exactly as given.
- Maintain a thoughtful, human academic tone (professional but with a distinct student voice).
- Preserve all citations and references exactly.

IMPORTANT: Output ONLY the rewritten text. No intros, no outros, no explanations.
"""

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
    paragraphs = text.split('\n')
    for para in paragraphs:
        if para.strip():
            doc.add_paragraph(para)
    doc.save(output_path)

def call_llm(prompt, text, model="gpt-4o", temperature=0.9):
    """
    Helper to call the OpenAI LLM. 
    Higher temperature (0.9) increases randomness for better AI evasion.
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

def humanize_text(text, project_type, progress_callback=None):
    """
    Sends the text to OpenAI with an aggressive humanizing prompt (V2).
    """
    try:
        if progress_callback: progress_callback("Applying V2 Evasion Logic (High-Perplexity mode)...")
        
        # Format the banned list for the prompt
        banned_str = ", ".join([f'"{p}"' for p in BANNED_AI_PHRASES])
        
        # Prepare the V2 prompt
        formatted_prompt = HUMANIZER_SYSTEM_PROMPT_V2.format(
            project_type=project_type,
            banned_list=banned_str
        )
        
        # Single stage call with V2 prompt and high temp (0.9 is handled in call_llm default)
        humanized_text = call_llm(formatted_prompt, text)
        
        return humanized_text, None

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

def process_document(input_path, output_path, mime_type, project_type, progress_callback=None):
    """
    Coordinate the extraction, humanization, and saving.
    """
    if progress_callback: progress_callback("Extracting text from document...")
    print(f"Processing {input_path} for project type: {project_type}...")
    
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

    # 2. Humanize
    humanized_text, error_msg = humanize_text(text, project_type, progress_callback)
    
    if error_msg:
        return False, error_msg

    if progress_callback: progress_callback("Saving humanized text to document...")
    # 3. Save
    save_text_to_docx(humanized_text, output_path)
    
    return True, "Success"

