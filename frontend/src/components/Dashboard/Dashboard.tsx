import React from 'react';
import {
    FileText,
    Merge,
    Split,
    Languages,
    FileSearch,
    PlusCircle,
    Zap,
    Shield,
    Minimize2,
    FileImage,
    ArrowRightLeft,
    LayoutGrid,
    Lock,
    Layers,
    GitCompare,
    Sparkles
} from 'lucide-react';
import { motion } from 'framer-motion';

const tools = [
    {
        id: 'canvas',
        name: 'Canvas Studio',
        description: 'Design PDFs with text formatting, images & clickable links.',
        icon: Sparkles,
        color: '#ec4899'
    },
    {
        id: 'workflow',
        name: 'Workflow Studio',
        description: 'Chain multiple operations into an automated sequence.',
        icon: Layers,
        color: '#6366f1'
    },
    {
        id: 'diff',
        name: 'Visual PDF Diff',
        description: 'Compare two PDFs side-by-side with text & structural diffs.',
        icon: GitCompare,
        color: '#f59e0b'
    },
    {
        id: 'merge',
        name: 'Merge PDF',
        description: 'Combine multiple PDFs into one document.',
        icon: Merge,
        color: '#3b82f6'
    },
    {
        id: 'split',
        name: 'Split PDF',
        description: 'Separate pages into individual files.',
        icon: Split,
        color: '#8b5cf6'
    },
    {
        id: 'translate',
        name: 'Translate',
        description: 'Translate PDF content while keeping layout.',
        icon: Languages,
        color: '#10b981'
    },
    {
        id: 'ocr',
        name: 'OCR / Extract',
        description: 'Convert scanned PDFs to searchable text.',
        icon: FileSearch,
        color: '#f59e0b'
    },
    {
        id: 'compress',
        name: 'Compress PDF',
        description: 'Optimize file size for fast sharing.',
        icon: Minimize2,
        color: '#22d3ee'
    },
    {
        id: 'convert',
        name: 'PDF <-> Image',
        description: 'Convert PDFs to images or images to PDF.',
        icon: ArrowRightLeft,
        color: '#fbbf24'
    },
    {
        id: 'protect',
        name: 'Protect PDF',
        description: 'Encrypt PDF with a password.',
        icon: Shield,
        color: '#ef4444'
    },
    {
        id: 'create',
        name: 'Create New',
        description: 'Build a new PDF from scratch or templates.',
        icon: PlusCircle,
        color: '#ec4899'
    },
    {
        id: 'writer',
        name: 'Writer\'s Nook',
        description: 'Distraction-free Markdown editor.',
        icon: FileText,
        color: '#10b981'
    },
    {
        id: 'vault',
        name: 'The Vault',
        description: 'Encrypt any file type.',
        icon: Lock,
        color: '#64748b'
    },
    {
        id: 'organize',
        name: 'Organize PDF',
        description: 'Reorder, rotate, and delete pages.',
        icon: LayoutGrid,
        color: '#8b5cf6'
    }
];

export const Dashboard: React.FC<{ onSelectTool: (id: string) => void }> = ({ onSelectTool }) => {
    return (
        <div className="dashboard-container" style={{ padding: '4rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
            <header style={{ marginBottom: '4rem', textAlign: 'center' }}>
                <motion.h1
                    className="gradient-text"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{ fontSize: '3.5rem', marginBottom: '1rem' }}
                >
                    PDFLab
                </motion.h1>
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    style={{ color: 'var(--text-secondary)', fontSize: '1.2rem' }}
                >
                    Your private, local-first PDF workspace.
                </motion.p>
            </header>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '2rem'
            }}>
                {tools.map((tool, index) => (
                    <motion.div
                        key={tool.id}
                        className="glass-card"
                        whileHover={{ y: -8, transition: { duration: 0.2 } }}
                        onClick={() => onSelectTool(tool.id)}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        style={{
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '1rem'
                        }}
                    >
                        <div style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '12px',
                            background: `${tool.color}15`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: tool.color
                        }}>
                            <tool.icon size={24} />
                        </div>
                        <h3>{tool.name}</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{tool.description}</p>
                    </motion.div>
                ))}
            </div>

            <footer style={{ marginTop: '6rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Zap size={16} /> Fast Processing
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Shield size={16} /> 100% Private
                    </span>
                </div>
            </footer>
        </div>
    );
};
