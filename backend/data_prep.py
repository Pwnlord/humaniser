import pandas as pd
from datasets import load_dataset
import re
import urllib.request
import zipfile
import os

def main():
    print("1. Downloading CoEdIT Dataset from HuggingFace...")
    dataset = load_dataset("grammarly/coedit")
    train_df = pd.DataFrame(dataset['train'])

    print("2. Filtering CoEdIT for Paraphrasing tasks...")
    paraphrase_df = train_df[train_df['task'].str.contains('paraphrase|rewrite', case=False, na=False)].copy()

    def clean_source(text):
        cleaned = re.sub(r'^(Rewrite|Paraphrase).*?:\s*', '', text, flags=re.IGNORECASE)
        return f"humanize text: {cleaned}"

    paraphrase_df['input_text'] = paraphrase_df['src'].apply(clean_source)
    paraphrase_df['target_text'] = paraphrase_df['tgt']

    # Take a 7000-row slice of CoEdIT to leave room for SciHRA-Detect
    coedit_final = paraphrase_df[['input_text', 'target_text']].head(7000)

    print("3. Downloading SciHRA-Detect (Academic abstracts)...")
    scihra_zip_url = "https://raw.githubusercontent.com/mithuGit/SciHRA-Detect/main/data/scihra_detect.csv.zip"
    zip_path = "scihra_detect.zip"
    
    try:
        urllib.request.urlretrieve(scihra_zip_url, zip_path)
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall(".")
        
        # Load the extracted CSV
        scihra_df = pd.read_csv("scihra_detect.csv")
        
        # The dataset contains parallel abstracts: AGT (AI-Generated Text) and HGT (Human-Generated Text)
        scihra_df['input_text'] = "humanize text: " + scihra_df['AGT']
        scihra_df['target_text'] = scihra_df['HGT']
        
        scihra_final = scihra_df[['input_text', 'target_text']].dropna()
        print(f"-> Successfully loaded {len(scihra_final)} academic pairs from SciHRA-Detect.")
        
    except Exception as e:
        print(f"Warning: Could not load SciHRA-Detect ({e}). Proceeding with just CoEdIT.")
        scihra_final = pd.DataFrame(columns=['input_text', 'target_text'])
    
    print("3. Loading HAP-E (Normalization & Cleaning)...")
    try:
        dataset_hape = load_dataset("browndw/human-ai-parallel-corpus", split="train")
        df_hape = pd.DataFrame(dataset_hape)
        df_hape[['base_id', 'source']] = df_hape['doc_id'].str.split('@', expand=True)
        
        human_df = df_hape[df_hape['source'] == 'chunk_2'][['base_id', 'text']].rename(columns={'text': 'target_text'})
        ai_df = df_hape[~df_hape['source'].isin(['chunk_1', 'chunk_2'])][['base_id', 'text']].rename(columns={'text': 'input_text'})
        
        hape_df = pd.merge(ai_df, human_df, on='base_id', how='inner')[['input_text', 'target_text']].dropna()
        
        print(f"✅ Successfully loaded {len(hape_df)} HAP-E pairs.")
    except Exception as e:
        print(f"Warning: Failed to load HAP-E - {e}")
        hape_df = pd.DataFrame(columns=['input_text', 'target_text'])
    finally:
        # Cleanup temp files
        if os.path.exists(zip_path): os.remove(zip_path)
        if os.path.exists("scihra_detect.csv"): os.remove("scihra_detect.csv")

    print("\n4. Merging datasets for Option 1 MVP...")
    final_df = pd.concat([coedit_final, scihra_final, hape_df], ignore_index=True)
    
    # Shuffle the dataset so Colab doesn't see all CoEdIT first, then all SciHRA
    final_df = final_df.sample(frac=1).reset_index(drop=True)

    output_file = "training_data.csv"
    final_df.to_csv(output_file, index=False)
    
    print(f"\n✅ SUCCESS! Saved {len(final_df)} hybrid pairs to '{output_file}'.")
    print("\nSample Data:")
    print(final_df.head(2).to_string(index=False))

if __name__ == "__main__":
    main()
