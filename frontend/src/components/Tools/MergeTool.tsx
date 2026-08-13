import React, { useState } from 'react';
import { Upload, X, ArrowUp, ArrowDown, FileText, Loader2, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const MergeTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [files, setFiles] = useState<File[]>([]);
    const [isMerging, setIsMerging] = useState(false);
    const [mergedPdfUrl, setMergedPdfUrl] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const newFiles = Array.from(e.target.files).filter(f => f.type === 'application/pdf');
            setFiles(prev => [...prev, ...newFiles]);
            setMergedPdfUrl(null);
        }
    };

    const removeFile = (index: number) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
        setMergedPdfUrl(null);
    };

    const moveFile = (index: number, direction: 'up' | 'down') => {
        const newFiles = [...files];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex >= 0 && targetIndex < newFiles.length) {
            [newFiles[index], newFiles[targetIndex]] = [newFiles[targetIndex], newFiles[index]];
            setFiles(newFiles);
        }
    };

    const handleMerge = async () => {
        if (files.length < 2) return;

        setIsMerging(true);
        const formData = new FormData();
        files.forEach(file => formData.append('files', file));

        try {
            const response = await fetch('http://localhost:8000/merge', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) throw new Error('Merge failed');

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            setMergedPdfUrl(url);
        } catch (error) {
            console.error('Error merging:', error);
            alert('Failed to merge PDFs. Please ensure the backend is running.');
        } finally {
            setIsMerging(false);
        }
    };

    return (
        <div className="tool-container" style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
            <button onClick={onBack} style={{ marginBottom: '2rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>
                &larr; Back to Dashboard
            </button>

            <div className="glass-card" style={{ textAlign: 'center' }}>
                <h2 style={{ marginBottom: '1rem' }}>Merge PDFs</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                    Upload two or more PDF files and reorder them as needed.
                </p>

                <div
                    onClick={() => document.getElementById('file-upload')?.click()}
                    style={{
                        border: '2px dashed var(--border-color)',
                        borderRadius: '16px',
                        padding: '3rem',
                        cursor: 'pointer',
                        transition: 'border-color 0.2s',
                        marginBottom: '2rem'
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
                    onMouseOut={(e) => (e.currentTarget.style.borderColor = 'var(--border-color)')}
                >
                    <Upload size={48} style={{ color: 'var(--accent-primary)', marginBottom: '1rem' }} />
                    <p>Click to select PDF files</p>
                    <input
                        type="file"
                        id="file-upload"
                        multiple
                        accept=".pdf"
                        onChange={handleFileChange}
                        style={{ display: 'none' }}
                    />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', marginBottom: '2rem' }}>
                    <AnimatePresence>
                        {files.map((file, index) => (
                            <motion.div
                                key={`${file.name}-${index}`}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '1rem',
                                    padding: '1rem',
                                    background: 'var(--bg-primary)',
                                    borderRadius: '12px',
                                    border: '1px solid var(--border-color)'
                                }}
                            >
                                <FileText size={20} color="var(--accent-primary)" />
                                <span style={{ flex: 1, textAlign: 'left', fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {file.name}
                                </span>
                                <div style={{ display: 'flex', gap: '0.3rem' }}>
                                    <button onClick={() => moveFile(index, 'up')} disabled={index === 0} style={{ padding: '0.4rem', borderRadius: '6px' }}>
                                        <ArrowUp size={14} />
                                    </button>
                                    <button onClick={() => moveFile(index, 'down')} disabled={index === files.length - 1} style={{ padding: '0.4rem', borderRadius: '6px' }}>
                                        <ArrowDown size={14} />
                                    </button>
                                    <button onClick={() => removeFile(index)} style={{ padding: '0.4rem', borderRadius: '6px', color: 'var(--error)' }}>
                                        <X size={14} />
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>

                {files.length >= 2 && !mergedPdfUrl && (
                    <button
                        onClick={handleMerge}
                        disabled={isMerging}
                        style={{ width: '100%', justifyContent: 'center', background: 'var(--accent-primary)', color: '#fff', border: 'none' }}
                    >
                        {isMerging ? <><Loader2 className="animate-spin" size={20} /> Merging...</> : 'Merge Files'}
                    </button>
                )}

                {mergedPdfUrl && (
                    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                        <a
                            href={mergedPdfUrl}
                            download="merged.pdf"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.5rem',
                                padding: '1rem',
                                background: 'var(--success)',
                                color: '#fff',
                                borderRadius: '12px',
                                textDecoration: 'none',
                                fontWeight: '600'
                            }}
                        >
                            <Download size={20} /> Download Merged PDF
                        </a>
                    </motion.div>
                )}
            </div>
        </div>
    );
};
