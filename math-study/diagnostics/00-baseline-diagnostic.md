# Baseline Diagnostic 0: Interactive Prerequisite & Mental-Model Scan

**Estimated Time**: 15–20 minutes (one cluster at a time in chat)  
**Purpose**: This is **not** a test or a grade—it is a calibration scan to seed `knowledge-map/concepts.json`. Rather than asking you to guess what you remember via self-ratings, we'll go through short, concrete questions cluster by cluster so we can observe together what is solid, rusty, or worth splitting (e.g., *"reading quantifiers works, negating nested ones is rusty"*).

**How It Works**:
- Answer closed-book—no looking things up! Saying *"not sure"* or giving a rough half-remembered guess gives just as much useful signal as a polished answer.
- We cover 5 short clusters in chat, then write the calibration report to `diagnostics/results/` and seed `knowledge-map/concepts.json`.

---

## Cluster 1: Logic, Quantifiers, Proof Setup & Induction (`PR-01` – `PR-04`)

1. **Q1 (`PR-01`, `PR-03`) — Spot the bug**: Suppose someone wants to prove *"If $n^2$ is even, then $n$ is even."* They write: *"Assume $n$ is even, so $n = 2k$. Then $n^2 = 4k^2 = 2(2k^2)$, which is even. Done."*
   - What logical mistake did they make, and how would you set up the first line of a valid proof?
2. **Q2 (`PR-02`) — Reading vs. Negating Quantifiers**: Look at the statement:
   $$\forall \epsilon > 0,\ \exists N \in \mathbb{N},\ \forall n \ge N,\ |x_n - L| < \epsilon.$$
   - (a) What is this saying in plain English?
   - (b) How would you negate it cleanly (without just putting *"It is not true that..."* in front)?
3. **Q3 (`PR-04`) — Induction**: In a proof by mathematical induction for a statement $P(n)$ ($n \ge 1$), what are the two pieces you have to prove, and why do they guarantee $P(n)$ holds for all $n$?

---

## Cluster 2: Sets, Functions & Preimages (`PR-05` – `PR-06`)

4. **Q4 (`PR-05`) — Set Equality**: To prove two sets $A$ and $B$ are equal ($A = B$), what is the standard two-part proof structure?
5. **Q5 (`PR-06`) — Maps & Preimages**: Let $f : \mathbb{R} \to \mathbb{R}$ be $f(x) = x^2$.
   - (a) Is $f$ injective? Is $f$ surjective? Why or why not?
   - (b) What is the **preimage** $f^{-1}([1, 4])$ as a subset of $\mathbb{R}$? (Note: $f$ is not invertible—that's intentional!)
6. **Q6 (`PR-06`) — Images vs. Preimages Under Intersection**: For a general map $g : X \to Y$, which one is *always* true, and which one can fail?
   - (a) $g(A \cap B) = g(A) \cap g(B)$
   - (b) $g^{-1}(U \cap V) = g^{-1}(U) \cap g^{-1}(V)$

---

## Cluster 3: Real Inequalities, Absolute Value & Bounds (`PR-07` + Preview of `AN-1.4`)

7. **Q7 (`PR-07`) — Intervals & Triangle Inequality**:
   - Rewrite $|x - 3| < 0.5$ as an open interval $(a, b)$.
   - Suppose you know $|x - y| < \frac{\epsilon}{2}$ and $|y - z| < \frac{\epsilon}{2}$. What can you conclude about $|x - z|$, and why?
8. **Q8 (`AN-1.4` Preview) — Max vs. Supremum**: Let $S = \left\{ 1 - \frac{1}{n} : n \in \mathbb{N},\ n \ge 1 \right\}$. Does $S$ have a maximum element? What are $\sup S$ and $\inf S$?

---

## Cluster 4: Calculus 2 Recall (`PR-08` – `PR-10`)

9. **Q9 (`PR-08`) — Derivatives & Limits**:
   - What is $\frac{d}{dx}\sin(x^3)$?
   - What (if anything) does $\lim_{x \to 2} f(x) = 5$ require about $f(2)$?
10. **Q10 (`PR-09`) — Fundamental Theorem of Calculus**: In your own words, what is $\frac{d}{dx} \int_0^x \cos(t^2)\,dt$—and *why* doesn't it matter that $\cos(t^2)$ has no elementary antiderivative?
11. **Q11 (`PR-10`) — Series & Taylor**:
    - Which of these two series converges, and why: $\sum_{n=1}^{\infty} \frac{1}{n}$ vs. $\sum_{n=1}^{\infty} \frac{1}{2^n}$?
    - Roughly, what is a Taylor polynomial trying to do near a point?

---

## Cluster 5: Linear Algebra Recall (`PR-11` – `PR-12`)

12. **Q12 (`PR-11`) — Linear Maps & Basis**:
    - What are the two defining algebraic rules that make a function $T : V \to W$ a **linear map**?
    - Roughly, what makes a set of vectors **linearly independent** / a **basis**?
13. **Q13 (`PR-12`) — Dot Product, Norm & Determinant**: For $u = (1, 2)$ and $v = (3, -1)$ in $\mathbb{R}^2$, compute the dot product $u \cdot v$ and the Euclidean norm $\|u\|$. Geometrically, what does $\det(A)$ of a $2 \times 2$ matrix $A$ tell you about what $A$ does to a unit square?

---

## Scoring & Concept-Mapping Guide (Inferred From Responses)

Once all 5 clusters are done, we save a dated report in `diagnostics/results/` and update `knowledge-map/concepts.json`:
- **`solid` (conf 4–5)**: Clear intuition + correct answer without hesitation.
- **`rusty` (conf 2–3)**: Right general idea, minor slip or forgotten terminology $\to$ short warm-up / bridge note.
- **`gap` (conf 0–1)**: Blank or conceptual inversion $\to$ targeted bridge note before any dependent topic.
- **Candidate Split**: If half of a node is `solid` and the other half is `gap`/`rusty` (for example, `PR-02a` reading quantifiers vs. `PR-02b` negating nested quantifiers, or `PR-06` injectivity/surjectivity vs. preimages), we run `scripts/map_check.py --split` to isolate the exact missing piece without re-studying what you already know.
