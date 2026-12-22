# Module-Language-Learning

Learn Japanese by fighting through Artheria. Immersion-first language
learning module: comprehensible input (i+1) + output + feedback + spaced
repetition, disguised as an RPG.

**Current version: v0.9.0** — song-lyrics bard by the fireplace: listen, guess the meaning, fill the cloze word (さくら さくら / 故郷， public domain; personal packs documented in docs/SONGS.md, never committed). — vertical slice. HD-2D tavern room (Three.js,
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

Run: serve this folder statically, e.g. `python3 -m http.server 8000`,
then open http://localhost:8000

Roadmap, design, phrase sets (Af-chan, girlfriend's mom / grandma, keigo),
and versioning: [docs/PLAN.md](docs/PLAN.md)

Assets: procedural canvas sprites and Three.js geometry — no external
asset files. Three.js via CDN (unpkg).

<!-- deploy retry 2026-12-21 -->
