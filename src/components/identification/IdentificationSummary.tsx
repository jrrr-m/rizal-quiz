// Summary panel displayed when an Identification round finishes, showing score, streak, and missed items.
'use client';

import React from 'react';
import Link from 'next/link';
import type { MissedIdRecord } from '@/types/quiz';
import { Button, getButtonClasses } from '@/components/ui/Button';
import {
  CountUp,
  Stagger,
  StaggerItem,
  Stamp,
} from '@/components/ui/MotionPrimitives';
import { CheckIcon } from '@/components/ui/Icons';

export interface IdentificationSummaryProps {
  score: number;
  total: number;
  answeredCount: number;
  bestStreak: number;
  missed: readonly MissedIdRecord[];
  onRetryMissed: () => void;
  onPlayAgain: () => void;
}

export function IdentificationSummary({
  score,
  total,
  answeredCount,
  bestStreak,
  missed,
  onRetryMissed,
  onPlayAgain,
}: IdentificationSummaryProps) {
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;

  return (
    <div className="mt-6 bg-surface border border-line rounded-lg p-5 sm:p-6 shadow-card view-enter">
      <h2 className="text-[20px] leading-[1.3] font-medium text-ink m-0">
        Round complete
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 border-y border-line my-4 mb-5">
        <div className="py-4">
          <div className="text-[13px] leading-5 text-ink-muted">Final score</div>
          <div className="text-[28px] leading-[1.1] font-medium tabular mt-1 text-ink">
            <CountUp value={score} />/{total} (<CountUp value={pct} suffix="%" />)
          </div>
        </div>
        <div className="py-4 border-t border-line sm:border-t-0 sm:border-l sm:pl-5">
          <div className="text-[13px] leading-5 text-ink-muted">Best streak</div>
          <div className="text-[28px] leading-[1.1] font-medium tabular mt-1 text-ink">
            <CountUp value={bestStreak} />
          </div>
        </div>
        <div className="py-4 border-t border-line sm:border-t-0 sm:border-l sm:pl-5">
          <div className="text-[13px] leading-5 text-ink-muted">Missed</div>
          <div className="text-[28px] leading-[1.1] font-medium tabular mt-1 text-ink">
            <CountUp value={missed.length} />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap mb-5">
        {missed.length > 0 && (
          <Button variant="primary" onClick={onRetryMissed}>
            Retry missed items
          </Button>
        )}
        <Button variant="secondary" onClick={onPlayAgain}>
          Play full round again
        </Button>
        <Link href="/" className={getButtonClasses('ghost', 'md')}>
          Back to overview
        </Link>
      </div>

      {missed.length === 0 ? (
        <div className="p-4 sm:px-5 rounded-md border border-good-border bg-good-bg animate-pulse-good">
          <div className="flex items-center gap-2 text-[15px] font-medium text-good mb-1">
            <Stamp>
              <CheckIcon animated className="w-4 h-4 shrink-0" />
            </Stamp>
            <span>Perfect round</span>
          </div>
          <div className="text-[14px] leading-[22px] text-ink-secondary">
            Zero missed items across {answeredCount} reviewed.
          </div>
        </div>
      ) : (
        <div>
          <h3 className="text-[16px] leading-[1.35] font-medium text-ink m-0">
            Missed items ({missed.length})
          </h3>
          <Stagger className="flex flex-col mt-3 border-t border-line">
            {missed.map((m, idx) => (
              <StaggerItem key={m.item.id} index={idx}>
                <div className="py-4 border-b border-line flex flex-col gap-1">
                  <div className="folio-meta">
                    {m.item.id} · Module {m.item.moduleId}
                  </div>
                  <div className="text-ink">
                    <span className="text-ink-muted">Clue: </span>
                    {m.item.clue}
                  </div>
                  <div>
                    <span className="text-ink-muted">Correct answer: </span>
                    <span className="text-good font-medium">{m.item.answer}</span>
                  </div>
                  <div className="text-[13px] leading-5 text-ink-muted">
                    Your answer: {m.userAnswer}
                  </div>
                  <div className="text-[13px] leading-5 text-ink-secondary">
                    {m.item.explain}
                  </div>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      )}
    </div>
  );
}
