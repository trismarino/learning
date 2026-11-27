# Japanese Grammar Outline — Tae Kim's Guide Distilled (Chapters 2–6)

> **Source**: Tae Kim's Japanese Grammar Guide (Nov 21, 2012)  
> **Auto-synced from**: [data/grammar-map.json](data/grammar-map.json) via [sync_grammar_outline.py](../scripts/sync_grammar_outline.py)  
> **Coverage**: `71` concepts · `40` reached/practiced (`0` Studio exposures)

Use this outline to pick targets for crafted stories, track variation coverage, and spot prerequisite dependencies without reopening the PDF.

---

## Chapter Index

| Chapter | Focus | Concepts |
| :--- | :--- | ---: |
| **Ch. 2: The Writing System** | Phonetic scripts (Hiragana, Katakana), pitch accent, and how Kanji disambiguates homophones and word boundaries. | 4 |
| **Ch. 3: Basic Grammar** | Core Japanese sentence logic: state-of-being, topic/identifier particles, adjectives, verb classes, verb particles, transitivity, relative clauses, noun particles, and sentence-ending tone. | 15 |
| **Ch. 4: Essential Grammar** | Polite speech, social address, questions, compound clauses, te-form aspect/preparation/trajectory, potential, change (なる/する), conditionals, obligation/permission, desire/volition, quotes, favors, requests, counters, and casual speech. | 27 |
| **Ch. 5: Special Expressions** | Causative/passive voice, keigo, unintentional actions, generic nouns, certainty, amounts/limits, similarity/hearsay, comparisons, ease/difficulty, additional negatives, deduction/hypotheses, time-anchored actions, and unchanged states. | 15 |
| **Ch. 6: Advanced Topics** | Formal written register, expectations/duties, minimum bounds, outward signs of emotion/atmosphere, formal non-feasibility, tendencies, advanced volitional, covered-in suffixes, immediate proximity, and literary wrap-up patterns. | 10 |

---

## Chapter 2: The Writing System

Phonetic scripts (Hiragana, Katakana), pitch accent, and how Kanji disambiguates homophones and word boundaries.

| ID | § | Topic | Band | Status | Studio | Anki (Jlab) |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: |
| `TK-2.1-scripts-intonation` | 2.1–2.2 | Japanese Scripts & Pitch Accent Overview | N5 | `learning` | 0 | — |
| `TK-2.3-hiragana` | 2.3 | Hiragana, Voiced Sounds, Glides, Small っ & Long Vowels | N5 | `learning` | 0 | — |
| `TK-2.4-katakana` | 2.4 | Katakana, Long Dash ー & Foreign Sound Extensions | N5 | `learning` | 0 | — |
| `TK-2.5-kanji` | 2.5 | Kanji Readings (音読み/訓読み), Okurigana & Sound Changes | N5-N1 | `learning` | 0 | — |

### `TK-2.1-scripts-intonation` — Japanese Scripts & Pitch Accent Overview (§2.1–2.2, N5)
- **Patterns**: `かな (Hiragana/Katakana)` · `漢字 (Kanji)` · `高低アクセント (Pitch Accent)`
- **Prerequisites**: None
- **Mental Model**: Japanese uses fixed mora timing (each kana is one equal beat except small や/ゆ/よ glides) plus high/low pitch drops rather than English stress. Without spaces, Kanji marks content roots while Hiragana handles grammar.
- **Core Forms**: Three-script division: Kanji (content roots) + Hiragana (particles, okurigana, grammar) + Katakana (loanwords, emphasis, onomatopoeia).
- **Variation & Nuance Axes**:
  - [ ] mora timing vs English syllable stress
  - [ ] homophone pitch contrast (橋 vs 箸)
  - [ ] unspaced reading via Kanji-Hiragana visual boundaries
  - [ ] mimicking native prosody across polite vs casual speech

### `TK-2.3-hiragana` — Hiragana, Voiced Sounds, Glides, Small っ & Long Vowels (§2.3, N5)
- **Patterns**: `濁点 (゛)` · `半濁点 (゜)` · `きゃ/きゅ/きょ` · `っ (geminate)` · `あ/い/う/え/お vowel extension`
- **Prerequisites**: `TK-2.1-scripts-intonation`
- **Mental Model**: Hiragana encodes every native mora cleanly, including voiced shifts (dakuten), consonant+y glides, the doubled-consonant pause っ, and long vowels (usually う for /o/, い for /e/, with exceptions like おおきい).
- **Core Forms**: Voiced rows (g, z, d, b, p); small や/ゆ/よ on i-column; small っ copies next consonant's closure for 1 beat; vowel length changes word meaning (ここ vs こうこう).
- **Variation & Nuance Axes**:
  - [ ] minimal pairs of short vs long vowels (おばさん vs おばあさん)
  - [ ] geminate っ timing (さき vs さっき)
  - [ ] e+い vs rare e+え (せんせい vs おねえさん)
  - [ ] o+う vs rare o+お (きょう vs おおきい)

### `TK-2.4-katakana` — Katakana, Long Dash ー & Foreign Sound Extensions (§2.4, N5)
- **Patterns**: `ー (long vowel dash)` · `ファ/ティ/ディ/ヴィ/シェ` · `・ (word separator)`
- **Prerequisites**: `TK-2.3-hiragana`
- **Mental Model**: Katakana maps foreign loanwords and emphasis onto Japanese mora phonology—treat loanwords as distinct Japanese vocabulary (with altered pronunciation and sometimes shifted meanings) rather than English read with an accent.
- **Core Forms**: All long vowels use ー; small ア/イ/ウ/エ/オ create non-native pairs like ティ, ディ, ファ, チェ; optional ・ separates words.
- **Variation & Nuance Axes**:
  - [ ] lookalike kana discrimination (シ/ツ and ソ/ン)
  - [ ] Katakana meaning shifts / wasei-eigo (サラリーマン, カンニング)
  - [ ] small-vowel extensions (パーティー, コーヒー, カフェ)
  - [ ] stylistic emphasis in native dialogue

### `TK-2.5-kanji` — Kanji Readings (音読み/訓読み), Okurigana & Sound Changes (§2.5, N5-N1)
- **Patterns**: `音読み (On'yomi)` · `訓読み (Kun'yomi)` · `送り仮名 (Okurigana)` · `々 (iteration mark)`
- **Prerequisites**: `TK-2.3-hiragana`
- **Mental Model**: Kanji carry core meaning: compounds (熟語) usually take Chinese-derived 音読み, while standalone nouns and verbs/adjectives with trailing okurigana take Japanese 訓読み. Okurigana keeps the kanji reading stable across conjugations.
- **Core Forms**: Standalone/okurigana -> 訓読み (食べる, 力); compounds -> 音読み (能力); euphonic compound shifts (一本 いっぽん); nuance-splitting kanji for same reading (聞く vs 聴く); 々 repeats prior kanji (時々).
- **Variation & Nuance Axes**:
  - [ ] kun'yomi standalone vs on'yomi compound (力 vs 能力)
  - [ ] okurigana stability across verb/adj conjugation
  - [ ] rendaku / geminate shifts in compounds (一本, 格好)
  - [ ] multiple kanji for one spoken word (聞く/聴く/訊く, 見る/観る)
  - [ ] special multi-kanji readings (今日 きょう)

## Chapter 3: Basic Grammar

Core Japanese sentence logic: state-of-being, topic/identifier particles, adjectives, verb classes, verb particles, transitivity, relative clauses, noun particles, and sentence-ending tone.

| ID | § | Topic | Band | Status | Studio | Anki (Jlab) |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: |
| `TK-3.2-state-of-being` | 3.2 | State-of-Being (だ / じゃない / だった / じゃなかった) | N5 | `learning` | 0 | 15c / 4l |
| `TK-3.3-wa-mo-ga` | 3.3 | Topic & Identifier Particles (は, も, が) | N5-N4 | `learning` | 0 | 16c / 5l |
| `TK-3.4.2-na-adjectives` | 3.4.2 | Na-Adjectives (な-形容詞) | N5 | `practicing` | 0 | 12c / 2l |
| `TK-3.4.3-i-adjectives` | 3.4.3–3.4.4 | I-Adjectives & the いい/よい Exception | N5 | `practicing` | 0 | 10c / 2l |
| `TK-3.5-verb-basics` | 3.5 | Verb Classes (ru-verbs, u-verbs, Exceptions) & Verb-Final Clause | N5 | `practicing` | 0 | 7c / 3l |
| `TK-3.6-negative-verbs` | 3.6 | Plain Negative Verbs & Existence (ある vs いる) | N5 | `learning` | 0 | 10c / 4l |
| `TK-3.7-past-verbs` | 3.7 | Plain Past & Past-Negative Verbs (た / だ / なかった) | N5 | `practicing` | 0 | 6c / 3l |
| `TK-3.8-verb-particles` | 3.8 | Verb Particles (を, に, へ, で, から/まで) | N5-N4 | `learning` | 0 | 30c / 8l |
| `TK-3.9-trans-intrans` | 3.9 | Transitive vs. Intransitive Verb Pairs | N5-N4 | `practicing` | 0 | 1c / 0l |
| `TK-3.10-relative-clauses` | 3.10 | Relative Clauses & Flexible Japanese Sentence Order | N5-N4 | `practicing` | 0 | 2c / 1l |
| `TK-3.11.2-noun-listing` | 3.11.1–3.11.3 | Noun Listing & Comitative Particles (と, や, とか) | N5 | `practicing` | 0 | 5c / 1l |
| `TK-3.11.4-no-particle` | 3.11.4 | The の Particle: Modification, Omission & Nominalization | N5-N4 | `learning` | 0 | 11c / 7l |
| `TK-3.11.5-explanatory-no` | 3.11.5 | Explanatory Tone (の / のだ / んだ / なんだ) | N4 | `learning` | 0 | 14c / 4l |
| `TK-3.12.1-adverbs` | 3.12.1 | Adverbs from Adjectives & Standalone Adverbs | N5 | `practicing` | 0 | 1c / 0l |
| `TK-3.12.2-sentence-ending-ne-yo` | 3.12.2–3.12.5 | Sentence-Ending Particles (ね, よ, よね) | N5 | `practicing` | 0 | 3c / 1l |

### `TK-3.2-state-of-being` — State-of-Being (だ / じゃない / だった / じゃなかった) (§3.2, N5)
- **Patterns**: `Noun/Na-adj + だ` · `〜じゃない` · `〜だった` · `〜じゃなかった` · `implied state (bare noun)`
- **Prerequisites**: `TK-2.3-hiragana`
- **Mental Model**: Japanese has no verb 'to be' for identity/state: nouns and na-adjectives assert or conjugate state directly. Bare nouns imply state softly, while だ explicitly declares it with assertive force or marks clauses.
- **Core Forms**: Non-past: (だ) / じゃない; Past: だった / じゃなかった. Never attach だ after negative じゃない (or any い-ending).
- **Variation & Nuance Axes**:
  - [ ] bare implied state vs explicit declarative だ
  - [ ] 4-cell polarity × tense grid (だ / じゃない / だった / じゃなかった)
  - [ ] casual question with bare noun rising tone (元気？)
  - [ ] context-omitted subject (学生だ = I/he/she is a student)

### `TK-3.3-wa-mo-ga` — Topic & Identifier Particles (は, も, が) (§3.3, N5-N4)
- **Patterns**: `は (topic)` · `も (inclusive topic)` · `が (identifier / subject)`
- **Prerequisites**: `TK-3.2-state-of-being`
- **Mental Model**: は sets the stage ('as for X...')—even when X isn't the grammatical subject—and lets subsequent sentences drop X. も adds X under the same predicate ('X also'). が pinpoints/identifies an unspecified X answering a silent 'which/who/what?' question.
- **Core Forms**: は (pronounced /wa/); も replaces は to mean 'also' (must match polarity/predicate); が marks the specific identifier (mandatory with question words like 誰が).
- **Variation & Nuance Axes**:
  - [ ] は setting broad context topic (ジョンは明日 = as for John, [exam] is tomorrow)
  - [ ] も with positive vs negative agreement (トムも学生じゃない)
  - [ ] が with question words & answers (誰が学生？ -> ジョンが学生)
  - [ ] contrastive pair 私は学生 vs 私が学生
  - [ ] topic omission once は establishes context

### `TK-3.4.2-na-adjectives` — Na-Adjectives (な-形容詞) (§3.4.2, N5)
- **Patterns**: `Na-adj + な + Noun` · `Na-adj + だ/じゃない/だった/じゃなかった`
- **Prerequisites**: `TK-3.2-state-of-being`, `TK-3.3-wa-mo-ga`
- **Mental Model**: Na-adjectives behave grammatically like nouns—using identical だ/じゃない/だった/じゃなかった conjugations—except they insert な when directly modifying a following noun in positive non-past.
- **Core Forms**: Predicate: 静か(だ) / 静かじゃない / 静かだった / 静かじゃなかった. Pre-nominal: 静かな人, 静かじゃない人, 静かだった人.
- **Variation & Nuance Axes**:
  - [ ] predicative vs pre-nominal な (親切だ vs 親切な人)
  - [ ] conjugated na-adj clauses modifying nouns (魚が好きな人 / 好きじゃない人)
  - [ ] experiencer は + target が + 好き/嫌い
  - [ ] nominalized clause as topic (魚が好きな人は…)

### `TK-3.4.3-i-adjectives` — I-Adjectives & the いい/よい Exception (§3.4.3–3.4.4, N5)
- **Patterns**: `い-adj + Noun` · `〜くない` · `〜かった` · `〜くなかった` · `いい -> よくない/よかった`
- **Prerequisites**: `TK-3.4.2-na-adjectives`
- **Mental Model**: I-adjectives carry built-in predicative assertion in their trailing い, so they NEVER take だ and modify nouns directly without な. Their conjugations all pivot on replacing the final い.
- **Core Forms**: Positive: 高い; Negative: 高くない; Past: 高かった; Past-neg: 高くなかった. Exception いい & かっこいい conjugate from よい -> よくない / よかった / よくなかった. Beware い-ending na-adjectives (きれい, 嫌い).
- **Variation & Nuance Axes**:
  - [ ] direct noun modification without な (高いビル, 高くなかったビル)
  - [ ] 4-cell polarity × tense grid
  - [ ] いい / かっこいい stem-shift to よ-
  - [ ] i-adj vs い-ending na-adj contrast (おいしい vs きれいな / 嫌いな)
  - [ ] descriptive clause modifying noun (値段が高いレストラン)

### `TK-3.5-verb-basics` — Verb Classes (ru-verbs, u-verbs, Exceptions) & Verb-Final Clause (§3.5, N5)
- **Patterns**: `る-verb (一段)` · `う-verb (五段)` · `する / 来る` · `iru/eru u-verb exceptions`
- **Prerequisites**: `TK-3.3-wa-mo-ga`
- **Mental Model**: A single verb is already a grammatically complete Japanese sentence, and the main verb always closes the clause. Every verb belongs to ru-verb (drop る), u-verb (shift final vowel), or the two irregular verbs する and 来る.
- **Core Forms**: Non-る ending -> always u-verb. a/u/o+る -> always u-verb. i/e+る -> usually ru-verb, except iru/eru u-verbs (帰る, 切る, 知る, 入る, 走る, 要る, しゃべる, 減る). Irregular: する, 来る.
- **Variation & Nuance Axes**:
  - [ ] standalone verb sentence (食べる。)
  - [ ] ru-verb vs regular u-verb classification
  - [ ] iru/eru u-verb exceptions (帰る/走る/知る/入る)
  - [ ] irregular する and 来る

### `TK-3.6-negative-verbs` — Plain Negative Verbs & Existence (ある vs いる) (§3.6, N5)
- **Patterns**: `〜ない` · `〜わない (for う-ending)` · `ある -> ない` · `いる -> いない`
- **Prerequisites**: `TK-3.5-verb-basics`
- **Mental Model**: Plain negative verbs shift to an い-ending auxiliary (〜ない) that conjugates like an i-adjective. Existence splits strictly by animacy: ある (inanimate, irregular negative ない) vs いる (animate, regular ru-verb いない).
- **Core Forms**: ru-verb: drop る + ない; u-verb ending in う: う -> わ + ない; other u-verbs: u -> a + ない. Exceptions: する -> しない, 来る -> こない, ある -> ない.
- **Variation & Nuance Axes**:
  - [ ] ru-verb vs u-verb a-stem negative
  - [ ] う -> わない trap (買う -> 買わない)
  - [ ] animate いる/いない vs inanimate ある/ない
  - [ ] irregular する -> しない / 来る -> こない

### `TK-3.7-past-verbs` — Plain Past & Past-Negative Verbs (た / だ / なかった) (§3.7, N5)
- **Patterns**: `〜た / 〜だ` · `う/つ/る -> った` · `む/ぶ/ぬ -> んだ` · `く/ぐ -> いた/いだ` · `す -> した` · `〜なかった`
- **Prerequisites**: `TK-3.6-negative-verbs`
- **Mental Model**: Past tense reflects historical sound smoothing on u-verb endings (and establishes the exact pattern reused later for て-form). Past-negative is completely uniform across every verb: drop い from ない and add かった.
- **Core Forms**: ru-verb: drop る + た. u-verb: す->した, く->いた, ぐ->いだ, む/ぶ/ぬ->んだ, る/つ/う->った. Exceptions: する->した, 来る->きた, 行く->行った. Past-neg: ない -> なかった.
- **Variation & Nuance Axes**:
  - [ ] all 4 u-verb sound-change groups (す / くぐ / むぶぬ / るつう)
  - [ ] 行く -> 行った exception vs regular く->いた
  - [ ] ru-verb vs u-verb past pairs (見る->見た vs 切る->切った)
  - [ ] uniform past-negative (〜なかった, ある->なかった)

### `TK-3.8-verb-particles` — Verb Particles (を, に, へ, で, から/まで) (§3.8, N5-N4)
- **Patterns**: `を (direct object / traversed path)` · `に (target / location of state / time)` · `へ (direction)` · `で (context / means / stage)` · `には / では / へは / は (object as topic)`
- **Prerequisites**: `TK-3.3-wa-mo-ga`, `TK-3.5-verb-basics`
- **Mental Model**: Particles define the exact semantic role of each noun regardless of word order: を marks what the action directly acts on (or moves through), に pinpoints a target/endpoint/existence site, へ aims toward a direction, and で frames the stage or tool used for an action.
- **Core Forms**: を (pronounced /o/); へ (pronounced /e/); location+に/へ/で can take は/も (には, では); direct object を is replaced (never *をは) when topicalized.
- **Variation & Nuance Axes**:
  - [ ] に (pinpoint destination/existence/time) vs で (stage/tool/means of action)
  - [ ] に (destination) vs へ (directional heading) & invalid *医者へなる
  - [ ] を as traversed path with motion verbs (街を歩く, 部屋を出る)
  - [ ] location as topic (図書館には / イタリアレストランでは)
  - [ ] object as topic dropping を (日本語は習う)
  - [ ] 何で (なにで by what means vs なんで why)

### `TK-3.9-trans-intrans` — Transitive vs. Intransitive Verb Pairs (§3.9, N5-N4)
- **Patterns**: `N を V(trans)` · `N が V(intrans)` · `落とす/落ちる, 開ける/開く, 閉める/閉まる, つける/つく, 消す/消える, 入れる/入る, 出す/出る`
- **Prerequisites**: `TK-3.8-verb-particles`
- **Mental Model**: Japanese often splits an event into two paired verbs sharing one kanji: transitive (agent acts on direct object with を) vs intransitive (event happens on its own with が/は, forbidding を except for traversed space).
- **Core Forms**: Transitive takes を (窓を開ける, 電気をつける); Intransitive takes が/は (窓が開く, 電気がつく). Motion location exception: 部屋を出た.
- **Variation & Nuance Axes**:
  - [ ] paired contrasts on identical scenes (電気をつけた vs 電気がついた)
  - [ ] 開ける/開く & 閉める/閉まる & 落とす/落ちる pairs
  - [ ] intransitive + が vs transitive + を particle discipline
  - [ ] motion-verb path exception (部屋を出た)

### `TK-3.10-relative-clauses` — Relative Clauses & Flexible Japanese Sentence Order (§3.10, N5-N4)
- **Patterns**: `[Clause] + Noun` · `[Verb/Adj/じゃない/だった] + Noun` · `Nested clauses`
- **Prerequisites**: `TK-3.4.3-i-adjectives`, `TK-3.7-past-verbs`, `TK-3.8-verb-particles`
- **Mental Model**: Because plain verbs, adjectives, and conjugated states act identically as modifiers, ANY complete plain clause can directly precede and modify a noun—no relative pronouns ('who/which/that') needed. Only plain non-past だ cannot directly precede a noun.
- **Core Forms**: [Verb/Adj/Noun-じゃない/Noun-だった] + Noun. Compound nouns chain directly (国際教育センター). Any pre-verb element order is valid as long as the main verb closes the clause.
- **Variation & Nuance Axes**:
  - [ ] non-past / negative / past verb clause modifying noun (映画を見た人, 食べなかった人)
  - [ ] conjugated noun state modifying noun (学生じゃない人, 子供だったアリス)
  - [ ] nested relative clauses (晩ご飯を食べなかった人は、映画で見た銀行に行った)
  - [ ] relative clause as sentence topic (お弁当を食べた学生が…)
  - [ ] word-order scrambling before main verb

### `TK-3.11.2-noun-listing` — Noun Listing & Comitative Particles (と, や, とか) (§3.11.1–3.11.3, N5)
- **Patterns**: `A と B (exhaustive 'and' / 'with')` · `A や B (vague 'and/or, etc.')` · `A とか B (colloquial vague listing)`
- **Prerequisites**: `TK-3.8-verb-particles`
- **Mental Model**: と lists an exhaustive closed set (or marks a companion you do an action with), whereas や and colloquial とか signal an open-ended sample from a larger implied set.
- **Core Forms**: Noun と Noun; Person と Verb (友達と話した); Noun や Noun; Noun とか Noun.
- **Variation & Nuance Axes**:
  - [ ] exhaustive と vs open sample や
  - [ ] companion と (先生と会った) vs means で
  - [ ] colloquial とか vs written や

### `TK-3.11.4-no-particle` — The の Particle: Modification, Omission & Nominalization (§3.11.4, N5-N4)
- **Patterns**: `A の B` · `pronoun omission (ボブのだ)` · `Clause + の (nominalizer)` · `Na-adj + なの`
- **Prerequisites**: `TK-3.10-relative-clauses`
- **Mental Model**: の narrows a following noun (left-to-right modifier chain: 'B of A') and can stand in as a generic pronoun ('one/thing/event'), letting whole clauses act as grammatical nouns—provided the sentence truly predicates on the event/object rather than a specific person.
- **Core Forms**: N1 の N2; redundant N2 omitted (誰の？); Verb/い-adj + の; Na-adj + なの; alternative generic nouns 物 (object) / こと (event).
- **Variation & Nuance Axes**:
  - [ ] chained modification order (アメリカの大学の学生)
  - [ ] context-omitted noun replacement (ボブのだ / 白いの)
  - [ ] clause nominalization with の vs こと
  - [ ] na-adj retaining な before の (静かなのが)

### `TK-3.11.5-explanatory-no` — Explanatory Tone (の / のだ / んだ / なんだ) (§3.11.5, N4)
- **Patterns**: `〜の / 〜のだ / 〜んだ` · `Noun/Na-adj + なの/なんだ` · `〜んじゃない？` · `〜んだった`
- **Prerequisites**: `TK-3.11.4-no-particle`
- **Mental Model**: Attaching explanatory の/んだ frames the whole sentence as an explanation, underlying reason, or seeking confirmation ('the thing is...' / 'is it that...?') rather than neutral new information.
- **Core Forms**: Verb/い-adj + の(だ)/んだ; Noun/Na-adj + なの(だ)/なんだ. Conjugates on either clause or trailing だ (〜んじゃない / 〜んじゃなかった).
- **Variation & Nuance Axes**:
  - [ ] neutral statement vs explanatory んだ (忙しい vs 忙しいんだ)
  - [ ] soft feminine の vs masculine/neutral のだ・んだ vs gender-neutral question の？
  - [ ] seeking confirmation/expectation (あるんじゃない？ / ないんじゃない？)
  - [ ] regret/should-not-have nuance (食べるんじゃなかった)

### `TK-3.12.1-adverbs` — Adverbs from Adjectives & Standalone Adverbs (§3.12.1, N5)
- **Patterns**: `い-adj -> く` · `Na-adj + に` · `たくさん / 全然 + neg / 結構`
- **Prerequisites**: `TK-3.4.3-i-adjectives`, `TK-3.8-verb-particles`
- **Mental Model**: Adjectives convert systematically into adverbs—い-adjectives shift い→く and na-adjectives target a state via に—and can sit anywhere before the verb they modify.
- **Core Forms**: い-adj: drop い + く (早く); Na-adj: + に (きれいに / 静かに); Standalone adverbs take no particle (全然 + negative, たくさん).
- **Variation & Nuance Axes**:
  - [ ] i-adj く adverb (早く / 大きく) & scope flexibility
  - [ ] na-adj に resultative adverb (部屋をきれいにした)
  - [ ] negative-polarity adverbs (全然 / あまり + neg)

### `TK-3.12.2-sentence-ending-ne-yo` — Sentence-Ending Particles (ね, よ, よね) (§3.12.2–3.12.5, N5)
- **Patterns**: `〜ね` · `〜よ` · `〜よね`
- **Prerequisites**: `TK-3.2-state-of-being`
- **Mental Model**: Sentence-final particles signal speaker-listener alignment: ね seeks shared agreement ('right?'), よ delivers new/corrective information ('you know'), and よね informs while inviting agreement (always in よ+ね order).
- **Core Forms**: Attach at sentence end: 〜ね, 〜よ, 〜よね (never *ねよ). Softens bare states or follows だ/です/ます.
- **Variation & Nuance Axes**:
  - [ ] seeking agreement ね vs asserting new info よ
  - [ ] combined よね nuance
  - [ ] bare そうね vs masculine そうだね

## Chapter 4: Essential Grammar

Polite speech, social address, questions, compound clauses, te-form aspect/preparation/trajectory, potential, change (なる/する), conditionals, obligation/permission, desire/volition, quotes, favors, requests, counters, and casual speech.

| ID | § | Topic | Band | Status | Studio | Anki (Jlab) |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: |
| `TK-4.1-polite-stems` | 4.1 | Verb Stems, Polite Form (〜ます / 〜です) & Formal Negatives | N5 | `learning` | 0 | 34c / 7l |
| `TK-4.2-addressing-people` | 4.2 | Addressing Self, Others & Family (Pronouns & Suffixes) | N5 | `learning` | 0 | 5c / 2l |
| `TK-4.3-question-marker` | 4.3 | Questions (か), Embedded Questions (かどうか) & Question Words | N5-N4 | `learning` | 0 | 29c / 10l |
| `TK-4.4.1-chaining-states` | 4.4.1 | Chaining Nouns & Adjectives (で / くて) | N5-N4 | `learning` | 0 | — |
| `TK-4.4.2-te-form` | 4.4.2 | Verb Te-Form Sequencing (〜て / 〜で / 〜なくて) | N5-N4 | `learning` | 0 | 6c / 5l |
| `TK-4.4.3-kara-node` | 4.4.3 | Reason & Causation (から vs ので / んで) | N5-N4 | `learning` | 0 | 8c / 4l |
| `TK-4.4.4-noni` | 4.4.4 | Unexpected Contrast / 'Despite' (のに) | N4 | `learning` | 0 | 14c / 7l |
| `TK-4.4.5-ga-kedo` | 4.4.5 | Contradiction & Soft Clause Linking (が / けど) | N5-N4 | `learning` | 0 | 10c / 4l |
| `TK-4.4.6-shi` | 4.4.6 | Listing Multiple Reasons (〜し) | N4 | `learning` | 0 | 10c / 5l |
| `TK-4.4.7-tari-suru` | 4.4.7 | Representative Actions & Alternating States (〜たりする) | N4 | `learning` | 0 | 2c / 3l |
| `TK-4.5.1-teiru` | 4.5.1–4.5.2 | Enduring States & Progressive Action (〜ている) | N5-N4 | `practicing` | 0 | 11c / 2l |
| `TK-4.5.3-tearu` | 4.5.3 | Intentional Resultant State (〜てある) | N4 | `learning` | 0 | 4c / 0l |
| `TK-4.5.4-teoku` | 4.5.4 | Action Done in Advance (〜ておく / 〜とく) | N4 | `learning` | 0 | 6c / 6l |
| `TK-4.5.5-teiku-tekuru` | 4.5.5 | Directional & Temporal Trajectory (〜ていく / 〜てくる) | N4 | `learning` | 0 | 18c / 14l |
| `TK-4.6-potential` | 4.6 | Potential Form, 見える/聞こえる & あり得る | N4 | `practicing` | 0 | 18c / 0l |
| `TK-4.7-suru-naru` | 4.7 | Change & Decision (なる / する, ことになる, ようになる) | N4 | `learning` | 0 | 2c / 2l |
| `TK-4.8-conditionals` | 4.8 | Four Conditionals (と, なら, ば, たら) & もし | N4 | `learning` | 0 | 5c / 0l |
| `TK-4.9-must-permission` | 4.9 | Obligation, Prohibition & Permission (〜てはいけない / 〜なければ / 〜てもいい) | N5-N4 | `unseen` | 0 | — |
| `TK-4.10-desire-suggestions` | 4.10 | Desire (たい / 欲しい), Volitional (よう / ましょう) & Suggestions | N5-N4 | `unseen` | 0 | — |
| `TK-4.11-quoted-clauses` | 4.11 | Quoted Relative Clauses (と, って) | N4 | `unseen` | 0 | — |
| `TK-4.12-toiu` | 4.12 | Defining, Describing & Concluding with という | N4-N3 | `unseen` | 0 | — |
| `TK-4.13-trying` | 4.13 | Trying Out (〜てみる) vs. Attempting (Volitional + とする) | N4 | `learning` | 0 | 18c / 8l |
| `TK-4.14-giving-receiving` | 4.14 | Giving & Receiving Perspective (あげる, やる, くれる, もらう) | N4 | `unseen` | 0 | — |
| `TK-4.15-requests-commands` | 4.15 | Requests & Commands (ください, ちょうだい, なさい, Command Form, 〜な) | N5-N4 | `unseen` | 0 | — |
| `TK-4.16-numbers-counters` | 4.16 | Numbers, Dates, Time & Counters | N5-N4 | `unseen` | 0 | — |
| `TK-4.17-casual-slang` | 4.17 | Casual Speech Patterns & Slang | N4-N2 | `unseen` | 0 | — |
| `TK-4.18-more-ending-particles` | 4.18 | More Sentence-Ending Particles (な, さ, かな, かい/だい, わ/ぞ/ぜ/かしら) | N4-N3 | `learning` | 0 | 3c / 5l |

### `TK-4.1-polite-stems` — Verb Stems, Polite Form (〜ます / 〜です) & Formal Negatives (§4.1, N5)
- **Patterns**: `Verb Stem` · `Stem + に + 行く/来る` · `〜ます/ません/ました/ませんでした` · `〜です/でした` · `〜くありません/じゃありません`
- **Prerequisites**: `TK-3.7-past-verbs`, `TK-3.8-verb-particles`
- **Mental Model**: Politeness (丁寧語) lives strictly at the end of the main clause—never inside modifying relative clauses—and rests on the verb stem (which also drives purpose-of-motion Stem+に行く and compound verbs). Crucial distinction: です is a polite sentence-ender, NOT a drop-in polite clone of declarative だ.
- **Core Forms**: Stem: ru-verb drop る; u-verb u->i; する->し, 来る->き. Verbs + ます/ません/ました/ませんでした. Adj/Nouns + です (no だ!). Past noun/na-adj: でした; past i-adj: かったです (never *かわいいでした).
- **Variation & Nuance Axes**:
  - [ ] purpose of motion (映画を見に行く / 遊びに来た)
  - [ ] compound stem verbs (走り出す, 言い出す)
  - [ ] 4-cell ます grid vs 4-cell です grid
  - [ ] i-adj かったです vs noun/na-adj でした trap
  - [ ] conversational 〜ないです vs formal 〜ありません
  - [ ] だ inside relative clauses (そうだと思う) vs sentence-final です

### `TK-4.2-addressing-people` — Addressing Self, Others & Family (Pronouns & Suffixes) (§4.2, N5)
- **Patterns**: `私/僕/俺/あたし` · `〜さん/〜くん/〜ちゃん/先生` · `彼/彼女` · `母 vs お母さん (in/out-group)`
- **Prerequisites**: `TK-4.1-polite-stems`
- **Mental Model**: Japanese avoids second-person pronouns ('you' / あなた) by using names + titles/suffixes or omitting the listener entirely. Family terms shift between plain humble forms for your own family to outsiders (母/父) and polite forms for others' families (お母さん/お父さん).
- **Core Forms**: Self: わたくし (formal), わたし (neutral), ぼく (male), おれ (rough male), あたし (casual female). Address: Name+さん/くん/ちゃん or Title (社長/先生). Family: 母/父/妻/夫 vs お母さん/お父さん/奥さん/ご主人.
- **Variation & Nuance Axes**:
  - [ ] register & gender shifts in 'I' (私 vs 僕 vs 俺)
  - [ ] direct name address instead of あなた
  - [ ] 彼/彼女 ambiguity ('he/she' vs 'boyfriend/girlfriend')
  - [ ] own family vs someone else's family

### `TK-4.3-question-marker` — Questions (か), Embedded Questions (かどうか) & Question Words (§4.3, N5-N4)
- **Patterns**: `Polite 〜か` · `Casual 〜の？/rising tone` · `Clause + か / かどうか` · `誰か/何か/どこか/いつか` · `誰も/何も + neg` · `誰でも/何でも`
- **Prerequisites**: `TK-3.11.5-explanatory-no`, `TK-4.1-polite-stems`
- **Mental Model**: か marks a clear question in polite speech (and invitations like 〜ませんか), turns rough/rhetorical in casual speech (where の？/rising intonation asks real questions), and embeds mini-questions inside larger sentences (〜か / 〜かどうか). Paired with question words, か = some-, も = none/every, でも = any-.
- **Core Forms**: Never *だか; casual questions use rising tone or の. Embedded: [Clause]+か(どうか)+Verb. Q-word matrix: +か (someone/something), +も (nobody/nothing with neg; いつも/どこも/どれも), +でも (anybody/anything; 何でも = なんでも).
- **Variation & Nuance Axes**:
  - [ ] polite invitation 〜ませんか vs direct question
  - [ ] casual か (rhetorical/rough) vs casual の？
  - [ ] embedded wh-question vs yes/no かどうか
  - [ ] Q-word + か / も / でも grid & particle order (どこにも)

### `TK-4.4.1-chaining-states` — Chaining Nouns & Adjectives (で / くて) (§4.4.1, N5-N4)
- **Patterns**: `Noun/Na-adj + で` · `い-adj -> くて` · `Neg 〜ない -> 〜なくて` · `いい -> よくて`
- **Prerequisites**: `TK-3.4.3-i-adjectives`, `TK-3.4.2-na-adjectives`
- **Mental Model**: To chain multiple descriptions in one sentence, every non-final noun/na-adjective uses で (a chainable substitute for だ, not the location particle), and every non-final い-ending (including negatives) changes い→くて.
- **Core Forms**: Noun/Na-adj: +で (静かで); い-adj & 〜ない: drop い + くて (狭くて, 学生じゃなくて, よくて). Final predicate sets overall tense/politeness.
- **Variation & Nuance Axes**:
  - [ ] mixed noun + na-adj + i-adj chain
  - [ ] negative state chaining (学生じゃなくて、先生だ)
  - [ ] いい -> よくて exception

### `TK-4.4.2-te-form` — Verb Te-Form Sequencing (〜て / 〜で / 〜なくて) (§4.4.2, N5-N4)
- **Patterns**: `Past た/だ -> て/で` · `Neg ない -> なくて` · `Polite 〜まして / 〜でして`
- **Prerequisites**: `TK-3.7-past-verbs`, `TK-4.4.1-chaining-states`
- **Mental Model**: The te-form converts verbs into open connectors that chain sequential or causally linked actions whose shared tense and politeness are determined solely by the final verb.
- **Core Forms**: Positive: swap past た/だ for て/で (食べた->食べて, 飲んだ->飲んで, 行った->行って). Negative: swap い in ない for くて (食べなくて). Polite: ありまして / 学生でして.
- **Variation & Nuance Axes**:
  - [ ] u-verb te-form sound groups (て vs で)
  - [ ] multi-step sequential actions (行って、食べて、寝る)
  - [ ] tense & polarity controlled by final verb
  - [ ] negative verb te-form (食べなくて) vs positive chain

### `TK-4.4.3-kara-node` — Reason & Causation (から vs ので / んで) (§4.4.3, N5-N4)
- **Patterns**: `[Reason] から [Result]` · `[Noun/Na-adj] だから` · `[Reason] ので / んで [Result]` · `[Noun/Na-adj] なので`
- **Prerequisites**: `TK-3.11.5-explanatory-no`, `TK-4.4.1-chaining-states`
- **Mental Model**: Both express [Reason] → [Result], but から explicitly asserts a subjective or direct reason (requiring だ on bare nouns/na-adjectives), whereas ので (from explanatory の + で) presents an objective/soft background cause (requiring な on bare nouns/na-adjectives) and feels politer for excuses.
- **Core Forms**: から: Verb/Adj + から; Noun/Na-adj + だから; Sentence-final 〜からです. ので: Verb/Adj + ので; Noun/Na-adj + なので; Casual speech slur: 〜んで / なんで.
- **Variation & Nuance Axes**:
  - [ ] から (direct/assertive) vs ので (soft/objective/polite excuse)
  - [ ] noun/na-adj attachment (だから vs なので)
  - [ ] sentence-final reason with omitted result (時間がなかったからです)
  - [ ] standalone connective (だから / なので)
  - [ ] casual spoken slur (〜んで / なんで)

### `TK-4.4.4-noni` — Unexpected Contrast / 'Despite' (のに) (§4.4.4, N4)
- **Patterns**: `[Clause] のに [Surprising Result]` · `[Noun/Na-adj] なのに`
- **Prerequisites**: `TK-4.4.3-kara-node`
- **Mental Model**: Structurally identical to ので (using explanatory の + に, so nouns/na-adjectives take なのに), のに reverses expectation: [A] happened, yet contrary to expectations or fairness, [B] occurred—often carrying mild surprise or frustration.
- **Core Forms**: Verb/い-adj + のに; Noun/Na-adj + なのに (past: だったのに).
- **Variation & Nuance Axes**:
  - [ ] verb/i-adj + のに vs noun/na-adj + なのに
  - [ ] past expectation vs negative outcome (運動したのに、痩せなかった)
  - [ ] sentence-final trailing regret/complaint (〜のに…)

### `TK-4.4.5-ga-kedo` — Contradiction & Soft Clause Linking (が / けど) (§4.4.5, N5-N4)
- **Patterns**: `[Clause] が [Clause]` · `[Clause] けど / けれど / けれども` · `Noun/Na-adj + だけど`
- **Prerequisites**: `TK-4.4.3-kara-node`
- **Mental Model**: が and けど link two clauses either in contrast ('but') or smoothly as background context ('and / by the way'—often where English wouldn't say 'but'). が pairs naturally with polite 〜ます/〜です; けど pairs with plain speech (requiring だ on nouns/na-adjectives).
- **Core Forms**: Plain/Polite + が (softer/politer); Plain/Noun+だ + けど (casual) / けれど / けれども (formal). Either clause may be omitted.
- **Variation & Nuance Axes**:
  - [ ] direct contrast vs soft topic-setting connector ('and')
  - [ ] polite 〜ますが/〜ですが vs casual 〜けど/〜だけど
  - [ ] sentence-final trailing けど (hedging/leaving room for reply)
  - [ ] けど vs のに nuance contrast (neutral vs frustrated expectation)

### `TK-4.4.6-shi` — Listing Multiple Reasons (〜し) (§4.4.6, N4)
- **Patterns**: `[Reason 1] し、[Reason 2] し`
- **Prerequisites**: `TK-4.4.3-kara-node`
- **Mental Model**: Just as や lists non-exhaustive nouns, し chains multiple non-exhaustive states or actions as contributing reasons ('not only X, also Y, among other things').
- **Core Forms**: Verb/い-adj + し; Noun/Na-adj + だし (or polite ですし/ますし). Often ends with 〜から or trails off.
- **Variation & Nuance Axes**:
  - [ ] mixed adjective/noun/verb reason chain (優しいし、先生だし)
  - [ ] neutral listing vs cumulative emphasis
  - [ ] trailing off without explicit から

### `TK-4.4.7-tari-suru` — Representative Actions & Alternating States (〜たりする) (§4.4.7, N4)
- **Patterns**: `V(た)り、V(た)りする` · `Adj/Noun(だった)り、〜たりする`
- **Prerequisites**: `TK-3.7-past-verbs`, `TK-4.4.2-te-form`
- **Mental Model**: The verb-level counterpart of や: picking representative sample actions or fluctuating states ('do things like X and Y', 'sometimes easy, sometimes hard'), with overall tense/negation controlled by the closing する.
- **Core Forms**: Past form + り (〜たり/〜だり; nouns/na-adj -> だったり; i-adj -> かったり) + する/した/しない/しなかった.
- **Variation & Nuance Axes**:
  - [ ] representative list of actions (見たり、読んだりする)
  - [ ] alternating adjective/noun states (簡単だったり、難しかったりする)
  - [ ] negated/past final する (来なかったりしないでね)

### `TK-4.5.1-teiru` — Enduring States & Progressive Action (〜ている) (§4.5.1–4.5.2, N5-N4)
- **Patterns**: `〜ている / 〜でいる` · `〜てる (casual)` · `Resultant state (知っている / 来ている / 開いている)`
- **Prerequisites**: `TK-4.4.2-te-form`, `TK-3.9-trans-intrans`
- **Mental Model**: 〜ている encodes an enduring state—never merely English '-ing'. Durative actions (食べている) describe ongoing activity, whereas punctual/change-of-state and motion verbs (知っている, 結婚している, 来ている, 開いている) describe the state that still holds AFTER the change completed.
- **Core Forms**: Verb te-form + いる (conjugates as a ru-verb: ている / ていない / ていた / ています; casual drops い -> てる / てない).
- **Variation & Nuance Axes**:
  - [ ] ongoing durative action (食べている / 雨が降っている)
  - [ ] resultant state of change/intransitive verb (開いている / 濡れている)
  - [ ] motion-verb resultant location (家に帰っている / もう来ている)
  - [ ] knowing vs understanding (知っている vs 分かる / 分かっている)
  - [ ] negative enduring state (聞いていない vs 知らない)
  - [ ] casual contraction (〜てる / 〜てない) vs polite (〜ています)
  - [ ] embedded inside a relative clause (コートを着ている人)

### `TK-4.5.3-tearu` — Intentional Resultant State (〜てある) (§4.5.3, N4)
- **Patterns**: `N が/は V(trans)-てある`
- **Prerequisites**: `TK-4.5.1-teiru`
- **Mental Model**: Replacing いる with inanimate ある shifts focus onto an object left in a completed state BECAUSE someone intentionally prepared it that way (commonly using は/が/も instead of を).
- **Core Forms**: Transitive Verb te-form + ある (conjugates like ある: てある / てあった / てあります).
- **Variation & Nuance Axes**:
  - [ ] completed preparation state (予約もしてある)
  - [ ] particle shift from を to は/が/も
  - [ ] 〜てある (intentional actor) vs intransitive 〜ている (pure state)

### `TK-4.5.4-teoku` — Action Done in Advance (〜ておく / 〜とく) (§4.5.4, N4)
- **Patterns**: `〜ておく` · `〜でおく` · `〜とく / 〜どく (casual)`
- **Prerequisites**: `TK-4.5.3-tearu`
- **Mental Model**: Attaching おく ('to place') expresses performing an action deliberately and leaving its effect in place for future use ('do in advance' / 'leave ready').
- **Core Forms**: Verb te-form + おく (always kana). Casual contraction: ておく -> とく, でおく -> どく.
- **Variation & Nuance Axes**:
  - [ ] future-oriented preparation (買っておきます / 作っておく)
  - [ ] casual contraction 〜とく / 〜どく (覚えといて)
  - [ ] leaving something as-is for now

### `TK-4.5.5-teiku-tekuru` — Directional & Temporal Trajectory (〜ていく / 〜てくる) (§4.5.5, N4)
- **Patterns**: `〜ていく (away / into future)` · `〜てくる (toward speaker / up to now)`
- **Prerequisites**: `TK-4.4.2-te-form`
- **Mental Model**: Combining te-form with いく/くる tracks motion or change relative to the speaker's viewpoint—physically ('take/bring', 'walk away/come back') or along time ('continue changing from now onward' vs 'have been happening up to now').
- **Core Forms**: Verb te-form + いく / くる (e.g., 持っていく take, 持ってくる bring, 増えていく increase onward, 勉強してきた studied up to now).
- **Variation & Nuance Axes**:
  - [ ] physical transport (持っていく vs 持ってくる)
  - [ ] spatial motion manner (走っていった / 帰ってきた)
  - [ ] temporal shift into future (〜ていく)
  - [ ] temporal build-up to present (〜てきた)

### `TK-4.6-potential` — Potential Form, 見える/聞こえる & あり得る (§4.6, N4)
- **Patterns**: `ru-verb 〜られる` · `u-verb e-stem+る` · `する->できる / 来る->こられる` · `N が Potential (no を)` · `見える / 聞こえる` · `あり得る (ありうる/ありえる)`
- **Prerequisites**: `TK-3.9-trans-intrans`, `TK-4.1-polite-stems`
- **Mental Model**: Potential verbs express a state of feasibility rather than an exerted action—which is why all potential verbs conjugate as ru-verbs and their target takes が or は instead of direct object を. Spontaneous perception uses 見える/聞こえる rather than 見る/聞く potential.
- **Core Forms**: ru-verb: drop る + られる (slang れる); u-verb: u->e + る; する->できる, 来る->こられる. Possibility: あり得る (ありうる/ありえる, other forms only ありえ-).
- **Variation & Nuance Axes**:
  - [ ] ru-verb 〜られる vs u-verb e+る vs できる/こられる
  - [ ] particle rule: が/は instead of を (富士山が登れた)
  - [ ] spontaneous perception 見える/聞こえる vs opportunity 見られる/聞ける
  - [ ] V+ことができる vs potential verb
  - [ ] あり得る reading split (ありうる/ありえる vs ありえない)

### `TK-4.7-suru-naru` — Change & Decision (なる / する, ことになる, ようになる) (§4.7, N4)
- **Patterns**: `Noun/Na-adj + に + なる/する` · `い-adj -> く + なる` · `V + ことになる / ことにする` · `V + ようになる / ようにする`
- **Prerequisites**: `TK-3.12.1-adverbs`, `TK-4.6-potential`
- **Mental Model**: なる describes a change landing at a target state (に for nouns/na-adj, adverbial く for i-adj) while する with に chooses/acts toward a target ('decide on X'). Wrapping a verb in generic noun こと ('external/explicit decision') or よう ('gradual manner/ability shift') brings verbs into the same system.
- **Core Forms**: N/Na + になる (become) / にする (choose); い-adj く+なる; V + ことになる (been decided) / ことにする (I decide); V + ようになる (come to be able/habit) / ようにする (make effort to).
- **Variation & Nuance Axes**:
  - [ ] noun/na-adj にする ('order/decide on X') vs になる
  - [ ] i-adj くなる change
  - [ ] こと (discrete decision) vs よう (gradual shift/effort)
  - [ ] potential + ようになる / なくなる (食べられるようになった)

### `TK-4.8-conditionals` — Four Conditionals (と, なら, ば, たら) & もし (§4.8, N4)
- **Patterns**: `[Condition] と [Natural Result]` · `[Context] なら(ば)` · `〜えば / 〜ければ / 〜であれば` · `Past 〜たら / 〜だら` · `もし…`
- **Prerequisites**: `TK-3.7-past-verbs`, `TK-4.7-suru-naru`
- **Mental Model**: Japanese distinguishes four distinct 'if' mechanisms: と (inevitable/automatic consequence), なら (contextual: 'given that you mean X', no だ), ば (general hypothetical focusing on the condition), and たら (past-derived conditional focusing on what happens once the condition occurs—also usable for past unexpected discoveries).
- **Core Forms**: と: plain + と (nouns/na-adj need だと). なら: plain + なら(ば) (NO だ). ば: verb u->e+ば, adj/ない い->ければ, noun であれば. たら: past form + ら. もし adds uncertainty.
- **Variation & Nuance Axes**:
  - [ ] と (natural/habitual consequence, だと on nouns)
  - [ ] なら (topic/assumption pickup, no だ)
  - [ ] ば (hypothetical condition, 〜なければ)
  - [ ] たら (broadly usable, volition/requests in result, unexpected past discovery 家に帰ったら誰もいなかった)
  - [ ] もし uncertainty framing

### `TK-4.9-must-permission` — Obligation, Prohibition & Permission (〜てはいけない / 〜なければ / 〜てもいい) (§4.9, N5-N4)
- **Patterns**: `〜ては + だめ/いけない/ならない` · `〜なくては/〜ないと/〜なければ + だめ/いけない/ならない` · `〜なきゃ / 〜なくちゃ / 〜ちゃだめ` · `〜てもいい / 〜なくてもいい`
- **Prerequisites**: `TK-4.4.2-te-form`, `TK-4.8-conditionals`
- **Mental Model**: Prohibition marks doing X as 'no good' (〜てはいけない), so obligation uses a double negative ('if you do NOT do X, it is no good'). Permission flips the logic with も ('even if you do / don't do X, it's good').
- **Core Forms**: Must not: V-ては + だめ(casual)/いけない/ならない(rules); casual 〜ちゃだめ / 〜じゃだめ. Must: neg-なくては / neg-ないと / neg-なければ + だめ/いけない/ならない; casual 〜なきゃ / 〜なくちゃ / 〜ないと. Permission: V-てもいい / neg-なくてもいい.
- **Variation & Nuance Axes**:
  - [ ] だめ vs いけない vs ならない register/scope
  - [ ] three 'must' constructions (なくては / ないと / なければ)
  - [ ] casual contractions (〜なきゃ / 〜なくちゃ / 〜ちゃだめ / 〜ていい)
  - [ ] permission (〜てもいい) vs lack of obligation (〜なくてもいい)

### `TK-4.10-desire-suggestions` — Desire (たい / 欲しい), Volitional (よう / ましょう) & Suggestions (§4.10, N5-N4)
- **Patterns**: `Stem + たい (i-adj)` · `〜てほしい` · `Volitional (〜よう / u->o+う / 〜ましょう)` · `〜たらどう / 〜ばどう`
- **Prerequisites**: `TK-4.1-polite-stems`, `TK-4.8-conditionals`
- **Mental Model**: Wanting to do an action turns the verb into an i-adjective via Stem+たい (preserving verb particles like を/に, restricted to 1st-person statements or 2nd-person questions). Volitional expresses setting out to do something ('let's / shall we').
- **Core Forms**: たい: stem+たい (たくない/たかった/たくなかった); combined with なる -> 〜たくなった. Want someone else to do: V-てほしい. Casual volitional: ru-verb drop る+よう; u-verb u->o+う; する->しよう, 来る->こよう. Polite: stem+ましょう.
- **Variation & Nuance Axes**:
  - [ ] たい i-adjective conjugation + 〜たくなる
  - [ ] first-person restriction on たい / 欲しい
  - [ ] V-てほしい vs noun が欲しい
  - [ ] casual volitional (行こう) vs polite (行きましょう)
  - [ ] suggestions with 〜たらどうですか / 〜ばどう

### `TK-4.11-quoted-clauses` — Quoted Relative Clauses (と, って) (§4.11, N4)
- **Patterns**: `「Quote」+ と + 言う/聞く/叫ぶ` · `[Clause] + と + 思う/言う/考える` · `[Noun/Na-adj] + だ + と` · `〜って (casual)`
- **Prerequisites**: `TK-3.10-relative-clauses`, `TK-4.10-desire-suggestions`
- **Mental Model**: Because particle を only attaches to nouns, と packages an entire clause or direct quote into an object-like unit that verbs of speech or thought (言う, 思う, 聞く, 考える) can operate on.
- **Core Forms**: Direct quote: 「…」と + verb. Interpreted quote/thought: plain clause + と + 思う/言う (nouns/na-adj MUST take だ before と, never です unless inside verbatim「…」). Casual って replaces と (and often は as topic).
- **Variation & Nuance Axes**:
  - [ ] direct quote vs interpreted quote
  - [ ] mandatory だ before と on nouns/na-adj (高校生だと聞いた) vs *ですと思う
  - [ ] volitional + と思う / かと考える
  - [ ] casual って quoting & topicalizing (明日って、雨が降るんだって)

### `TK-4.12-toiu` — Defining, Describing & Concluding with という (§4.12, N4-N3)
- **Patterns**: `X という Y` · `X というのは Y ということだ` · `こう/そう/ああ/どういう` · `というか / ということ` · `〜って / 〜て / 〜ゆう / だって`
- **Prerequisites**: `TK-4.11-quoted-clauses`
- **Mental Model**: Combining quotation と with generic verb いう lets Japanese name, define, and turn entire propositions into noun-modifying descriptions ('a thing called X', 'the fact that...'), extending to rephrasing (というか) and logical wrap-ups (ということ).
- **Core Forms**: Name/define: X という Noun; X といいます. Clause description: Clause + という + の/こと. Abstract manner: こう/そう/ああ/どういう. Rephrase: というか (casual てゆうか). Casual excuse: だって.
- **Variation & Nuance Axes**:
  - [ ] naming & defining (なんという魚 / ルミネというデパート)
  - [ ] clause packaging (犯人だったというのが面白かった)
  - [ ] こう/そう/ああ/どういう abstract reference
  - [ ] rephrasing というか / summing up ということ
  - [ ] casual reductions (って / て / ゆう / だって)

### `TK-4.13-trying` — Trying Out (〜てみる) vs. Attempting (Volitional + とする) (§4.13, N4)
- **Patterns**: `V-てみる` · `V(volitional) + とする`
- **Prerequisites**: `TK-4.4.2-te-form`, `TK-4.10-desire-suggestions`, `TK-4.11-quoted-clauses`
- **Mental Model**: English 'try' conflates two completely separate Japanese ideas: doing something to see what happens (〜てみる, 'do and look') vs exerting an effort to make something happen (volitional + とする, 'make a motion toward').
- **Core Forms**: Try out: V te-form + みる (ru-verb, written in hiragana). Attempt: V volitional + とする (or と決める / と思う).
- **Variation & Nuance Axes**:
  - [ ] exploratory 〜てみる (食べてみた / 食べてみたい)
  - [ ] effortful 〜ようとする (寝ようとしたけど / 入ろうとしている)
  - [ ] contrastive pair on same verb (開けてみる vs 開けようとする)

### `TK-4.14-giving-receiving` — Giving & Receiving Perspective (あげる, やる, くれる, もらう) (§4.14, N4)
- **Patterns**: `あげる / 〜てあげる` · `やる (to pets/inferiors)` · `くれる / 〜てくれる` · `もらう / 〜てもらう` · `〜てくれる？ / 〜てもらえる？ / 〜ないでくれる？`
- **Prerequisites**: `TK-4.4.2-te-form`, `TK-4.6-potential`
- **Mental Model**: Japanese encodes direction relative to the speaker's in-group circle: あげる gives outward/away from me (never *to me), くれる gives inward toward me/my side, and もらう shifts the grammatical subject to the receiver ('receive from に/から'). With te-form, all three express giving or receiving favors.
- **Core Forms**: N1 が N2 に あげる/くれる; N1 が N2 に/から もらう. Favors: V-てあげる / V-てくれる / V-てもらう. Polite/soft requests: V-てくれない？ / V-てもらえませんか / V-ないでくれますか.
- **Variation & Nuance Axes**:
  - [ ] speaker-outward あげる vs speaker-inward くれる
  - [ ] third-person perspective (giver's view あげる vs receiver's view くれる)
  - [ ] receiving favor 〜てもらう (に vs から)
  - [ ] requesting favors (〜てくれる？ vs 〜てもらえる？) & negative 〜ないでくれる？
  - [ ] pets/animals やる

### `TK-4.15-requests-commands` — Requests & Commands (ください, ちょうだい, なさい, Command Form, 〜な) (§4.15, N5-N4)
- **Patterns**: `〜てください / 〜ないでください` · `〜て / 〜ないで (casual)` · `〜てくれ` · `〜ちょうだい` · `Stem + なさい / な` · `Command ろ/e-stem` · `Neg Command V + な`
- **Prerequisites**: `TK-4.14-giving-receiving`
- **Mental Model**: Requests span a steep social ladder from polite favor-requesting (〜てください) and casual dropping (〜て) to firm parent/teacher directives (stem+なさい) and blunt fictional imperatives (ろ / e-stem, or plain V+な for 'don't').
- **Core Forms**: ください (cannot modify nouns); casual drop -> 話して; rough male くれ; ちょうだい (childish/casual); Stem+なさい (shortened: Stem+な). Command: ru-verb drop る+ろ, u-verb u->e, する->しろ, 来る->こい, くれる->くれ. Negative command: dict-form + な (distinguish Stem+な vs Dict+な!).
- **Variation & Nuance Axes**:
  - [ ] polite 〜てください vs casual 〜て vs rough 〜てくれ
  - [ ] negative request 〜ないでください vs negative command 〜るな
  - [ ] firm stem+なさい & short stem+な vs dict+な contrast (しな vs するな)
  - [ ] command form across verb classes (食べろ / 話せ / しろ / こい / くれ)

### `TK-4.16-numbers-counters` — Numbers, Dates, Time & Counters (§4.16, N5-N4)
- **Patterns**: `万/億/兆 (4-digit blocks)` · `年/月/日` · `時/分/秒/間/ヶ月` · `人/本/枚/冊/匹/歳/個/回/ヶ所/つ` · `Counter + 目`
- **Prerequisites**: `TK-2.5-kanji`
- **Mental Model**: Large Japanese numbers group in powers of 10^4 (万, 億, 兆). Counting items requires matching a semantic counter—triggering predictable sound smoothing on 1, 3, 6, 8, 10—and attaching 目 turns any counter into an ordinal ('first, second...').
- **Core Forms**: Watch 4 (よん/し), 7 (なな/しち), 9 (きゅう/く), sound shifts (300 さんびゃく, 600 ろっぴゃく, 3000 さんぜん), irregular day-of-month readings (ついたち〜とおか, はつか), native つ (ひとつ〜とお), 一人/二人 (ひとり/ふたり), 一日 (ついたち vs いちにち).
- **Variation & Nuance Axes**:
  - [ ] date vs duration contrast (一日 ついたち vs 一日 いちにち, 〜月 がつ vs 〜ヶ月 かげつ)
  - [ ] time & minute sound changes (よじ/しちじ/くじ, いっぷん/ろっぷん/じゅっぷん)
  - [ ] core counters & h->b/p sound shifts (本/匹/冊/人/つ)
  - [ ] ordinal 〜目 (一番目, 二回目)

### `TK-4.17-casual-slang` — Casual Speech Patterns & Slang (§4.17, N4-N2)
- **Patterns**: `Sound slurring (つまんない/すんだよ)` · `Postposed fragments (見た？あの人)` · `じゃん` · `つ/つう/っつうの` · `ってば/ったら` · `なんか (filler)` · `〜やがる`
- **Prerequisites**: `TK-4.12-toiu`
- **Mental Model**: Most Japanese casual slang obeys one articulatory driver: reducing mouth movement by dropping particles, slurring vowels/moras, or appending fragmented clarifications after the verb.
- **Core Forms**: じゃん confirms positive on any word class; つ/つう rough slur of という; ってば/ったら exasperation ('I told you!'); なんか filler ('like'); stem+やがる expresses contempt (fiction).
- **Variation & Nuance Axes**:
  - [ ] slurred reductions (〜ている->〜てる, 〜んち, ったく)
  - [ ] postposed/inverted fragments (もう食べた？昨日買ったアイス)
  - [ ] じゃん confirmation vs 〜じゃない (feminine rising)
  - [ ] filler なんか vs actual なにか
  - [ ] rough つ/っつうの & やがる in fiction

### `TK-4.18-more-ending-particles` — More Sentence-Ending Particles (な, さ, かな, かい/だい, わ/ぞ/ぜ/かしら) (§4.18, N4-N3)
- **Patterns**: `〜な (rough agreement)` · `〜さ (casual filler)` · `〜かな (wondering)` · `〜かい / 〜だい (masc Q)` · `〜わ / 〜かしら (fem)` · `〜ぞ / 〜ぜ (masc)`
- **Prerequisites**: `TK-3.12.2-sentence-ending-ne-yo`, `TK-4.3-question-marker`
- **Mental Model**: Secondary sentence-ending particles layer speaker stance, wondering, and gendered/register coloring onto plain sentences.
- **Core Forms**: な (firmer/masc ね); かな ('I wonder...'); さ (casual filler/よ); かい (masc yes/no Q) vs だい (masc wh-Q); わ/かしら (fem); ぞ/ぜ (masc emphatic).
- **Variation & Nuance Axes**:
  - [ ] かな self-directed wondering vs polite question
  - [ ] な sentence-ending vs dict+な negative command
  - [ ] masculine かい (yes/no) vs だい (open question)
  - [ ] gendered/fictional nuance markers (わ/かしら vs ぞ/ぜ)

## Chapter 5: Special Expressions

Causative/passive voice, keigo, unintentional actions, generic nouns, certainty, amounts/limits, similarity/hearsay, comparisons, ease/difficulty, additional negatives, deduction/hypotheses, time-anchored actions, and unchanged states.

| ID | § | Topic | Band | Status | Studio | Anki (Jlab) |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: |
| `TK-5.1.1-causative` | 5.1.1 | Causative Verbs ('Make' / 'Let' Do) | N4 | `unseen` | 0 | — |
| `TK-5.1.2-passive` | 5.1.2–5.1.3 | Passive Verbs & Passive Politeness | N4 | `unseen` | 0 | — |
| `TK-5.1.4-causative-passive` | 5.1.4 | Causative-Passive Verbs ('Made to Do') | N4-N3 | `unseen` | 0 | — |
| `TK-5.2-keigo` | 5.2 | Honorific & Humble Language (尊敬語 / 謙譲語) | N4-N3 | `unseen` | 0 | — |
| `TK-5.3-teshimau` | 5.3 | Unintentional or Complete Actions (〜てしまう / 〜ちゃう) | N4 | `learning` | 0 | 19c / 4l |
| `TK-5.4-generic-nouns` | 5.4 | Special Expressions with Generic Nouns (こと, ところ, もの) | N4-N3 | `learning` | 0 | 2c / 3l |
| `TK-5.5-certainty` | 5.5 | Levels of Certainty (かもしれない, でしょう, だろう) | N4 | `unseen` | 0 | — |
| `TK-5.6-amounts` | 5.6 | Expressing Amounts & Limits (だけ, のみ, しか, ばかり, すぎる, も, ほど, さ) | N4-N3 | `unseen` | 0 | — |
| `TK-5.7-similarity-hearsay` | 5.7 | Similarity, Appearance & Hearsay (よう, みたい, そう, そうだ, らしい, っぽい) | N4-N3 | `unseen` | 0 | — |
| `TK-5.8-hou-yoru` | 5.8 | Comparisons, Methods & Sources (方, より, によって, によると) | N4-N3 | `unseen` | 0 | — |
| `TK-5.9-easy-hard` | 5.9 | Ease & Difficulty of Actions (〜やすい / 〜にくい / 〜がたい / 〜づらい) | N4-N3 | `unseen` | 0 | — |
| `TK-5.10-more-negatives` | 5.10 | Additional Negatives ('Without Doing' 〜ないで / 〜ず, 〜ん, 〜ぬ) | N4-N2 | `unseen` | 0 | — |
| `TK-5.11-wake-tosuru` | 5.11 | Conclusions (わけ) & Hypotheses / Roles (とする) | N3-N2 | `unseen` | 0 | — |
| `TK-5.12-time-actions` | 5.12 | Time-Anchored Actions (〜ばかり, 〜とたん, 〜ながら, 〜まくる) | N4-N3 | `unseen` | 0 | — |
| `TK-5.13-unchanged` | 5.13 | Leaving Things Unchanged (まま vs っぱなし) | N4-N3 | `unseen` | 0 | — |

### `TK-5.1.1-causative` — Causative Verbs ('Make' / 'Let' Do) (§5.1.1, N4)
- **Patterns**: `ru-verb 〜させる` · `u-verb a-stem+せる` · `する->させる / 来る->こさせる` · `〜させてあげる/くれる/ください`
- **Prerequisites**: `TK-3.6-negative-verbs`, `TK-4.14-giving-receiving`
- **Mental Model**: One conjugation covers both 'make someone do' and 'let someone do'—context and auxiliary verbs disambiguate them (combining with あげる/くれる/ください almost always means 'let'). All causative verbs become ru-verbs.
- **Core Forms**: ru-verb: drop る+させる; u-verb: a-stem+せる; する->させる, 来る->こさせる. Short slang: 〜さす/〜す (u-verb ending in す).
- **Variation & Nuance Axes**:
  - [ ] coercive 'make' vs permissive 'let' with くれる/ください
  - [ ] causative + に vs を participant marking
  - [ ] permission 〜てもいい vs 〜させてくれる contrast
  - [ ] shortened causative (言わす / 食べさす)

### `TK-5.1.2-passive` — Passive Verbs & Passive Politeness (§5.1.2–5.1.3, N4)
- **Patterns**: `ru-verb 〜られる` · `u-verb a-stem+れる` · `する->される / 来る->こられる` · `N に V(passive)`
- **Prerequisites**: `TK-3.6-negative-verbs`, `TK-4.6-potential`
- **Mental Model**: Passive verbs frame an action as happening TO the subject (frequently used in Japanese news, essays, and 'suffering passive' situations where an event affects you), and also double as a mid-level polite form because indirectness signals deference.
- **Core Forms**: ru-verb: drop る+られる (same form as potential!); u-verb: a-stem+れる; する->される, 来る->こられる. All passive verbs become ru-verbs. Agent takes に.
- **Variation & Nuance Axes**:
  - [ ] neutral/written passive vs personal/adversative passive
  - [ ] disambiguating ru-verb passive vs potential 〜られる by particles/context
  - [ ] passive used for politeness (どうされますか / 行かれるんですか)

### `TK-5.1.4-causative-passive` — Causative-Passive Verbs ('Made to Do') (§5.1.4, N4-N3)
- **Patterns**: `〜させられる / 〜せられる` · `u-verb 〜あされる (short form)`
- **Prerequisites**: `TK-5.1.1-causative`, `TK-5.1.2-passive`
- **Mental Model**: Always conjugate Causative FIRST, then Passive—never the reverse—to express being forced or pressured into doing an action by someone (marked with に).
- **Core Forms**: Full: 食べる->食べさせられる; 行く->行かせられる. Shortened (u-verbs NOT ending in す): 行かされる / 待たされる (invalid for す-ending or ru-verbs like *食べさされる).
- **Variation & Nuance Axes**:
  - [ ] full 〜させられる/〜せられる vs shortened u-verb 〜される
  - [ ] non-す u-verbs vs ru-verb/す-verb restriction
  - [ ] agent marked with に (あいつに待たせられた)

### `TK-5.2-keigo` — Honorific & Humble Language (尊敬語 / 謙譲語) (§5.2, N4-N3)
- **Patterns**: `なさる/いらっしゃる/おっしゃる/下さる/召し上がる/ご覧になる` · `致す/参る/おる/申す/伺う/拝見する/いただく/差し上げる` · `お+Stem+になる / です / する` · `ございます` · `〜くださいませ`
- **Prerequisites**: `TK-4.1-polite-stems`, `TK-4.14-giving-receiving`
- **Mental Model**: Keigo tracks relative elevation from the speaker's perspective: lower your own/in-group actions with Humble forms (謙譲語) and elevate the listener/out-group's actions with Honorific forms (尊敬語). Notice how everyday ください and ありがとうございます sit directly on top of these roots.
- **Core Forms**: Special ます-verbs (る->い: なさいます, いらっしゃいます, ございます). General rule: Honorific お+stem+になる / お+stem+です / お+stem+ください; Humble お+stem+する/いたす. Prefix: お (kun) / ご (on). Requests: 〜ませ / 〜い.
- **Variation & Nuance Axes**:
  - [ ] honorific vs humble verb pairs (行く/来る/いる -> いらっしゃる vs 参る/おる)
  - [ ] special る->い ます-stem verbs & requests (いらっしゃいませ)
  - [ ] general productive patterns (お+stem+になる / です / する)
  - [ ] ございます / でございます / apology ladder (すみません -> 申し訳ありません -> 恐縮です)
  - [ ] double honorifics in real service speech (お召し上がりですか)

### `TK-5.3-teshimau` — Unintentional or Complete Actions (〜てしまう / 〜ちゃう) (§5.3, N4)
- **Patterns**: `V-てしまう / V-でしまう` · `〜ちゃう / 〜じゃう` · `〜ちまう / 〜じまう`
- **Prerequisites**: `TK-4.4.2-te-form`
- **Mental Model**: Attaching しまう conveys either that an action occurred unintentionally / with regret ('oops, ended up doing') or was carried through completely to the end.
- **Core Forms**: V te-form + しまう (u-verb). Casual: てしまう->ちゃう, でしまう->じゃう (and rougher 〜ちまう/〜じまう). Standalone しまった! ('Oh no!').
- **Variation & Nuance Axes**:
  - [ ] regret/unintended outcome (太ってしまった / 死んでしまった)
  - [ ] complete finish (やってしまいなさい)
  - [ ] casual 〜ちゃう/〜じゃう vs rough 〜ちまう
  - [ ] combined with passive/causative (待たせてしまって)

### `TK-5.4-generic-nouns` — Special Expressions with Generic Nouns (こと, ところ, もの) (§5.4, N4-N3)
- **Patterns**: `V(た)ことがある (experience)` · `V(plain)ことがある (sometimes happens)` · `〜ところ (aspect in time / trait)` · `〜もの / 〜もん (feminine emphasis)`
- **Prerequisites**: `TK-3.11.4-no-particle`, `TK-3.7-past-verbs`
- **Mental Model**: Generic nouns anchor abstract concepts: こと treats events as experiences or occasional occurrences; ところ pinpoints a stage in time ('just ended / just about to') or a facet of character; もの/もん lends assertive, cutesy emotional justification.
- **Core Forms**: V(た)ことがある (have ever done) vs V(non-past)ことがある (sometimes do); 終わったところ (just finished) vs 行くところ (about to go); 優しいところもある; 〜もん.
- **Variation & Nuance Axes**:
  - [ ] past V-たことがある (experience) vs non-past V-ることがある (occasional occurrence)
  - [ ] ところ in time (するところ / したところ) vs character facet
  - [ ] もの / もん explanatory emphasis

### `TK-5.5-certainty` — Levels of Certainty (かもしれない, でしょう, だろう) (§5.5, N4)
- **Patterns**: `〜かもしれない / 〜かも` · `〜でしょう / 〜でしょうか` · `〜でしょ (casual)` · `〜だろう (masculine)`
- **Prerequisites**: `TK-3.2-state-of-being`, `TK-4.1-polite-stems`
- **Mental Model**: Japanese calibrates speaker commitment explicitly: かもしれない ('maybe/possibly', low certainty, NO だ), polite でしょう ('probably', fair certainty, or softens questions as 〜でしょうか), and casual rising でしょ / masculine だろう ('probably / right?').
- **Core Forms**: Clause + かもしれない (nouns/na-adj drop だ; polite かもしれません; casual かも). Sentence-final でしょう / だろう (often with んだ: 行くんだろう).
- **Variation & Nuance Axes**:
  - [ ] uncertainty ladder (かもしれない vs でしょう vs だろう)
  - [ ] dropping だ before かもしれない (学生かもしれない)
  - [ ] polite flat でしょう vs casual rising でしょ ('told you so / right?')
  - [ ] polite softening 〜でしょうか / 〜ますでしょうか

### `TK-5.6-amounts` — Expressing Amounts & Limits (だけ, のみ, しか, ばかり, すぎる, も, ほど, さ) (§5.6, N4-N3)
- **Patterns**: `〜だけ / 〜のみ` · `〜しか + neg / 〜っきゃ` · `〜ばかり / ばっか` · `Stem/Adj + すぎる` · `Amount + も` · `〜ほど / 〜ば〜ほど` · `Adj + さ`
- **Prerequisites**: `TK-3.3-wa-mo-ga`, `TK-4.8-conditionals`
- **Mental Model**: Japanese encodes quantity evaluations via particles and suffixes: だけ neutrally bounds ('just'), しか forces a negative verb ('nothing but'), ばかり spotlights an overwhelming skew ('nothing else / all X'), すぎる flags excess, Amount+も emphasizes 'as much as', and ほど measures extent.
- **Core Forms**: だけ before major particles (これだけは), after minor (からだけ); のみ (written); しか + negative verb; ばかり/ばっか; すぎる (verb stem / adj drop い / 〜ない->〜なさすぎる); ほど (〜ば〜ほど 'the more...'); adj+さ turns adjective into measurable noun (高さ).
- **Variation & Nuance Axes**:
  - [ ] neutral だけ vs negative-bound しか+ない vs written のみ
  - [ ] particle ordering (これだけは / からだけ vs からしか)
  - [ ] すぎる on verbs, adjectives, and negatives (足りなさすぎる)
  - [ ] Amount + も excess emphasis (三時間も)
  - [ ] extent ほど & proportional ば〜ほど
  - [ ] adjective nominalization 〜さ (高さ)

### `TK-5.7-similarity-hearsay` — Similarity, Appearance & Hearsay (よう, みたい, そう, そうだ, らしい, っぽい) (§5.7, N4-N3)
- **Patterns**: `〜ようだ / のようだ / なようだ` · `〜みたい (na-adj)` · `Stem/Adj(drop い) + そう (outcome)` · `Plain + そうだ (hearsay)` · `〜らしい (hearsay/typicality)` · `〜っぽい (casual i-adj)`
- **Prerequisites**: `TK-4.7-suru-naru`, `TK-5.5-certainty`
- **Mental Model**: English 'seems/looks like' splits by evidence source: よう/みたい (apparent similarity from observation—like/appears to be), Stem/Adj+そう (visual/immediate prediction of outcome, 'about to/looks tasty', no nouns, いい->よさそう, ない->なさそう), Plain+そうだ (direct hearsay 'I heard'), らしい (hearsay inference or quintessential behavior), and っぽい (casual '-ish').
- **Core Forms**: よう (noun+の, na+な); みたい (conjugates like noun/na-adj, NOT *みたくない!); outcome そう (verb stem, adj drop い, いい->よさそう, neg い->さそう); hearsay そうだ (plain + そうだ, noun/na+だそうだ); らしい (i-adj); っぽい (i-adj).
- **Variation & Nuance Axes**:
  - [ ] visual/sensory prediction 〜そう (おいしそう / 倒れそう / なさそう) vs hearsay 〜そうだ (降るそうだ)
  - [ ] よう (written/general) vs みたい (casual, na-adj conjugation)
  - [ ] らしい (inferred hearsay vs behavioral typicality 子供らしくない)
  - [ ] casual 〜っぽい (-ish)
  - [ ] かわいそう trap (not from かわいい)

### `TK-5.8-hou-yoru` — Comparisons, Methods & Sources (方, より, によって, によると) (§5.8, N4-N3)
- **Patterns**: `A の方が B より` · `V(た)方がいい` · `誰/何/どこ + より(も)` · `Stem + 方 (かた)` · `〜によって` · `〜によると`
- **Prerequisites**: `TK-3.11.4-no-particle`, `TK-4.1-polite-stems`
- **Mental Model**: 方 (ほう) selects one side/direction for comparison ('the side of A is X-er'; past V-た方がいい gives confident advice), while Stem+方 (かた) creates a noun for 'way of doing V'. より marks the baseline compared against ('rather than'). よる branches into 'depending on' (によって) and 'according to' (によると).
- **Core Forms**: A の方が B より Adj; V-た方がいい / V-ない方がいい; Question-word + より(も) (superlative); Stem + 方 (いきかた); N によって (depends on); Source によると (according to).
- **Variation & Nuance Axes**:
  - [ ] comparison A の方が B より vs implicit context
  - [ ] advice V-た方がいい vs V-ない方がいい (vs V-なかった方がよかった)
  - [ ] superlative with 誰より / 何より(も)
  - [ ] Stem + かた noun & particle shift (新宿の行き方)
  - [ ] によって (dependency) vs によると (information source)

### `TK-5.9-easy-hard` — Ease & Difficulty of Actions (〜やすい / 〜にくい / 〜がたい / 〜づらい) (§5.9, N4-N3)
- **Patterns**: `Stem + やすい` · `Stem + にくい` · `Stem + がたい` · `Stem + づらい`
- **Prerequisites**: `TK-4.1-polite-stems`
- **Mental Model**: Attaching やすい/にくい to a verb stem turns the action itself into a regular i-adjective describing how easy or hard it is to perform (with がたい for abstract/mental difficulty and づらい for painful/awkward difficulty).
- **Core Forms**: Verb stem + やすい / にくい / がたい / づらい (all conjugate as regular i-adjectives).
- **Variation & Nuance Axes**:
  - [ ] 〜やすい vs 〜にくい physical/everyday ease
  - [ ] 〜にくい (physical/general) vs 〜がたい (mental/abstract, written) vs 〜づらい (painful/awkward)
  - [ ] i-adjective conjugations (見にくかった / 読みづらいな)

### `TK-5.10-more-negatives` — Additional Negatives ('Without Doing' 〜ないで / 〜ず, 〜ん, 〜ぬ) (§5.10, N4-N2)
- **Patterns**: `V-ないで` · `V-ず(に)` · `〜ん (masc casual)` · `〜ぬ (classical)`
- **Prerequisites**: `TK-3.6-negative-verbs`, `TK-4.4.2-te-form`
- **Mental Model**: To say you did B 'without doing A', Japanese appends で to the negative verb (〜ないで, distinct from sequential 〜なくて) or uses formal 〜ず(に). Older/masculine 〜ん and classical 〜ぬ compress negative endings.
- **Core Forms**: ないで: plain neg + で (食べないで寝た). ず: drop ない + ず(に); する->せず, 来る->こず. ん: drop ない + ん (知らん, する->せん, くる->こん). ぬ: drop ない + ぬ (知らぬ, せぬ, こぬ).
- **Variation & Nuance Axes**:
  - [ ] 〜なくて (sequential cause/contrast) vs 〜ないで ('without doing')
  - [ ] spoken 〜ないで vs formal/written 〜ずに (せず/こず)
  - [ ] masculine casual 〜ん / 〜んかった (すまん / 知らんかった)
  - [ ] classical/literary 〜ぬ (思わぬ結果)

### `TK-5.11-wake-tosuru` — Conclusions (わけ) & Hypotheses / Roles (とする) (§5.11, N3-N2)
- **Patterns**: `〜という訳` · `〜わけ(が)ない` · `〜わけにはいかない` · `〜とする / 〜としたら` · `〜として(は) / 〜としても`
- **Prerequisites**: `TK-4.12-toiu`, `TK-4.8-conditionals`
- **Mental Model**: わけ draws a logical deduction anyone could infer ('that means / no reasonable way わけがない / cannot afford to わけにはいかない'). とする treats a clause or noun as an assumed scenario ('suppose X', 'even assuming X としても', 'in the capacity of X として').
- **Core Forms**: わけ acts as a noun; わけない means 'no way' (or adj-like 'super easy'); わけにはいかない = 'must not at all costs'. Plain/N + とする / としたら / として(は) / としても.
- **Variation & Nuance Axes**:
  - [ ] logical deduction わけ vs explanatory の
  - [ ] 〜わけ(が)ない ('no way') vs adj-like わけない ('easy')
  - [ ] 〜わけにはいかない ('cannot possibly / must not')
  - [ ] hypothetical 〜としたら / 〜としても vs role 〜として

### `TK-5.12-time-actions` — Time-Anchored Actions (〜ばかり, 〜とたん, 〜ながら, 〜まくる) (§5.12, N4-N3)
- **Patterns**: `V(た)ばかり / 〜ばっか` · `V(た)とたん(に)` · `Stem + ながら / N/Adj + ながら(も)` · `Stem + まくる`
- **Prerequisites**: `TK-3.7-past-verbs`, `TK-4.1-polite-stems`
- **Mental Model**: Time-anchored expressions relate events on a timeline: V-たばかり ('just finished', subjective recency), V-たとたん(に) ('the instant X happened, uncontrollable Y occurred'), Stem+ながら ('while doing A, main action B'—or 'even while [state]'), and Stem+まくる ('do relentlessly').
- **Core Forms**: Past + ばかり (noun-like: 食べたばかりだ); Past + とたん(に) (result MUST be outside speaker control); Stem + ながら / Neg + ながら (or Noun/Na-adj + ながら(も), no だ); Stem + まくる (u-verb, usually 〜まくっている).
- **Variation & Nuance Axes**:
  - [ ] 〜たばかり (just finished) vs amount 〜ばかり
  - [ ] 〜たとたん(に) uncontrollable-result constraint
  - [ ] concurrent action 〜ながら (main verb last!) vs concessive state 〜ながらも
  - [ ] relentless repetition 〜まくる

### `TK-5.13-unchanged` — Leaving Things Unchanged (まま vs っぱなし) (§5.13, N4-N3)
- **Patterns**: `Clause/Nounの + まま` · `Stem + っぱなし`
- **Prerequisites**: `TK-3.10-relative-clauses`, `TK-4.1-polite-stems`
- **Mental Model**: Both describe an unchanged state, treated like nouns: まま is neutral/polite ('just as it is'), whereas Stem+っぱなし implies neglect or leaving something undone (e.g., leaving the window/TV on).
- **Core Forms**: Clause/V-た/V-ない/Nounの + まま; Verb stem + っぱなし (noun-like: 開けっ放しだった).
- **Variation & Nuance Axes**:
  - [ ] polite/neutral このまま vs negative/past state 〜ないまま
  - [ ] neglectful 〜っぱなし (開けっ放し / つけっぱなし)
  - [ ] noun modifier の with both (そのまま / 〜っぱなしにする)

## Chapter 6: Advanced Topics

Formal written register, expectations/duties, minimum bounds, outward signs of emotion/atmosphere, formal non-feasibility, tendencies, advanced volitional, covered-in suffixes, immediate proximity, and literary wrap-up patterns.

| ID | § | Topic | Band | Status | Studio | Anki (Jlab) |
| :--- | :--- | :--- | :--- | :--- | ---: | ---: |
| `TK-6.1-formal-written` | 6.1 | Formal Written Style (である / ではない & Stem Conjunction) | N3-N2 | `unseen` | 0 | — |
| `TK-6.2-expectations-obligations` | 6.2 | Expectations & Duties (はず, べき, べく, べからず) | N3-N1 | `unseen` | 0 | — |
| `TK-6.3-minimum-expectation` | 6.3 | Minimum Expectations & Extreme Contrasts ((で)さえ, (で)すら, おろか/どころか) | N3-N1 | `unseen` | 0 | — |
| `TK-6.4-showing-signs` | 6.4 | Outward Signs & Atmosphere (〜がる, 〜んばかり, 〜めく) | N3-N1 | `unseen` | 0 | — |
| `TK-6.5-formal-non-feasibility` | 6.5 | Formal Non-Feasibility (〜ざるを得ない, やむを得ない, 〜かねる/かねない) | N2-N1 | `unseen` | 0 | — |
| `TK-6.6-tendencies` | 6.6 | Tendencies & Ongoing Trends (〜がち, 〜つつ/つつある, きらいがある) | N2-N1 | `unseen` | 0 | — |
| `TK-6.7-advanced-volitional` | 6.7 | Advanced Volitional (まい, 〜ようが〜まいが, であろう, かろう) | N2-N1 | `unseen` | 0 | — |
| `TK-6.8-covered-by` | 6.8 | Covered By / Riddled With (だらけ, まみれ, ずくめ) | N2-N1 | `unseen` | 0 | — |
| `TK-6.9-advanced-proximity` | 6.9 | Immediate Proximity of Actions (が早いか, や否や, そばから) | N1 | `unseen` | 0 | — |
| `TK-6.10-advanced-others` | 6.10 | Unexpected Turns, Dual-Purpose Actions & Outcomes (思いきや, 〜がてら, 〜あげく) | N2-N1 | `unseen` | 0 | — |

### `TK-6.1-formal-written` — Formal Written Style (である / ではない & Stem Conjunction) (§6.1, N3-N2)
- **Patterns**: `〜である / 〜であった` · `〜ではない / 〜ではなかった` · `Stem + 、(formal sequence)` · `〜ており`
- **Prerequisites**: `TK-4.4.2-te-form`, `TK-5.2-keigo`
- **Mental Model**: Formal expository prose (Wikipedia, newspapers, reports) replaces だ/です with neutral-authoritative である (negated as ではない) and chains clauses using bare verb stems (〜ており for 〜ている) instead of casual te-form.
- **Core Forms**: N/Na-adj + である / ではない / であった / ではなかった. Sequential clause: verb stem (し, 付け) or 〜ており.
- **Variation & Nuance Axes**:
  - [ ] 4-register state-of-being comparison (だ / です / でございます / である)
  - [ ] negative ではない (inserting は before ない)
  - [ ] formal verb-stem clause chaining & 〜ており

### `TK-6.2-expectations-obligations` — Expectations & Duties (はず, べき, べく, べからず) (§6.2, N3-N1)
- **Patterns**: `〜はず / 〜はずがない` · `〜べき / すべき` · `〜べく / すべく` · `〜べからず / すべからず`
- **Prerequisites**: `TK-3.10-relative-clauses`, `TK-5.8-hou-yoru`
- **Mental Model**: はず expresses logical expectation ('supposed to be/happen', negated as はずがない), whereas べき expresses moral/situational obligation ('ought to do', too strong for casual advice—use 方がいい instead). Literary べく ('in an effort to') and べからず ('must not') complete the べき family.
- **Core Forms**: はず acts as noun (Noun+の, Na+な, い-adj, Verb); neg expectation: 〜はずがない. べき acts as noun (する->するべき/すべき); べく/べからず (する->すべく/すべからず).
- **Variation & Nuance Axes**:
  - [ ] logical expectation はず vs duty べき vs personal advice 方がいい
  - [ ] negative 〜はずがない vs confirmatory 〜はずじゃない？
  - [ ] する -> すべき / すべく / すべからず optional る drop
  - [ ] written/signage べからず & べく

### `TK-6.3-minimum-expectation` — Minimum Expectations & Extreme Contrasts ((で)さえ, (で)すら, おろか/どころか) (§6.3, N3-N1)
- **Patterns**: `N (で)さえ / Stem+さえ` · `N (で)すら` · `N はおろか / 〜どころか`
- **Prerequisites**: `TK-4.1-polite-stems`, `TK-4.8-conditionals`
- **Mental Model**: さえ and older すら point to the barest minimum bar—either failing to reach even that ('not even X') or showing that X alone suffices ('if only X'). おろか and common どころか dismiss X as absurdly out of reach compared to Y ('forget X, not even Y').
- **Core Forms**: N + (で)さえ / (で)すら; V-stem + さえ + する (or te-form + さえ). A はおろか B / A どころか B.
- **Variation & Nuance Axes**:
  - [ ] negative failure ('not even') vs conditional sufficiency ('if only さえ…ば')
  - [ ] verb-stem/te-form さえ (読んでさえいれば)
  - [ ] noun-only すら vs さえ
  - [ ] literary おろか vs everyday どころか

### `TK-6.4-showing-signs` — Outward Signs & Atmosphere (〜がる, 〜んばかり, 〜めく) (§6.4, N3-N1)
- **Patterns**: `Adj(drop い) + がる / 〜たがる / 〜がり屋` · `V(ん)ばかり(に)` · `Noun + めく (u-verb)`
- **Prerequisites**: `TK-4.10-desire-suggestions`, `TK-5.10-more-negatives`
- **Mental Model**: Three part-of-speech specialists express observable signs without mind-reading: がる turns emotion/desire adjectives into u-verbs for OTHER people's visible behavior (怖がる, 行きたがる); んばかり turns verbs into 'as if about to burst/say'; めく turns nouns into 'taking on the air of' (秋めいた).
- **Core Forms**: Adj/たい drop い (na-adj keep) + がる (u-verb) or +がり屋 ('person prone to'). Verb 〜ん + ばかり(に) (other tenses: plain+ばかり). Noun + めく (u-verb, mostly past 〜めいた).
- **Variation & Nuance Axes**:
  - [ ] 1st-person 〜たい/怖い vs 3rd-person observed 〜たがる/怖がる
  - [ ] 〜がり屋 trait nouns (寒がり屋)
  - [ ] 〜んばかり(に) vivid 'as if about to' (言わんばかりに)
  - [ ] 〜めいた atmospheric state (秋めいた / 謎めいた)

### `TK-6.5-formal-non-feasibility` — Formal Non-Feasibility (〜ざるを得ない, やむを得ない, 〜かねる/かねない) (§6.5, N2-N1)
- **Patterns**: `Neg(ざる) + を得ない` · `やむを得ない` · `Stem + かねる / かねない`
- **Prerequisites**: `TK-4.9-must-permission`, `TK-5.10-more-negatives`
- **Mental Model**: Formal prose expresses unavoidable necessity or delicate refusal via 得る ('obtain'): ざるを得ない ('cannot obtain not-doing -> forced to reluctantly'), やむを得ない ('unavoidable circumstances'), and Stem+かねる ('cannot bring oneself to do' / negative かねない 'risk of bad outcome').
- **Core Forms**: ざらない -> ざるを得ない (する->せざるを得ない, 来る->こざるを得ない); やむを得ない (set phrase); Stem + かねる (polite refusal) vs Stem + かねない (risk of bad event).
- **Variation & Nuance Axes**:
  - [ ] reluctant obligation 〜ざるを得ない vs general 〜なければ
  - [ ] situational やむを得ない vs しょうがない
  - [ ] polite inability 〜かねます vs negative risk 〜かねない

### `TK-6.6-tendencies` — Tendencies & Ongoing Trends (〜がち, 〜つつ/つつある, きらいがある) (§6.6, N2-N1)
- **Patterns**: `Stem/Noun + がち (na-adj)` · `Stem + つつ / つつある` · `Plain/Neg + きらいがある`
- **Prerequisites**: `TK-5.12-time-actions`
- **Mental Model**: Formal tendencies divide into prone-to-happen states (がち, usually undesirable, na-adj), balanced ongoing/literary simultaneous actions or broad trends (つつ / つつある), and ingrained bad habits (noun-like きらいがある).
- **Core Forms**: Stem/N + がち (na-adj: 忘れがち / 病気がち); Stem + つつ (literary 'while') / つつある (evolving trend); Plain/V-ない + きらいがある.
- **Variation & Nuance Axes**:
  - [ ] 〜がち on verbs vs nouns
  - [ ] literary 〜つつ (equal weight) vs everyday 〜ながら
  - [ ] evolving trend 〜つつある
  - [ ] negative habit きらいがある

### `TK-6.7-advanced-volitional` — Advanced Volitional (まい, 〜ようが〜まいが, であろう, かろう) (§6.7, N2-N1)
- **Patterns**: `V + まい (neg volitional)` · `V(vol) + が + V(neg-vol) + が` · `〜であろう` · `Adj/Neg + かろう`
- **Prerequisites**: `TK-4.10-desire-suggestions`, `TK-6.1-formal-written`
- **Mental Model**: Formal/literary Japanese extends volition to express firm negative resolve or doubt (まい), total indifference between doing or not doing (〜ようが〜まいが), and classical likelihood on だ (であろう) and い-endings (かろう).
- **Core Forms**: まい: ru-verb stem+まい, u-verb dict+まい, する->するまい/しまい, ます+まい. Lack of relation: 食べようが食べまいが. Formal likelihood: であろう / ではなかろう / 早かろう.
- **Variation & Nuance Axes**:
  - [ ] firm resolve/doubt 〜まい
  - [ ] irrelevant pair 〜ようが〜まいが (あろうがあるまいが)
  - [ ] formal likelihood であろう vs でしょう
  - [ ] classical 〜かろう (早かろうが遅かろうが)

### `TK-6.8-covered-by` — Covered By / Riddled With (だらけ, まみれ, ずくめ) (§6.8, N2-N1)
- **Patterns**: `Noun + だらけ` · `Noun + まみれ` · `Noun + ずくめ`
- **Prerequisites**: `TK-3.11.4-no-particle`
- **Mental Model**: All three attach directly to nouns and act as nouns, differing by physicality and connotation: だらけ = riddled negatively with abstract or physical things (mistakes, dust); まみれ = literally smeared/coated in physical substances (oil, sweat, blood); ずくめ = entirely/exclusively X from head to toe (often colors or good things).
- **Core Forms**: Noun + だらけ / まみれ / ずくめ (modify next noun via の).
- **Variation & Nuance Axes**:
  - [ ] abstract/undesirable だらけ (間違いだらけ)
  - [ ] physical-coating まみれ (油まみれ, *間違いまみれ invalid)
  - [ ] entirety/attire ずくめ (黒ずくめ / いいことずくめ)

### `TK-6.9-advanced-proximity` — Immediate Proximity of Actions (が早いか, や否や, そばから) (§6.9, N1)
- **Patterns**: `V + が早いか` · `V + や(否や)` · `V + そばから`
- **Prerequisites**: `TK-5.12-time-actions`
- **Mental Model**: Three literary patterns intensify 〜とたん(に) along distinct axes: が早いか and や否や capture near-simultaneous single events ('the split second A happened, B fired'), while そばから captures frustratingly repeated undoing ('no sooner do I A than B happens again').
- **Core Forms**: Dict/Past + が早いか (past result); Dict + や / や否や (やいなや); Dict/(Past) + そばから (usually non-past repeated result).
- **Variation & Nuance Axes**:
  - [ ] instantaneous single event が早いか vs や(否や)
  - [ ] recurring cycle そばから
  - [ ] tense constraints on the following clause

### `TK-6.10-advanced-others` — Unexpected Turns, Dual-Purpose Actions & Outcomes (思いきや, 〜がてら, 〜あげく) (§6.10, N2-N1)
- **Patterns**: `Clause + と + 思いきや` · `Noun/Stem + がてら(に)` · `V(た)/Nounの + あげく(に)`
- **Prerequisites**: `TK-4.11-quoted-clauses`, `TK-5.12-time-actions`
- **Mental Model**: 思いきや marks an outcome that flatly overturned what you assumed; がてら tucks a secondary side errand inside a main activity ('while doing A, also B'); あげく sums up a negative/exhausting outcome after prolonged effort.
- **Core Forms**: Clause + と + 思いきや; Noun/V-stem + がてら(に); V-past / Nounの + あげく(の果て).
- **Variation & Nuance Axes**:
  - [ ] broken assumption 思いきや
  - [ ] incidental side action がてら (noun vs verb stem) vs strict concurrency ながら
  - [ ] prolonged effort -> bad ending あげく
