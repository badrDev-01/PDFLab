import React, { useState } from 'react';
import { Upload, FileDown, Lock, Unlock, Key, Loader2, ShieldCheck, FileWarning } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const VaultTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [mode, setMode] = useState<'encrypt' | 'decrypt'>('encrypt');
    const [file, setFile] = useState<File | null>(null);
    const [password, setPassword] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
    const [resultFilename, setResultFilename] = useState<string>('');

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFile(e.target.files[0]);
            setDownloadUrl(null);
        }
    };

    const handleProcess = async () => {
        if (!file || !password) return;

        setIsProcessing(true);
        setDownloadUrl(null);

        try {
            const endpoint = mode === 'encrypt' ? '/vault/encrypt' : '/vault/decrypt';
            const formData = new FormData();
            formData.append('file', file);
            formData.append('password', password);

            const response = await fetch(`http://localhost:8000${endpoint}`, {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.detail || 'Operation failed');
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);

            // Extract filename from header or generate default
            const contentDisposition = response.headers.get('Content-Disposition');
            let filename = mode === 'encrypt' ? `${file.name}.locked` : `unlocked_${file.name.replace('.locked', '')}`;

            if (contentDisposition) {
                const match = contentDisposition.match(/filename="?([^"]+)"?/);
                if (match && match[1]) filename = match[1];
            }
            setResultFilename(filename);

        } catch (error: any) {
            console.error(error);
            alert(error.message || `Failed to ${mode} file`);
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="tool-container" style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
            <button onClick={onBack} style={{ marginBottom: '2rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>
                &larr; Back to Dashboard
            </button>

            <div className="glass-card" style={{ textAlign: 'center', overflow: 'hidden' }}>
                {/* Mode Switcher */}
                <div style={{ display: 'flex', background: 'var(--bg-primary)', borderRadius: '12px', padding: '0.25rem', marginBottom: '2rem', maxWidth: '300px', margin: '0 auto 2rem' }}>
                    <button
                        onClick={() => { setMode('encrypt'); setFile(null); setDownloadUrl(null); }}
                        style={{
                            flex: 1,
                            background: mode === 'encrypt' ? 'var(--bg-secondary)' : 'transparent',
                            color: mode === 'encrypt' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                            border: 'none',
                            boxShadow: mode === 'encrypt' ? '0 2px 4px rgba(0,0,0,0.1)' : 'none'
                        }}
                    >
                        <Lock size={16} /> Lock
                    </button>
                    <button
                        onClick={() => { setMode('decrypt'); setFile(null); setDownloadUrl(null); }}
                        style={{
                            flex: 1,
                            background: mode === 'decrypt' ? 'var(--bg-secondary)' : 'transparent',
                            color: mode === 'decrypt' ? 'var(--success)' : 'var(--text-secondary)',
                            border: 'none',
                            boxShadow: mode === 'decrypt' ? '0 2px 4px rgba(0,0,0,0.1)' : 'none'
                        }}
                    >
                        <Unlock size={16} /> Unlock
                    </button>
                </div>

                <AnimatePresence mode="wait">
                    <motion.div
                        key={mode}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                    >
                        <div style={{ marginBottom: '2rem' }}>
                            {mode === 'encrypt' ? (
                                <ShieldCheck size={48} style={{ color: 'var(--accent-primary)', marginBottom: '1rem' }} />
                            ) : (
                                <Key size={48} style={{ color: 'var(--success)', marginBottom: '1rem' }} />
                            )}
                            <h2>{mode === 'encrypt' ? 'Secure Your Files' : 'Unlock Your Vault'}</h2>
                            <p style={{ color: 'var(--text-secondary)' }}>
                                {mode === 'encrypt'
                                    ? 'Encrypt any file with military-grade AES-256 encryption.'
                                    : 'Decrypt your .locked files with the correct password.'}
                            </p>
                        </div>

                        {!file ? (
                            <div
                                style={{ border: '2px dashed var(--border-color)', borderRadius: '12px', padding: '3rem', cursor: 'pointer' }}
                                onClick={() => document.getElementById('vault-upload')?.click()}
                            >
                                <Upload size={48} style={{ margin: '0 auto 1rem', color: 'var(--text-secondary)' }} />
                                <p>Click to upload {mode === 'decrypt' ? 'a .locked file' : 'any file'}</p>
                                <input
                                    type="file"
                                    id="vault-upload"
                                    style={{ display: 'none' }}
                                    onChange={handleFileUpload}
                                />
                            </div>
                        ) : (
                            !downloadUrl ? (
                                <div style={{ maxWidth: '400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                    <div style={{ padding: '1rem', background: 'var(--bg-primary)', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        <div style={{ width: '40px', height: '40px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
                                            {mode === 'encrypt' ? <Lock size={20} /> : <FileWarning size={20} />}
                                        </div>
                                        <div style={{ textAlign: 'left', flex: 1, overflow: 'hidden' }}>
                                            <div style={{ fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{file.name}</div>
                                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{(file.size / 1024).toFixed(1)} KB</div>
                                        </div>
                                        <button onClick={() => setFile(null)} style={{ padding: '0.5rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>×</button>
                                    </div>

                                    <div style={{ textAlign: 'left' }}>
                                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Password</label>
                                        <input
                                            type="password"
                                            placeholder={mode === 'encrypt' ? "Set a strong password" : "Enter decryption password"}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            style={{
                                                width: '100%',
                                                padding: '1rem',
                                                borderRadius: '8px',
                                                border: '1px solid var(--border-color)',
                                                background: 'var(--bg-primary)',
                                                color: 'var(--text-primary)',
                                                outline: 'none'
                                            }}
                                        />
                                    </div>

                                    <button
                                        onClick={handleProcess}
                                        disabled={isProcessing || !password}
                                        className="primary-btn"
                                        style={{
                                            padding: '1rem',
                                            background: mode === 'encrypt' ? 'var(--accent-primary)' : 'var(--success)',
                                            color: '#fff',
                                            border: 'none',
                                            borderRadius: '8px',
                                            fontWeight: 'bold',
                                            display: 'flex',
                                            justifyContent: 'center',
                                            gap: '0.5rem'
                                        }}
                                    >
                                        {isProcessing ? <Loader2 className="animate-spin" /> : (mode === 'encrypt' ? <Lock /> : <Unlock />)}
                                        {mode === 'encrypt' ? 'Encrypt File' : 'Decrypt File'}
                                    </button>
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ width: '80px', height: '80px', background: 'var(--success)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', margin: '0 auto 1.5rem' }}>
                                        <Unlock size={40} />
                                    </div>
                                    <h3 style={{ marginBottom: '1rem' }}>Success!</h3>
                                    <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                                        Your file has been {mode === 'encrypt' ? 'encrypted' : 'decrypted'} successfully.
                                    </p>
                                    <a
                                        href={downloadUrl}
                                        download={resultFilename}
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.5rem',
                                            padding: '1rem 2rem',
                                            background: 'var(--accent-primary)',
                                            color: '#fff',
                                            borderRadius: '8px',
                                            textDecoration: 'none',
                                            fontWeight: 'bold'
                                        }}
                                    >
                                        <FileDown /> Download {resultFilename}
                                    </a>
                                    <button onClick={() => { setFile(null); setPassword(''); setDownloadUrl(null); }} style={{ display: 'block', margin: '1rem auto', background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>
                                        Process Another File
                                    </button>
                                </div>
                            )
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
};
