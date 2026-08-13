import sys
import os

# Add current directory to path so we can import utils
sys.path.append(os.getcwd())

try:
    from utils.pdf_utils import create_pdf_from_text
    
    print("Function imported successfully.")
    
    text = "Hello <b>World</b>"
    title = "Test Doc"
    
    print(f"Attempting to create PDF with text: {text}")
    pdf_bytes = create_pdf_from_text(text, title)
    
    print(f"Success! Generated {len(pdf_bytes)} bytes.")

except Exception as e:
    print("Caught exception:")
    print(e)
    import traceback
    traceback.print_exc()
