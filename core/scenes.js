// Threshold unlock scenes + paired register scenes. Engine-agnostic:
// hosts render lines/choices, core owns thresholds and sequencing.
import { clamp } from './mastery.js';
import { shuffle } from './dialogue.js';

export const THRESHOLDS = [25, 50, 75, 100];
export const REGISTER_MIN = 8; // both meters needed to open register practice
export const PAIR_GOOD = 2, PAIR_BONK = -2;

export const emptyUnlocks = () => ({ afu: [], mom: [] });

// Sanitize any unlocks-shaped input to {afu:[thresholds],mom:[...]}
// deduped, sorted, valid thresholds only. Junk in, empty out.
export function normalizeUnlocks(raw) {
  const out = emptyUnlocks();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const npc of ['afu', 'mom']) {
    if (!Array.isArray(raw[npc])) continue;
    out[npc] = [...new Set(raw[npc].filter(t => THRESHOLDS.includes(t)))]
      .sort((a, b) => a - b);
  }
  return out;
}

// Thresholds crossed moving prev -> next that have not fired yet.
// Fires once: caller records them via markUnlocked and persists.
export function crossedThresholds(prev, next, unlocked = []) {
  return THRESHOLDS.filter(t => prev < t && next >= t && !unlocked.includes(t));
}

// Lowest threshold the meter has reached but whose scene has not played.
// Covers reloads and pre-v0.8 saves already past a threshold.
export function pendingUnlock(meterValue, unlocked = []) {
  return THRESHOLDS.find(t => meterValue >= t && !unlocked.includes(t)) ?? null;
}

// Next threshold above the meter, for HUD labels. null at max.
export function nextThreshold(meterValue) {
  return THRESHOLDS.find(t => meterValue < t) ?? null;
}

export function markUnlocked(unlocks, npc, threshold) {
  const out = normalizeUnlocks(unlocks);
  if (out[npc] && THRESHOLDS.includes(threshold) && !out[npc].includes(threshold)) {
    out[npc].push(threshold);
    out[npc].sort((a, b) => a - b);
  }
  return out;
}

// Unlock scene for an NPC pack entry at a threshold, or null.
export function unlockScene(npcPack, threshold) {
  return (npcPack?.unlocks ?? []).find(s => s.threshold === threshold) ?? null;
}

// --- Paired register scenes ---
// Same meaning twice: casual to Af-chan (affection), respectful to mom
// (approval). Session walks every pair, casual step then respectful step.
export const registerUnlocked = (affection, approval) =>
  affection >= REGISTER_MIN && approval >= REGISTER_MIN;

const STEP_META = {
  casual: { npc: 'afu', meter: 'affection' },
  respectful: { npc: 'mom', meter: 'approval' },
};

export function createPairSession(pairs, start = 0) {
  const order = pairs.map((_, i) => pairs[(start + i) % pairs.length]);
  return { order, index: 0, step: 'casual', results: [], done: pairs.length === 0 };
}

// Current step descriptor, or null when the session is done.
export function currentPairStep(session) {
  if (!session || session.done) return null;
  const pair = session.order[session.index];
  const meta = STEP_META[session.step];
  return { pair, register: session.step, ...meta, data: pair[session.step] };
}

// Choices: correct register, wrong register (bonk), two wrong meanings
// borrowed from other pairs' same-register correct replies.
export function buildPairChoices(session, rng = Math.random) {
  const cur = currentPairStep(session);
  if (!cur) return null;
  const others = shuffle(session.order.filter(p => p.id !== cur.pair.id), rng)
    .slice(0, 2).map(p => p[cur.register].correct);
  return { ...cur, choices: shuffle([
    { label: cur.data.correct, kind: 'good' },
    { label: cur.data.bonk, kind: 'bonk' },
    { label: others[0], kind: 'wrong' },
    { label: others[1], kind: 'wrong' },
  ], rng) };
}

export function pairDelta(kind) {
  return kind === 'good' ? PAIR_GOOD : kind === 'bonk' ? PAIR_BONK : 0;
}
export function applyPairMeter(value, kind) {
  return clamp(value + pairDelta(kind), 0, 100);
}

// Answer the current step and advance casual -> respectful -> next pair.
// Returns feedback for the host: delta, meter to apply it to, note, done.
export function answerPair(session, kind) {
  const cur = currentPairStep(session);
  if (!cur) return null;
  session.results.push({ pairId: cur.pair.id, register: cur.register, kind });
  if (session.step === 'casual') session.step = 'respectful';
  else {
    session.step = 'casual';
    session.index++;
    if (session.index >= session.order.length) session.done = true;
  }
  return { kind, delta: pairDelta(kind), npc: cur.npc, meter: cur.meter,
    correct: cur.data.correct, gloss: cur.data.gloss, note: cur.pair.note,
    done: session.done,
    score: session.results.filter(r => r.kind === 'good').length,
    total: session.results.length };
}
