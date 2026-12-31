# Phase 3 Briefing: Continuity & Single-Variable Calculus

Phase 3 replaces high-school slogans—"don't lift your pencil" and "slope of the tangent line"—with geometric models that survive untouched when you move to higher dimensions and infinite-dimensional spaces.

- **Previous**: [Phase 2: Sequences & Series](02-phase-2-sequences-and-series.md)
- **Next**: [Phase 4: Integration & Function Series](04-phase-4-integration-and-function-series.md)

---

## Open Sets, Closed Sets, and Preimage Continuity

Call a set **open** if every point inside it sits in a tiny breathing-room interval completely contained in the set. Call a set **closed** if its complement is open—equivalently, it contains all limits of its own convergent sequences, so no sequence can leak out through a missing boundary point.

Now think about continuity. Instead of asking where nearby inputs *go*, ask where a target neighborhood $V$ around $f(x_0)$ *came from* by pulling it backward as a **preimage** $f^{-1}(V)$.

> **In symbols:**
> $$\forall \epsilon > 0,\ \exists \delta > 0,\ |x - x_0| < \delta \implies |f(x) - f(x_0)| < \epsilon$$
> *Read aloud: "Every target tolerance band $V$ around $f(x_0)$ pulls back to contain some source neighborhood $U$ around $x_0$: $U \subseteq f^{-1}(V)$."*

<svg viewBox="0 0 600 155" role="img" aria-label="Continuous function pulling a target neighborhood V backward to contain a source neighborhood U around x0">
  <defs>
    <marker id="p3-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--hub-accent, #60a5fa)"/>
    </marker>
  </defs>
  <rect x="26" y="24" width="210" height="106" rx="14" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="131" y="45" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11.5">Domain</text>
  <circle cx="131" cy="84" r="32" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.18" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.6"/>
  <circle cx="131" cy="84" r="3.5" fill="currentColor"/>
  <text x="131" y="102" text-anchor="middle" fill="currentColor" font-size="11">x₀ ∈ U (radius δ)</text>

  <line x1="246" y1="66" x2="352" y2="66" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.5" marker-end="url(#p3-arr)"/>
  <text x="299" y="57" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">f sends U inside V</text>
  <line x1="352" y1="98" x2="246" y2="98" stroke="var(--hub-accent, #60a5fa)" stroke-width="2" marker-end="url(#p3-arr)"/>
  <text x="299" y="114" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="11" font-weight="600">pull back V → f⁻¹(V)</text>

  <rect x="364" y="24" width="210" height="106" rx="14" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="469" y="45" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11.5">Target Space</text>
  <circle cx="469" cy="84" r="32" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.18" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.6"/>
  <circle cx="469" cy="84" r="3.5" fill="currentColor"/>
  <text x="469" y="102" text-anchor="middle" fill="currentColor" font-size="11">f(x₀) ∈ V (radius ε)</text>
</svg>

Equivalently, a function is continuous on its whole domain exactly when **the preimage of every open set is open**. That phrasing survives unchanged in topology, manifolds, and (after swapping "open" for "measurable") random variables in probability.

---

## Global Guarantees: Connectedness and Compactness

Once a function is continuous, the *shape* of its domain forces powerful existence theorems without needing to solve a single equation explicitly:

- **Intermediate Value Theorem**: Continuous functions on an unbroken interval $[a, b]$ cannot skip values—if $f(a) < 0 < f(b)$, some root exists in between. Drop connectedness (for instance on $[0, 1] \cup [2, 3]$) and the value $0$ can be jumped cleanly.
- **Extreme Value Theorem**: Continuous functions on a **closed and bounded** interval $[a, b]$ must attain a genuine maximum and minimum. Why? Take a maximizing sequence, apply Bolzano–Weierstrass (bounded gives a convergent subsequence), use closedness (the limit stays inside $[a, b]$), and use continuity ($f(x_n) \to f(x^*)$).

Drop either hypothesis and the peak vanishes: $f(x) = x$ on $(0, 1)$ lacks closedness, while $f(x) = x$ on $[0, \infty)$ lacks boundedness.

---

## One Quantifier Swap: Uniform Continuity

Look closely at the difference between saying a function is continuous everywhere versus **uniformly continuous**. It is a single swap of $\forall x$ and $\exists \delta$—and it makes integration possible in Phase 4.

- **Pointwise continuity**: For each point $x$ and each $\epsilon > 0$, you get a $\delta(x, \epsilon)$ tailored to that spot. On $f(x) = 1/x$ over $(0, 1)$, as $x$ gets closer to $0$, the curve turns steeper and $\delta$ collapses toward $0$.
- **Uniform continuity**: One single $\delta(\epsilon)$ works simultaneously across the *entire* domain. No region is allowed to become arbitrarily steep.

<svg viewBox="0 0 600 155" role="img" aria-label="Graph of 1 over x on (0,1) showing that the same vertical epsilon band forces shrinking horizontal delta widths near zero">
  <line x1="65" y1="130" x2="555" y2="130" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <line x1="65" y1="18" x2="65" y2="130" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <path d="M 92 22 Q 112 90 190 105 T 535 122" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="2.4"/>
  <rect x="86" y="34" width="16" height="22" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.22" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2"/>
  <text x="115" y="48" fill="currentColor" font-size="11">tiny δ near 0</text>
  <rect x="330" y="106" width="90" height="22" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.22" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2"/>
  <text x="375" y="99" text-anchor="middle" fill="currentColor" font-size="11">wide δ where flat</text>
  <text x="530" y="34" text-anchor="end" fill="var(--hub-muted, #98a2b8)" font-size="11.5">Same ε height → no shared δ on (0, 1)</text>
</svg>

When can an author upgrade "continuous" to "uniformly continuous" for free? **Heine–Cantor Theorem**: every continuous function on a **closed and bounded** interval $[a, b]$ is automatically uniformly continuous. Watch for authors checking compactness before claiming uniform bounds.

---

## Derivative as Best Local Linear Map

Forget thinking of $f'(x_0)$ primarily as a geometric tilt. The forward-compatible definition says: **$f$ is differentiable at $x_0$ if zooming in makes the change behave like a linear map $L(h)$ plus negligible higher-order error**.

> **In symbols:**
> $$f(x_0 + h) - f(x_0) = L(h) + o(|h|), \qquad \text{where } \lim_{h \to 0} \frac{o(|h|)}{|h|} = 0$$
> *Read aloud: "Near $x_0$, the curve's step equals a linear map $L(h)$ plus a remainder that shrinks faster than $|h|$ itself."*

In 1D, every linear map $\mathbb{R} \to \mathbb{R}$ is just multiplication by one number, so $L(h) = f'(x_0) \cdot h$. In higher dimensions, that exact same equation stays intact—$L$ simply becomes a matrix!

<svg viewBox="0 0 600 145" role="img" aria-label="Curved function approximated near x0 by linear map L(h) with shrinking little-o remainder">
  <path d="M 85 112 Q 250 100 500 26" fill="none" stroke="currentColor" stroke-width="2.2"/>
  <line x1="120" y1="115" x2="470" y2="54" stroke="var(--hub-accent, #60a5fa)" stroke-width="2.2"/>
  <circle cx="265" cy="90" r="4.5" fill="var(--hub-accent, #60a5fa)"/>
  <line x1="400" y1="66" x2="400" y2="53" stroke="var(--hub-muted, #98a2b8)" stroke-width="2"/>
  <text x="410" y="63" fill="var(--hub-muted, #98a2b8)" font-size="11.5">error o(|h|)</text>
  <text x="265" y="109" text-anchor="middle" fill="currentColor" font-size="11.5">x₀</text>
  <text x="345" y="92" fill="var(--hub-accent, #60a5fa)" font-size="11.5" font-weight="600">linear map L(h)</text>
  <text x="498" y="21" text-anchor="end" fill="currentColor" font-size="11.5">f(x₀ + h)</text>
</svg>

Notice what flows straight out of this local picture:

- **Mean Value Theorem**: Between any two points on a smooth curve, some interior spot has a linear approximation matching the overall average jump—connecting global differences directly to local derivatives.
- **Taylor's Theorem**: When a linear map is not sharp enough, adding quadratic and higher polynomial terms controls the remainder explicitly using higher derivatives.

---

## Quick-Check & Lesson Recall

> **Try it:** Open Quick-Check **`fp-03-phase-3-continuity-calculus`** in the Math Practice Studio (5 items on open preimages, IVT/EVT counterexamples, pointwise vs. uniform $\delta$, and local linear approximation).

> **Lesson Recall:** Continuous means preimages of open sets stay open ($U \subseteq f^{-1}(V)$). Connected domains force IVT; closed + bounded domains force EVT and upgrade continuity to uniform continuity (Heine–Cantor: one $\delta$ works everywhere, unlike $1/x$ on $(0, 1)$). Differentiability means $f(x_0+h)-f(x_0) = L(h) + o(|h|)$—a local linear map whose 1D scalar is $f'(x_0)$, scaled by MVT and Taylor remainders.

Reading self-checks:

1. In the quantifier difference between pointwise and uniform continuity, which dependency disappears?
2. Why does $f(x) = x$ fail to attain a maximum on $(0, 1)$, and which hypothesis of EVT is missing?
3. Rewrite the 1D derivative equation so it still works when inputs are vectors instead of real numbers.
