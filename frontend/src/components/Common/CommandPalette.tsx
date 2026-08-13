import React, { useState, useEffect } from 'react';
import {
  Search,
  Layers,
  Merge,
  Split,
  Languages,
  FileSearch,
  Minimize2,
  ArrowRightLeft,
  Shield,
  PlusCircle,
  FileText,
  Lock,
  LayoutGrid,
  GitCompare,
  Sun,
  Moon,
  X,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTool: (toolId: string) => void;
  onToggleTheme: () => void;
  currentTheme: 'dark' | 'light';
}

interface CommandItem {
  id: string;
  name: string;
  category: 'Tools' | 'Workflows' | 'Settings';
  description: string;
  icon: React.ElementType;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onSelectTool,
  onToggleTheme,
  currentTheme,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const commands: CommandItem[] = [
    {
      id: 'canvas',
      name: 'Visual Canvas Studio',
      category: 'Tools',
      description: 'Design PDFs visually with formatting, images & links',
      icon: Sparkles,
      action: () => onSelectTool('canvas')
    },
    {
      id: 'workflow',
      name: 'Workflow Studio',
      category: 'Workflows',
      description: 'Chain multiple PDF operations in automated sequence',

      icon: Layers,
      action: () => onSelectTool('workflow')
    },
    {
      id: 'diff',
      name: 'PDF Visual Diff & Compare',
      category: 'Tools',
      description: 'Compare two PDFs side-by-side and highlight changes',
      icon: GitCompare,
      action: () => onSelectTool('diff')
    },
    {
      id: 'merge',
      name: 'Merge PDF',
      category: 'Tools',
      description: 'Combine multiple PDF files into one',
      icon: Merge,
      action: () => onSelectTool('merge')
    },
    {
      id: 'split',
      name: 'Split PDF',
      category: 'Tools',
      description: 'Separate pages or ranges into distinct files',
      icon: Split,
      action: () => onSelectTool('split')
    },
    {
      id: 'compress',
      name: 'Compress PDF',
      category: 'Tools',
      description: 'Optimize content streams for reduced size',
      icon: Minimize2,
      action: () => onSelectTool('compress')
    },
    {
      id: 'translate',
      name: 'Translate Document',
      category: 'Tools',
      description: 'Translate PDF text while maintaining structure',
      icon: Languages,
      action: () => onSelectTool('translate')
    },
    {
      id: 'ocr',
      name: 'OCR / Extract Text',
      category: 'Tools',
      description: 'Extract text from scanned PDFs',
      icon: FileSearch,
      action: () => onSelectTool('ocr')
    },
    {
      id: 'convert',
      name: 'PDF <-> Image',
      category: 'Tools',
      description: 'Convert PDF to images or images to PDF',
      icon: ArrowRightLeft,
      action: () => onSelectTool('convert')
    },
    {
      id: 'protect',
      name: 'Protect & Encrypt',
      category: 'Tools',
      description: 'Password protect sensitive PDF files',
      icon: Shield,
      action: () => onSelectTool('protect')
    },
    {
      id: 'organize',
      name: 'Organize Pages',
      category: 'Tools',
      description: 'Rotate, reorder, or delete individual pages',
      icon: LayoutGrid,
      action: () => onSelectTool('organize')
    },
    {
      id: 'writer',
      name: "Writer's Nook",
      category: 'Tools',
      description: 'Distraction-free Markdown editor & exporter',
      icon: FileText,
      action: () => onSelectTool('writer')
    },
    {
      id: 'vault',
      name: 'The Cryptographic Vault',
      category: 'Tools',
      description: 'Encrypt any file type with zero-knowledge AES',
      icon: Lock,
      action: () => onSelectTool('vault')
    },
    {
      id: 'theme',
      name: `Switch to ${currentTheme === 'dark' ? 'Light' : 'Dark'} Mode`,
      category: 'Settings',
      description: 'Toggle application theme appearance',
      icon: currentTheme === 'dark' ? Sun : Moon,
      action: onToggleTheme
    }
  ];

  const filteredCommands = commands.filter(
    (cmd) =>
      cmd.name.toLowerCase().includes(query.toLowerCase()) ||
      cmd.description.toLowerCase().includes(query.toLowerCase()) ||
      cmd.category.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % (filteredCommands.length || 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % (filteredCommands.length || 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          filteredCommands[selectedIndex].action();
          onClose();
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredCommands, selectedIndex, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 10000,
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingTop: '10vh'
        }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -20 }}
          transition={{ duration: 0.15 }}
          onClick={(e) => e.stopPropagation()}
          style={{
            width: '90%',
            maxWidth: '640px',
            background: 'var(--bg-primary)',
            border: '1px solid var(--border-color)',
            borderRadius: '16px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            overflow: 'hidden'
          }}
        >
          {/* Header Input */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '1rem 1.25rem',
              borderBottom: '1px solid var(--border-color)',
              gap: '0.75rem'
            }}
          >
            <Search size={20} style={{ color: 'var(--text-secondary)' }} />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tools, workflows, actions... (ESC to exit)"
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-primary)',
                fontSize: '1.1rem'
              }}
            />
            <button
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer'
              }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Results List */}
          <div style={{ maxHeight: '380px', overflowY: 'auto', padding: '0.5rem' }}>
            {filteredCommands.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                No matching tools or actions found.
              </div>
            ) : (
              filteredCommands.map((cmd, idx) => {
                const IconComponent = cmd.icon;
                const isSelected = idx === selectedIndex;
                return (
                  <div
                    key={cmd.id}
                    onClick={() => {
                      cmd.action();
                      onClose();
                    }}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.85rem 1rem',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      background: isSelected ? 'var(--accent-primary)15' : 'transparent',
                      border: isSelected ? '1px solid var(--accent-primary)40' : '1px solid transparent',
                      transition: 'background 0.1s'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                      <div
                        style={{
                          padding: '0.5rem',
                          borderRadius: '8px',
                          background: isSelected ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                          color: isSelected ? '#fff' : 'var(--accent-primary)'
                        }}
                      >
                        <IconComponent size={18} />
                      </div>
                      <div>
                        <div style={{ fontWeight: '600', fontSize: '0.95rem' }}>{cmd.name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{cmd.description}</div>
                      </div>
                    </div>

                    <span
                      style={{
                        fontSize: '0.7rem',
                        textTransform: 'uppercase',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        background: 'var(--bg-secondary)',
                        color: 'var(--text-secondary)',
                        fontWeight: '600'
                      }}
                    >
                      {cmd.category}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Shortcuts hint */}
          <div
            style={{
              padding: '0.65rem 1.25rem',
              borderTop: '1px solid var(--border-color)',
              background: 'var(--bg-secondary)',
              fontSize: '0.75rem',
              color: 'var(--text-secondary)',
              display: 'flex',
              justifyContent: 'space-between'
            }}
          >
            <span>
              Use <strong>&uarr; &darr;</strong> to navigate, <strong>Enter</strong> to select
            </span>
            <span>
              Press <strong>Esc</strong> to close
            </span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
