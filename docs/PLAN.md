# Module-Language-Learning — Plan

Goal: learn Japanese by fighting through Artheria dungeons. Immersion-first,
engine-agnostic module other games can embed.
Repo: https://github.com/Greiye/Module-Language-Learning (checked 2026-12-17:
empty except `.gitattributes` — greenfield, no stack to conform to yet).

## Thesis

Immersion alone is not enough. The settled synthesis: **comprehensible input
(i+1) + output + feedback + spaced repetition**. Input builds comprehension;
producing language forces noticing gaps; feedback stops errors fossilizing;
SRS schedules re-encounters before forgetting. Every mechanic below maps to
one of those four. If a feature maps to none, cut it.

Design target: each new sentence contains **exactly one new element** (word,
particle, or form) inside otherwise-known language, shown in a scene that
makes it guessable. Scaffold fades: English → mixed EN/JP → JP + furigana →
JP only.

## What to steal / what to avoid

| Example | Steal | Avoid |
|---|---|---|
| Duolingo | Micro-sessions, visible path, streak/habit loop | Translation drills that don't transfer to conversation; hearts/punishment |
| Google Translate | Tap-any-word gloss *in place*, never leave the scene | Full-sentence translate button as a crutch — gloss words, not sentences |
| Pingo / Praktika / Sakura Speak | AI NPCs you speak to; correction as recast mid-flow; tutor memory of your mistakes/level | Generic roleplay scenarios; unconstrained AI Japanese (hallucination risk) |
| Bunpro | Grammar SRS as cloze production: fill the missing particle/form in a real sentence | Recognition-only flashcards |
| Kanshudo | Kanji+vocab+reading+games in one learner model | Breadth over depth; a second app to maintain |
| Fujiyama | Type/collect a word → instant card (reading, meaning, example, TTS); style variants (casual/polite) | AI-generated examples as canonical truth |
| Wagotabi | Language introduced in the order the journey needs it; voiced NPC dialogue, quests solved by understanding | Content stops at N5; tourist curriculum |
| Hiragana Forbidden Speech | Dialogue starts English, converts to Japanese word-by-word as you learn | 18h of authored content before the system proves out |
| Shashingo | Photograph/examine object → it becomes your flashcard with audio | Vocab with no grammar or use |
| Learn Japanese to Survive | Enemies *are* the kana/kanji; defeat by reading them | Quiz wearing an RPG costume; battle = multiple choice |
| Chants of Sennaar / Heaven's Vault | Notebook: guess a meaning, guess shows inline, confirm in batches; wrong guesses persist and get corrected by later context; language gates doors/mechanisms | Fictional language — we teach a real one, so guesses need a check |
| LAGA | **Story Mode / Learning Mode toggle**; NPCs speak target language, click for translation; self-made dictionary; exercises generated from the game's own dialogue; typing minigame | Note: Japanese is struck through on its page (not currently offered); 2h story vs 5–10h learning mode shows the authoring cost |
| Lost Abroad Café | Language as job requirement: you *must* understand to buy equipment, serve customers, grow the business; **underspecified orders** — customer omits hot/iced/size, you must ask the follow-up question and understand the answer; per-language cultural rebuild, not reskin (Italian espresso vs Korean 아아); fully offline; Japanese available — playable reference | Management-sim scope; service vocabulary only |
| Lingonesia | **Local AI stack**: fine-tuned small LLM (llama.cpp) as villagers + Whisper STT + Piper TTS, no cloud/subscription; **"AI proposes, game decides"** — quests/prices/progress are deterministic logic, a confused NPC can't break the save; NPC memory + gossip, routines, moods; input ladder (speak / type / 4-choice Easy mode); A1→A2 in 20 units, daily picture-card review, exportable notebook | No Japanese (ES/EN/FR/DE); heavy — ~5 GB, GPU recommended; beginner ceiling |
| ASL Classroom | Embodied production with form feedback: virtual teacher watches your hands (Quest 2), 20+ moving gestures, not just static alphabet; tells you what was right and what to fix | VR hardware gate; single-modality. JP analogue: kana stroke-order tracing with form feedback, pitch-accent feedback on speaking |

LAGA is the closest structural match: a real game first, learning layer
toggleable, exercises derived from dialogue you already played. Artheria
adds what LAGA lacks: combat as the output/feedback loop and SRS scheduling
what reappears.

## Core loop (dungeon)

1. **Explore (input)** — signs, item names, enemy names, inscriptions in JP.
   Tap = word gloss + audio. Examining an object collects it (Shashingo).
2. **Encounter (comprehension under pressure)** — enemy telegraphs in JP:
   「ひだりから こうげき！」. Understanding = choosing the right counter.
   Wrong read = damage, not a quiz fail screen.
3. **Act (output)** — casting, negotiating, opening sealed doors requires
   producing the phrase: type it, assemble it from tiles, or say it (STT,
   optional). Cloze form for grammar (Bunpro): 「ドア＿ あけて」→ を.
4. **Notebook (hypothesis)** — unknown words collect with your guessed
   meaning shown inline (Sennaar). At rest points, batch-confirm guesses
   against pictures/scenes. Confirmed words lose furigana/gloss by default.
5. **Camp/rest (SRS)** — due reviews return as camp events: the innkeeper
   asks, a sparring partner drills, yesterday's enemy reappears. FSRS
   scheduling; cap new items/day so review debt never walls the game.

Hard rules:
- **Never softlock on language.** Wrong = cost (HP, time, noise, worse
  price), never a blocked door with no other route. A brute-force path
  always exists; the language path is cheaper/faster/richer.
- **Death teaches** (Souls-like, fits Artheria): the thing that killed you
  is named, glossed, and scheduled for review.
- **Environmental first**: meaning from scene/object/action before any
  English appears. Gloss is the fallback, not the teacher.
- **Underspecification is a mechanic** (Lost Abroad): NPCs omit key details
  — which door, how many, hot or iced — and progress comes from asking the
  right clarification question in Japanese and understanding the answer.
  Question forms (〜ですか、どっち、 いくつ) are therefore early curriculum,
  not late grammar.
- **Input ladder, always** (Lingonesia): speak → type → assemble tiles →
  4-choice. Same encounter, player picks the rung; SRS credit scales with
  rung. No rung gates progress.
- **AI proposes, game decides** (Lingonesia): any LLM NPC only proposes
  dialogue; quests, prices, damage, and progress are deterministic logic
  over the curated pack. A confused NPC can never break the save or teach
  wrong Japanese as fact.

## Two curricula, one engine

- **Dungeon track** — survival semantics: directions, numbers, colors,
  body parts, weapons, open/close/left/right/danger, enemy verbs.
- **Town track** — social Japanese for real conversation (the actual goal):
  greetings, feelings, food, plans, casual vs polite register. Inn/market
  NPCs are the Praktika-style speaking partners, constrained to known vocab.

Same lexicon/grammar/SRS underneath; different content packs.

## Curriculum staging

- Floor 0: hiragana as enemies/inscriptions (Survive model), ~30 words.
- Floor 1: katakana loot/items, particles は・が・を・に・へ as door/lever
  mechanics, numbers for prices/counts.
- Floor 2+: N5 vocab/grammar by dungeon theme; kanji introduced only for
  words already known by sound (reading known words, not memorizing glyphs).
- Town unlocks parallel from Floor 1.

## Architecture (engine-agnostic)

```
content packs (JSON, authored, versioned)
  lexicon.json    id, jp, kana, romaji?, gloss, audio, jlpt, tags, scene refs
  grammar.json    id, pattern, cloze templates, explanation, prerequisites
  dialogue.json   lines tagged with lexicon/grammar ids they use
  encounters.json telegraphs, counters, required comprehension
core (pure TS, no engine deps)
  learner model   per item × skill (recognize / produce / listen): FSRS state
  scheduler       due queue, new-item cap, i+1 sentence filter
  gloss service   word lookup, furigana fade by mastery
  notebook        guesses, batch confirmation
adapters (host game implements)
  onExamine / onCombatTurn / onDialogue / onRest / onLoot hooks
  TTS (pre-generated audio preferred), STT optional, AI NPC optional
```

- **Curated corpus is canonical.** AI may generate practice variations only
  from known lexicon/grammar, validated against the pack; never free-form
  teaching. (Praktika/Pingo risk, avoided.)
- **Local-first AI option** (Lingonesia pattern): small fine-tuned model via
  llama.cpp + Whisper STT + Piper TTS runs offline, no subscription, NPC
  memory/gossip stored in the learner save. Cloud LLM is an adapter swap,
  same propose/decide boundary. Ship MVP with neither; add local stack at
  v0.3 so the module never depends on a server staying up (Lost Abroad's
  Community Edition exists because their server didn't).
- Learner state is one save file, portable across games — that's the module.
- Romaji: available early, auto-fades; never the primary display.

## MVP (v0.1) — prove the loop, not the content

- 1 dungeon floor + 1 inn room. Hiragana set, 50 words, 5 grammar points.
- Mechanics: examine-collect, telegraph-counter combat, cloze doors,
  notebook guess/confirm, camp SRS review, Story/Learning toggle.
- No AI, no STT, pre-generated TTS. Text input + tile assembly only.
- Success metric: words retained at 1 day / 7 days without out-of-game
  study; % of telegraphs read correctly by floor end; session length
  before review debt feels like grind.

## Phases

1. **v0.1** MVP above, standalone demo page.
2. **v0.2** Artheria integration via hooks; town track pack 1; katakana.
3. **v0.3** STT speaking to NPCs (constrained vocab), AI variation generator.
4. **v1.0** Content pack format documented for other games/languages;
   second language pack proves generality (Japanese-first, not Japanese-only).

## Decisions (2026-12-17, Michael)

- **Presentation:** HD-2D (3D room, 2D sprites) now; 3D RPG later.
- **Platform:** Web. Free/CC0 assets (Kenney / itch.io), custom dummy.
- **Setting:** tavern room. **NPC:** haunted training dummy, speaks mostly
  Japanese; English leaks through when pleased.
- **First lesson:** combat directions ひだり・みぎ・うえ・した.
- **Kanji drawing:** player draws the kanji (左・右・上・下) as the wooden
  sword strike — stroke order is the attack animation and the production
  test in one.
- **Battle camera:** Naruto Ninja Storm 4 style arena — over-shoulder,
  facing the dummy, circling. Explore mode is HD-2D tavern; battle shifts
  camera in the same room.
  - **Dodge QTE = comprehension.** Dummy attacks with a kanji/phrase;
    dodging left/right correctly means you understood it.
  - **Riposte/counter QTE = production.** Translate the phrase for normal
    damage; *reply* to it in Japanese for more damage.
- **Failure:** bonk (HP cost) + dummy repeats slower, furigana/gloss fades
  in. No softlock.
- **Room:** dummy + 5–8 examinable objects (collectible vocab); open to
  further build-out suggestions.
- **Persistence:** session-only until the loop proves fun. SRS save comes
  after.
- **Input:** mouse + touch, responsive design (drawing, dodge, riposte all
  work on both).
- **Grandma = girlfriend's mom.** One character, respectful register.
- **Characters fictional**, except girlfriend character's name: **Afu-chan**.
- **Tech:** Three.js (true HD-2D + arena camera; room geometry carries to
  the 3D RPG).
- **Voice:** pre-generated TTS per phrase; pitch accent marked in notebook.
- **Text:** kanji + furigana + romaji, fading by per-word mastery;
  textbook-style Japanese font for stroke order.
- **Meters:** dummy HP, girlfriend affection, mom approval — one feedback
  shape, three skins.
- **Session:** free roam, no forced end.
- **Content validation:** native-speaker check; Michael to arrange, pending.
- **Assets:** specific CC0 packs + attribution tracking.
- **Scope:** all of the above is v0.1 — dummy, girlfriend, mom, room
  build-outs. No cut line.
- **Room build-outs accepted (all):** notice board (read JP quest to unlock
  it), menu board + innkeeper (underspecified order → clarification
  questions), barrels/crates (examinable vocab that returns as review),
  tavern cat (only responds to correct Japanese), cellar door (inscription
  gate, opens when notebook confirms enough words), other patrons at
  different levels/registers.
- **Girlfriend character:** simple romance phrases, casual register.
- **Girlfriend's mom / grandma character:** visiting-the-family Japanese,
  polite register — cooking, offering help around the house, helping cook,
  hobbies, art, recent events and her thoughts, and meta-learning phrases
  ("How do you say this in Japanese?"). Register contrast is a teaching
  point: same intent, casual form for girlfriend, polite form for mom.

## Phrase sets — girlfriend & her mom (2026-12-17)

### Girlfriend (casual register)
| Japanese | Romaji | Meaning |
|---|---|---|
| すきだよ | suki da yo | I like/love you |
| あいたかった | aitakatta | I missed you (wanted to see you) |
| かわいいね | kawaii ne | You're cute |
| きれいだね | kirei da ne | You're beautiful |
| いっしょに いよう | issho ni iyou | Let's stay together |
| てを つないで いい？ | te wo tsunaide ii? | Can I hold your hand? |
| ありがとう、うれしい | arigatou, ureshii | Thank you, I'm happy |
| だいじょうぶ？ | daijoubu? | Are you okay? |
| むりしないでね | muri shinaide ne | Don't push yourself |
| また あしたね | mata ashita ne | See you tomorrow |

### Girlfriend's mom / grandma (respectful register — keigo)

Respect is a hard requirement, not flavor: Michael must not be disrespectful
to his girlfriend's mom. Three layers, taught in order:
1. **Teineigo** (です・ます) — polite baseline, always on with her.
2. **Sonkeigo** — raise *her* actions （お座りください, なさる, いらっしゃる).
3. **Kenjougo** — lower *your own* actions （いただく, させていただく,
   お持ちします). Offering help humbly is the core move: not
   「手伝います」 ("I'll help") but 「お手伝いさせてください」
   ("please allow me to help").

Rules the game enforces as social bonks:
- Never casual form, never あなた (use お母さん / name + さん).
- Commands to her are softened: 座ってください → どうぞお座りください.
- Receiving food/help uses いただく, never もらう.
- Entering her home: お邪魔します (ojama shimasu, "I intrude").
- Before eating: いただきます. After: ごちそうさまでした.
- Leaving: お邪魔しました、ありがとうございました.

Cooking:
| Japanese | Romaji | Meaning |
|---|---|---|
| いただきます | itadakimasu | (before eating) I humbly receive |
| とてもおいしいです | totemo oishii desu | It's very delicious |
| これは何ですか？ | kore wa nan desu ka? | What is this? |
| 作り方を教えていただけますか？ | tsukurikata wo oshiete itadakemasu ka? | Could you teach me how to make it? |
| もう少し頂いてもいいですか？ | mou sukoshi itadaite mo ii desu ka? | May I have a little more? |
| もうお腹いっぱいです。ごちそうさまでした | mou onaka ippai desu. gochisousama deshita | I'm full. Thank you for the meal |

Helping around / cooking help:
| Japanese | Romaji | Meaning |
|---|---|---|
| 何かお手伝いできることはありますか？ | nanika otetsudai dekiru koto wa arimasu ka? | Is there anything I can help with? |
| お手伝いさせてください | otetsudai sasete kudasai | Please allow me to help |
| 洗い物をさせてください | araimono wo sasete kudasai | Please let me do the dishes |
| お持ちします | omochi shimasu | I'll carry that (humble) |
| どうぞお座りください | douzo osuwari kudasai | Please, have a seat |
| ご無理なさらないでください | gomuri nasaranai de kudasai | Please don't push yourself |

Hobbies / art:
| Japanese | Romaji | Meaning |
|---|---|---|
| ご趣味は何ですか？ | goshumi wa nan desu ka? | What are your hobbies? |
| 絵を描くのが好きです | e wo kaku no ga suki desu | I like drawing |
| 素晴らしいですね | subarashii desu ne | That's wonderful |
| どなたが作られたんですか？ | donata ga tsukurareta n desu ka? | Who made this? (respectful) |

Recent events / her thoughts:
| Japanese | Romaji | Meaning |
|---|---|---|
| お元気ですか？ | ogenki desu ka? | How are you? |
| いかがお過ごしですか？ | ikaga osugoshi desu ka? | How have you been? |
| どうお考えですか？ | dou okangae desu ka? | What do you think? |
| そうなんですね | sou nan desu ne | I see |
| それは大変でしたね | sore wa taihen deshita ne | That must have been tough |

Meta-learning (learn more Japanese, in Japanese):
| Japanese | Romaji | Meaning |
|---|---|---|
| これは日本語で何と言いますか？ | kore wa nihongo de nan to iimasu ka? | How do you say this in Japanese? |
| 〜は日本語で何ですか？ | ~wa nihongo de nan desu ka? | What is ~ in Japanese? |
| もう一度ゆっくり言っていただけますか？ | mou ichido yukkuri itte itadakemasu ka? | Could you say it again, slowly? |
| 書いていただけますか？ | kaite itadakemasu ka? | Could you write it down? |
| 意味は何ですか？ | imi wa nan desu ka? | What does it mean? |
| 教えていただけますか？ | oshiete itadakemasu ka? | Could you teach me? |
| 日本語を勉強しています | nihongo wo benkyou shite imasu | I'm studying Japanese |
| まだ上手じゃありませんが、頑張ります | mada jouzu ja arimasen ga, ganbarimasu | I'm not good yet, but I'll do my best |

Note: 「何々の日本語は…」 is close but the natural form is
「〜は日本語で何と言いますか」 — で marks the language you say it *in*.

## Versioning (2026-12-17)

Git in `Greiye/Module-Language-Learning`. Each slice is a minor version,
tagged when playable; `main` always runs.

| Version | Slice |
|---|---|
| v0.1.0 | Room + movement + dummy dodge/riposte (directions) |
| v0.2.0 | Kanji drawing strike |
| v0.3.0 | Afu-chan + mom dialogue, register bonks, meters |
| v0.4.0 | Room build-outs (board, innkeeper, cat, cellar, patrons) |
| v1.0.0 | Full v0.1 scope as originally specced, native-checked phrases, TTS |

- Patch (v0.1.1) = fixes/tuning only, no new systems.
- Feature branches per slice (`feat/dummy-combat`), merge to main, tag.
- Content packs version separately (`content/ja-tavern@1`) — phrases can
  update without a code release, and the module stays reusable.
- Learner save format carries its own version field from day one, even
  session-only, so persistence later doesn't break old saves.

### Industry mapping & full scope

Scope (Michael, 2026-12-17): keep adding until he can travel to Japan and
live as a local — all aspects of the language. That is not a version; in
industry terms it is a **live-service roadmap**. No shipped game teaches
full fluency in 1.0; the honest structure is a complete 1.0 plus expansions,
each expansion a life domain / JLPT band.

| Industry term | This project | Language scope |
|---|---|---|
| Vertical slice | v0.1.0 dummy combat | Directions, comprehension reflex |
| Alpha (0.x) | v0.2–0.4 slices | Kanji drawing, family dialogue, tavern |
| Beta | v0.9 feature-complete tavern, native check + TTS in | N5 core, keigo basics |
| 1.0 launch | Tavern complete | Survive + family visit: greetings, food, help, feelings |
| Expansion 1 | Town (market, inn, station) | N4: shopping, directions, time, weather |
| Expansion 2 | Dungeon floors | N4–N3: combat/status vocab, reading signs/notices |
| Expansion 3 | Work & city life | N3: jobs, housing, phone, bureaucracy, keigo full |
| Expansion 4 | Social depth | N2: nuance, dialect, humor, news, her family's full conversation |
| Live ops | Seasonal events, new patrons/quests | N1 maintenance, native-speed listening |

"Live as a local" ≈ N2 conversational + domain vocab (ward office, clinic,
workplace). Realistic horizon: years of content, which is why content packs
version separately and the engine must not care which pack is loaded.

### Song lyrics mode (2026-12-18, Michael)

Listen to Japanese songs, understand the lyrics, put that into the game.
- Tavern bard / jukebox as the diegetic source; songs are listening
  encounters, not a separate app screen.
- Loop: listen line → guess meaning (notebook) → cloze the missing word
  while it plays (karaoke timing) → line unlocks with furigana/gloss →
  words enter the same lexicon/SRS as combat and dialogue.
- Repeated chorus = built-in spaced repetition; melody is a memory hook
  (dual coding). Singalong with STT scoring is a later rung, optional.
- Copyright: ship only public-domain / licensed / original songs in the
  repo. Songs Michael personally likes can be a local, user-supplied pack
  (audio + lyrics he provides), never committed or redistributed.
- Difficulty: start with slow, clear vocals and high-frequency words;
  scaffold fades romaji → kana → kanji as with all text.

- Authoring cost is the real boss (LAGA: 2h story → 5–10h learning). Mitigate:
  exercises/telegraphs generated from tagged dialogue, not hand-written.
- Review debt kills fun → hard daily new-item cap, reviews disguised as play.
- STT frustration → speaking always optional, never gates progress.
- AI Japanese errors → curated corpus only, AI constrained + validated.

### Animation plan (2026-12-20, Michael)

Sprites are static canvas drawings; animation is what sells telegraphs,
bonks, and character. Priority order:
1. **Dummy telegraph lean** — dummy leans/raises arm toward the called
   direction; lean fades as mastery rises (scaffold fade in animation).
   This is a learning mechanic, not decoration.
2. **Player dodge/riposte motion** — slide/hop in dodged direction, sword
   swing arc on riposte, hit-stop + screen shake scaled by damage
   (reply 25 shakes more than translate 15).
3. **Bonk feedback** — dummy arm swing, player flash + knockback, straw
   particles.
4. **Idle life** — dummy sway/bob (exists), player breathing, fireplace
   flicker (exists), dust motes, lantern sway.
5. **Character animation** — Afu-chan/mom idle, talk bounce, reaction
   faces (pleased/correcting) tied to register bonks; cat tail/ear flicks.
6. **Transitions** — battle start ritual: dummy hops off stand, tables
   slide back, camera swings to arena. Cellar door creak + light spill.
7. **Kanji strike (v0.2)** — drawn stroke becomes the sword trail; stroke
   order animates along the slash path.
Tech: procedural transform animation (lean, squash, arc) in Three.js first;
sprite-sheet frames later if needed. Frame data tied to QTE windows so
animation timing *is* the difficulty dial.

Selected 2026-12-20: animations 2–7 (dodge/riposte motion, bonk feedback,
idle life, character animation, transitions, kanji strike trail).
Item 1 (dummy telegraph lean) not selected.

v0.2 planning (2026-12-20): Q2 stroke guidance selected — ghost outline +
stroke-order numbers at low mastery, fading to ghost only, then blank
canvas from memory. Guidance fade is part of the animation changes:
ghost strokes animate in order as the demonstration before the player draws.
Other v0.2 questions (draw timing, scoring, timer, kanji set, animation
order, Afu-chan/mom timing) still open.
