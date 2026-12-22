import test from 'node:test';
import assert from 'node:assert/strict';
import { SAVE_FORMAT_VERSION, SAVE_KEY, emptySave, createSave, serializeSave,
  deserializeSave, validateSave, migrateSave, stateFromSave,
  createMemoryStorage, createLocalStorageAdapter, createAutosaver }
  from '../core/save.js';

const NOW = Date.parse('2026-12-21T18:30:00.000Z');
const gameState = () => ({
  mastery: { left: 3, right: 1, up: 0, down: 5 },
  affection: 24, approval: 40,
  vocab: new Set(['猫', '魚', '水']),
  questDone: true, hasFish: true,
});

test('round-trip: game state -> json -> save -> game state', () => {
  const json = serializeSave(gameState(), NOW);
  const save = deserializeSave(json);
  assert.equal(save.saveFormatVersion, SAVE_FORMAT_VERSION);
  assert.deepEqual(save.mastery, { left: 3, right: 1, up: 0, down: 5 });
  assert.deepEqual(save.meters, { affection: 24, approval: 40 });
  assert.deepEqual(save.vocab, ['猫', '魚', '水']);
  assert.equal(save.questDone, true);
  assert.equal(save.hasFish, true);
  assert.equal(save.updatedAt, '2026-12-21T18:30:00.000Z');
  const restored = stateFromSave(save);
  assert.equal(restored.affection, 24);
  assert.equal(restored.approval, 40);
  assert.ok(restored.vocab instanceof Set);
  assert.ok(restored.vocab.has('魚'));
  assert.equal(restored.questDone, true);
  // Re-serializing a save object is stable.
  assert.deepEqual(deserializeSave(serializeSave(save, NOW)), save);
});

test('version field present; empty save is valid', () => {
  const save = emptySave(NOW);
  assert.equal(save.saveFormatVersion, 1);
  assert.ok(validateSave(save));
  assert.deepEqual(deserializeSave(JSON.stringify(save)), save);
});

test('corrupt saves rejected, never throw', () => {
  for (const bad of [
    'not json', '', '{"saveFormatVersion":1', 'null', '42', '"str"', '[]',
    null, undefined, 42, [],
    { saveFormatVersion: 1 }, // missing fields
    { ...emptySave(NOW), mastery: 'left' },
    { ...emptySave(NOW), mastery: { left: 'three' } },
    { ...emptySave(NOW), mastery: { left: -1 } },
    { ...emptySave(NOW), meters: { affection: 'high', approval: 0 } },
    { ...emptySave(NOW), vocab: '猫' },
    { ...emptySave(NOW), vocab: [42] },
    { ...emptySave(NOW), questDone: 'yes' },
    { ...emptySave(NOW), saveFormatVersion: 99 }, // from the future
  ]) assert.equal(deserializeSave(bad), null, JSON.stringify(bad));
});

test('meter clamping and mastery normalization', () => {
  const save = createSave({ mastery: { left: 2.9, right: -3, up: NaN },
    affection: 250, approval: -10, vocab: ['猫', '猫', 7] }, NOW);
  assert.deepEqual(save.meters, { affection: 100, approval: 0 });
  assert.deepEqual(save.mastery, { left: 2, right: 0 });
  assert.deepEqual(save.vocab, ['猫']);
  const loaded = deserializeSave(JSON.stringify(
    { ...emptySave(NOW), meters: { affection: 999, approval: -5 } }));
  assert.deepEqual(loaded.meters, { affection: 100, approval: 0 });
});

test('migration stub: unversioned v0 flat save upgrades to v1', () => {
  const legacy = { mastery: { left: 2 }, affection: 12, approval: 8,
    vocab: ['猫'], questDone: false, hasFish: false };
  const save = deserializeSave(JSON.stringify(legacy));
  assert.equal(save.saveFormatVersion, 1);
  assert.deepEqual(save.meters, { affection: 12, approval: 8 });
  assert.equal(migrateSave({ saveFormatVersion: 2 }), null);
  assert.equal(migrateSave('nope'), null);
});

test('storage adapters: memory + localStorage-shaped, clear works', () => {
  const mem = createMemoryStorage();
  assert.equal(mem.load(), null);
  mem.save(gameState(), NOW);
  assert.equal(mem.load().meters.affection, 24);
  mem.clear();
  assert.equal(mem.load(), null);

  const backing = new Map();
  const fakeLocal = {
    getItem: k => backing.get(k) ?? null,
    setItem: (k, v) => backing.set(k, String(v)),
    removeItem: k => backing.delete(k),
  };
  const ls = createLocalStorageAdapter(fakeLocal);
  ls.save(gameState(), NOW);
  assert.ok(backing.has(SAVE_KEY));
  assert.equal(ls.load().vocab.length, 3);
  backing.set(SAVE_KEY, 'corrupt{{{');
  assert.equal(ls.load(), null);
  ls.clear();
  assert.equal(backing.has(SAVE_KEY), false);
});

test('autosaver debounces, flush writes latest state', async () => {
  const mem = createMemoryStorage();
  let state = gameState();
  const saver = createAutosaver(mem, () => state, 20);
  saver.schedule();
  state = { ...gameState(), affection: 88 };
  saver.schedule(); // resets timer, latest state wins
  assert.equal(mem.load(), null);
  await new Promise(r => setTimeout(r, 60));
  assert.equal(mem.load().meters.affection, 88);
  state = { ...gameState(), affection: 4 };
  saver.schedule();
  saver.flush();
  assert.equal(mem.load().meters.affection, 4);
  assert.equal(saver.pending, false);
});
