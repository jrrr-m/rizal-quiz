// Unit test suite verifying normalization, grading, matching sets, storage migration, scope parsing, and validation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_ITEMS, MODULES, TOTAL_FIGURE_COUNT, TOTAL_ITEM_COUNT } from '../src/data/modules';
import { gradeAnswer } from '../src/lib/grading';
import { splitIntoSets } from '../src/lib/matching';
import { normalizeAnswer } from '../src/lib/normalization';
import {
  parseModuleScopeParam,
  serializeModuleScope,
  toggleModuleInScope,
} from '../src/lib/scope';
import { migrateStoredProgress } from '../src/lib/storage';
import { validateModules } from '../src/lib/validate-data';
import type { QuizModule } from '../src/types/quiz';

test('registered module dataset passes integrity validation', () => {
  const res = validateModules(MODULES);
  assert.equal(res.valid, true, res.errors.join('; '));
  assert.equal(TOTAL_ITEM_COUNT, ALL_ITEMS.length);
  assert.equal(TOTAL_FIGURE_COUNT, ALL_ITEMS.filter((it) => it.isFigure).length);
});

test('validateModules catches duplicate IDs, missing answers, and mismatched moduleId', () => {
  const badMod: QuizModule = {
    id: 99,
    code: 'M99',
    slug: 'm99-bad',
    shortTitle: 'Bad',
    title: 'Bad Module',
    description: 'Invalid test fixture',
    items: [
      {
        id: 'M1-01', // duplicate of M1
        moduleId: 98, // mismatch
        category: 'term',
        isFigure: true, // mismatch
        label: 'Test',
        clue: 'Test clue',
        answer: '', // missing
        aliases: [],
        explain: 'Test',
        matchLeft: 'Test',
        matchRight: 'Test',
      },
    ],
  };

  const res = validateModules([...MODULES, badMod]);
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('Duplicate item id')));
  assert.ok(res.errors.some((e) => e.includes('moduleId=98')));
  assert.ok(res.errors.some((e) => e.includes('mismatched isFigure')));
  assert.ok(res.errors.some((e) => e.includes('missing required non-empty field "answer"')));
});

test('normalizeAnswer handles diacritics, punctuation, ampersands, and honorifics', () => {
  assert.equal(normalizeAnswer('José P. Rizal'), 'jose p rizal');
  assert.equal(normalizeAnswer('Law & Order'), 'law and order');
  assert.equal(normalizeAnswer('Sen. Claro M. Recto', true), 'claro m recto');
  assert.equal(normalizeAnswer('Archbishop Rufino Santos', true), 'rufino santos');
  assert.equal(normalizeAnswer('Fr. José Burgos', true), 'jose burgos');
});

test('gradeAnswer evaluates exact, alias, fuzzy typo, and strict digit matches', () => {
  const recto = {
    answer: 'Senator Claro M. Recto',
    aliases: ['Claro M. Recto', 'Recto'],
  };
  assert.equal(gradeAnswer('claro m recto', recto).status, 'correct');
  assert.equal(gradeAnswer('Claro M. Recto', recto).status, 'correct');
  assert.equal(gradeAnswer('Claro Recto', recto).status, 'almost');
  assert.equal(gradeAnswer('Andres Bonifacio', recto).status, 'wrong');

  const gomburzaYear = {
    answer: '1872 Cavite Mutiny',
    aliases: ['Cavite Mutiny of 1872'],
  };
  assert.equal(gradeAnswer('1872 Cavite Mutiny', gomburzaYear).status, 'correct');
  assert.equal(gradeAnswer('1871 Cavite Mutiny', gomburzaYear).status, 'wrong');
});

test('splitIntoSets produces balanced sets of 8 to 10 items', () => {
  assert.deepEqual(splitIntoSets([]), []);
  assert.equal(splitIntoSets([1, 2, 3, 4, 5]).length, 1);
  assert.equal(splitIntoSets(Array.from({ length: 10 }, (_, i) => i)).length, 1);

  const sets25 = splitIntoSets(Array.from({ length: 25 }, (_, i) => i));
  assert.equal(sets25.length, 3);
  assert.deepEqual(sets25.map((s) => s.length), [9, 8, 8]);

  const setsAll = splitIntoSets(ALL_ITEMS);
  for (const s of setsAll) {
    assert.ok(s.length >= 8 && s.length <= 10, `Unexpected set length ${s.length}`);
  }
  assert.equal(
    setsAll.reduce((acc, s) => acc + s.length, 0),
    ALL_ITEMS.length
  );
});

test('migrateStoredProgress preserves v1 and v2 progress and unknown IDs', () => {
  const migrated = migrateStoredProgress(
    {
      animationsEnabled: false,
      idTested: ['M1-01', 'FUTURE-01'],
      matchTested: ['M2-01'],
      weakSpots: ['M3-01'],
    },
    {
      theme: 'dark',
    }
  );

  assert.equal(migrated.version, 2);
  assert.equal(migrated.theme, 'dark');
  assert.equal(migrated.animationsEnabled, false);
  assert.deepEqual(migrated.idTested, ['M1-01', 'FUTURE-01']);
  assert.deepEqual(migrated.matchTested, ['M2-01']);
  assert.deepEqual(migrated.weakSpots, ['M3-01']);
  assert.deepEqual(migrated.byModule.M1?.idTested, ['M1-01']);
  assert.deepEqual(migrated.byModule.M2?.matchTested, ['M2-01']);
  assert.deepEqual(migrated.byModule.M3?.weakSpots, ['M3-01']);

  const corrupted = migrateStoredProgress('not-an-object', null);
  assert.equal(corrupted.theme, null);
  assert.deepEqual(corrupted.idTested, []);
});

test('module scope helpers support single, combined, and all module selections', () => {
  assert.equal(parseModuleScopeParam(null), 'all');
  assert.equal(parseModuleScopeParam('all'), 'all');
  assert.deepEqual(parseModuleScopeParam('3,1,1'), [1, 3]);
  assert.equal(parseModuleScopeParam('1,2,3'), 'all');
  assert.equal(serializeModuleScope([3, 1]), '1,3');

  assert.deepEqual(toggleModuleInScope('all', 2), [2]);
  assert.equal(toggleModuleInScope([2], 2), 'all');
  assert.deepEqual(toggleModuleInScope([1], 3), [1, 3]);
  assert.equal(toggleModuleInScope([1, 3], 2), 'all');
});
