import React, { useState } from 'react';
import { Upload, FileText, Loader2, Download, Scissors, Info } from 'lucide-react';
import { motion } from 'framer-motion';

export const SplitTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [file, setFile] = useState<File | null>(null);
    const [ranges, setRanges] = useState<string>('');
    const [isSplitting, setIsSplitting] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setDownloadUrl(null);
        }
    };

    const handleSplit = async () => {
        if (!file || !ranges) return;

        setIsSplitting(true);
        const formData = new FormData();
        formData.append('file', file);
        formData.append('ranges', ranges);

        try {
            const response = await fetch('http://localhost:8000/split', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) throw new Error('Split failed');

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);
        } catch (error) {
            console.error('Error splitting:', error);
            alert('Failed to split PDF. Please check the ranges and ensure the backend is running.');
        } finally {
            setIsSplitting(false);
        }
    };

    return (
        <div className="tool-container" style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
            <button onClick={onBack} style={{ marginBottom: '2rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>
                &larr; Back to Dashboard
            </button>

            <div className="glass-card" style={{ textAlign: 'center' }}>
                <h2 style={{ marginBottom: '1rem' }}>Split PDF</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                    Extract certain pages or split into multiple files based on ranges.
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
                        <p>Select PDF to split</p>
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

                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                Page Ranges (e.g., "1, 3-5, 8")
                            </label>
                            <input
                                type="text"
                                placeholder="1, 3-5, 8"
                                value={ranges}
                                onChange={(e) => setRanges(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.8rem',
                                    borderRadius: '8px',
                                    border: '1px solid var(--border-color)',
                                    background: 'var(--bg-secondary)',
                                    color: 'var(--text-primary)'
                                }}
                            />
                            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', marginTop: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                                <Info size={14} style={{ marginTop: '0.1rem' }} />
                                <span>Entering multiple ranges will result in a ZIP file containing each split part as a separate PDF.</span>
                            </div>
                        </div>

                        {!downloadUrl ? (
                            <button
                                onClick={handleSplit}
                                disabled={isSplitting || !ranges}
                                style={{
                                    width: '100%',
                                    justifyContent: 'center',
                                    background: 'var(--accent-primary)',
                                    color: '#fff',
                                    border: 'none',
                                    padding: '1rem'
                                }}
                            >
                                {isSplitting ? <><Loader2 className="animate-spin" size={20} /> Splitting...</> : <><Scissors size={20} /> Split PDF</>}
                            </button>
                        ) : (
                            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                                <a
                                    href={downloadUrl}
                                    download={ranges.includes(',') || ranges.includes('-') ? 'splits.zip' : 'split.pdf'}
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
                                    <Download size={20} /> Download Result
                                </a>
                                <button
                                    onClick={() => setDownloadUrl(null)}
                                    style={{ width: '100%', marginTop: '1rem', background: 'transparent', border: '1px solid var(--border-color)' }}
                                >
                                    Split Again
                                </button>
                            </motion.div>
                        )}
                    </motion.div>
                )}
            </div>
        </div>
    );
};
