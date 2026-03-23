import sys

def check_import(module_name):
    try:
        __import__(module_name)
        print(f"[OK] {module_name} is installed.")
        return True
    except ImportError:
        print(f"[MISSING] {module_name} is MISSING. Please run 'pip install -r requirements.txt'")
        return False

def main():
    print("Checking environment...")
    required = ['telegram', 'openai', 'docx', 'pypdf', 'dotenv']
    all_good = True
    
    # Check libraries
    if not check_import('telegram'): all_good = False
    if not check_import('openai'): all_good = False
    if not check_import('docx'): all_good = False
    if not check_import('pypdf'): all_good = False
    if not check_import('dotenv'): all_good = False
    
    # Check .env
    try:
        from dotenv import load_dotenv
        import os
        load_dotenv()
        token = os.getenv("TELEGRAM_TOKEN")
        key = os.getenv("OPENAI_API_KEY")
        
        if not token or token == "your_telegram_bot_token_here":
            print("[WARN] TELEGRAM_TOKEN is not set in .env")
        else:
            print("[OK] TELEGRAM_TOKEN found.")
            
        if not key or key == "your_openai_api_key_here":
            print("[WARN] OPENAI_API_KEY is not set in .env")
        else:
            print("[OK] OPENAI_API_KEY found.")
            
    except Exception as e:
        print(f"[WARN] Error checking .env: {e}")

    if all_good:
        print("\n[SUCCESS] Environment looks good (dependencies installed).")
        print("Next Step: Update your .env file with your actual keys, then run 'python bot.py'")
    else:
        print("\n[FAIL] Some dependencies are missing.")

if __name__ == "__main__":
    main()
