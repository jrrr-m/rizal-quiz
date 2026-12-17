// Central module registry that auto-collects every registered module and derives all totals and selectors dynamically.
import type { MatchFilterType, QuizItem, QuizModule } from '@/types/quiz';
import { m1RizalLaw } from './m1-rizal-law';
import { m2TheoryOfNationalism } from './m2-theory-of-nationalism';
import { m3RootsOfFervor } from './m3-roots-of-fervor';

/**
 * Register quiz modules here.
 * Adding a new module only requires creating a file in src/data/modules/ and adding it to this array.
 */
export const MODULES: readonly QuizModule[] = [
  m1RizalLaw,
  m2TheoryOfNationalism,
  m3RootsOfFervor,
];

export const ALL_ITEMS: readonly QuizItem[] = MODULES.flatMap((mod) => mod.items);

export const ALL_FIGURES: readonly QuizItem[] = ALL_ITEMS.filter((item) => item.isFigure);

export const TOTAL_ITEM_COUNT: number = ALL_ITEMS.length;

export const TOTAL_FIGURE_COUNT: number = ALL_FIGURES.length;

export const ITEM_BY_ID: Readonly<Record<string, QuizItem>> = Object.fromEntries(
  ALL_ITEMS.map((item) => [item.id, item])
);

export const MODULE_BY_ID: Readonly<Record<number, QuizModule>> = Object.fromEntries(
  MODULES.map((mod) => [mod.id, mod])
);

export const MODULE_BY_CODE: Readonly<Record<string, QuizModule>> = Object.fromEntries(
  MODULES.map((mod) => [mod.code, mod])
);

/**
 * Formats a human-readable range or list of module numbers, e.g. "Modules 1–3" or "Module 1".
 */
export function getModuleRangeLabel(modules: readonly QuizModule[] = MODULES): string {
  if (modules.length === 0) return 'No modules';
  const sorted = [...modules].sort((a, b) => a.id - b.id);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (!first || !last) return 'No modules';
  if (sorted.length === 1) return `Module ${first.id}`;

  const isContiguous = sorted.every((mod, idx) => idx === 0 || mod.id === sorted[idx - 1]!.id + 1);
  if (isContiguous) {
    return `Modules ${first.id}–${last.id}`;
  }
  return `Modules ${sorted.map((mod) => mod.id).join(', ')}`;
}

/**
 * Formats a prose list of module titles, e.g. "Rizal Law, Theory of Nationalism, and Roots of Fervor".
 */
export function getModuleNamesSummary(modules: readonly QuizModule[] = MODULES): string {
  const names = modules.map((mod) => mod.title);
  if (names.length === 0) return 'your registered modules';
  if (names.length === 1) return names[0]!;
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
}

/**
 * Filters items by selected module IDs ('all' or an array of module IDs) and optional category.
 */
export function getFilteredItems(
  moduleIds: readonly number[] | 'all',
  category: MatchFilterType = 'all'
): QuizItem[] {
  const allowedSet = moduleIds === 'all' ? null : new Set(moduleIds);
  return ALL_ITEMS.filter((item) => {
    const modOk = allowedSet === null || allowedSet.has(item.moduleId);
    const catOk = category === 'all' || item.category === category;
    return modOk && catOk;
  });
}

/**
 * Formats a label describing the currently selected module scope.
 */
export function formatScopeLabel(moduleIds: readonly number[] | 'all'): string {
  if (moduleIds === 'all' || moduleIds.length === 0 || moduleIds.length >= MODULES.length) {
    if (MODULES.length <= 1) {
      const only = MODULES[0];
      return only ? `All modules (${only.id})` : 'All modules';
    }
    const sorted = [...MODULES].sort((a, b) => a.id - b.id);
    const first = sorted[0]!;
    const last = sorted[sorted.length - 1]!;
    const isContiguous = sorted.every((mod, idx) => idx === 0 || mod.id === sorted[idx - 1]!.id + 1);
    return isContiguous
      ? `All modules (${first.id}–${last.id})`
      : `All modules (${sorted.map((m) => m.id).join(', ')})`;
  }
  const sortedIds = [...new Set(moduleIds)].sort((a, b) => a - b);
  if (sortedIds.length === 1) {
    const mod = MODULE_BY_ID[sortedIds[0]!];
    return mod ? `Module ${mod.id}: ${mod.shortTitle}` : `Module ${sortedIds[0]}`;
  }
  if (sortedIds.length === 2) {
    return `Modules ${sortedIds[0]} & ${sortedIds[1]}`;
  }
  return `Modules ${sortedIds.join(', ')}`;
}
