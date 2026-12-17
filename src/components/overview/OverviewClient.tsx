// Interactive Overview workspace with dynamic module selection, mode launchers, ledger, and weak spots.
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  getFilteredItems,
  getModuleNamesSummary,
  getModuleRangeLabel,
  MODULES,
  TOTAL_ITEM_COUNT,
} from '@/data/modules';
import { useProgress } from '@/hooks/useProgress';
import { splitIntoSets } from '@/lib/matching';
import { buildQuizHref, type ModuleScope } from '@/lib/scope';
import type { MatchFilterType } from '@/types/quiz';
import { getButtonClasses } from '@/components/ui/Button';
import { ArrowRightIcon } from '@/components/ui/Icons';
import { ModuleSelector } from '@/components/ui/ModuleSelector';
import { CountUp, Stagger, StaggerItem } from '@/components/ui/MotionPrimitives';
import { StudyLedgerCard } from '@/components/overview/StudyLedgerCard';

const MATCH_TYPE_OPTIONS: ReadonlyArray<{
  value: MatchFilterType;
  label: string;
}> = [
  { value: 'all', label: 'All types' },
  { value: 'term', label: 'Term → Definition' },
  { value: 'person', label: 'Person → Role' },
  { value: 'law_event', label: 'Law / Event → Details' },
];

export function OverviewClient() {
  const [scope, setScope] = useState<ModuleScope>('all');
  const [matchType, setMatchType] = useState<MatchFilterType>('all');
  const { progress, hydrated } = useProgress();

  const idItems = getFilteredItems(scope, 'all');
  const matchItems = getFilteredItems(scope, matchType);
  const matchSets = splitIntoSets(matchItems);
  const weakSet = new Set(hydrated ? progress.weakSpots : []);
  const weakItems = idItems.filter((item) => weakSet.has(item.id));

  const idHref = buildQuizHref('/identification', { modules: scope });
  const matchHref = buildQuizHref('/matching', {
    modules: scope,
    type: matchType,
  });
  const flashcardsHref = buildQuizHref('/flashcards', { modules: scope });
  const weakIdHref = buildQuizHref('/identification', {
    modules: scope,
    source: 'weak',
  });
  const weakMatchHref = buildQuizHref('/matching', {
    modules: scope,
    source: 'weak',
  });
  const weakOverviewHref = buildQuizHref('/weak-spots', { modules: scope });

  return (
    <div className="view-enter">
      <div className="pb-6 mb-6 border-b border-line">
        <div className="folio-meta mb-2">
          SOCS 005 · {getModuleRangeLabel(MODULES)}
        </div>
        <h1 className="font-serif text-[28px] sm:text-[36px] font-normal leading-[1.12] tracking-[-0.015em] text-ink m-0">
          Life and works of Jose Rizal
        </h1>
        <p className="mt-3 max-w-[60ch] text-ink-secondary text-[15px] leading-6">
          All {TOTAL_ITEM_COUNT} exam items across{' '}
          {getModuleNamesSummary(MODULES)} — practiced in full without question
          caps.
        </p>

        <div className="mt-6">
          <ModuleSelector scope={scope} onChange={setScope} />
        </div>
      </div>

      <Stagger className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-6 items-start">
        <div className="flex flex-col gap-4">
          <StaggerItem index={0}>
            <section
              aria-labelledby="overview-id-heading"
              className="bg-surface border border-line rounded-lg p-5 sm:p-6 shadow-card"
            >
              <div className="flex items-baseline justify-between gap-3 flex-wrap mb-2">
                <h2
                  id="overview-id-heading"
                  className="text-[20px] leading-[1.3] font-medium text-ink m-0"
                >
                  Identification
                </h2>
                <span className="folio-meta">
                  {idItems.length} item{idItems.length === 1 ? '' : 's'} · shuffled
                </span>
              </div>
              <p className="text-ink-secondary mb-5">
                Read the definition, description, or quote from your reviewer and
                type the matching term, person, law, or event. Accepts alternate
                name forms, ignores case and accents, and tolerates minor spelling
                slips.
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  href={idHref}
                  aria-disabled={idItems.length === 0}
                  className={getButtonClasses(
                    'primary',
                    'md',
                    idItems.length === 0 ? 'pointer-events-none opacity-45' : ''
                  )}
                >
                  <span>Start identification</span>
                  <ArrowRightIcon />
                </Link>
              </div>
            </section>
          </StaggerItem>

          <StaggerItem index={1}>
            <section
              aria-labelledby="overview-match-heading"
              className="bg-surface border border-line rounded-lg p-5 sm:p-6 shadow-card"
            >
              <div className="flex items-baseline justify-between gap-3 flex-wrap mb-2">
                <h2
                  id="overview-match-heading"
                  className="text-[20px] leading-[1.3] font-medium text-ink m-0"
                >
                  Matching
                </h2>
                <span className="folio-meta">
                  {matchItems.length} item{matchItems.length === 1 ? '' : 's'} ·{' '}
                  {matchSets.length} set{matchSets.length === 1 ? '' : 's'}
                </span>
              </div>
              <p className="text-ink-secondary mb-5">
                Pair terms, historical figures, laws, and events with their
                descriptions in balanced sets of 8 to 10.
              </p>

              <div className="mb-5">
                <span className="block text-[12px] leading-4 text-ink-muted mb-2">
                  Card pairing
                </span>
                <div
                  className="inline-flex flex-wrap gap-1 p-1 rounded-md bg-surface-raised border border-line max-w-full"
                  role="group"
                  aria-label="Card pairing"
                >
                  {MATCH_TYPE_OPTIONS.map((opt) => {
                    const active = matchType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setMatchType(opt.value)}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-sm border text-[13px] sm:text-[14px] font-medium transition-[background-color,color,border-color,transform] duration-150 ease-ink active:scale-[0.98] ${
                          active
                            ? 'bg-surface text-ink border-line shadow-card btn-primary-highlight'
                            : 'bg-transparent text-ink-secondary border-transparent hover:text-ink'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  href={matchHref}
                  aria-disabled={matchItems.length === 0}
                  className={getButtonClasses(
                    'secondary',
                    'md',
                    matchItems.length === 0
                      ? 'pointer-events-none opacity-45'
                      : ''
                  )}
                >
                  <span>Start matching</span>
                  <ArrowRightIcon />
                </Link>
              </div>
            </section>
          </StaggerItem>

          <StaggerItem index={2}>
            <section
              aria-labelledby="overview-flashcards-heading"
              className="bg-surface border border-line rounded-lg p-5 sm:p-6 shadow-card"
            >
              <div className="flex items-baseline justify-between gap-3 flex-wrap mb-2">
                <h2
                  id="overview-flashcards-heading"
                  className="text-[20px] leading-[1.3] font-medium text-ink m-0"
                >
                  Flashcards
                </h2>
                <span className="folio-meta">
                  {idItems.length} card{idItems.length === 1 ? '' : 's'}
                </span>
              </div>
              <p className="text-ink-secondary mb-5">
                Flip through every item at your own pace — clue on the front,
                answer on the back. Review only; it does not affect your
                coverage or weak spots.
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  href={flashcardsHref}
                  aria-disabled={idItems.length === 0}
                  className={getButtonClasses(
                    'secondary',
                    'md',
                    idItems.length === 0 ? 'pointer-events-none opacity-45' : ''
                  )}
                >
                  <span>Start flashcards</span>
                  <ArrowRightIcon />
                </Link>
              </div>
            </section>
          </StaggerItem>
        </div>

        <div className="flex flex-col gap-4">
          <StaggerItem index={3}>
            <StudyLedgerCard />
          </StaggerItem>

          <StaggerItem index={4}>
            <section
              aria-labelledby="overview-weak-heading"
              className="bg-surface border border-line rounded-lg p-5 sm:p-6 shadow-card"
            >
              <div className="flex items-baseline justify-between gap-3 flex-wrap mb-2">
                <h2
                  id="overview-weak-heading"
                  className="text-[20px] leading-[1.3] font-medium text-ink m-0"
                >
                  Weak spots
                </h2>
                <Link
                  href={weakOverviewHref}
                  className={`inline-flex items-center gap-2 font-mono text-[12px] tabular no-underline min-h-[32px] px-2 rounded-sm hover:bg-surface-raised transition-colors ${
                    weakItems.length > 0 ? 'text-warn' : 'text-ink-muted'
                  }`}
                  title="View weak spots list"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-warn inline-block shrink-0"
                    aria-hidden="true"
                  />
                  <CountUp value={weakItems.length} />
                </Link>
              </div>
              <p className="text-ink-secondary mb-5">
                Practice only the items you missed. Answering cleanly removes an
                item from this list.
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  href={weakIdHref}
                  aria-disabled={weakItems.length === 0}
                  className={getButtonClasses(
                    'secondary',
                    'sm',
                    weakItems.length === 0 ? 'pointer-events-none opacity-45' : ''
                  )}
                >
                  Identification
                </Link>
                <Link
                  href={weakMatchHref}
                  aria-disabled={weakItems.length === 0}
                  className={getButtonClasses(
                    'secondary',
                    'sm',
                    weakItems.length === 0 ? 'pointer-events-none opacity-45' : ''
                  )}
                >
                  Matching
                </Link>
                <Link
                  href={weakOverviewHref}
                  className={getButtonClasses('ghost', 'sm')}
                >
                  Review list
                </Link>
              </div>
            </section>
          </StaggerItem>
        </div>
      </Stagger>
    </div>
  );
}
