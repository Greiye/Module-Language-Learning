import test from 'node:test';
import assert from 'node:assert/strict';
import { createMastery, recordSuccess, scaffoldText, ghostLevel, dodgeWindowMs, nextIntervalDays }
  from '../core/mastery.js';
import { buildChoices, meterDelta, applyMeter } from '../core/dialogue.js';
import { validatePack, loadContentPack, npcsFromPack } from '../core/content.js';
import { DEFAULT_PACK, DIRECTIONS, VOCAB } from '../core/lexicon.js';
import fs from 'node:fs';

test('mastery counters and scaffold fading',()=>{
  const m=createMastery(['left']); const d=DIRECTIONS[0];
  assert.equal(scaffoldText(d,m),'左（ひだり · hidari）！');
  recordSuccess(m,'left'); recordSuccess(m,'left');
  assert.equal(scaffoldText(d,m),'左（ひだり）！');
  recordSuccess(m,'left'); recordSuccess(m,'left');
  assert.equal(scaffoldText(d,m),'左！');
  assert.equal(ghostLevel(m,'left'),1);
  recordSuccess(m,'left'); assert.equal(ghostLevel(m,'left'),0);
});
test('dodge window shrinks, repeat slower, SRS intervals expand',()=>{
  const m={left:0}; assert.equal(dodgeWindowMs(m,'left'),4200);
  m.left=4; assert.equal(dodgeWindowMs(m,'left'),2400);
  assert.equal(dodgeWindowMs(m,'left',true),5200);
  assert.ok(nextIntervalDays({left:3},'left')>nextIntervalDays({left:1},'left'));
});
test('dialogue choices: one good, one bonk, two wrong',()=>{
  const npc={phrases:DEFAULT_PACK.npcs.mom.phrases};
  const built=buildChoices(npc,0,()=>0.5);
  assert.equal(built.choices.length,4);
  assert.equal(built.choices.filter(c=>c.kind==='good').length,1);
  assert.equal(built.choices.filter(c=>c.kind==='bonk').length,1);
  assert.equal(built.choices.filter(c=>c.kind==='wrong').length,2);
  assert.equal(built.correct,'お邪魔します');
});
test('register bonk meter logic',()=>{
  assert.equal(meterDelta('good'),4);
  assert.equal(meterDelta('bonk'),-2);
  assert.equal(meterDelta('wrong'),0);
  assert.equal(applyMeter(0,'bonk'),0);
  assert.equal(applyMeter(99,'good'),100);
});
test('content pack shape, json matches embedded, fallback works',async()=>{
  const pack=JSON.parse(fs.readFileSync(new URL('../content/ja-tavern.json',import.meta.url),'utf8'));
  assert.ok(validatePack(pack));
  assert.equal(pack.npcs.afu.phrases.length,12);
  assert.equal(pack.npcs.mom.phrases.length,16);
  assert.equal(pack.vocab.length,8);
  assert.deepEqual(pack.directions,DEFAULT_PACK.directions);
  const fallback=await loadContentPack('x',async()=>{throw new Error('file://')});
  assert.equal(fallback,DEFAULT_PACK);
  const npcs=npcsFromPack(pack);
  assert.equal(npcs.afu.data.length,12);
  assert.equal(VOCAB.length,8);
});
