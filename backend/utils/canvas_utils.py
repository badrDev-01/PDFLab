import io
import json
import base64
from typing import Dict, Any, List
from PIL import Image
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import ImageReader

FONT_MAP = {
  "Helvetica": "Helvetica",
  "Helvetica-Bold": "Helvetica-Bold",
  "Times": "Times-Roman",
  "Times-Bold": "Times-Bold",
  "Courier": "Courier",
  "Courier-Bold": "Courier-Bold",
  "Arial": "Helvetica",
  "Roboto": "Helvetica"
}

def hex_to_rgb(hex_color: str):
    """Converts #RRGGBB to (r, g, b) float tuple in range 0.0 - 1.0."""
    try:
        hex_color = str(hex_color).lstrip('#')
        if len(hex_color) == 3:
            hex_color = ''.join([c*2 for c in hex_color])
        return tuple(int(hex_color[i:i+2], 16) / 255.0 for i in (0, 2, 4))
    except Exception:
        return (0.0, 0.0, 0.0)

def generate_pdf_from_canvas_json(design_data: Dict[str, Any]) -> bytes:
    """
    Renders a vector PDF document from a Fabric.js JSON schema.
    Supports styled multiline text, base64 embedded images, transforms, and clickable hyperlinks.
    """
    output = io.BytesIO()
    width = float(design_data.get("width", 612))
    height = float(design_data.get("height", 792))
    bg_color = design_data.get("background", "#ffffff")

    c = canvas.Canvas(output, pagesize=(width, height))

    # Fill canvas background
    if bg_color and str(bg_color).startswith('#'):
        r, g, b = hex_to_rgb(bg_color)
        c.setFillColorRGB(r, g, b)
        c.rect(0, 0, width, height, fill=1, stroke=0)

    # Sort elements by zIndex / order
    elements = design_data.get("elements", [])
    if isinstance(elements, list):
        elements = sorted(elements, key=lambda el: el.get("zIndex", 0) if isinstance(el, dict) else 0)

    for el in elements:
        if not isinstance(el, dict):
            continue

        el_type = str(el.get("type", "")).lower()
        left = float(el.get("left", 0))
        top = float(el.get("top", 0))
        angle = float(el.get("angle", 0))
        hyperlink = str(el.get("hyperlink", "")).strip()

        # Canvas Top-Left (0,0) -> PDF Bottom-Left (0,0)
        pdf_y = height - top

        c.saveState()

        if el_type in ("text", "textbox", "i-text"):
            text_str = str(el.get("text", ""))
            font_family = str(el.get("fontFamily", "Helvetica"))
            font_weight = str(el.get("fontWeight", "normal")).lower()
            font_key = f"{font_family}-Bold" if "bold" in font_weight else font_family
            font_name = FONT_MAP.get(font_key, FONT_MAP.get(font_family, "Helvetica"))
            font_size = float(el.get("fontSize", 16))
            fill_color = str(el.get("fill", "#000000"))

            c.setFont(font_name, font_size)
            r, g, b = hex_to_rgb(fill_color)
            c.setFillColorRGB(r, g, b)

            lines = text_str.split('\n')
            line_height = font_size * 1.2
            max_line_w = 0.0

            if angle != 0:
                c.translate(left, pdf_y)
                c.rotate(-angle)
                for idx, line in enumerate(lines):
                    line_w = c.stringWidth(line, font_name, font_size)
                    if line_w > max_line_w:
                        max_line_w = line_w
                    c.drawString(0, -(font_size + (idx * line_height)), line)
            else:
                for idx, line in enumerate(lines):
                    line_w = c.stringWidth(line, font_name, font_size)
                    if line_w > max_line_w:
                        max_line_w = line_w
                    c.drawString(left, pdf_y - (font_size + (idx * line_height)), line)

            # Clickable PDF Hyperlink Annotation
            if hyperlink:
                total_text_h = len(lines) * line_height
                rect = (left, pdf_y - total_text_h - 2, left + max_line_w, pdf_y + 2)
                c.linkURL(hyperlink, rect, relative=1)

        elif el_type in ("image", "img"):
            src = str(el.get("src", ""))
            img_w = float(el.get("width", 100)) * float(el.get("scaleX", 1.0))
            img_h = float(el.get("height", 100)) * float(el.get("scaleY", 1.0))

            if src.startswith("data:image"):
                try:
                    header, base64_payload = src.split(",", 1)
                    img_bytes = base64.b64decode(base64_payload)
                    img_io = io.BytesIO(img_bytes)
                    img_reader = ImageReader(img_io)

                    if angle != 0:
                        c.translate(left, pdf_y)
                        c.rotate(-angle)
                        c.drawImage(img_reader, 0, -img_h, width=img_w, height=img_h, mask='auto')
                    else:
                        c.drawImage(img_reader, left, pdf_y - img_h, width=img_w, height=img_h, mask='auto')

                    # Clickable PDF Hyperlink Annotation
                    if hyperlink:
                        rect = (left, pdf_y - img_h, left + img_w, pdf_y)
                        c.linkURL(hyperlink, rect, relative=1)
                except Exception as img_err:
                    print(f"Error embedding canvas image: {img_err}")

        c.restoreState()

    c.showPage()
    c.save()
    return output.getvalue()

