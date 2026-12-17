// Interactive Matching quiz supporting mouse/touch drag-and-drop, tap-to-select/place, keyboard navigation, and Instant/Batch grading.
'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ALL_ITEMS,
  formatScopeLabel,
  getFilteredItems,
  ITEM_BY_ID,
} from '@/data/modules';
import { useProgress } from '@/hooks/useProgress';
import { shuffleArray, splitIntoSets } from '@/lib/matching';
import {
  parseMatchTypeParam,
  parseModuleScopeParam,
  parseQuizSourceParam,
} from '@/lib/scope';
import type { MatchFilterType, QuizItem, WrongMatchPair } from '@/types/quiz';
import { Button, getButtonClasses } from '@/components/ui/Button';
import {
  ArrowLeftIcon,
  CheckIcon,
  GripIcon,
  RotateCcwIcon,
  XIcon,
} from '@/components/ui/Icons';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { MatchingSummary } from '@/components/matching/MatchingSummary';

const MATCH_TYPE_LABELS: Record<MatchFilterType, string> = {
  all: 'All types',
  term: 'Term → Definition',
  person: 'Person → Role',
  law_event: 'Law / Event → Details',
};

interface DragGhostState {
  cardId: string;
  label: string;
  x: number;
  y: number;
}

export function MatchingClient() {
  const searchParams = useSearchParams();
  const scope = useMemo(
    () => parseModuleScopeParam(searchParams.get('modules')),
    [searchParams]
  );
  const matchType = useMemo(
    () => parseMatchTypeParam(searchParams.get('type')),
    [searchParams]
  );
  const source = useMemo(
    () => parseQuizSourceParam(searchParams.get('source')),
    [searchParams]
  );

  const { progress, hydrated, markTested, addWeakSpot, removeWeakSpot } =
    useProgress();

  const [sessionTitle, setSessionTitle] = useState('Matching');
  const [sets, setSets] = useState<QuizItem[][]>([]);
  const [setIdx, setSetIdx] = useState(0);
  const [instantCheck, setInstantCheck] = useState(true);
  const [totalMatches, setTotalMatches] = useState(0);
  const [setMatches, setSetMatches] = useState(0);
  const [setMistakes, setSetMistakes] = useState(0);
  const [lockedIds, setLockedIds] = useState<Set<string>>(() => new Set());
  const [staged, setStaged] = useState<Record<string, string>>({});
  const [wrongPairs, setWrongPairs] = useState<WrongMatchPair[]>([]);
  const [hadMistakeIds, setHadMistakeIds] = useState<Set<string>>(
    () => new Set()
  );
  const [leftOrder, setLeftOrder] = useState<QuizItem[]>([]);
  const [rightOrder, setRightOrder] = useState<QuizItem[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [setComplete, setSetComplete] = useState(false);
  const [instruction, setInstruction] = useState(
    'Drag a card onto a description, or tap a card then tap a slot'
  );
  const [flashWrongIds, setFlashWrongIds] = useState<Set<string>>(
    () => new Set()
  );
  const [hoverSlotId, setHoverSlotId] = useState<string | null>(null);
  const [dragGhost, setDragGhost] = useState<DragGhostState | null>(null);
  const [initializedKey, setInitializedKey] = useState<string | null>(null);

  const autoScrollRafRef = useRef<number | null>(null);
  const pointerYRef = useRef<number>(0);

  const loadSet = useCallback((allSets: QuizItem[][], nextIdx: number) => {
    const currentSet = allSets[nextIdx] ?? [];
    setSetIdx(nextIdx);
    setSetMatches(0);
    setSetMistakes(0);
    setLockedIds(new Set());
    setStaged({});
    setWrongPairs([]);
    setHadMistakeIds(new Set());
    setLeftOrder(shuffleArray(currentSet));
    setRightOrder(shuffleArray(currentSet));
    setSelectedCardId(null);
    setSetComplete(false);
    setFlashWrongIds(new Set());
    setInstruction(
      'Drag a card onto a description, or tap a card then tap a slot'
    );
  }, []);

  const routeKey = searchParams.toString();

  useEffect(() => {
    if (!hydrated) return;
    if (initializedKey === routeKey) return;

    const scopedItems = getFilteredItems(
      scope,
      source === 'scope' ? matchType : 'all'
    );
    const scopeLabel = formatScopeLabel(scope);
    let selectedItems: QuizItem[] = scopedItems;
    let title = `Matching — ${scopeLabel} (${MATCH_TYPE_LABELS[matchType]})`;

    if (source === 'weak') {
      const weakSet = new Set(progress.weakSpots);
      selectedItems = scopedItems.filter((it) => weakSet.has(it.id));
      title = `Weak spots — Matching (${scopeLabel})`;
    } else if (source === 'match_missing') {
      const matchSet = new Set(progress.matchTested);
      selectedItems = ALL_ITEMS.filter((it) => !matchSet.has(it.id));
      title = 'Remaining matching items';
    }

    const divided = splitIntoSets(shuffleArray(selectedItems));
    setSessionTitle(title);
    setSets(divided);
    setTotalMatches(0);
    setInstantCheck(true);
    loadSet(divided, 0);
    setInitializedKey(routeKey);
  }, [
    hydrated,
    initializedKey,
    routeKey,
    scope,
    matchType,
    source,
    progress.weakSpots,
    progress.matchTested,
    loadSet,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedCardId) {
        setSelectedCardId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCardId]);

  const triggerFlashWrong = useCallback((slotIds: string[]) => {
    if (slotIds.length === 0) return;
    setFlashWrongIds(new Set(slotIds));
    setTimeout(() => {
      setFlashWrongIds(new Set());
    }, 320);
  }, []);

  const currentSet = sets[setIdx] ?? [];
  const totalItems = sets.reduce((acc, s) => acc + s.length, 0);

  const finalizeIfComplete = useCallback(
    (nextLockedSize: number, nextSetMatches: number) => {
      if (nextLockedSize < currentSet.length || currentSet.length === 0) return;
      setTotalMatches((prev) => prev + nextSetMatches);
      setSetComplete(true);
    },
    [currentSet.length]
  );

  const attemptDrop = useCallback(
    (cardId: string, slotId: string) => {
      if (lockedIds.has(slotId)) return;
      const guessedCard = ITEM_BY_ID[cardId];
      const targetSlot = ITEM_BY_ID[slotId];
      if (!guessedCard || !targetSlot) return;

      if (!instantCheck) {
        setStaged((prev) => {
          const next: Record<string, string> = {};
          for (const [k, v] of Object.entries(prev)) {
            if (v !== cardId) next[k] = v;
          }
          next[slotId] = cardId;
          return next;
        });
        return;
      }

      markTested(slotId, 'match');
      markTested(cardId, 'match');

      if (cardId === slotId) {
        const nextLocked = new Set(lockedIds);
        nextLocked.add(slotId);
        const nextSetMatches = setMatches + 1;
        setLockedIds(nextLocked);
        setSetMatches(nextSetMatches);
        if (!hadMistakeIds.has(slotId)) {
          removeWeakSpot(slotId);
        }
        setInstruction(
          `Matched "${guessedCard.matchLeft}". ${currentSet.length - nextLocked.size} remaining.`
        );
        finalizeIfComplete(nextLocked.size, nextSetMatches);
      } else {
        setSetMistakes((m) => m + 1);
        setHadMistakeIds((prev) => {
          const next = new Set(prev);
          next.add(slotId);
          next.add(cardId);
          return next;
        });
        addWeakSpot(slotId);
        addWeakSpot(cardId);
        setWrongPairs((prev) => [...prev, { guessedCard, targetSlot }]);
        setInstruction(
          `"${guessedCard.matchLeft}" does not match that description. Try another slot.`
        );
        triggerFlashWrong([slotId]);
      }
    },
    [
      lockedIds,
      instantCheck,
      markTested,
      setMatches,
      hadMistakeIds,
      removeWeakSpot,
      currentSet.length,
      finalizeIfComplete,
      addWeakSpot,
      triggerFlashWrong,
    ]
  );

  const checkAllStaged = useCallback(
    (entriesOverride?: Record<string, string>) => {
      const targetStaged = entriesOverride ?? staged;
      const entries = Object.entries(targetStaged);
      if (entries.length === 0) {
        const remaining = currentSet.length - lockedIds.size;
        setInstruction(
          remaining === 0
            ? 'All pairs in this set are matched'
            : `${remaining} pair${remaining === 1 ? '' : 's'} remaining in this set`
        );
        return;
      }

      const nextLocked = new Set(lockedIds);
      const nextHadMistake = new Set(hadMistakeIds);
      const nextStaged = { ...targetStaged };
      const addedWrongPairs: WrongMatchPair[] = [];
      const wrongSlotIds: string[] = [];
      let addedMatches = 0;
      let addedMistakes = 0;

      for (const [slotId, cardId] of entries) {
        const guessedCard = ITEM_BY_ID[cardId];
        const targetSlot = ITEM_BY_ID[slotId];
        if (!guessedCard || !targetSlot) continue;

        markTested(slotId, 'match');
        markTested(cardId, 'match');

        if (cardId === slotId) {
          nextLocked.add(slotId);
          addedMatches++;
          delete nextStaged[slotId];
          if (!nextHadMistake.has(slotId)) {
            removeWeakSpot(slotId);
          }
        } else {
          addedMistakes++;
          nextHadMistake.add(slotId);
          nextHadMistake.add(cardId);
          addWeakSpot(slotId);
          addWeakSpot(cardId);
          addedWrongPairs.push({ guessedCard, targetSlot });
          delete nextStaged[slotId];
          wrongSlotIds.push(slotId);
        }
      }

      const nextSetMatches = setMatches + addedMatches;
      setLockedIds(nextLocked);
      setSetMatches(nextSetMatches);
      setSetMistakes((m) => m + addedMistakes);
      setHadMistakeIds(nextHadMistake);
      setStaged(nextStaged);
      if (addedWrongPairs.length > 0) {
        setWrongPairs((prev) => [...prev, ...addedWrongPairs]);
      }
      triggerFlashWrong(wrongSlotIds);
      finalizeIfComplete(nextLocked.size, nextSetMatches);
    },
    [
      staged,
      currentSet.length,
      lockedIds,
      hadMistakeIds,
      markTested,
      removeWeakSpot,
      addWeakSpot,
      setMatches,
      triggerFlashWrong,
      finalizeIfComplete,
    ]
  );

  const findSlotIdAtPoint = (x: number, y: number): string | null => {
    const els = document.elementsFromPoint(x, y);
    for (const el of els) {
      const slotEl = el.closest('[data-slot-id]') as HTMLElement | null;
      if (slotEl) {
        const sid = slotEl.getAttribute('data-slot-id');
        if (sid && !lockedIds.has(sid)) return sid;
      }
    }
    return null;
  };

  const stopAutoScroll = () => {
    if (autoScrollRafRef.current !== null) {
      cancelAnimationFrame(autoScrollRafRef.current);
      autoScrollRafRef.current = null;
    }
  };

  const startAutoScroll = () => {
    if (autoScrollRafRef.current !== null) return;
    const step = () => {
      const y = pointerYRef.current;
      const vh = window.innerHeight;
      const threshold = 72;
      if (y < threshold) {
        window.scrollBy(0, -Math.ceil((threshold - y) / 6));
      } else if (y > vh - threshold) {
        window.scrollBy(0, Math.ceil((y - (vh - threshold)) / 6));
      }
      autoScrollRafRef.current = requestAnimationFrame(step);
    };
    autoScrollRafRef.current = requestAnimationFrame(step);
  };

  const handleCardPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    item: QuizItem
  ) => {
    if (e.button !== undefined && e.button !== 0) return;

    const cardEl = e.currentTarget;
    const startX = e.clientX;
    const startY = e.clientY;
    let dragging = false;

    try {
      cardEl.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events without capture support.
    }

    const onMove = (ev: PointerEvent) => {
      pointerYRef.current = ev.clientY;
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!dragging && dist > 6) {
        dragging = true;
        startAutoScroll();
      }
      if (dragging) {
        setDragGhost({
          cardId: item.id,
          label: item.matchLeft,
          x: ev.clientX,
          y: ev.clientY,
        });
        setHoverSlotId(findSlotIdAtPoint(ev.clientX, ev.clientY));
      }
    };

    const cleanup = () => {
      cardEl.removeEventListener('pointermove', onMove);
      cardEl.removeEventListener('pointerup', onUp);
      cardEl.removeEventListener('pointercancel', onCancel);
      stopAutoScroll();
      setDragGhost(null);
      setHoverSlotId(null);
    };

    const onUp = (ev: PointerEvent) => {
      const wasDragging = dragging;
      const targetSlotId = wasDragging
        ? findSlotIdAtPoint(ev.clientX, ev.clientY)
        : null;
      cleanup();

      if (!wasDragging) {
        setSelectedCardId((prev) => (prev === item.id ? null : item.id));
      } else if (targetSlotId) {
        setSelectedCardId(null);
        attemptDrop(item.id, targetSlotId);
      }
    };

    const onCancel = () => cleanup();

    cardEl.addEventListener('pointermove', onMove);
    cardEl.addEventListener('pointerup', onUp);
    cardEl.addEventListener('pointercancel', onCancel);
  };

  if (!hydrated || initializedKey !== routeKey) {
    return (
      <div className="bg-surface border border-line rounded-lg p-6 shadow-card">
        <p className="text-ink-muted">Preparing matching sets…</p>
      </div>
    );
  }

  if (sets.length === 0) {
    return (
      <div className="max-w-[760px] mx-auto view-enter">
        <div className="bg-surface border border-line rounded-lg p-6 shadow-card">
          <h1 className="font-serif text-[26px] font-normal text-ink mb-2">
            No matching items available
          </h1>
          <p className="text-ink-secondary mb-5">
            {source === 'weak'
              ? 'You have no weak spots left in this module scope.'
              : 'No items match the chosen module and category filter.'}
          </p>
          <Link href="/" className={getButtonClasses('primary', 'md')}>
            <ArrowLeftIcon />
            <span>Back to overview</span>
          </Link>
        </div>
      </div>
    );
  }

  const stagedCardIds = new Set(Object.values(staged));
  const bankItems = leftOrder.filter(
    (item) => !lockedIds.has(item.id) && !stagedCardIds.has(item.id)
  );
  const overallDone = setComplete ? totalMatches : totalMatches + setMatches;
  const progressRatio = totalItems > 0 ? overallDone / totalItems : 0;
  const hasStaged = !instantCheck && Object.keys(staged).length > 0;
  const cleanMatches = Math.max(0, currentSet.length - hadMistakeIds.size);
  const selectedItem = selectedCardId ? ITEM_BY_ID[selectedCardId] : undefined;

  return (
    <div className="view-enter pb-20 md:pb-6">
      <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
        <div className="flex flex-col gap-1 min-w-0">
          <h1 className="font-sans text-[20px] leading-[1.3] font-medium text-ink m-0 truncate">
            {sessionTitle}
          </h1>
          <div className="folio-meta">
            Set {setIdx + 1} of {sets.length} · {currentSet.length} pairs
          </div>
        </div>

        <div className="flex items-center gap-4 sm:gap-5 flex-wrap">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="flex items-baseline gap-2">
              <span className="text-[12px] text-ink-muted">Matched</span>
              <span className="font-mono text-[14px] font-medium text-ink tabular">
                {setMatches}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[12px] text-ink-muted">Mistakes</span>
              <span className="font-mono text-[14px] font-medium text-ink tabular">
                {setMistakes}
              </span>
            </div>
          </div>

          <Link href="/" className={getButtonClasses('ghost', 'sm')}>
            <ArrowLeftIcon />
            <span>Overview</span>
          </Link>
        </div>
      </div>

      <ProgressBar
        ratio={progressRatio}
        tone="good"
        label="Matching session progress"
      />

      {setComplete ? (
        <MatchingSummary
          setIndex={setIdx}
          totalSets={sets.length}
          setSize={currentSet.length}
          cleanMatches={cleanMatches}
          setMistakes={setMistakes}
          totalMatches={totalMatches}
          totalItems={totalItems}
          wrongPairs={wrongPairs}
          onNextSet={() => loadSet(sets, setIdx + 1)}
        />
      ) : (
        <div>
          <div className="flex items-center justify-between flex-wrap gap-3 my-4 mb-5">
            <p aria-live="polite" className="text-[13px] leading-5 text-ink-muted m-0">
              {instruction}
            </p>

            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="secondary"
                size="sm"
                title="Switch between instant drop grading and manual check all"
                onClick={() => {
                  const nextMode = !instantCheck;
                  setInstantCheck(nextMode);
                  if (nextMode && Object.keys(staged).length > 0) {
                    checkAllStaged(staged);
                  }
                }}
              >
                {instantCheck ? 'Mode: Instant check' : 'Mode: Batch check'}
              </Button>

              <Button
                variant={hasStaged ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => checkAllStaged()}
              >
                Check all
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => loadSet(sets, setIdx)}
              >
                <RotateCcwIcon />
                <span>Reset</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[minmax(260px,0.85fr)_minmax(300px,1.35fr)] gap-6 items-start">
            <div className="flex flex-col gap-2">
              <div className="text-[13px] leading-5 font-medium text-ink-muted mb-1">
                Terms, people, and laws
              </div>

              {bankItems.length === 0 ? (
                <div className="p-4 rounded-sm border border-dashed border-line-strong text-[13px] text-ink-muted bg-surface">
                  All cards placed in slots.
                </div>
              ) : (
                bankItems.map((item) => {
                  const selected = selectedCardId === item.id;
                  const isOrigin = dragGhost?.cardId === item.id;
                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={selected}
                      aria-label={`Select card ${item.matchLeft}`}
                      onPointerDown={(e) => handleCardPointerDown(e, item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedCardId((prev) =>
                            prev === item.id ? null : item.id
                          );
                        }
                      }}
                      className={`min-h-[44px] px-4 py-3 rounded-sm border text-[14px] font-medium cursor-grab select-none touch-none flex items-center justify-between gap-3 shadow-card transition-[border-color,background-color,opacity] duration-150 ${
                        selected
                          ? 'border-accent bg-accent-soft'
                          : 'border-line-strong bg-surface hover:border-accent-border hover:bg-surface-raised'
                      } ${isOrigin ? 'opacity-35' : ''}`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <span className="text-ink-muted inline-flex items-center shrink-0">
                          <GripIcon />
                        </span>
                        <span className="break-words">{item.matchLeft}</span>
                      </span>
                      <span className="folio-meta shrink-0">M{item.moduleId}</span>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex flex-col gap-2">
              <div className="text-[13px] leading-5 font-medium text-ink-muted mb-1">
                Definitions, roles, and details
              </div>

              {rightOrder.map((slotItem) => {
                const isLocked = lockedIds.has(slotItem.id);
                const stagedCardId = staged[slotItem.id];
                const stagedItem = stagedCardId
                  ? ITEM_BY_ID[stagedCardId]
                  : undefined;
                const isHover = hoverSlotId === slotItem.id;
                const isFlashWrong = flashWrongIds.has(slotItem.id);

                return (
                  <div
                    key={slotItem.id}
                    data-slot-id={slotItem.id}
                    className={`rounded-md border p-4 flex flex-col gap-3 transition-[border-color,background-color] duration-150 ${
                      isLocked
                        ? 'bg-good-bg border-good-border'
                        : isHover
                          ? 'bg-accent-soft border-accent'
                          : 'bg-surface border-line'
                    } ${isFlashWrong ? 'flash-wrong' : ''}`}
                  >
                    <div className="text-[14px] leading-[22px] text-ink">
                      {slotItem.matchRight}
                    </div>

                    {isLocked ? (
                      <div className="min-h-[44px] rounded-sm border border-good-border bg-surface px-3 py-2 flex items-center justify-between gap-2 text-[13px] font-medium text-good">
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <CheckIcon />
                          <span className="break-words">{slotItem.matchLeft}</span>
                        </span>
                        <span className="folio-meta shrink-0">Locked</span>
                      </div>
                    ) : stagedItem ? (
                      <div
                        role="button"
                        tabIndex={0}
                        aria-label={`Remove ${stagedItem.matchLeft} from this slot`}
                        onClick={() => {
                          setStaged((prev) => {
                            const next = { ...prev };
                            delete next[slotItem.id];
                            return next;
                          });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setStaged((prev) => {
                              const next = { ...prev };
                              delete next[slotItem.id];
                              return next;
                            });
                          }
                        }}
                        className="min-h-[44px] rounded-sm border border-accent bg-accent-soft px-3 py-2 flex items-center justify-between gap-2 text-[13px] font-medium text-ink cursor-pointer"
                      >
                        <span className="break-words">{stagedItem.matchLeft}</span>
                        <span className="text-[12px] text-ink-muted shrink-0">
                          Tap to return
                        </span>
                      </div>
                    ) : (
                      <div
                        role="button"
                        tabIndex={0}
                        aria-label={
                          selectedItem
                            ? `Place ${selectedItem.matchLeft} into this slot`
                            : 'Drop matching item here'
                        }
                        onClick={() => {
                          if (selectedCardId) {
                            const cid = selectedCardId;
                            setSelectedCardId(null);
                            attemptDrop(cid, slotItem.id);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (selectedCardId) {
                              const cid = selectedCardId;
                              setSelectedCardId(null);
                              attemptDrop(cid, slotItem.id);
                            }
                          }
                        }}
                        className={`min-h-[44px] rounded-sm border border-dashed px-3 py-2 flex items-center justify-between gap-2 text-[13px] cursor-pointer transition-colors ${
                          selectedCardId
                            ? 'border-accent bg-accent-soft/60 text-ink'
                            : 'border-line-strong bg-bg text-ink-muted hover:border-accent-border'
                        }`}
                      >
                        <span>
                          {selectedItem
                            ? `Tap to place "${selectedItem.matchLeft}"`
                            : 'Drop matching item here'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {selectedItem && !setComplete && (
        <div className="fixed bottom-4 inset-x-4 md:hidden z-30 bg-surface border border-accent rounded-md px-4 py-3 shadow-float flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-mono uppercase tracking-wider text-accent">
              Selected card
            </div>
            <div className="text-[14px] font-medium text-ink truncate">
              {selectedItem.matchLeft}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedCardId(null)}
            aria-label="Clear selected card"
          >
            <XIcon />
            <span>Cancel</span>
          </Button>
        </div>
      )}

      {dragGhost && (
        <div
          className="fixed z-[9999] pointer-events-none bg-surface border border-accent rounded-sm px-4 py-3 text-[14px] font-medium text-ink shadow-float max-w-[320px] -translate-x-1/2 -translate-y-1/2 scale-[1.02]"
          style={{ left: `${dragGhost.x}px`, top: `${dragGhost.y}px` }}
        >
          {dragGhost.label}
        </div>
      )}
    </div>
  );
}
