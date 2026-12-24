import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createDictionary, loadDictionary, EMPTY_DICTIONARY,
  createStrokeSet, loadStrokeSet, scoreStrokes, strokesForDirection,
  createCard, reviewCard, dueCards, recordReview, Grade, intervalDays,
  retrievability, toKana, checkTypedAnswer, phraseToKana,
  createSave, deserializeSave, stateFromSave, DIRECTIONS }
  from '../core/index.js';

const readJson=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));

test('OpenJLPT data files: counts, license meta, size cap',()=>{
  const vocab=readJson('../data/openjlpt/vocab.json');
  const kanji=readJson('../data/openjlpt/kanji.json');
  const grammar=readJson('../data/openjlpt/grammar.json');
  assert.equal(vocab.entries.length,1304);
  assert.equal(kanji.entries.length,253);
  assert.equal(grammar.entries.length,179);
  for(const d of [vocab,kanji,grammar]){
    assert.match(d._meta.license,/CC BY-SA 4\.0/);
    assert.match(d._meta.attribution,/OpenJLPT/);
  }
  const bytes=['vocab','kanji','grammar'].reduce((n,f)=>n+
    fs.statSync(new URL(`../data/openjlpt/${f}.json`,import.meta.url)).size,0);
  assert.ok(bytes<2_000_000,`openjlpt ${bytes} bytes`);
});

test('dictionary lookup/search/town pool + offline fallback',async()=>{
  const vocab=readJson('../data/openjlpt/vocab.json').entries;
  const kanji=readJson('../data/openjlpt/kanji.json').entries;
  const grammar=readJson('../data/openjlpt/grammar.json').entries;
  const dict=createDictionary({vocab,kanji,grammar});
  assert.equal(dict.lookup('食べる').reading,'たべる');
  assert.equal(dict.lookup('たべる').word,'食べる');
  assert.equal(dict.lookup('taberu').word,'食べる');
  assert.ok(dict.search('weather').length>=1);
  assert.equal(dict.search('天気')[0].word,'天気');
  assert.equal(dict.kanjiInfo('日').level,'N5');
  assert.ok(dict.grammarFor('N4').length>50);
  const pool=dict.townWordPool('N4',6,()=>0.42);
  assert.equal(pool.length,6);
  assert.ok(pool.every(w=>w.level==='N4'&&w.example));
  const offline=await loadDictionary('x/',async()=>{throw new Error('file://');});
  assert.equal(offline,EMPTY_DICTIONARY);
  assert.equal(offline.size,0);
  assert.deepEqual(offline.search('天気'),[]);
});

test('KanjiVG N5 strokes: 84 kanji, normalized, scorer grades',async()=>{
  const data=readJson('../data/kanjivg/n5.json');
  assert.match(data._meta.license,/CC BY-SA 3\.0/);
  const set=createStrokeSet(data.kanji);
  assert.equal(set.size,84);
  assert.equal(set.strokesFor('日').length,4);
  for(const strokes of Object.values(data.kanji))
    for(const stroke of strokes){
      assert.ok(stroke.length>=2);
      for(const [x,y] of stroke) assert.ok(x>=-0.05&&x<=1.05&&y>=-0.05&&y<=1.05);
    }
  const ref=set.strokesFor('日');
  assert.equal(scoreStrokes(ref,ref,3).grade,'S');
  assert.equal(scoreStrokes(ref.slice(0,2),ref,3).grade,'C');
  const shifted=ref.map(st=>st.map(([x,y])=>[x+0.3,y+0.3]));
  assert.equal(scoreStrokes(shifted,ref,3).grade,'C');
  const pick=set.randomKanji(['日','月'],()=>0);
  assert.ok(['日','月'].includes(pick.char));
  // direction fallback when stroke data absent
  const left=DIRECTIONS.find(d=>d.id==='left');
  assert.ok(strokesForDirection(left,createStrokeSet()).length>=3);
  assert.ok(strokesForDirection(left,set).length>=3);
  const offline=await loadStrokeSet('x',async()=>{throw new Error('file://');});
  assert.equal(offline.size,0);
});

test('FSRS: new card intervals, again relearn, growth, due queue',()=>{
  const now=1_700_000_000_000, DAY=86400000;
  const good=reviewCard(createCard('a',now),Grade.Good,now);
  assert.equal(good.state,'review');
  assert.ok(good.due>now&&good.due<=now+7*DAY);
  const easy=reviewCard(createCard('b',now),Grade.Easy,now);
  assert.ok(easy.due>good.due);
  const again=reviewCard(createCard('c',now),Grade.Again,now);
  assert.equal(again.state,'relearning');
  assert.equal(again.due,now+10*60000);
  assert.equal(again.lapses,1);
  // successful recall after interval grows stability/interval
  const later=good.due;
  const good2=reviewCard(good,Grade.Good,later);
  assert.ok(good2.stability>good.stability);
  assert.ok(intervalDays(good2.stability)>intervalDays(good.stability));
  assert.ok(retrievability(good,now+DAY)<1);
  const cards={}; recordReview(cards,'x',Grade.Good,now);
  assert.deepEqual(dueCards(cards,now),[]);
  assert.equal(dueCards(cards,now+30*DAY).length,1);
  assert.equal(dueCards(cards,now+30*DAY)[0].id,'x');
});

test('FSRS cards persist additively in save v1; old saves default {}',()=>{
  const cards={}; recordReview(cards,'direction:left',Grade.Good,1000);
  const save=createSave({cards});
  const restored=stateFromSave(deserializeSave(JSON.stringify(save)));
  assert.equal(restored.cards['direction:left'].reps,1);
  const old=createSave({}); delete old.cards;
  assert.deepEqual(stateFromSave(deserializeSave(JSON.stringify(old))).cards,{});
  const corrupt=createSave({cards:{bad:{stability:'x'},ok:cards['direction:left']}});
  assert.deepEqual(Object.keys(corrupt.cards),['ok']);
});

test('wanakana-lite conversion + typed answer checking',()=>{
  assert.equal(toKana('aitakatta'),'あいたかった');
  assert.equal(toKana('ojamashimasu'),'おじゃまします');
  assert.equal(toKana('gakkou'),'がっこう');
  assert.equal(toKana('kanpai'),'かんぱい');
  assert.equal(toKana('matcha'),'まっちゃ');
  assert.equal(toKana('sensei'),'せんせい');
  assert.equal(toKana('shinbun'),'しんぶん');
  assert.equal(checkTypedAnswer('aitakatta','会いたかった','お会いできて光栄です'),'good');
  assert.equal(checkTypedAnswer('ojamasuruyo','お邪魔します','お邪魔するよ'),'bonk');
  assert.equal(checkTypedAnswer('arigatou gozaimasu','ありがとうございます','ありがとう！'),'good');
  assert.equal(checkTypedAnswer('ありがとう','ありがとうございます','ありがとう！'),'bonk');
  assert.equal(checkTypedAnswer('xyz','ありがとうございます'),'wrong');
  assert.equal(phraseToKana('明日またお邪魔してもいいですか？'),
    'あしたまたおじゃましてもいいですか？');
});
