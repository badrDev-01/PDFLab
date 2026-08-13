import React, { useState } from 'react';
import { FileDown, Code } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export const WriterTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [markdown, setMarkdown] = useState<string>('# Welcome to Writer\'s Nook\n\nStart typing your **markdown** here...\n\n- [x] Distraction-free\n- [x] Live Preview\n- [ ] Export to PDF');
    const [isProcessing, setIsProcessing] = useState(false);

    const handleExport = async (format: 'pdf' | 'html') => {
        if (!markdown) return;
        setIsProcessing(true);

        try {
            const endpoint = format === 'pdf' ? '/convert/md-to-pdf' : '/convert/md-to-html';

            const response = await fetch(`http://localhost:8000${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    text: markdown,
                    title: "My Document"
                }),
            });

            if (!response.ok) throw new Error(`${format.toUpperCase()} conversion failed`);

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);

            // Trigger download
            const a = document.createElement('a');
            a.href = url;
            a.download = `document.${format}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error(error);
            alert(`Failed to export to ${format.toUpperCase()}`);
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="tool-container" style={{ height: 'calc(100vh - 4rem)', display: 'flex', flexDirection: 'column', padding: '1rem', maxWidth: '1400px', margin: '0 auto' }}>
            {/* Header Ribbon */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <button onClick={onBack} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>
                    &larr; Back
                </button>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                        onClick={() => handleExport('html')}
                        disabled={isProcessing}
                        title="Export HTML"
                        style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', padding: '0.5rem' }}
                    >
                        <Code size={18} />
                    </button>
                    <button
                        onClick={() => handleExport('pdf')}
                        disabled={isProcessing}
                        title="Export PDF"
                        className="primary-btn"
                        style={{ background: 'var(--accent-primary)', color: '#fff', border: 'none', padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                        <FileDown size={18} /> Export PDF
                    </button>
                </div>
            </div>

            {/* Editor Area */}
            <div className="glass-card" style={{ flex: 1, display: 'flex', overflow: 'hidden', padding: 0 }}>
                {/* Left: Input */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--border-color)' }}>
                    <div style={{ padding: '0.5rem 1rem', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)', fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                        MARKDOWN
                    </div>
                    <textarea
                        value={markdown}
                        onChange={(e) => setMarkdown(e.target.value)}
                        style={{
                            flex: 1,
                            width: '100%',
                            resize: 'none',
                            border: 'none',
                            outline: 'none',
                            padding: '1.5rem',
                            fontSize: '1rem',
                            lineHeight: '1.6',
                            fontFamily: "'Fira Code', 'Courier New', monospace",
                            background: 'transparent',
                            color: 'var(--text-primary)'
                        }}
                        placeholder="Start writing..."
                    />
                </div>

                {/* Right: Preview */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
                    <div style={{ padding: '0.5rem 1rem', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)', fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                        PREVIEW
                    </div>
                    <div
                        className="markdown-preview"
                        style={{
                            flex: 1,
                            padding: '2rem',
                            overflowY: 'auto',
                            color: 'var(--text-primary)',
                            lineHeight: '1.6'
                        }}
                    >
                        <ReactMarkdown
                            components={{
                                h1: ({ node, ...props }) => <h1 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1.5rem' }} {...props} />,
                                h2: ({ node, ...props }) => <h2 style={{ marginTop: '1.5rem', marginBottom: '1rem' }} {...props} />,
                                p: ({ node, ...props }) => <p style={{ marginBottom: '1rem' }} {...props} />,
                                ul: ({ node, ...props }) => <ul style={{ paddingLeft: '1.5rem', marginBottom: '1rem' }} {...props} />,
                                ol: ({ node, ...props }) => <ol style={{ paddingLeft: '1.5rem', marginBottom: '1rem' }} {...props} />,
                                blockquote: ({ node, ...props }) => <blockquote style={{ borderLeft: '4px solid var(--accent-primary)', paddingLeft: '1rem', color: 'var(--text-secondary)', fontStyle: 'italic', margin: '1rem 0' }} {...props} />,
                                code: ({ node, className, children, ...props }) => {
                                    // Safe destructuring to prevent 'inline' boolean from reaching DOM
                                    const { inline, ...rest } = props as any;
                                    const match = /language-(\w+)/.exec(className || '')

                                    return match ? (
                                        <div style={{ background: '#1e1e1e', padding: '1rem', borderRadius: '6px', overflow: 'auto', marginBottom: '1rem' }}>
                                            <code className={className} {...rest}>
                                                {children}
                                            </code>
                                        </div>
                                    ) : (
                                        <code style={{ background: 'rgba(100,100,100,0.2)', padding: '0.2rem 0.4rem', borderRadius: '4px', fontSize: '0.9em' }} {...rest}>
                                            {children}
                                        </code>
                                    )
                                }
                            }}
                        >
                            {markdown}
                        </ReactMarkdown>
                    </div>
                </div>
            </div>
        </div>
    );
};
