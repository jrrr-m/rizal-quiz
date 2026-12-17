// Flashcards route wrapping FlashcardsClient in Suspense for App Router searchParams compatibility.
import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import { FlashcardsClient } from '@/components/flashcards/FlashcardsClient';
import { Skeleton } from '@/components/ui/MotionPrimitives';

export const metadata: Metadata = {
  title: 'Flashcards — SOCS 005 Rizal Course Reviewer',
};

export default function FlashcardsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[760px] mx-auto bg-surface border border-line rounded-lg p-6 shadow-card flex flex-col gap-4">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-44 w-full" />
        </div>
      }
    >
      <FlashcardsClient />
    </Suspense>
  );
}
