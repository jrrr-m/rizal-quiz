// Shared strict TypeScript types for quiz items, modules, grading, matching, and progress state.

export type QuizCategory = 'term' | 'person' | 'law_event';

export type MatchFilterType = 'all' | QuizCategory;

export type ThemeMode = 'light' | 'dark';

export interface QuizItem {
  id: string;
  moduleId: number;
  category: QuizCategory;
  isFigure: boolean;
  label: string;
  clue: string;
  answer: string;
  aliases: readonly string[];
  explain: string;
  matchLeft: string;
  matchRight: string;
}

export interface QuizModule {
  id: number;
  code: string;
  slug: string;
  shortTitle: string;
  title: string;
  description: string;
  items: readonly QuizItem[];
}

export interface ModuleProgressSlice {
  idTested: string[];
  matchTested: string[];
  weakSpots: string[];
}

export interface ProgressState {
  version: 2;
  theme: ThemeMode | null;
  animationsEnabled?: boolean | null;
  idTested: string[];
  matchTested: string[];
  weakSpots: string[];
  byModule: Record<string, ModuleProgressSlice>;
}

export type GradeStatus = 'correct' | 'almost' | 'wrong';

export interface GradeResult {
  status: GradeStatus;
}

export interface MissedIdRecord {
  item: QuizItem;
  userAnswer: string;
}

export interface WrongMatchPair {
  guessedCard: QuizItem;
  targetSlot: QuizItem;
}

export type CoverageStatusFilter =
  | 'all'
  | 'untested'
  | 'id_missing'
  | 'match_missing'
  | 'people_both'
  | 'weak';

export type QuizSource =
  | 'scope'
  | 'weak'
  | 'untested'
  | 'id_missing'
  | 'match_missing';
