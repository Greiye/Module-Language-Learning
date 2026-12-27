import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  HIRAGANA_ROWS, BASIC_KANA, DAKUTEN_KANA, COMBO_KANA, ALL_KANA,
  CONFUSABLE_PAIRS, confusablePartner, kanaInfo, kanaId, kanaProgress,
  kanaUnlocked, romajiOpacity, romajiVisible, nextNewKana,
  buildKanaChoices, wordsForKana, buildLesson, buildConfusableDrill,
  comboStrokes, strokesForKana, createStrokeSet, loadStrokeSet,
  createSave, deserializeSave, stateFromSave, recordReview, Grade,
} from '../core/index.js';

const rng = () => 0.42;

test('46 basic in row order, dakuten 25, combos 33, no dup kana', () => {
  assert.equal(BASIC_KANA.length, 46);
  assert.equal(DAKUTEN_KANA.length, 25);
  assert.equal(COMBO_KANA.length, 33);
  assert.equal(new Set(ALL_KANA.map(k => k.kana)).size, ALL_KANA.length);
  assert.deepEqual(HIRAGANA_ROWS.map(r => r.name),
    ['あ','か','さ','た','な','は','ま','や','ら','わ']);
  assert.equal(BASIC_KANA[0].kana, 'あ');
  assert.equal(BASIC_KANA.at(-1).kana, 'ん');
  assert.equal(kanaInfo('し').romaji, 'shi');
  assert.equal(kanaInfo('ふ').romaji, 'fu');
  assert.equal(kanaInfo('を').romaji, 'wo');
  assert.equal(kanaInfo('しゃ').romaji, 'sha');
  assert.equal(kanaInfo('じゃ').romaji, 'ja');
});

test('confusable pairs are the four classic look-alikes', () => {
  assert.deepEqual(CONFUSABLE_PAIRS,
    [['ぬ','め'],['れ','わ'],['は','ほ'],['る','ろ']]);
  assert.equal(confusablePartner('ぬ'), 'め');
  assert.equal(confusablePartner('ろ'), 'る');
  assert.equal(confusablePartner('あ'), null);
});

test('dakuten/combos locked until all 46 introduced; katakana 90% gate', () => {
  const seen45 = BASIC_KANA.slice(0, 45).map(k => k.kana);
  assert.equal(kanaProgress({}, seen45).dakutenUnlocked, false);
  assert.equal(kanaUnlocked(kanaInfo('が'), {}, seen45), false);
  const seen46 = BASIC_KANA.map(k => k.kana);
  const p = kanaProgress({}, seen46);
  assert.equal(p.basicComplete, true);
  assert.equal(p.dakutenUnlocked, true);
  assert.equal(p.combosUnlocked, true);
  assert.equal(p.katakanaReady, false);
  const mastery = {};
  BASIC_KANA.slice(0, 41).forEach(k => mastery[kanaId(k.kana)] = 3);
  assert.equal(kanaProgress(mastery, seen46).katakanaReady, false); // 41/46 < 90%
  mastery[kanaId(BASIC_KANA[41].kana)] = 3;
  assert.equal(kanaProgress(mastery, seen46).katakanaReady, true);  // 42/46 >= 90%
});

test('romaji fades by mastery', () => {
  assert.equal(romajiOpacity(0), 1);
  assert.equal(romajiOpacity(1), 0.35);
  assert.equal(romajiOpacity(2), 0);
  assert.equal(romajiVisible(5), false);
});

test('next lesson is 5 new in order, then dakuten after basic', () => {
  assert.deepEqual(nextNewKana({}, []).map(k => k.kana),
    ['あ','い','う','え','お']);
  assert.deepEqual(nextNewKana({}, ['あ','い','う','え','お']).map(k => k.kana),
    ['か','き','く','け','こ']);
  const seen46 = BASIC_KANA.map(k => k.kana);
  assert.deepEqual(nextNewKana({}, seen46).map(k => k.kana),
    ['が','ぎ','ぐ','げ','ご']);
});

test('recall choices include target + confusable partner, 4 unique', () => {
  const opts = buildKanaChoices('ぬ', ['な','に','ぬ','ね','の','ま','み','む','め'], rng);
  assert.equal(opts.length, 4);
  assert.equal(new Set(opts).size, 4);
  assert.ok(opts.includes('ぬ') && opts.includes('め'));
});

test('word reading only uses introduced kana', () => {
  const early = wordsForKana(['あ','い','う','え','お'], [], 6, rng);
  assert.ok(early.length >= 1);
  for (const w of early)
    assert.ok([...w.reading].every(c => 'あいうえおー'.includes(c)), w.reading);
  const later = wordsForKana(BASIC_KANA.map(k => k.kana),
    [{ word: '駅', reading: 'えき', romaji: 'eki', meanings: ['station'] },
     { word: '学校', reading: 'がっこう', romaji: 'gakkou', meanings: ['school'] }],
    50, rng);
  assert.ok(later.some(w => w.reading === 'えき' && w.gloss === 'station'));
  assert.ok(!later.some(w => w.reading === 'がっこう')); // が/っ not introduced
});

test('lesson steps: intro+trace x5, recall x5, words; confusable when met', () => {
  const lesson = buildLesson({}, [], [], { rng });
  assert.deepEqual(lesson.targets, ['あ','い','う','え','お']);
  assert.equal(lesson.steps.filter(s => s.type === 'intro').length, 5);
  assert.equal(lesson.steps.filter(s => s.type === 'trace').length, 5);
  assert.equal(lesson.steps.filter(s => s.type === 'recall').length, 5);
  assert.ok(lesson.steps.filter(s => s.type === 'word').length >= 1);
  // は row lesson after earlier rows seen: は/ほ pair drilled both ways.
  const seenBeforeHa = BASIC_KANA.slice(0, 25).map(k => k.kana);
  const ha = buildLesson({}, seenBeforeHa, [], { rng });
  assert.deepEqual(ha.targets, ['は','ひ','ふ','へ','ほ']);
  const conf = ha.steps.filter(s => s.type === 'confusable');
  assert.equal(conf.length, 2);
  assert.deepEqual(conf.map(s => s.kana).sort(), ['は','ほ']);
});

test('confusable drill only for introduced pairs', () => {
  assert.equal(buildConfusableDrill([], rng).length, 0);
  const steps = buildConfusableDrill(['ぬ','め','る','ろ'], rng);
  assert.equal(steps.length, 4);
});

test('KanjiVG hiragana data: 75 kana, normalized strokes, combo compose', async () => {
  const raw = JSON.parse(readFileSync(
    new URL('../data/kanjivg/hiragana.json', import.meta.url), 'utf8'));
  assert.match(raw._meta.license, /CC BY-SA 3\.0/);
  assert.equal(Object.keys(raw.kana).length, 75);
  for (const k of [...BASIC_KANA, ...DAKUTEN_KANA])
    assert.ok(Array.isArray(raw.kana[k.kana]), k.kana);
  for (const strokes of Object.values(raw.kana))
    for (const stroke of strokes)
      for (const [x, y] of stroke)
        assert.ok(x >= -0.05 && x <= 1.05 && y >= -0.05 && y <= 1.05);
  const set = createStrokeSet(raw.kana);
  assert.ok(strokesForKana('あ', set).length >= 3);
  const combo = strokesForKana('きゃ', set);
  assert.equal(combo.length,
    raw.kana['き'].length + raw.kana['ゃ'].length);
  assert.equal(comboStrokes(null, raw.kana['ゃ']), null);
  // loader accepts the kana-keyed file shape
  const loaded = await loadStrokeSet('x', async () => ({
    ok: true, json: async () => raw,
  }));
  assert.equal(loaded.size, 75);
});

test('save: hiraganaSeen + kana mastery/cards roundtrip, old saves default', () => {
  const cards = {};
  recordReview(cards, 'kana:あ', Grade.Good, 1000);
  const save = createSave({
    mastery: { 'kana:あ': 2 }, cards, hiraganaSeen: new Set(['あ','い']),
  });
  assert.deepEqual(save.hiraganaSeen.sort(), ['あ','い']);
  const back = stateFromSave(JSON.stringify(save));
  assert.ok(back.hiraganaSeen.has('あ'));
  assert.equal(back.mastery['kana:あ'], 2);
  assert.ok(back.cards['kana:あ']);
  const old = deserializeSave(JSON.stringify({
    saveFormatVersion: 1, mastery: {}, meters: { affection: 0, approval: 0 },
    vocab: [], questDone: false, hasFish: false,
    updatedAt: new Date(0).toISOString(),
  }));
  assert.deepEqual(old.hiraganaSeen, []);
});
