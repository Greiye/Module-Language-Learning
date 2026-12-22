import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { THRESHOLDS, crossedThresholds, pendingUnlock, nextThreshold,
  markUnlocked, normalizeUnlocks, unlockScene, registerUnlocked,
  createPairSession, currentPairStep, buildPairChoices, answerPair,
  pairDelta, applyPairMeter } from '../core/scenes.js';
import { DEFAULT_PACK, REGISTER_PAIRS } from '../core/lexicon.js';
import { validatePack, npcsFromPack } from '../core/content.js';
import { emptySave, serializeSave, deserializeSave, stateFromSave,
  createMemoryStorage } from '../core/save.js';

const NOW = Date.parse('2026-12-21T18:55:00.000Z');

test('threshold crossing fires once, in order, never repeats', () => {
  assert.deepEqual(crossedThresholds(24, 28, []), [25]);
  assert.deepEqual(crossedThresholds(24, 28, [25]), []); // already fired
  assert.deepEqual(crossedThresholds(0, 100, []), [25, 50, 75, 100]);
  assert.deepEqual(crossedThresholds(50, 48, []), []); // bonk downward: no fire
  assert.deepEqual(crossedThresholds(25, 25, []), []); // no movement
  assert.equal(pendingUnlock(24, []), null);
  assert.equal(pendingUnlock(25, []), 25);
  assert.equal(pendingUnlock(80, [25]), 50); // lowest unplayed first
  assert.equal(pendingUnlock(100, THRESHOLDS), null);
  assert.equal(nextThreshold(0), 25);
  assert.equal(nextThreshold(25), 50);
  assert.equal(nextThreshold(100), null);
  let u = markUnlocked({ afu: [], mom: [] }, 'afu', 25);
  u = markUnlocked(u, 'afu', 25); // idempotent
  assert.deepEqual(u, { afu: [25], mom: [] });
  assert.deepEqual(markUnlocked(u, 'afu', 30), u); // invalid threshold ignored
});

test('unlock persistence round-trip; old saves default empty', () => {
  const state = { mastery: { left: 1 }, affection: 52, approval: 25,
    vocab: ['猫'], questDone: false, hasFish: false,
    unlocks: { afu: [25, 50], mom: [25] } };
  const save = deserializeSave(serializeSave(state, NOW));
  assert.deepEqual(save.unlocks, { afu: [25, 50], mom: [25] });
  assert.deepEqual(stateFromSave(save).unlocks, { afu: [25, 50], mom: [25] });
  const mem = createMemoryStorage();
  mem.save(state, NOW);
  assert.deepEqual(mem.load().unlocks, { afu: [25, 50], mom: [25] });
  // Pre-v0.8 save: no unlocks field at all.
  const old = { ...emptySave(NOW), meters: { affection: 60, approval: 0 } };
  delete old.unlocks;
  const loaded = deserializeSave(JSON.stringify(old));
  assert.deepEqual(loaded.unlocks, { afu: [], mom: [] });
  assert.equal(pendingUnlock(loaded.meters.affection, loaded.unlocks.afu), 25);
  // Junk entries sanitized, structural corruption rejected.
  assert.deepEqual(normalizeUnlocks({ afu: [50, 25, 25, 30, 'x'], mom: 'no' }),
    { afu: [25, 50], mom: [] });
  assert.equal(deserializeSave(JSON.stringify({ ...emptySave(NOW), unlocks: 'x' })), null);
  assert.equal(deserializeSave(JSON.stringify(
    { ...emptySave(NOW), unlocks: { afu: 'x' } })), null);
});

test('content: 8 unlock scenes + 4 register pairs, json matches embedded', () => {
  const pack = JSON.parse(fs.readFileSync(
    new URL('../content/ja-tavern.json', import.meta.url), 'utf8'));
  assert.ok(validatePack(pack));
  assert.deepEqual(pack.registerPairs, DEFAULT_PACK.registerPairs);
  assert.deepEqual(pack.npcs.afu.unlocks, DEFAULT_PACK.npcs.afu.unlocks);
  assert.deepEqual(pack.npcs.mom.unlocks, DEFAULT_PACK.npcs.mom.unlocks);
  const npcs = npcsFromPack(pack);
  for (const kind of ['afu', 'mom']) {
    assert.deepEqual(npcs[kind].unlocks.map(s => s.threshold), THRESHOLDS);
    for (const scene of npcs[kind].unlocks) {
      assert.ok(scene.title && scene.lines.length >= 2);
      for (const [jp, gloss] of scene.lines) assert.ok(jp && gloss);
      assert.equal(unlockScene(npcs[kind], scene.threshold), scene);
    }
  }
  assert.equal(unlockScene(npcs.afu, 30), null);
  assert.equal(REGISTER_PAIRS.length, 4);
  assert.deepEqual(REGISTER_PAIRS.map(p => p.id),
    ['thanks', 'intrude', 'delicious', 'tomorrow']);
  for (const pair of REGISTER_PAIRS) {
    assert.ok(pair.meaning && pair.note);
    for (const reg of ['casual', 'respectful']) {
      const d = pair[reg];
      assert.ok(d.line && d.sub && d.correct && d.gloss && d.bonk);
      assert.notEqual(d.correct, d.bonk);
    }
    // The bonk of one register is the correct form of the other.
    assert.equal(pair.casual.bonk, pair.respectful.correct);
    assert.equal(pair.respectful.bonk, pair.casual.correct);
  }
});

test('register gate: both meters >= 8', () => {
  assert.equal(registerUnlocked(8, 8), true);
  assert.equal(registerUnlocked(100, 7), false);
  assert.equal(registerUnlocked(7, 100), false);
  assert.equal(registerUnlocked(0, 0), false);
});

test('pair session: casual then respectful per pair, correct path +2', () => {
  const session = createPairSession(REGISTER_PAIRS);
  const seen = [];
  while (!session.done) {
    const built = buildPairChoices(session, () => 0.5);
    seen.push(`${built.pair.id}:${built.register}:${built.npc}:${built.meter}`);
    assert.equal(built.choices.length, 4);
    assert.equal(built.choices.filter(c => c.kind === 'good').length, 1);
    assert.equal(built.choices.filter(c => c.kind === 'bonk').length, 1);
    assert.equal(built.choices.filter(c => c.kind === 'wrong').length, 2);
    const good = built.choices.find(c => c.kind === 'good');
    assert.equal(good.label, built.data.correct);
    const r = answerPair(session, 'good');
    assert.equal(r.delta, 2);
    assert.ok(r.note.length > 0);
  }
  assert.deepEqual(seen, [
    'thanks:casual:afu:affection', 'thanks:respectful:mom:approval',
    'intrude:casual:afu:affection', 'intrude:respectful:mom:approval',
    'delicious:casual:afu:affection', 'delicious:respectful:mom:approval',
    'tomorrow:casual:afu:affection', 'tomorrow:respectful:mom:approval',
  ]);
  assert.equal(currentPairStep(session), null);
  assert.equal(answerPair(session, 'good'), null); // done: no-op
});

test('pair session: bonk and wrong paths, rotation start', () => {
  assert.equal(pairDelta('good'), 2);
  assert.equal(pairDelta('bonk'), -2);
  assert.equal(pairDelta('wrong'), 0);
  assert.equal(applyPairMeter(99, 'good'), 100);
  assert.equal(applyPairMeter(1, 'bonk'), 0);
  const session = createPairSession(REGISTER_PAIRS, 2); // starts at delicious
  assert.equal(currentPairStep(session).pair.id, 'delicious');
  const bonk = answerPair(session, 'bonk');
  assert.equal(bonk.delta, -2);
  assert.equal(bonk.meter, 'affection');
  assert.equal(bonk.correct, 'おいしい！');
  const wrong = answerPair(session, 'wrong');
  assert.equal(wrong.delta, 0);
  assert.equal(wrong.meter, 'approval');
  assert.equal(currentPairStep(session).pair.id, 'tomorrow'); // advanced
  assert.equal(wrong.score, 0);
  assert.equal(wrong.total, 2);
});
