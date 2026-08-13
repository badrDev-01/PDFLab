
import React, { useState, useRef } from 'react';
import { FilePlus, FileDown, Loader2, Bold, Italic, Underline, Palette, List, ListOrdered, AlignCenter, Image as ImageIcon } from 'lucide-react';
import { motion } from 'framer-motion';

export const CreateTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const insertTag = (tagStart: string, tagEnd: string = '') => {
        if (!textareaRef.current) return;

        const start = textareaRef.current.selectionStart;
        const end = textareaRef.current.selectionEnd;
        const text = textareaRef.current.value;

        const before = text.substring(0, start);
        const selection = text.substring(start, end);
        const after = text.substring(end);

        // If no end tag provided, it might be a self-closing or single tag, but here we wrappers
        const newText = before + tagStart + selection + (tagEnd || tagStart.replace('<', '</').split(' ')[0] + '>') + after;

        setContent(newText);

        // Restore selection / focus
        setTimeout(() => {
            if (textareaRef.current) {
                textareaRef.current.focus();
                textareaRef.current.setSelectionRange(start + tagStart.length, end + tagStart.length);
            }
        }, 0);
    };

    const handleCreate = async () => {
        if (!content.trim()) {
            alert("Please enter some content for your PDF.");
            return;
        }

        setIsCreating(true);
        try {
            const response = await fetch('http://localhost:8000/create-pdf', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: content,
                    title: title || 'Untitled Document'
                }),
            });

            if (!response.ok) throw new Error('Creation failed');

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);
        } catch (error) {
            console.error('Error creating PDF:', error);
            alert('Failed to create PDF. Please ensure the backend is running.');
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <div className="tool-container" style={{ padding: '2rem', maxWidth: '900px', margin: '0 auto' }}>
            <button onClick={onBack} style={{ marginBottom: '2rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)' }}>
                &larr; Back to Dashboard
            </button>

            <div className="glass-card">
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <h2 style={{ marginBottom: '0.5rem' }}>Create New PDF</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>Quickly generate a professional PDF with rich text styling.</p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Document Title</label>
                        <input
                            type="text"
                            placeholder="e.g. Meeting Minutes, Project Summary..."
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            style={{ width: '100%', padding: '0.8rem', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '8px', color: '#fff' }}
                        />
                    </div>

                    <div>
                        <div style={{
                            display: 'flex',
                            gap: '0.5rem',
                            marginBottom: '0.5rem',
                            background: 'var(--bg-primary)',
                            padding: '0.8rem',
                            borderRadius: '8px 8px 0 0',
                            border: '1px solid var(--border-color)',
                            borderBottom: 'none',
                            flexWrap: 'wrap',
                            alignItems: 'center'
                        }}>
                            {/* Text Style Group */}
                            <div style={{ display: 'flex', gap: '2px', paddingRight: '10px', borderRight: '1px solid var(--border-color)' }}>
                                <button title="Bold" onClick={() => insertTag('<b>', '</b>')} className="toolbar-btn"><Bold size={18} /></button>
                                <button title="Italic" onClick={() => insertTag('<i>', '</i>')} className="toolbar-btn"><Italic size={18} /></button>
                                <button title="Underline" onClick={() => insertTag('<u>', '</u>')} className="toolbar-btn"><Underline size={18} /></button>
                            </div>

                            {/* Heading Group */}
                            <div style={{ display: 'flex', gap: '2px', paddingRight: '10px', borderRight: '1px solid var(--border-color)' }}>
                                <button title="Heading 1" onClick={() => insertTag('<h1>', '</h1>')} className="toolbar-btn" style={{ fontWeight: 'bold' }}>H1</button>
                                <button title="Heading 2" onClick={() => insertTag('<h2>', '</h2>')} className="toolbar-btn" style={{ fontWeight: 'bold', fontSize: '0.9em' }}>H2</button>
                                <button title="Heading 3" onClick={() => insertTag('<h3>', '</h3>')} className="toolbar-btn" style={{ fontWeight: 'bold', fontSize: '0.8em' }}>H3</button>
                            </div>

                            {/* List & Align Group */}
                            <div style={{ display: 'flex', gap: '2px', paddingRight: '10px', borderRight: '1px solid var(--border-color)' }}>
                                <button title="Bullet List" onClick={() => insertTag('<ul>\n<li>', '</li>\n</ul>')} className="toolbar-btn"><List size={18} /></button>
                                <button title="Ordered List" onClick={() => insertTag('<ol>\n<li>', '</li>\n</ol>')} className="toolbar-btn"><ListOrdered size={18} /></button>
                                <div style={{ width: '5px' }}></div>
                                <button title="Center" onClick={() => insertTag('<p style="text-align: center;">', '</p>')} className="toolbar-btn"><AlignCenter size={18} /></button>
                            </div>

                            {/* Color Group */}
                            <div style={{ display: 'flex', gap: '2px', paddingRight: '10px', borderRight: '1px solid var(--border-color)' }}>
                                <button title="Red Text" onClick={() => insertTag('<font color="#e74c3c">', '</font>')} className="toolbar-btn" style={{ color: '#e74c3c' }}><Palette size={18} /></button>
                                <button title="Blue Text" onClick={() => insertTag('<font color="#3498db">', '</font>')} className="toolbar-btn" style={{ color: '#3498db' }}><Palette size={18} /></button>
                                <button title="Green Text" onClick={() => insertTag('<font color="#2ecc71">', '</font>')} className="toolbar-btn" style={{ color: '#2ecc71' }}><Palette size={18} /></button>
                            </div>

                            {/* Insert Group */}
                            <div style={{ display: 'flex', gap: '2px' }}>
                                <button title="Insert Image" onClick={() => document.getElementById('img-upload')?.click()} className="toolbar-btn"><ImageIcon size={18} /></button>
                                <input
                                    type="file"
                                    id="img-upload"
                                    accept="image/*"
                                    style={{ display: 'none' }}
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                            const reader = new FileReader();
                                            reader.onload = (ev) => {
                                                insertTag(`\n<img src="${ev.target?.result}" width="400" />\n`);
                                            };
                                            reader.readAsDataURL(file);
                                        }
                                    }}
                                />
                            </div>
                        </div>
                        <style>{`
                            .toolbar-btn {
                                padding: 0.5rem;
                                background: transparent;
                                border: none;
                                color: var(--text-primary);
                                cursor: pointer;
                                border-radius: 4px;
                                transition: background 0.2s;
                                display: flex;
                                alignItems: center;
                                justifyContent: center;
                            }
                            .toolbar-btn:hover {
                                background: rgba(255, 255, 255, 0.1);
                            }
                        `}</style>
                        <div style={{ position: 'relative' }}>
                            <textarea
                                ref={textareaRef}
                                placeholder="Start typing your content here... Use the toolbar for styling."
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                style={{
                                    width: '100%',
                                    height: '400px',
                                    padding: '1rem',
                                    background: 'var(--bg-primary)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '0 0 12px 12px',
                                    color: '#fff',
                                    lineHeight: '1.6',
                                    resize: 'vertical',
                                    fontFamily: 'monospace' // Easier to see tags
                                }}
                            />
                        </div>
                    </div>

                    {!downloadUrl ? (
                        <button
                            onClick={handleCreate}
                            disabled={isCreating}
                            style={{
                                width: '100%',
                                padding: '1rem',
                                background: 'var(--accent-primary)',
                                color: '#fff',
                                border: 'none',
                                fontWeight: 'bold',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.5rem'
                            }}
                        >
                            {isCreating ? <><Loader2 className="animate-spin" size={20} /> Generating PDF...</> : <><FilePlus size={20} /> Create PDF</>}
                        </button>
                    ) : (
                        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} style={{ display: 'flex', gap: '1rem' }}>
                            <a
                                href={downloadUrl}
                                download={`${(title || 'Untitled').replace(/\s+/g, '_')}.pdf`}
                                style={{
                                    flex: 1,
                                    padding: '1rem',
                                    background: 'var(--success)',
                                    color: '#fff',
                                    borderRadius: '12px',
                                    textDecoration: 'none',
                                    textAlign: 'center',
                                    fontWeight: 'bold',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '0.5rem'
                                }}
                            >
                                <FileDown size={20} /> Download Created PDF
                            </a>
                            <button
                                onClick={() => { setDownloadUrl(null); setContent(''); setTitle(''); }}
                                style={{ background: 'transparent', border: '1px solid var(--border-color)' }}
                            >
                                Create Another
                            </button>
                        </motion.div>
                    )}
                </div>
            </div>
        </div>
    );
};
