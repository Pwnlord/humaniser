"""
Google Colab Training Script - TinyLlama 1.1B Humanizer
Branch: tinyllama-1.1b-humanizer

INSTRUCTIONS:
1. Open Google Colab: https://colab.research.google.com/
2. Runtime -> Change Runtime Type -> T4 GPU
3. First cell:
   !pip install -Uq transformers datasets accelerate bitsandbytes peft trl
   !pip install -Uq torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121
4. Paste this entire script into the next cell and run.
"""

import torch
import pandas as pd
import re
import urllib.request
import zipfile
import shutil
from datasets import load_dataset, Dataset, concatenate_datasets
from transformers import AutoTokenizer, AutoModelForCausalLM, TrainingArguments, BitsAndBytesConfig
from peft import LoraConfig, prepare_model_for_kbit_training
from trl import SFTTrainer, SFTConfig

MODEL_NAME = "TinyLlama/TinyLlama-1.1B-Chat-v1.0"
OUTPUT_DIR = "./tinyllama-humanizer"
MAX_SEQ_LENGTH = 512

# ── Step 1: Load and Normalise Datasets ────────────────────────────────────
print("1. Loading datasets (CoEdIT, SciHRA, HAP-E)...")

def clean_coedit_prefix(text):
    """Remove instruction prefixes that CoEdIT adds to its source sentences."""
    return re.sub(r'^(Rewrite|Paraphrase|Rephrase|Make).*?:\s*', '', text, flags=re.IGNORECASE)

# A. CoEdIT — general rephrasing (cap: 5,000)
try:
    df_coedit = pd.DataFrame(load_dataset("grammarly/coedit", split="train"))
    df_coedit = df_coedit[df_coedit["task"].str.contains("paraphrase|rewrite", case=False, na=False)].copy()
    df_coedit["input_text"]  = df_coedit["src"].apply(clean_coedit_prefix)
    df_coedit["target_text"] = df_coedit["tgt"]
    ds_coedit = Dataset.from_pandas(df_coedit[["input_text", "target_text"]].head(5000))
    print(f"  CoEdIT loaded: {len(ds_coedit)} pairs")
except Exception as e:
    print(f"  CoEdIT failed: {e}")
    ds_coedit = Dataset.from_pandas(pd.DataFrame(columns=["input_text", "target_text"]))

# B. SciHRA-Detect — scientific abstracts, all valid pairs (~2,500)
try:
    urllib.request.urlretrieve(
        "https://raw.githubusercontent.com/mithuGit/SciHRA-Detect/main/data/scihra_detect.csv.zip",
        "/content/scihra.zip")
    with zipfile.ZipFile("/content/scihra.zip") as z:
        z.extract("scihra_detect.csv", "/content/")
    df_scihra = pd.read_csv("/content/scihra_detect.csv")
    # columns: 'agt' = AI-generated, 'hgt' = human-generated
    ds_scihra = Dataset.from_pandas(
        pd.DataFrame({"input_text": df_scihra["agt"], "target_text": df_scihra["hgt"]}).dropna())
    print(f"  SciHRA loaded: {len(ds_scihra)} pairs")
except Exception as e:
    print(f"  SciHRA failed: {e}")
    ds_scihra = Dataset.from_pandas(pd.DataFrame(columns=["input_text", "target_text"]))

# C. HAP-E — exact parallel AI-to-human corpus
try:
    df_hape = pd.DataFrame(load_dataset("browndw/human-ai-parallel-corpus", split="train"))
    df_hape[['base_id', 'source']] = df_hape['doc_id'].str.split('@', expand=True)
    
    human_df = df_hape[df_hape['source'] == 'chunk_2'][['base_id', 'text']].rename(columns={'text': 'target_text'})
    ai_df = df_hape[~df_hape['source'].isin(['chunk_1', 'chunk_2'])][['base_id', 'text']].rename(columns={'text': 'input_text'})
    
    merged_hape = pd.merge(ai_df, human_df, on='base_id', how='inner')
    ds_hape = Dataset.from_pandas(merged_hape[['input_text', 'target_text']].dropna())
    print(f"  HAP-E loaded: {len(ds_hape)} pairs")
except Exception as e:
    print(f"  HAP-E failed: {e}")
    ds_hape = Dataset.from_pandas(pd.DataFrame(columns=["input_text", "target_text"]))

# Merge all parallel datasets and create a 5% validation split
full_ds = concatenate_datasets([ds_coedit, ds_scihra, ds_hape]).shuffle(seed=42)
splits   = full_ds.train_test_split(test_size=0.05, seed=42)
train_ds = splits["train"]
eval_ds  = splits["test"]
print(f"  Training pairs  : {len(train_ds)}")
print(f"  Validation pairs: {len(eval_ds)}\n")

# ── Step 2: Load TinyLlama with 4-bit QLoRA ──────────────────────────────
print("2. Loading TinyLlama 1.1B with 4-bit quantisation...")
bnb_config = BitsAndBytesConfig(
    load_in_4bit=True,
    bnb_4bit_quant_type="nf4",
    bnb_4bit_compute_dtype=torch.float16,
    bnb_4bit_use_double_quant=True,
)
tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
tokenizer.pad_token = tokenizer.eos_token

model = AutoModelForCausalLM.from_pretrained(
    MODEL_NAME,
    quantization_config=bnb_config,
    device_map="auto",
    trust_remote_code=True,
    torch_dtype=torch.float16,
)
model.to(torch.float16)  # Force absolute Float16 casting
model = prepare_model_for_kbit_training(model)

# ── Step 3: LoRA Adapters ───────────────────────────────────────────────
print("3. Applying LoRA adapters...")
peft_config = LoraConfig(
    r=8,
    lora_alpha=16,
    target_modules=["q_proj", "v_proj", "k_proj", "o_proj"],
    lora_dropout=0.05,
    bias="none",
    task_type="CAUSAL_LM",
)

# ── Step 4: Instruction Formatting ─────────────────────────────────────
SYSTEM_PROMPT = (
    "<|system|>\n"
    "You are a text humanization expert. Rewrite the following text to sound "
    "natural, human-written, and engaging, while strictly preserving its original meaning and facts.\n"
)

# ── Step 4: Final Dataset Preparation ────────────────────────────────
print("4. Formatting datasets with ChatML template...")
def map_chatml(example):
    example["text"] = (
        SYSTEM_PROMPT + 
        "<|user|>\n" + str(example["input_text"]) + 
        "\n<|assistant|>\n" + str(example["target_text"]) + tokenizer.eos_token
    )
    return example

train_ds = train_ds.map(map_chatml, remove_columns=train_ds.column_names)
eval_ds = eval_ds.map(map_chatml, remove_columns=eval_ds.column_names)

# ── Step 5: Start Training ─────────────────────────────────────────────
print("5. Starting Training with SFTTrainer...")
sft_config = SFTConfig(
    output_dir=OUTPUT_DIR,
    per_device_train_batch_size=4,
    gradient_accumulation_steps=4,
    learning_rate=2e-4,
    logging_steps=10,
    num_train_epochs=1,
    save_steps=100,
    fp16=False,
    bf16=False,
    optim="paged_adamw_32bit",
    report_to="none",
    eval_strategy="steps",
    eval_steps=100,
    max_length=512,
    dataset_text_field="text",
)

trainer = SFTTrainer(
    model=model,
    train_dataset=train_ds,
    eval_dataset=eval_ds,
    peft_config=peft_config,
    args=sft_config,
)

trainer.train()

# ── Step 6: Save & Download ────────────────────────────────────────────
print("6. Saving and packaging model...")
trainer.save_model(OUTPUT_DIR)
shutil.make_archive("tinyllama-humanizer", "zip", OUTPUT_DIR)

print("\n✅ Training Complete! Download 'tinyllama-humanizer.zip' from the files sidebar.")
try:
    from google.colab import files
    files.download("tinyllama-humanizer.zip")
except:
    pass
