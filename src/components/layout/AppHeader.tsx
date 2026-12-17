// Sticky top application header with brand link, route navigation, animated theme toggle, and motion preference toggle.
'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { TOTAL_ITEM_COUNT } from '@/data/modules';
import { useProgress } from '@/hooks/useProgress';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';
import { computeCoverageSummary } from '@/lib/progress';
import {
  BookOpenIcon,
  MoonIcon,
  SparklesIcon,
  SunIcon,
} from '@/components/ui/Icons';

export function AppHeader() {
  const pathname = usePathname();
  const { progress, hydrated } = useProgress();
  const { theme, toggleTheme } = useTheme();
  const { shouldReduceMotion, toggleAnimations } = useReducedMotion();

  const summary = computeCoverageSummary(progress);
  const testedCount = hydrated ? summary.anyTestedCount : 0;
  const weakCount = hydrated ? summary.weakSpotCount : 0;

  const isOverview = pathname === '/';
  const isWeakSpots = pathname === '/weak-spots';
  const isCoverage = pathname === '/coverage';

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 sm:gap-2 min-h-[44px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-sm border text-[13px] sm:text-[14px] font-medium transition-[background-color,color,border-color,transform] duration-150 ease-ink active:scale-[0.98] ${
      active
        ? 'bg-surface text-ink border-line shadow-card btn-primary-highlight'
        : 'bg-transparent text-ink-secondary border-transparent hover:bg-surface-raised hover:text-ink'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-bg border-b border-line safe-pt">
      <div className="mx-auto max-w-[1240px] min-h-[56px] px-4 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between gap-2 sm:gap-4 flex-wrap">
        <Link
          href="/"
          className="inline-flex items-center gap-2 sm:gap-3 py-1.5 min-h-[44px] text-ink no-underline transition-opacity hover:opacity-85"
          title="Back to overview"
        >
          <BookOpenIcon className="w-4 h-4 shrink-0" />
          <span className="font-mono text-[12px] leading-4 text-accent font-medium tracking-[0.01em] whitespace-nowrap">
            SOCS 005
          </span>
          <span
            className="w-px h-4 bg-line-strong hidden xs:inline-block sm:inline-block"
            aria-hidden="true"
          />
          <span className="text-[15px] sm:text-[16px] leading-none font-semibold truncate">
            Rizal Course Reviewer
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 flex-wrap"
        >
          <Link href="/" className={navLinkClass(isOverview)}>
            Overview
          </Link>

          <Link href="/weak-spots" className={navLinkClass(isWeakSpots)}>
            <span>Weak spots</span>
            {weakCount > 0 && (
              <span className="inline-flex items-center gap-1 font-mono text-[12px] text-warn tabular">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-warn inline-block"
                  aria-hidden="true"
                />
                {weakCount}
              </span>
            )}
          </Link>

          <Link href="/coverage" className={navLinkClass(isCoverage)}>
            <span>Coverage</span>
            <span className="font-mono text-[12px] text-ink-muted tabular">
              {testedCount}/{TOTAL_ITEM_COUNT}
            </span>
          </Link>

          <button
            type="button"
            onClick={toggleAnimations}
            aria-pressed={!shouldReduceMotion}
            title={
              shouldReduceMotion
                ? 'Animations reduced — click to enable'
                : 'Animations enabled — click to reduce'
            }
            className={navLinkClass(false)}
          >
            <SparklesIcon
              className={`w-4 h-4 shrink-0 transition-opacity duration-200 ${
                shouldReduceMotion ? 'opacity-45' : 'opacity-100 text-accent'
              }`}
            />
            <span className="hidden sm:inline">
              {shouldReduceMotion ? 'Motion off' : 'Motion on'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className={navLinkClass(false)}
            aria-label={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
          >
            <span
              className="inline-flex items-center justify-center transition-transform duration-300 ease-ink"
              style={{
                transform: theme === 'dark' ? 'rotate(180deg)' : 'rotate(0deg)',
              }}
            >
              {theme === 'dark' ? (
                <SunIcon className="w-4 h-4 shrink-0" />
              ) : (
                <MoonIcon className="w-4 h-4 shrink-0" />
              )}
            </span>
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
