import React, { useState } from 'react';
import { Upload, FileText, Loader2, Download, Search, Copy, Check, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export const OCRTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [file, setFile] = useState<File | null>(null);
    const [useOCR, setUseOCR] = useState(false);
    const [isExtracting, setIsExtracting] = useState(false);
    const [extractedText, setExtractedText] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setExtractedText(null);
        }
    };

    const handleExtract = async () => {
        if (!file) return;

        setIsExtracting(true);
        const formData = new FormData();
        formData.append('file', file);
        formData.append('use_ocr', String(useOCR));

        try {
            const response = await fetch('http://localhost:8000/extract-text', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail || 'Extraction failed');
            }

            const data = await response.json();
            setExtractedText(data.text);
        } catch (error: any) {
            console.error('Error extracting:', error);
            alert(error.message || 'Failed to extract text. Please ensure the backend is running and Tesseract is installed if using OCR.');
        } finally {
            setIsExtracting(false);
        }
    };

    const copyToClipboard = () => {
        if (extractedText) {
            navigator.clipboard.writeText(extractedText);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const downloadAsTxt = () => {
        if (extractedText) {
            const element = document.createElement("a");
            const fileBlob = new Blob([extractedText], { type: 'text/plain' });
            element.href = URL.createObjectURL(fileBlob);
            element.download = "extracted_text.txt";
            document.body.appendChild(element);
            element.click();
        }
    };

    return (
        <div className="tool-container" style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
            <button onClick={onBack} style={{ marginBottom: '2rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>
                &larr; Back to Dashboard
            </button>

            <div className="glass-card" style={{ textAlign: 'center' }}>
                <h2 style={{ marginBottom: '1rem' }}>Extract Text / OCR</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                    Retrieve text from any PDF, selectable or scanned images.
                </p>

                {!file ? (
                    <div
                        onClick={() => document.getElementById('file-upload')?.click()}
                        style={{
                            border: '2px dashed var(--border-color)',
                            borderRadius: '16px',
                            padding: '3rem',
                            cursor: 'pointer',
                            transition: 'border-color 0.2s'
                        }}
                        onMouseOver={(e) => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
                        onMouseOut={(e) => (e.currentTarget.style.borderColor = 'var(--border-color)')}
                    >
                        <Upload size={48} style={{ color: 'var(--accent-primary)', marginBottom: '1rem' }} />
                        <p>Select PDF for extraction</p>
                        <input
                            type="file"
                            id="file-upload"
                            accept=".pdf"
                            onChange={handleFileChange}
                            style={{ display: 'none' }}
                        />
                    </div>
                ) : (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        style={{
                            background: 'var(--bg-primary)',
                            borderRadius: '16px',
                            padding: '2rem',
                            border: '1px solid var(--border-color)',
                            textAlign: 'left'
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                            <FileText size={32} color="var(--accent-primary)" />
                            <div>
                                <strong style={{ display: 'block' }}>{file.name}</strong>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                                    {(file.size / 1024 / 1024).toFixed(2)} MB
                                </span>
                            </div>
                            <button
                                onClick={() => setFile(null)}
                                style={{ marginLeft: 'auto', padding: '0.4rem', background: 'transparent', border: 'none', color: 'var(--error)' }}
                            >
                                Change
                            </button>
                        </div>

                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1rem',
                            background: 'var(--bg-secondary)',
                            padding: '0.8rem',
                            borderRadius: '12px',
                            marginBottom: '1.5rem',
                            cursor: 'pointer'
                        }}
                            onClick={() => setUseOCR(!useOCR)}
                        >
                            <div style={{
                                width: '18px',
                                height: '18px',
                                borderRadius: '4px',
                                border: '2px solid var(--accent-primary)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: useOCR ? 'var(--accent-primary)' : 'transparent'
                            }}>
                                {useOCR && <Check size={14} color="#fff" />}
                            </div>
                            <div style={{ flex: 1 }}>
                                <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>Deep OCR Scan</span>
                                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Use this for scanned documents or images in PDFs.</p>
                            </div>
                        </div>

                        {!extractedText ? (
                            <button
                                onClick={handleExtract}
                                disabled={isExtracting}
                                style={{
                                    width: '100%',
                                    justifyContent: 'center',
                                    background: 'var(--accent-primary)',
                                    color: '#fff',
                                    border: 'none',
                                    padding: '1rem'
                                }}
                            >
                                {isExtracting ? (
                                    <>
                                        <Loader2 className="animate-spin" size={20} />
                                        {useOCR ? 'Processing OCR (This may take a while)...' : 'Extracting Text...'}
                                    </>
                                ) : (
                                    <>
                                        <Search size={20} /> {useOCR ? 'Run OCR Scan' : 'Fast Text Extract'}
                                    </>
                                )}
                            </button>
                        ) : (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                                    <button onClick={copyToClipboard} style={{ flex: 1, padding: '0.6rem', background: 'var(--bg-secondary)' }}>
                                        {copied ? <><Check size={16} /> Copied!</> : <><Copy size={16} /> Copy to Clipboard</>}
                                    </button>
                                    <button onClick={downloadAsTxt} style={{ flex: 1, padding: '0.6rem', background: 'var(--success)', border: 'none', color: '#fff' }}>
                                        <Download size={16} /> Download .TXT
                                    </button>
                                </div>
                                <div style={{
                                    maxHeight: '300px',
                                    overflowY: 'auto',
                                    padding: '1rem',
                                    background: 'var(--bg-secondary)',
                                    borderRadius: '12px',
                                    fontSize: '0.85rem',
                                    whiteSpace: 'pre-wrap',
                                    color: 'var(--text-secondary)',
                                    border: '1px solid var(--border-color)'
                                }}>
                                    {extractedText || "No text could be extracted."}
                                </div>
                                <button
                                    onClick={() => setExtractedText(null)}
                                    style={{ width: '100%', marginTop: '1rem', background: 'transparent', border: '1px solid var(--border-color)' }}
                                >
                                    Extract Again
                                </button>
                            </motion.div>
                        )}

                        {useOCR && (
                            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '1rem', color: '#f59e0b', fontSize: '0.75rem' }}>
                                <AlertCircle size={14} />
                                <span>Requires Tesseract OCR installed on the system.</span>
                            </div>
                        )}
                    </motion.div>
                )}
            </div>
        </div>
    );
};
