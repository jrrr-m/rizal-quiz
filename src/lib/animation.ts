// Centralized archival & scholarly animation tokens (durations, easings, springs, staggers, and distances).

export const ANIMATION_CONFIG = {
  durations: {
    instant: 0.14,
    fast: 0.18,
    base: 0.24,
    page: 0.28,
    stamp: 0.42,
    countUp: 0.48,
    celebration: 0.72,
  },
  easings: {
    inkSettle: [0.22, 1, 0.36, 1] as const,
    paperTurn: [0.25, 0.8, 0.25, 1] as const,
    gentleOut: [0, 0, 0.2, 1] as const,
  },
  springs: {
    snappy: { type: 'spring' as const, stiffness: 420, damping: 30, mass: 0.8 },
    stamp: { type: 'spring' as const, stiffness: 500, damping: 24, mass: 0.9 },
    cardLift: { type: 'spring' as const, stiffness: 380, damping: 26, mass: 0.85 },
  },
  stagger: {
    fast: 0.025,
    base: 0.04,
    batchReveal: 0.065,
    maxTotal: 0.32,
  },
  distances: {
    slideYDesktop: 10,
    slideYMobile: 6,
    slideXDesktop: 16,
    slideXMobile: 10,
    shakeX: 5,
  },
} as const;

export function getStaggerDelay(
  index: number,
  step: number = ANIMATION_CONFIG.stagger.base,
  maxTotal: number = ANIMATION_CONFIG.stagger.maxTotal
): number {
  return Math.min(index * step, maxTotal);
}
