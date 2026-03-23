"""
Google Colab Training Script for FLAN-T5-Base MVP

INSTRUCTIONS:
1. Open Google Colab (https://colab.research.google.com/)
2. Create a new Notebook, go to Runtime -> Change Runtime Type -> Select T4 GPU.
3. Add a cell and run: `!pip install -q transformers datasets evaluate accelerate torch pandas`
4. Copy and paste the script below into the next cell and run it.
"""

import torch
from datasets import load_dataset, Dataset
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM, Seq2SeqTrainingArguments, Seq2SeqTrainer
import pandas as pd
import os

MODEL_NAME = "google/flan-t5-base"
OUTPUT_DIR = "./flan-t5-humanizer"

print("1. Loading tokenizer and model...")
tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
model = AutoModelForSeq2SeqLM.from_pretrained(MODEL_NAME)

print("2. Downloading Datasets (CoEdIT + SciHRA-Detect) inside Colab...")
import urllib.request
import zipfile
import re

# A. Download CoEdIT
dataset_hf = load_dataset("grammarly/coedit")
train_df = pd.DataFrame(dataset_hf['train'])
paraphrase_df = train_df[train_df['task'].str.contains('paraphrase|rewrite', case=False, na=False)].copy()

def clean_source(text):
    cleaned = re.sub(r'^(Rewrite|Paraphrase).*?:\s*', '', text, flags=re.IGNORECASE)
    return f"humanize text: {cleaned}"

paraphrase_df['input_text'] = paraphrase_df['src'].apply(clean_source)
paraphrase_df['target_text'] = paraphrase_df['tgt']
coedit_final = paraphrase_df[['input_text', 'target_text']].head(7000)

# B. Download SciHRA-Detect
scihra_zip_url = "https://raw.githubusercontent.com/mithuGit/SciHRA-Detect/main/data/scihra_detect.csv.zip"
zip_path = "/content/scihra_detect.zip"

try:
    urllib.request.urlretrieve(scihra_zip_url, zip_path)
    with zipfile.ZipFile(zip_path, 'r') as zip_ref:
        zip_ref.extractall("/content/")
    
    scihra_df = pd.read_csv("/content/scihra_detect.csv")
    
    # Check column names dynamically to prevent KeyErrors
    ai_col = [c for c in scihra_df.columns if 'AGT' in c.upper() or 'AI' in c.upper()][0]
    human_col = [c for c in scihra_df.columns if 'HGT' in c.upper() or 'HUMAN' in c.upper()][0]
    
    scihra_df['input_text'] = "humanize text: " + scihra_df[ai_col]
    scihra_df['target_text'] = scihra_df[human_col]
    scihra_final = scihra_df[['input_text', 'target_text']].dropna()
    print(f"Successfully loaded {len(scihra_final)} SciHRA pairs.")
except Exception as e:
    print(f"Warning mapping SciHRA: {e}. Defaulting to generic mapping.")
    scihra_final = pd.DataFrame(columns=['input_text', 'target_text'])

# C. Merge and format
final_df = pd.concat([coedit_final, scihra_final], ignore_index=True).sample(frac=1).reset_index(drop=True)
print(f"Total training pairs: {len(final_df)}")

dataset = Dataset.from_pandas(final_df)
dataset = dataset.train_test_split(test_size=0.1)

def preprocess_function(examples):
    # Ensure the instruction prefix is present (it should already be in your CSV, but just in case)
    inputs = [ex if ex.startswith("humanize text:") else f"humanize text: {ex}" for ex in examples["input_text"]]
    targets = examples["target_text"]
    
    model_inputs = tokenizer(inputs, max_length=512, truncation=True, padding="max_length")
    labels = tokenizer(text_target=targets, max_length=512, truncation=True, padding="max_length")
    
    model_inputs["labels"] = labels["input_ids"]
    return model_inputs

print("3. Tokenizing Datasets...")
tokenized_datasets = dataset.map(preprocess_function, batched=True)

print("4. Setting up Training Arguments...")
training_args = Seq2SeqTrainingArguments(
    output_dir=OUTPUT_DIR,
    eval_strategy="epoch",
    learning_rate=2e-5,
    per_device_train_batch_size=2,
    gradient_accumulation_steps=4,
    per_device_eval_batch_size=2,
    weight_decay=0.01,
    save_total_limit=2,
    num_train_epochs=3, # MVP baseline
    predict_with_generate=True,
    fp16=torch.cuda.is_available(),
    logging_steps=50,
)

trainer = Seq2SeqTrainer(
    model=model,
    args=training_args,
    train_dataset=tokenized_datasets["train"],
    eval_dataset=tokenized_datasets["test"],
    processing_class=tokenizer,
)

print("5. Starting Training...")
trainer.train()

print("6. Saving Fine-Tuned Model...")
trainer.save_model(OUTPUT_DIR)
tokenizer.save_pretrained(OUTPUT_DIR)

print("7. Zipping model for download...")
import shutil
shutil.make_archive("flan-t5-humanizer", 'zip', OUTPUT_DIR)

print("Training Complete! The zip file is ready.")
try:
    from google.colab import files
    print("Triggering automatic download...")
    files.download("flan-t5-humanizer.zip")
except ImportError:
    print("Please download 'flan-t5-humanizer.zip' from the Colab file browser on the left.")
