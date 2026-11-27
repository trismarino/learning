# Japanese Study Plan

> **Status**: Active N5 $\to$ N4 Grammar & High-Volume Comprehension Loop (kicked off 2026-11-26).

---

## 1. Current Snapshot (Seeded 2026-11-26)
- **Reading / Script**: Hiragana/Katakana fluent; early kanji recognition via flashcards (moving into full-sentence contextual reading with smart furigana).
- **Vocabulary / Kanji**: Early N5/N4 core words from flashcards (capped at ~20 words/dozen sentences before; shifting to high-volume repeated context encounters in stories & songs). Importing existing deck optional via `scripts/vocab_import.py`.
- **Grammar**: N5/N4 bridge — core target cluster: particles (`は・が・も`, `を・に・へ・で`), transitive/intransitive pairs, relative clauses, `て`-form chaining, `ている` (ongoing action vs. resultant state), and clause connectors (`から・ので・のに・けど`). Mapped in full in [GRAMMAR_OUTLINE.md](GRAMMAR_OUTLINE.md).
- **Listening / Output**: Practicing Listening-First comprehension alongside Reading in Language Studio (`http://127.0.0.1:8766`); prefers slice-of-life, food/cooking/travel, and light fantasy/sci-fi stories plus optional song lyrics.
- **Active Tools**: Flashcards (prior baseline) + Language Studio (`language-study/scripts/studio.py`), Tae Kim distilled outline (`GRAMMAR_OUTLINE.md`), `edge-tts` audio (upgradeable to `gemini-api` TTS via [../TTS_SETUP.md](../TTS_SETUP.md)).

---

## 2. Study Pillars (Adapts [CORE_STRATEGIES.md](../strategies/CORE_STRATEGIES.md))

1. **High-Volume Sentence Immersion**: Read and listen to crafted, variation-rich stories (and timestamped song lyrics) daily—aiming for dozens of encounters per word and grammar pattern rather than isolated flashcard drills.
2. **Forward-Compatible Grammar Models**: Build core mental models (topic stage `は` vs. spotlight `が`, resultant vs. ongoing `ている`, deliberate transitive vs. spontaneous intransitive, bare-clause noun modification) via contrastive variations in [GRAMMAR_OUTLINE.md](GRAMMAR_OUTLINE.md)—no fragile English glosses.
3. **Listening-First Conditioning**: Use Listening-First mode (text blurred until revealed) so ear comprehension catches up alongside reading without peeking early.
4. **Targeted Variation & Context Recycling**: Craft each 20-sentence story pack around varied openings, casual/polite register switches, and reused vocabulary across new collocations instead of repetitive fill-in-the-blank frames.
5. **Dual-Mode Visual Anchors**: Pair concrete vocabulary hover cards with shared concept illustrations (`media/concepts/`) and abstract particles/patterns with inline SVG relationship diagrams (`studio/diagrams.js`).

---

## 3. Milestones

- [x] Complete Japanese Kickoff, Tae Kim Ch. 2–6 Grammar Distillation, & Language Studio Setup
- [ ] Complete N5/N4 Bridge Story Pack 1 (60 varied sentences across 3 genres)
- [ ] Configure Gemini API TTS (`gemini-api`) for ultra-natural spoken Japanese audio ([../TTS_SETUP.md](../TTS_SETUP.md))
- [ ] Practice first song-lyrics timestamp passage + author Story Pack 2 targeting conditionals & giving/receiving (`あげる・もらう・くれる`)
