import io
import json
from typing import Callable, Dict, List, Any, Optional
from pydantic import BaseModel, Field
from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter

# Import existing helpers from pdf_utils
from utils.pdf_utils import (
    compress_pdf,
    protect_pdf,
    organize_pdf,
    extract_text_from_pdf,
    split_pdf,
    merge_pdfs
)


# --- Pydantic Data Models ---

class WorkflowStep(BaseModel):
    id: str
    operation: str
    params: Dict[str, Any] = Field(default_factory=dict)


class WorkflowDefinition(BaseModel):
    name: str = "Custom PDF Workflow"
    description: str = ""
    steps: List[WorkflowStep]


# --- Operation Registry ---

OperationHandler = Callable[[io.BytesIO, Dict[str, Any]], io.BytesIO]


class OperationRegistry:
    def __init__(self):
        self._registry: Dict[str, OperationHandler] = {}
        self._metadata: Dict[str, Dict[str, Any]] = {}

    def register(self, name: str, display_name: str, description: str, param_schema: List[Dict[str, Any]]):
        """Decorator to register a PDF operation with metadata for the UI."""
        def decorator(func: OperationHandler) -> OperationHandler:
            self._registry[name] = func
            self._metadata[name] = {
                "name": name,
                "display_name": display_name,
                "description": description,
                "params": param_schema
            }
            return func
        return decorator

    def get(self, name: str) -> OperationHandler:
        if name not in self._registry:
            raise ValueError(f"Operation '{name}' is not registered in the workflow engine.")
        return self._registry[name]

    def get_all_metadata(self) -> List[Dict[str, Any]]:
        return list(self._metadata.values())


registry = OperationRegistry()


# --- Operation Handlers ---

@registry.register(
    name="rotate",
    display_name="Rotate Pages",
    description="Rotate pages clockwise or counter-clockwise.",
    param_schema=[
        {
            "name": "degrees",
            "type": "select",
            "label": "Rotation Angle",
            "default": 90,
            "options": [
                {"label": "90° Clockwise", "value": 90},
                {"label": "180° Flip", "value": 180},
                {"label": "270° Counter-Clockwise", "value": 270}
            ]
        }
    ]
)
def rotate_operation(input_pdf: io.BytesIO, params: Dict[str, Any]) -> io.BytesIO:
    degrees = int(params.get("degrees", 90))
    reader = PdfReader(input_pdf)
    writer = PdfWriter()

    for page in reader.pages:
        page.rotate(degrees)
        writer.add_page(page)

    output = io.BytesIO()
    writer.write(output)
    output.seek(0)
    return output


@registry.register(
    name="watermark",
    display_name="Add Watermark",
    description="Overlay diagonal text watermark across pages.",
    param_schema=[
        {
            "name": "text",
            "type": "text",
            "label": "Watermark Text",
            "default": "CONFIDENTIAL"
        },
        {
            "name": "opacity",
            "type": "number",
            "label": "Opacity (0.1 - 1.0)",
            "default": 0.3,
            "min": 0.1,
            "max": 1.0,
            "step": 0.1
        },
        {
            "name": "font_size",
            "type": "number",
            "label": "Font Size",
            "default": 48
        }
    ]
)
def watermark_operation(input_pdf: io.BytesIO, params: Dict[str, Any]) -> io.BytesIO:
    text = str(params.get("text", "CONFIDENTIAL"))
    opacity = float(params.get("opacity", 0.3))
    font_size = int(params.get("font_size", 48))

    watermark_io = io.BytesIO()
    c = canvas.Canvas(watermark_io, pagesize=letter)
    c.setFillColorRGB(0.5, 0.5, 0.5, opacity)
    c.setFont("Helvetica-Bold", font_size)
    c.saveState()
    c.translate(300, 400)
    c.rotate(45)
    c.drawCentredString(0, 0, text)
    c.restoreState()
    c.save()
    watermark_io.seek(0)

    watermark_reader = PdfReader(watermark_io)
    watermark_page = watermark_reader.pages[0]

    reader = PdfReader(input_pdf)
    writer = PdfWriter()

    for page in reader.pages:
        page.merge_page(watermark_page)
        writer.add_page(page)

    output = io.BytesIO()
    writer.write(output)
    output.seek(0)
    return output


@registry.register(
    name="compress",
    display_name="Compress PDF",
    description="Optimize PDF streams for reduced file size.",
    param_schema=[]
)
def compress_operation(input_pdf: io.BytesIO, params: Dict[str, Any]) -> io.BytesIO:
    compressed_bytes = compress_pdf(input_pdf.getvalue())
    return io.BytesIO(compressed_bytes)


@registry.register(
    name="protect",
    display_name="Protect with Password",
    description="Encrypt PDF using a password.",
    param_schema=[
        {
            "name": "password",
            "type": "password",
            "label": "Password",
            "default": ""
        }
    ]
)
def protect_operation(input_pdf: io.BytesIO, params: Dict[str, Any]) -> io.BytesIO:
    password = str(params.get("password", ""))
    if not password:
        return input_pdf
    protected_bytes = protect_pdf(input_pdf.getvalue(), password)
    return io.BytesIO(protected_bytes)


@registry.register(
    name="reverse_pages",
    display_name="Reverse Page Order",
    description="Invert the sequence of pages from back to front.",
    param_schema=[]
)
def reverse_pages_operation(input_pdf: io.BytesIO, params: Dict[str, Any]) -> io.BytesIO:
    reader = PdfReader(input_pdf)
    writer = PdfWriter()

    for page in reversed(reader.pages):
        writer.add_page(page)

    output = io.BytesIO()
    writer.write(output)
    output.seek(0)
    return output


@registry.register(
    name="create_canvas_pdf",
    display_name="Generate Canvas PDF",
    description="Generate a PDF document from visual canvas JSON design.",
    param_schema=[
        {
            "name": "design_json",
            "type": "json",
            "label": "Canvas Design JSON Data",
            "default": {}
        }
    ]
)
def create_canvas_pdf_operation(input_pdf: io.BytesIO, params: Dict[str, Any]) -> io.BytesIO:
    from utils.canvas_utils import generate_pdf_from_canvas_json
    design_data = params.get("design_json", {})
    if isinstance(design_data, str):
        design_data = json.loads(design_data)
    pdf_bytes = generate_pdf_from_canvas_json(design_data)
    return io.BytesIO(pdf_bytes)



# --- Workflow Executor ---

class WorkflowExecutor:
    def __init__(self, op_registry: OperationRegistry = registry):
        self.registry = op_registry

    def execute(self, initial_pdf_bytes: bytes, workflow: WorkflowDefinition) -> bytes:
        """Executes a chain of PDF operations sequentially."""
        current_stream = io.BytesIO(initial_pdf_bytes)

        for index, step in enumerate(workflow.steps):
            handler = self.registry.get(step.operation)
            try:
                current_stream = handler(current_stream, step.params)
            except Exception as exc:
                raise RuntimeError(
                    f"Step {index + 1} ({step.operation}) failed: {str(exc)}"
                ) from exc

        return current_stream.getvalue()
