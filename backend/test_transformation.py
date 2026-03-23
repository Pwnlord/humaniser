import os
import sys
from dotenv import load_dotenv

# Add current directory to path
sys.path.append(os.getcwd())

from processor import call_llm, HUMANIZER_PROMPT

def test_transformation():
    load_dotenv()
    if not os.getenv("OPENAI_API_KEY"):
        print("ERROR: OPENAI_API_KEY not found in .env")
        return

    sample_text = """
    The impact of remote work on employee productivity has been a subject of significant academic debate. 
    Studies indicate that while flexibility can enhance job satisfaction, it may also lead to social isolation. 
    Organizational culture plays a crucial role in mitigating these negative effects through digital engagement strategies.
    """
    
    print("--- Original Text ---")
    print(sample_text.strip())
    print("\n--- Humanized Text (Nigerian Student Style) ---")
    
    try:
        # Increase temperature slightly for more "messiness" as requested
        result = call_llm(HUMANIZER_PROMPT, sample_text, temperature=0.9)
        print(result)
    except Exception as e:
        print(f"Error during test: {e}")

if __name__ == "__main__":
    test_transformation()
