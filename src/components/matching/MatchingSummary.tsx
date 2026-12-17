// Summary panel displayed after completing a Matching set or all sets.
'use client';

import React from 'react';
import Link from 'next/link';
import type { WrongMatchPair } from '@/types/quiz';
import { Button, getButtonClasses } from '@/components/ui/Button';
import { ArrowRightIcon, SealIcon } from '@/components/ui/Icons';
import {
  CountUp,
  PaperConfetti,
  Stagger,
  StaggerItem,
  Stamp,
} from '@/components/ui/MotionPrimitives';

export interface MatchingSummaryProps {
  setIndex: number;
  totalSets: number;
  setSize: number;
  cleanMatches: number;
  setMistakes: number;
  totalMatches: number;
  totalItems: number;
  wrongPairs: readonly WrongMatchPair[];
  onNextSet: () => void;
}

export function MatchingSummary({
  setIndex,
  totalSets,
  setSize,
  cleanMatches,
  setMistakes,
  totalMatches,
  totalItems,
  wrongPairs,
  onNextSet,
}: MatchingSummaryProps) {
  const isLast = setIndex + 1 >= totalSets;

  return (
    <div className="relative overflow-hidden mt-6 bg-surface border border-line rounded-lg p-5 sm:p-6 shadow-card view-enter">
      <PaperConfetti />

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-[20px] leading-[1.3] font-medium text-ink m-0">
          {isLast
            ? 'All sets complete'
            : `Set ${setIndex + 1} of ${totalSets} complete`}
        </h2>
        <Stamp className="gap-1.5 px-2.5 py-1 rounded-sm border border-accent-border bg-accent-soft text-accent font-mono text-[11px] uppercase tracking-wider">
          <SealIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Set sealed</span>
        </Stamp>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 border-y border-line my-4 mb-5">
        <div className="py-4">
          <div className="text-[13px] leading-5 text-ink-muted">Set score</div>
          <div className="text-[28px] leading-[1.1] font-medium tabular mt-1 text-ink">
            {setSize}/{setSize} (<CountUp value={cleanMatches} /> clean)
          </div>
        </div>
        <div className="py-4 border-t border-line sm:border-t-0 sm:border-l sm:pl-5">
          <div className="text-[13px] leading-5 text-ink-muted">Mistakes</div>
          <div className="text-[28px] leading-[1.1] font-medium tabular mt-1 text-ink">
            <CountUp value={setMistakes} />
          </div>
        </div>
        <div className="py-4 border-t border-line sm:border-t-0 sm:border-l sm:pl-5">
          <div className="text-[13px] leading-5 text-ink-muted">Session total</div>
          <div className="text-[28px] leading-[1.1] font-medium tabular mt-1 text-ink">
            <CountUp value={totalMatches} />/{totalItems}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap mb-5">
        {!isLast && (
          <Button variant="primary" onClick={onNextSet}>
            <span>Next set</span>
            <ArrowRightIcon />
          </Button>
        )}
        <Link href="/" className={getButtonClasses('secondary', 'md')}>
          Back to overview
        </Link>
      </div>

      {wrongPairs.length === 0 ? (
        <div className="p-4 sm:px-5 rounded-md border border-good-border bg-good-bg animate-pulse-good">
          <div className="text-[15px] font-medium text-good mb-1">
            Flawless set
          </div>
          <div className="text-[14px] leading-[22px] text-ink-secondary">
            You matched all {setSize} pairs with zero mistakes.
          </div>
        </div>
      ) : (
        <div>
          <h3 className="text-[16px] leading-[1.35] font-medium text-ink m-0">
            Wrong attempts in this set ({wrongPairs.length})
          </h3>
          <Stagger className="flex flex-col mt-3 border-t border-line">
            {wrongPairs.map((w, idx) => (
              <StaggerItem
                key={`${w.guessedCard.id}-${w.targetSlot.id}-${idx}`}
                index={idx}
              >
                <div className="py-4 border-b border-line flex flex-col gap-1">
                  <div className="text-ink">
                    <span className="text-ink-muted">You placed: </span>
                    {w.guessedCard.matchLeft}
                  </div>
                  <div className="text-[13px] leading-5 text-ink-muted">
                    Onto: {w.targetSlot.matchRight}
                  </div>
                  <div className="text-[13px] leading-5 text-good font-medium">
                    Correct match: {w.targetSlot.matchLeft}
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
