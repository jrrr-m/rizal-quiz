// Client context provider managing localStorage progress, cross-tab sync, and flash-free theme resolution.
'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  createEmptyProgress,
  loadProgressFromStorage,
  resolveEffectiveTheme,
  saveProgressToStorage,
  STORAGE_KEY,
} from '@/lib/storage';
import type { ProgressState, ThemeMode } from '@/types/quiz';

export interface AppContextValue {
  progress: ProgressState;
  effectiveTheme: ThemeMode;
  hydrated: boolean;
  markTested: (id: string, mode: 'id' | 'match') => void;
  addWeakSpot: (id: string) => void;
  removeWeakSpot: (id: string) => boolean;
  resetProgress: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<ProgressState>(() =>
    createEmptyProgress(null)
  );
  const [effectiveTheme, setEffectiveTheme] = useState<ThemeMode>('light');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const loaded = loadProgressFromStorage();
    setProgress(loaded);
    const resolved = resolveEffectiveTheme(loaded.theme);
    setEffectiveTheme(resolved);
    document.documentElement.setAttribute('data-theme', resolved);
    setHydrated(true);

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = () => {
      setProgress((current) => {
        if (current.theme !== null) return current;
        const nextTheme: ThemeMode = mediaQuery.matches ? 'dark' : 'light';
        setEffectiveTheme(nextTheme);
        document.documentElement.setAttribute('data-theme', nextTheme);
        return current;
      });
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      const synced = loadProgressFromStorage();
      setProgress(synced);
      const nextTheme = resolveEffectiveTheme(synced.theme);
      setEffectiveTheme(nextTheme);
      document.documentElement.setAttribute('data-theme', nextTheme);
    };

    mediaQuery.addEventListener('change', handleMediaChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      mediaQuery.removeEventListener('change', handleMediaChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const markTested = useCallback((id: string, mode: 'id' | 'match') => {
    setProgress((prev) => {
      const key = mode === 'id' ? 'idTested' : 'matchTested';
      if (prev[key].includes(id)) return prev;
      const next: ProgressState = {
        ...prev,
        [key]: [...prev[key], id],
      };
      saveProgressToStorage(next);
      return next;
    });
  }, []);

  const addWeakSpot = useCallback((id: string) => {
    setProgress((prev) => {
      if (prev.weakSpots.includes(id)) return prev;
      const next: ProgressState = {
        ...prev,
        weakSpots: [...prev.weakSpots, id],
      };
      saveProgressToStorage(next);
      return next;
    });
  }, []);

  const removeWeakSpot = useCallback((id: string): boolean => {
    let removed = false;
    setProgress((prev) => {
      if (!prev.weakSpots.includes(id)) return prev;
      removed = true;
      const next: ProgressState = {
        ...prev,
        weakSpots: prev.weakSpots.filter((w) => w !== id),
      };
      saveProgressToStorage(next);
      return next;
    });
    return removed;
  }, []);

  const resetProgress = useCallback(() => {
    setProgress((prev) => {
      const next = createEmptyProgress(prev.theme);
      saveProgressToStorage(next);
      return next;
    });
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setEffectiveTheme(theme);
    document.documentElement.setAttribute('data-theme', theme);
    setProgress((prev) => {
      const next: ProgressState = {
        ...prev,
        theme,
      };
      saveProgressToStorage(next);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(effectiveTheme === 'dark' ? 'light' : 'dark');
  }, [effectiveTheme, setTheme]);

  const value = useMemo<AppContextValue>(
    () => ({
      progress,
      effectiveTheme,
      hydrated,
      markTested,
      addWeakSpot,
      removeWeakSpot,
      resetProgress,
      setTheme,
      toggleTheme,
    }),
    [
      progress,
      effectiveTheme,
      hydrated,
      markTested,
      addWeakSpot,
      removeWeakSpot,
      resetProgress,
      setTheme,
      toggleTheme,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProviders');
  }
  return ctx;
}
