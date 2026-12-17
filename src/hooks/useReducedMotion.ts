// Client hook combining system prefers-reduced-motion with the user's persisted animation toggle.
'use client';

import { useAppContext } from '@/components/layout/AppProviders';

export function useReducedMotion() {
  const {
    shouldReduceMotion,
    animationsEnabled,
    systemPrefersReduced,
    setAnimationsEnabled,
    toggleAnimations,
  } = useAppContext();

  return {
    shouldReduceMotion,
    animationsEnabled,
    systemPrefersReduced,
    setAnimationsEnabled,
    toggleAnimations,
  };
}
