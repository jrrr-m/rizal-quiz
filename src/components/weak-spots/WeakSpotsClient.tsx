// Dedicated Weak Spots review workspace with animated item removal, count-up, and skeleton loading.
'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, m } from 'motion/react';
import {
  formatScopeLabel,
  getFilteredItems,
} from '@/data/modules';
import { useProgress } from '@/hooks/useProgress';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { ANIMATION_CONFIG, getStaggerDelay } from '@/lib/animation';
import { getCategoryLabel } from '@/lib/progress';
import {
  buildQuizHref,
  type ModuleScope,
  parseModuleScopeParam,
} from '@/lib/scope';
import { getButtonClasses } from '@/components/ui/Button';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from '@/components/ui/Icons';
import { ModuleSelector } from '@/components/ui/ModuleSelector';
import { CountUp, Skeleton } from '@/components/ui/MotionPrimitives';

export function WeakSpotsClient() {
  const searchParams = useSearchParams();
  const initialScope = useMemo(
    () => parseModuleScopeParam(searchParams.get('modules')),
    [searchParams]
  );
  const [scope, setScope] = useState<ModuleScope>(initialScope);
  const { progress, hydrated } = useProgress();
  const { shouldReduceMotion } = useReducedMotion();

  const scopedItems = getFilteredItems(scope, 'all');
  const weakSet = new Set(hydrated ? progress.weakSpots : []);
  const idSet = new Set(hydrated ? progress.idTested : []);
  const matchSet = new Set(hydrated ? progress.matchTested : []);
  const weakItems = scopedItems.filter((item) => weakSet.has(item.id));

  const weakIdHref = buildQuizHref('/identification', {
    modules: scope,
    source: 'weak',
  });
  const weakMatchHref = buildQuizHref('/matching', {
    modules: scope,
    source: 'weak',
  });

  return (
    <div>
      <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
        <div>
          <div className="folio-meta mb-2">
            SOCS 005 · {formatScopeLabel(scope)}
          </div>
          <h1 className="font-serif text-[28px] sm:text-[36px] font-normal leading-[1.12] tracking-[-0.015em] text-ink m-0">
            Weak spots
          </h1>
          <p className="mt-2 text-ink-secondary max-w-[60ch]">
            Items missed in Identification or Matching are collected here until
            you answer them cleanly on the first try.
          </p>
        </div>

        <Link href="/" className={getButtonClasses('ghost', 'sm')}>
          <ArrowLeftIcon />
          <span>Overview</span>
        </Link>
      </div>

      <div className="mb-6">
        <ModuleSelector scope={scope} onChange={setScope} />
      </div>

      <div className="bg-surface border border-line rounded-lg p-5 sm:p-6 shadow-card mb-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="text-[13px] text-ink-muted">
              Flagged in {formatScopeLabel(scope)}
            </div>
            <div className="text-[28px] font-medium tabular text-ink mt-1">
              {!hydrated ? (
                <Skeleton className="h-8 w-24 mt-1" />
              ) : (
                <>
                  <CountUp value={weakItems.length} /> item
                  {weakItems.length === 1 ? '' : 's'}
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href={weakIdHref}
              aria-disabled={weakItems.length === 0}
              className={getButtonClasses(
                'primary',
                'md',
                weakItems.length === 0 ? 'pointer-events-none opacity-45' : ''
              )}
            >
              <span>Practice Identification</span>
              <ArrowRightIcon />
            </Link>
            <Link
              href={weakMatchHref}
              aria-disabled={weakItems.length === 0}
              className={getButtonClasses(
                'secondary',
                'md',
                weakItems.length === 0 ? 'pointer-events-none opacity-45' : ''
              )}
            >
              <span>Practice Matching</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </div>

      {!hydrated ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : weakItems.length === 0 ? (
        <div className="p-5 rounded-md border border-good-border bg-good-bg">
          <div className="text-[15px] font-medium text-good mb-1">
            No weak spots in this scope
          </div>
          <div className="text-[14px] leading-[22px] text-ink-secondary">
            Any item you miss during Identification or Matching will appear here
            for targeted review.
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <AnimatePresence initial={false}>
            {weakItems.map((item, idx) => {
              const hasId = idSet.has(item.id);
              const hasMatch = matchSet.has(item.id);
              return (
                <m.div
                  key={item.id}
                  layout={!shouldReduceMotion}
                  initial={
                    shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }
                  }
                  animate={
                    shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }
                  }
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, height: 0, marginBottom: 0, overflow: 'hidden' }
                  }
                  transition={{
                    duration: ANIMATION_CONFIG.durations.base,
                    delay: getStaggerDelay(idx, ANIMATION_CONFIG.stagger.fast),
                    ease: ANIMATION_CONFIG.easings.inkSettle,
                  }}
                  className="bg-surface border border-line rounded-md p-4 sm:p-5 flex flex-col gap-2 shadow-card"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="folio-meta">{item.id}</span>
                      <span className="folio-meta">M{item.moduleId}</span>
                      <span className="text-[12px] text-ink-muted">
                        {getCategoryLabel(item.category, 'short')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[12px]">
                      <span
                        className={`inline-flex items-center gap-1 transition-colors duration-200 ${
                          hasId ? 'text-good' : 'text-ink-muted'
                        }`}
                      >
                        {hasId && <CheckIcon className="w-3.5 h-3.5" />}
                        <span>ID: {hasId ? 'Tested' : '—'}</span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 transition-colors duration-200 ${
                          hasMatch ? 'text-good' : 'text-ink-muted'
                        }`}
                      >
                        {hasMatch && <CheckIcon className="w-3.5 h-3.5" />}
                        <span>Match: {hasMatch ? 'Tested' : '—'}</span>
                      </span>
                    </div>
                  </div>
                  <div className="text-[16px] font-medium text-ink">
                    {item.label}
                  </div>
                  <div className="text-[14px] leading-[22px] text-ink-secondary">
                    {item.clue}
                  </div>
                </m.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
