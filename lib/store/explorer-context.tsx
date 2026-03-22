"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type {
  ConnectionError,
  ExplorerSnapshot,
  InspectionApiResponse,
  ResourcePreview,
} from "@/lib/types";

interface ExplorerContextValue {
  snapshot: ExplorerSnapshot | null;
  history: ExplorerSnapshot[];
  isHydrated: boolean;
  isConnecting: boolean;
  lastError: ConnectionError | null;
  connectToServer: (url: string) => Promise<InspectionApiResponse>;
  loadDemo: () => Promise<InspectionApiResponse>;
  restoreSnapshot: (id: string) => void;
  setResourcePreview: (uri: string, preview: ResourcePreview) => void;
  clearError: () => void;
}

const ACTIVE_SNAPSHOT_KEY = "mcp-explorer-active";
const HISTORY_KEY = "mcp-explorer-history";

const ExplorerContext = createContext<ExplorerContextValue | null>(null);

export function ExplorerProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<ExplorerSnapshot | null>(null);
  const [history, setHistory] = useState<ExplorerSnapshot[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [lastError, setLastError] = useState<ConnectionError | null>(null);

  useEffect(() => {
    const storedHistory = window.localStorage.getItem(HISTORY_KEY);
    const storedActive = window.localStorage.getItem(ACTIVE_SNAPSHOT_KEY);

    if (storedHistory) {
      setHistory(JSON.parse(storedHistory) as ExplorerSnapshot[]);
    }

    if (storedActive) {
      setSnapshot(JSON.parse(storedActive) as ExplorerSnapshot);
    }

    setIsHydrated(true);
  }, []);

  const persist = useCallback((nextSnapshot: ExplorerSnapshot) => {
    setSnapshot(nextSnapshot);
    setHistory((previous) => {
      const nextHistory = [nextSnapshot, ...previous.filter((item) => item.id !== nextSnapshot.id)].slice(0, 6);
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
      return nextHistory;
    });

    window.localStorage.setItem(ACTIVE_SNAPSHOT_KEY, JSON.stringify(nextSnapshot));
  }, []);

  const patchSnapshot = useCallback(
    (updater: (current: ExplorerSnapshot) => ExplorerSnapshot) => {
      setSnapshot((current) => {
        if (!current) {
          return current;
        }

        const nextSnapshot = updater(current);
        window.localStorage.setItem(ACTIVE_SNAPSHOT_KEY, JSON.stringify(nextSnapshot));
        setHistory((previous) => {
          const nextHistory = previous.map((item) =>
            item.id === nextSnapshot.id ? nextSnapshot : item,
          );
          window.localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
          return nextHistory;
        });

        return nextSnapshot;
      });
    },
    [],
  );

  const runInspection = useCallback(
    async (payload: { url?: string; demo?: boolean }) => {
      setIsConnecting(true);
      setLastError(null);

      try {
        const response = await fetch("/api/inspect", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });

        const data = (await response.json()) as InspectionApiResponse;

        if (!data.ok) {
          setLastError(data.error);
          return data;
        }

        persist(data.snapshot);
        return data;
      } finally {
        setIsConnecting(false);
      }
    },
    [persist],
  );

  const value = useMemo<ExplorerContextValue>(
    () => ({
      snapshot,
      history,
      isHydrated,
      isConnecting,
      lastError,
      connectToServer: (url: string) => runInspection({ url }),
      loadDemo: () => runInspection({ demo: true }),
      restoreSnapshot: (id: string) => {
        const restored = history.find((item) => item.id === id);

        if (!restored) {
          return;
        }

        setSnapshot(restored);
        window.localStorage.setItem(ACTIVE_SNAPSHOT_KEY, JSON.stringify(restored));
      },
      setResourcePreview: (uri: string, preview: ResourcePreview) => {
        patchSnapshot((current) => ({
          ...current,
          resources: current.resources.map((resource) =>
            resource.uri === uri ? { ...resource, preview } : resource,
          ),
        }));
      },
      clearError: () => setLastError(null),
    }),
    [history, isConnecting, isHydrated, lastError, patchSnapshot, runInspection, snapshot],
  );

  return <ExplorerContext.Provider value={value}>{children}</ExplorerContext.Provider>;
}

export function useExplorer() {
  const context = useContext(ExplorerContext);

  if (!context) {
    throw new Error("useExplorer must be used inside ExplorerProvider");
  }

  return context;
}
