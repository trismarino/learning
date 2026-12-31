# Lesson 1: Dimensional Axes & Periodic Tables

Imagine you want to design a short interactive game—or a narrative premise—around manipulating time. Almost instantly, the same two ideas crowd the room: rewinding five seconds to undo a mistake, or slowing down time to dodge obstacles.

Those ideas aren't bad. They just live inside the most crowded corner of the map.

In this lesson, you'll formalize the two exact instincts you already spotted—**dimensional axes** and **periodic-table layouts**—so you can systematically expose empty, buildable creative territory before writing a single word or note.

---

## 1. Breaking One Big Concept Into Independent Axes

When a field feels exhausted, it is usually because we treat its conventions as a single solid block. Breaking it into **orthogonal axes**—independent dials where turning one doesn't automatically turn another—immediately separates habit from possibility.

In the 1940s, astrophysicist Fritz Zwicky named this **morphological analysis** (often called a **Zwicky Box**). You list 3 to 5 independent parameters, write a few concrete states for each, and suddenly the hidden grid of *every* combination appears.

For our time-mechanic example, two clean axes work nicely:

- **Temporal Control** (how freely you steer): *Linear drift* → *Looping cycle* → *Player-steered*.
- **Memory Model** (what survives): *Ephemeral* (vanishes) → *Cumulative patina* (wears down and keeps scars) → *Reversible undo* (resets cleanly).

Nine cells appear instantly. Yet a flat list of combinations still carries a trap: some pairs are physically or logically impossible, while others are merely forgotten.

---

## 2. Pruning Only What Is Actually Impossible

When you combine axes blindly, taste sneaks in disguised as logic. You glance at an odd pairing, mutter *"that sounds weird,"* and skip straight back to the safe combinations you already recognize.

Tom Ritchey sharpened Zwicky's method with **Cross-Consistency Assessment**. The rule is blunt: you cross out a pair **only** if it creates a genuine logical or physical contradiction—never just because it feels unfamiliar.

Suppose you add a third axis, *Feedback Timing*. Pairing `No player control` with `Instant player-triggered undo` breaks logically, so cross it out. Pairing `Linear drift` with `Cumulative patina` merely feels unusual—keep it, because *an aging cassette tape or fading Polaroid* lives right there.

---

## 3. Turning a Flat Grid Into a Periodic Table

A plain matrix only asks: *"What happens if I shuffle these labels?"* A **periodic table** goes one crucial step deeper—you **order** the rows and columns along meaningful progressions so every neighbor constrains the cell beside it.

Think of Dmitri Mendeleev laying out chemical elements by atomic weight and repeating chemical behavior. Because the rows and columns carried real laws, **an empty gap stopped looking blank**—its four neighbors predicted the missing element's properties before anyone discovered it in nature.

Look at our 3×3 time-mechanics table once we drop in six familiar anchors:

| Temporal Control \ Memory | Ephemeral | Cumulative-Patina | Reversible-Undo |
| :--- | :--- | :--- | :--- |
| **Linear-Drift** | Live radio broadcast | Aging Polaroid / cassette wear | *[GAP]* |
| **Looping-Cycle** | Ambient drum loop | Tape-loop disintegration | Rehearsal bar scrubbing |
| **Player-Steered** | *[GAP]* | *[GAP]* | Time-rewind puzzle |

Now watch what happens inside a single **2×2 analogy quad** highlighted below.

<svg viewBox="0 0 640 230" width="100%" role="img" aria-label="2x2 Mendeleev Analogy Quad predicting a missing cell" style="display:block;max-width:640px;margin:1.25rem auto;font-family:system-ui,-apple-system,sans-serif;">
  <rect x="8" y="8" width="624" height="214" rx="14" fill="rgba(125,135,160,0.08)" stroke="rgba(125,135,160,0.3)" stroke-width="1.2"/>
  <text x="320" y="34" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">2×2 Analogy Quad:  A : B  ::  C : ?</text>

  <!-- Top Left (A) -->
  <rect x="44" y="56" width="214" height="62" rx="10" fill="rgba(125,135,160,0.14)" stroke="rgba(125,135,160,0.45)" stroke-width="1.2"/>
  <text x="151" y="80" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">A · Rehearsal Scrubbing</text>
  <text x="151" y="99" text-anchor="middle" fill="currentColor" font-size="11" opacity="0.78">Looping · Reversible-Undo</text>

  <!-- Top Right (B) -->
  <rect x="382" y="56" width="214" height="62" rx="10" fill="rgba(16,185,129,0.12)" stroke="#10b981" stroke-width="1.4"/>
  <text x="489" y="80" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">B · Tape-Loop Disintegration</text>
  <text x="489" y="99" text-anchor="middle" fill="currentColor" font-size="11" opacity="0.78">Looping · Cumulative-Patina</text>

  <!-- Arrow A -> B -->
  <line x1="264" y1="87" x2="372" y2="87" stroke="#10b981" stroke-width="2"/>
  <polygon points="368,81 380,87 368,93" fill="#10b981"/>
  <text x="320" y="79" text-anchor="middle" fill="#10b981" font-size="10.5" font-weight="600">replace undo with wear</text>

  <!-- Arrow A -> C -->
  <line x1="151" y1="122" x2="151" y2="142" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.8"/>
  <polygon points="146,138 151,148 156,138" fill="currentColor" fill-opacity="0.55"/>
  <text x="162" y="138" fill="currentColor" font-size="10" opacity="0.72">+ free steering</text>

  <!-- Bottom Left (C) -->
  <rect x="44" y="149" width="214" height="58" rx="10" fill="rgba(125,135,160,0.14)" stroke="rgba(125,135,160,0.45)" stroke-width="1.2"/>
  <text x="151" y="172" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">C · Time-Rewind Puzzle</text>
  <text x="151" y="191" text-anchor="middle" fill="currentColor" font-size="11" opacity="0.78">Player-Steered · Reversible-Undo</text>

  <!-- Arrow C -> ? -->
  <line x1="264" y1="178" x2="372" y2="178" stroke="#f59e0b" stroke-width="2" stroke-dasharray="5 3"/>
  <polygon points="368,172 380,178 368,184" fill="#f59e0b"/>
  <text x="320" y="170" text-anchor="middle" fill="#f59e0b" font-size="10.5" font-weight="600">apply same move</text>

  <!-- Bottom Right (?) -->
  <rect x="382" y="149" width="214" height="58" rx="10" fill="rgba(245,158,11,0.14)" stroke="#f59e0b" stroke-width="1.8" stroke-dasharray="6 3"/>
  <text x="489" y="172" text-anchor="middle" fill="#f59e0b" font-size="12" font-weight="700">? · Predicted Element</text>
  <text x="489" y="191" text-anchor="middle" fill="currentColor" font-size="11" opacity="0.85">Player-Steered · Cumulative-Patina</text>
</svg>

Look how concrete that question is: moving from **A** to **B** replaces clean undo with *irreversible tape wear*. Applying that exact same shift to **C** (a time-rewind puzzle) instantly predicts a brand-new concept:

A mystery game where you can scrub freely forward and backward at any time—**except every pass wears down the scene's audio and visual fidelity**, turning rewinding from a free safety net into a tense forensic budget.

That wasn't pulled out of thin air. The **quad itself** handed you the specification.

---

## 4. A Faded Bridge — Fill In the Other Gap

Look back at the top-right cell of our 3×3 table: **(Linear-Drift, Reversible-Undo)**. Time marches forward without looping, yet something remains cleanly undoable.

What real artifact, musical effect, or narrative premise could possibly live inside that cell—and if none exists yet, what rule would make it coherent?

> **Try it:** Pick one creative area you know well (synth patches, coffee/baking, Japanese storytelling, or games). Sketch a tiny 3×3 table where **both** axes progress in a clear order, place 4–5 existing examples inside it, and write down what one empty 2×2 quad predicts.

You can also let the repository's computational helper surface every exact quad and distant crossover pair for you:

```bash
python3 .agents/skills/creative-ideation/scripts/ideation_engine.py grid --example
```

---

> **Lesson Recall:** A **Zwicky Box** splits an idea space into orthogonal axes and removes only genuine logical contradictions (Cross-Consistency Assessment). A **Periodic Table** upgrades the grid by ordering rows and columns along real progressions so occupied **2×2 analogy quads (`A : B :: C : ?`)** actively predict the properties of missing ideas.
