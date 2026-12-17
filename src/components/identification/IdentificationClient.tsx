// Interactive Identification recall session with normalization, fuzzy tolerance, 1 retry, and mobile keyboard support.
'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ALL_ITEMS,
  formatScopeLabel,
  getFilteredItems,
} from '@/data/modules';
import { useProgress } from '@/hooks/useProgress';
import { gradeAnswer } from '@/lib/grading';
import { shuffleArray } from '@/lib/matching';
import { getCategoryLabel } from '@/lib/progress';
import {
  parseModuleScopeParam,
  parseQuizSourceParam,
} from '@/lib/scope';
import type { MissedIdRecord, QuizItem } from '@/types/quiz';
import { Button, getButtonClasses } from '@/components/ui/Button';
import { ArrowLeftIcon, ArrowRightIcon } from '@/components/ui/Icons';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { IdentificationSummary } from '@/components/identification/IdentificationSummary';

interface FeedbackState {
  kind: 'correct' | 'almost' | 'wrong';
  title: string;
  answerLine?: string;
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
          body: currentItem.explain,
          note: clearedWeak ? '(Removed from Weak spots)' : undefined,
        });
        lockResolved();
      } else {
        setAttemptsOnCurrent(1);
        setStreak(0);
        recordMissed(currentItem, val);
        setFeedback({
          kind: 'wrong',
          title: 'Incorrect — try once more or continue',
          answerLine: currentItem.answer,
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
          body: currentItem.explain,
          mutedNote: '(Kept in Missed & Weak spots for review)',
        });
      } else {
        setFeedback({
          kind: 'wrong',
          title: 'Incorrect again',
          answerLine: currentItem.answer,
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
    setFeedback({
      kind: 'wrong',
      title: `Answer: ${currentItem.answer}`,
      body: currentItem.explain,
    });
    lockResolved();
  };

  if (!hydrated || initializedKey !== routeKey) {
    return (
      <div className="max-w-[760px] mx-auto">
        <div className="bg-surface border border-line rounded-lg p-6 shadow-card">
          <p className="text-ink-muted">Preparing identification session…</p>
        </div>
      </div>
    );
  }

  if (queue.length === 0) {
    return (
      <div className="max-w-[760px] mx-auto view-enter">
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
      ? 'bg-good-bg border-good-border'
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
    <div className="max-w-[760px] mx-auto view-enter pb-24 sm:pb-8">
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
          <div className="mt-6 bg-surface border border-line rounded-lg p-5 sm:p-6 shadow-card">
            <div className="folio-meta flex items-center gap-2 flex-wrap mb-4">
              {currentItem.id} · Module {currentItem.moduleId} ·{' '}
              {getCategoryLabel(currentItem.category, 'long')}
            </div>

            <blockquote className="font-serif text-[19px] sm:text-[22px] leading-[1.55] font-normal text-ink pl-4 sm:pl-5 border-l-2 border-accent m-0 mb-6">
              {currentItem.clue}
            </blockquote>

            <form onSubmit={handleSubmit} autoComplete="off">
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  disabled={resolved}
                  onChange={(e) => setInputValue(e.target.value)}
                  onFocus={() => {
                    // Keep input and buttons visible above mobile on-screen keyboards.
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
                  className="flex-1 basis-[240px] min-h-[44px] h-11 px-4 py-2 rounded-sm border border-line-strong bg-bg text-ink text-[16px] sm:text-[15px] placeholder:text-ink-muted focus:border-accent focus:bg-surface transition-colors"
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

            {feedback && (
              <div
                aria-live="polite"
                className={`mt-5 p-4 sm:px-5 rounded-md border ${feedbackToneClasses}`}
              >
                <div className={`text-[15px] font-medium mb-1 ${feedbackTitleClasses}`}>
                  {feedback.title}
                </div>
                <div className="text-ink-secondary text-[14px] leading-[22px]">
                  {feedback.answerLine && (
                    <>
                      Answer:{' '}
                      <strong className="font-medium text-ink">
                        {feedback.answerLine}
                      </strong>
                      <br />
                    </>
                  )}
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
                      <span className="text-ink-muted">{feedback.mutedNote}</span>
                    </>
                  )}
                </div>
              </div>
            )}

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
          </div>
        )
      )}
    </div>
  );
}
