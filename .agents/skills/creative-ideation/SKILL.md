---
name: creative-ideation
description: >-
  Systematic creativity and ideation toolkit for generating genuinely novel,
  coherent ideas across writing, worldbuilding, music/sound design, games,
  visual/product/UI design, culinary, and conceptual work. Use when the user
  asks for original ideas, wants to escape cliché outputs, wants to map a
  design space (dimensional axes, morphological matrices, periodic tables), or
  wants to transform, blend, or generalize existing ideas into new ones.
---

# Creative Ideation

A principled ideation engine built around **Margaret Boden's 3-tier creativity model** (formalized by Geraint Wiggins' conceptual-space rules and traversal) plus countermeasures against **LLM mode collapse / typicality bias**.

- **Exploratory creativity**: Map existing conceptual spaces to discover ignored valid coordinates, seams, and missing periodic-table cells.
- **Combinational creativity**: Fuse ideas through structural analogy, hidden bridges, or double-scope blends that generate emergent logic.
- **Transformational creativity**: Rewrite the rules of the space itself via C-K expansive partitions, axiom negation, or parameterization.

Use progressive disclosure: read only the 2–3 reference files relevant to the current creative bottleneck.

## Operating Modes

- **Autonomous Portfolio Burst** *(default when user wants ideas now)*: Run the full 4-stage protocol and return a curated, maximally diverse spread of distinct concepts (not variations of one trope).
- **Co-Creative Workshop** *(when user wants to explore together)*: Build axes, periodic tables, or assumption lists interactively, pause at meaningful forks, and mutate the user's picks iteratively.

## Diagnostic Router

Pick 2–3 **orthogonal** families matching the starting situation:

- **Blank page / need broad territory** → Read [01-space-mapping.md](./references/01-space-mapping.md) + run `ideation_engine.py morph` or `draw --pipeline 4`.
- **Have 1 idea, want bold variants** → Read [03-modification-operators.md](./references/03-modification-operators.md) + run `ideation_engine.py draw --deck sit` or `triz`.
- **Have 1 idea, want a whole new family/medium** → Read [04-generalization-and-lifting.md](./references/04-generalization-and-lifting.md) + run `ideation_engine.py draw --deck generalize`.
- **Have 2+ ideas to fuse without mush** → Read [02-synthesis-and-blending.md](./references/02-synthesis-and-blending.md).
- **Everything feels clichéd / too safe** → Read [05-rule-breaking-and-framing.md](./references/05-rule-breaking-and-framing.md) and [06-ai-anti-collapse-playbook.md](./references/06-ai-anti-collapse-playbook.md).
- **Mapping a genre or finding missing paths** → Read [01-space-mapping.md](./references/01-space-mapping.md) + run `ideation_engine.py grid`.
- **Domain-specific axes, axioms & taboos** → Read [07-domain-playbooks.md](./references/07-domain-playbooks.md).
- **End-to-end before/after illustrations** → Read [worked-ideation-walkthroughs.md](./examples/worked-ideation-walkthroughs.md).

## 4-Stage Agent Execution Protocol

1. **Stage 1 — Cliché Quarantine (Taboo List)**
   Name the 3–5 highest-probability default answers a standard LLM would produce first for this brief. Explicitly ban those concepts, tropes, and surface aesthetics from all outputs.

2. **Stage 2 — Externalized Entropy & Space Setup**
   Never rely on in-context "randomness." Run [ideation_engine.py](./scripts/ideation_engine.py) relative to this skill directory:
   - Unbiased operators / distant stimuli:
     `python3 scripts/ideation_engine.py draw --pipeline 4`
   - Diverse Zwicky coordinates with Cross-Consistency Assessment (CCA):
     `python3 scripts/ideation_engine.py morph --spec <file.json> --count 5`
   - Periodic-Table Mendeleev gap quads (`A : B :: C : ?`) and crossover pairs:
     `python3 scripts/ideation_engine.py grid --file <archive.json>`

3. **Stage 3 — Pure Divergent Pass + Verbalized Tail Sampling**
   Generate raw candidate seeds **before** judging feasibility. Spread drafts across three explicit probability tiers:
   - *Familiar-Twist* (~p = 0.15–0.30): Familiar anchor transformed by one sharp operator.
   - *Structural-Surprise* (~p = 0.03–0.10): Valid, coherent intersection from distant coordinates or cross-domain analogy.
   - *Wild-Tail* (~p < 0.02): Genuinely strange premise obeying strict internal rules.
   Do **not** hedge, apologize, or dilute bold seeds into safe averages mid-generation.

4. **Stage 4 — Consequence Tracing, Audit & Fertility Curation**
   - For the strongest seeds, trace 2nd- and 3rd-order consequences so each idea feels built rather than pitched.
   - Optionally cross-breed the two most distant seeds using Double-Scope Blending or Dialectical Synthesis.
   - When returning 5+ ideas across structured axes, run the Shannon-entropy collapse auditor:
     `python3 scripts/ideation_engine.py audit --file <candidates.json>`
     If any axis flags `[COLLAPSE]`, replace near-duplicates using the printed `Under-Represented Target Coordinate`.
   - Score finalists on **Distance from Cliché**, **Internal Coherence**, **Emergent Surprise**, and **Generative Fertility** (how many compelling sub-ideas it unlocks).

## Hard Anti-Collapse Guardrails

- **No 50/50 mush**: Blending A and B must keep hard structural logic from *both* and produce at least one emergent property absent from either parent.
- **No pun-only bridges**: Random stimuli must connect through a *causal mechanism*, physical behavior, or shared invariant—never cute wordplay.
- **No kitchen-sink bloat**: Prefer Closed-World operators (SIT subtraction/division/task unification) before bolting on new lore, features, or layers.
- **No adjective hand-waving**: Replace vague mood words (*eerie, cozy, epic, sleek, nostalgic*) with concrete structural rules that produce that sensation.
- **No repeated draws**: When iterating over multiple turns, pass `--state-file <path>` to `ideation_engine.py draw` so operator cards never repeat until a deck cycles.

## Validation Check

Before delivering the final portfolio:
- Confirm zero tabooed clichés leaked back in under synonyms.
- Confirm every finalist clearly names its **structural mechanism** (not just a pitch hook).
- Confirm finalists occupy distinct behavioral niches (tone, scale, operator, or temporal profile).
