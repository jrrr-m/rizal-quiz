// Dynamic coverage and readiness calculations derived from the module registry and user progress.
import {
  ALL_FIGURES,
  ALL_ITEMS,
  MODULES,
  TOTAL_FIGURE_COUNT,
  TOTAL_ITEM_COUNT,
} from '@/data/modules';
import type { ProgressState, QuizCategory, QuizModule } from '@/types/quiz';

export interface ModuleCoverageRow {
  module: QuizModule;
  done: number;
  total: number;
  ratio: number;
}

export interface CoverageSummary {
  totalItems: number;
  anyTestedCount: number;
  anyTestedPct: number;
  anyTestedRatio: number;
  idTestedCount: number;
  idTestedPct: number;
  matchTestedCount: number;
  matchTestedPct: number;
  totalFigures: number;
  figuresBothCount: number;
  figuresBothPct: number;
  figuresBothRatio: number;
  weakSpotCount: number;
  moduleRows: ModuleCoverageRow[];
}

export function computeCoverageSummary(progress: ProgressState): CoverageSummary {
  const idSet = new Set(progress.idTested);
  const matchSet = new Set(progress.matchTested);
  const anySet = new Set<string>([...idSet, ...matchSet]);
  const weakSet = new Set(progress.weakSpots);

  const knownIdCount = ALL_ITEMS.filter((it) => idSet.has(it.id)).length;
  const knownMatchCount = ALL_ITEMS.filter((it) => matchSet.has(it.id)).length;
  const knownAnyCount = ALL_ITEMS.filter((it) => anySet.has(it.id)).length;
  const knownWeakCount = ALL_ITEMS.filter((it) => weakSet.has(it.id)).length;

  const figuresBothCount = ALL_FIGURES.filter(
    (fig) => idSet.has(fig.id) && matchSet.has(fig.id)
  ).length;

  const pct = (part: number, total: number): number =>
    total > 0 ? Math.round((part / total) * 100) : 0;

  const moduleRows: ModuleCoverageRow[] = MODULES.map((mod) => {
    const done = mod.items.filter((it) => anySet.has(it.id)).length;
    const total = mod.items.length;
    return {
      module: mod,
      done,
      total,
      ratio: total > 0 ? done / total : 0,
    };
  });

  return {
    totalItems: TOTAL_ITEM_COUNT,
    anyTestedCount: knownAnyCount,
    anyTestedPct: pct(knownAnyCount, TOTAL_ITEM_COUNT),
    anyTestedRatio: TOTAL_ITEM_COUNT > 0 ? knownAnyCount / TOTAL_ITEM_COUNT : 0,
    idTestedCount: knownIdCount,
    idTestedPct: pct(knownIdCount, TOTAL_ITEM_COUNT),
    matchTestedCount: knownMatchCount,
    matchTestedPct: pct(knownMatchCount, TOTAL_ITEM_COUNT),
    totalFigures: TOTAL_FIGURE_COUNT,
    figuresBothCount,
    figuresBothPct: pct(figuresBothCount, TOTAL_FIGURE_COUNT),
    figuresBothRatio:
      TOTAL_FIGURE_COUNT > 0 ? figuresBothCount / TOTAL_FIGURE_COUNT : 0,
    weakSpotCount: knownWeakCount,
    moduleRows,
  };
}

export function getCategoryLabel(
  category: QuizCategory,
  variant: 'long' | 'short' = 'long'
): string {
  if (variant === 'short') {
    if (category === 'person') return 'Person';
    if (category === 'law_event') return 'Law / Event';
    return 'Term';
  }
  if (category === 'person') return 'Person';
  if (category === 'law_event') return 'Law, event, or quote';
  return 'Term or concept';
}
