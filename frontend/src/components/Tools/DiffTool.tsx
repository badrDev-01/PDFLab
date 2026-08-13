import React, { useState } from 'react';
import { Upload, GitCompare, Loader2, CheckCircle2, AlertTriangle, FileText, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { PDFPreviewer } from '../Common/PDFPreviewer';

interface DiffResult {
  file1_name: string;
  file2_name: string;
  file1_pages: number;
  file2_pages: number;
  similarity_ratio: number;
  summary: {
    additions_count: number;
    deletions_count: number;
    page_count_diff: number;
  };
  page_diffs: {
    page: number;
    status: 'identical' | 'modified' | 'added' | 'removed';
    file1_char_count: number;
    file2_char_count: number;
  }[];
  diff_preview: string[];
}

export const DiffTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [file1, setFile1] = useState<File | null>(null);
  const [file2, setFile2] = useState<File | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  const [result, setResult] = useState<DiffResult | null>(null);

  const url1 = file1 ? URL.createObjectURL(file1) : '';
  const url2 = file2 ? URL.createObjectURL(file2) : '';

  const handleCompare = async () => {
    if (!file1 || !file2) {
      alert('Please upload both PDF files to run comparison.');
      return;
    }

    setIsComparing(true);
    setResult(null);

    const formData = new FormData();
    formData.append('file1', file1);
    formData.append('file2', file2);

    try {
      const response = await fetch('http://localhost:8000/diff', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || 'Comparison failed');
      }

      const data: DiffResult = await response.json();
      setResult(data);
    } catch (err: any) {
      alert(err.message || 'Error comparing PDF files.');
    } finally {
      setIsComparing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'identical':
        return <span style={{ padding: '0.2rem 0.6rem', borderRadius: '12px', background: 'rgba(34, 197, 94, 0.15)', color: '#22c55e', fontSize: '0.75rem', fontWeight: '600' }}>Identical</span>;
      case 'modified':
        return <span style={{ padding: '0.2rem 0.6rem', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', fontSize: '0.75rem', fontWeight: '600' }}>Modified</span>;
      case 'added':
        return <span style={{ padding: '0.2rem 0.6rem', borderRadius: '12px', background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', fontSize: '0.75rem', fontWeight: '600' }}>Added Page</span>;
      case 'removed':
        return <span style={{ padding: '0.2rem 0.6rem', borderRadius: '12px', background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', fontSize: '0.75rem', fontWeight: '600' }}>Removed Page</span>;
      default:
        return null;
    }
  };

  return (
    <div className="tool-container" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <button onClick={onBack} style={{ marginBottom: '1.5rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
        &larr; Back to Dashboard
      </button>

      <header style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <GitCompare size={28} style={{ color: 'var(--accent-primary)' }} /> Visual & Textual PDF Comparison
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
          Upload two PDF documents to compare page structures, text diffs, and visual layouts side-by-side.
        </p>
      </header>

      {/* Dual File Upload Zone */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
        {/* Document A */}
        <div className="glass-card" style={{ padding: '1.5rem', borderRadius: '16px' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--accent-primary)' }}>Document A (Original)</h3>
          {!file1 ? (
            <div
              onClick={() => document.getElementById('diff-file1')?.click()}
              style={{ border: '2px dashed var(--border-color)', borderRadius: '12px', padding: '2.5rem 1rem', textAlign: 'center', cursor: 'pointer' }}
            >
              <Upload size={36} style={{ color: 'var(--accent-primary)', marginBottom: '0.5rem' }} />
              <p style={{ margin: 0, fontWeight: '500' }}>Upload original PDF</p>
              <input type="file" id="diff-file1" accept=".pdf" onChange={(e) => setFile1(e.target.files?.[0] || null)} style={{ display: 'none' }} />
            </div>
          ) : (
            <div style={{ padding: '1rem', background: 'var(--bg-primary)', borderRadius: '12px', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ display: 'block' }}>{file1.name}</strong>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{(file1.size / 1024).toFixed(1)} KB</span>
              </div>
              <button onClick={() => setFile1(null)} style={{ background: 'transparent', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.4rem 0.8rem', cursor: 'pointer' }}>
                Change
              </button>
            </div>
          )}
        </div>

        {/* Document B */}
        <div className="glass-card" style={{ padding: '1.5rem', borderRadius: '16px' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: '#10b981' }}>Document B (Modified)</h3>
          {!file2 ? (
            <div
              onClick={() => document.getElementById('diff-file2')?.click()}
              style={{ border: '2px dashed var(--border-color)', borderRadius: '12px', padding: '2.5rem 1rem', textAlign: 'center', cursor: 'pointer' }}
            >
              <Upload size={36} style={{ color: '#10b981', marginBottom: '0.5rem' }} />
              <p style={{ margin: 0, fontWeight: '500' }}>Upload revised PDF</p>
              <input type="file" id="diff-file2" accept=".pdf" onChange={(e) => setFile2(e.target.files?.[0] || null)} style={{ display: 'none' }} />
            </div>
          ) : (
            <div style={{ padding: '1rem', background: 'var(--bg-primary)', borderRadius: '12px', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ display: 'block' }}>{file2.name}</strong>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{(file2.size / 1024).toFixed(1)} KB</span>
              </div>
              <button onClick={() => setFile2(null)} style={{ background: 'transparent', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.4rem 0.8rem', cursor: 'pointer' }}>
                Change
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Compare Action Button */}
      <button
        onClick={handleCompare}
        disabled={!file1 || !file2 || isComparing}
        style={{
          width: '100%',
          padding: '1rem',
          borderRadius: '12px',
          background: 'var(--accent-primary)',
          color: '#fff',
          border: 'none',
          fontSize: '1.1rem',
          fontWeight: '600',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.75rem',
          cursor: !file1 || !file2 || isComparing ? 'not-allowed' : 'pointer',
          opacity: !file1 || !file2 || isComparing ? 0.6 : 1,
          marginBottom: '2rem'
        }}
      >
        {isComparing ? (
          <>
            <Loader2 className="animate-spin" size={22} /> Comparing Documents...
          </>
        ) : (
          <>
            <GitCompare size={22} /> Compare PDFs Side-by-Side
          </>
        )}
      </button>

      {/* Comparison Results */}
      {result && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Summary Dashboard Banner */}
          <div className="glass-card" style={{ padding: '1.5rem', borderRadius: '16px' }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '1.25rem' }}>Comparison Summary</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
              <div style={{ padding: '1rem', background: 'var(--bg-primary)', borderRadius: '12px', textAlign: 'center', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Match Similarity</div>
                <div style={{ fontSize: '1.8rem', fontWeight: '700', color: result.similarity_ratio > 90 ? '#22c55e' : result.similarity_ratio > 60 ? '#f59e0b' : '#ef4444' }}>
                  {result.similarity_ratio}%
                </div>
              </div>
              <div style={{ padding: '1rem', background: 'var(--bg-primary)', borderRadius: '12px', textAlign: 'center', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Additions</div>
                <div style={{ fontSize: '1.8rem', fontWeight: '700', color: '#22c55e' }}>+{result.summary.additions_count}</div>
              </div>
              <div style={{ padding: '1rem', background: 'var(--bg-primary)', borderRadius: '12px', textAlign: 'center', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Deletions</div>
                <div style={{ fontSize: '1.8rem', fontWeight: '700', color: '#ef4444' }}>-{result.summary.deletions_count}</div>
              </div>
              <div style={{ padding: '1rem', background: 'var(--bg-primary)', borderRadius: '12px', textAlign: 'center', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Pages (Doc A vs B)</div>
                <div style={{ fontSize: '1.8rem', fontWeight: '700' }}>
                  {result.file1_pages} &rarr; {result.file2_pages}
                </div>
              </div>
            </div>
          </div>

          {/* Page Structure Breakdown */}
          <div className="glass-card" style={{ padding: '1.5rem', borderRadius: '16px' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Page-by-Page Analysis</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.75rem' }}>
              {result.page_diffs.map((pd) => (
                <div
                  key={pd.page}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-primary)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <span style={{ fontWeight: '600' }}>Page {pd.page}</span>
                  {getStatusBadge(pd.status)}
                </div>
              ))}
            </div>
          </div>

          {/* Text Unified Diff View */}
          {result.diff_preview.length > 0 && (
            <div className="glass-card" style={{ padding: '1.5rem', borderRadius: '16px' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileText size={18} /> Unified Text Difference Log
              </h3>
              <div
                style={{
                  background: '#0d1117',
                  color: '#c9d1d9',
                  padding: '1.25rem',
                  borderRadius: '12px',
                  fontFamily: 'monospace',
                  fontSize: '0.85rem',
                  overflowX: 'auto',
                  maxHeight: '400px',
                  lineHeight: '1.5'
                }}
              >
                {result.diff_preview.map((line, i) => {
                  let color = '#c9d1d9';
                  let bg = 'transparent';
                  if (line.startsWith('+')) {
                    color = '#7ee787';
                    bg = 'rgba(46, 160, 67, 0.15)';
                  } else if (line.startsWith('-')) {
                    color = '#ffa2a7';
                    bg = 'rgba(248, 81, 73, 0.15)';
                  } else if (line.startsWith('@@')) {
                    color = '#d2a8ff';
                  }

                  return (
                    <div key={i} style={{ color, background: bg, padding: '0.1rem 0.3rem', borderRadius: '2px', whiteSpace: 'pre-wrap' }}>
                      {line}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Side-by-Side Live PDF Viewers */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div>
              <h4 style={{ marginBottom: '0.5rem', color: 'var(--accent-primary)' }}>Doc A Preview: {file1?.name}</h4>
              <PDFPreviewer url={url1} filename={file1?.name} />
            </div>
            <div>
              <h4 style={{ marginBottom: '0.5rem', color: '#10b981' }}>Doc B Preview: {file2?.name}</h4>
              <PDFPreviewer url={url2} filename={file2?.name} />
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
