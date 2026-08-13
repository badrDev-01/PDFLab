import React, { useState } from 'react';
import { Upload, FileImage, FileDown, Loader2, ArrowRightLeft, Plus, X, Image as ImageIcon } from 'lucide-react';
import { motion, Reorder } from 'framer-motion';

export const ConvertTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [mode, setMode] = useState<'pdf-to-img' | 'img-to-pdf' | 'to-pdf'>('pdf-to-img');
    const [pdfFile, setPdfFile] = useState<File | null>(null);
    const [sourceFile, setSourceFile] = useState<File | null>(null);
    const [imgFiles, setImgFiles] = useState<File[]>([]);
    const [isConverting, setIsConverting] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

    const handlePdfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setPdfFile(e.target.files[0]);
            setDownloadUrl(null);
        }
    };

    const handleSourceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setSourceFile(e.target.files[0]);
            setDownloadUrl(null);
        }
    };

    const handleImgChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setImgFiles([...imgFiles, ...Array.from(e.target.files)]);
            setDownloadUrl(null);
        }
    };

    const removeImg = (index: number) => {
        setImgFiles(imgFiles.filter((_, i) => i !== index));
        setDownloadUrl(null);
    };

    const handleConvert = async () => {
        setIsConverting(true);
        const formData = new FormData();

        try {
            let endpoint = '';
            let downloadName = 'converted.pdf';

            if (mode === 'pdf-to-img') {
                if (!pdfFile) return;
                formData.append('file', pdfFile);
                endpoint = '/convert/pdf-to-img';
                downloadName = 'images.zip';
            } else if (mode === 'img-to-pdf') {
                if (imgFiles.length === 0) return;
                imgFiles.forEach(f => formData.append('files', f));
                endpoint = '/convert/img-to-pdf';
            } else if (mode === 'to-pdf') {
                if (!sourceFile) return;
                formData.append('file', sourceFile);
                endpoint = '/convert/to-pdf';
                downloadName = `${sourceFile.name}.pdf`;
            }

            const response = await fetch(`http://localhost:8000${endpoint}`, {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Conversion failed');
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);

            // Auto download
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', downloadName);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error: any) {
            console.error('Error converting:', error);
            alert(error.message || 'Failed to convert. Please ensure the backend is running.');
        } finally {
            setIsConverting(false);
        }
    };

    return (
        <div className="tool-container" style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
            <button onClick={onBack} style={{ marginBottom: '2rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>
                &larr; Back to Dashboard
            </button>

            <div className="glass-card" style={{ textAlign: 'center' }}>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
                    <button
                        onClick={() => { setMode('pdf-to-img'); setDownloadUrl(null); }}
                        style={{
                            background: mode === 'pdf-to-img' ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                            color: '#fff', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '8px'
                        }}
                    >
                        PDF to Image
                    </button>
                    <button
                        onClick={() => { setMode('img-to-pdf'); setDownloadUrl(null); }}
                        style={{
                            background: mode === 'img-to-pdf' ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                            color: '#fff', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '8px'
                        }}
                    >
                        Image to PDF
                    </button>
                    <button
                        onClick={() => { setMode('to-pdf'); setDownloadUrl(null); }}
                        style={{
                            background: mode === 'to-pdf' ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                            color: '#fff', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '8px'
                        }}
                    >
                        Any to PDF
                    </button>
                </div>

                <h2 style={{ marginBottom: '1rem' }}>
                    {mode === 'pdf-to-img' ? 'PDF to Image' : mode === 'img-to-pdf' ? 'Image to PDF' : 'Docs to PDF'}
                </h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                    {mode === 'pdf-to-img' ? 'Convert PDF pages to high-quality PNG images.' :
                        mode === 'img-to-pdf' ? 'Combine multiple images into a single PDF document.' :
                            'Convert Word, CSV, TXT, or Markdown to PDF.'}
                </p>

                {mode === 'pdf-to-img' && (
                    <div style={{ padding: '1rem' }}>
                        {!pdfFile ? (
                            <div
                                onClick={() => document.getElementById('pdf-upload')?.click()}
                                style={{ border: '2px dashed var(--border-color)', borderRadius: '16px', padding: '3rem', cursor: 'pointer' }}
                            >
                                <Upload size={48} style={{ color: 'var(--accent-primary)', marginBottom: '1rem' }} />
                                <p>Select PDF for conversion</p>
                                <input type="file" id="pdf-upload" accept=".pdf" onChange={handlePdfChange} style={{ display: 'none' }} />
                            </div>
                        ) : (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ background: 'var(--bg-primary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem', textAlign: 'left' }}>
                                    <ImageIcon size={32} color="var(--accent-primary)" />
                                    <div>
                                        <strong>{pdfFile.name}</strong>
                                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{(pdfFile.size / 1024 / 1024).toFixed(2)} MB</p>
                                    </div>
                                </div>
                                {!downloadUrl ? (
                                    <button onClick={handleConvert} disabled={isConverting} style={{ width: '100%', padding: '1rem', background: 'var(--accent-primary)', border: 'none', color: '#fff' }}>
                                        {isConverting ? <><Loader2 className="animate-spin" size={20} /> Converting pages...</> : <><ArrowRightLeft size={20} /> Convert to Images (ZIP)</>}
                                    </button>
                                ) : (
                                    <div style={{ display: 'flex', gap: '1rem' }}>
                                        <a href={downloadUrl} download="images.zip" style={{ flex: 1, padding: '1rem', background: 'var(--success)', color: '#fff', borderRadius: '12px', textDecoration: 'none', fontWeight: 'bold' }}>
                                            <FileDown size={20} /> Download ZIP
                                        </a>
                                        <button onClick={() => { setPdfFile(null); setDownloadUrl(null); }} style={{ background: 'transparent', border: '1px solid var(--border-color)' }}>Reset</button>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </div>
                )}

                {mode === 'to-pdf' && (
                    <div style={{ padding: '1rem' }}>
                        {!sourceFile ? (
                            <div
                                onClick={() => document.getElementById('source-upload')?.click()}
                                style={{ border: '2px dashed var(--border-color)', borderRadius: '16px', padding: '3rem', cursor: 'pointer' }}
                            >
                                <Upload size={48} style={{ color: 'var(--accent-primary)', marginBottom: '1rem' }} />
                                <p>Select DOCX, CSV, TXT, or MD</p>
                                <input type="file" id="source-upload" accept=".docx,.csv,.txt,.md" onChange={handleSourceChange} style={{ display: 'none' }} />
                            </div>
                        ) : (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ background: 'var(--bg-primary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem', textAlign: 'left' }}>
                                    <FileDown size={32} color="var(--accent-primary)" />
                                    <div>
                                        <strong>{sourceFile.name}</strong>
                                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{(sourceFile.size / 1024).toFixed(2)} KB</p>
                                    </div>
                                </div>
                                {!downloadUrl ? (
                                    <button onClick={handleConvert} disabled={isConverting} style={{ width: '100%', padding: '1rem', background: 'var(--accent-primary)', border: 'none', color: '#fff' }}>
                                        {isConverting ? <><Loader2 className="animate-spin" size={20} /> Converting...</> : <><ArrowRightLeft size={20} /> Convert to PDF</>}
                                    </button>
                                ) : (
                                    <div style={{ display: 'flex', gap: '1rem' }}>
                                        <a href={downloadUrl} download={`${sourceFile.name}.pdf`} style={{ flex: 1, padding: '1rem', background: 'var(--success)', color: '#fff', borderRadius: '12px', textDecoration: 'none', fontWeight: 'bold' }}>
                                            <FileDown size={20} /> Download PDF
                                        </a>
                                        <button onClick={() => { setSourceFile(null); setDownloadUrl(null); }} style={{ background: 'transparent', border: '1px solid var(--border-color)' }}>Reset</button>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </div>
                )}

                {mode === 'img-to-pdf' && (
                    <div style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem', justifyContent: 'center' }}>
                            <Reorder.Group axis="x" values={imgFiles} onReorder={setImgFiles} style={{ display: 'flex', gap: '1rem', listStyle: 'none', flexWrap: 'wrap' }}>
                                {imgFiles.map((file, index) => (
                                    <Reorder.Item key={file.name + index} value={file}>
                                        <div style={{ position: 'relative', width: '100px', height: '100px', background: 'var(--bg-secondary)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <FileImage size={24} color="var(--accent-primary)" />
                                            <button onClick={() => removeImg(index)} style={{ position: 'absolute', top: '-5px', right: '-5px', padding: '0.2rem', borderRadius: '50%', background: 'var(--error)', border: 'none', color: '#fff', cursor: 'pointer' }}>
                                                <X size={12} />
                                            </button>
                                            <span style={{ position: 'absolute', bottom: '5px', fontSize: '0.6rem', color: 'var(--text-secondary)', width: '100%', textAlign: 'center', overflow: 'hidden', whiteSpace: 'nowrap' }}>{index + 1}</span>
                                        </div>
                                    </Reorder.Item>
                                ))}
                            </Reorder.Group>
                            <div
                                onClick={() => document.getElementById('img-upload')?.click()}
                                style={{ width: '100px', height: '100px', border: '2px dashed var(--border-color)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                            >
                                <Plus size={24} color="var(--text-secondary)" />
                                <input type="file" id="img-upload" multiple accept="image/*" onChange={handleImgChange} style={{ display: 'none' }} />
                            </div>
                        </div>

                        {imgFiles.length > 0 && (
                            <div style={{ background: 'var(--bg-primary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
                                {!downloadUrl ? (
                                    <button onClick={handleConvert} disabled={isConverting} style={{ width: '100%', padding: '1rem', background: 'var(--accent-secondary)', border: 'none', color: '#fff' }}>
                                        {isConverting ? <><Loader2 className="animate-spin" size={20} /> Building PDF...</> : <><FileDown size={20} /> Convert {imgFiles.length} Images to PDF</>}
                                    </button>
                                ) : (
                                    <div style={{ display: 'flex', gap: '1rem' }}>
                                        <a href={downloadUrl} download="converted.pdf" style={{ flex: 1, padding: '1rem', background: 'var(--success)', color: '#fff', borderRadius: '12px', textDecoration: 'none', fontWeight: 'bold' }}>
                                            <FileDown size={20} /> Download PDF
                                        </a>
                                        <button onClick={() => { setImgFiles([]); setDownloadUrl(null); }} style={{ background: 'transparent', border: '1px solid var(--border-color)' }}>Reset</button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
