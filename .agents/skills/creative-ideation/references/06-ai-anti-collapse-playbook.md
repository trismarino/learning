# 06 — AI Anti-Collapse Playbook

Giving an LLM a list of classic brainstorming prompts does **not** automatically make it creative. Aligned language models exhibit **Mode Collapse / Typicality Bias** (the "Artificial Hivemind" effect): RLHF and SFT reward safe, familiar, high-probability continuations—pushing creative outputs toward the exact same narrow cluster of tropes.

Use the six operational countermeasures below whenever generating ideas.

---

## 1. Cliché Quarantine (Taboo List)

- **Why It Matters**: High-probability tokens act like gravity wells. Naming them explicitly *before* ideating creates negative constraint pressure that pushes generation outward into lower-probability regions.
- **Protocol**:
  1. Write down the top 3–5 obvious default ideas, settings, aesthetics, and buzzwords for the brief.
  2. Ban **both** the exact ideas and lazy synonym reskins (e.g., banning *"cozy neon ramen shop"* also bans *"warm cyberpunk tea parlor"*).
  3. Re-check every final candidate against the quarantine list before output.

---

## 2. Verbalized Tail Sampling (Zhang et al., 2025)

- **Why It Matters**: Standard prompting asks for "the best idea," collapsing output straight onto the mode of the distribution. Research on **Verbalized Sampling** shows that explicitly requesting ideas across **verbalized probability bands** recovers a large fraction of the base model's suppressed creative diversity—without retraining.
- **Protocol**: Never generate all candidates at one implicit confidence level. Partition the divergent draft across three explicit tiers:
  - **Tier A — Familiar-Twist (`p ~ 0.15–0.30`)**: Grounded, immediately appealing anchor twisted by one sharp operator.
  - **Tier B — Structural-Surprise (`p ~ 0.03–0.10`)**: Uncommon intersection or distant analogy that holds together cleanly under scrutiny.
  - **Tier C — Wild-Tail (`p < 0.02`)**: Genuinely strange, low-probability concept taken dead seriously with coherent internal logic.
- **Guardrail**: Do *not* label Tier C ideas as "wacky" or "joke ideas." Treat them with the exact same architectural respect as Tier A.

---

## 3. Strict Divergence / Convergence Separation

- **Why It Matters**: Mixing evaluation into generation causes instant premature pruning—LLMs automatically steer back toward polite, "feasible," unremarkable compromises mid-sentence.
- **Protocol**:
  - **In Stage 3 (Diverge)**: Generate raw structural seeds briskly. Zero words like *"however," "realistic alternative," "might be too niche,"* or *"a more accessible version."*
  - **In Stage 4 (Converge)**: Critique ruthlessly *after* the raw pool exists—cutting weak ideas rather than sanding down strong weird ones into lukewarm mush.

---

## 4. Anti-Mush Synthesis Rule

- **Why It Matters**: When asked to combine A and B, LLMs default to **50/50 averaging** ("cozy yet thrilling," "minimal yet lush") that strips the edge off both parents.
- **Protocol**: For every blended concept, explicitly verify three tests:
  1. **Parent Necessity Test**: If you delete A's structural rule, does the idea break? Same for B? (If not, it's just cosmetic skinning.)
  2. **Separation Mechanism**: Where do clashing qualities live at *full strength* (different times, spaces, scales, or trigger conditions)?
  3. **Emergent Property**: Name **one** surprising behavior present in neither A nor B individually.

---

## 5. Externalized Entropy & Coverage Auditing

- **Why It Matters**: LLMs cannot generate true uniform randomness in-context—they repeatedly pick favorite "random" words (lantern, echo, mycelium, clockwork, lighthouse, kaleidoscope, whispers, glass).
- **Protocol**:
  - Use `python3 scripts/ideation_engine.py draw --state-file <tmp_state.json>` so operator draws and stimulus domains come from OS entropy and never repeat within a session.
  - Use `python3 scripts/ideation_engine.py morph` to guarantee **farthest-point Hamming dispersion** across Zwicky coordinates.
  - For portfolios of 5+ ideas, map each candidate onto 3–4 structural axes and run:
    `python3 scripts/ideation_engine.py audit --file candidates.json`
    Any axis flagged `[COLLAPSE]` (normalized Shannon entropy < 0.55 or dominant share >= 60%) or any near-duplicate pair (distance <= 0.25) triggers targeted replacement using the printed `Under-Represented Target Coordinate`.

---

## 6. Parallel Isolation (Optional Multi-Agent Burst)

- **Why It Matters**: Generating Idea #2 while looking at Idea #1 anchors Idea #2 inside the same neighborhood.
- **Protocol**: For flagship creative sessions where maximum breadth matters, launch 2–3 isolated subagents (or independent passes) assigned **completely different operator families and probability tiers**, then merge and cross-breed their farthest-apart winners inside one MAP-Elites grid.

---

## 7. 4-Axis Fertility Evaluation Rubric

When ranking finalists for the user, score each 1–5 (silently or compactly) across four dimensions—never pick just "sounds nice":

1. **Distance from Cliché**: Would an average prompt produce anything recognizably similar? (1 = default trope; 5 = genuinely unoccupied space.)
2. **Internal Coherence**: Do the rules, physics, tone, or mechanics lock together cleanly without hand-waving? (1 = arbitrary gimmick; 5 = inevitable clockwork.)
3. **Emergent Surprise**: Does running the idea reveal an unexpected interaction or feeling? (1 = flat one-liner; 5 = "wait—that also implies *this*!")
4. **Generative Fertility**: How many compelling scenes, tracks, puzzles, variations, or follow-up ideas spin out effortlessly? (1 = dead-end joke; 5 = whole world / album / system.)
