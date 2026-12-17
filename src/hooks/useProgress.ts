// Client hook exposing study progress mutations and coverage state.
'use client';

import { useAppContext } from '@/components/layout/AppProviders';

export function useProgress() {
  const {
    progress,
    hydrated,
    markTested,
    addWeakSpot,
    removeWeakSpot,
    resetProgress,
  } = useAppContext();

  return {
    progress,
    hydrated,
    markTested,
    addWeakSpot,
    removeWeakSpot,
    resetProgress,
  };
}
