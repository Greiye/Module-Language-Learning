# Validation audit — source cross-check (2026-12-22)

Status: **source cross-check only. `validated` remains `false`.** Native-speaker
check still required before freeze; this audit does not replace it.

Method: every taught line read in context (prompt → correct reply → wrong-register
reply), checked against modern references: keigo guides (sonkeigo = their action,
kenjougo = own action, teineigo baseline), Jisho dictionary entries, pronoun-usage
references (あなた avoidance, name/title instead), set-phrase references
（お邪魔します / いただきます / ごちそうさまでした), and published song texts
（さくらさくら schoolbook verse; 故郷 1914 text).

Scope checked: ~260 content-pack strings (directions, vocab, Af-chan 12 + mom 16
phrases, 8 unlock scenes, 4 register pairs, 2 songs × 4 lines, 3 patrons × 6)
plus 119 Japanese-bearing lines in `src/main.js` (dummy, innkeeper, cat, board,
barrels, cellar, bard, notebook).

## Corrections

### Mom keigo / register (highest risk)
| Was | Now | Why |
|---|---|---|
| 立ってないで座って → どうぞお座りください | あら、立ったままでごめんなさいね → どうぞお座りください | Role reversal: mom told player to sit, player told mom to sit. Sonkeigo request お〜ください is for her action; scene now has her standing. |
| 何か手伝う？ (Need help?) → offer of help | 手伝ってくれる？ (Will you help me?) → 何かお手伝いできることはありますか？ | Prompt/reply mismatch: she was offering help, reply offered help back. |
| これ、私が作ったの → どなたが作られたんですか？ | → お母さんが作られたんですか？素敵ですね | She just said she made it; asking "who made it?" ignored her. 作られた = honorific passive sonkeigo, addressed as お母さん, never あなた. |
| それは何て言うの？ → これは日本語で何と言いますか？ | 分からない言葉があったら聞いてね → ありがとうございます。これは日本語で何と言いますか？ | Demonstrative/role mismatch; target phrase kept, scene now coherent. |
| 最近どう？ → いかがお過ごしですか？ | 最近、元気？ → おかげさまで元気です。お母さんはいかがですか？ | いかがお過ごしですか is letter-formal; answering a question with a question. New reply is natural teineigo + return question with title. |
| お持ちします | お荷物、お持ちします | Kenjougo お〜する needs the object/beneficiary stated to read naturally. |
| もう少し頂いてもいいですか？ | もう少しいただいてもいいですか？ | いただく usually kana in this set phrase. |
| まだ上手じゃありませんが | まだ上手ではありませんが | じゃ contraction is casual inside polite speech to mom. |
| 趣味は絵なの → 素晴らしいですね | → いい趣味ですね | Overpraise; natural compliment register. |
| あなたも家族みたいなものよ | 家族みたいなものよ | あなた to a specific person reads cold/distant; drop pronoun. |
| ご飯できたわよ = "Dinner is ready" | = "The meal is ready" | ご飯 is meal/cooked rice, not specifically dinner. |

### Af-chan casual
| Was | Now | Why |
|---|---|---|
| 今日はどうだった？ → ありがとう、うれしい | → 楽しかったよ | Reply did not answer the question. |
| 無理してない？ → むりしないでね | → 大丈夫、無理してないよ | She asked about him; reply deflected to her. |
| てを つないで いい？ | 手をつないでもいい？ | Missing も in 〜てもいい permission pattern; unnatural spacing. |
| あいたかった | 会いたかった | Kana-only ambiguous; kanji form is standard for "I missed you" at reunion. |
| いっしょに いよう / また あしたね | 一緒にいよう / うん、また明日ね | Orthography; added うん to answer 明日も来る？ |
| あなたといると楽しい | 一緒にいると楽しい | Pronoun drop = natural casual. |

### Register pairs
| Was | Now | Why |
|---|---|---|
| じゃましまーす (casual intrude) | おじゃましまーす | Dropping お reads blunt, not playful; おじゃましまーす is the casual set form. |
| 明日またお邪魔します (to mom) | 明日またお邪魔してもいいですか？ | Announcing return visit is presumptuous; ask permission. Note text updated. |

### Patrons
| Was | Now | Why |
|---|---|---|
| かてえなあ | かてえなぁ | Slang spelling of 堅い. |
| ぜひ、乾杯いたしましょう (stiff example) | ぜひ乾杯しましょう | いたしましょう humble volitional unnatural here; stiff example must itself be correct Japanese. |
| 拝見いたしました | 拝見しました | Avoids double-keigo stacking. |
| 大丈夫でいらっしゃいますか (stiff example) | 大丈夫ですか？どうぞお座りください | いらっしゃる does not pair with 大丈夫で; stiff example must be correct. |

### Vocab / songs / hardcoded
| Was | Now | Why |
|---|---|---|
| 飯 めし = "meal / rice" | = "cooked rice / meal" | Jisho order; めし is casual/male-leaning term (flagged below). |
| 兎追いし彼山 小鮒釣りし彼川 | 兎追いし彼の山 小鮒釣りし彼の川 | Lyric error: missing の both places; kana already said かの. |
| 朝日に匂う = "Fragrant in the morning sun" | = "Fragrant and glowing in the morning sun" | 匂う in this lyric also means shining with color. |
| 弥生の空は = "under the March sky" | = "under the spring (Yayoi) sky" | 弥生 is third month of old lunar calendar ≈ spring, not simply March. |
| 猫を探しています。魚をください。 | 猫を探しています。魚を持ってきてください。 | Notice asks to bring fish, not "give me fish". |
| 飲み過ぎ注意。 | 飲み過ぎに注意してください。 | Fragment; full polite caution from innkeeper. |

## Checked and correct (no change)
- Directions 左/右/上/下 readings, replies 左ですね etc.
- Set phrases お邪魔します / いただきます / ごちそうさまでした / お邪魔しました.
- 洗い物をさせてください (kenjougo-flavored offer), 作り方を教えていただけますか？,
  何かお手伝いできることはありますか？, どうぞお座りください (sonkeigo request).
- Register pair cores: ありがとう vs ありがとうございます, おいしい vs とても美味しいです.
- Song kana/romaji otherwise match published texts; 友がき = friends (not 餓鬼).
- Innkeeper 何にしますか？, cat/board/barrel/cellar/dummy lines grammatically sound.
- No あなた remains anywhere in content or main.js; mom addressed as お母さん.

## Still flagged for native check
- めし register note: casual/male-leaning; decide if vocab should teach ご飯 instead.
- Dialect-lite old regular （じゃのう/せい) authenticity and drunk slang naturalness.
- Unlock-scene emotional wording （大好きだよ, 家族へようこそ) tone.
- Whether mom scenes should add お母さん address more often in replies.
- Song gloss nuance and archaic grammar （巡りて, 忘れ難き, 思い出づる) teaching notes.
- All phrase naturalness in real family context — only Af-chan/mom can confirm.
