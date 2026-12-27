// Hiragana-first dojo (v1.2.0). Pure logic, engine-agnostic: kana
// tables, lesson building, confusable drills, word reading, romaji
// fading, katakana gate. Stroke polylines live in
// data/kanjivg/hiragana.json (KanjiVG, CC BY-SA 3.0 — ATTRIBUTION.md);
// FSRS cards are keyed kana:<kana> in core/fsrs.js, mastery counters
// kana:<kana> in the shared mastery map, seen-set persisted additively
// in save v1 (hiraganaSeen).

const row = (name, pairs, kind = 'basic') =>
  ({ name, kind, kana: pairs.map(([kana, romaji]) =>
    ({ kana, romaji, row: name, kind })) });

// 46 basic, in teaching order. Gaps in ya/wa rows are real (yi/ye/wi/we
// are obsolete); chart renders them as empty cells.
export const HIRAGANA_ROWS = [
  row('あ', [['あ','a'],['い','i'],['う','u'],['え','e'],['お','o']]),
  row('か', [['か','ka'],['き','ki'],['く','ku'],['け','ke'],['こ','ko']]),
  row('さ', [['さ','sa'],['し','shi'],['す','su'],['せ','se'],['そ','so']]),
  row('た', [['た','ta'],['ち','chi'],['つ','tsu'],['て','te'],['と','to']]),
  row('な', [['な','na'],['に','ni'],['ぬ','nu'],['ね','ne'],['の','no']]),
  row('は', [['は','ha'],['ひ','hi'],['ふ','fu'],['へ','he'],['ほ','ho']]),
  row('ま', [['ま','ma'],['み','mi'],['む','mu'],['め','me'],['も','mo']]),
  row('や', [['や','ya'],null,['ゆ','yu'],null,['よ','yo']]
    .map(p => p ?? [null, null]).filter(p => p[0])),
  row('ら', [['ら','ra'],['り','ri'],['る','ru'],['れ','re'],['ろ','ro']]),
  row('わ', [['わ','wa'],null,null,null,['を','wo'],['ん','n']]
    .filter(Boolean)),
];
export const DAKUTEN_ROWS = [
  row('が', [['が','ga'],['ぎ','gi'],['ぐ','gu'],['げ','ge'],['ご','go']], 'dakuten'),
  row('ざ', [['ざ','za'],['じ','ji'],['ず','zu'],['ぜ','ze'],['ぞ','zo']], 'dakuten'),
  row('だ', [['だ','da'],['ぢ','ji'],['づ','zu'],['で','de'],['ど','do']], 'dakuten'),
  row('ば', [['ば','ba'],['び','bi'],['ぶ','bu'],['べ','be'],['ぼ','bo']], 'dakuten'),
  row('ぱ', [['ぱ','pa'],['ぴ','pi'],['ぷ','pu'],['ぺ','pe'],['ぽ','po']], 'dakuten'),
];
// Yoon combos: base i-column kana + small ゃ/ゅ/ょ. Romaji is the sound
// (し+ゃ = sha, not shiya). Trace strokes compose base + small kana.
const comboRow = (name, base, romaji) => ({
  name, kind: 'combo',
  kana: ['ゃ','ゅ','ょ'].map((small, i) => ({
    kana: base + small, base, small,
    romaji: romaji[i], row: name, kind: 'combo',
  })),
});
export const COMBO_ROWS = [
  comboRow('きゃ', 'き', ['kya','kyu','kyo']),
  comboRow('しゃ', 'し', ['sha','shu','sho']),
  comboRow('ちゃ', 'ち', ['cha','chu','cho']),
  comboRow('にゃ', 'に', ['nya','nyu','nyo']),
  comboRow('ひゃ', 'ひ', ['hya','hyu','hyo']),
  comboRow('みゃ', 'み', ['mya','myu','myo']),
  comboRow('りゃ', 'り', ['rya','ryu','ryo']),
  comboRow('ぎゃ', 'ぎ', ['gya','gyu','gyo']),
  comboRow('じゃ', 'じ', ['ja','ju','jo']),
  comboRow('びゃ', 'び', ['bya','byu','byo']),
  comboRow('ぴゃ', 'ぴ', ['pya','pyu','pyo']),
];
export const BASIC_KANA = HIRAGANA_ROWS.flatMap(r => r.kana);
export const DAKUTEN_KANA = DAKUTEN_ROWS.flatMap(r => r.kana);
export const COMBO_KANA = COMBO_ROWS.flatMap(r => r.kana);
export const ALL_KANA = [...BASIC_KANA, ...DAKUTEN_KANA, ...COMBO_KANA];
const BY_KANA = new Map(ALL_KANA.map(k => [k.kana, k]));
export const kanaInfo = kana => BY_KANA.get(kana) ?? null;
export const kanaId = kana => 'kana:' + kana;

// Classic look-alike pairs, drilled head-to-head.
export const CONFUSABLE_PAIRS = [['ぬ','め'],['れ','わ'],['は','ほ'],['る','ろ']];
export function confusablePartner(kana) {
  for (const [a, b] of CONFUSABLE_PAIRS) {
    if (kana === a) return b;
    if (kana === b) return a;
  }
  return null;
}

export const KANA_MASTERED_AT = 3;   // mastery counter: trace+recall+word
export const KATAKANA_GATE = 0.9;    // 90% basic mastered -> katakana
const masteryOf = (mastery, kana) => mastery?.[kanaId(kana)] ?? 0;
const seenSet = seen => seen instanceof Set ? seen : new Set(seen ?? []);

// Progress over the 46 basic. seen = introduced at least once;
// mastered = counter >= KANA_MASTERED_AT. Dakuten/combos unlock once
// every basic kana has been introduced; katakana (not built yet)
// gates at 90% basic mastered.
export function kanaProgress(mastery = {}, seen = []) {
  const s = seenSet(seen);
  const introduced = BASIC_KANA.filter(k => s.has(k.kana)).length;
  const mastered = BASIC_KANA
    .filter(k => masteryOf(mastery, k.kana) >= KANA_MASTERED_AT).length;
  const pct = mastered / BASIC_KANA.length;
  return {
    total: BASIC_KANA.length, introduced, mastered, pct,
    basicComplete: introduced >= BASIC_KANA.length,
    dakutenUnlocked: introduced >= BASIC_KANA.length,
    combosUnlocked: introduced >= BASIC_KANA.length,
    katakanaReady: pct >= KATAKANA_GATE,
    katakanaGate: KATAKANA_GATE,
  };
}
export function kanaUnlocked(info, mastery = {}, seen = []) {
  if (!info) return false;
  if (info.kind === 'basic') return true;
  return kanaProgress(mastery, seen).basicComplete;
}

// Romaji crutch fades by mastery: full on first exposure, faint after
// first success, gone from mastery 2. Recall steps never show romaji
// once a kana has been introduced.
export function romajiOpacity(masteryCount) {
  return masteryCount >= 2 ? 0 : masteryCount >= 1 ? 0.35 : 1;
}
export const romajiVisible = (masteryCount) => romajiOpacity(masteryCount) > 0;

// Next lesson's new kana: first unseen in teaching order (basic, then
// dakuten, then combos once unlocked), up to size (default 5/session).
export function nextNewKana(mastery = {}, seen = [], size = 5) {
  const s = seenSet(seen);
  const pool = kanaProgress(mastery, seen).basicComplete
    ? ALL_KANA : BASIC_KANA;
  return pool.filter(k => !s.has(k.kana)).slice(0, size);
}

// Recall choices: target + confusable partner (if any) + distractors
// preferring already-introduced kana, so the test is fair.
export function buildKanaChoices(target, seen = [], rng = Math.random, n = 4) {
  const s = seenSet(seen);
  const picked = [target];
  const partner = confusablePartner(target);
  if (partner) picked.push(partner);
  const learned = ALL_KANA.map(k => k.kana)
    .filter(k => k !== target && !picked.includes(k) && s.has(k));
  const rest = ALL_KANA.map(k => k.kana)
    .filter(k => k !== target && !picked.includes(k) && !s.has(k));
  const shuffled = a => [...a].sort(() => rng() - 0.5);
  for (const k of [...shuffled(learned), ...shuffled(rest)]) {
    if (picked.length >= n) break;
    picked.push(k);
  }
  return shuffled(picked.slice(0, n));
}

// Built-in kana word bank (reading in pure hiragana) so word-reading
// steps work offline and from the first rows; dictionary/tavern words
// merge in via wordsForKana.
export const KANA_WORD_BANK = [
  ['あい','ai','love'],['あお','ao','blue'],['あさ','asa','morning'],
  ['いえ','ie','house'],['うえ','ue','above'],['うみ','umi','sea'],
  ['えき','eki','station'],['かさ','kasa','umbrella'],['かぜ','kaze','wind'],
  ['きく','kiku','to listen'],['くち','kuchi','mouth'],['けさ','kesa','this morning'],
  ['ここ','koko','here'],['さかな','sakana','fish'],['さけ','sake','sake'],
  ['しお','shio','salt'],['すし','sushi','sushi'],['そら','sora','sky'],
  ['たべもの','tabemono','food'],['ちかく','chikaku','nearby'],['つき','tsuki','moon'],
  ['てら','tera','temple'],['とり','tori','bird'],['なつ','natsu','summer'],
  ['にく','niku','meat'],['ぬの','nuno','cloth'],['ねこ','neko','cat'],
  ['のむ','nomu','to drink'],['はな','hana','flower'],['ひる','hiru','daytime'],
  ['ふね','fune','boat'],['へや','heya','room'],['ほし','hoshi','star'],
  ['まち','machi','town'],['みず','mizu','water'],['むら','mura','village'],
  ['めし','meshi','meal / rice'],['もり','mori','forest'],['やま','yama','mountain'],
  ['ゆき','yuki','snow'],['よる','yoru','night'],['らくだ','rakuda','camel'],
  ['りす','risu','squirrel'],['るす','rusu','away from home'],['れきし','rekishi','history'],
  ['ろく','roku','six'],['わに','wani','crocodile'],['を','wo','object particle'],
  ['かんじ','kanji','kanji'],['でんしゃ','densha','train'],['がっこう','gakkou','school'],
  ['ずっと','zutto','all along'],['びょういん','byouin','hospital'],
  ['りょかん','ryokan','inn'],['きょう','kyou','today'],['しゃしん','shashin','photo'],
].map(([reading, romaji, gloss]) => ({ word: reading, reading, romaji, gloss }));

const HIRAGANA_RE = /^[ぁ-んー]+$/;
// Words readable with the introduced kana set: pure-hiragana reading,
// every character introduced (small っ/ゃゅょ and ー count as their
// own characters; combo kana introduce their small kana too).
export function readableChars(seen = []) {
  const s = seenSet(seen);
  const chars = new Set();
  for (const k of s) {
    chars.add(k);
    const info = kanaInfo(k);
    if (info?.kind === 'combo') { chars.add(info.base); chars.add(info.small); }
  }
  if (s.size) chars.add('ー');
  return chars;
}
export function wordsForKana(seen = [], extraWords = [], limit = 6, rng = Math.random) {
  const chars = readableChars(seen);
  const byReading = new Map();
  const add = w => {
    if (!w?.reading || byReading.has(w.reading)) return;
    if (w.reading.length < 2 || !HIRAGANA_RE.test(w.reading)) return;
    if (![...w.reading].every(c => chars.has(c))) return;
    byReading.set(w.reading, {
      word: w.word ?? w.reading, reading: w.reading,
      romaji: w.romaji ?? '', gloss: w.gloss ?? (w.meanings ?? []).join('; '),
    });
  };
  KANA_WORD_BANK.forEach(add);
  extraWords.forEach(add);
  return [...byReading.values()]
    .sort((a, b) => a.reading.length - b.reading.length || rng() - 0.5)
    .slice(0, limit);
}

// One lesson session as a step queue:
//   intro+trace per new kana -> sound recall (shuffled, no romaji)
//   -> confusable head-to-heads touching the set -> word reading.
// When nothing is new, lesson is review of the weakest introduced kana.
export function buildLesson(mastery = {}, seen = [], extraWords = [],
                            { size = 5, rng = Math.random } = {}) {
  const s = seenSet(seen);
  const fresh = nextNewKana(mastery, seen, size);
  const review = fresh.length ? [] : ALL_KANA
    .filter(k => s.has(k.kana))
    .sort((a, b) => masteryOf(mastery, a.kana) - masteryOf(mastery, b.kana))
    .slice(0, size);
  const targets = fresh.length ? fresh : review;
  const steps = [];
  for (const k of targets) {
    if (fresh.length) steps.push({ type: 'intro', kana: k.kana });
    steps.push({ type: 'trace', kana: k.kana });
  }
  const shuffled = [...targets].sort(() => rng() - 0.5);
  for (const k of shuffled) steps.push({ type: 'recall', kana: k.kana });
  const after = new Set([...s, ...targets.map(k => k.kana)]);
  for (const [a, b] of CONFUSABLE_PAIRS) {
    if (after.has(a) && after.has(b) &&
        targets.some(k => k.kana === a || k.kana === b)) {
      steps.push({ type: 'confusable', kana: a, partner: b });
      steps.push({ type: 'confusable', kana: b, partner: a });
    }
  }
  for (const w of wordsForKana(after, extraWords, 3, rng))
    steps.push({ type: 'word', word: w });
  return { targets: targets.map(k => k.kana), fresh: fresh.length > 0, steps };
}

// Confusable drill session: every pair, both directions, shuffled.
export function buildConfusableDrill(seen = [], rng = Math.random) {
  const s = seenSet(seen);
  const steps = [];
  for (const [a, b] of CONFUSABLE_PAIRS) {
    if (!s.has(a) && !s.has(b)) continue;
    steps.push({ type: 'confusable', kana: a, partner: b });
    steps.push({ type: 'confusable', kana: b, partner: a });
  }
  return steps.sort(() => rng() - 0.5);
}

// Compose trace strokes for a combo kana from base + small-kana
// polylines: base left ~62% width, small kana lower-right.
export function comboStrokes(baseStrokes, smallStrokes) {
  if (!baseStrokes || !smallStrokes) return null;
  const place = (strokes, sx, sy, ox, oy) => strokes.map(stroke =>
    stroke.map(([x, y]) => [+(x * sx + ox).toFixed(3), +(y * sy + oy).toFixed(3)]));
  return [...place(baseStrokes, 0.62, 0.92, 0.02, 0.04),
          ...place(smallStrokes, 0.42, 0.55, 0.56, 0.42)];
}
export function strokesForKana(kana, strokeSet) {
  if (!strokeSet) return null;
  const direct = strokeSet.strokesFor(kana);
  if (direct) return direct;
  const info = kanaInfo(kana);
  if (info?.kind === 'combo')
    return comboStrokes(strokeSet.strokesFor(info.base),
                        strokeSet.strokesFor(info.small));
  return null;
}
