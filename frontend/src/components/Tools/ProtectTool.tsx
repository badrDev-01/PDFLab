import React, { useState } from 'react';
import { Upload, FileDown, Shield, Loader2, Lock } from 'lucide-react';
import { motion } from 'framer-motion';

export const ProtectTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [file, setFile] = useState<File | null>(null);
    const [password, setPassword] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) setFile(e.target.files[0]);
    };

    const handleProtect = async () => {
        if (!file || !password) return;

        setIsProcessing(true);
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('password', password);

            const response = await fetch('http://localhost:8000/protect', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) throw new Error('Protection failed');

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);
        } catch (error) {
            console.error('Error protecting PDF:', error);
            alert('Failed to protect PDF. Please ensure the backend is running.');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="tool-container"
            style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}
        >
            <button onClick={onBack} style={{ marginBottom: '2rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>
                &larr; Back to Dashboard
            </button>

            <div className="glass-card" style={{ textAlign: 'center' }}>
                <div style={{ marginBottom: '2rem' }}>
                    <Shield size={48} style={{ color: 'var(--accent-primary)', marginBottom: '1rem' }} />
                    <h2>Protect PDF</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>Encrypt your PDF with a secure password.</p>
                </div>

                {!file ? (
                    <div
                        style={{ border: '2px dashed var(--border-color)', borderRadius: '12px', padding: '3rem', cursor: 'pointer' }}
                        onClick={() => document.getElementById('file-upload')?.click()}
                    >
                        <Upload size={48} style={{ margin: '0 auto 1rem', color: 'var(--text-secondary)' }} />
                        <p>Click to upload a PDF</p>
                        <input type="file" id="file-upload" accept=".pdf" style={{ display: 'none' }} onChange={handleFileUpload} />
                    </div>
                ) : (
                    !downloadUrl ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '400px', margin: '0 auto' }}>
                            <div style={{ padding: '1rem', background: 'var(--bg-primary)', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{ width: '40px', height: '40px', background: 'rgba(255,0,0,0.1)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ff5555' }}>
                                    PDF
                                </div>
                                <div style={{ textAlign: 'left', flex: 1 }}>
                                    <div style={{ fontWeight: 'bold' }}>{file.name}</div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{(file.size / 1024 / 1024).toFixed(2)} MB</div>
                                </div>
                                <button onClick={() => setFile(null)} style={{ padding: '0.5rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>×</button>
                            </div>

                            <div style={{ textAlign: 'left' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Set Password</label>
                                <div style={{ position: 'relative' }}>
                                    <Lock size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                                    <input
                                        type="password"
                                        placeholder="Enter secure password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '1rem 1rem 1rem 3rem',
                                            borderRadius: '8px',
                                            border: '1px solid var(--border-color)',
                                            background: 'var(--bg-primary)',
                                            color: 'var(--text-primary)',
                                            outline: 'none'
                                        }}
                                    />
                                </div>
                            </div>

                            <button
                                onClick={handleProtect}
                                disabled={isProcessing || !password}
                                className="primary-btn"
                                style={{ padding: '1rem', background: 'var(--accent-primary)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}
                            >
                                {isProcessing ? <Loader2 className="animate-spin" /> : <Shield />} Encrypt PDF
                            </button>
                        </div>
                    ) : (
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ width: '80px', height: '80px', background: 'var(--success)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', margin: '0 auto 1.5rem' }}>
                                <Lock size={40} />
                            </div>
                            <h3 style={{ marginBottom: '1rem' }}>PDF Protected Successfully!</h3>
                            <a href={downloadUrl} download={`protected_${file.name}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '1rem 2rem', background: 'var(--accent-primary)', color: '#fff', borderRadius: '8px', textDecoration: 'none', fontWeight: 'bold' }}>
                                <FileDown /> Download Protected PDF
                            </a>
                            <button onClick={() => { setFile(null); setPassword(''); setDownloadUrl(null); }} style={{ display: 'block', margin: '1rem auto', background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>
                                Protect Another File
                            </button>
                        </div>
                    )
                )}
            </div>
        </motion.div>
    );
};
