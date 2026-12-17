// Client context provider managing localStorage progress, cross-tab sync, theme, and motion preferences.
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
  animationsEnabled: boolean | null;
  systemPrefersReduced: boolean;
  shouldReduceMotion: boolean;
  markTested: (id: string, mode: 'id' | 'match') => void;
  addWeakSpot: (id: string) => void;
  removeWeakSpot: (id: string) => boolean;
  resetProgress: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setAnimationsEnabled: (enabled: boolean | null) => void;
  toggleAnimations: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<ProgressState>(() =>
    createEmptyProgress(null, null)
  );
  const [effectiveTheme, setEffectiveTheme] = useState<ThemeMode>('light');
  const [systemPrefersReduced, setSystemPrefersReduced] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const animationsEnabled = progress.animationsEnabled ?? null;
  const shouldReduceMotion =
    animationsEnabled === false
      ? true
      : animationsEnabled === true
        ? false
        : systemPrefersReduced;

  useEffect(() => {
    const loaded = loadProgressFromStorage();
    setProgress(loaded);
    const resolved = resolveEffectiveTheme(loaded.theme);
    setEffectiveTheme(resolved);
    document.documentElement.setAttribute('data-theme', resolved);

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSystemPrefersReduced(motionQuery.matches);
    const initialReduced =
      loaded.animationsEnabled === false
        ? true
        : loaded.animationsEnabled === true
          ? false
          : motionQuery.matches;
    document.documentElement.setAttribute(
      'data-motion',
      initialReduced ? 'reduced' : 'full'
    );

    requestAnimationFrame(() => {
      document.documentElement.classList.add('theme-ready');
    });
    setHydrated(true);

    const themeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleThemeMedia = () => {
      setProgress((current) => {
        if (current.theme !== null) return current;
        const nextTheme: ThemeMode = themeQuery.matches ? 'dark' : 'light';
        setEffectiveTheme(nextTheme);
        document.documentElement.setAttribute('data-theme', nextTheme);
        return current;
      });
    };

    const handleMotionMedia = (e: MediaQueryListEvent) => {
      setSystemPrefersReduced(e.matches);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      const synced = loadProgressFromStorage();
      setProgress(synced);
      const nextTheme = resolveEffectiveTheme(synced.theme);
      setEffectiveTheme(nextTheme);
      document.documentElement.setAttribute('data-theme', nextTheme);
    };

    themeQuery.addEventListener('change', handleThemeMedia);
    motionQuery.addEventListener('change', handleMotionMedia);
    window.addEventListener('storage', handleStorage);
    return () => {
      themeQuery.removeEventListener('change', handleThemeMedia);
      motionQuery.removeEventListener('change', handleMotionMedia);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.setAttribute(
      'data-motion',
      shouldReduceMotion ? 'reduced' : 'full'
    );
  }, [hydrated, shouldReduceMotion]);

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
      const next = createEmptyProgress(
        prev.theme,
        prev.animationsEnabled ?? null
      );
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

  const setAnimationsEnabled = useCallback((enabled: boolean | null) => {
    setProgress((prev) => {
      const next: ProgressState = {
        ...prev,
        animationsEnabled: enabled,
      };
      saveProgressToStorage(next);
      return next;
    });
  }, []);

  const toggleAnimations = useCallback(() => {
    setAnimationsEnabled(shouldReduceMotion ? true : false);
  }, [shouldReduceMotion, setAnimationsEnabled]);

  const value = useMemo<AppContextValue>(
    () => ({
      progress,
      effectiveTheme,
      hydrated,
      animationsEnabled,
      systemPrefersReduced,
      shouldReduceMotion,
      markTested,
      addWeakSpot,
      removeWeakSpot,
      resetProgress,
      setTheme,
      toggleTheme,
      setAnimationsEnabled,
      toggleAnimations,
    }),
    [
      progress,
      effectiveTheme,
      hydrated,
      animationsEnabled,
      systemPrefersReduced,
      shouldReduceMotion,
      markTested,
      addWeakSpot,
      removeWeakSpot,
      resetProgress,
      setTheme,
      toggleTheme,
      setAnimationsEnabled,
      toggleAnimations,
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
