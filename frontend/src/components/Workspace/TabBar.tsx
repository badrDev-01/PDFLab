import React from 'react';
import { useWorkspace } from './WorkspaceContext';
import { Plus, X, History, RotateCcw, RotateCw, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

export const TabBar: React.FC = () => {
  const {
    tabs,
    activeTabId,
    activeTab,
    openNewTab,
    closeTab,
    switchTab,
    isHistoryDrawerOpen,
    setIsHistoryDrawerOpen,
    undo,
    redo
  } = useWorkspace();

  const canUndo = activeTab && activeTab.historyIndex > 0;
  const canRedo = activeTab && activeTab.historyIndex < activeTab.history.length - 1;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: 'var(--bg-primary)',
        borderBottom: '1px solid var(--border-color)',
        padding: '0.4rem 1rem',
        gap: '1rem',
        overflowX: 'auto'
      }}
    >
      {/* Tabs Row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flex: 1, overflowX: 'auto' }}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          return (
            <motion.div
              key={tab.id}
              onClick={() => switchTab(tab.id)}
              whileHover={{ y: -1 }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.45rem 0.85rem',
                borderRadius: '8px',
                background: isActive ? 'var(--bg-secondary)' : 'transparent',
                border: isActive ? '1px solid var(--border-color)' : '1px solid transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                fontSize: '0.85rem',
                fontWeight: isActive ? '600' : '400',
                cursor: 'pointer',
                userSelect: 'none',
                minWidth: '130px',
                maxWidth: '220px',
                boxShadow: isActive ? '0 2px 8px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.15s'
              }}
            >
              <FileText size={15} style={{ color: isActive ? 'var(--accent-primary)' : 'inherit', flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                {tab.title}
              </span>

              {tab.activeTool && (
                <span
                  style={{
                    fontSize: '0.65rem',
                    padding: '0.15rem 0.4rem',
                    borderRadius: '4px',
                    background: 'var(--accent-primary)20',
                    color: 'var(--accent-primary)',
                    fontWeight: '700',
                    textTransform: 'uppercase'
                  }}
                >
                  {tab.activeTool}
                </span>
              )}

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  padding: '2px',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title="Close Tab (Ctrl+W)"
              >
                <X size={13} />
              </button>
            </motion.div>
          );
        })}

        <button
          onClick={() => openNewTab()}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.45rem 0.7rem',
            borderRadius: '8px',
            border: '1px border var(--border-color)',
            background: 'transparent',
            color: 'var(--text-secondary)',
            fontSize: '0.85rem',
            cursor: 'pointer'
          }}
          title="Open New Tab"
        >
          <Plus size={16} /> New Tab
        </button>
      </div>

      {/* Undo / Redo & History Timeline Trigger */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
        <button
          onClick={undo}
          disabled={!canUndo}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.4rem 0.65rem',
            borderRadius: '6px',
            border: '1px solid var(--border-color)',
            background: 'var(--bg-secondary)',
            color: canUndo ? 'var(--text-primary)' : 'var(--text-secondary)',
            opacity: canUndo ? 1 : 0.4,
            cursor: canUndo ? 'pointer' : 'not-allowed',
            fontSize: '0.8rem'
          }}
          title="Undo Action (Ctrl+Z)"
        >
          <RotateCcw size={14} />
        </button>

        <button
          onClick={redo}
          disabled={!canRedo}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.4rem 0.65rem',
            borderRadius: '6px',
            border: '1px solid var(--border-color)',
            background: 'var(--bg-secondary)',
            color: canRedo ? 'var(--text-primary)' : 'var(--text-secondary)',
            opacity: canRedo ? 1 : 0.4,
            cursor: canRedo ? 'pointer' : 'not-allowed',
            fontSize: '0.8rem'
          }}
          title="Redo Action (Ctrl+Y)"
        >
          <RotateCw size={14} />
        </button>

        <button
          onClick={() => setIsHistoryDrawerOpen(!isHistoryDrawerOpen)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.4rem 0.75rem',
            borderRadius: '6px',
            border: '1px solid var(--border-color)',
            background: isHistoryDrawerOpen ? 'var(--accent-primary)' : 'var(--bg-secondary)',
            color: isHistoryDrawerOpen ? '#fff' : 'var(--text-primary)',
            fontSize: '0.8rem',
            fontWeight: '600',
            cursor: 'pointer'
          }}
          title="Toggle Timeline Scrubber (Ctrl+H)"
        >
          <History size={14} />
          <span>
            Timeline {activeTab && activeTab.history.length > 0 ? `(${activeTab.historyIndex + 1}/${activeTab.history.length})` : ''}
          </span>
        </button>
      </div>
    </div>
  );
};
