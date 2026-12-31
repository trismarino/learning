# 05 — Rule-Breaking, Transformational Framing & Lens Shifts

Exploratory and combinational moves rearrange the room. **Transformational moves** knock out a load-bearing assumption so a brand-new room appears—often turning "impossible" ideas into coherent worlds.

---

## 1. C-K Theory — Restrictive vs. Expansive Partitions (Hatchuel & Weil)

- **Core Mechanism**: Creative design operates in two coupled spaces: **K (Knowledge)**, everything currently accepted as true or buildable, and **C (Concepts)**, propositions that are currently *undecidable* in K (neither proven true nor impossible yet).
  - A **restrictive partition** refines an idea using attributes already known in K (*"a quieter, battery-powered blender"*).
  - An **expansive partition** attaches an attribute **not currently associated with that object in K** (*"a silent hotel that travels under water"* or *"a chord progression whose key forgets where it started"*).
  - Creativity happens through **C ↔ K co-expansion**: the bold concept forces you to invent/research new knowledge in K to make it real, which unlocks new partitions in C.
- **When to Use**: Breaking out of incremental optimization ("slightly better X").
- **Agent Protocol**:
  1. Write the base object `C0`.
  2. Test 3 candidate adjectives/clauses: is this already a normal known category in K? If yes, discard it (restrictive).
  3. Keep the one that feels genuinely *undecidable* (expansive partition).
  4. Ask: *"What exact new fact, mechanism, or rule in K would make this decidably buildable?"*
- **LLM Failure Mode & Countermeasure**: Generating absurd sci-fi hand-waving instead of co-expanding K. *Countermeasure*: Every expansive partition must list at least one concrete **bridge mechanism** entering K.
- **Worked Transformation**:
  - *Restrictive*: "A recipe book with better photography and timing tips."
  - *Expansive*: "A recipe that tastes different depending on the weather outside your kitchen."
  - *Co-expanded K*: Use humidity/barometric shifts to adjust flour hydration, proofing temperature, and volatile aroma pairing tables dynamically.

---

## 2. Axiom Excavation & Non-Euclidean Negation

- **Core Mechanism**: Just as negating Euclid's parallel postulate birthed hyperbolic and spherical geometry, every creative genre silently obeys 5–8 **unspoken axioms** treated as laws of physics. Negate *exactly one*, keep the rest airtight, and trace **2nd- and 3rd-order ripples** rigidly.
- **When to Use**: Worldbuilding, bold game rules, structural essays, subversive genres, conceptual art.
- **Agent Protocol**:
  1. List 6 silent assumptions experts stop noticing (check [07-domain-playbooks.md](./07-domain-playbooks.md) for starters).
  2. Cross out **one** load-bearing axiom and replace it with its exact negation or weakened version.
  3. Trace consequence chains:
     - *1st order*: What changes immediately on the surface?
     - *2nd order*: What institutions, habits, workarounds, or aesthetics evolve around that change?
     - *3rd order*: What new *conflict, status symbol, or beauty* becomes possible only here?
- **LLM Failure Mode & Countermeasure**: Negating an axiom, changing 1 surface detail, and keeping the rest of the genre unchanged. *Countermeasure*: Require at least **two 2nd-order** and **one 3rd-order** ripple before pitching.
- **Worked Transformation**:
  - *Axiom*: "In a city, real estate stays in one fixed place."
  - *Negated*: Buildings drift on slow seasonal tectonic currents, colliding for only 14 days a year.
  - *2nd-order ripple*: Contracts, friendships, and architecture revolve around **docking gaskets** and shared bridge easements.
  - *3rd-order ripple*: Elites pay fortunes for *isolation* (zero-collision drift paths), turning solitude into luxury and neighborhood contact into a scarce festival.

---

## 3. Enabling Constraints & Oulipo

- **Core Mechanism**: Blank-page infinity amplifies clichés because statistical defaults feel safe. Artificial, razor-tight **formal constraints** (like the Oulipo literary movement—e.g., *La Disparition* written without the letter `e`) block autopilot habits and force novel paths to survive.
- **When to Use**: When outputs feel generic, bloated, or too comfortable.
- **Agent Protocol**:
  1. Pick a constraint that specifically **blocks your easiest crutch** (not just any random restriction).
  2. Run the draft *strictly* obeying the rule—no cheating exceptions.
  3. Optionally keep the constraint invisible as scaffolding, or expose it as the piece's signature beauty.
- **Worked Transformation**:
  - *Crutch*: Relying on four-on-the-floor kick + lush reverb wash to manufacture energy.
  - *Enabling constraint*: Build an entire euphoric pop hook with **zero sustained notes longer than 180 ms** and **zero reverb**.
  - *Breakthrough*: Micro-silences and tightly gated chord stabs force elastic groove pocket and dry vocal intimacy to carry the lift.

---

## 4. Anti-Problem / Failure Inversion

- **Core Mechanism**: Asking "how do I make this great?" draws polite textbook advice. Asking **"how do I guarantee this is catastrophically dull, broken, or unforgettable for the wrong reasons?"** accesses sharp structural diagnostics quickly—then you flip each root cause.
- **When to Use**: Fixing flat drafts, diagnosing tired tropes, or auditing early prototypes.
- **Agent Protocol**:
  1. Design the *Anti-Prototype*: list the 5 exact mechanisms that make the worst/most cliché version fail.
  2. Invert **each mechanism** (not just "avoid it"—install its active opposite).
- **Worked Transformation**:
  - *Worst tutorial cause*: "Explain the formal rule 3 paragraphs before the reader feels any tension."
  - *Active inversion*: "Open with a broken prediction the reader cannot explain yet, name the rule in plain words only after the puzzle bites, and hold the formal symbols until last."

---

## 5. Geneplore Preinventive Structures (Finke, Ward, Smith)

- **Core Mechanism**: Creative cognition alternates between two distinct phases:
  1. **Generate**: Construct vivid, ambiguous **preinventive structures** (shapes, rhythmic cells, rules, visual juxtapositions, partial sketches) *without* demanding a goal or practical utility yet.
  2. **Explore**: Inspect the preinventive artifact cold and discover what unexpected meanings, functions, metaphors, or stories it naturally *affords*.
- **When to Use**: Escaping overly literal, prompt-bound problem solving where utility kills surprise at birth.
- **Agent Protocol**:
  1. Pause the user's goal for 60 seconds. Run `ideation_engine.py draw --deck rulebreak` or sketch 3 purely structural forms (*"a spiral staircase where every step shifts color temperature"* / *"a drum pattern whose accent drifts by 1/16th each bar"*).
  2. Re-introduce the user's creative goal and map *each* preinventive form onto it, keeping only the unexpected affordances.

---

## 6. Perspective, Temporal & Scale Shifts

- **Core Mechanism**: Moving the camera along **Scale**, **Time**, or **Observer** instantly converts stale foreground objects into revealing landscapes.
- **Agent Protocol**: Draw 2 shifts with `python3 scripts/ideation_engine.py draw --deck lenses --count 2`:
  - **Powers-of-Ten Scale**: Zoom 100× in (grain, millisecond, syllable, micro-habit) or 100× out (ecosystem, era, crowd wave).
  - **Temporal Relocation**: 10 seconds before, 10 years after, reverse chronology, or freeze one frame of maximum imbalance.
  - **Stakeholder / Lens Swap**: Alien Anthropologist, Inanimate Component POV, Skeptical Saboteur, Weary Maintainer, 500-Year-Later Curator, First-Time Outsider, Child Mind.
- **Worked Transformation** *(10 Years After + Weary Maintainer)*:
  - Instead of pitching the gleaming sci-fi portal on launch day, set the story inside the **night-shift maintenance crew** keeping its barnacle-covered hinges aligned a decade after the wonder faded.
