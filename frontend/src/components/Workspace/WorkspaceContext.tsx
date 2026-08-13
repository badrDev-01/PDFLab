import React, { createContext, useContext, useState, useEffect } from 'react';

export interface HistoryStep {
  id: string;
  timestamp: number;
  actionName: string;
  fileBlobUrl: string;
  fileName: string;
  fileSize: number;
  metadata?: Record<string, any>;
}

export interface WorkspaceTab {
  id: string;
  title: string;
  activeTool: string | null;
  history: HistoryStep[];
  historyIndex: number; // Pointer to active step in history
}

interface WorkspaceContextType {
  tabs: WorkspaceTab[];
  activeTabId: string;
  activeTab: WorkspaceTab | null;
  isHistoryDrawerOpen: boolean;
  setIsHistoryDrawerOpen: (open: boolean) => void;
  openNewTab: (title?: string, activeTool?: string | null) => string;
  closeTab: (tabId: string) => void;
  switchTab: (tabId: string) => void;
  setActiveTool: (toolId: string | null) => void;
  commitHistoryStep: (actionName: string, fileBlobUrl: string, fileName: string, fileSize: number, metadata?: Record<string, any>) => void;
  undo: () => void;
  redo: () => void;
  jumpToHistoryStep: (index: number) => void;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

const DEFAULT_TAB: WorkspaceTab = {
  id: 'tab-default',
  title: 'PDF Workspace 1',
  activeTool: null,
  history: [],
  historyIndex: -1
};

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tabs, setTabs] = useState<WorkspaceTab[]>([DEFAULT_TAB]);
  const [activeTabId, setActiveTabId] = useState<string>('tab-default');
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0] || null;

  const openNewTab = (title: string = 'New Document', activeTool: string | null = null): string => {
    const newId = `tab-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newTab: WorkspaceTab = {
      id: newId,
      title,
      activeTool,
      history: [],
      historyIndex: -1
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newId);
    return newId;
  };

  const closeTab = (tabId: string) => {
    if (tabs.length === 1) {
      // Don't close last remaining tab, reset it instead
      setTabs([
        {
          id: `tab-${Date.now()}`,
          title: 'PDF Workspace 1',
          activeTool: null,
          history: [],
          historyIndex: -1
        }
      ]);
      return;
    }

    const remaining = tabs.filter((t) => t.id !== tabId);
    setTabs(remaining);

    if (activeTabId === tabId) {
      setActiveTabId(remaining[remaining.length - 1].id);
    }
  };

  const switchTab = (tabId: string) => {
    if (tabs.some((t) => t.id === tabId)) {
      setActiveTabId(tabId);
    }
  };

  const setActiveTool = (toolId: string | null) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTabId ? { ...t, activeTool: toolId } : t))
    );
  };

  const commitHistoryStep = (
    actionName: string,
    fileBlobUrl: string,
    fileName: string,
    fileSize: number,
    metadata?: Record<string, any>
  ) => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTabId) return t;

        // Truncate any redo stack if we commit a new step after undoing
        const currentHistory = t.history.slice(0, t.historyIndex + 1);
        const newStep: HistoryStep = {
          id: `step-${Date.now()}`,
          timestamp: Date.now(),
          actionName,
          fileBlobUrl,
          fileName,
          fileSize,
          metadata
        };

        const updatedHistory = [...currentHistory, newStep];
        return {
          ...t,
          title: fileName || t.title,
          history: updatedHistory,
          historyIndex: updatedHistory.length - 1
        };
      })
    );
  };

  const undo = () => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTabId) return t;
        if (t.historyIndex > 0) {
          return { ...t, historyIndex: t.historyIndex - 1 };
        }
        return t;
      })
    );
  };

  const redo = () => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTabId) return t;
        if (t.historyIndex < t.history.length - 1) {
          return { ...t, historyIndex: t.historyIndex + 1 };
        }
        return t;
      })
    );
  };

  const jumpToHistoryStep = (index: number) => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTabId) return t;
        if (index >= 0 && index < t.history.length) {
          return { ...t, historyIndex: index };
        }
        return t;
      })
    );
  };

  return (
    <WorkspaceContext.Provider
      value={{
        tabs,
        activeTabId,
        activeTab,
        isHistoryDrawerOpen,
        setIsHistoryDrawerOpen,
        openNewTab,
        closeTab,
        switchTab,
        setActiveTool,
        commitHistoryStep,
        undo,
        redo,
        jumpToHistoryStep
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};
