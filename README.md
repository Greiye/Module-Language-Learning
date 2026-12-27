# Module-Language-Learning

Learn Japanese by fighting through Artheria. Immersion-first language
learning module: comprehensible input (i+1) + output + feedback + spaced
repetition, disguised as an RPG.

**Current version: v1.2.0** — tavern complete: dummy battle, Af-chan + mom register practice with unlock scenes, song-lyrics bard, 3 patrons (casual drunk, polite traveler, dialect-lite old regular), notice-board quest, innkeeper, cat, and the cellar inscription gate opening a 3-round direction drill vs the dummy's echo (reward: 地下 + notebook stamp, persisted). HD-2D tavern room (Three.js,
responsive mouse + touch) with a haunted talking training dummy.

- Explore the tavern (WASD / arrows / touch stick), talk to the dummy (E).
- Battle camera shifts Storm-style behind you.
- **Dodge QTE = comprehension**: the dummy calls a direction in Japanese
  （左・右・上・下）; dodge correctly to prove you understood.
- **Riposte = production**: reply in Japanese for 25 damage, translate
  for 15.
- Wrong = bonk + slower repeat with gloss. No softlock.
- Scaffold fades with mastery: kanji + kana + romaji → kanji + kana → kanji.
- Notebook tracks words and mastery. Progress persists in localStorage (save format v1); Reset progress button clears it.
- Af-chan (casual) and her mom (respectful) unlock special scenes at meter 25/50/75/100. Register 練習 button (both meters 8+) drills the same meaning in casual vs respectful form.
- Patrons at the tables drill other registers (slang / teineigo / dialect-lite), meter-free, each teaches a word. Bard by the fireplace: listen, guess, cloze (さくら さくら / 故郷， public domain; personal packs in docs/SONGS.md, never committed).
- Cellar door opens at 6 notebook words: dark room, 3 correct dodges vs the echo, stamp persists in save format v1.
- v1.2.0 hiragana-first dojo at the dummy: 46 basic + dakuten/combos
  (unlock after basic), 5-new-kana lessons (see+hear -> KanjiVG stroke
  trace -> sound recall, no romaji -> confusable pairs -> word reading),
  mastery-colored chart, romaji fades by mastery, FSRS kana cards,
  katakana gate at 90% basic mastered (not built yet).
- v1.1.0 adapted free resources (ATTRIBUTION.md): OpenJLPT N5+N4 dictionary search in notebook + town-preview pool (CC BY-SA 4.0 data in data/openjlpt/), KanjiVG N5 stroke practice at the dummy (CC BY-SA 3.0 data in data/kanjivg/), FSRS review cards + due queue + notice-board daily review, romaji->kana free-typing replies in dialogue. Data loads async and fails soft offline/file://.

**Pending post-1.0:** native-speaker validation of all phrase sets (still marked unvalidated in-game), pre-generated character TTS replacing browser speechSynthesis, Tripo GLB props replacing procedural low-poly. Tavern scope is complete; expansions (town, dungeon floors, work/city keigo) build on core/.

Run: serve this folder statically, e.g. `python3 -m http.server 8000`,
then open http://localhost:8000

Roadmap, design, phrase sets (Af-chan, girlfriend's mom / grandma, keigo),
and versioning: [docs/PLAN.md](docs/PLAN.md)

Assets: procedural canvas sprites and Three.js geometry — no external
asset files. Three.js via CDN (unpkg).

<!-- deploy retry 2026-12-21 -->
