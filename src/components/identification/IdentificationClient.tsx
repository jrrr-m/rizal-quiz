// Interactive Identification recall session with archival ink/stamp feedback, shake retry, card reveal, and smooth transitions.
'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, m } from 'motion/react';
import {
  ALL_ITEMS,
  formatScopeLabel,
  getFilteredItems,
} from '@/data/modules';
import { useProgress } from '@/hooks/useProgress';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { ANIMATION_CONFIG } from '@/lib/animation';
import { gradeAnswer } from '@/lib/grading';
import { shuffleArray } from '@/lib/matching';
import { getCategoryLabel } from '@/lib/progress';
import {
  parseModuleScopeParam,
  parseQuizSourceParam,
} from '@/lib/scope';
import type { MissedIdRecord, QuizItem } from '@/types/quiz';
import { Button, getButtonClasses } from '@/components/ui/Button';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
} from '@/components/ui/Icons';
import {
  FeedbackShake,
  Skeleton,
  Stamp,
} from '@/components/ui/MotionPrimitives';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { IdentificationSummary } from '@/components/identification/IdentificationSummary';

interface FeedbackState {
  kind: 'correct' | 'almost' | 'wrong';
  title: string;
  answerLine?: string;
  aliases?: readonly string[];
  body: string;
  note?: string;
  mutedNote?: string;
}

export function IdentificationClient() {
  const searchParams = useSearchParams();
  const scope = useMemo(
    () => parseModuleScopeParam(searchParams.get('modules')),
    [searchParams]
  );
  const source = useMemo(
    () => parseQuizSourceParam(searchParams.get('source')),
    [searchParams]
  );

  const { progress, hydrated, markTested, addWeakSpot, removeWeakSpot } =
    useProgress();
  const { shouldReduceMotion } = useReducedMotion();

  const [queue, setQueue] = useState<QuizItem[]>([]);
  const [roundTitle, setRoundTitle] = useState('Identification');
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [attemptsOnCurrent, setAttemptsOnCurrent] = useState(0);
  const [resolved, setResolved] = useState(false);
  const [missed, setMissed] = useState<MissedIdRecord[]>([]);
  const [finished, setFinished] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [shakeCount, setShakeCount] = useState(0);
  const [initializedKey, setInitializedKey] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);

  const startRound = useCallback((items: readonly QuizItem[], title: string) => {
    setRoundTitle(title);
    setQueue(shuffleArray(items));
    setIdx(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setAttemptsOnCurrent(0);
    setResolved(false);
    setMissed([]);
    setFinished(false);
    setInputValue('');
    setFeedback(null);
    setShakeCount(0);
  }, []);

  const routeKey = `${searchParams.toString()}`;

  useEffect(() => {
    if (!hydrated) return;
    if (initializedKey === routeKey) return;

    const scopedItems = getFilteredItems(scope, 'all');
    const scopeLabel = formatScopeLabel(scope);
    let selectedItems: QuizItem[] = scopedItems;
    let title = `Identification — ${scopeLabel}`;

    if (source === 'weak') {
      const weakSet = new Set(progress.weakSpots);
      selectedItems = scopedItems.filter((it) => weakSet.has(it.id));
      title = `Weak spots — Identification (${scopeLabel})`;
    } else if (source === 'untested') {
      const testedSet = new Set([...progress.idTested, ...progress.matchTested]);
      selectedItems = ALL_ITEMS.filter((it) => !testedSet.has(it.id));
      title = 'Untested items — Identification';
    } else if (source === 'id_missing') {
      const idSet = new Set(progress.idTested);
      selectedItems = ALL_ITEMS.filter((it) => !idSet.has(it.id));
      title = 'Remaining identification items';
    }

    startRound(selectedItems, title);
    setInitializedKey(routeKey);
  }, [
    hydrated,
    initializedKey,
    routeKey,
    scope,
    source,
    progress.weakSpots,
    progress.idTested,
    progress.matchTested,
    startRound,
  ]);

  useEffect(() => {
    if (!finished && !resolved && queue.length > 0) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [idx, finished, resolved, queue.length]);

  const currentItem = queue[idx];

  const recordMissed = useCallback(
    (item: QuizItem, userAnswer: string) => {
      setMissed((prev) =>
        prev.some((m) => m.item.id === item.id)
          ? prev
          : [...prev, { item, userAnswer }]
      );
      addWeakSpot(item.id);
    },
    [addWeakSpot]
  );

  const advanceQuestion = useCallback(() => {
    if (idx + 1 >= queue.length) {
      setFinished(true);
    } else {
      setIdx((prev) => prev + 1);
      setAttemptsOnCurrent(0);
      setResolved(false);
      setInputValue('');
      setFeedback(null);
      setShakeCount(0);
    }
  }, [idx, queue.length]);

  const lockResolved = useCallback(() => {
    setResolved(true);
    setTimeout(() => {
      nextBtnRef.current?.focus({ preventScroll: true });
    }, 0);
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentItem) return;

    if (resolved) {
      advanceQuestion();
      return;
    }

    const val = inputValue.trim();
    if (!val) {
      inputRef.current?.focus();
      return;
    }

    const result = gradeAnswer(val, currentItem);
    markTested(currentItem.id, 'id');

    const extraAliases = currentItem.aliases.filter(
      (a) => a.toLowerCase() !== currentItem.answer.toLowerCase()
    );

    if (attemptsOnCurrent === 0) {
      if (result.status === 'correct') {
        const nextStreak = streak + 1;
        setScore((s) => s + 1);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        const clearedWeak = removeWeakSpot(currentItem.id);
        setFeedback({
          kind: 'correct',
          title: 'Correct',
          answerLine: currentItem.answer,
          aliases: extraAliases,
          body: currentItem.explain,
          note: clearedWeak ? '(Removed from Weak spots)' : undefined,
        });
        lockResolved();
      } else if (result.status === 'almost') {
        const nextStreak = streak + 1;
        setScore((s) => s + 1);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        const clearedWeak = removeWeakSpot(currentItem.id);
        setFeedback({
          kind: 'almost',
          title: `Almost — exact spelling is ${currentItem.answer}`,
          aliases: extraAliases,
          body: currentItem.explain,
          note: clearedWeak ? '(Removed from Weak spots)' : undefined,
        });
        lockResolved();
      } else {
        setAttemptsOnCurrent(1);
        setStreak(0);
        setShakeCount((c) => c + 1);
        recordMissed(currentItem, val);
        setFeedback({
          kind: 'wrong',
          title: 'Incorrect — try once more or continue',
          answerLine: currentItem.answer,
          aliases: extraAliases,
          body: currentItem.explain,
        });
        setTimeout(() => {
          inputRef.current?.select();
          inputRef.current?.focus();
        }, 0);
      }
    } else {
      if (result.status === 'correct' || result.status === 'almost') {
        const msg =
          result.status === 'almost'
            ? `Almost on retry — exact spelling is ${currentItem.answer}`
            : 'Correct on retry';
        setFeedback({
          kind: 'correct',
          title: msg,
          aliases: extraAliases,
          body: currentItem.explain,
          mutedNote: '(Kept in Missed & Weak spots for review)',
        });
      } else {
        setShakeCount((c) => c + 1);
        setFeedback({
          kind: 'wrong',
          title: 'Incorrect again',
          answerLine: currentItem.answer,
          aliases: extraAliases,
          body: currentItem.explain,
        });
      }
      lockResolved();
    }
  };

  const handleShowAnswer = () => {
    if (!currentItem || resolved) return;
    markTested(currentItem.id, 'id');
    setStreak(0);
    recordMissed(currentItem, '(Shown answer)');
    const extraAliases = currentItem.aliases.filter(
      (a) => a.toLowerCase() !== currentItem.answer.toLowerCase()
    );
    setFeedback({
      kind: 'wrong',
      title: `Answer: ${currentItem.answer}`,
      aliases: extraAliases,
      body: currentItem.explain,
    });
    lockResolved();
  };

  if (!hydrated || initializedKey !== routeKey) {
    return (
      <div className="max-w-[760px] mx-auto">
        <div className="bg-surface border border-line rounded-lg p-6 shadow-card flex flex-col gap-4">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      </div>
    );
  }

  if (queue.length === 0) {
    return (
      <div className="max-w-[760px] mx-auto">
        <div className="bg-surface border border-line rounded-lg p-6 shadow-card">
          <h1 className="font-serif text-[26px] font-normal text-ink mb-2">
            No items in this selection
          </h1>
          <p className="text-ink-secondary mb-5">
            {source === 'weak'
              ? 'You have no weak spots left in this module scope.'
              : 'There are no matching items to practice for this route.'}
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/" className={getButtonClasses('primary', 'md')}>
              <ArrowLeftIcon />
              <span>Back to overview</span>
            </Link>
            <Link href="/coverage" className={getButtonClasses('secondary', 'md')}>
              Open coverage ledger
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const answeredCount = Math.min(
    idx === queue.length ? queue.length : idx + (resolved ? 1 : 0),
    queue.length
  );
  const progressRatio = finished
    ? 1
    : queue.length > 0
      ? idx / queue.length
      : 0;

  const feedbackToneClasses =
    feedback?.kind === 'correct'
      ? 'bg-good-bg border-good-border animate-pulse-good'
      : feedback?.kind === 'almost'
        ? 'bg-warn-bg border-warn-border'
        : 'bg-bad-bg border-bad-border';

  const feedbackTitleClasses =
    feedback?.kind === 'correct'
      ? 'text-good'
      : feedback?.kind === 'almost'
        ? 'text-warn'
        : 'text-bad';

  return (
    <div className="max-w-[760px] mx-auto pb-24 sm:pb-8">
      <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
        <div className="flex flex-col gap-1 min-w-0">
          <h1 className="font-sans text-[20px] leading-[1.3] font-medium text-ink m-0 truncate">
            {roundTitle}
          </h1>
          <div className="folio-meta">
            {finished
              ? `Completed ${queue.length} item${queue.length === 1 ? '' : 's'}`
              : `Question ${idx + 1} of ${queue.length}`}
          </div>
        </div>

        <div className="flex items-center gap-4 sm:gap-5 flex-wrap">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="flex items-baseline gap-2">
              <span className="text-[12px] text-ink-muted">Score</span>
              <span className="font-mono text-[14px] font-medium text-ink tabular">
                {score}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[12px] text-ink-muted">Streak</span>
              <span className="font-mono text-[14px] font-medium text-ink tabular">
                {streak}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[12px] text-ink-muted">Best</span>
              <span className="font-mono text-[14px] font-medium text-ink tabular">
                {bestStreak}
              </span>
            </div>
          </div>

          {!finished && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFinished(true)}
            >
              End &amp; summary
            </Button>
          )}
        </div>
      </div>

      <ProgressBar
        ratio={progressRatio}
        tone="accent"
        label="Identification progress"
      />

      {finished ? (
        <IdentificationSummary
          score={score}
          total={queue.length}
          answeredCount={answeredCount}
          bestStreak={bestStreak}
          missed={missed}
          onRetryMissed={() =>
            startRound(
              missed.map((m) => m.item),
              'Retry missed items — Identification'
            )
          }
          onPlayAgain={() => startRound(queue, roundTitle)}
        />
      ) : (
        currentItem && (
          <AnimatePresence mode="wait">
            <m.div
              key={currentItem.id}
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: ANIMATION_CONFIG.distances.slideXMobile }
              }
              animate={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0 }
              }
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: -ANIMATION_CONFIG.distances.slideXMobile }
              }
              transition={{
                duration: ANIMATION_CONFIG.durations.fast,
                ease: ANIMATION_CONFIG.easings.inkSettle,
              }}
              className="mt-6 bg-surface border border-line rounded-lg p-5 sm:p-6 shadow-card"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
                <div className="folio-meta flex items-center gap-2 flex-wrap">
                  {currentItem.id} · Module {currentItem.moduleId} ·{' '}
                  {getCategoryLabel(currentItem.category, 'long')}
                </div>

                {attemptsOnCurrent > 0 && !resolved && (
                  <Stamp className="gap-1.5 px-2.5 py-1 rounded-sm border border-warn-border bg-warn-bg text-warn font-mono text-[11px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-warn animate-pulse" />
                    <span>Retry · 1 attempt left</span>
                  </Stamp>
                )}
              </div>

              <blockquote className="font-serif text-[19px] sm:text-[22px] leading-[1.55] font-normal text-ink pl-4 sm:pl-5 border-l-2 border-accent m-0 mb-6">
                {currentItem.clue}
              </blockquote>

              <FeedbackShake shakeKey={shakeCount}>
                <form onSubmit={handleSubmit} autoComplete="off">
                  <div className="flex items-center gap-2 flex-wrap">
                    <input
                      ref={inputRef}
                      type="text"
                      value={inputValue}
                      disabled={resolved}
                      onChange={(e) => setInputValue(e.target.value)}
                      onFocus={() => {
                        setTimeout(() => {
                          inputRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'center',
                          });
                        }, 180);
                      }}
                      placeholder="Type your answer"
                      aria-label="Answer input"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className={`flex-1 basis-[240px] min-h-[44px] h-11 px-4 py-2 rounded-sm border bg-bg text-ink text-[16px] sm:text-[15px] placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:ring-2 focus:ring-accent/20 transition-[border-color,background-color,box-shadow] duration-150 ${
                        attemptsOnCurrent > 0 && !resolved
                          ? 'border-bad-border'
                          : 'border-line-strong'
                      }`}
                    />
                    <Button type="submit" variant="primary" disabled={resolved}>
                      <span>
                        {attemptsOnCurrent > 0 && !resolved
                          ? 'Retry (1 left)'
                          : 'Check'}
                      </span>
                      <kbd className="keycap hidden sm:inline-flex">Enter</kbd>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={resolved}
                      onClick={handleShowAnswer}
                    >
                      Show answer
                    </Button>
                  </div>
                </form>
              </FeedbackShake>

              <AnimatePresence>
                {feedback && (
                  <m.div
                    key={`${currentItem.id}-${feedback.kind}-${attemptsOnCurrent}`}
                    initial={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 6, rotateX: -8 }
                    }
                    animate={
                      shouldReduceMotion
                        ? { opacity: 1 }
                        : { opacity: 1, y: 0, rotateX: 0 }
                    }
                    exit={{ opacity: 0 }}
                    transition={{
                      duration: ANIMATION_CONFIG.durations.base,
                      ease: ANIMATION_CONFIG.easings.paperTurn,
                    }}
                    aria-live="polite"
                    style={{ transformPerspective: 600 }}
                    className={`mt-5 p-4 sm:px-5 rounded-md border ${feedbackToneClasses}`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                      <div
                        className={`inline-flex items-center gap-2 text-[15px] font-medium ${feedbackTitleClasses}`}
                      >
                        {feedback.kind === 'correct' && (
                          <CheckIcon animated className="w-4 h-4 shrink-0" />
                        )}
                        <span>{feedback.title}</span>
                      </div>

                      {feedback.kind === 'correct' && (
                        <Stamp className="px-2 py-0.5 rounded-xs border border-good-border bg-surface text-good font-mono text-[11px] uppercase tracking-wider">
                          Verified
                        </Stamp>
                      )}
                    </div>

                    <div className="text-ink-secondary text-[14px] leading-[22px]">
                      {feedback.answerLine && (
                        <div className="mb-1">
                          Answer:{' '}
                          <strong className="font-medium text-ink">
                            {feedback.answerLine}
                          </strong>
                        </div>
                      )}
                      {feedback.aliases && feedback.aliases.length > 0 && (
                        <div className="text-[12px] text-ink-muted mb-1.5">
                          Accepted aliases: {feedback.aliases.join(' · ')}
                        </div>
                      )}
                      <div>
                        {feedback.body}
                        {feedback.note && (
                          <>
                            {' '}
                            <strong className="font-medium text-ink">
                              {feedback.note}
                            </strong>
                          </>
                        )}
                        {feedback.mutedNote && (
                          <>
                            {' '}
                            <span className="text-ink-muted">
                              {feedback.mutedNote}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </m.div>
                )}
              </AnimatePresence>

              {(resolved || attemptsOnCurrent > 0) && (
                <div className="mt-4 flex gap-2 flex-wrap">
                  <Button
                    ref={nextBtnRef}
                    type="button"
                    variant="primary"
                    onClick={advanceQuestion}
                  >
                    <span>
                      {idx + 1 >= queue.length
                        ? 'Finish & view summary'
                        : resolved
                          ? 'Next question'
                          : 'Skip to next'}
                    </span>
                    <ArrowRightIcon />
                    <kbd className="keycap hidden sm:inline-flex">Enter</kbd>
                  </Button>
                </div>
              )}
            </m.div>
          </AnimatePresence>
        )
      )}
    </div>
  );
}
