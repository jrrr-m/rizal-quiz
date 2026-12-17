// GPU-accelerated scaleX progress bar component with accessible progressbar semantics.
import React from 'react';

export interface ProgressBarProps {
  ratio: number;
  tone?: 'accent' | 'good';
  label?: string;
}

export function ProgressBar({
  ratio,
  tone = 'accent',
  label = 'Progress',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  const pct = Math.round(clamped * 100);

  return (
    <div
      className="w-full h-1 rounded-xs bg-surface-raised overflow-hidden"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <div
        className={`progress-fill ${tone === 'good' ? 'bg-good' : 'bg-accent'}`}
        style={{ transform: `scaleX(${clamped})` }}
      />
    </div>
  );
}
