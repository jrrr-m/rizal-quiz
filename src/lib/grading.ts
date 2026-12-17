// Identification answer grading with alias matching, diacritic tolerance, and Levenshtein fuzzy matching.
import type { GradeResult, QuizItem } from '@/types/quiz';
import { extractDigits, normalizeAnswer } from './normalization';

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i]![0] = i;
  for (let j = 0; j <= n; j++) dp[0]![j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i]![j] = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost
      );
    }
  }
  return dp[m]![n]!;
}

export function gradeAnswer(
  userInput: string,
  item: Pick<QuizItem, 'answer' | 'aliases'>
): GradeResult {
  const raw = String(userInput || '').trim();
  if (!raw) return { status: 'wrong' };

  const candidates = [item.answer, ...(item.aliases || [])];
  const userNorm = normalizeAnswer(raw, false);
  const userNoHon = normalizeAnswer(raw, true);

  for (const cand of candidates) {
    const cNorm = normalizeAnswer(cand, false);
    const cNoHon = normalizeAnswer(cand, true);
    if (!cNorm) continue;
    if (userNorm === cNorm || (userNoHon && userNoHon === cNoHon)) {
      return { status: 'correct' };
    }
  }

  // Fuzzy spelling slip check: digits must match exactly so 1871 never matches 1872.
  const userDigits = extractDigits(userNorm);
  for (const cand of candidates) {
    const variants = [normalizeAnswer(cand, false), normalizeAnswer(cand, true)];
    const userForms = [userNorm, userNoHon];
    for (const cForm of variants) {
      if (!cForm || cForm.length < 5) continue;
      if (extractDigits(cForm) !== userDigits) continue;
      for (const uForm of userForms) {
        if (!uForm || uForm.length < 4) continue;
        const maxLen = Math.max(cForm.length, uForm.length);
        const maxDist = maxLen <= 7 ? 1 : maxLen <= 14 ? 2 : 3;
        const dist = levenshtein(uForm, cForm);
        const sim = 1 - dist / maxLen;
        if (dist > 0 && dist <= maxDist && sim >= 0.8) {
          return { status: 'almost' };
        }
      }
    }
  }

  return { status: 'wrong' };
}
