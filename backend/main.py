from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from typing import List, Optional
from utils.pdf_utils import merge_pdfs, split_pdf, translate_pdf_to_pdf, extract_text_from_pdf, compress_pdf
import io
import zipfile

app = FastAPI(title="PDFLab API")

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "PDFLab API is running"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.post("/merge")
async def merge(files: List[UploadFile] = File(...)):
    if not files or len(files) < 2:
        raise HTTPException(status_code=400, detail="At least two PDF files are required to merge.")
    
    pdf_contents = []
    for file in files:
        if file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail=f"File {file.filename} is not a PDF.")
        pdf_contents.append(await file.read())
    
    try:
        merged_pdf = merge_pdfs(pdf_contents)
        return Response(
            content=merged_pdf,
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=merged.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error merging PDFs: {str(e)}")

@app.post("/split")
async def split(
    file: UploadFile = File(...), 
    ranges: str = File(...) # Expected as comma-separated string: "1-2,4,6-8"
):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="File must be a PDF.")
    
    content = await file.read()
    range_list = [r.strip() for r in ranges.split(',')]
    
    try:
        split_results = split_pdf(content, range_list)
        
        if len(split_results) == 1:
            return Response(
                content=split_results[0],
                media_type="application/pdf",
                headers={"Content-Disposition": "attachment; filename=split.pdf"}
            )
        else:
            # Return a ZIP file for multiple splits
            zip_buffer = io.BytesIO()
            with zipfile.ZipFile(zip_buffer, "w") as zip_file:
                for i, pdf_bytes in enumerate(split_results):
                    zip_file.writestr(f"split_{i+1}.pdf", pdf_bytes)
            
            return Response(
                content=zip_buffer.getvalue(),
                media_type="application/zip",
                headers={"Content-Disposition": "attachment; filename=splits.zip"}
            )
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error splitting PDF: {str(e)}")

@app.post("/translate")
async def translate(
    file: UploadFile = File(...),
    from_lang: str = File("en"),
    to_lang: str = File("fr")
):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="File must be a PDF.")
    
    content = await file.read()
    
    try:
        translated_pdf = translate_pdf_to_pdf(content, from_lang, to_lang)
        return Response(
            content=translated_pdf,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=translated_{to_lang}.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error translating PDF: {str(e)}")

@app.post("/extract-text")
async def extract_text(
    file: UploadFile = File(...),
    use_ocr: bool = File(False)
):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="File must be a PDF.")
    
    content = await file.read()
    
    try:
        text = extract_text_from_pdf(content, use_ocr=use_ocr)
        return {"text": text}
    except Exception as e:
        # Check if tesseract is missing
        if "tesseract is not installed" in str(e).lower():
            raise HTTPException(
                status_code=500, 
                detail="Tesseract OCR engine is not installed on the server. Please install it to use the OCR feature."
            )
        raise HTTPException(status_code=500, detail=f"Error extracting text: {str(e)}")

@app.post("/compress")
async def compress(file: UploadFile = File(...)):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="File must be a PDF.")
    
    content = await file.read()
    
    try:
        compressed_pdf = compress_pdf(content)
        return Response(
            content=compressed_pdf,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=compressed_{file.filename}"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error compressing PDF: {str(e)}")

@app.post("/convert/pdf-to-img")
async def pdf_to_img(file: UploadFile = File(...)):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="File must be a PDF.")
    
    content = await file.read()
    
    try:
        from utils.pdf_utils import pdf_to_images
        images = pdf_to_images(content)
        
        # Zip the images
        zip_buffer = io.BytesIO()
        with zipfile.ZipFile(zip_buffer, "a", zipfile.ZIP_DEFLATED, False) as zip_file:
            for i, img_bytes in enumerate(images):
                zip_file.writestr(f"page_{i+1}.png", img_bytes)
        
        zip_buffer.seek(0)
        return Response(
            content=zip_buffer.getvalue(),
            media_type="application/zip",
            headers={"Content-Disposition": f"attachment; filename=images_{file.filename}.zip"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error converting PDF to images: {str(e)}")

@app.post("/convert/img-to-pdf")
async def img_to_pdf(files: List[UploadFile] = File(...)):
    try:
        from utils.pdf_utils import images_to_pdf
        image_contents = []
        for file in files:
            image_contents.append(await file.read())
            
        pdf_bytes = images_to_pdf(image_contents)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=converted.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error converting images to PDF: {str(e)}")

@app.post("/convert/to-pdf")
async def to_pdf(file: UploadFile = File(...)):
    filename = file.filename.lower()
    content = await file.read()
    
    try:
        from utils.pdf_utils import docx_to_pdf, csv_to_pdf, markdown_to_pdf, create_pdf_from_text
        
        if filename.endswith(".docx"):
            pdf_bytes = docx_to_pdf(content)
        elif filename.endswith(".csv"):
            pdf_bytes = csv_to_pdf(content)
        elif filename.endswith(".md"):
            pdf_bytes = markdown_to_pdf(content.decode("utf-8"))
        elif filename.endswith(".txt"):
            pdf_bytes = create_pdf_from_text(content.decode("utf-8"))
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format for conversion to PDF.")
            
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={file.filename}.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error converting to PDF: {str(e)}")

@app.post("/create-pdf")
async def create_pdf(data: dict):
    """
    Creates a PDF from provided text.
    Expects json: {"text": "...", "title": "..."}
    """
    try:
        from utils.pdf_utils import create_pdf_from_text
        text = data.get("text", "")
        title = data.get("title", "Untitled Document")
        
        pdf_bytes = create_pdf_from_text(text, title)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={title.replace(' ', '_')}.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating PDF: {str(e)}")

@app.post("/organize")
async def organize(
    file: UploadFile = File(...),
    config: str = File(...) # JSON string of page config
):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="File must be a PDF.")
    
    content = await file.read()
    
    try:
        import json
        from utils.pdf_utils import organize_pdf
        
        page_config = json.loads(config)
        organized_pdf = organize_pdf(content, page_config)
        
        return Response(
            content=organized_pdf,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=organized_{file.filename}"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error organizing PDF: {str(e)}")

@app.post("/thumbnails")
async def get_thumbnails_route(file: UploadFile = File(...)):
    """Generates base64 PNG thumbnail images for all pages in a PDF document."""
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="File must be a PDF document.")
    
    content = await file.read()
    
    try:
        from utils.pdf_utils import get_pdf_thumbnails
        thumbnails = get_pdf_thumbnails(content)
        return {
            "total_pages": len(thumbnails),
            "thumbnails": thumbnails
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating page thumbnails: {str(e)}")

@app.post("/protect")
async def protect(
    file: UploadFile = File(...),

    password: str = Form(...)
):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="File must be a PDF.")
    
    content = await file.read()
    
    try:
        from utils.pdf_utils import protect_pdf
        protected_pdf = protect_pdf(content, password)
        
        return Response(
            content=protected_pdf,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=protected_{file.filename}"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error protecting PDF: {str(e)}")

@app.post("/convert/md-to-pdf")
async def md_to_pdf(data: dict):
    """
    Converts Markdown to PDF.
    Expects json: {"text": "...", "title": "..."}
    """
    try:
        from utils.pdf_utils import create_pdf_from_markdown
        text = data.get("text", "")
        title = data.get("title", "Untitled Document")
        
        pdf_bytes = create_pdf_from_markdown(text, title)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={title.replace(' ', '_')}.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error converting Markdown: {str(e)}")

@app.post("/convert/md-to-html")
async def md_to_html(data: dict):
    """
    Converts Markdown to HTML.
    """
    try:
        import markdown
        text = data.get("text", "")
        title = data.get("title", "Untitled")
        
        html_body = markdown.markdown(text, extensions=['extra'])
        full_html = f"<!DOCTYPE html><html><head><title>{title}</title></head><body>{html_body}</body></html>"
        
        return Response(
            content=full_html,
            media_type="text/html",
            headers={"Content-Disposition": f"attachment; filename={title.replace(' ', '_')}.html"}
        )
        return Response(
            content=full_html,
            media_type="text/html",
            headers={"Content-Disposition": f"attachment; filename={title.replace(' ', '_')}.html"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error converting to HTML: {str(e)}")

@app.post("/vault/encrypt")
async def vault_encrypt(
    file: UploadFile = File(...),
    password: str = Form(...)
):
    try:
        from utils.vault_utils import encrypt_file_content
        content = await file.read()
        encrypted_data = encrypt_file_content(content, password)
        
        # We append .locked to the original filename
        new_filename = f"{file.filename}.locked"
        
        return Response(
            content=encrypted_data,
            media_type="application/octet-stream",
            headers={"Content-Disposition": f"attachment; filename={new_filename}"}
        )
    except Exception as e:
         raise HTTPException(status_code=500, detail=f"Encryption failed: {str(e)}")

@app.post("/vault/decrypt")
async def vault_decrypt(
    file: UploadFile = File(...),
    password: str = Form(...)
):
    try:
        from utils.vault_utils import decrypt_file_content
        content = await file.read()
        decrypted_data = decrypt_file_content(content, password)
        
        # Remove .locked if present, otherwise prepend unlocked_
        original_name = file.filename
        if original_name.endswith(".locked"):
            new_filename = original_name[:-7]
        else:
            new_filename = f"unlocked_{original_name}"
            
        return Response(
            content=decrypted_data,
            media_type="application/octet-stream", # We don't know the type, let browser guess or user rename
            headers={"Content-Disposition": f"attachment; filename={new_filename}"}
        )
    except Exception as e:
         raise HTTPException(status_code=400, detail="Decryption failed. Wrong password or corrupted file.")

@app.get("/workflow/operations")
async def get_workflow_operations():
    """Returns metadata and parameter schemas for available workflow operations."""
    try:
        from utils.workflow_engine import registry
        return {"operations": registry.get_all_metadata()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch operations: {str(e)}")

@app.post("/workflow/execute")
async def execute_workflow_route(
    file: UploadFile = File(...),
    workflow_json: str = Form(...)
):
    """Executes a chain of PDF operations on an uploaded file."""
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Uploaded file must be a PDF document.")
        
    try:
        import json
        from utils.workflow_engine import WorkflowExecutor, WorkflowDefinition
        
        data = json.loads(workflow_json)
        workflow = WorkflowDefinition(**data)
        
        pdf_bytes = await file.read()
        executor = WorkflowExecutor()
        
        result_bytes = executor.execute(pdf_bytes, workflow)
        
        output_filename = f"workflow_{file.filename}"
        return Response(
            content=result_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={output_filename}"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Workflow execution failed: {str(e)}")

@app.post("/diff")
async def compare_pdfs(
    file1: UploadFile = File(...),
    file2: UploadFile = File(...)
):
    """Compares two PDF documents and returns structural, page count, and textual diffs."""
    if file1.content_type != "application/pdf" or file2.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Both files must be PDF documents.")

    try:
        import difflib
        from pypdf import PdfReader

        bytes1 = await file1.read()
        bytes2 = await file2.read()

        reader1 = PdfReader(io.BytesIO(bytes1))
        reader2 = PdfReader(io.BytesIO(bytes2))

        pages1_count = len(reader1.pages)
        pages2_count = len(reader2.pages)

        page_diffs = []
        max_pages = max(pages1_count, pages2_count)

        text1_full = ""
        text2_full = ""

        for idx in range(max_pages):
            p1_text = reader1.pages[idx].extract_text() or "" if idx < pages1_count else ""
            p2_text = reader2.pages[idx].extract_text() or "" if idx < pages2_count else ""

            text1_full += p1_text + "\n"
            text2_full += p2_text + "\n"

            if idx >= pages1_count:
                status = "added"
            elif idx >= pages2_count:
                status = "removed"
            elif p1_text.strip() == p2_text.strip():
                status = "identical"
            else:
                status = "modified"

            page_diffs.append({
                "page": idx + 1,
                "status": status,
                "file1_char_count": len(p1_text),
                "file2_char_count": len(p2_text)
            })

        diff_lines = list(difflib.unified_diff(
            text1_full.splitlines(),
            text2_full.splitlines(),
            fromfile=file1.filename,
            tofile=file2.filename,
            lineterm=""
        ))

        additions = sum(1 for line in diff_lines if line.startswith("+") and not line.startswith("+++"))
        deletions = sum(1 for line in diff_lines if line.startswith("-") and not line.startswith("---"))

        total_lines = max(len(text1_full.splitlines()), len(text2_full.splitlines())) or 1
        similarity_ratio = round(difflib.SequenceMatcher(None, text1_full, text2_full).ratio() * 100, 1)

        return {
            "file1_name": file1.filename,
            "file2_name": file2.filename,
            "file1_pages": pages1_count,
            "file2_pages": pages2_count,
            "similarity_ratio": similarity_ratio,
            "summary": {
                "additions_count": additions,
                "deletions_count": deletions,
                "page_count_diff": pages2_count - pages1_count
            },
            "page_diffs": page_diffs,
            "diff_preview": diff_lines[:150] # First 150 diff lines
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF diff comparison failed: {str(e)}")

@app.post("/create-canvas-pdf")
async def create_canvas_pdf_route(data: dict):
    """Generates a vector PDF document from Fabric.js JSON design schema."""
    try:
        import re
        from utils.canvas_utils import generate_pdf_from_canvas_json
        pdf_bytes = generate_pdf_from_canvas_json(data)
        
        raw_title = str(data.get("title", "canvas_document"))
        safe_title = re.sub(r'[^\w\-_]', '_', raw_title) or "canvas_document"
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={safe_title}.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Canvas PDF generation failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)



