import os
import random
import requests
import re
from docx import Document
from pypdf import PdfReader
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# The local API endpoint for the FLAN-T5-base MVP
LOCAL_API_URL = "http://localhost:8000/humanize"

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

def split_into_sentences(text):
    # Splits by punctuation marks appropriately to process sentence-by-sentence
    sentences = re.split(r'(?<=[.!?])\s+', text)
    return [s for s in sentences if s.strip()]

def should_skip_humanization(sentence: str) -> bool:
    words = sentence.split()
    # Skip extremely short sentences since AI detectors don't flag them anyway
    if len(words) < 8:
        return True
    # Skip ALL CAPS structure headers (e.g. RESEARCH METHODOLOGY)
    if sentence.isupper():
        return True
    # Skip numerical section headers (e.g. 1.2 Background of the Study)
    if words[0].replace('.', '').isdigit():
        return True
    return False

def humanize_text(text, project_type, progress_callback=None):
    """
    Sends the text iteratively, paragraph by paragraph, to our local FLAN-T5 model.
    """
    try:
        if progress_callback: progress_callback("Splitting 20+ page document into safe chunks...")
        
        # Split text by newlines to get distinct paragraphs
        paragraphs = [p.strip() for p in text.split('\n') if p.strip()]
        total_paras = len(paragraphs)
        
        humanized_paragraphs = []
        
        for i, para in enumerate(paragraphs):
            # If the paragraph is extremely short (like a header or bullet point), just skip humanizing to save time
            if len(para.split()) < 3:
                humanized_paragraphs.append(para)
                continue
                
            # Update the user every 5 paragraphs so they know it isn't frozen
            if progress_callback and i % 5 == 0:
                progress_callback(f"Processing chunk {i}/{total_paras} via local AI...")
                
            # Crucial Fix: The CoEdIT dataset used to fine-tune the model consists almost entirely 
            # of single sentences. Sending full paragraphs causes the model to prematurely halt or summarize.
            sentences = split_into_sentences(para)
            humanized_sentences = []
            
            for sentence in sentences:
                if should_skip_humanization(sentence):
                    humanized_sentences.append(sentence)
                    continue
                    
                payload = {
                    "text": sentence,
                    "project_type": project_type
                }
                
                response = requests.post(LOCAL_API_URL, json=payload, timeout=120) 
                
                if response.status_code == 200:
                    result = response.json()
                    # Append the result. We use the result directly
                    humanized_sentences.append(result.get("humanized_text", sentence).strip())
                else:
                    return None, f"Local API Error on paragraph {i}: {response.text}"

            # Reconstruct the paragraph
            humanized_paragraphs.append(" ".join(humanized_sentences))

        # Stitch all the humanized paragraphs back together
        return '\n\n'.join(humanized_paragraphs), None

    except requests.exceptions.ConnectionError:
        return None, "Error: Could not connect to the local model API. Is `api_server.py` running?"
    except requests.exceptions.Timeout:
        return None, "Error: Processing timed out. The local inference might be slow."
    except Exception as e:
        print(f"Error calling local API: {e}")
        return None, f"An unexpected error occurred: {str(e)}"

def process_docx_in_place(input_path, output_path, project_type, progress_callback=None):
    if progress_callback: progress_callback("Loading Word document to preserve formatting...")
    try:
        doc = Document(input_path)
    except Exception as e:
        return False, f"Failed to open document: {str(e)}"

    paragraphs = doc.paragraphs
    total_paras = len(paragraphs)
    
    for i, para in enumerate(paragraphs):
        text = para.text.strip()
        if not text or len(text.split()) < 3:
            continue
            
        if progress_callback and i > 0 and i % 5 == 0:
            progress_callback(f"Processing chunk {i}/{total_paras} via local AI...")
            
        humanized_para, error_msg = humanize_text(text, project_type, None)
        
        if error_msg:
            return False, error_msg
            
        if humanized_para:
            para.text = humanized_para.strip()
            
    if progress_callback: progress_callback("Saving formatted document...")
    try:
        doc.save(output_path)
    except Exception as e:
        return False, f"Failed to save document: {str(e)}"
        
    return True, "Success"

def process_document(input_path, output_path, mime_type, project_type, progress_callback=None):
    """
    Coordinate the extraction, humanization, and saving.
    """
    print(f"Processing {input_path} for project type: {project_type}...")
    
    # Use in-place processing for Word documents to keep formatting
    is_word = (mime_type and ("word" in mime_type.lower() or "docx" in mime_type.lower())) or input_path.lower().endswith('.docx')
    if is_word:
        return process_docx_in_place(input_path, output_path, project_type, progress_callback)

    if progress_callback: progress_callback("Extracting text from document...")
    
    # 1. Extract Text
    text = ""
    if (mime_type and "pdf" in mime_type.lower()) or input_path.lower().endswith('.pdf'):
        text = extract_text_from_pdf(input_path)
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

