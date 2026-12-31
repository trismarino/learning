# Phase 4 Briefing: Integration, Function Limits & Wave Decomposition

In elementary calculus, people swap limits with integrals, derivatives, and infinite sums almost automatically. Phase 4 explains when those swaps hold—and shows the vivid ways they fail when you rush past the hypotheses.

- **Previous**: [Phase 3: Continuity & 1D Calculus](03-phase-3-continuity-and-1d-calculus.md)
- **Next**: [Phase 5: Metric & Topological Spaces](05-phase-5-metric-and-topological-spaces.md)

---

## Trapping Area with Darboux and Riemann Sums

To define the area under a bounded function $f$ on $[a, b]$, slice the input interval into subintervals. Inside each slice, build a short rectangle using the lowest value ($L$) and a tall rectangle using the highest value ($U$).

A function is **Riemann integrable** if refining the partition squeezes the gap $U - L$ down to $0$.

> **In symbols:**
> $$\forall \epsilon > 0,\ \exists \text{ partition } P,\ U(f, P) - L(f, P) < \epsilon$$
> *Read aloud: "You can trap the true area between an upper staircase and a lower staircase whose total shaded discrepancy is less than $\epsilon$."*

<svg viewBox="0 0 600 148" role="img" aria-label="Upper and lower Darboux rectangles trapping a curve across vertical input slices">
  <line x1="45" y1="126" x2="555" y2="126" stroke="var(--hub-border, #2a3142)" stroke-width="1.6"/>
  <rect x="85" y="76" width="90" height="50" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.16" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2"/>
  <rect x="175" y="54" width="90" height="72" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.16" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2"/>
  <rect x="265" y="34" width="90" height="92" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.16" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2"/>
  <rect x="355" y="42" width="90" height="84" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.16" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2"/>
  <rect x="445" y="60" width="80" height="66" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.16" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2"/>
  <path d="M 85 96 Q 210 70 310 38 T 525 84" fill="none" stroke="currentColor" stroke-width="2.4"/>
  <text x="530" y="36" text-anchor="end" fill="var(--hub-muted, #98a2b8)" font-size="11.5">Riemann slices the x-axis vertically</text>
</svg>

Notice what breaks Riemann integration: Dirichlet's function ($1$ on rationals, $0$ on irrationals) hits both $0$ and $1$ inside *every* tiny interval, so $U = 1$ and $L = 0$ forever—the gap never closes. Meanwhile, the **Fundamental Theorem of Calculus** links the integral to derivatives by showing that summing tiny local changes recovers only the boundary values $F(b) - F(a)$.

---

## Pointwise vs. Uniform Convergence (When Limit Swaps Break)

Consider a *sequence of functions* $f_1, f_2, f_3, \dots$ heading toward a limit $f$. Two radically different notions of convergence govern what survives in the limit:

- **Pointwise convergence**: Freeze each individual input $x$ and check whether the numbers $f_n(x) \to f(x)$. Different inputs can converge at wildly different speeds.
- **Uniform convergence**: Force the *entire graph* of $f_n$ to fit inside a single $\epsilon$-ribbon around $f$ at once: $\sup_x |f_n(x) - f(x)| < \epsilon$.

<svg viewBox="0 0 600 155" role="img" aria-label="Comparison of uniform convergence inside an epsilon ribbon versus a pointwise escaping spike preserving unit area">
  <rect x="24" y="24" width="256" height="106" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="152" y="45" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="11.5" font-weight="700">Uniform Tube</text>
  <rect x="44" y="64" width="216" height="32" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.16"/>
  <line x1="44" y1="80" x2="260" y2="80" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.4" stroke-dasharray="4 3"/>
  <path d="M 44 84 Q 100 68 152 80 T 260 76" fill="none" stroke="currentColor" stroke-width="2"/>
  <text x="152" y="116" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">Whole curve trapped inside ±ε</text>

  <rect x="320" y="24" width="256" height="106" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="448" y="45" text-anchor="middle" fill="currentColor" font-size="11.5" font-weight="700">Pointwise Escaping Spike</text>
  <line x1="340" y1="100" x2="556" y2="100" stroke="var(--hub-border, #2a3142)" stroke-width="1.4"/>
  <polyline points="340,100 364,100 376,48 388,100 556,100" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="2.2"/>
  <text x="448" y="118" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">Spike narrows → 0 at each x, area stays 1</text>
</svg>

Look at what fails when convergence is merely pointwise:

- Continuous functions like $f_n(x) = x^n$ on $[0, 1]$ converge pointwise to a broken jump function ($0$ on $[0, 1)$ and $1$ at $1$).
- A narrow triangular bump of height $n$ and width $2/n$ converges pointwise to $0$ everywhere, yet its integral stays equal to $1$ forever—so $\lim \int f_n \neq \int \lim f_n$.

**Uniform convergence** prevents both disasters: it preserves continuity and allows $\lim$ to pass straight inside $\int$ on bounded intervals. For derivatives, however, you need *uniform convergence of the derivatives* $f_n'$, not merely $f_n$.

---

## Series of Functions, Power Series, and Fourier Waves

How do authors verify uniform convergence quickly without wrestling with $\sup_x$ every time? **Weierstrass M-Test**: bound each term's worst-case height by a plain number $|f_k(x)| \le M_k$; if $\sum M_k < \infty$, the function series converges uniformly everywhere.

Two flagship families of function series drive nearly all of applied math and physics:

- **Power series** ($\sum c_n (x - x_0)^n$): Behave like infinitely long polynomials. Inside their radius of convergence $R$, they converge uniformly on every smaller closed patch, so you can differentiate and integrate them term by term safely.
- **Fourier series** ($\sum c_n e^{inx}$ or sines and cosines): Treat an entire periodic function as a vector built from mutually perpendicular wave directions. Computing each coefficient is an inner-product projection measuring how much of frequency $n$ sits inside the signal.

> **In symbols:**
> $$\langle f, g \rangle = \frac{1}{2\pi} \int_{-\pi}^{\pi} f(x)\,\overline{g(x)}\,dx$$
> *Read aloud: "Multiply two signals together and average over one period; zero means the two waves are geometrically perpendicular."*

<svg viewBox="0 0 600 130" role="img" aria-label="Composite wave decomposed as a sum of fundamental sine wave and higher harmonic wave">
  <rect x="20" y="24" width="160" height="82" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.4"/>
  <path d="M 38 65 Q 68 25 100 65 T 162 65" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="2.2"/>
  <text x="100" y="96" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">fundamental</text>

  <text x="200" y="70" text-anchor="middle" fill="currentColor" font-size="18" font-weight="700">+</text>

  <rect x="220" y="24" width="160" height="82" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.4"/>
  <path d="M 238 65 Q 248 38 258 65 T 278 65 T 298 65 T 318 65 T 338 65 T 358 65" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="2"/>
  <text x="300" y="96" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">3rd harmonic</text>

  <text x="400" y="70" text-anchor="middle" fill="currentColor" font-size="18" font-weight="700">=</text>

  <rect x="420" y="24" width="160" height="82" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.5"/>
  <path d="M 438 65 C 446 38 456 44 468 42 C 480 44 490 38 500 65 C 510 92 520 86 532 88 C 544 86 554 92 562 65" fill="none" stroke="currentColor" stroke-width="2.2"/>
  <text x="500" y="96" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">square-ish signal</text>
</svg>

Pause on that insight: once an integral acts as an inner product, **functions stop being mere graphs and become infinite-dimensional vectors**. That exact shift opens Phase 5 and Phase 8.

---

## Quick-Check & Lesson Recall

> **Try it:** Run Quick-Check **`fp-04-phase-4-integration-series`** in the Math Practice Studio (5 quick items on Darboux failure, pointwise vs. uniform swaps, M-test, and Fourier orthogonality).

> **Lesson Recall:** Riemann traps area between upper and lower vertical slices ($U - L < \epsilon$), failing on wildly jumping sets like Dirichlet's function. Pointwise limits can break continuity ($x^n$) and integrals (escaping spike); uniform convergence keeps the whole curve inside one $\epsilon$-tube and rescues continuity and integrals (with $f_n'$ uniform for derivatives). M-test bounds terms by $\sum M_k < \infty$; power series differentiate freely inside radius $R$; Fourier series project signals onto perpendicular waves.

Reading self-checks:

1. Why does uniform convergence of $f_n \to f$ let you pull $\lim$ inside $\int_a^b$, whereas pointwise convergence does not?
2. To differentiate a limit of functions ($\frac{d}{dx} \lim f_n = \lim f_n'$), is uniform convergence of $f_n$ enough?
3. What geometric operation computes a Fourier coefficient in the space of periodic functions?
