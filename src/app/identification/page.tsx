// Identification mode route wrapping IdentificationClient in Suspense for App Router searchParams compatibility.
import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import { IdentificationClient } from '@/components/identification/IdentificationClient';

export const metadata: Metadata = {
  title: 'Identification — SOCS 005 Rizal Course Reviewer',
};

export default function IdentificationPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[760px] mx-auto bg-surface border border-line rounded-lg p-6 shadow-card">
          <p className="text-ink-muted">Loading identification session…</p>
        </div>
      }
    >
      <IdentificationClient />
    </Suspense>
  );
}
