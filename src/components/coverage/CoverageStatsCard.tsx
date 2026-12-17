// Coverage summary card with skeleton loading, count-up metrics, and animated per-module bars.
'use client';

import React from 'react';
import { useProgress } from '@/hooks/useProgress';
import { computeCoverageSummary } from '@/lib/progress';
import { CountUp, Skeleton } from '@/components/ui/MotionPrimitives';
import { ProgressBar } from '@/components/ui/ProgressBar';

export function CoverageStatsCard() {
  const { progress, hydrated } = useProgress();
  const summary = computeCoverageSummary(progress);

  const metrics = [
    {
      label: 'Total coverage',
      count: summary.anyTestedCount,
      total: summary.totalItems,
      pct: summary.anyTestedPct,
      subSuffix: '% any mode',
    },
    {
      label: 'Identification',
      count: summary.idTestedCount,
      total: summary.totalItems,
      pct: summary.idTestedPct,
      subSuffix: '% recalled',
    },
    {
      label: 'Matching',
      count: summary.matchTestedCount,
      total: summary.totalItems,
      pct: summary.matchTestedPct,
      subSuffix: '% paired',
    },
    {
      label: 'People both ways',
      count: summary.figuresBothCount,
      total: summary.totalFigures,
      pct: summary.figuresBothPct,
      subSuffix: '% dual-tested',
    },
  ];

  if (!hydrated) {
    return (
      <div className="bg-surface border border-line rounded-lg p-5 sm:p-6 shadow-card mb-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pb-5 border-b border-line">
          {metrics.map((m) => (
            <div key={m.label} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-4">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface border border-line rounded-lg p-5 sm:p-6 shadow-card mb-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pb-5 border-b border-line">
        {metrics.map((metric) => (
          <div key={metric.label}>
            <div className="text-[13px] leading-5 text-ink-muted">
              {metric.label}
            </div>
            <div className="text-[24px] sm:text-[28px] leading-[1.1] font-medium tabular mt-1 text-ink">
              <CountUp value={metric.count} />/{metric.total}
            </div>
            <div className="folio-meta mt-1">
              <CountUp value={metric.pct} suffix={metric.subSuffix} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-4">
        {summary.moduleRows.map((row) => (
          <div key={row.module.id} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2 text-[13px]">
              <span className="text-ink-secondary truncate">
                <span className="folio-meta mr-1">{row.module.code}</span>
                {row.module.title}
              </span>
              <span className="folio-meta shrink-0">
                <CountUp value={row.done} />/{row.total}
              </span>
            </div>
            <ProgressBar
              ratio={row.ratio}
              tone="accent"
              label={`${row.module.code} coverage`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
