import React, { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import {
  Upload,
  FileDown,
  RotateCw,
  Trash2,
  GripVertical,
  Loader2,
  Save,
  ZoomIn,
  RefreshCw,
  X,
  FileCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { useWorkspace } from '../Workspace/WorkspaceContext';

interface PageItem {
  id: string;
  originalIndex: number;
  rotation: number;
  thumbnail: string;
}


// Sortable Page Card Component
const SortablePage = ({
  id,
  index,
  originalIndex,
  rotation,
  thumbnail,
  onRotate,
  onDelete,
  onPreview
}: {
  id: string;
  index: number;
  originalIndex: number;
  rotation: number;
  thumbnail: string;
  onRotate: (id: string) => void;
  onDelete: (id: string) => void;
  onPreview: (thumb: string, origIdx: number) => void;
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 999 : 1,
    opacity: isDragging ? 0.4 : 1
  };

  return (
    <div ref={setNodeRef} style={style} className="page-card">
      {/* Page Header Badge */}
      <div className="page-badge-bar">
        <span className="page-num-badge">Page {index + 1}</span>
        {originalIndex !== index && (
          <span className="orig-num-badge">Orig #{originalIndex + 1}</span>
        )}
      </div>

      {/* Page Thumbnail Preview Container */}
      <div
        className="page-preview-box"
        onClick={() => onPreview(thumbnail, originalIndex)}
        title="Click to expand full page preview"
      >
        <img
          src={thumbnail}
          alt={`Page ${originalIndex + 1}`}
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: 'transform 0.25s ease'
          }}
        />
        <div className="preview-hover-overlay">
          <ZoomIn size={24} color="#fff" />
          <span>Click to Zoom</span>
        </div>
      </div>

      {/* Page Actions Footer */}
      <div className="page-actions-bar">
        <button
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => onRotate(id)}
          className="action-btn"
          title="Rotate 90° Clockwise"
        >
          <RotateCw size={15} />
        </button>

        <div {...attributes} {...listeners} className="drag-handle" title="Drag to reorder page">
          <GripVertical size={16} />
        </div>

        <button
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => onDelete(id)}
          className="action-btn delete"
          title="Delete Page"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
};

export const OrganizeTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [initialPages, setInitialPages] = useState<PageItem[]>([]);
  const [isLoadingThumbnails, setIsLoadingThumbnails] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  // Fullscreen Zoom Lightbox state
  const [previewImage, setPreviewImage] = useState<{ thumb: string; pageNum: number } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const { commitHistoryStep } = useWorkspace();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;

    setFile(uploadedFile);
    setDownloadUrl(null);
    setIsLoadingThumbnails(true);

    const blobUrl = URL.createObjectURL(uploadedFile);
    commitHistoryStep('PDF Uploaded', blobUrl, uploadedFile.name, uploadedFile.size);

    const formData = new FormData();
    formData.append('file', uploadedFile);

    try {
      const response = await fetch('http://localhost:8000/thumbnails', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Failed to generate page thumbnails');
      }

      const data = await response.json();
      const loadedPages: PageItem[] = data.thumbnails.map((thumb: string, idx: number) => ({
        id: `page-${idx}-${Date.now()}`,
        originalIndex: idx,
        rotation: 0,
        thumbnail: thumb
      }));

      setPages(loadedPages);
      setInitialPages(loadedPages);
    } catch (err) {
      console.error('Error loading page thumbnails:', err);
      alert('Failed to generate page thumbnail previews for this PDF.');
    } finally {
      setIsLoadingThumbnails(false);
    }
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (active && over && active.id !== over.id) {
      setPages((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleRotate = (id: string) => {
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, rotation: (p.rotation + 90) % 360 } : p))
    );
  };

  const handleDelete = (id: string) => {
    setPages((prev) => prev.filter((p) => p.id !== id));
  };

  const handleRotateAll = () => {
    setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + 90) % 360 })));
  };

  const handleReset = () => {
    setPages([...initialPages]);
  };

  const handleSave = async () => {
    if (!file) return;
    if (pages.length === 0) {
      alert('Your organized document cannot be empty. Keep at least one page.');
      return;
    }

    setIsSaving(true);

    try {
      const config = pages.map((p) => ({
        original_page_index: p.originalIndex,
        rotation: p.rotation
      }));

      const formData = new FormData();
      formData.append('file', file);
      formData.append('config', JSON.stringify(config));

      const response = await fetch('http://localhost:8000/organize', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) throw new Error('Organization failed');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);

      commitHistoryStep('Pages Reordered & Rotated', url, `organized_${file.name}`, blob.size);

    } catch (err) {
      console.error(err);
      alert('Failed to save organized PDF.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="tool-container" style={{ padding: '2rem', maxWidth: '1100px', margin: '0 auto' }}>
      <button
        onClick={onBack}
        style={{ marginBottom: '1.5rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
      >
        &larr; Back to Dashboard
      </button>

      <div className="glass-card" style={{ padding: '2rem', borderRadius: '16px' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Organize PDF Pages</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            Drag page thumbnails to reorder, rotate individual orientation, or delete unwanted pages.
          </p>
        </div>

        {!file ? (
          <div
            style={{
              border: '2px dashed var(--border-color)',
              borderRadius: '16px',
              padding: '4rem 2rem',
              textAlign: 'center',
              cursor: 'pointer'
            }}
            onClick={() => document.getElementById('organize-file-upload')?.click()}
          >
            <Upload size={48} style={{ margin: '0 auto 1rem', color: 'var(--accent-primary)' }} />
            <h3 style={{ marginBottom: '0.5rem' }}>Select PDF to Organize</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              We will generate live visual page previews instantly.
            </p>
            <input
              type="file"
              id="organize-file-upload"
              accept=".pdf"
              style={{ display: 'none' }}
              onChange={handleFileUpload}
            />
          </div>
        ) : isLoadingThumbnails ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <Loader2 className="animate-spin" size={42} style={{ color: 'var(--accent-primary)', marginBottom: '1rem' }} />
            <h3>Rendering Page Previews...</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Converting PDF pages to high-resolution visual thumbnails.
            </p>
          </div>
        ) : (
          <>
            {/* Toolbar Action Header */}
            <div
              style={{
                display: 'flex',
                justify: 'space-between',
                alignItems: 'center',
                marginBottom: '1.5rem',
                flexWrap: 'wrap',
                gap: '1rem',
                padding: '0.75rem 1rem',
                background: 'var(--bg-primary)',
                borderRadius: '12px',
                border: '1px solid var(--border-color)'
              }}
            >
              <div style={{ fontSize: '0.95rem' }}>
                Total Pages: <strong>{pages.length}</strong> (of {initialPages.length})
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={handleRotateAll}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.5rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-secondary)',
                    cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}
                >
                  <RotateCw size={14} /> Rotate All 90°
                </button>

                <button
                  onClick={handleReset}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.5rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-secondary)',
                    cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}
                >
                  <RefreshCw size={14} /> Reset All
                </button>
              </div>
            </div>

            {/* Drag and Drop Grid Canvas */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
                gap: '1.5rem',
                marginBottom: '2rem',
                maxHeight: '65vh',
                overflowY: 'auto',
                padding: '0.5rem'
              }}
            >
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={pages.map((p) => p.id)} strategy={rectSortingStrategy}>
                  {pages.map((page, index) => (
                    <SortablePage
                      key={page.id}
                      id={page.id}
                      index={index}
                      originalIndex={page.originalIndex}
                      rotation={page.rotation}
                      thumbnail={page.thumbnail}
                      onRotate={handleRotate}
                      onDelete={handleDelete}
                      onPreview={(thumb, origIdx) => setPreviewImage({ thumb, pageNum: origIdx + 1 })}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            </div>

            {/* Save & Export Controls */}
            {!downloadUrl ? (
              <button
                onClick={handleSave}
                disabled={isSaving || pages.length === 0}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: 'var(--accent-primary)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '12px',
                  fontWeight: '600',
                  fontSize: '1.1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.75rem',
                  cursor: isSaving || pages.length === 0 ? 'not-allowed' : 'pointer',
                  opacity: isSaving || pages.length === 0 ? 0.6 : 1
                }}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="animate-spin" size={20} /> Saving Changes...
                  </>
                ) : (
                  <>
                    <Save size={20} /> Save and Export Organized PDF
                  </>
                )}
              </button>
            ) : (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: 'center', padding: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: 'var(--success)', fontWeight: '600', fontSize: '1.1rem', marginBottom: '1.25rem' }}>
                  <FileCheck size={24} /> Document Successfully Organized!
                </div>

                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                  <a
                    href={downloadUrl}
                    download={`organized_${file.name}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '1rem 2rem',
                      background: 'var(--success)',
                      color: '#fff',
                      borderRadius: '12px',
                      textDecoration: 'none',
                      fontWeight: '600',
                      fontSize: '1rem'
                    }}
                  >
                    <FileDown size={20} /> Download Organized PDF
                  </a>

                  <button
                    onClick={() => {
                      setFile(null);
                      setDownloadUrl(null);
                      setPages([]);
                    }}
                    style={{
                      padding: '1rem 1.5rem',
                      background: 'transparent',
                      border: '1px solid var(--border-color)',
                      borderRadius: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    Organize Another PDF
                  </button>
                </div>
              </motion.div>
            )}
          </>
        )}
      </div>

      {/* Fullscreen Page Zoom Lightbox Modal */}
      <AnimatePresence>
        {previewImage && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10000,
              background: 'rgba(0, 0, 0, 0.8)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2rem'
            }}
            onClick={() => setPreviewImage(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'relative',
                maxHeight: '90vh',
                maxWidth: '85vw',
                background: 'var(--bg-primary)',
                borderRadius: '16px',
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
              }}
            >
              <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ fontWeight: '600', fontSize: '1.1rem' }}>
                  Full Page Preview — Original Page {previewImage.pageNum}
                </span>
                <button
                  onClick={() => setPreviewImage(null)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  <X size={22} />
                </button>
              </div>

              <img
                src={previewImage.thumb}
                alt="Page Preview"
                style={{
                  maxHeight: '75vh',
                  maxWidth: '100%',
                  objectFit: 'contain',
                  borderRadius: '8px',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
                }}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .page-card {
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: 12px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          boxShadow: 0 4px 12px rgba(0,0,0,0.08);
          transition: transform 0.15s, border-color 0.15s;
        }

        .page-card:hover {
          border-color: var(--accent-primary);
          transform: translateY(-2px);
        }

        .page-badge-bar {
          display: flex;
          justify-content: space-between;
          padding: 0.4rem 0.6rem;
          background: var(--bg-primary);
          border-bottom: 1px solid var(--border-color);
          font-size: 0.75rem;
          font-weight: 600;
        }

        .page-num-badge {
          color: var(--accent-primary);
        }

        .orig-num-badge {
          color: var(--text-secondary);
          font-size: 0.7rem;
        }

        .page-preview-box {
          position: relative;
          height: 180px;
          background: #1e1e24;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          cursor: pointer;
          padding: 8px;
        }

        .page-preview-box img {
          max-height: 100%;
          max-width: 100%;
          object-fit: contain;
          border-radius: 4px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
        }

        .preview-hover-overlay {
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #fff;
          font-size: 0.75rem;
          font-weight: 600;
          opacity: 0;
          transition: opacity 0.2s ease;
          gap: 0.25rem;
        }

        .page-preview-box:hover .preview-hover-overlay {
          opacity: 1;
        }

        .page-actions-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.4rem 0.6rem;
          background: var(--bg-primary);
          border-top: 1px solid var(--border-color);
        }

        .action-btn {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: color 0.15s, background 0.15s;
        }

        .action-btn:hover {
          background: rgba(255, 255, 255, 0.1);
          color: var(--accent-primary);
        }

        .action-btn.delete:hover {
          color: #ef4444;
          background: rgba(239, 68, 68, 0.15);
        }

        .drag-handle {
          color: var(--text-secondary);
          cursor: grab;
          padding: 4px;
          display: flex;
          align-items: center;
        }

        .drag-handle:active {
          cursor: grabbing;
        }
      `}</style>
    </div>
  );
};
