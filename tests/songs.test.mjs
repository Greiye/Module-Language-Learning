import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateSong, validateSongs, clozeText, createSongSession,
  currentSongLine, buildGuessChoices, buildClozeChoices, answerGuess,
  answerCloze, nextSongLine, songScore, songWords } from '../core/songs.js';
import { SONGS, DEFAULT_PACK } from '../core/lexicon.js';
import { validatePack } from '../core/content.js';

test('content: 2 public-domain songs, json in sync with embedded', () => {
  const pack = JSON.parse(fs.readFileSync(
    new URL('../content/ja-tavern.json', import.meta.url), 'utf8'));
  assert.ok(validatePack(pack));
  assert.equal(pack.songs.length, 2);
  assert.deepEqual(pack.songs, DEFAULT_PACK.songs);
  assert.deepEqual(SONGS.map(s => s.id), ['sakura', 'furusato']);
  for (const s of SONGS) {
    assert.ok(validateSong(s), s.id);
    assert.equal(s.lines.length, 4);
    assert.match(s.origin, /public domain/i);
    for (const l of s.lines) {
      assert.ok(l.kana && l.romaji && l.gloss);
      assert.ok(l.japanese.includes(l.cloze.surface));
    }
  }
  assert.equal(validateSongs([{ id: 'x' }]), false);
  assert.equal(validateSongs('nope'), false);
});

test('clozeText blanks only the cloze surface', () => {
  const line = SONGS[0].lines[1];
  assert.equal(clozeText(line), '霞か雲か ＿＿＿に匂う');
});

test('guess choices: 1 good gloss + 3 wrong, cloze choices: 1 good word + 3 wrong', () => {
  const session = createSongSession(SONGS[0], SONGS);
  const guess = buildGuessChoices(session, () => 0.5);
  assert.equal(guess.choices.length, 4);
  assert.equal(guess.choices.filter(c => c.kind === 'good').length, 1);
  assert.equal(guess.choices.find(c => c.kind === 'good').label,
    SONGS[0].lines[0].gloss);
  const cloze = buildClozeChoices(session, () => 0.5);
  assert.equal(cloze.choices.length, 4);
  assert.equal(cloze.choices.filter(c => c.kind === 'good').length, 1);
  assert.equal(cloze.choices.find(c => c.kind === 'good').label, '野山');
  assert.equal(new Set(cloze.choices.map(c => c.label)).size, 4);
});

test('session flow: guess -> cloze -> reveal -> next, scoring, word returned', () => {
  const session = createSongSession(SONGS[1], SONGS);
  assert.equal(currentSongLine(session).cloze.word, '川');
  // out-of-order answers rejected
  assert.equal(answerCloze(session, 'good'), null);
  assert.equal(nextSongLine(session), null);
  const g = answerGuess(session, 'good');
  assert.equal(g.correct, true);
  assert.equal(answerGuess(session, 'good'), null); // already advanced
  const c = answerCloze(session, 'wrong');
  assert.equal(c.correct, false);
  assert.equal(c.word.word, '川'); // word still taught on reveal
  assert.deepEqual(c.score, { points: 1, max: 8 });
  const adv = nextSongLine(session);
  assert.equal(adv.done, false);
  assert.equal(currentSongLine(session).cloze.word, '故郷');
});

test('full song playthrough scores max and finishes; replay is a fresh session', () => {
  const play = () => {
    const session = createSongSession(SONGS[0], SONGS);
    while (!session.done) {
      answerGuess(session, 'good');
      answerCloze(session, 'good');
      nextSongLine(session);
    }
    return session;
  };
  const done = play();
  assert.deepEqual(songScore(done), { points: 8, max: 8 });
  assert.equal(currentSongLine(done), null);
  assert.equal(buildGuessChoices(done), null);
  const replay = play();
  assert.deepEqual(songScore(replay), { points: 8, max: 8 });
});

test('songWords dedupes cloze words across songs', () => {
  const words = songWords(SONGS);
  assert.equal(words.length, 8);
  assert.ok(words.some(w => w.word === '故郷' && w.gloss === 'hometown'));
  assert.deepEqual(songWords([]), []);
});
