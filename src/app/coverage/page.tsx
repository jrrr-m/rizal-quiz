// Coverage ledger route (Server Component shell rendering the interactive CoverageClient).
import type { Metadata } from 'next';
import React from 'react';
import { CoverageClient } from '@/components/coverage/CoverageClient';

export const metadata: Metadata = {
  title: 'Coverage Ledger — SOCS 005 Rizal Course Reviewer',
};

export default function CoveragePage() {
  return <CoverageClient />;
}
