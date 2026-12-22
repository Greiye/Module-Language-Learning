# Adapters — hosting the language core in another game

Core (`core/`) is engine-agnostic ES modules: no Three.js, no DOM.
A host game (e.g. Artheria-Game) integrates three surfaces:

## 1. Telegraph (comprehension)
```js
import { DIRECTIONS, scaffoldText, dodgeWindowMs, recordSuccess } from '../core/index.js';
const d = DIRECTIONS[Math.floor(Math.random()*DIRECTIONS.length)];
showCall(scaffoldText(d, mastery));          // scaffold fades with mastery
startTimer(dodgeWindowMs(mastery, d.id));    // window shrinks with mastery
// on correct dodge: recordSuccess(mastery, d.id)
```

## 2. Dialogue (production + register)
```js
import { buildChoices, applyMeter, loadContentPack, npcsFromPack } from '../core/index.js';
const pack = await loadContentPack('content/ja-tavern.json');
const npcs = npcsFromPack(pack);
const built = buildChoices({phrases: npcs.mom.data}, index);
// render built.line + built.choices; kind: good | bonk (wrong register) | wrong
meter = applyMeter(meter, chosen.kind);      // +4 / -2 floor 0 / 0, cap 100
```

## 3. Meters and mastery state
Host owns persistence. Core owns rules: `createMastery(ids)`,
`ghostLevel(mastery,id)` for kanji drawing guidance,
`nextIntervalDays`/`dueIds` for SRS-lite review scheduling.

## Rules for hosts
- AI proposes, game decides: quests/prices/damage/progress deterministic.
- Never softlock on language: wrong answers cost, never block.
- Content packs version separately (`ja-tavern@1`); phrases unvalidated until native check.
- This game is never multiplayer; mechanics transfer, tavern shell does not.
