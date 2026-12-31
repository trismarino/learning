# Briefing 3: Modifying One Idea Without Bloat (SIT, TRIZ & Variation)

When an early draft feels flat, our reflex is almost always to **bolt more stuff onto it**—more synth layers, more plot twists, more spices, more UI buttons. Nine times out of ten, piling on extra material creates clutter rather than surprise.

The strongest modification techniques work the opposite way: they squeeze fresh behavior out of what is **already inside the room**, and resolve conflicts without watering either side down.

- **Next**: [Briefing 4: Fusing Ideas Without Mush (Blending, Bisociation & Bridges)](04-synthesis-blending-and-analogy.md)
- **Companion Quick-Check**: [Fast-Pass Quick-Check #3](../visualizers/fast-pass-quick-check.html#fp-03)

---

## SIT's Five Closed-World Templates

Researchers studying thousands of enduring inventions found that most breakthroughs obeyed a **Closed-World principle**: they used *only* components already inside or immediately adjacent to the existing system. Systematic Inventive Thinking (SIT) condenses those moves into five surgical templates:

- **Subtraction**: Delete a *load-bearing, essential* component (not a garnish), then discover what cleaner form replaces it.
- **Division**: Split a unified piece physically, functionally, or temporally and rearrange the halves.
- **Multiplication**: Copy an existing part, then alter **one key parameter** on the copy (scale, timing, pitch, or role).
- **Task Unification**: Hand a *second, unexpected job* to a part already present—especially a passive frame or byproduct (like letting a reverb tail trigger filter motion).
- **Attribute Dependency**: Wire two independent dials together so one shifts dynamically as the other changes (or sever a dependency everyone assumes is fixed).

Notice the trap: deleting an annoyance (like removing ads) is not true SIT Subtraction. Deleting the *sustained note body* of a synth pad so only its room tail carries harmony is.

---

## TRIZ Physical Contradictions and the Four Separations

Genrich Altshuller mined hundreds of thousands of patents to build **TRIZ** and noticed a recurring bottleneck: weak designs **compromise**. If a track must feel *huge and wide* yet *tight and punchy*, averaging both gives you muddy, medium-wide mush.

When a single element must exhibit **both property P and not-P**, TRIZ forbids compromise and resolves the contradiction along one of four axes:

<svg viewBox="0 0 600 185" role="img" aria-label="TRIZ four separation principles resolving contradiction P and not-P without compromise">
  <rect x="210" y="14" width="180" height="44" rx="10" fill="var(--hub-surface-alt, #202636)" stroke="#f59e0b" stroke-width="1.6"/>
  <text x="300" y="34" text-anchor="middle" fill="#f59e0b" font-size="11" font-weight="700">CONTRADICTION</text>
  <text x="300" y="50" text-anchor="middle" fill="currentColor" font-size="11">Must be both P and not-P</text>

  <line x1="250" y1="58" x2="82" y2="92" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.5"/>
  <line x1="280" y1="58" x2="227" y2="92" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.5"/>
  <line x1="320" y1="58" x2="373" y2="92" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.5"/>
  <line x1="350" y1="58" x2="518" y2="92" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.5"/>

  <rect x="16" y="94" width="132" height="76" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="82" y="117" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="11" font-weight="700">1. TIME</text>
  <text x="82" y="137" text-anchor="middle" fill="currentColor" font-size="10.5">P in Phase 1</text>
  <text x="82" y="153" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">not-P in Phase 2</text>

  <rect x="161" y="94" width="132" height="76" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="227" y="117" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="11" font-weight="700">2. SPACE</text>
  <text x="227" y="137" text-anchor="middle" fill="currentColor" font-size="10.5">P in Zone A</text>
  <text x="227" y="153" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">not-P in Zone B</text>

  <rect x="307" y="94" width="132" height="76" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="373" y="117" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="11" font-weight="700">3. SCALE</text>
  <text x="373" y="137" text-anchor="middle" fill="currentColor" font-size="10.5">Parts obey P</text>
  <text x="373" y="153" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">Whole obeys not-P</text>

  <rect x="452" y="94" width="132" height="76" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="518" y="117" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="11" font-weight="700">4. CONDITION</text>
  <text x="518" y="137" text-anchor="middle" fill="currentColor" font-size="10.5">P under Trigger A</text>
  <text x="518" y="153" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">not-P under Trigger B</text>
</svg>

Look how directly this shows up in music mixing: you achieve **tight mono punch** *and* **huge stereo sheen** simultaneously by separating them in **Space/Frequency**—sub-bass stays dead-center mono while upper harmonics bloom wide in chorus.

---

## Heuristics, Formal Variation, and Simultaneous Paradox

Three compact modifier families round out your single-idea bench:

- **77 Design Heuristics (4 Clusters)**: Empirically mined expert moves grouped into *Spatial* (hollow out, flip inside-out), *Temporal* (design the pause state, trigger via decay), *Sensory* (cross-modal swap, pair harsh with soft), and *Contextual* (repurpose an existing surface, turn limitation into signature).
- **Musical Variation Operators**: Classical moves—**Inversion** (flip contour), **Retrograde** (run backward), **Augmentation/Diminution** (stretch or compress timing 4×), and **Ostinato** (lock one stubborn repeating anchor underneath shifting events)—work just as well on stories, interfaces, and recipes.
- **Janusian & Homospatial Thinking**: Hold two opposites active at full intensity simultaneously (Janusian), or superimpose two distinct visual/sonic images in the exact same perceptual slot until a third form snaps into focus (Homospatial).

---

## Quick-Check & Lesson Recall

> **Try it:** Run [Fast-Pass Quick-Check #3](../visualizers/fast-pass-quick-check.html#fp-03) (5 items on SIT templates, TRIZ separations, and variation moves), then pick one everyday object on your desk and apply **SIT Task Unification** to its least-noticed part.

> **Lesson Recall:** Avoid kitchen-sink bloat by mutating inside the **Closed World** using SIT's five templates (**Subtraction, Division, Multiplication, Task Unification, Attribute Dependency**). Resolve **TRIZ physical contradictions** without compromise by separating P and not-P in **Time, Space, Scale, or Condition**, and rotate through Design Heuristics, formal musical variations, and Janusian paradoxes.

Reading self-checks (answer mentally without peeking):

1. What separates genuine SIT **Subtraction** from simply removing a minor flaw or annoyance?
2. Which TRIZ separation principle lets a reference handbook be *both* exhaustive (long) and effortless to scan (short)?
3. How does musical **Ostinato** translate into a narrative or UI design technique?
