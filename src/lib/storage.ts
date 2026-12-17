// Client-side localStorage persistence and backward-compatible migration for progress and theme.
import { ITEM_BY_ID, MODULE_BY_ID } from '@/data/modules';
import type { ModuleProgressSlice, ProgressState, ThemeMode } from '@/types/quiz';

export const STORAGE_KEY = 'rizal_socs005_m1_m3_v2';
export const LEGACY_STORAGE_KEY = 'rizal_socs005_m1_m3_v1';

interface RawProgressShape {
  theme?: unknown;
  animationsEnabled?: unknown;
  idTested?: unknown;
  matchTested?: unknown;
  weakSpots?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function uniqueStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of value) {
    if (typeof entry === 'string' && entry.length > 0 && !seen.has(entry)) {
      seen.add(entry);
      out.push(entry);
    }
  }
  return out;
}

/**
 * Indexes progress item IDs by module code so per-module progress stays clean and isolated
 * while preserving any IDs from future or temporarily unregistered modules in the top-level arrays.
 */
export function buildByModuleIndex(
  idTested: readonly string[],
  matchTested: readonly string[],
  weakSpots: readonly string[]
): Record<string, ModuleProgressSlice> {
  const byModule: Record<string, ModuleProgressSlice> = {};

  const ensureSlice = (code: string): ModuleProgressSlice => {
    if (!byModule[code]) {
      byModule[code] = { idTested: [], matchTested: [], weakSpots: [] };
    }
    return byModule[code]!;
  };

  for (const id of idTested) {
    const item = ITEM_BY_ID[id];
    const mod = item ? MODULE_BY_ID[item.moduleId] : undefined;
    if (mod) ensureSlice(mod.code).idTested.push(id);
  }
  for (const id of matchTested) {
    const item = ITEM_BY_ID[id];
    const mod = item ? MODULE_BY_ID[item.moduleId] : undefined;
    if (mod) ensureSlice(mod.code).matchTested.push(id);
  }
  for (const id of weakSpots) {
    const item = ITEM_BY_ID[id];
    const mod = item ? MODULE_BY_ID[item.moduleId] : undefined;
    if (mod) ensureSlice(mod.code).weakSpots.push(id);
  }

  return byModule;
}

export function createEmptyProgress(
  theme: ThemeMode | null = null,
  animationsEnabled: boolean | null = null
): ProgressState {
  return {
    version: 2,
    theme,
    animationsEnabled,
    idTested: [],
    matchTested: [],
    weakSpots: [],
    byModule: {},
  };
}

/**
 * Migrates v1 or legacy v2 localStorage payloads into the structured ProgressState shape
 * without dropping or resetting existing item progress.
 */
export function migrateStoredProgress(
  rawV2: unknown,
  rawV1?: unknown
): ProgressState {
  const v2Obj: RawProgressShape = isRecord(rawV2) ? rawV2 : {};
  const v1Obj: RawProgressShape = isRecord(rawV1) ? rawV1 : {};

  let theme: ThemeMode | null = null;
  if (v2Obj.theme === 'dark' || v2Obj.theme === 'light') {
    theme = v2Obj.theme;
  } else if (v1Obj.theme === 'dark' || v1Obj.theme === 'light') {
    theme = v1Obj.theme;
  }

  let animationsEnabled: boolean | null = null;
  if (typeof v2Obj.animationsEnabled === 'boolean') {
    animationsEnabled = v2Obj.animationsEnabled;
  }

  const rawId = Array.isArray(v2Obj.idTested) ? v2Obj.idTested : v1Obj.idTested;
  const rawMatch = Array.isArray(v2Obj.matchTested) ? v2Obj.matchTested : v1Obj.matchTested;
  const rawWeak = Array.isArray(v2Obj.weakSpots) ? v2Obj.weakSpots : v1Obj.weakSpots;

  const idTested = uniqueStringArray(rawId);
  const matchTested = uniqueStringArray(rawMatch);
  const weakSpots = uniqueStringArray(rawWeak);

  return {
    version: 2,
    theme,
    animationsEnabled,
    idTested,
    matchTested,
    weakSpots,
    byModule: buildByModuleIndex(idTested, matchTested, weakSpots),
  };
}

export function loadProgressFromStorage(): ProgressState {
  if (typeof window === 'undefined') {
    return createEmptyProgress();
  }
  try {
    const rawV2Str = window.localStorage.getItem(STORAGE_KEY);
    const rawV1Str = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    const rawV2: unknown = rawV2Str ? JSON.parse(rawV2Str) : null;
    const rawV1: unknown = rawV1Str ? JSON.parse(rawV1Str) : null;
    return migrateStoredProgress(rawV2, rawV1);
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgressToStorage(progress: ProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: ProgressState = {
      ...progress,
      version: 2,
      byModule: buildByModuleIndex(
        progress.idTested,
        progress.matchTested,
        progress.weakSpots
      ),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-browsing errors silently.
  }
}

export function resolveEffectiveTheme(savedTheme: ThemeMode | null): ThemeMode {
  if (savedTheme === 'dark' || savedTheme === 'light') {
    return savedTheme;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}
