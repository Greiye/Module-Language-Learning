import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_PACK, PATRONS, validatePatrons, patronsFromPack, patronReward,
  buildChoices, CELLAR_VOCAB_NEED, CELLAR_ROUNDS, canEnterCellar,
  createCellarRun, recordCellarRound, cellarReward,
  createSave, deserializeSave, stateFromSave, validatePack }
  from '../core/index.js';

test('patron content shape: 3 patrons, 6 phrases, distinct registers', () => {
  assert.equal(validatePatrons(PATRONS), true);
  assert.equal(PATRONS.length, 3);
  assert.deepEqual(PATRONS.map(p => p.id), ['drunk', 'traveler', 'regular']);
  for (const p of PATRONS) assert.equal(p.phrases.length, 6);
  assert.equal(new Set(PATRONS.map(p => p.register)).size, 3);
  assert.equal(validatePatrons([{ id: 'x' }]), false);
  assert.equal(validatePatrons(undefined), false);
});

test('embedded patrons match content/ja-tavern.json; pack validates', () => {
  const pack = JSON.parse(readFileSync(new URL('../content/ja-tavern.json', import.meta.url)));
  assert.deepEqual(pack.patrons, DEFAULT_PACK.patrons);
  assert.equal(validatePack(pack), true);
  assert.equal(validatePack({ ...pack, patrons: [{ id: 'bad' }] }), false);
  const older = { ...pack }; delete older.patrons;
  assert.equal(validatePack(older), true); // older packs still load
});

test('patron dialogue reuses buildChoices; reward teaches word once', () => {
  const patrons = patronsFromPack(DEFAULT_PACK);
  for (const patron of patrons) {
    const built = buildChoices({ phrases: patron.data }, 0);
    assert.equal(built.choices.length, 4);
    assert.equal(built.choices.filter(c => c.kind === 'good').length, 1);
    assert.equal(built.choices.filter(c => c.kind === 'bonk').length, 1);
  }
  const state = { vocab: new Set(), mastery: {} };
  assert.equal(patronReward(state, patrons[0]), true);
  assert.equal(patronReward(state, patrons[0]), false);
  assert.ok(state.vocab.has('乾杯'));
  assert.equal(state.mastery['patron:drunk'], 2);
});

test('cellar gate at 6 vocab', () => {
  assert.equal(CELLAR_VOCAB_NEED, 6);
  assert.equal(canEnterCellar(5), false);
  assert.equal(canEnterCellar(6), true);
  assert.equal(canEnterCellar(20), true);
});

test('cellar run: wrong repeats, 3 correct clears, reward idempotent', () => {
  const run = createCellarRun();
  recordCellarRound(run, false);
  assert.equal(run.clearedRounds, 0);
  assert.equal(run.done, false);
  for (let i = 0; i < CELLAR_ROUNDS - 1; i++) recordCellarRound(run, true);
  assert.equal(run.done, false);
  recordCellarRound(run, true);
  assert.equal(run.done, true);
  assert.equal(run.cleared, true);
  recordCellarRound(run, true); // no-op after done
  assert.equal(run.clearedRounds, CELLAR_ROUNDS);

  const state = { vocab: new Set(), mastery: {}, cellarCleared: false };
  assert.equal(cellarReward(state), true);
  assert.ok(state.vocab.has('地下'));
  assert.equal(state.cellarCleared, true);
  assert.equal(cellarReward(state), false);
  assert.equal(state.mastery.cellar, 1); // stamp counted once
});

test('cellarCleared persists in save v1; old saves default false', () => {
  const save = createSave({ vocab: new Set(['地下']), cellarCleared: true });
  assert.equal(save.cellarCleared, true);
  const restored = stateFromSave(deserializeSave(JSON.stringify(save)));
  assert.equal(restored.cellarCleared, true);
  assert.ok(restored.vocab.has('地下'));

  const old = { ...save }; delete old.cellarCleared;
  assert.equal(stateFromSave(deserializeSave(JSON.stringify(old))).cellarCleared, false);
  const junk = { ...save, cellarCleared: 'yes' };
  assert.equal(deserializeSave(JSON.stringify(junk)), null);
});
