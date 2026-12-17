// Coverage summary card displaying dynamic overall metrics and per-module completion bars.
'use client';

import React from 'react';
import { useProgress } from '@/hooks/useProgress';
import { computeCoverageSummary } from '@/lib/progress';
import { ProgressBar } from '@/components/ui/ProgressBar';

export function CoverageStatsCard() {
  const { progress, hydrated } = useProgress();
  const summary = computeCoverageSummary(progress);

  const metrics = [
    {
      label: 'Total coverage',
      val: `${hydrated ? summary.anyTestedCount : 0}/${summary.totalItems}`,
      sub: `${hydrated ? summary.anyTestedPct : 0}% any mode`,
    },
    {
      label: 'Identification',
      val: `${hydrated ? summary.idTestedCount : 0}/${summary.totalItems}`,
      sub: `${hydrated ? summary.idTestedPct : 0}% recalled`,
    },
    {
      label: 'Matching',
      val: `${hydrated ? summary.matchTestedCount : 0}/${summary.totalItems}`,
      sub: `${hydrated ? summary.matchTestedPct : 0}% paired`,
    },
    {
      label: 'People both ways',
      val: `${hydrated ? summary.figuresBothCount : 0}/${summary.totalFigures}`,
      sub: `${hydrated ? summary.figuresBothPct : 0}% dual-tested`,
    },
  ];

  return (
    <div className="bg-surface border border-line rounded-lg p-5 sm:p-6 shadow-card mb-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pb-5 border-b border-line">
        {metrics.map((metric) => (
          <div key={metric.label}>
            <div className="text-[13px] leading-5 text-ink-muted">
              {metric.label}
            </div>
            <div className="text-[24px] sm:text-[28px] leading-[1.1] font-medium tabular mt-1 text-ink">
              {metric.val}
            </div>
            <div className="folio-meta mt-1">{metric.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-4">
        {summary.moduleRows.map((row) => {
          const done = hydrated ? row.done : 0;
          const ratio = hydrated ? row.ratio : 0;
          return (
            <div key={row.module.id} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2 text-[13px]">
                <span className="text-ink-secondary truncate">
                  <span className="folio-meta mr-1">{row.module.code}</span>
                  {row.module.title}
                </span>
                <span className="folio-meta shrink-0">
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
      </div>
    </div>
  );
}
