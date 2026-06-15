import re

dashboard_path = r'c:\Users\hp\Desktop\motion\frontend\USE_THIS\sleek-ai-dashboard-v2 (1).html'
pricing_path = r'c:\Users\hp\Desktop\motion\frontend\USE_THIS\sleek-ai-pricing.html'
globals_path = r'c:\Users\hp\Desktop\motion\frontend\app\globals.css'

def extract_css(html_path):
    with open(html_path, 'r', encoding='utf-8') as f:
        content = f.read()
    match = re.search(r'<style>(.*?)</style>', content, re.DOTALL)
    if match:
        return match.group(1).strip()
    return ""

css1 = extract_css(dashboard_path)
css2 = extract_css(pricing_path)

with open(globals_path, 'a', encoding='utf-8') as f:
    f.write("\n/* DASHBOARD CSS */\n")
    f.write(css1)
    f.write("\n/* PRICING CSS */\n")
    f.write(css2)

print("Appended CSS successfully!")
