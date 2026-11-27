# Japanese Session Log

Chronological record of study sessions, grammar breakthroughs, immersion milestones, and strategy refinements.

---

## Session 0 — 2026-11-26: Scaffold Initialized

- **Focus**: Created the `language-study/japanese/` structure under `/home/fuzzypumpking/Learning/`.
- **Next Action**: Run the quick 5-question kickoff in [README.md](README.md) whenever ready to seed your current Japanese baseline, tools, and top friction points.

---

## Session 1 — 2026-11-26: Tae Kim Grammar Map + Interactive Language Studio + N5/N4 Story Pack 1

- **Focus**: Built the language-agnostic interactive Language Studio (`language-study/scripts/studio.py` + `language-study/studio/`) on `http://127.0.0.1:8766`, distilled Tae Kim Ch. 2–6 into [GRAMMAR_OUTLINE.md](GRAMMAR_OUTLINE.md) / `data/grammar-map.json` (65 tracked concepts with variation axes), and authored the initial 60-sentence N5/N4 bridge story pack (`01-rainy-bakery-cat`, `02-kyoto-curry-shop`, `03-star-carrying-train`) with 30 shared concept illustrations and per-sentence audio.
- **Learner Profile Findings**: Learner prefers high-volume reading + Listening-First input with zero interruption quizzes, varied syntactic frames rather than repetitive templates, shared visual concept cards + particle diagrams, and starting with a clean vocabulary tracker (with CSV/TSV/Anki import optional via `scripts/vocab_import.py`).
- **Next Action**: Work through all 3 stories in Listening-First and Reading modes in the Language Studio (`http://127.0.0.1:8766`).

---

## Session 2 — 2026-11-27: Kaishi 1.5k & Jlab Anki Scheduling Import + Friction Tracking

- **Focus**: Extended [vocab_import.py](../scripts/vocab_import.py) to parse `.apkg` SQLite/FSRS scheduling directly, built [anki_grammar_sync.py](../scripts/anki_grammar_sync.py) to map Jlab Part 1 & 2 references into [GRAMMAR_OUTLINE.md](GRAMMAR_OUTLINE.md), and surfaced `Struggled (Anki)` and `High Friction (Anki)` filters in Language Studio.
- **Baseline Imported** (see [ANKI_IMPORT_REPORT.md](ANKI_IMPORT_REPORT.md)):
  - **Kaishi 1.5k**: `986` reviewed words (`678` Known, `124` Familiar, `184` Learning, `33` leeches, `417` flagged struggled—highest lapses on `覚悟`, `我慢`, `意外`, `せっかく`, `どうせ`, `効果`).
  - **Jlab Part 1 & Part 2**: `1,126 / 2,076` unique sentences reviewed (~54%, 64/88 grammar checkpoints reached—frontier at `TK-4.8-conditionals`), highlighting friction around `〜ていく/てくる`, question words/`か`, `のに`, `〜てみる`, `〜ておく`, and `〜し`.
- **Next Action**: Read/listen through Story Pack 1 using `Furigana: Learning` (now hiding furigana on your 678 known Kaishi words) and `Struggled (Anki)` filters, then craft Story Pack 2 targeting conditionals + `〜ていく/てくる` / `〜ておく` / `〜てみる` alongside top struggled Kaishi words.
