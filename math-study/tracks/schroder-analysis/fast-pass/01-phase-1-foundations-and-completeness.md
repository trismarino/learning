# Phase 1 Briefing: Foundations, Completeness & Complex Numbers

Every analysis textbook opens by rebuilding numbers that feel completely familiar. That is not busywork—it seals three quiet cracks that break calculus the moment arguments turn precise.

You need clean ways to glue equivalent objects into one unit, separate sizes of infinity, and close the microscopic holes missing between rational numbers.

- **Next**: [Phase 2: Sequences, Envelopes & Infinite Series](02-phase-2-sequences-and-series.md)
- **Companion Visualizer**: [01-cantor-diagonal-explorer.html](../visualizers/01-cantor-diagonal-explorer.html)

---

## Gluing Things Together with Equivalence Relations

In arithmetic, the pairs $(1, 2)$ and $(2, 4)$ are distinct, yet as fractions we treat them as the same number. An **equivalence relation** formalizes "same for our purpose" by sorting a set into non-overlapping buckets.

To prevent orphaned elements or bleeding boundaries, a relation must satisfy three checks:

- **Reflexive**: every element sits in its own bucket ($x \sim x$).
- **Symmetric**: grouping runs both ways (if $x \sim y$, then $y \sim x$).
- **Transitive**: chains stay inside one bucket (if $x \sim y$ and $y \sim z$, then $x \sim z$).

When an author takes a **quotient set** $X/{\sim}$, stop thinking of elements as raw numbers. Each bucket is now a single point.

> **In symbols:**
> $$[x] = \{ y \in X : x \sim y \}, \qquad X/{\sim} = \{ [x] : x \in X \}$$
> *Read aloud: "The class of $x$ holds everything equivalent to $x$, and the quotient collects those buckets into a new space."*

<svg viewBox="0 0 600 155" role="img" aria-label="Equivalence relation mapping distinct objects into disjoint quotient buckets">
  <defs>
    <marker id="p1-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--hub-accent, #60a5fa)"/>
    </marker>
  </defs>
  <rect x="20" y="18" width="228" height="120" rx="12" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="134" y="42" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11.5" font-weight="600">Raw Pairs (Set X)</text>
  <rect x="36" y="54" width="90" height="68" rx="8" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-dasharray="4 3"/>
  <text x="81" y="83" text-anchor="middle" fill="currentColor" font-size="12">(1, 2), (2, 4)</text>
  <text x="81" y="105" text-anchor="middle" fill="currentColor" font-size="12">(3, 6), ...</text>
  <rect x="142" y="54" width="90" height="68" rx="8" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-dasharray="4 3"/>
  <text x="187" y="83" text-anchor="middle" fill="currentColor" font-size="12">(1, 3), (2, 6)</text>
  <text x="187" y="105" text-anchor="middle" fill="currentColor" font-size="12">(3, 9), ...</text>
  <line x1="258" y1="78" x2="342" y2="78" stroke="var(--hub-accent, #60a5fa)" stroke-width="2" marker-end="url(#p1-arr)"/>
  <text x="300" y="67" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="11.5" font-weight="600">quotient map</text>
  <rect x="352" y="18" width="228" height="120" rx="12" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="466" y="42" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11.5" font-weight="600">Quotient World (X / ~)</text>
  <circle cx="422" cy="88" r="26" fill="var(--hub-surface-alt, #202636)" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.8"/>
  <text x="422" y="93" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">1/2</text>
  <circle cx="510" cy="88" r="26" fill="var(--hub-surface-alt, #202636)" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.8"/>
  <text x="510" y="93" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">1/3</text>
</svg>

What breaks if you skip checking reflexivity and assume symmetry plus transitivity give it for free? Look at $xy > 0$ on $\mathbb{R}$: it is symmetric and transitive, yet $0$ relates to nothing, not even itself.

Watch for quotients whenever later papers glue edges into a torus or declare two functions "equal" when they differ only on a negligible set.

---

## Sizes of Infinity and Cantor's Diagonal Move

Infinite sets cannot be counted to the end, so mathematicians compare size using **bijections**—exact one-to-one pairings with no leftovers. A set is **countable** if you can line up all its elements in a single numbered list.

Surprisingly, both $\mathbb{Z}$ and $\mathbb{Q}$ are countable because you can interleave signs or walk diagonal grids of fractions without missing any. Yet Georg Cantor proved that no numbered list can ever contain all real numbers in $(0, 1)$.

- **How the argument works**: Assume a complete list $r_1, r_2, r_3, \dots$ exists. Construct a new decimal $x$ whose $k$-th digit disagrees with the $k$-th digit of $r_k$, choosing only from $\{4, 5\}$ to dodge duplicate names like $0.4999\dots = 0.5000\dots$.
- **Why it beats every list**: That rebel number $x$ lies inside $(0, 1)$ yet differs from row $r_k$ in position $k$ for every $k$, contradicting completeness.
- **Bigger picture**: Stripping away decimals turns the exact same move into the power-set proof ($|A| < |\mathcal{P}(A)|$). There is no largest infinity.

> **Try it:** Test the diagonal game and the $.999\dots$ trap directly inside [01-cantor-diagonal-explorer.html](../visualizers/01-cantor-diagonal-explorer.html).

---

## Ordered Fields and Closing the Holes in $\mathbb{Q}$

The rational numbers $\mathbb{Q}$ obey every familiar rule of addition, multiplication, and inequalities—they form an **ordered field**. Yet $\mathbb{Q}$ is riddled with pinholes: the set $\{ q \in \mathbb{Q} : q^2 < 2 \}$ climbs closer and closer to $\sqrt{2}$ without ever landing on a rational ceiling.

To seal every hole at once, real analysis adds a single axiom: **Completeness**. Every non-empty set $S \subseteq \mathbb{R}$ that is bounded above has a **supremum** ($\sup S$), meaning a *least* upper bound inside $\mathbb{R}$.

> **In symbols:**
> $$M = \sup S \iff \big(\forall s \in S,\ s \le M\big) \;\text{ and }\; \big(\forall \epsilon > 0,\ \exists s \in S \text{ with } M - \epsilon < s\big)$$
> *Read aloud: "$M$ sits at or above all of $S$, and nudging down by any tiny $\epsilon$ drops you strictly below at least one point of $S$."*

<svg viewBox="0 0 600 135" role="img" aria-label="Number line showing rational set q squared less than 2 stopping at a missing hole in Q versus a solid supremum in R">
  <line x1="40" y1="74" x2="560" y2="74" stroke="var(--hub-border, #2a3142)" stroke-width="2"/>
  <line x1="70" y1="74" x2="345" y2="74" stroke="var(--hub-accent, #60a5fa)" stroke-width="5"/>
  <circle cx="350" cy="74" r="7" fill="var(--hub-surface, #181c26)" stroke="var(--hub-accent, #60a5fa)" stroke-width="2.5"/>
  <text x="200" y="54" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="12" font-weight="600">S = { q : q² &lt; 2 }</text>
  <line x1="350" y1="30" x2="350" y2="62" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.6" stroke-dasharray="3 3"/>
  <text x="350" y="23" text-anchor="middle" fill="currentColor" font-size="12" font-weight="700">sup S = √2</text>
  <text x="350" y="102" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">Missing hole in Q  ·  Guaranteed point in R</text>
  <text x="485" y="54" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11.5">upper bounds</text>
  <line x1="358" y1="62" x2="545" y2="62" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.4"/>
</svg>

Notice the subtle difference between **maximum** and **supremum**: for the open interval $(0, 1)$, $\sup (0, 1) = 1$ exists even though $1$ is not inside $(0, 1)$, so no maximum exists. Whenever an author writes "let $\alpha = \sup S$", check immediately that $S$ is **non-empty** and **bounded above**.

From Completeness fall two everyday workhorses you will see everywhere in papers:

- **Archimedean Property**: No real number is infinitely large; for any $\epsilon > 0$, some integer satisfies $1/n < \epsilon$.
- **Density of $\mathbb{Q}$**: Between any two distinct reals $a < b$, there sits a rational number. That is how countable samples approximate an uncountable line.
- **Nested Interval Theorem**: Shrinking closed bounded intervals $[a_n, b_n]$ always trap at least one shared point inside their intersection. Drop "closed" and test $(0, 1/n)$: every interval is non-empty, yet their intersection is empty!

If you remove the upper bound from a set—like $\mathbb{N}$—does a supremum exist inside $\mathbb{R}$? No, which is why authors must verify both hypotheses before calling $\sup$.

---

## Complex Numbers as Planar Arithmetic

Finally, $\mathbb{R}$ lacks a solution to $x^2 + 1 = 0$. Extending to **complex numbers** $\mathbb{C} = \{ a + bi : a, b \in \mathbb{R} \}$ loses total order ($<$ no longer makes sense), yet gains something far richer: multiplying complex numbers scales length and adds angles.

> **In symbols:**
> $$z = r e^{i\theta} = r(\cos\theta + i\sin\theta), \qquad z_1 z_2 = (r_1 r_2) e^{i(\theta_1 + \theta_2)}$$
> *Read aloud: "Write a point by its radius $r$ and angle $\theta$; multiplication stretches radii and rotates angles together."*

<svg viewBox="0 0 600 165" role="img" aria-label="Complex plane illustrating multiplication as stretching radius and adding angles">
  <line x1="70" y1="130" x2="520" y2="130" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <line x1="120" y1="145" x2="120" y2="20" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <line x1="120" y1="130" x2="265" y2="95" stroke="var(--hub-muted, #98a2b8)" stroke-width="2"/>
  <circle cx="265" cy="95" r="4.5" fill="var(--hub-muted, #98a2b8)"/>
  <text x="275" y="100" fill="currentColor" font-size="11.5">z₁ (r₁, θ₁)</text>
  <line x1="120" y1="130" x2="210" y2="38" stroke="var(--hub-accent, #60a5fa)" stroke-width="2.4"/>
  <circle cx="210" cy="38" r="5" fill="var(--hub-accent, #60a5fa)"/>
  <text x="222" y="38" fill="var(--hub-accent, #60a5fa)" font-size="12" font-weight="700">z₁ · z₂</text>
  <path d="M 185 114 A 67 67 0 0 0 166 83" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.6" stroke-dasharray="3 2"/>
  <text x="195" y="88" fill="var(--hub-accent, #60a5fa)" font-size="11">+θ₂</text>
  <rect x="335" y="34" width="240" height="72" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="455" y="61" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">Trade-off entering C:</text>
  <text x="455" y="83" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11.5">Lose ordering (&lt;) · Gain rotation &amp; roots</text>
</svg>

That polar view returns directly in Fourier waves, eigenvalues, and probability characteristic functions. Remember the single trade-off: distance $|z_1 - z_2|$ survives in $\mathbb{C}$ even after order disappears.

---

## Quick-Check & Lesson Recall

> **Try it:** Open the Math Practice Studio and run Quick-Check **`fp-01-phase-1-foundations`** (5 fast items testing quotient axioms, Cantor's trap, supremum vs. maximum, nested intervals, and polar multiplication).

> **Lesson Recall:** Equivalence relations (reflexive, symmetric, transitive) glue elements into quotient buckets. Bijections show $\mathbb{Q}$ is countable while Cantor's diagonal ($\{4, 5\}$) proves $(0, 1)$ is uncountable and $|A| < |\mathcal{P}(A)|$. Completeness gives every non-empty upper-bounded subset of $\mathbb{R}$ a supremum—driving Archimedean bounds, dense $\mathbb{Q}$, and closed nested intervals. In $\mathbb{C}$, order vanishes while multiplication stretches radii and adds angles.

Reading self-checks (answer mentally without peeking):

1. When a paper writes "let $M = \sup S$", what two facts must hold about $S$ for that line to be legal?
2. Which single property of nested intervals prevents $(0, 1/n)$ from having a shared point?
3. Why does Cantor's decimal proof refuse to use digits $0$ and $9$?
