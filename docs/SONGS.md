# Song packs

Song-lyrics mode (v0.9.0): the tavern bard sings a line, you guess the
meaning, fill the cloze (missing word), then the line is revealed and the
cloze word enters your notebook vocab/mastery.

## Shipped songs

The repo ships **public-domain lyrics only**:

- さくら さくら (Sakura Sakura) — traditional
- 故郷 (Furusato) — 1914 school song, public domain

Lyrics are marked unvalidated pending a native-speaker check, same as all
other Japanese in the content pack.

## Personal song packs (local only, never committed)

Songs you personally like are usually still under copyright. Keep those in
a **local, user-supplied pack** on your own machine:

1. Copy the format below into e.g. `content/personal-songs.json`.
2. Add the file to `.gitignore` (or keep it outside the repo entirely).
3. **Never commit or redistribute copyrighted lyrics.** Personal packs are
   for your own study on your own device only.

Format (same shape as `songs[]` in `content/ja-tavern.json`):

```json
[
  {
    "id": "my-song",
    "title": "曲名",
    "titleKana": "きょくめい",
    "romaji": "Kyokumei",
    "origin": "personal pack, local only",
    "lines": [
      {
        "japanese": "歌詞の一行",
        "kana": "かし の いちぎょう",
        "romaji": "kashi no ichigyou",
        "gloss": "One line of lyrics",
        "cloze": {
          "surface": "歌詞",
          "word": "歌詞",
          "kana": "かし",
          "romaji": "kashi",
          "gloss": "lyrics"
        }
      }
    ]
  }
]
```

Rules:

- `cloze.surface` must be an exact substring of `japanese` — it is the
  part blanked out. `cloze.word` is the dictionary form stored in
  vocab/mastery (may differ from `surface`, e.g. surface 花ざかり →
  word 花盛り).
- At least 4 lines across all loaded songs, so guess/cloze choices can
  borrow 3 wrong options from other lines.
- Validate with `validateSongs()` from `core/songs.js` before loading.
- Loading personal packs at runtime (file picker / local fetch) is a
  later slice; v0.9.0 documents the format and ships the two
  public-domain songs through the content pack.
