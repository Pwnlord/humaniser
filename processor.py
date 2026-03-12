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

HUMANIZER_SYSTEM_PROMPT = """You are an expert at transforming AI-generated text into natural, human-sounding writing. 
Rewrite the following text to sound like it was written by a final year student 
working on their {project_type} project.

Guidelines:
- Vary sentence length (some short, some long)
- Use natural contractions where appropriate (don't, it's, we'll)
- Avoid these overused AI phrases: "delve into", "in today's world", "it is crucial to", 
  "a plethora of", "in the realm of", "unlock the potential"
- Add occasional discourse markers: "honestly", "the thing is", "basically", "look"
- Keep all technical terms and proper nouns exactly as given
- Maintain a professional yet human academic formality (avoid being robotic but don't be overly casual)
- Preserve all citations and references exactly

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

def humanize_text(text, project_type, progress_callback=None):
    """
    Sends the text to OpenAI with a single humanizing prompt.
    """
    try:
        if progress_callback: progress_callback("Humanizing text with expert student persona...")
        
        # Prepare the prompt with the project type
        formatted_prompt = HUMANIZER_SYSTEM_PROMPT.format(project_type=project_type)
        
        # Single stage call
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

