# Worked Ideation Walkthroughs (Before vs. After)

Three compact end-to-end demonstrations comparing **default LLM ideation** against the **4-stage `creative-ideation` protocol**.

---

## Walkthrough 1: Game / Interactive Mechanic *(Periodic-Table Analogy Quad)*

- **Brief**: *"Pitch an original time-manipulation mechanic for a short indie game."*
- **Naïve LLM Default**: A sleek action-platformer where you rewind 5 seconds to dodge fatal traps, plus slow-motion bullet-time when jumping.
- **Stage 1 — Cliché Quarantine**: Rewind-to-undo death; bullet-time dodging; "two versions of the same room (past vs. future)"; Groundhog Day timeloop with dialogue checklist.
- **Stage 2 — Periodic Table via `ideation_engine.py grid --example`**:
  - Rows = *Temporal Control* (`Linear-Drift`, `Looping-Cycle`, `Player-Steered`)
  - Columns = *Memory / Consequence* (`Ephemeral`, `Cumulative-Patina`, `Reversible-Undo`)
  - Engine surfaces an exact **2×2 Analogy Quad**:
    `Looping-Cycle / Cumulative-Patina (Tape Loop Disintegration) : Looping-Cycle / Reversible-Undo (Rehearsal Scrubbing) :: Player-Steered / Reversible-Undo (Time-Rewind Puzzle) : [EMPTY (Player-Steered, Cumulative-Patina)]`
- **Stage 3 & 4 — Gap Synthesis + Consequence Trace**:
  - **Concept — *Palimpsest Clock***: You can freely scrub a scene forward or backward at any speed—*no rewind cost*. However, every time you pass across a moment, that second **loses high-frequency fidelity** (like overplayed magnetic tape): spoken words blur into rhythm, color bleeds toward sepia, and props smear into ambiguous silhouettes.
  - **2nd-order consequence**: Rewinding stops being a free safety net and becomes **forensic budgeting**. You must leave delicate clues *un-scrubbed* until the very end, while intentionally smearing loud distractions out of the way to notice quieter background details.
  - **Fertility**: Naturally supports a mystery arc, speedrun minimalism ("lowest wear clears"), and a diegetic audio soundtrack that literally degrades in real time alongside your edits.

---

## Walkthrough 2: Music & Sound Design *(Double-Scope Blend + SIT Task Unification)*

- **Brief**: *"Give me a fresh synth texture / patch idea for a glossy modern synthpop chorus."*
- **Naïve LLM Default**: Layered detuned supersaw chords, lush shimmer reverb, warm Juno chorus, and heavy four-on-the-floor sidechain pumping.
- **Stage 1 — Cliché Quarantine**: Generic stacked supersaws; "ethereal lo-fi tape warble"; wall-of-shimmer reverb wash; vanilla 16th-note saw arp.
- **Stage 2 — Externalized Draw & Operators**:
  - `Double-Scope Blend`: **Glossy synthpop chorus hook** × **Clockmaking escapement** (stored spring energy released in crisp discrete mechanical ticks).
  - `SIT Operator`: **Attribute Dependency** + **Task Unification** (assign an existing byproduct—the *reverb/delay tail*—a second active job).
- **Stage 3 & 4 — Running the Blend (Anti-Mush Check)**:
  - **Concept — *Escapement Chorus***: Split each chord stab into two sharply separated zones: a razor-dry, mono-tight **mechanical transient** (FM woody click + tight resonant filter pluck, zero reverb) and a wide **stereo halo** fed *only* by the decay residue.
  - **Task Unification + Attribute Dependency**: Route the *volume of the stereo tail* directly into a **sample-and-hold pitch/filter gate**—so instead of blooming into a blurry wash, the lingering chorus tail *breaks into sparkling, quantized micro-ticks* that decelerate like a winding-down watch right before the downbeat snap.
  - **Parent Necessity Check**: Remove synthpop harmony → dry mechanical rattle. Remove escapement metering → ordinary washed-out chorus. Both parents remain fully active at maximum contrast.

---

## Walkthrough 3: Fiction / Worldbuilding *(Axiom Negation + Parameterization)*

- **Brief**: *"Create a speculative short-story premise about a city."*
- **Naïve LLM Default**: A rain-soaked neon megacity where corporations buy and sell people's happiest memories while a tired courier uncovers a rebellion.
- **Stage 1 — Cliché Quarantine**: Cyberpunk neon/rain; memory currency; floating sky-island utopias; "one brave courier/librarian wakes up the sleeper society."
- **Stage 2 — Axiom Excavation + Constant-to-Variable**:
  - Silent axiom negated: *"A city's buildings and streets occupy permanent coordinates."*
  - Parameterization (`k = f(t)`): Distance between neighborhoods fluctuates smoothly with **shared municipal debt or weather pressure**.
- **Stage 3 & 4 — Consequence Ripples (1st → 2nd → 3rd Order)**:
  - **Concept — *The Accordion District***: Every neighborhood drifts closer to or farther from City Hall strictly according to how much *unfulfilled promise* (delayed transit, unpaid maintenance, unkept contracts) sits inside its ledger.
  - **1st-order**: Neglecting a bridge literally stretches the street into a 40-minute walk overnight.
  - **2nd-order**: Real estate appraisers carry sextants and actuarial tables instead of tape measures; a thriving black market arises for **decoy civic disputes** used to push unwanted rivals physically out to the suburbs.
  - **3rd-order (Human Hook)**: An aging cartographer realizes the quiet park she visits every Sunday hasn't drifted away in twenty years—not because the city maintained it, but because someone anonymous has been quietly **paying off everyone else's broken promises** there every night.
  - **Fertility**: Unlocks heist stories (stealing proximity), romance (two districts touching for only six hours a year), and architectural comedy without a single drop of neon rain.
