import { useState, useEffect } from 'react';
import { Dashboard } from './components/Dashboard/Dashboard';
import { CanvasTool } from './components/Tools/CanvasTool';
import { WorkflowTool } from './components/Tools/WorkflowTool';

import { DiffTool } from './components/Tools/DiffTool';
import { MergeTool } from './components/Tools/MergeTool';
import { SplitTool } from './components/Tools/SplitTool';
import { TranslateTool } from './components/Tools/TranslateTool';
import { OCRTool } from './components/Tools/OCRTool';
import { CompressTool } from './components/Tools/CompressTool';
import { ConvertTool } from './components/Tools/ConvertTool';
import { CreateTool } from './components/Tools/CreateTool';
import { OrganizeTool } from './components/Tools/OrganizeTool';
import { ProtectTool } from './components/Tools/ProtectTool';
import { WriterTool } from './components/Tools/WriterTool';
import { VaultTool } from './components/Tools/VaultTool';
import { CommandPalette } from './components/Common/CommandPalette';
import { WorkspaceProvider, useWorkspace } from './components/Workspace/WorkspaceContext';
import { TabBar } from './components/Workspace/TabBar';
import { HistoryTimeline } from './components/Workspace/HistoryTimeline';
import { Sun, Moon, Command } from 'lucide-react';
import './App.css';

function MainWorkspace() {
  const { activeTab, setActiveTool, undo, redo, isHistoryDrawerOpen, setIsHistoryDrawerOpen } = useWorkspace();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const activeTool = activeTab ? activeTab.activeTool : null;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+K / Cmd+K -> Command Palette
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
      // Ctrl+Z -> Undo
      else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
      // Ctrl+Y or Ctrl+Shift+Z -> Redo
      else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        redo();
      }
      // Ctrl+H -> History Drawer
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setIsHistoryDrawerOpen(!isHistoryDrawerOpen);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, isHistoryDrawerOpen, setIsHistoryDrawerOpen]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <main style={{ position: 'relative', display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Workspace Tab Bar */}
      <TabBar />

      {/* Top Floating Utility Controls */}
      <div
        style={{
          position: 'fixed',
          top: '3.5rem',
          right: '1rem',
          zIndex: 9990,
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'center'
        }}
      >
        <button
          onClick={() => setIsCommandPaletteOpen(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.45rem 0.85rem',
            borderRadius: '20px',
            border: '1px solid var(--border-color)',
            background: 'var(--bg-secondary)',
            color: 'var(--text-secondary)',
            fontSize: '0.85rem',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
          }}
          title="Open Command Palette (Ctrl+K)"
        >
          <Command size={14} />
          <span>Quick Search (Ctrl+K)</span>
        </button>

        <button
          onClick={toggleTheme}
          style={{
            padding: '0.5rem',
            borderRadius: '50%',
            aspectRatio: '1/1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid var(--border-color)',
            background: 'var(--bg-secondary)',
            color: 'var(--text-primary)',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
          }}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onSelectTool={(toolId) => setActiveTool(toolId)}
        onToggleTheme={toggleTheme}
        currentTheme={theme}
      />

      <HistoryTimeline />

      {/* Main Workspace Body */}
      <div style={{ flex: 1 }}>
        {activeTool === null && <Dashboard onSelectTool={(id) => setActiveTool(id)} />}
        {activeTool === 'canvas' && <CanvasTool onBack={() => setActiveTool(null)} />}
        {activeTool === 'workflow' && <WorkflowTool onBack={() => setActiveTool(null)} />}
        {activeTool === 'diff' && <DiffTool onBack={() => setActiveTool(null)} />}
        {activeTool === 'merge' && <MergeTool onBack={() => setActiveTool(null)} />}
        {activeTool === 'split' && <SplitTool onBack={() => setActiveTool(null)} />}
        {activeTool === 'translate' && <TranslateTool onBack={() => setActiveTool(null)} />}
        {activeTool === 'ocr' && <OCRTool onBack={() => setActiveTool(null)} />}
        {activeTool === 'compress' && <CompressTool onBack={() => setActiveTool(null)} />}
        {activeTool === 'convert' && <ConvertTool onBack={() => setActiveTool(null)} />}
        {activeTool === 'protect' && <ProtectTool onBack={() => setActiveTool(null)} />}
        {activeTool === 'writer' && <WriterTool onBack={() => setActiveTool(null)} />}
        {activeTool === 'vault' && <VaultTool onBack={() => setActiveTool(null)} />}
        {activeTool === 'create' && <CreateTool onBack={() => setActiveTool(null)} />}
        {activeTool === 'organize' && <OrganizeTool onBack={() => setActiveTool(null)} />}
        {activeTool !== null &&
          !['canvas', 'workflow', 'diff', 'merge', 'split', 'translate', 'ocr', 'compress', 'convert', 'protect', 'writer', 'vault', 'create', 'organize'].includes(activeTool) && (
            <div style={{ padding: '4rem', textAlign: 'center' }}>
              <h2>{activeTool.charAt(0).toUpperCase() + activeTool.slice(1)} Tool Coming Soon</h2>
              <button onClick={() => setActiveTool(null)} style={{ marginTop: '2rem' }}>
                Back to Dashboard
              </button>
            </div>
          )}
      </div>

    </main>
  );
}

function App() {
  return (
    <WorkspaceProvider>
      <MainWorkspace />
    </WorkspaceProvider>
  );
}

export default App;
