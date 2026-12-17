// Interactive Flashcard review mode consuming the shared module registry (Identification & Matching fields) with 3D paper-flip and keyboard controls.
'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { m } from 'motion/react';
import {
  formatScopeLabel,
  getFilteredItems,
  ITEM_BY_ID,
} from '@/data/modules';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { ANIMATION_CONFIG } from '@/lib/animation';
import { shuffleArray } from '@/lib/matching';
import { getCategoryLabel } from '@/lib/progress';
import {
  type ModuleScope,
  parseMatchTypeParam,
  parseModuleScopeParam,
} from '@/lib/scope';
import type { MatchFilterType, QuizItem } from '@/types/quiz';
import { Button, getButtonClasses } from '@/components/ui/Button';
import { ArrowLeftIcon, ArrowRightIcon } from '@/components/ui/Icons';
import { ModuleSelector } from '@/components/ui/ModuleSelector';
import { ProgressBar } from '@/components/ui/ProgressBar';

type FaceMode = 'clue' | 'term';

const CATEGORY_OPTIONS: ReadonlyArray<{
  value: MatchFilterType;
  label: string;
}> = [
  { value: 'all', label: 'All types' },
  { value: 'term', label: 'Terms' },
  { value: 'person', label: 'People' },
  { value: 'law_event', label: 'Laws & events' },
];

const FACE_MODE_OPTIONS: ReadonlyArray<{
  value: FaceMode;
  label: string;
}> = [
  { value: 'clue', label: 'Clue → Answer' },
  { value: 'term', label: 'Term → Definition' },
];

export function FlashcardsClient() {
  const searchParams = useSearchParams();
  const { shouldReduceMotion } = useReducedMotion();

  const [scope, setScope] = useState<ModuleScope>(() =>
    parseModuleScopeParam(searchParams.get('modules'))
  );
  const [category, setCategory] = useState<MatchFilterType>(() =>
    parseMatchTypeParam(searchParams.get('type'))
  );
  const [faceMode, setFaceMode] = useState<FaceMode>('clue');
  const [shuffled, setShuffled] = useState(false);
  const [order, setOrder] = useState<string[]>(() =>
    getFilteredItems(
      parseModuleScopeParam(searchParams.get('modules')),
      parseMatchTypeParam(searchParams.get('type'))
    ).map((it) => it.id)
  );
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const rebuildOrder = useCallback(
    (nextScope: ModuleScope, nextCategory: MatchFilterType, isShuffled: boolean) => {
      const filtered = getFilteredItems(nextScope, nextCategory);
      const ids = filtered.map((it) => it.id);
      setOrder(isShuffled ? shuffleArray(ids) : ids);
      setIndex(0);
      setFlipped(false);
    },
    []
  );

  const handleScopeChange = (nextScope: ModuleScope) => {
    setScope(nextScope);
    rebuildOrder(nextScope, category, shuffled);
  };

  const handleCategoryChange = (nextCategory: MatchFilterType) => {
    setCategory(nextCategory);
    rebuildOrder(scope, nextCategory, shuffled);
  };

  const handleToggleShuffle = () => {
    const nextShuffled = !shuffled;
    setShuffled(nextShuffled);
    rebuildOrder(scope, category, nextShuffled);
  };

  const cards = useMemo<QuizItem[]>(() => {
    const out: QuizItem[] = [];
    for (const id of order) {
      const item = ITEM_BY_ID[id];
      if (item) out.push(item);
    }
    return out;
  }, [order]);

  const currentCard = cards[index];

  const handleFlip = useCallback(() => {
    setFlipped((prev) => !prev);
  }, []);

  const handlePrev = useCallback(() => {
    setIndex((prev) => {
      if (prev <= 0) return prev;
      setFlipped(false);
      return prev - 1;
    });
  }, []);

  const handleNext = useCallback(() => {
    setIndex((prev) => {
      if (prev >= cards.length - 1) return prev;
      setFlipped(false);
      return prev + 1;
    });
  }, [cards.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        handleFlip();
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (tag !== 'BUTTON' && tag !== 'A') {
          e.preventDefault();
          handleFlip();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePrev, handleNext, handleFlip]);

  const extraAliases = useMemo(() => {
    if (!currentCard) return [];
    const ansLower = currentCard.answer.toLowerCase();
    return currentCard.aliases.filter((a) => a.toLowerCase() !== ansLower);
  }, [currentCard]);

  const showExplain =
    Boolean(currentCard) &&
    currentCard!.explain.trim() !== currentCard!.clue.trim();

  const renderFrontFace = (card: QuizItem) => (
    <div className="bg-surface border border-line rounded-lg p-5 sm:p-8 shadow-card min-h-[220px] sm:min-h-[280px] flex flex-col justify-between gap-6 text-left">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="folio-meta">
          {card.id} · Module {card.moduleId} ·{' '}
          {getCategoryLabel(card.category, 'long')}
        </span>
        <span className="folio-meta uppercase tracking-wider">Front</span>
      </div>

      <div className="my-auto">
        {faceMode === 'clue' ? (
          <p className="font-serif text-[19px] sm:text-[22px] leading-[1.55] font-normal text-ink pl-4 sm:pl-5 border-l-2 border-accent m-0">
            {card.clue}
          </p>
        ) : (
          <p className="font-serif text-[22px] sm:text-[26px] leading-[1.35] font-normal text-ink pl-4 sm:pl-5 border-l-2 border-accent m-0">
            {card.matchLeft}
          </p>
        )}
      </div>

      <div className="text-[12px] text-ink-muted">
        Tap card or press Space to flip
      </div>
    </div>
  );

  const renderBackFace = (card: QuizItem) => (
    <div className="bg-surface border border-line rounded-lg p-5 sm:p-8 shadow-card min-h-[220px] sm:min-h-[280px] flex flex-col justify-between gap-5 text-left">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="folio-meta">
          {card.id} · Module {card.moduleId} ·{' '}
          {getCategoryLabel(card.category, 'long')}
        </span>
        <span className="folio-meta uppercase tracking-wider text-accent">
          Back
        </span>
      </div>

      <div className="my-auto flex flex-col gap-3">
        {faceMode === 'clue' ? (
          <>
            <div className="text-good font-medium text-[20px] sm:text-[24px] leading-[1.3]">
              {card.answer}
            </div>
            {extraAliases.length > 0 && (
              <div className="text-[12px] text-ink-muted">
                Also accepted: {extraAliases.join(' · ')}
              </div>
            )}
            {showExplain && (
              <p className="text-ink-secondary text-[14px] leading-[22px] m-0">
                {card.explain}
              </p>
            )}
          </>
        ) : (
          <>
            <div className="text-[12px] font-mono uppercase tracking-wider text-ink-muted">
              {card.matchLeft}
            </div>
            <p className="font-serif text-[18px] sm:text-[20px] leading-[1.55] text-ink m-0">
              {card.matchRight}
            </p>
          </>
        )}
      </div>

      <div className="text-[12px] text-ink-muted">
        Tap card or press Space to flip
      </div>
    </div>
  );

  const pillClass = (active: boolean) =>
    `inline-flex items-center gap-2 min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-sm border text-[13px] sm:text-[14px] font-medium transition-[background-color,color,border-color,transform] duration-150 ease-ink active:scale-[0.98] ${
      active
        ? 'bg-surface text-ink border-line shadow-card btn-primary-highlight'
        : 'bg-transparent text-ink-secondary border-transparent hover:text-ink'
    }`;

  return (
    <div>
      <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
        <div>
          <div className="folio-meta mb-2">
            SOCS 005 · {formatScopeLabel(scope)}
          </div>
          <h1 className="font-serif text-[28px] sm:text-[36px] font-normal leading-[1.12] tracking-[-0.015em] text-ink m-0">
            Flashcards
          </h1>
          <p className="mt-2 text-ink-secondary max-w-[60ch]">
            Review terms, historical figures, laws, and events at your own pace
            using your reviewer deck. Study only — does not affect your
            coverage or weak spots.
          </p>
        </div>

        <Link href="/" className={getButtonClasses('ghost', 'sm')}>
          <ArrowLeftIcon />
          <span>Overview</span>
        </Link>
      </div>

      <div className="flex flex-col gap-4 pb-6 mb-6 border-b border-line">
        <ModuleSelector scope={scope} onChange={handleScopeChange} />

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap gap-4">
            <div>
              <span className="block text-[12px] leading-4 text-ink-muted mb-2">
                Item type
              </span>
              <div
                className="inline-flex flex-wrap gap-1 p-1 rounded-md bg-surface-raised border border-line max-w-full"
                role="group"
                aria-label="Item type"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleCategoryChange(opt.value)}
                    aria-pressed={category === opt.value}
                    className={pillClass(category === opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-[12px] leading-4 text-ink-muted mb-2">
                Card faces
              </span>
              <div
                className="inline-flex flex-wrap gap-1 p-1 rounded-md bg-surface-raised border border-line max-w-full"
                role="group"
                aria-label="Card faces"
              >
                {FACE_MODE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setFaceMode(opt.value);
                      setFlipped(false);
                    }}
                    aria-pressed={faceMode === opt.value}
                    className={pillClass(faceMode === opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            aria-pressed={shuffled}
            onClick={handleToggleShuffle}
            className={
              shuffled ? 'border-accent bg-accent-soft text-ink' : ''
            }
          >
            {shuffled ? 'Shuffled' : 'Shuffle deck'}
          </Button>
        </div>
      </div>

      {cards.length === 0 || !currentCard ? (
        <div className="max-w-[760px] mx-auto">
          <div className="bg-surface border border-line rounded-lg p-6 shadow-card">
            <h2 className="font-serif text-[24px] font-normal text-ink mb-2">
              No cards in this selection
            </h2>
            <p className="text-ink-secondary mb-5">
              No items match the chosen module scope and item type filter.
            </p>
            <Link href="/" className={getButtonClasses('primary', 'md')}>
              <ArrowLeftIcon />
              <span>Back to overview</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="max-w-[760px] mx-auto">
          <div className="flex items-center justify-between gap-3 mb-3">
            <span className="folio-meta">
              Card {index + 1} of {cards.length}
            </span>
            <span className="folio-meta hidden sm:inline">
              ← Prev · Space Flip · → Next
            </span>
          </div>

          <ProgressBar
            ratio={(index + 1) / cards.length}
            tone="accent"
            label="Flashcard deck progress"
          />

          <div className="sr-only" aria-live="polite">
            Card {index + 1} of {cards.length}, showing{' '}
            {flipped ? 'back' : 'front'}
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={handleFlip}
              aria-pressed={flipped}
              aria-label={`Flip card — showing ${flipped ? 'back' : 'front'}`}
              className="w-full block text-left bg-transparent border-0 p-0 cursor-pointer rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              {shouldReduceMotion ? (
                <m.div
                  key={`${currentCard.id}-${flipped ? 'back' : 'front'}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: ANIMATION_CONFIG.durations.fast }}
                >
                  {flipped
                    ? renderBackFace(currentCard)
                    : renderFrontFace(currentCard)}
                </m.div>
              ) : (
                <m.div
                  className="preserve-3d grid"
                  animate={{ rotateY: flipped ? 180 : 0 }}
                  style={{ transformPerspective: 1200 }}
                  transition={{
                    duration: ANIMATION_CONFIG.durations.stamp,
                    ease: ANIMATION_CONFIG.easings.paperTurn,
                  }}
                >
                  <div
                    aria-hidden={flipped}
                    className="[grid-area:1/1] backface-hidden"
                  >
                    {renderFrontFace(currentCard)}
                  </div>
                  <div
                    aria-hidden={!flipped}
                    className="[grid-area:1/1] backface-hidden"
                    style={{ transform: 'rotateY(180deg)' }}
                  >
                    {renderBackFace(currentCard)}
                  </div>
                </m.div>
              )}
            </button>
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button
              variant="secondary"
              disabled={index === 0}
              onClick={handlePrev}
            >
              <ArrowLeftIcon />
              <span>Previous</span>
            </Button>

            <Button variant="primary" onClick={handleFlip}>
              <span>{flipped ? 'Show front' : 'Flip'}</span>
              <kbd className="keycap hidden sm:inline-flex">Space</kbd>
            </Button>

            <Button
              variant="secondary"
              disabled={index >= cards.length - 1}
              onClick={handleNext}
            >
              <span>Next</span>
              <ArrowRightIcon />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
