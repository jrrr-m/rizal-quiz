// URL search parameter parsing, serialization, and multi-module scope toggling helpers.
import { MODULE_BY_ID, MODULES } from '@/data/modules';
import type { MatchFilterType, QuizSource } from '@/types/quiz';

export type ModuleScope = number[] | 'all';

export function parseModuleScopeParam(param: string | null): ModuleScope {
  if (!param || param === 'all') return 'all';
  const ids = param
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((num) => Number.isInteger(num) && Boolean(MODULE_BY_ID[num]));

  const uniqueSorted = [...new Set(ids)].sort((a, b) => a - b);
  if (uniqueSorted.length === 0 || uniqueSorted.length >= MODULES.length) {
    return 'all';
  }
  return uniqueSorted;
}

export function serializeModuleScope(scope: ModuleScope): string {
  if (scope === 'all' || scope.length === 0 || scope.length >= MODULES.length) {
    return 'all';
  }
  return [...new Set(scope)].sort((a, b) => a - b).join(',');
}

export function toggleModuleInScope(
  current: ModuleScope,
  moduleId: number
): ModuleScope {
  if (!MODULE_BY_ID[moduleId]) return current;

  if (current === 'all') {
    return MODULES.length <= 1 ? 'all' : [moduleId];
  }

  const nextSet = new Set(current);
  if (nextSet.has(moduleId)) {
    nextSet.delete(moduleId);
  } else {
    nextSet.add(moduleId);
  }

  if (nextSet.size === 0 || nextSet.size >= MODULES.length) {
    return 'all';
  }

  return [...nextSet].sort((a, b) => a - b);
}

export function isModuleSelected(scope: ModuleScope, moduleId: number): boolean {
  if (scope === 'all') return false;
  return scope.includes(moduleId);
}

export function parseMatchTypeParam(param: string | null): MatchFilterType {
  if (param === 'term' || param === 'person' || param === 'law_event') {
    return param;
  }
  return 'all';
}

export function parseQuizSourceParam(param: string | null): QuizSource {
  if (
    param === 'weak' ||
    param === 'untested' ||
    param === 'id_missing' ||
    param === 'match_missing'
  ) {
    return param;
  }
  return 'scope';
}

export function buildQuizHref(
  route: '/identification' | '/matching' | '/weak-spots' | '/flashcards',
  options?: {
    modules?: ModuleScope;
    type?: MatchFilterType;
    source?: QuizSource;
  }
): string {
  const params = new URLSearchParams();
  if (options?.modules && options.modules !== 'all') {
    params.set('modules', serializeModuleScope(options.modules));
  }
  if (options?.type && options.type !== 'all') {
    params.set('type', options.type);
  }
  if (options?.source && options.source !== 'scope') {
    params.set('source', options.source);
  }
  const qs = params.toString();
  return qs ? `${route}?${qs}` : route;
}
