// Answer normalization utilities for diacritic stripping, punctuation cleanup, and honorific removal.

export const HONORIFIC_PREFIXES: readonly string[] = [
  'senator',
  'sen',
  'president',
  'pres',
  'governor general',
  'gov gen',
  'governor',
  'gov',
  'father',
  'fr',
  'padre',
  'archbishop',
  'monsignor',
  'msgr',
  'sergeant',
  'sgt',
  'general',
  'gen',
  'dr',
  'don',
  'dona',
];

export function stripDiacritics(str: string): string {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function normalizeAnswer(str: string, stripHonorifics = false): string {
  let s = stripDiacritics(str).toLowerCase();
  s = s.replace(/&/g, ' and ');
  s = s.replace(/[^a-z0-9\s]/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();

  if (stripHonorifics) {
    let changed = true;
    while (changed) {
      changed = false;
      for (const prefix of HONORIFIC_PREFIXES) {
        if (s.startsWith(prefix + ' ')) {
          s = s.slice(prefix.length + 1).trim();
          changed = true;
          break;
        }
      }
    }
  }
  return s;
}

export function extractDigits(str: string): string {
  return (String(str || '').match(/\d+/g) || []).join('-');
}
