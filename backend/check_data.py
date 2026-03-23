import urllib.request
import zipfile
import os

URL = "https://github.com/mithuGit/SciHRA-Detect/archive/refs/heads/main.zip"
ZIP_PATH = "SciHRA-Detect.zip"
EXTRACT_PATH = "SciHRA-Detect-Extracted"

print("Downloading...")
try:
    urllib.request.urlretrieve(URL, ZIP_PATH)
    print("Extracting...")
    with zipfile.ZipFile(ZIP_PATH, 'r') as zip_ref:
        zip_ref.extractall(EXTRACT_PATH)
    
    extracted_files = []
    for root, dirs, files in os.walk(EXTRACT_PATH):
        for f in files:
            extracted_files.append(os.path.join(root, f))
    
    for f in extracted_files[:30]:
        print(f)
except Exception as e:
    print("Error:", e)
