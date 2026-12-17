// Matching mode route wrapping MatchingClient in Suspense for App Router searchParams compatibility.
import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import { MatchingClient } from '@/components/matching/MatchingClient';

export const metadata: Metadata = {
  title: 'Matching — SOCS 005 Rizal Course Reviewer',
};

export default function MatchingPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-surface border border-line rounded-lg p-6 shadow-card">
          <p className="text-ink-muted">Loading matching sets…</p>
        </div>
      }
    >
      <MatchingClient />
    </Suspense>
  );
}
