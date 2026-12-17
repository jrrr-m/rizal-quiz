// Client hook exposing the active light/dark theme and toggle controls.
'use client';

import { useAppContext } from '@/components/layout/AppProviders';

export function useTheme() {
  const { effectiveTheme, hydrated, setTheme, toggleTheme } = useAppContext();

  return {
    theme: effectiveTheme,
    hydrated,
    setTheme,
    toggleTheme,
  };
}
