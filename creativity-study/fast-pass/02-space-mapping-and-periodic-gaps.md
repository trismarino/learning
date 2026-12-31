# Briefing 2: Dimensional Axes, Zwicky Boxes & Periodic-Table Gaps

When a creative area feels "all used up," you are almost never out of ideas. You are just staring at five separate choices that culture welded together into one habitual bundle.

Space-mapping techniques break that bundle apart into independent coordinates so ignored—yet completely buildable—territory lights up on sight.

- **Next**: [Briefing 3: Modifying One Idea Without Bloat (SIT, TRIZ & Variation)](03-atomic-modification-operators.md)
- **Companion Quick-Check**: [Fast-Pass Quick-Check #2](../visualizers/fast-pass-quick-check.html#fp-02)

---

## Zwicky Boxes and Cross-Consistency Pruning

In the 1940s, astrophysicist Fritz Zwicky introduced **General Morphological Analysis** (the **Zwicky Box**). You decompose a creative domain into 4 to 6 **orthogonal axes**—independent dials where setting one does not automatically lock another—and list 3 to 5 concrete states along each.

Even a modest 5×4 grid creates over a thousand combinations, so you need a filter that does not sneak cliché taste back in. Tom Ritchey's **Cross-Consistency Assessment (CCA)** solves this cleanly:

- **Cross out** a pair of states **only** if they create a strict logical or physical impossibility (e.g., *zero player input* paired with *instant player-triggered undo*).
- **Never cross out** a pair just because it feels weird or unfamiliar—those awkward surviving intersections are the exact goldmines habit hid from you.

---

## From Flat Grid to Periodic Table (`A : B :: C : ?`)

A morphological box treats states as an unordered menu. A **Periodic Table** upgrades the grid by ordering its rows and columns along genuine progressions—like complexity, agency, density, or permanence—just as Mendeleev ordered chemical elements by atomic weight and recurring behavior.

Once rows and columns obey real laws, an empty cell stops being a blank square. Every **2×2 analogy quad** (`A : B :: C : ?`) with three filled corners actively predicts what the missing fourth idea must behave like.

<svg viewBox="0 0 600 185" role="img" aria-label="2x2 Periodic-Table analogy quad predicting a missing time mechanic">
  <defs>
    <marker id="cr-p2-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--hub-accent, #60a5fa)"/>
    </marker>
    <marker id="cr-p2-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b"/>
    </marker>
  </defs>
  <rect x="20" y="18" width="210" height="58" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="125" y="42" text-anchor="middle" fill="currentColor" font-size="11.5" font-weight="600">A · Rehearsal Scrubbing</text>
  <text x="125" y="61" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">Looping · Reversible-Undo</text>

  <rect x="370" y="18" width="210" height="58" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.6"/>
  <text x="475" y="42" text-anchor="middle" fill="currentColor" font-size="11.5" font-weight="600">B · Tape Disintegration</text>
  <text x="475" y="61" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">Looping · Cumulative-Patina</text>

  <line x1="234" y1="47" x2="365" y2="47" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.8" marker-end="url(#cr-p2-arr)"/>
  <text x="300" y="38" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="10.5" font-weight="600">undo → irreversible wear</text>

  <line x1="125" y1="79" x2="125" y2="106" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.5" marker-end="url(#cr-p2-arr)"/>
  <text x="136" y="97" fill="var(--hub-muted, #98a2b8)" font-size="10">+ free steering</text>

  <rect x="20" y="110" width="210" height="58" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="125" y="134" text-anchor="middle" fill="currentColor" font-size="11.5" font-weight="600">C · Time-Rewind Puzzle</text>
  <text x="125" y="153" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">Player-Steered · Reversible</text>

  <line x1="234" y1="139" x2="365" y2="139" stroke="#f59e0b" stroke-width="1.8" stroke-dasharray="5 3" marker-end="url(#cr-p2-warn)"/>
  <text x="300" y="130" text-anchor="middle" fill="#f59e0b" font-size="10.5" font-weight="600">apply identical shift</text>

  <rect x="370" y="110" width="210" height="58" rx="10" fill="var(--hub-surface-alt, #202636)" stroke="#f59e0b" stroke-width="1.8" stroke-dasharray="6 3"/>
  <text x="475" y="134" text-anchor="middle" fill="#f59e0b" font-size="11.5" font-weight="700">? · Palimpsest Clock</text>
  <text x="475" y="153" text-anchor="middle" fill="currentColor" font-size="10.5">Player-Steered · Patina</text>
</svg>

Notice the difference from guessing: moving `A → B` replaces clean undo with magnetic tape wear. Applying that exact delta to `C` immediately predicts a rewindable scene that *degrades every time you scrub across it*.

---

## Seams, Extremes, and MAP-Elites Illumination

Two sister techniques complete your spatial toolkit:

- **Conceptual Spaces & Seams (Gärdenfors)**: Familiar categories sit near comfortable prototypes; aim deliberately at the **Voronoi seam** halfway between two genres or push one dial to 95% while pinning another at 5%.
- **MAP-Elites / Quality-Diversity**: Instead of ranking everything on one single "best idea" leaderboard (which causes clones), pick two behavioral axes and keep the **best elite inside every separate niche**. Then cross-breed elites from opposite corners of the grid.

Whenever a space grows too big to track by hand, the repository's CLI (`ideation_engine.py morph` and `grid`) computes exact valid combinations, farthest-point dispersion, and every 2×2 analogy quad automatically.

---

## Quick-Check & Lesson Recall

> **Try it:** Run [Fast-Pass Quick-Check #2](../visualizers/fast-pass-quick-check.html#fp-02) (5 items on Zwicky pruning, periodic ordering, and MAP-Elites), or run `python3 .agents/skills/creative-ideation/scripts/ideation_engine.py grid --example` to see 2×2 quads generated live.

> **Lesson Recall:** A **Zwicky Box** splits a domain into orthogonal axes while **Cross-Consistency Assessment** removes only genuine logical contradictions. A **Periodic Table** orders rows and columns along real progressions so occupied **2×2 analogy quads (`A : B :: C : ?`)** predict missing ideas before you invent them, while **MAP-Elites** protects diversity by keeping one elite per behavioral niche.

Reading self-checks (answer mentally without peeking):

1. What is the one valid reason to eliminate a pair of states during Cross-Consistency Assessment?
2. What structural ingredient turns a plain 2D morphological matrix into a predictive *Periodic Table*?
3. Why does keeping one elite per grid cell (MAP-Elites) beat picking the overall "top 5 ideas" from a flat list?
