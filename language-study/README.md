# Language Study Hub

> **Part of [Learning/](../README.md)** — Follows preferences in [LEARNER_PROFILE.md](../LEARNER_PROFILE.md) and principles in [LEARNING_SYSTEM.md](../LEARNING_SYSTEM.md).

A structured workspace for acquiring languages with **forward-compatible grammar models**, **pattern-rich immersion**, and **shared learning strategies** that improve across every language you study.

---

## Directory Layout

```text
language-study/
├── README.md                          # You are here
├── AUTHORING_GUIDE.md                 # Passage, Study Path, Concept Lab, Drill & TTS authoring contract
├── studio/                            # Interactive Language Studio web UI (http://127.0.0.1:8766)
│   ├── index.html
│   ├── styles.css
│   ├── diagrams.js                    # Inline SVG particle & grammar-pattern diagrams
│   ├── app.js                         # Shared LanguageStudio bridge, Reader, telemetry & Next Brief modal
│   ├── study-path.js                  # Study Path default view (Units -> Arcs -> continuous steps)
│   ├── labs.js                        # Progressive-enrichment Concept Lab modal
│   └── practice.js                    # Zero-typing spaced-repetition Practice drills (5 mechanics)
├── scripts/                           # Shared tooling across all language tracks
│   ├── studio.py                      # Local HTTP server + JSON progress, SRS & telemetry API
│   ├── sync_grammar_outline.py        # Syncs grammar-map.json -> GRAMMAR_OUTLINE.md
│   ├── tts_gen.py                     # Pre-renders passage, lab & drill audio via edge-tts (.venv)
│   ├── validate_content.py            # Static schema, audio completeness & Zero-Spoiler Hygiene validator
│   ├── test_studio.py                 # Isolated unittest suite for studio.py API & persistence
│   ├── svg_concepts.py                # Validates SVGs, renders Vision-QA contact sheets, builds manifest.json
│   ├── sync_concept_links.py          # Links passage tokens & vocab-bank words to concepts
│   ├── anki_grammar_sync.py           # Syncs Jlab .apkg grammar progress into grammar-map.json
│   └── vocab_import.py                # Imports CSV/TSV or Anki .apkg decks into vocab-bank.json
├── media/concepts/                    # Cross-language concept illustrations + manifest.json
├── strategies/                        # Shared language acquisition playbooks & cross-language bridges
│   ├── README.md
│   ├── CORE_STRATEGIES.md             # What works best for me (input, SRS, grammar models, output)
│   └── CROSS_LANGUAGE_BRIDGES.md      # Structural bridges (especially Japanese <-> Korean)
├── japanese/                          # Active target language
│   ├── README.md                      # Overview + Quick Launch + Baseline
│   ├── STUDY_PLAN.md                  # Goals, pillars & milestones
│   ├── SESSION_LOG.md                 # Chronological Japanese study & reflection log
│   ├── GRAMMAR_OUTLINE.md             # Auto-synced Tae Kim Ch. 2–6 checklist
│   ├── data/                          # Authored: grammar-map, study-path, concept-labs, drills
│   │                                  # State: vocab-bank, daily-log, auto-created study-state & friction-log
│   ├── passages/                      # Crafted stories & song lyrics (+ <id>/audio/ per sentence)
│   ├── audio/                         # Song audio_track files + labs/*.mp3 & drills/*.mp3
│   ├── notes/                         # Pattern-first grammar, nuance & kanji notes
│   └── immersion/                     # Reading/listening logs & mined sentence notes
└── korean/                            # Planned future language
    ├── README.md
    ├── STUDY_PLAN.md
    └── notes/
```

---

## Language Studio Overview

Language Studio is a 5-tab active learning environment served locally on `http://127.0.0.1:8766`:

1. **Study Path** *(default landing view)*: Continuous, zero-daily-cap progression (`Units -> Arcs -> Steps`) with exact resumable cursor persistence across reloads and 1-click launches into Labs, Passages, and Drills.
2. **Reader**: Reading & Listening-First comprehension (`All`/`Learning`/`Off` furigana, Grammar Spotlight, `#wordPopover` with concept art + inline grammar SVG + **"Open Concept Lab →"**, sticky `0.75×`–`1.15×` audio bar, exact sentence cursor persistence, and uncluttered silent friction telemetry).
3. **Practice**: Zero-typing spaced-repetition drills across 5 mechanics (`contrast`, `cloze`, `parsons` supporting multiple valid `alt_orders`, `spot_bug`, and audio-first `listening_seg`) with zero-spoiler audio gating and direct links into Concept Labs.
4. **Grammar Map**: Filterable Tae Kim Ch. 2–6 map with Anki/Jlab friction flags, variation coverage, and **"Open Concept Lab →"** on every concept card.
5. **Vocab Bank**: Filterable/searchable word bank with Kaishi 1.5k FSRS/struggle metadata, concept illustrations, and familiarity toggles.

- **Concept Labs (`#conceptLabModal`)**: Progressive-enrichment modal accessible from Study Path, Grammar Map, Practice feedback, or Reader's `#wordPopover`. Deep Labs render narrative framing (`hook_conflict`, `mental_model_deep`, `foreshadowing`), inline SVG diagrams, 2D `axis_matrix` tables, playable `Inside / Edge / Outside` boundary contrast pairs, and Passage + Jlab examples; all remaining concepts render a clean baseline view.
- **Next Content Brief (`#nextBriefModal`)**: Click **Next Brief** in the top bar (or Study Path) for a 1-click preview and copy of a synthesized Markdown brief (`GET /api/<lang>/next-brief`) summarizing silent Reader friction, weak drills, struggled vocab, and grammar coverage gaps.

---

## Quick Launch & CLI Commands

### Studio Server
```bash
python3 language-study/scripts/studio.py --check   # Check if server is running on 127.0.0.1:8766
python3 language-study/scripts/studio.py --open    # Launch server and open http://127.0.0.1:8766
```

### Generate TTS Audio (`edge-tts` via `.venv`)
```bash
language-study/.venv/bin/python language-study/scripts/tts_gen.py --lang japanese --all         # Passages
language-study/.venv/bin/python language-study/scripts/tts_gen.py --lang japanese --labs        # Concept Labs
language-study/.venv/bin/python language-study/scripts/tts_gen.py --lang japanese --drills      # Practice Drills
language-study/.venv/bin/python language-study/scripts/tts_gen.py --lang japanese --all-media   # Passages + Labs + Drills
```

### Validate Content, Artwork & Backend Tests
```bash
python3 language-study/scripts/validate_content.py --lang japanese   # Schemas, audio & Zero-Spoiler Hygiene
python3 language-study/scripts/svg_concepts.py --validate            # Concept SVG art & manifest
python3 -m unittest language-study/scripts/test_studio.py -v         # Isolated backend API tests
```

---

## Keyboard Shortcuts

- **Global**:
  - `Esc` — Close open `#nextBriefModal`, `#conceptLabModal`, or `#wordPopover`
- **Reader (`#viewReader`)**:
  - `Space` — Reveal blurred sentence (in Listening-First mode) or Play/Pause audio
  - `R` — Replay active sentence
  - `←` / `→` (`ArrowLeft` / `ArrowRight`) — Previous / Next sentence
  - `T` — Toggle gloss/translation for active sentence
  - `F` — Cycle furigana (`All` → `Learning` → `Off`)
  - `G` — Toggle Grammar Spotlight
- **Practice (`#viewPractice`)**:
  - `1`–`4` — Select drill option (or next unused Parsons block) when modals are closed
  - `Enter` — Submit answer / advance to next drill

---

## Tracks

| Track | Status | Entry Point | Notes |
| :--- | :--- | :--- | :--- |
| **Shared Strategies** | Active | [strategies/CORE_STRATEGIES.md](strategies/CORE_STRATEGIES.md) | Catalogs language methods & personal experiments |
| **Japanese** | Active (ready for kickoff) | [japanese/README.md](japanese/README.md) | Current primary language focus |
| **Korean** | Planned | [korean/README.md](korean/README.md) | Reuses shared strategies + [Japanese $\leftrightarrow$ Korean bridges](strategies/CROSS_LANGUAGE_BRIDGES.md) |
