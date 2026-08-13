import React, { useEffect, useRef, useState } from 'react';
import * as fabric from 'fabric';
import {
  Type,
  Image as ImageIcon,
  Link,
  Layers,
  FileDown,
  Trash2,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Loader2,
  Upload,
  CheckCircle2,
  Download,
  UploadCloud,
  Eye
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useWorkspace } from '../Workspace/WorkspaceContext';
import { PDFPreviewer } from '../Common/PDFPreviewer';

export const CanvasTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);

  const [documentTitle, setDocumentTitle] = useState('Canvas_Design_Document');
  const [selectedObject, setSelectedObject] = useState<fabric.Object | null>(null);

  // Text Styling States
  const [textInput, setTextInput] = useState('Double click to edit text');
  const [fontFamily, setFontFamily] = useState('Helvetica');
  const [fontSize, setFontSize] = useState(24);
  const [textColor, setTextColor] = useState('#1e293b');
  const [hyperlink, setHyperlink] = useState('');

  // Processing & Export States
  const [isGenerating, setIsGenerating] = useState(false);
  const [pdfResultUrl, setPdfResultUrl] = useState<string | null>(null);
  const [pdfResultSize, setPdfResultSize] = useState<number>(0);

  const { commitHistoryStep } = useWorkspace();

  useEffect(() => {
    if (!canvasRef.current) return;

    // Initialize Fabric Canvas (Standard Letter size ratio: 612 x 792)
    const canvas = new fabric.Canvas(canvasRef.current, {
      width: 612,
      height: 792,
      backgroundColor: '#ffffff'
    });

    fabricCanvasRef.current = canvas;

    const handleSelection = () => {
      const activeObj = canvas.getActiveObject();
      setSelectedObject(activeObj || null);
      if (activeObj) {
        if ('text' in activeObj) {
          setTextInput((activeObj as any).text || '');
          setFontSize((activeObj as any).fontSize || 24);
          setFontFamily((activeObj as any).fontFamily || 'Helvetica');
          setTextColor((activeObj as any).fill || '#1e293b');
        }
        setHyperlink((activeObj as any).hyperlink || '');
      } else {
        setHyperlink('');
      }
    };

    canvas.on('selection:created', handleSelection);
    canvas.on('selection:updated', handleSelection);
    canvas.on('selection:cleared', () => {
      setSelectedObject(null);
      setHyperlink('');
    });

    // Add Initial Welcome Text
    const welcomeText = new fabric.Textbox('PDFLab Visual Studio\nClick text to edit or attach links.', {
      left: 60,
      top: 60,
      width: 492,
      fontSize: 24,
      fontFamily: 'Helvetica',
      fill: '#1e293b',
      fontWeight: 'bold'
    });
    (welcomeText as any).hyperlink = 'https://pdflab.local';
    canvas.add(welcomeText);

    return () => {
      canvas.dispose();
    };
  }, []);

  const addText = () => {
    if (!fabricCanvasRef.current) return;
    const textObj = new fabric.Textbox(textInput || 'New Text Box', {
      left: 100,
      top: 150,
      width: 300,
      fontSize: fontSize,
      fontFamily: fontFamily,
      fill: textColor
    });
    (textObj as any).hyperlink = hyperlink;
    fabricCanvasRef.current.add(textObj);
    fabricCanvasRef.current.setActiveObject(textObj);
    fabricCanvasRef.current.renderAll();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !fabricCanvasRef.current) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const imgData = event.target?.result as string;
      fabric.Image.fromURL(imgData).then((imgObj) => {
        imgObj.scaleToWidth(250);
        imgObj.set({ left: 100, top: 200 });
        (imgObj as any).srcData = imgData;
        (imgObj as any).hyperlink = hyperlink;
        fabricCanvasRef.current?.add(imgObj);
        fabricCanvasRef.current?.setActiveObject(imgObj);
        fabricCanvasRef.current?.renderAll();
      });
    };
    reader.readAsDataURL(file);
  };

  const updateHyperlink = (url: string) => {
    setHyperlink(url);
    if (fabricCanvasRef.current && selectedObject) {
      (selectedObject as any).hyperlink = url;
      fabricCanvasRef.current.renderAll();
    }
  };

  const updateSelectedTextStyle = (key: string, value: any) => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    if ('set' in selectedObject) {
      selectedObject.set(key as any, value);
      fabricCanvasRef.current.renderAll();
    }
  };

  const deleteSelected = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    fabricCanvasRef.current.remove(selectedObject);
    fabricCanvasRef.current.discardActiveObject();
    fabricCanvasRef.current.renderAll();
    setSelectedObject(null);
  };

  const bringForward = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    fabricCanvasRef.current.bringObjectForward(selectedObject);
    fabricCanvasRef.current.renderAll();
  };

  const sendBackward = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    fabricCanvasRef.current.sendObjectBackwards(selectedObject);
    fabricCanvasRef.current.renderAll();
  };

  const exportDesignJSON = () => {
    if (!fabricCanvasRef.current) return;
    const canvas = fabricCanvasRef.current;
    const objects = canvas.getObjects().map((obj: any, idx: number) => ({
      id: obj.id || `el-${idx}`,
      type: obj.type === 'textbox' || obj.type === 'i-text' ? 'text' : obj.type,
      text: obj.text,
      left: obj.left,
      top: obj.top,
      width: obj.width * (obj.scaleX || 1),
      height: obj.height * (obj.scaleY || 1),
      fontSize: obj.fontSize,
      fontFamily: obj.fontFamily,
      fontWeight: obj.fontWeight,
      fill: obj.fill,
      angle: obj.angle,
      src: obj.srcData || obj._element?.src || obj.src || (typeof obj.toDataURL === 'function' ? obj.toDataURL() : ''),
      hyperlink: obj.hyperlink || '',
      zIndex: idx
    }));

    return {
      title: documentTitle,
      width: canvas.width,
      height: canvas.height,
      background: canvas.backgroundColor || '#ffffff',
      elements: objects
    };
  };

  const handleExportPDF = async () => {
    const designJSON = exportDesignJSON();
    if (!designJSON) return;

    setIsGenerating(true);
    setPdfResultUrl(null);

    try {
      const response = await fetch('http://localhost:8000/create-canvas-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(designJSON)
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.detail || `PDF generation failed (${response.status})`);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setPdfResultUrl(url);
      setPdfResultSize(blob.size);

      commitHistoryStep('Canvas PDF Created', url, `${documentTitle}.pdf`, blob.size);
    } catch (err: any) {
      alert(err.message || 'Error generating PDF from canvas.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="tool-container" style={{ padding: '2rem', maxWidth: '1300px', margin: '0 auto' }}>
      <button
        onClick={onBack}
        style={{ marginBottom: '1.5rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
      >
        &larr; Back to Dashboard
      </button>

      {/* Header Bar */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div>
          <h2 style={{ fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', margin: 0 }}>
            <Sparkles size={28} style={{ color: 'var(--accent-primary)' }} /> Visual Canvas Studio
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem', fontSize: '0.9rem' }}>
            Design documents visually with text formatting, uploaded images, and clickable PDF hyperlinks.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <input
            type="text"
            value={documentTitle}
            onChange={(e) => setDocumentTitle(e.target.value)}
            style={{
              padding: '0.6rem 1rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              fontWeight: '600'
            }}
          />

          <button
            onClick={handleExportPDF}
            disabled={isGenerating}
            style={{
              padding: '0.65rem 1.25rem',
              borderRadius: '8px',
              background: 'var(--accent-primary)',
              color: '#fff',
              border: 'none',
              fontWeight: '600',
              cursor: isGenerating ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            {isGenerating ? <Loader2 className="animate-spin" size={18} /> : <FileDown size={18} />} Generate Vector PDF
          </button>
        </div>
      </header>

      {/* Canvas Workspace Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '2rem' }}>
        {/* Left Toolbar & Properties Inspector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Add Text Card */}
          <div className="glass-card" style={{ padding: '1.25rem', borderRadius: '16px' }}>
            <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Type size={18} style={{ color: 'var(--accent-primary)' }} /> Add & Format Text
            </h4>

            <input
              type="text"
              value={textInput}
              onChange={(e) => {
                setTextInput(e.target.value);
                updateSelectedTextStyle('text', e.target.value);
              }}
              placeholder="Enter text..."
              style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', marginBottom: '0.75rem' }}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Font Family</label>
                <select
                  value={fontFamily}
                  onChange={(e) => {
                    setFontFamily(e.target.value);
                    updateSelectedTextStyle('fontFamily', e.target.value);
                  }}
                  style={{ width: '100%', padding: '0.4rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}
                >
                  <option value="Helvetica">Helvetica</option>
                  <option value="Times">Times-Roman</option>
                  <option value="Courier">Courier</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Font Size</label>
                <input
                  type="number"
                  value={fontSize}
                  onChange={(e) => {
                    const sz = Number(e.target.value);
                    setFontSize(sz);
                    updateSelectedTextStyle('fontSize', sz);
                  }}
                  style={{ width: '100%', padding: '0.4rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}
                />
              </div>
            </div>

            <div style={{ marginBottom: '0.75rem' }}>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Text Color</label>
              <input
                type="color"
                value={textColor}
                onChange={(e) => {
                  setTextColor(e.target.value);
                  updateSelectedTextStyle('fill', e.target.value);
                }}
                style={{ width: '100%', height: '36px', border: 'none', cursor: 'pointer', background: 'transparent' }}
              />
            </div>

            <button
              onClick={addText}
              style={{ width: '100%', padding: '0.6rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}
            >
              + Place Text on Canvas
            </button>
          </div>

          {/* Upload Image Card */}
          <div className="glass-card" style={{ padding: '1.25rem', borderRadius: '16px' }}>
            <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ImageIcon size={18} style={{ color: '#10b981' }} /> Insert Image
            </h4>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                padding: '1rem',
                border: '2px dashed var(--border-color)',
                borderRadius: '10px',
                cursor: 'pointer',
                textAlign: 'center'
              }}
            >
              <Upload size={20} style={{ color: '#10b981' }} />
              <span style={{ fontSize: '0.85rem' }}>Upload PNG/JPG Image</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
            </label>
          </div>

          {/* Clickable Hyperlink Inspector */}
          <div className="glass-card" style={{ padding: '1.25rem', borderRadius: '16px' }}>
            <h4 style={{ margin: '0 0 0.75rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Link size={18} style={{ color: '#f59e0b' }} /> Clickable PDF Link
            </h4>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
              Select an element on the canvas and attach an interactive URL annotation.
            </p>

            <input
              type="url"
              value={hyperlink}
              onChange={(e) => updateHyperlink(e.target.value)}
              placeholder="https://example.com"
              style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', marginBottom: '0.5rem' }}
            />
          </div>

          {/* Layer & Selection Controls */}
          {selectedObject && (
            <div className="glass-card" style={{ padding: '1.25rem', borderRadius: '16px' }}>
              <h4 style={{ margin: '0 0 0.75rem 0' }}>Layer & Position</h4>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <button onClick={bringForward} style={{ flex: 1, padding: '0.4rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.2rem' }}>
                  <ArrowUp size={14} /> Bring Forward
                </button>
                <button onClick={sendBackward} style={{ flex: 1, padding: '0.4rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.2rem' }}>
                  <ArrowDown size={14} /> Send Backward
                </button>
              </div>

              <button
                onClick={deleteSelected}
                style={{ width: '100%', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', border: '1px solid #ef4444', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
              >
                <Trash2 size={16} /> Delete Element
              </button>
            </div>
          )}
        </div>

        {/* Center Canvas Viewport */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
          <div
            style={{
              padding: '1.5rem',
              background: '#0d1117',
              borderRadius: '20px',
              border: '1px solid var(--border-color)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
              display: 'flex',
              justifyContent: 'center'
            }}
          >
            <canvas ref={canvasRef} style={{ borderRadius: '8px', boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }} />
          </div>

          {/* PDF Generation Output View */}
          {pdfResultUrl && (
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} style={{ width: '100%' }}>
              <h3 style={{ marginBottom: '1rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle2 size={24} /> PDF Successfully Generated!
              </h3>
              <PDFPreviewer url={pdfResultUrl} filename={`${documentTitle}.pdf`} />
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};
