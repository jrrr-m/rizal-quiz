// Study ledger card showing overall item coverage, per-module bars, and dual-way figure tracking.
'use client';

import React from 'react';
import Link from 'next/link';
import { useProgress } from '@/hooks/useProgress';
import { computeCoverageSummary } from '@/lib/progress';
import { getButtonClasses } from '@/components/ui/Button';
import { ArrowRightIcon } from '@/components/ui/Icons';
import { ProgressBar } from '@/components/ui/ProgressBar';

export function StudyLedgerCard() {
  const { progress, hydrated } = useProgress();
  const summary = computeCoverageSummary(progress);

  const anyTestedCount = hydrated ? summary.anyTestedCount : 0;
  const anyTestedPct = hydrated ? summary.anyTestedPct : 0;
  const anyTestedRatio = hydrated ? summary.anyTestedRatio : 0;
  const figuresBothCount = hydrated ? summary.figuresBothCount : 0;
  const figuresBothRatio = hydrated ? summary.figuresBothRatio : 0;

  return (
    <section
      aria-labelledby="study-ledger-heading"
      className="bg-surface border border-line rounded-lg p-5 sm:p-6 shadow-card"
    >
      <div className="flex items-baseline justify-between gap-3 flex-wrap mb-2">
        <h2
          id="study-ledger-heading"
          className="text-[20px] leading-[1.3] font-medium text-ink m-0"
        >
          Study ledger
        </h2>
        <Link href="/coverage" className={getButtonClasses('ghost', 'sm')}>
          <span>Full ledger</span>
          <ArrowRightIcon />
        </Link>
      </div>

      <div className="flex items-baseline justify-between gap-3 my-3 mb-2">
        <div className="text-[32px] leading-none font-medium tabular text-ink">
          {anyTestedPct}%
        </div>
        <div className="folio-meta">
          {anyTestedCount}/{summary.totalItems} items practiced
        </div>
      </div>

      <ProgressBar
        ratio={anyTestedRatio}
        tone="good"
        label="Overall item coverage"
      />

      <div className="mt-4 pt-4 border-t border-line flex flex-col gap-3">
        {summary.moduleRows.map((row) => {
          const done = hydrated ? row.done : 0;
          const ratio = hydrated ? row.ratio : 0;
          return (
            <div key={row.module.id} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3 text-[13px] leading-5">
                <span className="inline-flex items-baseline gap-2 text-ink-secondary min-w-0">
                  <span className="folio-meta shrink-0">{row.module.code}</span>
                  <span className="truncate">{row.module.title}</span>
                </span>
                <span className="font-mono text-[12px] text-ink tabular shrink-0">
                  {done}/{row.total}
                </span>
              </div>
              <ProgressBar
                ratio={ratio}
                tone="accent"
                label={`${row.module.code} coverage`}
              />
            </div>
          );
        })}

        <div className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-3 text-[13px] leading-5">
            <span className="inline-flex items-baseline gap-2 text-ink-secondary min-w-0">
              <span className="folio-meta shrink-0">PPL</span>
              <span className="truncate">People tested both ways</span>
            </span>
            <span className="font-mono text-[12px] text-ink tabular shrink-0">
              {figuresBothCount}/{summary.totalFigures}
            </span>
          </div>
          <ProgressBar
            ratio={figuresBothRatio}
            tone="good"
            label="Historical figures dual-tested"
          />
        </div>
      </div>
    </section>
  );
}
