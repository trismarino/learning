# 03 — Modification & Atomic Transformation Operators

When you already have a working idea, seed, or reference, modification operators give you **high-leverage surgical moves** to spin it into structurally distinct variants—without drifting into bloated feature-stacking.

---

## 1. SIT — Systematic Inventive Thinking (5 Closed-World Templates)

- **Core Mechanism**: Derived from empirical analysis of successful inventions (Goldenberg, Mazursky, Boyd), SIT forces all innovation to happen inside the **Closed World**—using *only* elements already present in or immediately adjacent to the system. No external magic, no extra budget.
- **The 5 Templates**:
  1. **Subtraction**: Delete an *essential, load-bearing* component (not a garnish). Trace what unexpected function survives or emerges.
  2. **Division**: Split a unified piece physically, functionally, or temporally and rearrange the pieces.
  3. **Multiplication**: Copy an existing element, then change **one key parameter** on the copy (scale, timing, role, phase, or material).
  4. **Task Unification**: Assign a *second, surprising job* to an existing part—especially a passive frame, constraint, or byproduct.
  5. **Attribute Dependency**: Create or sever a dynamic link between two variables so one shifts *as a function of* the other.
- **When to Use**: Evolving a draft, product, recipe, patch, or story premise without adding complexity bloat.
- **Agent Protocol**:
  1. List the 5–7 core components inside the Closed World + 3 mutable attributes.
  2. Run `python3 scripts/ideation_engine.py draw --deck sit --count 2` (or systematically test all 5).
  3. Apply the template **literally first** (even if awkward), then extract the viable benefit ("Function Follows Form").
- **LLM Failure Mode & Countermeasure**: Deleting trivial fluff for Subtraction ("remove ads") or bolting on an unrelated app feature for Task Unification. *Countermeasure*: Enforce **load-bearing deletion** and **internal-elements-only**.
- **Worked Transformation** *(Task Unification + Subtraction on a synth pad)*:
  - Remove the sustained pitch body (Subtraction) leaving only reverb/chorus wet tails, and assign the *noise floor* the job of triggering filter envelopes (Task Unification) → a shimmering, breathy "phantom chord" bed sculpted purely from room decay.

---

## 2. Upgraded Parameterized SCAMPER

- **Core Mechanism**: Classic SCAMPER (*Substitute, Combine, Adapt, Modify/Magnify, Put to another use, Eliminate, Reverse*) works far better when aimed at **explicit typed slots** rather than asked generically.
- **High-Leverage Slots to Target**:
  - *Substitute*: medium, material, actor, input energy, sensory channel, cultural container.
  - *Combine*: adjacent step, opposite role, byproduct, silence/pause.
  - *Adapt*: migrate a mechanism from a sibling craft (run `draw --deck domains`).
  - *Modify / Magnify*: tempo 10× slower/faster, contrast 5× sharper, scale 100× bigger/smaller.
  - *Put to another use*: turn the tool into the artwork, the tutorial into the game, the error log into the narrative.
  - *Eliminate*: zero-explanation, zero-UI, zero-bass, zero-conflict-resolution.
  - *Reverse*: output triggers input, student teaches engine, climax opens Act 1.
- **LLM Failure Mode & Countermeasure**: Generating 7 shallow one-liners. *Countermeasure*: Pick **2** SCAMPER verbs aimed at concrete slots and trace consequences 2 steps deep.

---

## 3. 77 Design Heuristics — 4 Actionable Clusters (Yilmaz, Daly, Seifert)

- **Core Mechanism**: Extracted empirically from hundreds of award-winning products and expert designers, these heuristics act as compact **mutation vectors** pushing concepts away from their first obvious sketch. Rather than memorizing all 77, run `ideation_engine.py draw --deck heuristics` across four clusters:
  - **Spatial / Structural**: Fold/collapse, hollow out, flip inside-out, twist the axis, repeat with progressive drift, merge separate housings.
  - **Temporal / Behavioral**: Stage gradual reveal, add adjustable threshold dial, design the idle/pause state, trigger via decay or wear, reverse order, convert linear to cyclic.
  - **Sensory / Experiential**: Cross-modal translation, amplify one micro-contrast, strip to monochrome/single-material, pair harsh with soft, natural affordance cues, controlled imperfection.
  - **Contextual / Environmental**: Repurpose an existing surface, design for extreme context (dark/one-handed/silent), flip solo ↔ social, borrow biological strategy, secondary afterlife, turn limitation into signature.
- **Agent Protocol**: Draw 2–3 cards from different clusters via `ideation_engine.py draw --deck heuristics --count 3`, and produce one concrete sketch per card.
- **Worked Transformation** *(Cluster: Temporal — "Trigger via Decay or Accumulation")*:
  - A digital sketchbook where strokes slowly **fade into paper grain after 24 hours unless traced over**, rewarding revisited ideas with ink permanence while gently composting abandoned tangents.

---

## 4. TRIZ Contradictions & 4 Physical Separation Principles (Altshuller)

- **Core Mechanism**: Instead of compromising between two desirable-but-conflicting goals, TRIZ names the **exact contradiction** and applies proven structural resolutions:
  - **Technical Contradiction**: Improving trait A degrades trait B (e.g., *louder/wider chorus* degrades *tight mono low-end*). Apply drawn inventive principles from `ideation_engine.py draw --deck triz` (e.g., *Local Quality*, *Segmentation*, *Phase Transition*, *Blessing in Disguise*, *Feedback*, *Nested Layers*).
  - **Physical Contradiction**: One exact element must be **both P and not-P** (e.g., *must be rigid to stand, flexible to pack*; *must feel vast and intimate*). Solve via one of the **4 Separation Principles**:
    1. **Separate in Time**: P during Phase 1, not-P during Phase 2.
    2. **Separate in Space**: P in Zone/Channel A, not-P in Zone/Channel B.
    3. **Separate by Scale (Whole vs. Part)**: Micro-parts are P while macro-whole is not-P.
    4. **Separate by Condition**: P under Trigger A, not-P under Trigger B.
- **LLM Failure Mode & Countermeasure**: Splitting the difference ("medium rigid, medium flexible"). *Countermeasure*: Explicitly state which of the 4 Separation Principles delivers **100% P and 100% not-P** simultaneously.
- **Worked Transformation**:
  - *Contradiction*: A reference manual must be **exhaustive (long)** and **effortless to scan (short)**.
  - *Separation by Condition/Layer*: Progressive disclosure — a 1-page action router upfront, paired with modular deep-dive files loaded strictly on demand.

---

## 5. Musical & Formal Variation Operators (Generalized)

- **Core Mechanism**: Centuries of composition developed crisp transformations on *any* structured sequence or motif—equally potent for stories, UI flows, visual layouts, recipes, and game levels:
  - **Inversion**: Flip the contour/valence (high→low becomes low→high; triumph→loss; attack→release).
  - **Retrograde**: Run the exact sequence backward from end to start.
  - **Augmentation / Diminution**: Stretch intervals 2×–4× (making micro-gestures monumental) or compress them 2×–4× (turning arcs into tight motifs).
  - **Ostinato**: Lock one stubborny repeating anchor underneath shifting harmonies/events.
  - **Counterpoint**: Run a *second* independent voice obeying its own rhythm alongside the first, crossing at key tension points.
  - **Fragmentation / Recombination**: Chop a signature motif to its 2-note core and build a new section purely from that cell.
- **Worked Transformation** *(Retrograde + Ostinato in narrative)*:
  - Tell a breakup backwards scene by scene (**Retrograde**), while one mundane kitchen appliance keeps playing the exact same background habit in every chapter (**Ostinato**) so small mood shifts hit harder.

---

## 6. Janusian & Homospatial Thinking (Albert Rothenberg)

- **Core Mechanism**:
  - **Janusian Thinking**: Actively conceive **two opposite or antithetical truths** as operating *simultaneously* at full force (e.g., *a map that both reveals and erases*; *a character protecting someone by betraying them*).
  - **Homospatial Thinking**: Mentally superimpose two distinct sensory forms, silhouettes, or spaces into the **exact same spatial/perceptual slot** until a unified third image snaps into focus.
- **When to Use**: High-impact artistic hooks, iconic imagery, thematic cores, and memorable paradoxes.
- **Agent Protocol**: Write one bare contradiction sentence (*"It is simultaneously X and anti-X"*). Refuse to resolve it with "sometimes X, sometimes anti-X"—invent the mechanism that makes *both true at the same instant*.
