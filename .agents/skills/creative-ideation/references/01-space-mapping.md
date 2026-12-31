# 01 — Space Mapping & Structural Gap-Finding

Instead of waiting for lightning to strike, space mapping turns a vague creative territory into explicit coordinates—so you can systematically see what is crowded, what is impossible, and what is **structurally valid yet empty**.

---

## 1. General Morphological Analysis (Zwicky Box + Cross-Consistency Assessment)

- **Core Mechanism**: Decompose a problem or artifact into independent **parameter axes** (dimensions) and discrete **states** (values). The Cartesian product defines the full universe of possibilities. **Cross-Consistency Assessment (CCA)** prunes *logically impossible* pairwise combinations—leaving behind a smaller map where every surviving cell is structurally viable, including combinations culture simply forgot to try.
- **When to Use**: Exploring a multi-part design space (mechanics, story setups, synth architectures, product models) without defaulting to familiar presets.
- **Agent Protocol**:
  1. Define 4–6 **orthogonal** axes (changing one should not automatically dictate another). Give each axis 3–5 concrete, mechanistic states (avoid vague vibes).
  2. Write `forbidden_pairs` **strictly** for physical or logical contradictions—never for taste or "that sounds weird."
  3. Optionally mark `tension_pairs` for intriguing friction points.
  4. Write the JSON spec and run `python3 scripts/ideation_engine.py morph --spec spec.json --count 5`.
  5. Check the printed `Dead/unreachable states` list; if a state is dead, either revise an overly strict ban or remove it.
  6. Fully flesh out the farthest-point combinations returned by the solver.
- **LLM Failure Mode & Countermeasure**: Left alone, an LLM builds a Zwicky table and then picks the 3 most cliché diagonal combinations. *Countermeasure*: Offload selection to `ideation_engine.py morph`, which guarantees **max-min Hamming distance** dispersion across the valid space.
- **Worked Transformation**:
  - *Raw space*: Audio effect axes (`Trigger × Memory × SpatialBehavior × Decay`).
  - *Forbidden pair*: `Trigger=None` + `Decay=Triggered-Gate`.
  - *Dispersed valid hit*: `Trigger=Input-Silence | Memory=Circular-8s-Reverse | SpatialBehavior=Mono-Low/Drift-High | Decay=Pitch-Sunk-Freeze` → a texture pedal that **only activates in the gaps between notes**, reversing prior silence-framed tails.

---

## 2. Periodic-Table Typology & Mendeleev Gap Prediction

- **Core Mechanism**: A morphological box treats axes as unordered lists. A **Periodic Table** upgrades the 2D grid by ordering rows and columns along *meaningful progressions or functional invariants*—so each occupied cell constrains the properties of its neighbors. Like Mendeleev predicting gallium before it was discovered, empty cells inherit concrete **testable predictions** from their row, column, and 2×2 analogy rectangles (`A : B :: C : ?`).
- **When to Use**: Organizing existing examples in a genre, technique family, or personal body of work to uncover the exact next unbuilt path.
- **Agent Protocol**:
  1. Pick a **row invariant** that progresses smoothly (e.g., simplicity → complexity, low agency → high agency, static → adaptive).
  2. Pick a **column invariant** representing functional role or symmetry (e.g., ephemeral → cumulative → reversible).
  3. Populate 4–8 known works/ideas as anchors via `ideation_engine.py grid --init` and `--set`.
  4. Run `python3 scripts/ideation_engine.py grid --file archive.json`.
  5. Read every printed **2×2 Analogy Quad**: `A : B :: C : [EMPTY]`. Ask: *"What single transformation moves A → B? Now apply that exact transformation to C."*
  6. Sanity-check whether the gap is empty because it is impossible (document why) or merely overlooked (build it).
- **LLM Failure Mode & Countermeasure**: LLMs invent fake "periodic tables" with arbitrary labels that carry zero predictive law. *Countermeasure*: Verify every row and column actually passes the analogy test on *existing* occupied pairs before predicting an empty cell.
- **Worked Transformation**:
  - *Quad*: `Live Radio (Linear, Ephemeral) : Aging Polaroid (Linear, Cumulative) :: Rehearsal Loop (Loop, Reversible) : [EMPTY (Player-Steered, Cumulative)]`.
  - *Predicted Element*: A freely navigable timeline where **every revisit leaves wear**—rewinding past a scene lets you change choices, yet degrades the fidelity or clarity of the memory you scrub across.

---

## 3. Conceptual Spaces & Boundary Probing (Gärdenfors)

- **Core Mechanism**: Human categories occupy **convex regions** inside underlying quality dimensions (Peter Gärdenfors). Most unoriginal work sits safely near a category's centroid prototype; original work deliberately probes **Voronoi seams** (equidistant between two prototypes), **convexity holes** (regions inside a boundary that no familiar example occupies), and **extreme corners** (pushing one dimension to 95% while holding another at 5%).
- **When to Use**: Creating work that feels *recognizable enough to read* yet *impossible to file under one label*.
- **Agent Protocol**:
  1. Pick 2–3 continuous dimensions defining a genre (e.g., for mysteries: *Clue Transparency*, *Investigator Complicity*, *Resolution Certainty*).
  2. Locate the centroid cliché (high transparency, innocent detective, neat reveal).
  3. Explicitly probe: (a) a **seam** midway between two rival subgenres, and (b) an **extreme corner** (e.g., maximum transparency + guilty investigator + no resolution).
- **LLM Failure Mode & Countermeasure**: LLMs drift back toward centroids during elaboration. *Countermeasure*: Keep coordinate constraints pinned at the top of the draft and audit every finalized beat against them.
- **Worked Transformation**:
  - *Centroid*: Haunted house story (high dread, slow pacing, opaque cause).
  - *Extreme corner*: High dread + forensic spreadsheet pacing + total transparency → an insurance adjuster auditing a haunted property whose anomalies follow strict, predictable depreciation schedules.

---

## 4. MAP-Elites / Quality-Diversity (QD) Archive Illumination

- **Core Mechanism**: Optimizing a single scalar score ("give me the *best* idea") collapses diversity. **MAP-Elites** (Mouret & Clune) and **QDAIF** (Bradley et al.) separate **quality** from **behavioral descriptors**: you keep the highest-quality elite *inside each distinct cell* of a 2D/3D grid, illuminating the entire space of good-but-different solutions.
- **When to Use**: Building portfolios, exploring product directions, or escaping "5 rewordings of the same pitch."
- **Agent Protocol**:
  1. Pick 2 behavioral axes that reflect **meaningful variety**, not cosmetic flavor (e.g., *Cognitive Effort* × *Social Topology*, not *Blue vs. Red*).
  2. Populate cells iteratively; never compare two ideas in *different* cells as rivals—only replace an occupant if a new mutant beats it **inside its own cell**.
  3. Use `ideation_engine.py grid` to surface **Distant-Elite Crossover Pairs** (highest Manhattan distance) and breed them into empty intermediate cells.
- **LLM Failure Mode & Countermeasure**: Using surface adjectives as axes creates fake diversity. *Countermeasure*: Axes must alter *structure, mechanics, or consequence*, verified via `ideation_engine.py audit`.
- **Worked Transformation**:
  - *Naive top-3*: Three cozy single-player café management games.
  - *QD illuminated*: (Solo, Quiet) solitaire tea ritual · (Solo, High-Tension) timed espresso rush triage · (Asymmetric-Crowd, Quiet) anonymous night-shift letter-passing diner.

---

## 5. Functional & Attribute Decomposition

- **Core Mechanism**: Existing artifacts disguise accidental historical choices as "essential nature." Splitting an artifact into **Form** (parts), **Attributes** (mutable properties), and **Abstract Functions** (jobs actually done) exposes which parts are welded together by habit alone.
- **When to Use**: Reinventing a mature format (a chair, a blog post, a chord progression, a recipe, a tutorial).
- **Agent Protocol**:
  1. List 5–8 tangible parts/steps.
  2. Beside each, write its **real function** in verb-noun form (e.g., *"footnotes → hold secondary evidence without breaking reading rhythm"*).
  3. List 3 **accidentally coupled pairs** (two attributes that always shift together only by convention).
  4. Hand the decoupled list directly to [03-modification-operators.md](./03-modification-operators.md).
- **LLM Failure Mode & Countermeasure**: Confusing surface branding with function. *Countermeasure*: Strip proper nouns and genre labels when writing verb-noun functions.
- **Worked Transformation**:
  - *Artifact*: Podcast episode.
  - *Coupled habit*: Audio-only + fixed linear sequence + passive listener.
  - *Decoupled target*: Fixed linear sequence → listener-navigable branching chapters stitched dynamically by chosen question depth.
