# Language Study Hub

> **Part of [Learning/](../README.md)** — Follows preferences in [LEARNER_PROFILE.md](../LEARNER_PROFILE.md) and principles in [LEARNING_SYSTEM.md](../LEARNING_SYSTEM.md).

A structured workspace for acquiring languages with **forward-compatible grammar models**, **pattern-rich immersion**, and **shared learning strategies** that improve across every language you study.

---

## Directory Layout

```text
language-study/
├── README.md                          # You are here
├── AUTHORING_GUIDE.md                 # Passage JSON schema, song timing & variation rules
├── studio/                            # Interactive Language Studio web UI (http://127.0.0.1:8766)
│   ├── index.html
│   ├── styles.css
│   ├── diagrams.js                    # Inline SVG particle & grammar-pattern diagrams
│   └── app.js
├── scripts/                           # Shared tooling across all language tracks
│   ├── studio.py                      # Local HTTP server + JSON progress API
│   ├── sync_grammar_outline.py        # Syncs grammar-map.json -> GRAMMAR_OUTLINE.md
│   ├── tts_gen.py                     # Pre-renders passage audio via edge-tts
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
│   ├── data/                          # grammar-map.json, vocab-bank.json, daily-log.json
│   ├── passages/                      # Crafted stories & song lyrics (+ <id>/audio/ per sentence)
│   ├── audio/                         # Optional full song tracks (`audio_track`)
│   ├── notes/                         # Pattern-first grammar, nuance & kanji notes
│   └── immersion/                     # Reading/listening logs & mined sentence notes
└── korean/                            # Planned future language
    ├── README.md
    ├── STUDY_PLAN.md
    └── notes/
```

---

## Quick Launch

```bash
python3 language-study/scripts/studio.py --open
```

Then open [http://127.0.0.1:8766](http://127.0.0.1:8766). For writing new stories or timestamped songs, see [AUTHORING_GUIDE.md](AUTHORING_GUIDE.md).

---

## Tracks

| Track | Status | Entry Point | Notes |
| :--- | :--- | :--- | :--- |
| **Shared Strategies** | Active | [strategies/CORE_STRATEGIES.md](strategies/CORE_STRATEGIES.md) | Catalogs language methods & personal experiments |
| **Japanese** | Active (ready for kickoff) | [japanese/README.md](japanese/README.md) | Current primary language focus |
| **Korean** | Planned | [korean/README.md](korean/README.md) | Reuses shared strategies + [Japanese $\leftrightarrow$ Korean bridges](strategies/CROSS_LANGUAGE_BRIDGES.md) |
