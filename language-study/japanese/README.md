# Japanese Study Track

> **Active Track** under [language-study/](../README.md) — Guided by [CORE_STRATEGIES.md](../strategies/CORE_STRATEGIES.md) and [LEARNER_PROFILE.md](../../LEARNER_PROFILE.md).

---

## Directory Layout

- [STUDY_PLAN.md](STUDY_PLAN.md) — Current goals, study pillars, and milestones.
- [ANKI_IMPORT_REPORT.md](ANKI_IMPORT_REPORT.md) — Baseline snapshot imported from Kaishi 1.5k & Jlab `.apkg` decks.
- [GRAMMAR_OUTLINE.md](GRAMMAR_OUTLINE.md) — Auto-synced Tae Kim Ch. 2–6 grammar & variation checklist (`data/grammar-map.json`).
- [SESSION_LOG.md](SESSION_LOG.md) — Chronological log of lessons, breakthroughs, and strategy tweaks.
- [passages/](passages/01-rainy-bakery-cat.json) — Crafted stories & song passages for the interactive Language Studio.
- [notes/](notes/_TEMPLATE.md) — Pattern-first grammar, nuance, and kanji/vocab mental-model notes.
- [immersion/](immersion/README.md) — Reading/listening logs and mined sentences from real media.

---

## Language Studio Quick Launch

```bash
python3 ../scripts/studio.py --open
```

Or from `/home/fuzzypumpking/Learning/`:

```bash
python3 language-study/scripts/studio.py
```

Open **http://127.0.0.1:8766** for Reading Mode, Listening-First Mode (blurred text until clicked or `Space`), smart furigana, word hover popovers with shared concept art + inline SVG particle diagrams, and daily sentence/grammar tracking.

See [AUTHORING_GUIDE.md](../AUTHORING_GUIDE.md) to add new crafted stories or timestamped song passages.
