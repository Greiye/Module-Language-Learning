// Save format v1 + storage adapters. Engine-agnostic: hosts supply storage,
// core owns shape, validation, migration. No DOM, no Three.js.
import { clamp } from './mastery.js';
import { normalizeUnlocks } from './scenes.js';
import { normalizeCards } from './fsrs.js';

export const SAVE_FORMAT_VERSION = 1;
export const SAVE_KEY = 'module-language-learning.save.v1';

const isPlainObject = v => typeof v === 'object' && v !== null && !Array.isArray(v);
const isFiniteNumber = v => typeof v === 'number' && Number.isFinite(v);

export function emptySave(now = Date.now()) {
  return {
    saveFormatVersion: SAVE_FORMAT_VERSION,
    mastery: {},
    meters: { affection: 0, approval: 0 },
    vocab: [],
    questDone: false,
    hasFish: false,
    unlocks: { afu: [], mom: [] },
    cellarCleared: false,
    cards: {},
    hiraganaSeen: [],
    updatedAt: new Date(now).toISOString(),
  };
}

// Accepts game state ({mastery, affection, approval, vocab:Set|array, ...})
// or an existing save object ({meters:{...}}). Always returns a valid v1 save.
export function createSave(state = {}, now = Date.now()) {
  const src = isPlainObject(state) ? state : {};
  const meters = isPlainObject(src.meters) ? src.meters : src;
  const mastery = {};
  if (isPlainObject(src.mastery)) {
    for (const [id, v] of Object.entries(src.mastery)) {
      if (isFiniteNumber(v)) mastery[id] = Math.max(0, Math.floor(v));
    }
  }
  const vocabRaw = src.vocab instanceof Set ? [...src.vocab]
    : Array.isArray(src.vocab) ? src.vocab : [];
  return {
    saveFormatVersion: SAVE_FORMAT_VERSION,
    mastery,
    meters: {
      affection: clamp(isFiniteNumber(meters.affection) ? meters.affection : 0, 0, 100),
      approval: clamp(isFiniteNumber(meters.approval) ? meters.approval : 0, 0, 100),
    },
    vocab: [...new Set(vocabRaw.filter(v => typeof v === 'string'))],
    questDone: src.questDone === true,
    hasFish: src.hasFish === true,
    // Additive v1 field (v0.8.0): old saves lack it, default empty.
    unlocks: normalizeUnlocks(src.unlocks),
    // Additive v1 field (v1.0.0): old saves lack it, default false.
    cellarCleared: src.cellarCleared === true,
    // Additive v1 field (v1.1.0): FSRS review cards; old saves default {}.
    cards: normalizeCards(src.cards),
    // Additive v1 field (v1.2.0): introduced hiragana; old saves default [].
    hiraganaSeen: [...new Set((Array.isArray(src.hiraganaSeen) ? src.hiraganaSeen
      : src.hiraganaSeen instanceof Set ? [...src.hiraganaSeen] : [])
      .filter(v => typeof v === 'string'))],
    updatedAt: new Date(now).toISOString(),
  };
}

export function serializeSave(state, now = Date.now()) {
  return JSON.stringify(createSave(state, now));
}

// Migration stub: v0 / unversioned saves (flat affection/approval, no
// saveFormatVersion) upgrade to v1. Future versions add a step per version.
export function migrateSave(raw) {
  if (!isPlainObject(raw)) return null;
  const version = raw.saveFormatVersion;
  if (version === SAVE_FORMAT_VERSION) return raw;
  if (version === undefined || version === 0) {
    return { ...raw, saveFormatVersion: SAVE_FORMAT_VERSION,
      meters: isPlainObject(raw.meters) ? raw.meters
        : { affection: raw.affection, approval: raw.approval } };
  }
  return null; // newer than we understand: refuse rather than corrupt
}

export function validateSave(raw) {
  if (!isPlainObject(raw)) return false;
  if (raw.saveFormatVersion !== SAVE_FORMAT_VERSION) return false;
  if (!isPlainObject(raw.mastery)) return false;
  if (!Object.values(raw.mastery).every(v => isFiniteNumber(v) && v >= 0)) return false;
  if (!isPlainObject(raw.meters)) return false;
  if (!isFiniteNumber(raw.meters.affection) || !isFiniteNumber(raw.meters.approval)) return false;
  if (!Array.isArray(raw.vocab) || !raw.vocab.every(v => typeof v === 'string')) return false;
  if (typeof raw.questDone !== 'boolean' || typeof raw.hasFish !== 'boolean') return false;
  // unlocks optional (pre-v0.8 saves); if present, structural check only,
  // entries are sanitized by normalizeUnlocks during normalization.
  if (raw.unlocks !== undefined) {
    if (!isPlainObject(raw.unlocks)) return false;
    for (const npc of ['afu', 'mom'])
      if (raw.unlocks[npc] !== undefined && !Array.isArray(raw.unlocks[npc])) return false;
  }
  // cellarCleared optional (pre-v1.0 saves); boolean when present.
  if (raw.cellarCleared !== undefined && typeof raw.cellarCleared !== 'boolean') return false;
  // cards optional (pre-v1.1 saves); object when present, entries sanitized.
  if (raw.cards !== undefined && !isPlainObject(raw.cards)) return false;
  // hiraganaSeen optional (pre-v1.2 saves); array when present.
  if (raw.hiraganaSeen !== undefined && !Array.isArray(raw.hiraganaSeen)) return false;
  if (typeof raw.updatedAt !== 'string' || Number.isNaN(Date.parse(raw.updatedAt))) return false;
  return true;
}

// Parse + migrate + validate + normalize (clamps meters, floors mastery).
// Returns a valid v1 save, or null for corrupt / unsupported input.
export function deserializeSave(input) {
  let raw = input;
  if (typeof input === 'string') {
    try { raw = JSON.parse(input); } catch { return null; }
  }
  const migrated = migrateSave(raw);
  if (!migrated) return null;
  // updatedAt is metadata: repair a missing/bad stamp, reject bad progress data.
  const candidate = { ...migrated,
    updatedAt: typeof migrated.updatedAt === 'string' && !Number.isNaN(Date.parse(migrated.updatedAt))
      ? migrated.updatedAt : new Date(0).toISOString() };
  if (!validateSave(candidate)) return null;
  const normalized = createSave(candidate, Date.parse(candidate.updatedAt));
  return normalized;
}

// Save -> game-state fields. vocab as Set to match host state shape.
export function stateFromSave(save) {
  const s = deserializeSave(save) ?? emptySave();
  return {
    mastery: { ...s.mastery },
    affection: s.meters.affection,
    approval: s.meters.approval,
    vocab: new Set(s.vocab),
    questDone: s.questDone,
    hasFish: s.hasFish,
    unlocks: s.unlocks,
    cellarCleared: s.cellarCleared,
    cards: s.cards ?? {},
    hiraganaSeen: new Set(s.hiraganaSeen ?? []),
  };
}

// --- Storage adapters: { load(): save|null, save(state): save, clear() } ---

export function createMemoryStorage() {
  let slot = null;
  return {
    load: () => deserializeSave(slot),
    save: (state, now) => { slot = serializeSave(state, now); return deserializeSave(slot); },
    clear: () => { slot = null; },
  };
}

export function createLocalStorageAdapter(storage, key = SAVE_KEY) {
  return {
    load() {
      try { return deserializeSave(storage.getItem(key)); } catch { return null; }
    },
    save(state, now) {
      const json = serializeSave(state, now);
      try { storage.setItem(key, json); } catch { /* quota/private mode: session continues */ }
      return deserializeSave(json);
    },
    clear() {
      try { storage.removeItem(key); } catch { /* ignore */ }
    },
  };
}

// localStorage when usable (probed: Safari private mode throws on setItem),
// in-memory otherwise so the game never breaks on storage.
export function defaultStorage() {
  try {
    const ls = globalThis.localStorage;
    const probe = SAVE_KEY + '.probe';
    ls.setItem(probe, '1'); ls.removeItem(probe);
    return createLocalStorageAdapter(ls);
  } catch {
    return createMemoryStorage();
  }
}

// Debounced autosaver: schedule() on every state change, writes at most
// once per delay window with the latest state. flush() forces a write.
export function createAutosaver(storage, getState, delayMs = 500) {
  let timer = null;
  const write = () => { timer = null; storage.save(getState()); };
  return {
    schedule() {
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(write, delayMs);
    },
    flush() { if (timer !== null) { clearTimeout(timer); write(); } },
    cancel() { if (timer !== null) { clearTimeout(timer); timer = null; } },
    get pending() { return timer !== null; },
  };
}
