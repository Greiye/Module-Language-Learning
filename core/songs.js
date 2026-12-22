// Song-lyrics mode. Engine-agnostic: hosts render lines/choices and play
// audio, core owns line sequencing, choice generation, scoring.
// Song shape: {id,title,titleKana,romaji,origin,lines:[{japanese,kana,
// romaji,gloss,cloze:{surface,word,kana,romaji,gloss}}]}
// Cloze surface is the exact substring blanked out of `japanese`;
// cloze.word is the dictionary form that enters vocab/mastery.
import { shuffle } from './dialogue.js';

export const SONG_POINTS = { guess: 1, cloze: 1 };

export function validateSong(song) {
  if (!song || typeof song !== 'object') return false;
  if (typeof song.id !== 'string' || typeof song.title !== 'string') return false;
  if (!Array.isArray(song.lines) || song.lines.length === 0) return false;
  return song.lines.every(l =>
    typeof l?.japanese === 'string' && typeof l?.gloss === 'string' &&
    typeof l?.cloze?.surface === 'string' && typeof l?.cloze?.word === 'string' &&
    typeof l?.cloze?.gloss === 'string' && l.japanese.includes(l.cloze.surface));
}
export const validateSongs = songs =>
  Array.isArray(songs) && songs.every(validateSong);

// Line with the cloze surface blanked: さくら さくら ___も里も
export function clozeText(line) {
  return line.japanese.replace(line.cloze.surface, '＿＿＿');
}

// Session walks one song line by line: guess -> cloze -> reveal -> next.
// pool = all songs, used to borrow wrong choices across songs.
export function createSongSession(song, pool = [song]) {
  return { song, pool, index: 0, phase: 'guess', results: [],
    done: !song?.lines?.length };
}
export function currentSongLine(session) {
  if (!session || session.done) return null;
  return session.song.lines[session.index] ?? null;
}
export function songScore(session) {
  const points = session.results.reduce((n, r) =>
    n + (r.guess ? SONG_POINTS.guess : 0) + (r.cloze ? SONG_POINTS.cloze : 0), 0);
  return { points, max: session.song.lines.length *
    (SONG_POINTS.guess + SONG_POINTS.cloze) };
}

const otherLines = session => session.pool
  .flatMap(s => s.lines)
  .filter(l => l !== currentSongLine(session));

// Guess-the-meaning choices: correct gloss + 3 glosses from other lines.
export function buildGuessChoices(session, rng = Math.random) {
  const line = currentSongLine(session);
  if (!line) return null;
  const wrong = shuffle(otherLines(session), rng).slice(0, 3).map(l => l.gloss);
  return { line, choices: shuffle([
    { label: line.gloss, kind: 'good' },
    ...wrong.map(label => ({ label, kind: 'wrong' })),
  ], rng) };
}

// Cloze choices: correct word + 3 cloze words from other lines.
export function buildClozeChoices(session, rng = Math.random) {
  const line = currentSongLine(session);
  if (!line) return null;
  const seen = new Set([line.cloze.word]);
  const wrong = [];
  for (const l of shuffle(otherLines(session), rng)) {
    if (seen.has(l.cloze.word)) continue;
    seen.add(l.cloze.word);
    wrong.push(l.cloze);
    if (wrong.length === 3) break;
  }
  return { line, text: clozeText(line), choices: shuffle([
    { label: line.cloze.surface, kind: 'good', word: line.cloze },
    ...wrong.map(w => ({ label: w.surface, kind: 'wrong', word: w })),
  ], rng) };
}

// Answer the guess step; advances to cloze. Returns feedback or null.
export function answerGuess(session, kind) {
  const line = currentSongLine(session);
  if (!line || session.phase !== 'guess') return null;
  session.results[session.index] = { guess: kind === 'good', cloze: false };
  session.phase = 'cloze';
  return { kind, correct: kind === 'good', gloss: line.gloss, line };
}

// Answer the cloze step; advances to reveal. The cloze word is returned
// so the host can add it to vocab/mastery regardless of correctness:
// reveal teaches it either way, correct answer earns the point.
export function answerCloze(session, kind) {
  const line = currentSongLine(session);
  if (!line || session.phase !== 'cloze') return null;
  session.results[session.index].cloze = kind === 'good';
  session.phase = 'reveal';
  return { kind, correct: kind === 'good', word: line.cloze, line,
    score: songScore(session) };
}

// Advance past reveal to the next line, or finish the song.
export function nextSongLine(session) {
  if (!session || session.done || session.phase !== 'reveal') return null;
  session.index++;
  if (session.index >= session.song.lines.length) {
    session.done = true;
    session.phase = 'done';
  } else session.phase = 'guess';
  return { done: session.done, score: songScore(session),
    line: currentSongLine(session) };
}

// All cloze words in a song pack, deduped by dictionary form.
// Notebook/vocab display source.
export function songWords(songs = []) {
  const byWord = new Map();
  for (const s of songs) for (const l of s.lines ?? [])
    if (!byWord.has(l.cloze.word)) byWord.set(l.cloze.word, l.cloze);
  return [...byWord.values()];
}
