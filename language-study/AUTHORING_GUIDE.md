# Language Studio Content & Media Authoring Guide

This guide defines the authoring contract for passages (crafted stories and timestamped song lyrics), Study Paths, progressive Concept Labs, zero-spoiler Drills, shared concept illustrations, TTS audio generation, static validation, and the Next Content Brief loop in `language-study/`.

---

## 1. Directory & Track Convention

Each language lives under `language-study/<lang>/`:

```text
language-study/
├── studio/                       # Modular HTML/CSS/JS frontend (index.html, styles.css,
│                                 #   diagrams.js, app.js, study-path.js, labs.js, practice.js)
├── media/concepts/               # Cross-language concept illustrations + manifest.json
├── scripts/
│   ├── studio.py                 # Local HTTP server + JSON progress & telemetry API (127.0.0.1:8766)
│   ├── sync_grammar_outline.py   # Syncs grammar-map.json -> GRAMMAR_OUTLINE.md
│   ├── tts_gen.py                # Pre-renders passage, lab & drill audio via edge-tts (.venv)
│   ├── validate_content.py       # Static schema, audio completeness & Zero-Spoiler Hygiene validator
│   ├── test_studio.py            # Isolated unittest suite for studio.py API & persistence
│   ├── svg_concepts.py           # Validates SVGs, renders PNG contact sheets, builds manifest.json
│   ├── sync_concept_links.py     # Links passage tokens & vocab-bank words to concepts
│   ├── anki_grammar_sync.py      # Syncs Jlab .apkg grammar progress -> grammar-map.json
│   └── vocab_import.py           # Bulk imports CSV/TSV or Anki .apkg decks into vocab-bank.json
└── <lang>/
    ├── GRAMMAR_OUTLINE.md        # Auto-synced Markdown checklist from grammar-map.json
    ├── data/
    │   ├── grammar-map.json      # Authored: tracked grammar concepts & variation axes
    │   ├── study-path.json       # Authored (optional): Units -> Arcs -> continuous zero-cap Steps
    │   ├── concept-labs.json     # Authored (optional): deep progressive Concept Labs
    │   ├── drills.json           # Authored (optional): zero-typing Practice drills (5 mechanics)
    │   ├── vocab-bank.json       # State: word familiarity, senses, Anki metadata & exposures
    │   ├── daily-log.json        # State: per-day sentence and passage counts
    │   ├── study-state.json      # Auto-created state: resumable cursor, completed steps, drill SRS
    │   └── friction-log.json     # Auto-created state: aggregated silent Reader telemetry
    ├── passages/                 # Story & song JSONs (+ passages/<id>/audio/ sentence MP3s)
    └── audio/
        ├── labs/                 # Concept Lab contrast-pair & example MP3s (+ .audio-cache.json)
        ├── drills/               # Drill audio MP3s (+ .audio-cache.json)
        └── <track>.mp3           # Optional full song tracks (`audio_track` for song mode)
```

Adding another language (such as `korean`) requires creating `language-study/<lang>/data/{grammar-map.json,vocab-bank.json,daily-log.json}` and `language-study/<lang>/passages/`. Authoring `study-path.json`, `concept-labs.json`, and `drills.json` is optional—`studio.py` returns graceful empty lists or baseline Concept Labs synthesized from `grammar-map.json` until unit packs are authored.

---

## 2. Passage JSON Schema (`story` and `song` modes)

Save each passage as `language-study/<lang>/passages/<id>.json`.

```json
{
  "id": "01-rainy-bakery-cat",
  "language": "japanese",
  "title": "雨の日のパン屋と黒い猫",
  "title_en": "The Rainy-Day Bakery and the Black Cat",
  "genre": "slice-of-life",
  "mode": "story",
  "level": "N5-N4",
  "summary": "A short slice-of-life story contrasting ongoing actions vs. resultant states.",
  "audio_track": "song.mp3",
  "target_grammar": ["TK-4.5.1-teiru", "TK-4.4.4-noni"],
  "grammar_spotlights": [
    {
      "sentence_id": "s01",
      "grammar_id": "TK-4.5.1-teiru",
      "variation": "ongoing durative action (食べている / 雨が降っている)"
    }
  ],
  "sentences": [
    {
      "id": "s01",
      "speaker": "narrator",
      "speaker_label": "Narrator",
      "text": "朝から雨が降っている。",
      "audio": "s01.mp3",
      "start_sec": 0.0,
      "end_sec": 3.4,
      "translation": "Rain has been falling since morning.",
      "literal": "From morning, rain is in-the-state-of falling.",
      "tokens": [
        {
          "surface": "朝",
          "reading": "あさ",
          "ruby": [["朝", "あさ"]],
          "lemma": "朝",
          "pos": "noun",
          "gloss": "morning",
          "core_meaning": "morning (from dawn through mid-morning)"
        },
        {
          "surface": "から",
          "reading": "から",
          "ruby": [["から", ""]],
          "lemma": "から",
          "pos": "particle",
          "gloss": "since / starting from",
          "core_meaning": "starting point in time or space; logical reason/cause",
          "diagram": "kara",
          "grammar_id": "TK-4.4.3-kara-node",
          "grammar_note": "Here から marks a starting point in time ('since morning'), distinct from its clause-reason use ('because')."
        }
      ]
    }
  ]
}
```

### Required Structural Invariants
1. **Exact Text Reconstruction**: Concatenating every `token.surface` in `sentence.tokens` MUST equal `sentence.text` character-for-character (including punctuation such as `。`, `、`, `「`, `」`).
2. **Exact Ruby Reconstruction**: Concatenating `pair[0]` for every `[base, reading]` pair in `token.ruby` MUST equal `token.surface`. Use `""` (empty string) for kana segments that do not take furigana (e.g., `[["降", "ふ"], ["っている", ""]]`).
3. **Valid Grammar IDs**: Every `grammar_id` in `target_grammar`, `grammar_spotlights`, and `token.grammar_id` MUST exist in `data/grammar-map.json`. Token `grammar_id` values also power the Reader popover's **"Open Concept Lab →"** (`#popOpenLabBtn`) link and auto-collected `passage_examples` in `GET /api/<lang>/labs/<grammar_id>`.
4. **Matched Variation Labels**: In `grammar_spotlights`, match `variation` to strings in `grammar-map.json`'s `variation_axes` whenever showcasing one of those axes so completing a passage checks off that axis automatically in `GRAMMAR_OUTLINE.md`.
5. **Valid Concept Slugs**: Any `token.concept_slug` should resolve to an entry in `language-study/media/concepts/manifest.json` (plus optional `emoji` fallback).

### Song Lyrics (`"mode": "song"`)
Song passages share the exact same schema, with two additions:
- Top-level `"audio_track"`: filename (e.g., `"song.mp3"` or `"song.m4a"`) stored under `language-study/<lang>/audio/<filename>` (served at `/audio/<lang>/tracks/<filename>`).
- Per-sentence `"start_sec"` and `"end_sec"` (numbers in seconds): the studio plays `audio_track`, highlights the active lyric line as `audio.currentTime` crosses `[start_sec, end_sec]`, and lets you click any line to seek directly to `start_sec`.

---

## 3. Variation-Matrix Authoring Rules (Anti-Template Craft)

To build deep comprehension instead of fragile pattern-matching on identical frames:

1. **No Cookie-Cutter Sentences**: Never repeat the same `[Time] + [Place] + [Object]を + [Verb]` skeleton across consecutive lines. Vary sentence openings (topicless observations, quoted thoughts, subordinate clauses, dialogue fragments, modifiers).
2. **Contrastive Grammar Axes in Every Passage**: Each target concept should appear across multiple distinct axes—for instance:
   - `ている`: ongoing durative action (`降っている`, `作っている`), resultant state (`開いている`, `ついている`, `並んでいる`), and habitual/general truth (`知っている`, `住んでいる`).
   - `に` vs `で`: static existence/destination (`パン屋にいる`, `駅に着く`) vs active arena of action (`台所で作る`, `電車で読む`).
   - `のに` vs `けど`: frustrated expectation (`降っているのに...`) vs soft contrast or scene-setting transition (`高いけど...`, `まだ早いけど、もう開いている`).
   - Transitive vs Intransitive pairs: pair intentional human action (`ドアを開ける`, `電気をつける`) with spontaneous/observed scene state (`ドアが開く`, `電気がつく`).
3. **Vocabulary Recycling Across Contexts**: Reuse core words (`見る`, `持つ`, `開く/開ける`, `音`, `光`, `時間`, `店`, `駅`) in new collocations and registers (plain casual narration/dialogue vs `ます/です` polite speech) so the same word is met in multiple shades of meaning.
4. **Forward-Compatible Explanations (`grammar_note` & `core_meaning`)**:
   - Frame `core_meaning` around the underlying image/role (e.g., `は` marks the stage/topic being commented on, NOT `"is"`).
   - Explain `ている` as *entering and remaining in a state* (ongoing action for durative verbs, resultant state for punctual change-of-state verbs).
   - Explain `の` (`explanatory の`) as wrapping a claim as shared/sought context rather than adding empty politeness.

---

## 4. Shared Concept Visuals Pipeline (Agent-Authored SVG + Vision QA)

1. Content words link to `256×256` standalone `.svg` illustrations under `language-study/media/concepts/<slug>.svg` (1–4 KB each, infinitely sharp across Retina and Light/Dark themes) via `token.concept_slug`, while particles and grammar patterns link to inline SVG diagrams in `studio/diagrams.js` via `token.diagram`.
2. **Never hardcode SVG strings inside Python scripts.** Instead, generate bespoke `.svg` illustrations via an SVG-artist subagent:
   - Give the agent each word's `slug`, Japanese lemma/reading, English meaning, and a **concrete visual scene/metaphor** (characters, poses, facial expressions, recognizable props—never vague geometric circles/checkmarks alone and zero `<text>` tags).
   - Write each file directly as `language-study/media/concepts/<slug>.svg` (`viewBox="0 0 256 256"`).
3. **Mandatory Contact-Sheet Vision QA**:
   - Rasterize a labeled PNG contact sheet via `Rsvg` (`python3 language-study/scripts/svg_concepts.py --validate --sheet scratch/qa-sheet.png --slugs ...`) and inspect it directly with `read_file`.
   - Any icon that looks ambiguous, cluttered, clipped, or fails to immediately suggest its word's meaning without reading the caption gets redrawn and re-checked before indexing.
4. Rebuild `language-study/media/concepts/manifest.json` and sync word links:
   ```bash
   python3 language-study/scripts/svg_concepts.py --validate --rebuild-manifest
   python3 language-study/scripts/sync_concept_links.py --lang japanese --refresh
   ```

---

## 5. Authoring `study-path.json` (Units → Arcs → Continuous Steps)

Save at `language-study/<lang>/data/study-path.json`.

- **Zero Daily Cap Design**: Never gate steps by calendar day or daily quotas. Organize curriculum into `units -> arcs -> steps` as a continuous, self-paced flow. `study-state.json` persists the exact resumable `cursor` (`unit_id`, `arc_id`, `step_id`, `passage_id`, `sentence_idx`, `drill_set`, `drill_idx`) and `completed_steps` across reloads.
- **Pedagogical Arc Pattern**: Pair a high-friction **Concept Lab** (`lab` / `review`) → **Passage** (`passage`, in `reading` or `listening` mode) → targeted **Drill Set** (`drill`) inside each arc so conceptual framing, pattern-rich immersion, and active discrimination reinforce one another.

```json
{
  "schema_version": "1.0",
  "language": "japanese",
  "units": [
    {
      "id": "u1-high-friction-rescue",
      "title": "Unit 1: High-Friction Grammar Rescue",
      "description": "Narrative labs, stories, and zero-spoiler drills targeting top Jlab/Anki bottlenecks.",
      "arcs": [
        {
          "id": "u1-arc-a",
          "title": "Arc 1A: Particles & Frustrated Expectation",
          "description": "Ground verb roles (を/に/へ/で) and のに before reading Passage 01.",
          "steps": [
            {
              "id": "u1-s01-lab-particles",
              "type": "lab",
              "title": "Lab: Verb Action Particles (を・に・へ・で)",
              "subtitle": "Pinpoint targets vs action stages.",
              "grammar_id": "TK-3.8-verb-particles",
              "estimated_minutes": 6
            },
            {
              "id": "u1-s02-passage-bakery",
              "type": "passage",
              "title": "Passage 01: Rainy-Day Bakery",
              "subtitle": "Spot ongoing vs resultant ている and unexpected のに.",
              "passage_id": "01-rainy-bakery-cat",
              "mode": "reading",
              "target_grammar": ["TK-3.8-verb-particles", "TK-4.4.4-noni"],
              "estimated_minutes": 8
            },
            {
              "id": "u1-s03-drills-arc-a",
              "type": "drill",
              "title": "Arc 1A Drills",
              "subtitle": "Contrast, cloze, Parsons order, bug-spotting & listening.",
              "drill_set": "u1-arc-a",
              "target_grammar": ["TK-3.8-verb-particles", "TK-4.4.4-noni"],
              "estimated_minutes": 8
            }
          ]
        }
      ]
    }
  ]
}
```

### Valid `step.type` Values
- `"lab"`: requires `grammar_id` (must exist in `grammar-map.json`). Opens `#conceptLabModal`.
- `"review"`: flexible review checkpoint—lab reviews use a scalar `grammar_id` (opening `#conceptLabModal`), while drill or passage reviews may target `drill_set` / `mode: "review"` / `target_grammar` or `passage_id` per `validate_content.py`.
- `"passage"`: requires `passage_id` (must match a passage JSON) and optional `mode` (`"reading"` | `"listening"`, defaults to `"reading"`). Opens `#viewReader` and tracks sentence cursor.
- `"drill"`: requires `drill_set` (must match `set` values in `drills.json`) and optional `target_grammar` (string or list of valid grammar IDs). Opens `#viewPractice`.

---

## 6. Authoring `concept-labs.json` (Deep Progressive Concept Labs)

Save at `language-study/<lang>/data/concept-labs.json`.

**Progressive Enrichment**: Every concept in `grammar-map.json` is automatically inspectable in `#conceptLabModal` via a clean baseline view (mental model, core forms, variation axes, inline diagram if mapped, and auto-collected `passage_examples`). Authoring an entry in `concept-labs.json` upgrades that concept to a **Deep Concept Lab**.

```json
{
  "schema_version": "1.0",
  "language": "japanese",
  "labs": {
    "TK-4.5.4-teoku": {
      "grammar_id": "TK-4.5.4-teoku",
      "hook_conflict": "Why does 窓を開けておく mean something completely different from 窓を開けている?",
      "mental_model_deep": "Vておく frames an action as deliberate preparation whose effect is left sitting in place for a future need.",
      "foreshadowing": "Watch for casual contractions 〜とく / 〜どく in speech and contrast with 〜てある (existing prepared state).",
      "diagram_key": "teoku",
      "extra_diagrams": ["te_aru"],
      "axis_matrix": {
        "title": "Intentional Prep vs Resulting State",
        "x_label": "Register / Form",
        "y_label": "Focus",
        "columns": ["Plain / Casual", "Polite"],
        "rows": [
          { "label": "Do in advance (〜ておく)", "cells": ["買っておく / 買っとく", "買っておきます"] },
          { "label": "Already left ready (〜てある)", "cells": ["買ってある", "買ってあります"] }
        ]
      },
      "contrast_pairs": [
        {
          "id": "teoku-inside-01",
          "boundary": "inside",
          "label": "Canonical advance prep",
          "jp": "明日早いから、今夜のうちに荷物をまとめておこう。",
          "reading": "あしたはやいから、こんやのうちににもつをまとめておこう。",
          "en": "Since tomorrow is early, I'll pack my bags tonight so they're ready.",
          "note": "Deliberate action performed now for tomorrow's benefit.",
          "audio": "teoku-inside-01.mp3"
        },
        {
          "id": "teoku-edge-01",
          "boundary": "edge",
          "label": "Spoken contraction 〜とく",
          "jp": "メモに書いてとくね。",
          "reading": "めもにかいてとくね。",
          "en": "I'll jot it down in a note for later, okay?",
          "note": "Natural casual contraction 〜ておく -> 〜とく (or 〜ておいて -> 〜といて).",
          "audio": "teoku-edge-01.mp3"
        },
        {
          "id": "teoku-outside-01",
          "boundary": "outside",
          "label": "Unintentional event mismatch",
          "jp": "急に雨が降っておいた。",
          "reading": "きゅうにあめがふっておいた。",
          "en": "(Unnatural: *It suddenly rained in advance.)",
          "note": "〜ておく requires volitional agency; weather cannot prepare deliberately.",
          "unacceptable": true
        }
      ],
      "jlab_examples": [
        {
          "id": "teoku-jlab-01",
          "jp": "先に席を取っておいたよ。",
          "reading": "さきにせきをとっておいたよ。",
          "en": "I grabbed us seats ahead of time.",
          "note": "Classic conversational use of 〜ておく.",
          "lapses": 2,
          "audio": "teoku-jlab-01.mp3"
        }
      ],
      "recycled_vocab": ["荷物", "先", "席"]
    }
  }
}
```

### Authoring Guardrails for Concept Labs
- Keep `hook_conflict`, `mental_model_deep`, and `foreshadowing` narrative and forward-compatible—never give fragile shortcuts that must be unlearned later.
- `diagram_key` (and `extra_diagrams`) must match keys in `studio/diagrams.js` (e.g., `wo`, `ni`, `e`, `de`, `noni`, `question_ka`, `temiru`, `teoku`, `teiku_tekuru`, `te_aru`).
- Every lab MUST include at least one `contrast_pairs` item for each boundary: `"inside"`, `"edge"`, and `"outside"`. Any pair without `unacceptable: true` MUST specify an `.mp3` filename in `audio` (stored under `language-study/<lang>/audio/labs/<filename>`).

---

## 7. Authoring `drills.json` (5 Zero-Typing Mechanics & Zero-Spoiler Hygiene)

Save at `language-study/<lang>/data/drills.json`.

### Common Required Fields
Every object in `"drills": [...]` requires:
- `id`: unique string ID
- `set`: drill set ID (e.g., `"u1-arc-a"` .. `"u1-arc-d"`)
- `grammar_id`: valid ID in `data/grammar-map.json`
- `mechanic`: `"contrast"` | `"cloze"` | `"parsons"` | `"spot_bug"` | `"listening_seg"`
- `prompt`: clear task instruction without leaking answers
- `explanation`: non-empty model-driven explanation shown after submission
- `audio`: non-empty `.mp3` filename under `language-study/<lang>/audio/drills/`
- `tts_text` (or `tts`): exact target-language text spoken by `tts_gen.py`
- `audio_when`: `"prompt"` for `listening_seg` (ear-first before options are answered); `"feedback"` for `contrast`, `cloze`, `parsons`, `spot_bug` (audio stays hidden until after submission)
- `recycled_vocab`: list of recycled lemmas (e.g., `["荷物", "電車"]`)

### All 5 Zero-Typing Mechanics
1. **`contrast`** (minimal-pair / boundary discrimination):
   - `options`: 3–4 unique non-empty strings
   - `answer_index`: `0 <= answer_index < len(options)`
2. **`cloze`** (contextual slot fill):
   - `sentence_with_blank`: Japanese sentence containing `____` (or `___` / `＿＿`)
   - `options`: 3–4 unique non-empty strings
   - `answer_index`: `0 <= answer_index < len(options)`
3. **`parsons`** (tap-to-order block assembly):
   - `prompt_en`: English meaning prompt
   - `blocks`: list of `>= 3` Japanese segments
   - `answer_order`: permutation of `0..len(blocks)-1`
   - `alt_orders`: list of `0+` valid alternative permutations when Japanese word order allows natural scrambling
4. **`spot_bug`** (diagnose & repair broken segment):
   - `sentence`: Japanese sentence containing an intentional error
   - `options`: 3–4 candidate diagnoses/segments
   - `answer_index`: `0 <= answer_index < len(options)`
   - `correction`: corrected sentence/phrase shown in feedback
5. **`listening_seg`** (audio-first segmentation & parsing):
   - `audio_when`: `"prompt"` (plays audio upfront while hiding `tts_text` transcript until after submit)
   - `options`: 3–4 unique non-empty strings
   - `answer_index`: `0 <= answer_index < len(options)`

### Zero-Spoiler Question Hygiene Rules (Enforced by `validate_content.py`)
- **No leaked labels**: Never put `Distractor:`, `Wrong:`, `Incorrect:`, `Correct:`, `Answer:`, `Solution:`, `Hint:`, `Spoiler:`, `Trap:`, `Decoy:` or bracketed `[wrong]` / `(incorrect)` tags inside prompts, options, or Parsons blocks.
- **No duplicate options**: All items in `options` must be distinct after whitespace/case normalization.
- **Valid indices & permutations**: `answer_index` must be in bounds; `answer_order` and every entry in `alt_orders` must be an exact permutation of `0..len(blocks)-1`.
- **Non-empty explanations**: Every drill needs a meaningful `explanation`.

---

## 8. Generating TTS Audio & Running Validation

**Python Environment Note**: `edge_tts` is installed in `language-study/.venv/bin/python`, while `studio.py`, `validate_content.py`, `test_studio.py`, and `svg_concepts.py` run with system `python3` (which has `gi.repository.Rsvg` / `cairo` / `PIL`).

```bash
# Generate audio for passages, Concept Labs, and Drills (.venv required)
language-study/.venv/bin/python language-study/scripts/tts_gen.py --lang japanese --passage language-study/japanese/passages/01-rainy-bakery-cat.json
language-study/.venv/bin/python language-study/scripts/tts_gen.py --lang japanese --all
language-study/.venv/bin/python language-study/scripts/tts_gen.py --lang japanese --labs
language-study/.venv/bin/python language-study/scripts/tts_gen.py --lang japanese --drills
language-study/.venv/bin/python language-study/scripts/tts_gen.py --lang japanese --all-media

# Preview or force regeneration
language-study/.venv/bin/python language-study/scripts/tts_gen.py --lang japanese --all-media --dry-run
language-study/.venv/bin/python language-study/scripts/tts_gen.py --lang japanese --labs --force
```

Each audio directory (`passages/<id>/audio/`, `audio/labs/`, `audio/drills/`) maintains a `.audio-cache.json` keyed by `sha256(f"{text}|edge|{voice}")[:16]` so editing `tts_text` automatically regenerates only changed clips.

```bash
# Static content, schema, audio & Zero-Spoiler Hygiene validation
python3 language-study/scripts/validate_content.py --lang japanese
# Skip Unit 1 count/ID assertions for general tracks or future units:
python3 language-study/scripts/validate_content.py --lang japanese --no-unit1

# Concept SVG artwork & manifest validation
python3 language-study/scripts/svg_concepts.py --validate

# Backend unit test suite (isolated temp directories)
python3 -m unittest language-study/scripts/test_studio.py -v
```

---

## 9. The Next Content Brief Authoring Loop

Language Studio keeps `#viewReader` free of manual tagging clutter while closing the feedback loop automatically:

1. **Silent Reader Telemetry**: Natural interactions (`word_lookup`, `audio_replay` >= 2× on a sentence, `speed_slow` at `0.75×`/`0.85×`, manual `early_reveal` in Listening-First mode, and `translation_peek`) post to `POST /api/<lang>/progress/telemetry` and aggregate in `data/friction-log.json`.
2. **Drill SRS & Cursor State**: Drill attempts (`POST /api/<lang>/progress/drill`) update spaced intervals and lapses in `data/study-state.json`.
3. **Synthesize Brief**: Click **"Next Brief"** (`#openNextBriefBtn` in the top bar or **"Next Content Brief"** in Study Path) or call `GET /api/<lang>/next-brief` to combine live telemetry, missed/weak drills, struggled/leech Anki vocabulary, passage coverage gaps, and the unseen grammar frontier into Markdown.
4. **Author Next Unit**: Click **Copy Brief Markdown** inside `#nextBriefModal`, paste into an authoring session to craft the next Arc's passages, Concept Labs, and Drills, then run `tts_gen.py --all-media` and `validate_content.py --lang <lang>`.
