// Interactive Matching quiz with drag lift, drop-target pulse, spring snap-in, staggered Batch Check cascade, and set celebration.
'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, m } from 'motion/react';
import {
  ALL_ITEMS,
  formatScopeLabel,
  getFilteredItems,
  ITEM_BY_ID,
} from '@/data/modules';
import { useProgress } from '@/hooks/useProgress';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { ANIMATION_CONFIG } from '@/lib/animation';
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
import {
  Skeleton,
  StaggerItem,
  Stamp,
} from '@/components/ui/MotionPrimitives';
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
  const { shouldReduceMotion } = useReducedMotion();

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
  const [isBatchRevealing, setIsBatchRevealing] = useState(false);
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
  const cascadeTimersRef = useRef<number[]>([]);

  const clearCascadeTimers = useCallback(() => {
    for (const tid of cascadeTimersRef.current) {
      window.clearTimeout(tid);
    }
    cascadeTimersRef.current = [];
  }, []);

  useEffect(() => clearCascadeTimers, [clearCascadeTimers]);

  const loadSet = useCallback(
    (allSets: QuizItem[][], nextIdx: number) => {
      clearCascadeTimers();
      setIsBatchRevealing(false);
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
    },
    [clearCascadeTimers]
  );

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
    setFlashWrongIds((prev) => {
      const next = new Set(prev);
      for (const id of slotIds) next.add(id);
      return next;
    });
    window.setTimeout(() => {
      setFlashWrongIds((prev) => {
        const next = new Set(prev);
        for (const id of slotIds) next.delete(id);
        return next;
      });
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
      if (lockedIds.has(slotId) || isBatchRevealing) return;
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
      isBatchRevealing,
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
      if (isBatchRevealing) return;
      const targetStaged = entriesOverride ?? staged;
      // Order staged entries by their visual slot order in rightOrder for a clean top-to-bottom cascade.
      const orderedEntries: Array<[string, string]> = [];
      for (const slot of rightOrder) {
        const cid = targetStaged[slot.id];
        if (cid) orderedEntries.push([slot.id, cid]);
      }

      if (orderedEntries.length === 0) {
        const remaining = currentSet.length - lockedIds.size;
        setInstruction(
          remaining === 0
            ? 'All pairs in this set are matched'
            : `${remaining} pair${remaining === 1 ? '' : 's'} remaining in this set`
        );
        return;
      }

      const stepMs = shouldReduceMotion
        ? 0
        : Math.round(ANIMATION_CONFIG.stagger.batchReveal * 1000);

      if (stepMs === 0 || orderedEntries.length === 1) {
        const nextLocked = new Set(lockedIds);
        const nextHadMistake = new Set(hadMistakeIds);
        const nextStaged = { ...targetStaged };
        const addedWrongPairs: WrongMatchPair[] = [];
        const wrongSlotIds: string[] = [];
        let addedMatches = 0;
        let addedMistakes = 0;

        for (const [slotId, cardId] of orderedEntries) {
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
        return;
      }

      // Staggered cascade reveal one pair at a time
      setIsBatchRevealing(true);
      setInstruction('Checking placed pairs…');
      let runningLockedCount = lockedIds.size;
      let runningSetMatches = setMatches;
      const runningHadMistake = new Set(hadMistakeIds);

      orderedEntries.forEach(([slotId, cardId], i) => {
        const tid = window.setTimeout(() => {
          const guessedCard = ITEM_BY_ID[cardId];
          const targetSlot = ITEM_BY_ID[slotId];
          if (guessedCard && targetSlot) {
            markTested(slotId, 'match');
            markTested(cardId, 'match');

            setStaged((prev) => {
              const next = { ...prev };
              delete next[slotId];
              return next;
            });

            if (cardId === slotId) {
              runningLockedCount++;
              runningSetMatches++;
              setLockedIds((prev) => {
                const next = new Set(prev);
                next.add(slotId);
                return next;
              });
              setSetMatches((m) => m + 1);
              if (!runningHadMistake.has(slotId)) {
                removeWeakSpot(slotId);
              }
            } else {
              runningHadMistake.add(slotId);
              runningHadMistake.add(cardId);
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
              triggerFlashWrong([slotId]);
            }
          }

          if (i === orderedEntries.length - 1) {
            setIsBatchRevealing(false);
            const remaining = currentSet.length - runningLockedCount;
            setInstruction(
              remaining === 0
                ? 'All pairs in this set are matched'
                : `${remaining} pair${remaining === 1 ? '' : 's'} remaining in this set`
            );
            finalizeIfComplete(runningLockedCount, runningSetMatches);
          }
        }, i * stepMs);

        cascadeTimersRef.current.push(tid);
      });
    },
    [
      isBatchRevealing,
      staged,
      rightOrder,
      currentSet.length,
      lockedIds,
      shouldReduceMotion,
      hadMistakeIds,
      setMatches,
      markTested,
      removeWeakSpot,
      addWeakSpot,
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
    if (isBatchRevealing) return;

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
      <div className="bg-surface border border-line rounded-lg p-6 shadow-card flex flex-col gap-4">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-1 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (sets.length === 0) {
    return (
      <div className="max-w-[760px] mx-auto">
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
    <div className="pb-20 md:pb-6">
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
            <p
              aria-live="polite"
              className="text-[13px] leading-5 text-ink-muted m-0"
            >
              {instruction}
            </p>

            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="secondary"
                size="sm"
                disabled={isBatchRevealing}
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
                disabled={isBatchRevealing}
                onClick={() => checkAllStaged()}
              >
                Check all
              </Button>

              <Button
                variant="ghost"
                size="sm"
                disabled={isBatchRevealing}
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
                bankItems.map((item, idx) => {
                  const selected = selectedCardId === item.id;
                  const isOrigin = dragGhost?.cardId === item.id;
                  return (
                    <StaggerItem
                      key={item.id}
                      index={idx}
                      step={ANIMATION_CONFIG.stagger.fast}
                    >
                      <div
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
                        className={`min-h-[44px] px-4 py-3 rounded-sm border text-[14px] font-medium cursor-grab select-none touch-none flex items-center justify-between gap-3 transition-[border-color,background-color,opacity,transform,box-shadow] duration-150 ease-ink ${
                          selected
                            ? 'border-accent bg-accent-soft scale-[1.02] shadow-float ring-2 ring-accent/25'
                            : 'border-line-strong bg-surface shadow-card hover:border-accent-border hover:bg-surface-raised hover:-translate-y-[1px]'
                        } ${isOrigin ? 'opacity-35 scale-[0.98]' : ''}`}
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <span className="text-ink-muted inline-flex items-center shrink-0">
                            <GripIcon />
                          </span>
                          <span className="break-words">{item.matchLeft}</span>
                        </span>
                        <span className="folio-meta shrink-0">
                          M{item.moduleId}
                        </span>
                      </div>
                    </StaggerItem>
                  );
                })
              )}
            </div>

            <div className="flex flex-col gap-2">
              <div className="text-[13px] leading-5 font-medium text-ink-muted mb-1">
                Definitions, roles, and details
              </div>

              {rightOrder.map((slotItem, idx) => {
                const isLocked = lockedIds.has(slotItem.id);
                const stagedCardId = staged[slotItem.id];
                const stagedItem = stagedCardId
                  ? ITEM_BY_ID[stagedCardId]
                  : undefined;
                const isHover = hoverSlotId === slotItem.id;
                const isFlashWrong = flashWrongIds.has(slotItem.id);

                return (
                  <StaggerItem
                    key={slotItem.id}
                    index={idx}
                    step={ANIMATION_CONFIG.stagger.fast}
                  >
                    <div
                      data-slot-id={slotItem.id}
                      className={`rounded-md border p-4 flex flex-col gap-3 transition-[border-color,background-color,box-shadow,transform] duration-150 ease-ink ${
                        isLocked
                          ? 'bg-good-bg border-good-border animate-pulse-good'
                          : isHover
                            ? 'bg-accent-soft border-accent ring-2 ring-accent/35 scale-[1.01]'
                            : 'bg-surface border-line'
                      } ${isFlashWrong ? 'flash-wrong' : ''}`}
                    >
                      <div className="text-[14px] leading-[22px] text-ink">
                        {slotItem.matchRight}
                      </div>

                      {isLocked ? (
                        <m.div
                          initial={
                            shouldReduceMotion
                              ? { opacity: 0 }
                              : { opacity: 0, scale: 0.96 }
                          }
                          animate={{ opacity: 1, scale: 1 }}
                          transition={ANIMATION_CONFIG.springs.snappy}
                          className="min-h-[44px] rounded-sm border border-good-border bg-surface px-3 py-2 flex items-center justify-between gap-2 text-[13px] font-medium text-good"
                        >
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <CheckIcon animated />
                            <span className="break-words">
                              {slotItem.matchLeft}
                            </span>
                          </span>
                          <Stamp className="folio-meta shrink-0 text-good">
                            Locked
                          </Stamp>
                        </m.div>
                      ) : stagedItem ? (
                        <m.div
                          initial={
                            shouldReduceMotion
                              ? { opacity: 0 }
                              : { opacity: 0, scale: 0.97 }
                          }
                          animate={{ opacity: 1, scale: 1 }}
                          transition={ANIMATION_CONFIG.springs.snappy}
                          role="button"
                          tabIndex={0}
                          aria-label={`Remove ${stagedItem.matchLeft} from this slot`}
                          onClick={() => {
                            if (isBatchRevealing) return;
                            setStaged((prev) => {
                              const next = { ...prev };
                              delete next[slotItem.id];
                              return next;
                            });
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              if (isBatchRevealing) return;
                              setStaged((prev) => {
                                const next = { ...prev };
                                delete next[slotItem.id];
                                return next;
                              });
                            }
                          }}
                          className="min-h-[44px] rounded-sm border border-accent bg-accent-soft px-3 py-2 flex items-center justify-between gap-2 text-[13px] font-medium text-ink cursor-pointer"
                        >
                          <span className="break-words">
                            {stagedItem.matchLeft}
                          </span>
                          <span className="text-[12px] text-ink-muted shrink-0">
                            Tap to return
                          </span>
                        </m.div>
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
                            if (selectedCardId && !isBatchRevealing) {
                              const cid = selectedCardId;
                              setSelectedCardId(null);
                              attemptDrop(cid, slotItem.id);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              if (selectedCardId && !isBatchRevealing) {
                                const cid = selectedCardId;
                                setSelectedCardId(null);
                                attemptDrop(cid, slotItem.id);
                              }
                            }
                          }}
                          className={`min-h-[44px] rounded-sm border border-dashed px-3 py-2 flex items-center justify-between gap-2 text-[13px] cursor-pointer transition-colors ${
                            selectedCardId
                              ? 'border-accent bg-accent-soft/60 text-ink animate-pulse'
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
                  </StaggerItem>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <AnimatePresence>
        {selectedItem && !setComplete && (
          <m.div
            initial={
              shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }
            }
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{
              duration: ANIMATION_CONFIG.durations.fast,
              ease: ANIMATION_CONFIG.easings.inkSettle,
            }}
            className="fixed bottom-4 inset-x-4 md:hidden z-30 bg-surface border border-accent rounded-md px-4 py-3 shadow-float flex items-center justify-between gap-3"
          >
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
          </m.div>
        )}
      </AnimatePresence>

      {dragGhost && (
        <div
          className="fixed top-0 left-0 z-[9999] pointer-events-none bg-surface border border-accent rounded-sm px-4 py-3 text-[14px] font-medium text-ink shadow-float max-w-[320px] will-change-transform"
          style={{
            transform: `translate3d(${dragGhost.x}px, ${dragGhost.y}px, 0) translate(-50%, -50%) scale(1.03)`,
          }}
        >
          {dragGhost.label}
        </div>
      )}
    </div>
  );
}
