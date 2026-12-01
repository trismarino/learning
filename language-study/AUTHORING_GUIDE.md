# Language Studio Passage & Media Authoring Guide

This guide defines the authoring contract for passages (crafted stories and timestamped song lyrics), shared concept illustrations, and variation-rich Japanese practice material in `language-study/`.

---

## 1. Directory & Track Convention

Each language lives under `language-study/<lang>/`:

```text
language-study/
├── studio/                       # Shared HTML/CSS/JS frontend (served by studio.py)
├── media/concepts/               # Cross-language concept illustrations + manifest.json
├── scripts/
│   ├── studio.py                 # Local HTTP server (default 127.0.0.1:8766)
│   ├── sync_grammar_outline.py   # Syncs grammar-map.json -> GRAMMAR_OUTLINE.md
│   ├── tts_gen.py                # Pre-renders passage audio (edge-tts)
│   ├── svg_concepts.py           # Validates SVGs, renders PNG contact sheets, builds manifest.json
│   ├── sync_concept_links.py     # Links passage tokens & vocab-bank words to concepts
│   ├── anki_grammar_sync.py      # Syncs Jlab .apkg grammar progress -> grammar-map.json
│   └── vocab_import.py           # Bulk imports CSV/TSV or Anki .apkg decks into vocab-bank.json
└── <lang>/
    ├── GRAMMAR_OUTLINE.md        # Auto-synced Markdown checklist from grammar-map.json
    ├── data/
    │   ├── grammar-map.json      # Tracked grammar concepts & variation axes
    │   ├── vocab-bank.json       # Word familiarity, contextual senses, encounter counts
    │   └── daily-log.json        # Per-day sentence and passage counts
    ├── passages/                 # Story & song JSONs (+ passages/<id>/audio/ sentence audio)
    └── audio/                    # Optional full song tracks (`audio_track` for song mode)
```

Adding another language (such as `korean`) only requires creating `language-study/<lang>/data/{grammar-map.json,vocab-bank.json,daily-log.json}` and `language-study/<lang>/passages/`.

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
3. **Valid Grammar IDs**: Every `grammar_id` in `target_grammar`, `grammar_spotlights`, and `token.grammar_id` MUST exist in `data/grammar-map.json`.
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
