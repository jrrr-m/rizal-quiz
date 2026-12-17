// Weak spots route wrapping WeakSpotsClient in Suspense for App Router searchParams compatibility.
import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import { WeakSpotsClient } from '@/components/weak-spots/WeakSpotsClient';

export const metadata: Metadata = {
  title: 'Weak Spots — SOCS 005 Rizal Course Reviewer',
};

export default function WeakSpotsPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-surface border border-line rounded-lg p-6 shadow-card">
          <p className="text-ink-muted">Loading weak spots…</p>
        </div>
      }
    >
      <WeakSpotsClient />
    </Suspense>
  );
}
