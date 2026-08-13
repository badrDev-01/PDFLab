import io
from typing import List
import argostranslate.package
import argostranslate.translate
from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
import pdfplumber
import pytesseract
from PIL import Image

def merge_pdfs(pdf_files: List[bytes]) -> bytes:
    """
    Merges multiple PDF files into one.
    pdf_files: List of file contents as bytes.
    """
    merger = PdfWriter()
    
    for pdf in pdf_files:
        # Create a file-like object from bytes
        pdf_stream = io.BytesIO(pdf)
        merger.append(pdf_stream)
    
    output_stream = io.BytesIO()
    merger.write(output_stream)
    merger.close()
    
    return output_stream.getvalue()

def split_pdf(pdf_bytes: bytes, ranges: List[str]) -> List[bytes]:
    """
    Splits a PDF into multiple parts based on ranges.
    ranges: List of strings like ["1-2", "3", "5-7"] (1-indexed)
    """
    reader = io.BytesIO(pdf_bytes)
    pdf_reader = PdfWriter() # Using PdfWriter as a temporary container or PdfReader for extracting? 
    # Actually pypdf PdfReader is better for reading.
    from pypdf import PdfReader
    reader = PdfReader(io.BytesIO(pdf_bytes))
    
    results = []
    
    for r in ranges:
        writer = PdfWriter()
        if '-' in r:
            start, end = map(int, r.split('-'))
            # pypdf is 0-indexed, user input is likely 1-indexed
            for i in range(start - 1, end):
                if i < len(reader.pages):
                    writer.add_page(reader.pages[i])
        else:
            page_num = int(r)
            if page_num - 1 < len(reader.pages):
                writer.add_page(reader.pages[page_num - 1])
        
        out = io.BytesIO()
        writer.write(out)
        results.append(out.getvalue())
    
    return results

def get_translation_model(from_code: str, to_code: str):
    """Downloads and installs translation models if they don't exist."""
    argostranslate.package.update_package_index()
    available_packages = argostranslate.package.get_available_packages()
    package_to_install = next(
        filter(
            lambda x: x.from_code == from_code and x.to_code == to_code,
            available_packages
        )
    )
    argostranslate.package.install_from_path(package_to_install.download())

def translate_text(text: str, from_code: str, to_code: str) -> str:
    """Translates text using local models."""
    try:
        return argostranslate.translate.translate(text, from_code, to_code)
    except Exception:
        # If model not found, try to install it
        get_translation_model(from_code, to_code)
        return argostranslate.translate.translate(text, from_code, to_code)

def translate_pdf_to_pdf(pdf_bytes: bytes, from_code: str, to_code: str) -> bytes:
    """
    Extracts text from PDF, translates it, and creates a new PDF with the translated text.
    Note: This is a simplified version that doesn't preserve complex layouts.
    """
    reader = PdfReader(io.BytesIO(pdf_bytes))
    translated_text = ""
    
    for page in reader.pages:
        text = page.extract_text()
        if text:
            translated_text += translate_text(text, from_code, to_code) + "\n\n"
    
    # Create a new PDF with the translated text
    packet = io.BytesIO()
    can = canvas.Canvas(packet, pagesize=letter)
    width, height = letter
    
    # Simple text wrapping logic
    y = height - 40
    for line in translated_text.split('\n'):
        if y < 40:
            can.showPage()
            y = height - 40
        can.drawString(40, y, line[:100]) # Crude truncation for now
        y -= 15
        
    can.save()
    packet.seek(0)
    return packet.getvalue()

def extract_text_from_pdf(pdf_bytes: bytes, use_ocr: bool = False) -> str:
    """
    Extracts text from a PDF.
    - If use_ocr is False, it tries to extract digital text using pdfplumber.
    - If use_ocr is True, it renderings pages as images and runs pytesseract OCR.
    """
    text_content = ""
    
    if not use_ocr:
        with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
            for page in pdf.pages:
                extracted = page.extract_text()
                if extracted:
                    text_content += extracted + "\n\n"
    
    # If no text found or OCR explicitly requested
    if not text_content.strip() or use_ocr:
        # For OCR on Windows, users might need to specify tesseract_cmd
        # pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
        
        # We need to convert PDF pages to images for OCR
        # pdfplumber can do this with page.to_image()
        with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
            for page in pdf.pages:
                # Convert page to higher resolution image for better OCR
                img = page.to_image(resolution=300).original
                text_content += pytesseract.image_to_string(img) + "\n\n"
                
    return text_content.strip()

def compress_pdf(pdf_bytes: bytes) -> bytes:
    """
    Compresses a PDF by compressing content streams.
    Note: For more advanced compression (image resizing), other libs would be needed.
    """
    reader = PdfReader(io.BytesIO(pdf_bytes))
    writer = PdfWriter()

    for page in reader.pages:
        writer.add_page(page)

    for page in writer.pages:
        page.compress_content_streams() # This is the pypdf built-in compression

    output_stream = io.BytesIO()
    writer.write(output_stream)
    return output_stream.getvalue()

def pdf_to_images(pdf_bytes: bytes) -> List[bytes]:
    """
    Converts each page of a PDF to a list of image bytes (PNG).
    """
    images = []
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        for page in pdf.pages:
            img = page.to_image(resolution=300).original
            img_byte_arr = io.BytesIO()
            img.save(img_byte_arr, format='PNG')
            images.append(img_byte_arr.getvalue())
    return images

def get_pdf_thumbnails(pdf_bytes: bytes, resolution: int = 100) -> List[str]:
    """
    Renders each page of a PDF as a base64 encoded PNG thumbnail data URL.
    """
    import base64
    thumbnails = []
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        for page in pdf.pages:
            img = page.to_image(resolution=resolution).original
            img_byte_arr = io.BytesIO()
            img.save(img_byte_arr, format='PNG')
            b64_str = base64.b64encode(img_byte_arr.getvalue()).decode('utf-8')
            thumbnails.append(f"data:image/png;base64,{b64_str}")
    return thumbnails


def images_to_pdf(image_files: List[bytes]) -> bytes:
    """
    Combines multiple images into a single PDF.
    """
    from PIL import Image
    pil_images = []
    for img_bytes in image_files:
        pil_images.append(Image.open(io.BytesIO(img_bytes)).convert('RGB'))
    
    if not pil_images:
        return b""
    
    output = io.BytesIO()
    # Save the first image as a PDF and append the rest
    pil_images[0].save(output, format='PDF', save_all=True, append_images=pil_images[1:])
    return output.getvalue()

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet
import markdown
from xhtml2pdf import pisa

def create_pdf_from_text(text: str, title: str = "New Document") -> bytes:
    """
    Creates a PDF from HTML content using xhtml2pdf.
    Now supports full HTML (Images, Headings, Lists, Colors).
    The 'text' argument is actually HTML content from the frontend.
    """
    # Wrap in a professional layout
    html_template = f"""
    <html>
    <head>
        <style>
            @page {{
                size: letter;
                margin: 2.5cm;
                @frame footer_frame {{
                    -pdf-frame-content: footer_content;
                    bottom: 1cm;
                    margin-left: 2.5cm;
                    margin-right: 2.5cm;
                    height: 1cm;
                }}
            }}
            
            body {{
                font-family: Helvetica, sans-serif;
                font-size: 11pt;
                line-height: 1.5;
                color: #333333;
            }}
            
            h1 {{
                font-size: 24pt;
                color: #2c3e50;
                border-bottom: 2px solid #3498db;
                padding-bottom: 10px;
                margin-bottom: 20px;
                margin-top: 0;
            }}
            
            h2 {{
                font-size: 18pt;
                color: #34495e;
                margin-top: 20px;
                margin-bottom: 10px;
            }}
            
            h3 {{
                font-size: 14pt;
                color: #7f8c8d;
                margin-top: 15px;
                margin-bottom: 8px;
            }}
            
            p {{
                margin-bottom: 10px;
                text-align: justify;
            }}
            
            ul, ol {{
                margin-bottom: 10px;
                padding-left: 20px;
            }}
            
            li {{
                margin-bottom: 5px;
            }}
            
            img {{
                max-width: 100%;
                height: auto;
                margin: 15px 0;
                border: 1px solid #ddd;
                padding: 4px;
                background: #fff;
            }}
            
            .footer {{
                text-align: center;
                color: #7f8c8d;
                font-size: 9pt;
            }}
        </style>
    </head>
    <body>
        <h1>{title}</h1>
        
        <div id="content">
            {text}
        </div>
        
        <div id="footer_content" class="footer">
            Generated by PDFLab
        </div>
    </body>
    </html>
    """
    
    output = io.BytesIO()
    pisa_status = pisa.CreatePDF(html_template, dest=output)
    
    if pisa_status.err:
        # Fallback to simple text if HTML catches fire
        return create_pdf_from_text_fallback(text, title)
        
    return output.getvalue()

def create_pdf_from_text_fallback(text: str, title: str) -> bytes:
    """Fallback if HTML conversion fails violently."""
    from html import escape
    output = io.BytesIO()
    doc = SimpleDocTemplate(output, pagesize=letter)
    styles = getSampleStyleSheet()
    story = [Paragraph(title, styles['Title']), Spacer(1, 12)]
    safe_text = escape(text).replace('\n', '<br/>')
    story.append(Paragraph(safe_text, styles['Normal']))
    doc.build(story)
    return output.getvalue()

def docx_to_pdf(docx_bytes: bytes) -> bytes:
    """
    Converts DOCX to PDF using python-docx and ReportLab.
    """
    from docx import Document
    docx_file = io.BytesIO(docx_bytes)
    try:
        doc = Document(docx_file)
    except Exception:
        # Fallback or error handling for invalid docx
        return b""
    
    output = io.BytesIO()
    pdf = SimpleDocTemplate(output, pagesize=letter)
    styles = getSampleStyleSheet()
    story = []
    
    for para in doc.paragraphs:
        if para.text.strip():
            story.append(Paragraph(para.text, styles['Normal']))
            story.append(Spacer(1, 10))
            
    pdf.build(story)
    return output.getvalue()

def csv_to_pdf(csv_bytes: bytes) -> bytes:
    """
    Converts CSV to PDF Table using ReportLab.
    """
    import csv
    csv_text = csv_bytes.decode('utf-8')
    reader = csv.reader(io.StringIO(csv_text))
    data = list(reader)
    
    output = io.BytesIO()
    doc = SimpleDocTemplate(output, pagesize=letter)
    
    if not data:
        return b""
        
    table = Table(data)
    # Simple styling
    table.setStyle(TableStyle([
        ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
    ]))
    
    doc.build([table])
    return output.getvalue()

def markdown_to_pdf(md_text: str) -> bytes:
    """
    Converts Markdown to PDF using markdown and xhtml2pdf.
    """
    html_content = markdown.markdown(md_text)
    # Wrap in basic styling
    styled_html = f"""
    <html>
        <head>
            <style>
                body {{ font-family: sans-serif; line-height: 1.6; padding: 20px; }}
                h1 {{ color: #333; border-bottom: 1px solid #eee; }}
                code {{ background: #f4f4f4; padding: 2px 4px; border-radius: 4px; }}
                table {{ border-collapse: collapse; width: 100%; }}
                th, td {{ border: 1px solid #ddd; padding: 8px; }}
            </style>
        </head>
        <body>{html_content}</body>
    </html>
    """
    output = io.BytesIO()
    pisa_status = pisa.CreatePDF(styled_html, dest=output)
    
    if pisa_status.err:
       return b""
       
    return output.getvalue()

def organize_pdf(pdf_bytes: bytes, page_config: List[dict]) -> bytes:
    """
    Reconstructs a PDF based on a list of page configurations.
    page_config: List of dicts, e.g., [{"original_page_index": 0, "rotation": 90}, ...]
    """
    reader = PdfReader(io.BytesIO(pdf_bytes))
    writer = PdfWriter()
    
    for config in page_config:
        page_idx = config.get("original_page_index")
        rotation = config.get("rotation", 0)
        
        if 0 <= page_idx < len(reader.pages):
            page = reader.pages[page_idx]
            if rotation:
                page.rotate(rotation)
            writer.add_page(page)
            
    output_stream = io.BytesIO()
    writer.write(output_stream)
    return output_stream.getvalue()

def protect_pdf(pdf_bytes: bytes, password: str) -> bytes:
    """
    Encrypts a PDF with a password.
    """
    reader = PdfReader(io.BytesIO(pdf_bytes))
    writer = PdfWriter()
    
    for page in reader.pages:
        writer.add_page(page)
        
    writer.encrypt(password)
    
    output_stream = io.BytesIO()
    writer.write(output_stream)
    return output_stream.getvalue()

def create_pdf_from_markdown(md_text: str, title: str = "New Document") -> bytes:
    """
    Converts Markdown text to PDF via HTML.
    """
    import markdown
    html_content = markdown.markdown(md_text, extensions=['extra', 'codehilite'])
    return create_pdf_from_text(html_content, title)
