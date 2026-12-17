// Generic lazy-loaded Motion primitives for scholarly archival transitions, stamps, shakes, count-ups, and skeletons.
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { LazyMotion, m } from 'motion/react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { ANIMATION_CONFIG, getStaggerDelay } from '@/lib/animation';

const loadMotionFeatures = () =>
  import('motion/react').then((mod) => mod.domAnimation);

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      {children}
    </LazyMotion>
  );
}

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { shouldReduceMotion } = useReducedMotion();

  if (shouldReduceMotion) {
    return (
      <m.div
        key={pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: ANIMATION_CONFIG.durations.instant }}
      >
        {children}
      </m.div>
    );
  }

  return (
    <m.div
      key={pathname}
      initial={{ opacity: 0, y: ANIMATION_CONFIG.distances.slideYMobile }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: ANIMATION_CONFIG.durations.page,
        ease: ANIMATION_CONFIG.easings.inkSettle,
      }}
    >
      {children}
    </m.div>
  );
}

export interface FadeInProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export function FadeIn({ children, delay = 0, className = '' }: FadeInProps) {
  const { shouldReduceMotion } = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      initial={{ opacity: 0, y: ANIMATION_CONFIG.distances.slideYMobile }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: ANIMATION_CONFIG.durations.base,
        delay,
        ease: ANIMATION_CONFIG.easings.inkSettle,
      }}
      className={className}
    >
      {children}
    </m.div>
  );
}

export interface StaggerProps {
  children: React.ReactNode;
  className?: string;
}

export function Stagger({ children, className = '' }: StaggerProps) {
  return <div className={className}>{children}</div>;
}

export interface StaggerItemProps {
  children: React.ReactNode;
  index: number;
  step?: number;
  className?: string;
}

export function StaggerItem({
  children,
  index,
  step = ANIMATION_CONFIG.stagger.base,
  className = '',
}: StaggerItemProps) {
  const { shouldReduceMotion } = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      initial={{ opacity: 0, y: ANIMATION_CONFIG.distances.slideYMobile }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: ANIMATION_CONFIG.durations.base,
        delay: getStaggerDelay(index, step),
        ease: ANIMATION_CONFIG.easings.inkSettle,
      }}
      className={className}
    >
      {children}
    </m.div>
  );
}

export interface FeedbackShakeProps {
  children: React.ReactNode;
  shakeKey: number;
  className?: string;
}

export function FeedbackShake({
  children,
  shakeKey,
  className = '',
}: FeedbackShakeProps) {
  const { shouldReduceMotion } = useReducedMotion();

  if (shouldReduceMotion || shakeKey === 0) {
    return <div className={className}>{children}</div>;
  }

  const d = ANIMATION_CONFIG.distances.shakeX;
  return (
    <m.div
      key={shakeKey}
      initial={{ x: 0 }}
      animate={{ x: [0, -d, d, -d * 0.6, d * 0.6, 0] }}
      transition={{
        duration: ANIMATION_CONFIG.durations.base,
        ease: ANIMATION_CONFIG.easings.inkSettle,
      }}
      className={className}
    >
      {children}
    </m.div>
  );
}

export interface StampProps {
  children: React.ReactNode;
  className?: string;
}

export function Stamp({ children, className = '' }: StampProps) {
  const { shouldReduceMotion } = useReducedMotion();

  if (shouldReduceMotion) {
    return <span className={className}>{children}</span>;
  }

  return (
    <m.span
      initial={{ opacity: 0, scale: 1.28, rotate: -4 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={ANIMATION_CONFIG.springs.stamp}
      className={`inline-flex items-center ${className}`}
    >
      {children}
    </m.span>
  );
}

export interface CountUpProps {
  value: number;
  suffix?: string;
  className?: string;
}

export function CountUp({ value, suffix = '', className = '' }: CountUpProps) {
  const { shouldReduceMotion } = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(0);

  useEffect(() => {
    if (shouldReduceMotion) {
      prevRef.current = value;
      setDisplay(value);
      return;
    }

    const from = prevRef.current;
    const to = value;
    if (from === to) return;

    let rafId = 0;
    const durationMs = ANIMATION_CONFIG.durations.countUp * 1000;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(from + (to - from) * eased);
      setDisplay(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = to;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, shouldReduceMotion]);

  return (
    <span className={`tabular ${className}`}>
      {display}
      {suffix}
    </span>
  );
}

export function Skeleton({ className = 'h-5 w-full' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden rounded-sm bg-surface-raised ${className}`}
    >
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-surface/60 to-transparent" />
    </div>
  );
}

const PAPER_FRAGMENTS = [
  { left: '14%', delay: '0ms', color: 'bg-accent/70', w: 'w-2', h: 'h-3' },
  { left: '28%', delay: '60ms', color: 'bg-good/70', w: 'w-2.5', h: 'h-2' },
  { left: '42%', delay: '120ms', color: 'bg-warn/70', w: 'w-2', h: 'h-2.5' },
  { left: '56%', delay: '40ms', color: 'bg-accent/60', w: 'w-2', h: 'h-3' },
  { left: '70%', delay: '90ms', color: 'bg-good/65', w: 'w-2.5', h: 'h-2' },
  { left: '84%', delay: '140ms', color: 'bg-ink-muted/50', w: 'w-2', h: 'h-2.5' },
] as const;

export function PaperConfetti() {
  const { shouldReduceMotion } = useReducedMotion();
  if (shouldReduceMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-16 overflow-hidden"
    >
      {PAPER_FRAGMENTS.map((frag, i) => (
        <span
          key={i}
          style={{ left: frag.left, animationDelay: frag.delay }}
          className={`absolute top-1 rounded-[2px] opacity-0 animate-paper-fall ${frag.color} ${frag.w} ${frag.h}`}
        />
      ))}
    </div>
  );
}
