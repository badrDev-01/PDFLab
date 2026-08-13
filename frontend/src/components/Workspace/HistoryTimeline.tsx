import React from 'react';
import { useWorkspace } from './WorkspaceContext';
import { History, X, RotateCcw, FileDown, CheckCircle2, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const HistoryTimeline: React.FC = () => {
  const {
    activeTab,
    isHistoryDrawerOpen,
    setIsHistoryDrawerOpen,
    jumpToHistoryStep
  } = useWorkspace();

  if (!isHistoryDrawerOpen || !activeTab) return null;

  const history = activeTab.history;
  const currentIndex = activeTab.historyIndex;

  const formatTime = (timestamp: number) => {
    const d = new Date(timestamp);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <AnimatePresence>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9998,
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          justifyContent: 'flex-end'
        }}
        onClick={() => setIsHistoryDrawerOpen(false)}
      >
        <motion.div
          initial={{ x: 380 }}
          animate={{ x: 0 }}
          exit={{ x: 380 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          onClick={(e) => e.stopPropagation()}
          style={{
            width: '380px',
            height: '100vh',
            background: 'var(--bg-primary)',
            borderLeft: '1px solid var(--border-color)',
            boxShadow: '-10px 0 30px rgba(0,0,0,0.3)',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {/* Drawer Header */}
          <div
            style={{
              padding: '1.25rem',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <History size={22} style={{ color: 'var(--accent-primary)' }} />
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>History Timeline</h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Scrub to undo or redo document states
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsHistoryDrawerOpen(false)}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Scrubber Range Slider Control */}
          {history.length > 1 && (
            <div style={{ padding: '1.25rem', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.5rem', fontWeight: '600' }}>
                <span>Timeline Scrubber</span>
                <span>
                  Step {currentIndex + 1} / {history.length}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={history.length - 1}
                value={currentIndex >= 0 ? currentIndex : 0}
                onChange={(e) => jumpToHistoryStep(Number(e.target.value))}
                style={{ width: '100%', cursor: 'pointer', accentColor: 'var(--accent-primary)' }}
              />
            </div>
          )}

          {/* Timeline Stack Items */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
            {history.length === 0 ? (
              <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                <Clock size={36} style={{ opacity: 0.4, marginBottom: '0.75rem' }} />
                <p style={{ margin: 0, fontSize: '0.95rem' }}>No history recorded yet.</p>
                <span style={{ fontSize: '0.8rem' }}>Perform actions (upload, organize, rotate) to record snapshots.</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {history.map((step, idx) => {
                  const isActiveState = idx === currentIndex;
                  const isFutureState = idx > currentIndex;

                  return (
                    <div
                      key={step.id}
                      onClick={() => jumpToHistoryStep(idx)}
                      style={{
                        padding: '1rem',
                        borderRadius: '12px',
                        border: isActiveState ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                        background: isActiveState ? 'rgba(99, 102, 241, 0.12)' : isFutureState ? 'var(--bg-primary)' : 'var(--bg-secondary)',
                        opacity: isFutureState ? 0.5 : 1,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: '700',
                              padding: '0.15rem 0.45rem',
                              borderRadius: '10px',
                              background: isActiveState ? 'var(--accent-primary)' : 'var(--border-color)',
                              color: isActiveState ? '#fff' : 'var(--text-secondary)'
                            }}
                          >
                            #{idx + 1}
                          </span>
                          <strong style={{ fontSize: '0.95rem' }}>{step.actionName}</strong>
                        </div>
                        {isActiveState && <CheckCircle2 size={16} style={{ color: 'var(--accent-primary)' }} />}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
                        <span>{formatTime(step.timestamp)}</span>
                        <span>{formatBytes(step.fileSize)}</span>
                      </div>

                      {/* Download Snapshot Button */}
                      {step.fileBlobUrl && (
                        <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              jumpToHistoryStep(idx);
                            }}
                            style={{
                              flex: 1,
                              padding: '0.35rem',
                              borderRadius: '6px',
                              border: '1px solid var(--border-color)',
                              background: 'transparent',
                              fontSize: '0.75rem',
                              cursor: 'pointer'
                            }}
                          >
                            {isActiveState ? 'Active State' : 'Revert to this'}
                          </button>
                          <a
                            href={step.fileBlobUrl}
                            download={`snapshot_${step.fileName || 'document.pdf'}`}
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              padding: '0.35rem 0.6rem',
                              borderRadius: '6px',
                              background: 'var(--bg-primary)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-primary)',
                              fontSize: '0.75rem',
                              textDecoration: 'none',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.2rem'
                            }}
                          >
                            <FileDown size={13} />
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
