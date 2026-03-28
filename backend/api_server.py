from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from typing import List
from pydantic import BaseModel
from transformers import AutoModelForCausalLM, AutoTokenizer
import torch

app = FastAPI(title="TinyLlama Humanizer API")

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
MODEL_PATH = "./tinyllama-humanizer" 
device = "cuda" if torch.cuda.is_available() else "cpu"

print(f"Loading model {MODEL_PATH} on {device}...")
try:
    tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH)
    model = AutoModelForCausalLM.from_pretrained(
        MODEL_PATH,
        torch_dtype=torch.float16 if device == "cuda" else torch.float32,
        trust_remote_code=True
    ).to(device)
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
            allowed_words = 200 - used_words
            words = words[:allowed_words]
            request.text = " ".join(words)
            words_to_process = allowed_words
            is_capped = True
            
        trial_usage_db[client_ip] = used_words + words_to_process

        # Format input exactly as
        prompt = (
            "<|system|>\n"
            "You are a text humanization expert. Rewrite the following text to sound "
            "natural, human-written, and engaging, while strictly preserving its original meaning and facts.\n"
            "<|user|>\n" + request.text + "\n<|assistant|>\n"
        )
        
        inputs = tokenizer(prompt, return_tensors="pt", truncation=True, max_length=1024).to(device)
            
        with torch.no_grad():
            outputs = model.generate(
                **inputs,
                max_new_tokens=request.max_length,
                do_sample=True,
                temperature=0.7,
                top_p=0.9,
                repetition_penalty=1.1,
                eos_token_id=tokenizer.eos_token_id,
                pad_token_id=tokenizer.eos_token_id,
            )
        
        input_length = inputs.input_ids.shape[1]
        humanized_text = tokenizer.decode(outputs[0][input_length:], skip_special_tokens=True)
        
        return HumanizeResponse(
            original_text=request.text,
            humanized_text=humanized_text.strip(),
            is_trial_capped=is_capped,
            words_processed=words_to_process
        )
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
