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
- [data/feed-state.json](data/feed-state.json) — Per-card `seen_count` and hybrid SM-2 scheduling state for the Timeline Feed (created automatically on first session).

---

## Language Studio Quick Launch

```bash
python3 ../scripts/studio.py --open
```

Or from `/home/fuzzypumpking/Learning/`:

```bash
python3 language-study/scripts/studio.py
```

Open **http://127.0.0.1:8766** for:
- **Study Path, Concept Labs & Practice Drills**: Guided unit progression with interactive audio labs and targeted drills.
- **Feed (Timeline Anki)**: Infinite scroll of mixed Sentence, Word Spotlight, and Grammar Contrast cards with 3D flip-to-check answers, left-sidebar **JLPT Difficulty** & **Tae Kim Curriculum** filters, Kaishi struggled-word prioritization, Concept Lab deep links, passive dwell view counting (`Seen N×`), and 1-tap `Again` / `Got it` / `Known` SM-2 resurfacing synced to your Vocab Bank, Grammar Map, and Daily Log.
- **Reader & Listening-First**: Full passages with blurred text until clicked or `Space`, smart furigana, and word hover popovers with shared concept art + inline SVG particle diagrams.
- **Grammar Map & Vocab Bank**: Live Tae Kim Ch. 2–6 checklist and vocabulary mastery bank.

See [AUTHORING_GUIDE.md](../AUTHORING_GUIDE.md) to add new crafted stories or timestamped song passages.
