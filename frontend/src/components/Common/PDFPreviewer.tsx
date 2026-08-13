import React, { useState } from 'react';
import { FileDown, Maximize2, Minimize2, ZoomIn, ZoomOut, RotateCw } from 'lucide-react';

interface PDFPreviewerProps {
  url: string;
  filename?: string;
  onClose?: () => void;
}

export const PDFPreviewer: React.FC<PDFPreviewerProps> = ({ url, filename = 'document.pdf', onClose }) => {
  const [zoom, setZoom] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 25, 200));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 25, 50));
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: isFullScreen ? '100vh' : '550px',
        width: '100%',
        background: 'var(--bg-secondary)',
        borderRadius: isFullScreen ? '0' : '16px',
        border: '1px solid var(--border-color)',
        overflow: 'hidden',
        position: isFullScreen ? 'fixed' : 'relative',
        inset: isFullScreen ? 0 : 'auto',
        zIndex: isFullScreen ? 9999 : 1
      }}
    >
      {/* Viewer Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.75rem 1.25rem',
          background: 'var(--bg-primary)',
          borderBottom: '1px solid var(--border-color)'
        }}
      >
        <div style={{ fontWeight: '600', fontSize: '0.95rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '250px' }}>
          {filename}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            onClick={handleZoomOut}
            title="Zoom Out"
            style={{ padding: '0.4rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', cursor: 'pointer' }}
          >
            <ZoomOut size={16} />
          </button>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', minWidth: '45px', textAlign: 'center' }}>
            {zoom}%
          </span>
          <button
            onClick={handleZoomIn}
            title="Zoom In"
            style={{ padding: '0.4rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', cursor: 'pointer' }}
          >
            <ZoomIn size={16} />
          </button>
          <button
            onClick={handleRotate}
            title="Rotate View"
            style={{ padding: '0.4rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', cursor: 'pointer' }}
          >
            <RotateCw size={16} />
          </button>
          <button
            onClick={() => setIsFullScreen(!isFullScreen)}
            title="Toggle Fullscreen"
            style={{ padding: '0.4rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', cursor: 'pointer' }}
          >
            {isFullScreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>

          <a
            href={url}
            download={filename}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.4rem 0.8rem',
              borderRadius: '6px',
              background: 'var(--accent-primary)',
              color: '#fff',
              textDecoration: 'none',
              fontSize: '0.85rem',
              fontWeight: '600',
              marginLeft: '0.5rem'
            }}
          >
            <FileDown size={16} /> Download
          </a>

          {onClose && (
            <button
              onClick={onClose}
              style={{ padding: '0.4rem 0.8rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer' }}
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* PDF View Container */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'auto',
          padding: '1rem',
          background: 'var(--bg-secondary)'
        }}
      >
        <iframe
          src={`${url}#toolbar=0&navpanes=0`}
          title="PDF Live Preview"
          style={{
            width: `${zoom}%`,
            height: '100%',
            border: 'none',
            borderRadius: '8px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
            transform: `rotate(${rotation}deg)`,
            transition: 'transform 0.2s, width 0.2s'
          }}
        />
      </div>
    </div>
  );
};
