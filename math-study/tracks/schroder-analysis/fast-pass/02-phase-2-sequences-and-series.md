# Phase 2 Briefing: Sequences, Envelopes & Infinite Series

Calculus talks casually about "getting closer and closer." Phase 2 turns that intuition into a precision trap that works even when a sequence wobbles wildly—or when you have no formula for the limit at all.

- **Previous**: [Phase 1: Foundations & Completeness](01-phase-1-foundations-and-completeness.md)
- **Next**: [Phase 3: Continuity & 1D Calculus](03-phase-3-continuity-and-1d-calculus.md)

---

## Sequence Convergence as an $\epsilon$-Tube Game

Saying a sequence $(a_n)$ converges to $L$ is not saying each step moves closer to $L$. It is saying that **no matter how narrow a horizontal band you draw around $L$, the tail eventually stays inside it forever**.

> **In symbols:**
> $$\lim_{n \to \infty} a_n = L \iff \forall \epsilon > 0,\ \exists N \in \mathbb{N},\ \forall n \ge N,\ |a_n - L| < \epsilon$$
> *Read aloud: "You pick any tolerance $\epsilon > 0$; I respond with a cutoff index $N$; past $N$, every term sits within $\epsilon$ of $L$."*

<svg viewBox="0 0 600 155" role="img" aria-label="Sequence oscillating wildly at first then entering and staying inside an epsilon tube around L after cutoff N">
  <rect x="260" y="50" width="315" height="52" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.14"/>
  <line x1="35" y1="76" x2="575" y2="76" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.6" stroke-dasharray="5 3"/>
  <line x1="260" y1="50" x2="575" y2="50" stroke="var(--hub-accent, #60a5fa)" stroke-width="1"/>
  <line x1="260" y1="102" x2="575" y2="102" stroke="var(--hub-accent, #60a5fa)" stroke-width="1"/>
  <line x1="260" y1="22" x2="260" y2="132" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.4" stroke-dasharray="3 3"/>
  <text x="260" y="144" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11.5">cutoff N</text>
  <text x="562" y="45" text-anchor="end" fill="var(--hub-accent, #60a5fa)" font-size="11">L + ε</text>
  <text x="562" y="114" text-anchor="end" fill="var(--hub-accent, #60a5fa)" font-size="11">L − ε</text>
  <text x="48" y="70" fill="currentColor" font-size="11.5" font-weight="600">L</text>
  <circle cx="70" cy="28" r="4" fill="currentColor"/>
  <circle cx="110" cy="126" r="4" fill="currentColor"/>
  <circle cx="150" cy="40" r="4" fill="currentColor"/>
  <circle cx="195" cy="116" r="4" fill="currentColor"/>
  <circle cx="235" cy="36" r="4" fill="currentColor"/>
  <circle cx="285" cy="90" r="4" fill="var(--hub-accent, #60a5fa)"/>
  <circle cx="325" cy="64" r="4" fill="var(--hub-accent, #60a5fa)"/>
  <circle cx="365" cy="84" r="4" fill="var(--hub-accent, #60a5fa)"/>
  <circle cx="405" cy="70" r="4" fill="var(--hub-accent, #60a5fa)"/>
  <circle cx="445" cy="80" r="4" fill="var(--hub-accent, #60a5fa)"/>
  <circle cx="485" cy="74" r="4" fill="var(--hub-accent, #60a5fa)"/>
  <circle cx="525" cy="77" r="4" fill="var(--hub-accent, #60a5fa)"/>
</svg>

When reading a proof, remember that **the first billion terms never affect convergence**—only the tail past $N$ matters. Notice also that limits respect addition, multiplication, and squeezing, so authors routinely sandwich a messy expression between two simpler sequences heading to the same target.

---

## Existence Without a Formula: Monotone Limits & Subsequences

Often you know a process builds up steadily—like compound interest $(1 + 1/n)^n$ approaching $e$—without knowing the exact value it approaches. That is where completeness from Phase 1 enters analysis directly.

- **Monotone Convergence Theorem**: If a sequence only increases (or only decreases) **and** stays bounded, it *must* converge—its limit is literally $\sup \{a_n\}$. Drop boundedness and $a_n = n$ climbs straight to $+\infty$.
- **Bolzano–Weierstrass Theorem**: Every **bounded** sequence in $\mathbb{R}$ contains a convergent subsequence. Even if the full sequence bounces forever like $(-1)^n$, you can cherry-pick a subsequence that settles down.

Read Bolzano–Weierstrass as an *anti-escape guarantee*: trapped inside a bounded box with infinite steps, points must pile up somewhere. Drop boundedness and $a_n = n$ escapes with zero convergent subsequences.

---

## Shrinking Outer Envelopes: $\limsup$ and $\liminf$

When a sequence refuses to converge, authors still measure its eventual ceiling and floor using **limit superior** ($\limsup$) and **limit inferior** ($\liminf$). For each tail starting at index $n$, record the highest value ($\sup_{k \ge n} a_k$) and lowest value ($\inf_{k \ge n} a_k$), then let $n$ slide forward.

Because shrinking the tail can only trim extremes away, the upper envelope drops monotonically while the lower envelope rises monotonically.

> **In symbols:**
> $$\limsup_{n \to \infty} a_n = \lim_{n \to \infty} \Big(\sup_{k \ge n} a_k\Big), \qquad \liminf_{n \to \infty} a_n = \lim_{n \to \infty} \Big(\inf_{k \ge n} a_k\Big)$$
> *Read aloud: "Watch the highest and lowest peaks left in the tail; as $n$ advances, they pinch toward the largest and smallest cluster points."*

<svg viewBox="0 0 600 155" role="img" aria-label="Oscillating sequence bounded by falling sup tail curve and rising inf tail curve">
  <line x1="40" y1="78" x2="565" y2="78" stroke="var(--hub-border, #2a3142)" stroke-width="1.2" stroke-dasharray="4 3"/>
  <polyline points="60,24 140,28 220,35 300,39 380,41 460,42 545,42" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="2.2"/>
  <polyline points="60,132 140,127 220,121 300,117 380,114 460,113 545,113" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="2.2"/>
  <text x="548" y="37" text-anchor="end" fill="var(--hub-accent, #60a5fa)" font-size="11.5" font-weight="600">limsup</text>
  <text x="548" y="128" text-anchor="end" fill="var(--hub-accent, #60a5fa)" font-size="11.5" font-weight="600">liminf</text>
  <polyline points="60,24 95,132 135,34 175,121 215,39 255,117 295,41 335,114 375,42 415,113 455,42 495,113 535,42" fill="none" stroke="currentColor" stroke-width="1.3" stroke-opacity="0.7"/>
</svg>

What happens in the special case where $\limsup a_n$ and $\liminf a_n$ squeeze to the exact same finite number $L$? The sequence is trapped between two envelopes converging to $L$, so $\lim a_n = L$. That gives authors a way to prove convergence even when comparing upper and lower bounds separately.

---

## Cauchy Sequences: Completeness Without Knowing the Target

Sometimes you cannot guess $L$ beforehand, and in complex numbers or function spaces you no longer have an order ($<$) for monotone limits. A **Cauchy sequence** solves both problems at once by insisting that *terms bunch tightly relative to one another*, never mentioning $L$.

> **In symbols:**
> $$\forall \epsilon > 0,\ \exists N \in \mathbb{N},\ \forall m, n \ge N,\ |a_m - a_n| < \epsilon$$
> *Read aloud: "Past index $N$, any two terms in the tail—no matter how far apart in index—sit within $\epsilon$ of each other."*

A **warning trap** shows up frequently in exams and papers: requiring only consecutive terms $|a_{n+1} - a_n| \to 0$ is *not* enough! Look at the harmonic partial sums $H_n = 1 + \frac{1}{2} + \dots + \frac{1}{n}$: adjacent jumps shrink to $0$, yet $H_{2n} - H_n \ge \frac{1}{2}$ forever, so the sequence diverges to $+\infty$.

In $\mathbb{R}$, **Cauchy $\iff$ Convergent**. That exact equivalence becomes the portable definition of completeness for every space in Phase 5 and Phase 8.

---

## Infinite Series and Why Order Can Change a Sum

An infinite series $\sum a_k$ is simply the sequence of its partial sums $S_n = \sum_{k=1}^n a_k$. Its most important reading distinction separates two strengths of convergence:

- **Absolute convergence** ($\sum |a_k| < \infty$): The total *size* of steps is finite. You can reorder the terms arbitrarily and always land on the exact same sum.
- **Conditional convergence** ($\sum a_k$ converges, yet $\sum |a_k| = \infty$): Cancellation between positive and negative terms is doing the saving—like $1 - \frac{1}{2} + \frac{1}{3} - \frac{1}{4} + \dots = \ln 2$.

Riemann's Rearrangement Theorem delivers the shock: if a series converges only conditionally, reordering its terms can make it sum to *any real number you choose*—or diverge completely. Whenever an author swaps the order of terms inside an infinite sum, look straight for the phrase **"converges absolutely."**

---

## Quick-Check & Lesson Recall

> **Try it:** Run Quick-Check **`fp-02-phase-2-sequences-series`** in the Math Practice Studio (5 quick items on $\epsilon$-$N$ logic, Cauchy traps, $\limsup/\liminf$, and conditional rearrangements).

> **Lesson Recall:** Convergence traps the tail inside every $\epsilon$-tube around $L$. Monotone + bounded forces a limit; bounded alone still yields a convergent subsequence (Bolzano–Weierstrass). $\limsup$ and $\liminf$ track shrinking tail ceilings/floors and agree iff the limit exists. Cauchy asks all tail pairs $|a_m - a_n| < \epsilon$ (not merely consecutive gaps like harmonic sums). Conditional series change sum when reordered; absolute convergence locks the sum.

Reading self-checks:

1. Give one sequence where consecutive differences shrink to $0$ yet the sequence still diverges.
2. What two hypotheses let an author invoke Bolzano–Weierstrass to extract a convergent subsequence?
3. When you read a proof that rearranges an infinite sum, what stronger property justifies keeping the same value?
