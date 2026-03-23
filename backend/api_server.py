from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from typing import List
from pydantic import BaseModel
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
import torch

app = FastAPI(title="FLAN-T5 Humanizer API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory trial tracker (IP -> words_used)
trial_usage_db = {}


# Configuration
MODEL_PATH = "./flan-t5-humanizer" 
device = "cuda" if torch.cuda.is_available() else "cpu"

print(f"Loading model {MODEL_PATH} on {device}...")
try:
    tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH)
    model = AutoModelForSeq2SeqLM.from_pretrained(MODEL_PATH).to(device)
    print("Model loaded successfully.")
except Exception as e:
    print(f"Warning: Model could not be loaded immediately: {e}")

class HumanizeRequest(BaseModel):
    text: str
    project_type: str = "standard"
    max_length: int = 512

class HumanizeResponse(BaseModel):
    original_text: str
    humanized_text: str
    is_trial_capped: bool = False
    words_processed: int

@app.post("/humanize", response_model=HumanizeResponse)
async def humanize_endpoint(request: HumanizeRequest, req: Request):
    try:
        client_ip = req.client.host if req.client else "unknown"
        used_words = trial_usage_db.get(client_ip, 0)
        
        words = request.text.split()
        is_capped = False
        words_to_process = len(words)
        
        if used_words >= 200:
            raise HTTPException(status_code=402, detail="Trial exhausted. Please top-up to continue.")
            
        if used_words + words_to_process > 200:
            # Cap the input to remaining free words
            allowed_words = 200 - used_words
            words = words[:allowed_words]
            request.text = " ".join(words)
            words_to_process = allowed_words
            is_capped = True
            
        trial_usage_db[client_ip] = used_words + words_to_process

        # Prefix the input text with the exact task instruction used in training
        prompt = f"humanize text: {request.text}"
        
        inputs = tokenizer(prompt, return_tensors="pt", max_length=1024, truncation=True).to(device)
            
        outputs = model.generate(
            **inputs,
            max_new_tokens=request.max_length,
            do_sample=False,
            num_beams=4,
            length_penalty=1.5,
            early_stopping=True,
            repetition_penalty=1.2
        )
        
        humanized_text = tokenizer.decode(outputs[0], skip_special_tokens=True)
        
        return HumanizeResponse(
            original_text=request.text,
            humanized_text=humanized_text,
            is_trial_capped=is_capped,
            words_processed=words_to_process
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    # Make sure to run this using: uvicorn api_server:app --reload
    uvicorn.run(app, host="0.0.0.0", port=8000)
