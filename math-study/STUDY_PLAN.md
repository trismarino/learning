# Master Study Plan

> **Shared Root Docs**: Universal learning preferences and cross-subject principles live in [LEARNER_PROFILE.md](../LEARNER_PROFILE.md) and [LEARNING_SYSTEM.md](../LEARNING_SYSTEM.md). This plan governs the math-specific implementation (Schröder analysis track, prerequisite DAG, and 6-rung proof ladder).

This document governs how `math-study/` works across sessions, tracks, and years of study. It pairs a structured, Math Academy–inspired dependency and spaced-review engine with deep structural pedagogy designed for **long-term mathematical maturity**.

---

## 1. Learner Profile & Design Goals

- **Background**: High school math through Calculus 2; college courses in Intro to Proofs, Linear Algebra, and Real Analysis—now returning after time away, with expected rustiness in formal definitions and proof mechanics.
- **Cognitive Strengths**: Strong pattern recognition and bottom-up intuition.
- **Growth Targets**:
  - Translating informal patterns into clean, rigorous symbolic statements (especially nested quantifiers $\forall, \exists$).
  - Removing the "mystery" from problem solving and proof discovery—turning creative leaps into recognizable, cataloged strategies (`PROOF_TOOLBOX.md`) and lateral connections (`PLOT_THREADS.md`).
  - Building progressively toward graduate-level analysis and expanding into adjacent fields of mathematics (topology, abstract algebra, complex analysis, differential geometry, probability, functional analysis, category theory).
- **North Star Compass (Locked 2026-12-01)**:
  - **Target Altitude**: Reach **Altitude 4** across core mathematical fields (fluent enough to read advanced graduate books across disciplines), with deeper specialization across **Quests A, B, and D** from [MATH_LANDSCAPE.md](MATH_LANDSCAPE.md).
  - **Guiding Themes**:
    1. *Simple Building Blocks $\to$ Universal Abstractions* (**Quest A**): How simple rules generate rich structures and how Topology, Geometry, Algebra, and Category Theory bind mathematics together.
    2. *Taming Infinity & High-Dimensional Approximation* (**Quest B**): How calculus grows into infinite-dimensional function spaces, operators, Harmonic Analysis, PDEs, and Dynamical Systems.
    3. *Emergence, Randomness & Complex Systems* (**Quest D**): How interacting systems, uncertainty, and high-dimensional approximation govern intelligent machines, physical/biological systems, and financial markets (Measure-Theoretic Probability, Stochastic Processes, Optimization, Information & Learning Theory).

---

## 2. Four Pedagogical Pillars

### Pillar A: Forward-Compatible Mental Models (Zero Unlearning)
Shortcuts that feel easy in Calculus 1 or early Real Analysis often have to be thrown out later (e.g., *"a function is continuous if you don't lift your pencil"* or *"the derivative is the slope of the tangent line"*). Every lesson here explicitly contrasts **fragile shortcuts to avoid** with **forward-compatible mental models** that scale naturally into metric spaces, $\mathbb{R}^n$, manifolds, and Banach spaces without ever needing to be overwritten.

### Pillar B: Connections & Plot Threads as Problem-Solving Engines
Problem solving feels impossible when concepts sit in isolated boxes. Every concept in `knowledge-map/concepts.json` belongs to one or more recurring arcs in `PLOT_THREADS.md` and carries typed lateral edges (`generalizes`, `special_case_of`, `analogous_to`, `dual_to`, `reframes`, `foreshadows`). When you get stuck on a problem, checking which plot thread or dual perspective applies gives you multiple concrete avenues of attack.

### Pillar C: Splittable Granular Mastery & Spaced Deep Review
Inspired by Math Academy's knowledge-graph discipline—but aimed at **deep understanding rather than test-taking speed**:
- **Strict Prerequisite Gating**: No module starts until its prerequisite nodes are at least `solid` (or bridged).
- **Dynamic Concept Splitting**: If you understand part of a concept (e.g., reading a quantifier) but struggle with another part (e.g., negating nested quantifiers), we split that node immediately using `scripts/map_check.py --split` so gaps stay surgical rather than vague.
- **Spaced Deep Review + Implicit Credit**: Mastering downstream topics exercises upstream prerequisites (implicit review credit). When `next_review` comes due, review focuses on *reconstructing definitions from intuition, recalling key proof moves, generating counterexamples, and articulating cross-topic connections*—not rote drills.

### Pillar D: Intellectual Curiosity & Expanding Worlds
Mathematical ideas are presented around the *intellectual mystery* they solve—why mathematicians invented them, what paradoxes forced them into existence, and what new mathematical worlds ("branch portals") they unlock beyond the current chapter.

---

## 3. Standing Workflow Rules

1. **Clean-Context Discipline**: Keep chat concise. Full lessons, bridge notes, diagnostics, exercise sets, and solution walkthroughs are always written to repository files and linked rather than pasted in full into chat.
2. **Git Commit Cadence**: Commit after every meaningful milestone—completing a diagnostic, adding a bridge note, finishing a lesson + visualizer, promoting concept mastery, or splitting nodes—so `git log` acts as a permanent learning ledger.
3. **Never Hide Confusion**: Marking a node `rusty`, `gap`, or requesting a concept split is progress, not failure. The system exists to locate exact friction points and clear them cleanly.

---

## 4. The Two-Pass Spiral Study Loop

Rather than forcing every single one of the 26 deep-dive modules to finish before you see higher-altitude concepts, `math-study/` runs as a **Two-Pass Spiral** separating *reading fluency* from *active proof production*:

### Pass 1: Fast-Pass Reading Arc (Zero Blocking Gates)
Goal: build **reading ability**—enough fluency with mental models, notation, theorem moves, and boundary counterexamples to follow mathematical arguments across Phases 1–8 and the bridge into Quests A, B, and D.

1. **Read the Phase Briefing**: Open the phase briefing in `tracks/schroder-analysis/fast-pass/` in Step-by-Step mode (~15–20 min). Focus on decoding `> **In symbols:**` blocks, tracking what each flagship theorem requires and produces as an argument step, and spotting why counterexamples break when a hypothesis drops.
2. **Complete the Studio Quick-Check**: Open the companion `fast-pass` set (`fp-01`–`fp-08`, 5 auto-checkable Tier 0–1 items) in the Math Practice Studio. No prerequisite gates block Pass 1—deferred Calculus/Linear Algebra proof bridges wait until Pass 2 needs them.
3. **Mark Phase Surveyed**: Run `python3 scripts/map_check.py --survey-phase N` (with `--dry-run` first if desired) and `--sync-md` to record Pass 1 coverage without downgrading any deeper mastery.

### Optional 3-Pass Escalation Valve (Pass 1b: Reading Fluency)
If a dense phase (for example, Metric & Topological Spaces, Differential Forms, or Measure Theory & Functional Analysis) feels too compressed to follow real arguments from a single briefing, split it cleanly into three passes:
- **Pass 1a (Baseline Map)**: Read the Phase Briefing + complete `fp-XX` to anchor the big picture.
- **Pass 1b (Reading Fluency)**: Read the individual module lessons and worked proofs in `tracks/schroder-analysis/lessons/` without forcing Tier 3–5 proof writing yet.
- **Pass 2 (Active Mastery)**: Return later to solve problems, write symbols precisely, and build proofs independently.

### Pass 2: Targeted Deep-Dive (Active Problem Solving & Precise Proofs)
Goal: **active mastery**—using mathematical symbols precisely, solving unfamiliar problems, and writing rigorous proofs.

1. **Select Target Module**: Follow [09-quests-abd-bridge.md](tracks/schroder-analysis/fast-pass/09-quests-abd-bridge.md) (or linear order) to pick the next high-leverage module.
2. **Prerequisite Gate & Just-in-Time Bridge**: Run `python3 scripts/map_check.py --check`. Confirm prerequisites for the target module are `solid` or `mastered`; clear deferred bridges (`PR-08b`, `PR-09`, `PR-10b`, `PR-11b`, `PR-12a/b`) strictly when the chosen module needs them.
3. **Deep Lesson & Visualizer**: Work through `tracks/schroder-analysis/lessons/` alongside its interactive HTML visualizer (`visualizers/`), paying close attention to proof scratchwork and reverse-engineering cues.
4. **Targeted Practice (Skip Redundant Drills)**: Progress through `tracks/schroder-analysis/exercises/`—skipping Tier 0–1 checks already cleared in Pass 1 and focusing directly on:
   - *Tier 2*: Faded Worked Examples (complete missing steps in partial proofs)
   - *Tier 3*: Guided Proof (hints cite `PROOF_TOOLBOX.md` moves)
   - *Tier 4*: Independent & Interleaved Proof (strategy unassisted)
   - *Tier 5*: Deep Synthesis, Generalization & Portal Preview
5. **Update Knowledge State & Commit**: Add new proof moves to `PROOF_TOOLBOX.md`, update `knowledge-map/concepts.json`, run `python3 scripts/map_check.py --check && python3 scripts/map_check.py --sync-md`, append to `SESSION_LOG.md`, and commit at `/home/fuzzypumpking/Learning/`.

### Outward / Anchor-Drop Mode (Optional)
Whenever curiosity pulls toward a later theorem or concept (e.g., Banach Fixed Point, Generalized Stokes, or Cantor sets), you don't have to wait for the linear syllabus. Drop directly onto that target node in `knowledge-map/concepts.json`, inspect its immediate upstream prerequisites, and pull in just the neighboring concepts needed to make sense of it.

---

## 5. Mastery Rubric & Spaced Deep Review Schedule

| Status | Meaning | Promotion Criteria | Default Review Interval |
| :--- | :--- | :--- | :--- |
| `unknown` | Not yet assessed or started | — | `null` |
| `gap` | Missing foundation or major misconception; blocks Pass 2 downstream work | Needs targeted bridge note before Pass 2 proof modules | `null` (active blocker) |
| `rusty` | Previously learned, details/mechanics faded | Needs quick refresher & Tier 0–1 warm-up | `1 day` |
| `surveyed` | Completed Pass 1 reading briefing & Studio quick-check; understands mental models, notation, and main theorem moves to follow arguments | Completed Phase Briefing + `fp-XX` Quick-Check | `14 days` |
| `learning` | Actively studying Pass 2 lesson & scaffolded proof practice | Active in module lesson + Tier 0–2 | `2 days` |
| `solid` | Can decode definitions, run standard arguments, and solve Tier 3 problems without notes | Completed Tier 0–3 cleanly; ready to unlock Pass 2 dependents | `7 -> 14 -> 30 days` |
| `mastered` | Can prove core theorems independently (Tier 4), explain why each hypothesis matters via counterexamples, and connect to plot threads | Completed Tier 4 (+ Tier 5 or synthesis explanation); retained across at least one spaced review | `60+ days` |

**Implicit Review Rule**: Successfully using a prerequisite inside a higher-level proof counts as a review pulse for that prerequisite when logging updates, extending its `next_review` date naturally while flagging explicit deep reviews when a foundation hasn't been touched directly in a long time.

---

## 6. Long-Term Multi-Track Vision

### Track 1 (Active): Schröder's *Mathematical Analysis: A Concise Introduction*
An 8-phase self-contained journey:
1. **Foundations, Ordered Fields & Completeness** (`AN-1.*`)
2. **Sequences, Series & Topology of $\mathbb{R}$** (`AN-2.*`)
3. **Continuity & Single-Variable Differentiation** (`AN-3.*`)
4. **Riemann Integration, Function Sequences, Power & Fourier Series** (`AN-4.*`)
5. **Metric & Topological Spaces** (`AN-5.*`)
6. **Multivariable Calculus in $\mathbb{R}^n$** (`AN-6.*`)
7. **Multivariable Integration, Submanifolds & Differential Forms** (`AN-7.*`)
8. **Measure Theory, Lebesgue Integration & Functional Analysis Foundations** (`AN-8.*`)

### Future Mathematical Worlds (Aligned with Quests A, B & D)
As Schröder's phases complete, their **Branch Portals** in `PLOT_THREADS.md` open directly toward your three specialty arcs—while keeping supporting bridges open for broad Altitude 4 literacy:

- **Quest A — Structure, Shape & Universal Abstractions**:
  - *Point-Set & Algebraic Topology* (unlocked after Phase 5: open sets, quotient gluing, fundamental group, homology/cohomology)
  - *Differential Geometry & Smooth Manifolds* (unlocked after Phases 6–7: tangent bundles, Riemannian metrics, general Stokes)
  - *Category Theory & Structural Unification* (grown progressively once multiple concrete structures—sets, vector spaces, topological spaces, rings—are in hand)
- **Quest B — Taming Infinity, Dynamics & Approximation**:
  - *Functional Analysis, Spectral Theory & PDEs* (unlocked after Phase 8: Banach/Hilbert geometry, unbounded operators, distributions, Sobolev spaces)
  - *Dynamical Systems, Bifurcations & Ergodic Theory* (how simple deterministic rules generate emergent complexity)
- **Quest D — Uncertainty, Optimization & Complex Systems**:
  - *Measure-Theoretic Probability & Stochastic Processes* (unlocked after Phase 8: probability spaces, conditional expectation, martingales, Brownian motion, stochastic calculus)
  - *Optimization, Information & Statistical Learning Theory* (high-dimensional geometry, convex/variational optimization, generalization & complexity)
- **Supporting Altitude-4 Bridges**:
  - *Abstract Algebra & Galois Theory* (groups, rings, fields, modules, representation theory—feeds both Quest A and Quest B/symmetry)
  - *Complex Analysis & Harmonic Analysis* (holomorphic rigidity, residues, Fourier transforms—feeds both Quest B and Probability/Number Theory)
