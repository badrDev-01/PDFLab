import React, { useState } from 'react';
import { Upload, FileText, Loader2, Download, Languages, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';

const languages = [
    { code: 'en', name: 'English' },
    { code: 'fr', name: 'French' },
    { code: 'es', name: 'Spanish' },
    { code: 'de', name: 'German' },
    { code: 'it', name: 'Italian' },
    { code: 'ar', name: 'Arabic' },
];

export const TranslateTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [file, setFile] = useState<File | null>(null);
    const [sourceLang, setSourceLang] = useState('en');
    const [targetLang, setTargetLang] = useState('fr');
    const [isTranslating, setIsTranslating] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setDownloadUrl(null);
        }
    };

    const handleTranslate = async () => {
        if (!file) return;

        setIsTranslating(true);
        const formData = new FormData();
        formData.append('file', file);
        formData.append('from_lang', sourceLang);
        formData.append('to_lang', targetLang);

        try {
            const response = await fetch('http://localhost:8000/translate', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) throw new Error('Translation failed');

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);
        } catch (error) {
            console.error('Error translating:', error);
            alert('Failed to translate PDF. Please ensure the backend is running and has enough resources.');
        } finally {
            setIsTranslating(false);
        }
    };

    return (
        <div className="tool-container" style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
            <button onClick={onBack} style={{ marginBottom: '2rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>
                &larr; Back to Dashboard
            </button>

            <div className="glass-card" style={{ textAlign: 'center' }}>
                <h2 style={{ marginBottom: '1rem' }}>PDF Translation</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                    Translate your PDF content locally while preserving privacy.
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
                        <p>Select PDF to translate</p>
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

                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
                            <div style={{ flex: 1 }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Source</label>
                                <select
                                    value={sourceLang}
                                    onChange={(e) => setSourceLang(e.target.value)}
                                    style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: '#fff' }}
                                >
                                    {languages.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
                                </select>
                            </div>
                            <ChevronRight size={20} style={{ marginTop: '1.5rem', color: 'var(--text-secondary)' }} />
                            <div style={{ flex: 1 }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Target</label>
                                <select
                                    value={targetLang}
                                    onChange={(e) => setTargetLang(e.target.value)}
                                    style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: '#fff' }}
                                >
                                    {languages.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
                                </select>
                            </div>
                        </div>

                        {!downloadUrl ? (
                            <button
                                onClick={handleTranslate}
                                disabled={isTranslating}
                                style={{
                                    width: '100%',
                                    justifyContent: 'center',
                                    background: 'var(--accent-primary)',
                                    color: '#fff',
                                    border: 'none',
                                    padding: '1rem'
                                }}
                            >
                                {isTranslating ? (
                                    <>
                                        <Loader2 className="animate-spin" size={20} />
                                        Translating... (Installing models if needed)
                                    </>
                                ) : (
                                    <>
                                        <Languages size={20} /> Translate PDF
                                    </>
                                )}
                            </button>
                        ) : (
                            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                                <a
                                    href={downloadUrl}
                                    download={`translated_${targetLang}.pdf`}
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
                                    <Download size={20} /> Download Translated PDF
                                </a>
                                <button
                                    onClick={() => setDownloadUrl(null)}
                                    style={{ width: '100%', marginTop: '1rem', background: 'transparent', border: '1px solid var(--border-color)' }}
                                >
                                    Translate Another
                                </button>
                            </motion.div>
                        )}
                    </motion.div>
                )}
            </div>
        </div>
    );
};
