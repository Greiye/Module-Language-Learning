# Changelog

## v1.2.0
- Hiragana-first dojo at the dummy (あ ひらがな道場): chart grid for 46 basic (あ か さ た な は ま や ら わ/ん) + 25 dakuten + 33 yoon combos, mastery-colored cells, romaji fading by mastery (full -> faint -> gone at mastery 2), tap a kana to hear + trace it.
- Lesson = 5 new kana/session in row order: see+hear (TTS, romaji first exposure only) -> trace stroke order -> sound recall with no romaji (wrong requeues once) -> confusable head-to-heads (ぬ/め, れ/わ, は/ほ, る/ろ) when the pair is met -> word reading from built-in kana word bank + OpenJLPT/tavern vocab filtered to introduced kana only.
- Dakuten/combos unlock after all 46 basic introduced. Katakana gate noted in dojo + notebook: 90% basic mastered (42/46) — katakana mode not built yet.
- KanjiVG hiragana stroke data fetched: 75 kana (46 basic + 25 dakuten + small ゃゅょっ), SVG paths sampled to normalized polylines, data/kanjivg/hiragana.json ~96KB (CC BY-SA 3.0, see ATTRIBUTION.md). Combo trace strokes compose base + small kana. Offline/file://: trace step falls back to say-it-aloud, lesson continues.
- FSRS cards kana:<kana> (trace/recall/confusable), due-kana review button in dojo, notebook progress card. Save v1 additive field hiraganaSeen; kana mastery/cards ride existing maps; old saves default empty. Core: core/hiragana.js, tests/hiragana.test.mjs (52/52 total).

## v1.1.1
- Art cleanup: character/prop PNGs defringed (white-matte unmultiply, alpha binarized to hard pixel edges, near-white silhouette fringe eroded 1px; 57,811 semi-transparent edge pixels -> 0 across 68 files). Sprite alphaTest .08 -> .5 so any remaining fringe is discarded at render.
- Better textures: renderer sRGB output explicit; tiles/backdrop/canvas sprites get max anisotropy + trilinear mipmaps (painterly surfaces stay sharp at grazing angles); pixel sprites keep Nearest/no-mipmap per v0.5.1 decision.
- Fix characters cut partially: innkeeper was inside the counter box (lower half occluded) — moved to west end of bar; patrons were behind tabletops — standing clear of tables; mom clear of stool/barrels, cat out from under round table; all feet raised +.04-.05m above tatami (bottoms at y=0 were sliced by floor planes); dodge-down crouch y .62 -> .95 (was -.43m under floor). Sprites are now opaque alpha-cutouts (transparent:false, alphaTest .5, renderOrder 10, frustumCulled off) for correct depth vs furniture. NPC body colliders added; dialogue camera frames speaker full-body (examinables no longer fall into battle camera).
- Idle breathing animation: every character breathes (scaleY 1.000-1.015, bob +/-.01m, sway ~.01rad, ~2.4s period phase-offset per character; dummy slower hover, cat faster, bard/patrons sway more). Speaker breath damps under talk bounce; battle stance breathes faster/deeper; prefers-reduced-motion disables. Pure math in core/idle.js (+tests). Reaction leans/talk bounce now apply after billboard lookAt — previously lookAt overwrote every rotation.z tween, so reactions never rendered.

## v1.1.0
- Adapted free resources (see ATTRIBUTION.md; CC BY-SA data in data/, separate from code):
  - OpenJLPT N5+N4 (CC BY-SA 4.0): 1,304 vocab / 253 kanji / 179 grammar, trimmed to ~420KB. Notebook dictionary search (word/reading/romaji/English, example sentences) + N4 town-preview word pool. Core: core/dictionary.js.
  - KanjiVG N5 (CC BY-SA 3.0): 84 kanji / 501 strokes as normalized polylines (~117KB). Dummy menu kanji practice; riposte draw randomly uses a learned N5 kanji half the time, direction strokes as fallback. Core: core/kanji-strokes.js.
  - FSRS scheduler (algorithm from ts-fsrs, MIT; reimplemented, default FSRS-5 weights): review cards for directions/phrases/vocab/songs/kanji, persisted additively in save v1 (cards), due queue in notebook, daily review at notice board. Core: core/fsrs.js.
  - WanaKana-style romaji->kana (MIT-inspired, original implementation): free-typing reply in NPC/patron/register dialogue with live kana preview, checked good/bonk/wrong. Core: core/wanakana-lite.js.
- Offline/file://: dictionary + stroke data fail soft to empty; tavern game unchanged.

## v1.0.2
- Player 8-direction facing: sprite now turns with movement vector (profile/back/three-quarter views), idle keeps last facing; battle/cellar set east profile facing the dummy. Previously player was static front-facing in all directions.

## v1.0.1
- Fix HP loss showing after a successful dodge: held movement-arrow auto-repeat no longer answers the next dodge phase (fresh press required), 180ms deadline grace so a correct input at the timer boundary counts as a dodge, stale dodge buttons cleared on answer. Successful dodge = zero HP loss.
- Fix backdrop strip above tavern walls in dialogue/battle cameras: walls/beams raised 5 -> 8, scene plate fitted inside back wall (14x7.84, floor to y=7.84).
- Fix interaction targeting: single nearest-interactable resolver shared by prompt and E/tap; truly nearest NPC/examinable/dummy within radius wins instead of fixed priority order.
- HUD crowding: Notebook/Record/Photo/Register/Reset grouped into compact wrapping toolbar; under 640px toolbar wraps beside title and meters take a full-width row below, clear of dialogue.
- Player sprite replaced with Michael 8-direction pixel sprite (199px tall per facing, same native height as Af-chan; black tee, charcoal pants). DIR_ASPECT player row updated to new trimmed widths; world scale unchanged (2.1).

## v1.0.0
- Tavern complete. Other patrons: 3 meter-free NPCs at tables with distinct registers — casual drunk ゴロー (slang, teaches 乾杯), polite traveler (teineigo, teaches 駅), old regular (dialect-lite, teaches 昔). 6 phrases each, same 4-choice engine, correct reply adds word + mastery. Content in content/ja-tavern.json patrons[] + embedded fallback, unvalidated. Core: core/patrons.js.
- Cellar: inscription gate (6 words) now enters cellar mode — darker room tint, 3-round direction drill vs dummy echo reusing battle dodge (wrong repeats, no HP loss, Esc leaves), reward 地下 vocab + "cellar cleared" notebook stamp persisted additively in save format v1 (cellarCleared). Core: core/cellar.js.
- Bard canvas sprite detail upgrade (gradient robe, trim, face, feathered hat, lute strings) — still code-only, no new binary assets.
- Pending post-1.0: native validation freeze, pre-generated TTS, Tripo GLBs.

## v0.9.0
- Song-lyrics bard mode: bard NPC by the fireplace (canvas sprite, lute). Two public-domain songs (さくら さくら Sakura Sakura, 故郷 Furusato), 4 lines each in content/ja-tavern.json songs[] + embedded fallback. Per line: TTS at slow rate -> guess meaning (4 choices) -> cloze missing word (4 choices) -> reveal with gloss; cloze word enters vocab, correct cloze earns mastery. Score per song, replay allowed. Core logic in core/songs.js, tests in tests/songs.test.mjs. Personal song pack format + copyright rules in docs/SONGS.md (local user-supplied JSON, never committed). Lyrics unvalidated.

## v0.8.0
- Threshold unlock scenes: one-time special dialogue per NPC at affection/approval 25/50/75/100 (8 scenes, Japanese + gloss, unvalidated). Persisted in save format v1 additively (unlocks:{afu,mom}); pre-v0.8 saves default empty and scenes play on next talk. Meter labels show next threshold.
- Paired register scenes: 4 pairs (thanks, sorry to intrude, delicious, see you tomorrow) teaching same meaning casual (Af-chan) vs respectful (mom), via Register 練習 HUD button once both meters reach 8. Correct register +2 to respective meter, register bonk -2, feedback explains the difference. Core logic in core/scenes.js, content in content/ja-tavern.json + embedded fallback.

## v0.7.0
- Persistence: core/save.js save format v1 (mastery, meters, vocab, quest flags, updatedAt) with validation, migration stub, localStorage adapter + in-memory fallback. Autosave debounced 500ms on state change, restore on load, Reset progress button with confirm. Tests: tests/save.test.mjs.

## v0.6.0
- Core extraction: language mechanics moved to engine-agnostic core/ (lexicon, mastery, dialogue, content loader), adapters/ integration guide, tests/. Content pack content/ja-tavern.json now actually loaded at runtime with embedded fallback. No behavior change.

## v0.5.0
- Generated Japanese-Filipino tavern art kit implemented: character sprites (Af-chan, mom, innkeeper, dummy, cat, player), scene plate backdrop, props (maneki-neko, parol, andon). Full kit in assets/ with manifest.

## v0.4.0
- Room build-outs: notice board quest, innkeeper with clarification ordering, tavern cat that responds only to correct Japanese, examinable barrels teaching 8 tavern words, cellar door inscription gate at 6 words.

## v0.3.3
- Rename Afu-chan to Af-chan.

## v0.3.2
- In-game recorder: Record button captures canvas to WebM and downloads the clip.

## v0.3.1
- Talk prompt names the nearest NPC.

## v0.3.0
- Af-chan (12 casual phrases, affection meter) and mom (16 respectful phrases, approval meter) in tavern corners. Register bonks, reaction animation, pitch-shifted TTS. Phrases marked unvalidated pending native check.

## v0.2.1
- Fix overlapping stroke numbers on the draw ghost.

## v0.2.0
- Kanji drawing strike after a correct reply: ghost + stroke numbers fading by mastery, S/A/B/C form grade, 15-35 damage, soft time bonus.
- Animations 2-7: dodge/riposte motion, serious bonk feedback, idle life (breathing lantern, dust), battle-start ritual every fight with tables sliding back, kanji trail. Medium screen shake. Character animation lands with the v0.3 cast.

## v0.1.1
- Fix direction call showing `undefined`: Start button click event was passed as the repeat argument.

## v0.1.0 — Vertical slice: tavern dummy
- HD-2D tavern room in Three.js, responsive mouse + touch.
- Haunted talking training dummy; Storm-style battle camera.
- Dodge QTE = comprehension （左・右・上・下）, riposte = production
  (reply 25 dmg / translate 15 dmg), bonk + slower repeat on failure.
- Scaffold fade by mastery, notebook, Japanese TTS, session-only state.
- Content pack `content/ja-tavern.json` (ja-tavern@1), save format v1.
- Full design plan in `docs/PLAN.md`.
