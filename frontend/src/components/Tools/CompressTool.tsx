import React, { useState } from 'react';
import { Upload, FileDown, Loader2, Zap, ArrowRight, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';

export const CompressTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [file, setFile] = useState<File | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [result, setResult] = useState<{ url: string; oldSize: number; newSize: number } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setResult(null);
    }
  };

  const handleCompress = async () => {
    if (!file) return;
    
    setIsCompressing(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://localhost:8000/compress', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Compression failed');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setResult({
        url,
        oldSize: file.size,
        newSize: blob.size
      });
    } catch (error) {
      console.error('Error compressing:', error);
      alert('Failed to compress PDF. Please ensure the backend is running.');
    } finally {
      setIsCompressing(false);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const savings = result ? Math.round((1 - result.newSize / result.oldSize) * 100) : 0;

  return (
    <div className="tool-container" style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <button onClick={onBack} style={{ marginBottom: '2rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>
        &larr; Back to Dashboard
      </button>

      <div className="glass-card" style={{ textAlign: 'center' }}>
        <h2 style={{ marginBottom: '1rem' }}>Compress PDF</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
          Reduce file size while optimizing quality for the web.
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
            <p>Select PDF to compress</p>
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
              border: '1px solid var(--border-color)'
            }}
          >
            <div style={{ marginBottom: '2rem' }}>
              <strong style={{ display: 'block', marginBottom: '0.5rem' }}>{file.name}</strong>
              <span style={{ color: 'var(--text-secondary)' }}>{formatSize(file.size)}</span>
            </div>

            {!result ? (
              <button 
                onClick={handleCompress} 
                disabled={isCompressing}
                style={{ 
                  width: '100%', 
                  justifyContent: 'center', 
                  background: 'var(--accent-primary)', 
                  color: '#fff', 
                  border: 'none',
                  padding: '1rem'
                }}
              >
                {isCompressing ? (
                  <>
                    <Loader2 className="animate-spin" size={20} /> Optimizing...
                  </>
                ) : (
                  <>
                    <Zap size={20} /> Compress PDF
                  </>
                )}
              </button>
            ) : (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: '2rem',
                  padding: '1.5rem',
                  background: 'var(--bg-secondary)',
                  borderRadius: '12px',
                  marginBottom: '2rem'
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Original</div>
                    <div style={{ fontWeight: '600' }}>{formatSize(result.oldSize)}</div>
                  </div>
                  <ArrowRight size={20} style={{ color: 'var(--text-secondary)' }} />
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Compressed</div>
                    <div style={{ fontWeight: '600', color: 'var(--success)' }}>{formatSize(result.newSize)}</div>
                  </div>
                  <div style={{ 
                    padding: '0.4rem 0.8rem', 
                    background: 'var(--success)20', 
                    color: 'var(--success)', 
                    borderRadius: '20px',
                    fontSize: '0.9rem',
                    fontWeight: '700'
                  }}>
                    -{savings}%
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <a 
                    href={result.url} 
                    download={`compressed_${file.name}`}
                    style={{ 
                      flex: 2,
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      gap: '0.5rem',
                      padding: '1rem',
                      background: 'var(--accent-secondary)', 
                      color: '#fff', 
                      borderRadius: '12px',
                      textDecoration: 'none',
                      fontWeight: '600'
                    }}
                  >
                    <FileDown size={20} /> Download PDF
                  </a>
                  <button 
                    onClick={() => { setFile(null); setResult(null); }} 
                    style={{ flex: 1, background: 'transparent', border: '1px solid var(--border-color)' }}
                  >
                    Reset
                  </button>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem', color: 'var(--success)', fontSize: '0.9rem' }}>
                  <CheckCircle2 size={16} />
                  <span>Optimization complete</span>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};
