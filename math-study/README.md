# Math Study Workspace

> **Part of [Learning/](../README.md)** — Uses shared preferences in [LEARNER_PROFILE.md](../LEARNER_PROFILE.md), universal pillars in [LEARNING_SYSTEM.md](../LEARNING_SYSTEM.md), and cross-domain threads in [CROSS_CONNECTIONS.md](../CROSS_CONNECTIONS.md).

A self-paced, version-controlled personal mathematics learning system designed for **deep structural understanding**, **pattern-to-abstraction translation**, and **long-term progression** from undergraduate foundations through graduate-level mathematics.

Currently active track: **Schröder Analysis** — a completely self-contained curriculum covering the full arc of Bernd Schröder's *Mathematical Analysis: A Concise Introduction* (Foundations $\to$ Real Sequences & Series $\to$ Single-Variable Calculus $\to$ Function Sequences & Power/Fourier Series $\to$ Metric & Topological Spaces $\to$ Multivariable Calculus $\to$ Submanifolds & Differential Forms $\to$ Measure Theory, Lebesgue Integration & Functional Analysis).

---

## Repository Layout

```text
math-study/
├── README.md                          # You are here
├── STUDY_PLAN.md                      # Master planning doc: pedagogy, study loop, mastery rubric, roadmap
├── MATH_LANDSCAPE.md                  # Narrative atlas of math altitudes, continents & long-term end goals
├── PLOT_THREADS.md                    # Long-game mental models, recurring arcs & portals to other math worlds
├── PROOF_TOOLBOX.md                   # Living catalog of proof moves ("When you see X -> try move Y")
├── SESSION_LOG.md                     # Chronological log of sessions, diagnostics, breakthroughs, next actions
├── knowledge-map/
│   ├── concepts.json                  # Canonical DAG of prerequisites + Schröder track + lateral connections
│   └── KNOWLEDGE_MAP.md               # Auto-synced dashboard (Mermaid diagram, status counts, gaps, ready next)
├── diagnostics/
│   ├── 00-baseline-diagnostic.md      # Low-pressure ~15-20 min baseline across 5 prerequisite clusters
│   └── results/                       # Dated diagnostic assessments & gap reports
├── bridges/                           # Just-in-time refresher mini-lessons for rusty/missing prerequisites
├── tracks/
│   └── schroder-analysis/
│       ├── SYLLABUS.md                # Full 8-phase self-contained syllabus & planned visualizers
│       ├── fast-pass/                 # Pass 1 Reading-Literacy Arc (00 map, Phases 1-8, 09 Quests bridge)
│       ├── lessons/                   # Pass 2 Self-contained deep-dive lessons & proofs
│       ├── exercises/                 # Pass 2 6-rung scaffolded practice sets & reflection logs
│       └── visualizers/               # Zero-dependency standalone HTML/CSS/JS interactive visualizers
└── scripts/
    └── map_check.py                   # Dependency validator, dashboard syncer, survey-phase & split CLI
```

---

## Clean-Context Working Rule

To keep interactive study sessions sharp and avoid cluttering chat context:
- All substantial documents—lessons, bridge notes, diagnostics, problem sets, worked solutions, and reference guides—are written directly to files in this repository.
- Chat messages stay concise: pointing to the relevant file paths, discussing sticky conceptual points, coaching through proofs step-by-step, and logging updates.

---

## Knowledge Map CLI (`scripts/map_check.py`)

Requires Python 3 (standard library only; zero external dependencies).

```bash
# 1. Validate schema, check for broken references or cycles, and print Two-Pass progress + active gaps + ready-next topics
python3 scripts/map_check.py --check

# 2. Regenerate knowledge-map/KNOWLEDGE_MAP.md from knowledge-map/concepts.json
python3 scripts/map_check.py --sync-md

# 3. Check which concepts are due for spaced deep review (including implicit review notes)
python3 scripts/map_check.py --review-due

# 4. Promote unknown concepts in Phase N (1..8) to 'surveyed' after completing its Pass 1 briefing + quick-check
python3 scripts/map_check.py --survey-phase 1 --dry-run

# 5. Split a coarse concept into fine-grained sub-concepts (add --dry-run to preview safely)
python3 scripts/map_check.py --split PR-02 "PR-02a:Reading Quantifiers" "PR-02b:Negating Nested Quantifiers" --rewire-downstream --dry-run
```

---

## Opening Interactive Visualizers

Visualizers under `tracks/schroder-analysis/visualizers/` are standalone `.html` files with zero external dependencies or build steps:
- Open any `.html` file directly in your browser (e.g., `xdg-open tracks/schroder-analysis/visualizers/<name>.html` or drag it into a browser tab).

---

## Math Practice Studio (`studio/` & `scripts/studio.py`)

An offline-first local web app for interactive diagnostics, Pass 1 Fast-Pass quick-checks (`fp-01`–`fp-08`), and Pass 2 problem sets (KaTeX, MathLive WYSIWYG input + symbol bar, Parsons proof blocks, cloze, sorting, spot-the-bug, MCQ+Why, and paper/whiteboard photo uploads).

```bash
# One-time setup (already run if node_modules/ exists)
npm --prefix math-study/studio install

# Lightweight health ping (exits 0 if running, 1 if stopped)
python3 math-study/scripts/studio.py --check

# Start the local server (idempotent; binds 127.0.0.1:8765)
python3 math-study/scripts/studio.py
```

Saved attempts and attached photos are written to [submissions/](submissions/README.md) as clean `.md` + `.json` files for chat review. When authoring new JSON sets in `studio/sets/`, follow **Zero-Spoiler Question Design** (never label distractors, leak definitions of tested terms, or put real answers inside placeholders).

---

## How to Start a Session

1. Read `SESSION_LOG.md` to see where you left off.
2. Run `python3 scripts/map_check.py --check` to see Pass 1 Reading-Arc coverage, Pass 2 mastery, active gaps, and unlocked modules.
3. **Pass 1 (Recommended first sweep)**: Open `tracks/schroder-analysis/fast-pass/00-full-arc-map.md`, read each Phase Briefing in Step-by-Step mode (~15–20 min), and clear its 5-item `fp-XX` Studio quick-check before running `python3 scripts/map_check.py --survey-phase N`.
4. **Pass 2 (Deep-Dive Proofs)**: Use `tracks/schroder-analysis/fast-pass/09-quests-abd-bridge.md` (or linear order) to pick target modules in `tracks/schroder-analysis/lessons/`, clearing deferred prerequisite bridges just-in-time.
