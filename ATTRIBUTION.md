# Attribution — adapted free resources (v1.1.0)

Game code is original. The datasets below are third-party, kept in
`data/` separate from code, and remain under their own licenses.
Derivative datasets must be distributed under the same license
(ShareAlike). Do not merge this data into code files.

## OpenJLPT — `data/openjlpt/` (CC BY-SA 4.0)

Contains data from [OpenJLPT](https://github.com/evanclan/OpenJLPT)
(CC BY-SA 4.0), which uses JMdict and KANJIDIC2 (EDRDG), Jonathan
Waller's JLPT lists, and Tatoeba.

- License: https://creativecommons.org/licenses/by-sa/4.0/
- Subset: JLPT N5+N4 vocab (1,304), kanji (253), grammar (179),
  trimmed for bundle size (meanings/examples capped; each file's
  `_meta` records source/license). This trimmed dataset is a
  derivative work distributed under CC BY-SA 4.0.
- Upstream: JMdict / KANJIDIC2 © Electronic Dictionary Research and
  Development Group (CC BY-SA 4.0, https://www.edrdg.org/);
  Jonathan Waller JLPT lists (CC BY, https://www.tanos.co.uk/jlpt/);
  Tatoeba example sentences (CC BY 2.0 FR, https://tatoeba.org).
- JLPT levels are community approximations; JLPT publishes no
  official lists since 2010.

## KanjiVG — `data/kanjivg/n5.json` + `data/kanjivg/hiragana.json` (CC BY-SA 3.0)

Stroke-order data from [KanjiVG](https://kanjivg.tagaini.net/)
(https://github.com/KanjiVG/kanjivg), copyright Ulrich Apel,
licensed CC BY-SA 3.0: https://creativecommons.org/licenses/by-sa/3.0/

- Subsets: 84 N5 kanji (n5.json) and 75 hiragana — 46 basic + 25
  dakuten + small ゃゅょっ (hiragana.json, v1.2.0). SVG paths sampled
  to normalized polylines (109×109 viewBox ÷ 109) — derivative works
  under CC BY-SA 3.0.

## FSRS algorithm — `core/fsrs.js` (MIT)

Scheduler implemented from the published FSRS algorithm as in
[ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)
(open-spaced-repetition, MIT license), default FSRS-5 weights.
No ts-fsrs code vendored; formulas reimplemented.

## WanaKana — `core/wanakana-lite.js` (MIT)

Romaji→kana conversion inspired by
[WanaKana](https://github.com/WaniKani/WanaKana) (WaniKani, MIT
license). Original compact implementation; no WanaKana code vendored.
