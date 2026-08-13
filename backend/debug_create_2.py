import sys
import os

sys.path.append(os.getcwd())

try:
    from utils.pdf_utils import create_pdf_from_text
    from reportlab.platypus import Paragraph
    from reportlab.lib.styles import getSampleStyleSheet
    
    print("Function imported.")
    
    # CASE 1: Multiline tag (The suspected killer)
    text_multiline = """<font color="red">Line 1
Line 2</font>"""
    
    print(f"\nEvaluating multiline text:\n{text_multiline}")
    try:
        pdf_bytes = create_pdf_from_text(text_multiline, "Multiline Test")
        print(f"Success! {len(pdf_bytes)} bytes.")
    except Exception as e:
        print(f"FAILED as expected: {e}")

    # CASE 2: Invalid XML (User typo)
    text_typo = "<b>Unclosed Bold"
    print(f"\nEvaluating invalid XML:\n{text_typo}")
    try:
        pdf_bytes = create_pdf_from_text(text_typo, "Typo Test")
        print(f"Success! {len(pdf_bytes)} bytes.")
    except Exception as e:
        print(f"FAILED as expected: {e}")

except Exception as e:
    print("General Error:")
    print(e)
