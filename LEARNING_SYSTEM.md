# Universal Learning System

This document defines the shared philosophy, workflow rules, and structural conventions across `/home/fuzzypumpking/Learning/`. Individual domains adapt these pillars to fit their subject matter rather than forcing every field into one rigid mold.

---

## 1. Four Universal Pillars

### Pillar 1: Forward-Compatible Mental Models (Zero Unlearning)
Every subject has beginner shortcuts that backfire later (*"continuous means don't lift your pencil"*, *"Japanese `は` = English 'is'"*, *"bake bread for exactly 35 minutes"*). Lessons and notes here build **accurate, extensible models** from day one—simple enough to grasp through concrete patterns, yet true enough to scale to graduate math, fluent reading, or dialed-in sourdough and espresso.

### Pillar 2: Narrative Arcs, Plot Threads & Expanding Worlds
Ideas stick and generalize when organized with strong story craft:
- **Characters & Conflict**: Core concepts (*characters*) and supporting ideas enter to resolve a concrete **conflict** (a problem, paradox, dish failure, or communication gap).
- **Early Model Foreshadowing**: Plant clues upfront that point toward the deeper underlying model before the full machinery arrives, so later generalizations feel like inevitable reveals rather than sudden rewrites.
- **Just-in-Time Context & Nested Plots**: Supply only the background needed for the current moment to land, weaving short self-contained arcs inside long-term threads and [cross-domain connections](CROSS_CONNECTIONS.md).

### Pillar 3: Granular Mastery, Splitting & Deep Spaced Review
Inspired by mastery-graph thinking, tuned for **deep understanding** rather than test-taking:
- **Chunk Fluency & Foundations**: Check prerequisites before stacking abstraction so working memory stays free for higher-level reasoning.
- **Split Friction Surgically**: Whenever a single topic proves half-understood, break it into distinct sub-skills immediately.
- **Deep Spaced Review**: Revisit older material by reconstructing mental models, testing boundary/contrastive cases, and applying ideas in new contexts.

### Pillar 4: Intellectual Curiosity & Authentic Engagement
Motivation comes from genuine fascination—resolving a conceptual tension, tasting or hearing a subtle difference yourself, or noticing a mechanism click into place. Connect practice to real curiosity and tangible creation, not empty checklists.

---

## 2. Lesson & Visual Design Toolkit

### Visual Organizers & Spatial Anchoring
- **Inline Crisp SVGs + End-of-Section Widgets**: Ground explanations with clean, theme-aware inline `<svg>` diagrams (never low-resolution ASCII art), and place the interactive HTML visualizer or widget checkpoint (`> **Try it:**`) after the explanation lands.
- **Vertical Lists Over 2D Tables in Prose**: Present 3+ parallel concepts, axioms, or cases as clean vertical bullets so the eye scans top-to-bottom without bouncing between row and column headers. Reserve 2D grids/matrices for compact reference snapshots or interactive visualizers.
- **Levels of Composition**: Show how lower-level elements combine into a single higher-level building block (reifying a structure as a unit so the next tier can treat it as one piece).

### Prose, Scaffolding & Context-Switch Craft
- **Socratic Whiteboard-Peer Voice**: Write with direct curiosity and literal precision—at most one exact functional analogy per concept. Avoid bland textbook distance, theatrical phrasing, em-dash spam, and inline system tags (`MOVE-03`, `PR-05`, `Quest B`) or opaque future name-dropping.
- **Flowing Arc & Faded Bridges**: Move linearly through **concrete examples → name-first in plain language → core mechanism → open mini-deduction (faded bridge) → broader scaling principle**. Keep it a flat, single stream without collapsed asides or top TL;DR boxes.
- **Clean Separation of Symbols & Foreign Scripts**: Keep English prose free of dense inline formulas or foreign clauses. Place equations (`> **In symbols:**`) and target-language sentences in standalone blockquotes with a quiet breakdown underneath. For Japanese, use vertical `<ruby>漢字<rt>かんじ</rt></ruby>` readings (or studio hover) rather than inline parenthetical kana.
- **End-of-Lesson Recall Block**: Close each full lesson with a compact, high-density `> **Lesson Recall:**` summary block for fast spaced review.

### Flexible Concept-Manipulation & Pattern Techniques (Embedded, Non-Rigid)
Rather than forcing every topic through a rigid step-by-step recipe, weave these moves organically wherever they illuminate the lesson:
- **Map Boundaries (`Inside / Edge Case / Outside`)**: Clarify what a concept is *and* what it isn't using contrastive pairs and counterexamples.
- **Vary Along Axes & Transfer Contexts**: Take a newly learned pattern/concept, test how it shifts along axes of variation, and separate its core structure from one context so it can be reused in new ones.
- **Compose into Richer Structures**: Show how the new building block combines with earlier ones to create more interesting results.
- **Pattern Polish $\to$ Variation $\to$ Combination**: Build early confidence by polishing one complete whole example, then modifying parts, learning sibling patterns, and combining them—guided by clear pointers to the underlying principle.

### Visual Calm & Whitespace Rules (Anti-Wall-of-Text)
- **Short Paragraphs (2–3 Sentences)**: Cap paragraphs around 40–65 words with **one core idea per paragraph**. Whenever shifting from setup $\to$ intuition $\to$ boundary check, start a new paragraph.
- **Selective Typography**: Use bold strictly for key concept anchors; reserve blockquotes for `> **Try it:**` prompts, `> **In symbols:**` formula blocks, target-language sentences, and `> **Lesson Recall:**` summaries.
- **Generous Breathing Room**: Leave clean blank lines before and after equations, SVGs, lists, and subheadings, and default lessons to Step-by-Step single-section pacing.

---

## 3. Two Study Navigation Modes

1. **Bottom-Up Mode**: Follow the dependency graph or structured sequence from foundational building blocks upward—ideal when closing systemic gaps or building a deep, airtight foundation.
2. **Outward / Arbitrary-Entry Mode**: Drop directly into any compelling real-world artifact (a native Japanese clip, a tricky pastry, an intriguing theorem) and **work outwards**—pulling in only the neighboring concepts and missing prerequisites needed to make sense of it right now.

---

## 4. Standing Workspace Rules & Pacing

1. **Learner Profile First**: Check [LEARNER_PROFILE.md](LEARNER_PROFILE.md) before authoring new lessons, study plans, or practice templates, and refine it as new evidence accumulates.
2. **Clean-Context Discipline**: Substantial documents live in files; chat stays focused on coaching, Q&A, feedback, and concise summaries with links.
3. **Domain-Tailored Tracking**:
   - **Math (`math-study/`)**: Strict prerequisite DAG (`knowledge-map/concepts.json`), `scripts/map_check.py`, `PLOT_THREADS.md`, `PROOF_TOOLBOX.md`, 6-rung proof ladder.
   - **Languages (`language-study/`)**: Shared strategy playbook + cross-language bridges, per-language skill tracking, pattern-first grammar/nuance notes, and immersion logs.
   - **Cooking (`cooking-study/`)**: Shared flavor/sensory and heat/extraction science foundations + diagnostic toolbox, paired with sensory/parameter logs for food, bread, pastries, coffee, and tea.
4. **Focus & Ramp-Down Pacing**: Early skill-building has low initial return until fundamentals compound. When useful, lean into structured mini-projects or focused stretches to cross that threshold, then ease mature skills into steady compounding or periodic maintenance to free capacity for new subjects.
5. **Git Commit Cadence**: Commit at `/home/fuzzypumpking/Learning/` after meaningful milestones (completed diagnostics, new lessons/notes, strategy updates, or iterative kitchen/brew breakthroughs).

---

## 5. Blueprint for Adding a New Domain (`<subject>-study/`)

When adding a new area of study later (e.g., `music-study/`, `physics-study/`, `design-study/`):

1. Create `<subject>-study/README.md` with scope, folder map, and links back to root docs (`../LEARNER_PROFILE.md`, `../LEARNING_SYSTEM.md`).
2. Create `<subject>-study/STUDY_PLAN.md` defining domain-specific goals, pillars, and kickoff diagnostic/baseline questions.
3. If the domain spans multiple sub-tracks (like `language-study/` or `cooking-study/`), create a `strategies/` or `foundations/` directory first so shared mental models aren't duplicated.
4. Add lightweight, domain-native templates (`_TEMPLATE.md`) and logs (`SESSION_LOG.md` or `logs/`) suited to how that skill is actually practiced.
5. Link the new directory in root [README.md](README.md) and log any genuine cross-domain insights in [CROSS_CONNECTIONS.md](CROSS_CONNECTIONS.md).
