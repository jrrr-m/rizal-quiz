// Interactive Coverage ledger with dynamic module/status filters, search, reset confirmation, and responsive table/card layout.
'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ALL_ITEMS,
  getModuleRangeLabel,
  MODULES,
  TOTAL_FIGURE_COUNT,
  TOTAL_ITEM_COUNT,
} from '@/data/modules';
import { useProgress } from '@/hooks/useProgress';
import { getCategoryLabel } from '@/lib/progress';
import { buildQuizHref } from '@/lib/scope';
import type { CoverageStatusFilter } from '@/types/quiz';
import { Button, getButtonClasses } from '@/components/ui/Button';
import { ArrowLeftIcon, CheckIcon, SearchIcon } from '@/components/ui/Icons';
import { CoverageStatsCard } from '@/components/coverage/CoverageStatsCard';

export function CoverageClient() {
  const router = useRouter();
  const { progress, hydrated, resetProgress } = useProgress();

  const [modFilter, setModFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<CoverageStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const idSet = useMemo(
    () => new Set(hydrated ? progress.idTested : []),
    [hydrated, progress.idTested]
  );
  const matchSet = useMemo(
    () => new Set(hydrated ? progress.matchTested : []),
    [hydrated, progress.matchTested]
  );
  const weakSet = useMemo(
    () => new Set(hydrated ? progress.weakSpots : []),
    [hydrated, progress.weakSpots]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_ITEMS.filter((item) => {
      if (modFilter !== 'all' && String(item.moduleId) !== modFilter) {
        return false;
      }
      const hasId = idSet.has(item.id);
      const hasMatch = matchSet.has(item.id);
      const isWeak = weakSet.has(item.id);

      if (statusFilter === 'untested' && (hasId || hasMatch)) return false;
      if (statusFilter === 'id_missing' && hasId) return false;
      if (statusFilter === 'match_missing' && hasMatch) return false;
      if (statusFilter === 'people_both' && !item.isFigure) return false;
      if (statusFilter === 'weak' && !isWeak) return false;

      if (q) {
        const hay = `${item.id} ${item.label} ${item.answer} ${item.clue} ${item.matchLeft}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [modFilter, statusFilter, searchQuery, idSet, matchSet, weakSet]);

  const handleQuizUntested = () => {
    const anyTested = new Set([...idSet, ...matchSet]);
    const hasUntested = ALL_ITEMS.some((it) => !anyTested.has(it.id));
    if (hasUntested) {
      router.push(buildQuizHref('/identification', { source: 'untested' }));
      return;
    }
    const hasMissingId = ALL_ITEMS.some((it) => !idSet.has(it.id));
    if (hasMissingId) {
      router.push(buildQuizHref('/identification', { source: 'id_missing' }));
      return;
    }
    const hasMissingMatch = ALL_ITEMS.some((it) => !matchSet.has(it.id));
    if (hasMissingMatch) {
      router.push(buildQuizHref('/matching', { source: 'match_missing' }));
    }
  };

  const allCompletedBothWays =
    hydrated &&
    ALL_ITEMS.every((it) => idSet.has(it.id) && matchSet.has(it.id));

  return (
    <div className="view-enter">
      <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
        <div>
          <h1 className="font-serif text-[28px] sm:text-[36px] font-normal leading-[1.12] tracking-[-0.015em] text-ink m-0">
            Coverage ledger
          </h1>
          <p className="mt-2 text-ink-secondary max-w-[60ch]">
            All {TOTAL_ITEM_COUNT} items across {getModuleRangeLabel(MODULES)},
            including two-way tracking for all {TOTAL_FIGURE_COUNT} historical
            figures
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="primary"
            size="sm"
            disabled={allCompletedBothWays}
            onClick={handleQuizUntested}
          >
            Quiz untested
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConfirmReset(true)}
          >
            Reset progress
          </Button>
          <Link href="/" className={getButtonClasses('ghost', 'sm')}>
            <ArrowLeftIcon />
            <span>Overview</span>
          </Link>
        </div>
      </div>

      {confirmReset && (
        <div
          role="alertdialog"
          aria-labelledby="reset-dialog-title"
          className="mb-5 p-4 sm:px-5 rounded-md border border-bad-border bg-bad-bg"
        >
          <div
            id="reset-dialog-title"
            className="text-[15px] font-medium text-bad mb-1"
          >
            Reset all saved coverage and weak spots
          </div>
          <div className="text-[14px] leading-[22px] text-ink-secondary">
            This clears Identification progress, Matching progress, and Weak
            Spots on this browser.
          </div>
          <div className="flex items-center gap-2 flex-wrap mt-3">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                resetProgress();
                setConfirmReset(false);
              }}
            >
              Yes, reset everything
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmReset(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      <CoverageStatsCard />

      <div className="flex flex-wrap gap-2 mb-4 items-center">
        <select
          value={modFilter}
          onChange={(e) => setModFilter(e.target.value)}
          aria-label="Filter by module"
          className="select-control min-h-[44px] sm:min-h-[38px] pl-3 pr-8 rounded-sm border border-line-strong text-[13px] font-medium text-ink cursor-pointer"
        >
          <option value="all">All modules ({TOTAL_ITEM_COUNT})</option>
          {MODULES.map((mod) => (
            <option key={mod.id} value={String(mod.id)}>
              Module {mod.id}: {mod.shortTitle} ({mod.items.length})
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as CoverageStatusFilter)
          }
          aria-label="Filter by status"
          className="select-control min-h-[44px] sm:min-h-[38px] pl-3 pr-8 rounded-sm border border-line-strong text-[13px] font-medium text-ink cursor-pointer"
        >
          <option value="all">All statuses</option>
          <option value="untested">Untested</option>
          <option value="id_missing">Missing identification</option>
          <option value="match_missing">Missing matching</option>
          <option value="people_both">People: both ways</option>
          <option value="weak">Weak spots only</option>
        </select>

        <div className="relative flex-1 basis-[220px] flex items-center">
          <SearchIcon className="w-4 h-4 absolute left-3 text-ink-muted pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search items"
            aria-label="Search items"
            className="w-full min-h-[44px] sm:min-h-[38px] pl-9 pr-3 rounded-sm border border-line-strong bg-surface text-[14px] sm:text-[13px] text-ink placeholder:text-ink-muted focus:border-accent"
          />
        </div>
      </div>

      {/* Desktop / Tablet Table */}
      <div className="hidden md:block overflow-x-auto border border-line rounded-md bg-surface">
        <table className="w-full border-collapse text-[14px]">
          <thead>
            <tr>
              <th className="text-left px-4 py-3 border-b border-line bg-surface-raised text-[12px] leading-4 font-medium text-ink-muted">
                ID
              </th>
              <th className="text-left px-4 py-3 border-b border-line bg-surface-raised text-[12px] leading-4 font-medium text-ink-muted">
                Mod
              </th>
              <th className="text-left px-4 py-3 border-b border-line bg-surface-raised text-[12px] leading-4 font-medium text-ink-muted">
                Type
              </th>
              <th className="text-left px-4 py-3 border-b border-line bg-surface-raised text-[12px] leading-4 font-medium text-ink-muted">
                Item
              </th>
              <th className="text-left px-4 py-3 border-b border-line bg-surface-raised text-[12px] leading-4 font-medium text-ink-muted">
                Identification
              </th>
              <th className="text-left px-4 py-3 border-b border-line bg-surface-raised text-[12px] leading-4 font-medium text-ink-muted">
                Matching
              </th>
              <th className="text-left px-4 py-3 border-b border-line bg-surface-raised text-[12px] leading-4 font-medium text-ink-muted">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-ink-muted"
                >
                  No items match your current filter.
                </td>
              </tr>
            ) : (
              filteredRows.map((item) => {
                const hasId = idSet.has(item.id);
                const hasMatch = matchSet.has(item.id);
                const isWeak = weakSet.has(item.id);
                const typeLabel = getCategoryLabel(item.category, 'short');

                return (
                  <tr
                    key={item.id}
                    className="border-b border-line last:border-b-0 hover:bg-surface-raised transition-colors"
                  >
                    <td className="px-4 py-3 align-middle whitespace-nowrap">
                      <span className="folio-meta">{item.id}</span>
                    </td>
                    <td className="px-4 py-3 align-middle whitespace-nowrap">
                      <span className="folio-meta">M{item.moduleId}</span>
                    </td>
                    <td className="px-4 py-3 align-middle text-ink-secondary whitespace-nowrap">
                      {typeLabel}
                    </td>
                    <td className="px-4 py-3 align-middle text-ink">
                      {item.label}
                    </td>
                    <td className="px-4 py-3 align-middle whitespace-nowrap">
                      {hasId ? (
                        <span className="inline-flex items-center gap-2 text-[13px] text-good">
                          <CheckIcon />
                          <span>Tested</span>
                        </span>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 align-middle whitespace-nowrap">
                      {hasMatch ? (
                        <span className="inline-flex items-center gap-2 text-[13px] text-good">
                          <CheckIcon />
                          <span>Tested</span>
                        </span>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 align-middle whitespace-nowrap">
                      {isWeak ? (
                        <span className="inline-flex items-center gap-2 text-[13px] text-warn">
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-warn inline-block"
                            aria-hidden="true"
                          />
                          <span>Weak spot</span>
                        </span>
                      ) : (
                        <span className="text-[13px] text-ink-muted">Clear</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List (prevents horizontal scrolling at 320px+) */}
      <div className="flex flex-col gap-2 md:hidden">
        {filteredRows.length === 0 ? (
          <div className="bg-surface border border-line rounded-md p-6 text-center text-ink-muted">
            No items match your current filter.
          </div>
        ) : (
          filteredRows.map((item) => {
            const hasId = idSet.has(item.id);
            const hasMatch = matchSet.has(item.id);
            const isWeak = weakSet.has(item.id);
            const typeLabel = getCategoryLabel(item.category, 'short');

            return (
              <div
                key={item.id}
                className="bg-surface border border-line rounded-md p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="folio-meta">{item.id}</span>
                    <span className="folio-meta">M{item.moduleId}</span>
                    <span className="text-[12px] text-ink-secondary">
                      {typeLabel}
                    </span>
                  </div>
                  {isWeak ? (
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-warn">
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-warn inline-block"
                        aria-hidden="true"
                      />
                      <span>Weak spot</span>
                    </span>
                  ) : (
                    <span className="text-[12px] text-ink-muted">Clear</span>
                  )}
                </div>

                <div className="text-[15px] font-medium text-ink">
                  {item.label}
                </div>

                <div className="flex items-center gap-4 text-[13px] pt-1 border-t border-line">
                  <span
                    className={`inline-flex items-center gap-1.5 ${
                      hasId ? 'text-good' : 'text-ink-muted'
                    }`}
                  >
                    {hasId && <CheckIcon className="w-3.5 h-3.5" />}
                    <span>ID: {hasId ? 'Tested' : '—'}</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 ${
                      hasMatch ? 'text-good' : 'text-ink-muted'
                    }`}
                  >
                    {hasMatch && <CheckIcon className="w-3.5 h-3.5" />}
                    <span>Match: {hasMatch ? 'Tested' : '—'}</span>
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
