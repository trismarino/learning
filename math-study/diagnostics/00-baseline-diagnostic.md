# Baseline Diagnostic 0: Prerequisite & Mental-Model Check

**Estimated Time**: 15–20 minutes  
**Purpose**: This is **not** a test or a grade—it is a calibration scan to seed `knowledge-map/concepts.json`. The goal is to find *exact* spots where something is solid, rusty, or split (e.g., *"I can read quantifiers fine, but negating nested ones trips me up"*), so we never waste time re-teaching what you remember and never hit hidden prerequisite walls later.

**How to Answer**:
- Do this closed-book—no looking things up! Knowing what feels blank or fuzzy *is* the useful signal.
- Reply with your self-ratings (`Confident` / `Fuzzy` / `Blank`) and your brief answers (or where you got stuck). Rough thoughts and partial attempts are encouraged!

---

## Cluster 1: Logic, Quantifiers & Proof Reading (`PR-01` – `PR-04`)

### Quick Self-Rating
| Concept | Self-Rating (`Confident` / `Fuzzy` / `Blank`) | Notes (Optional) |
| :--- | :--- | :--- |
| `PR-01`: Implications ($P \implies Q$) & Contrapositive | | |
| `PR-02`: Quantifiers ($\forall, \exists$) & Negating them | | |
| `PR-03`: Direct vs. Contrapositive vs. Contradiction proofs | | |
| `PR-04`: Mathematical Induction | | |

### Bite-Sized Prompts
1. **Negate this sentence cleanly in symbols or plain English** (without just putting "It is not true that..." in front):
   $$\forall \epsilon > 0,\ \exists N \in \mathbb{N},\ \forall n \ge N,\ |x_n - L| < \epsilon.$$
2. **Spot the bug**: Suppose someone wants to prove *"If $n^2$ is even, then $n$ is even."* They write: *"Assume $n$ is even, so $n = 2k$. Then $n^2 = 4k^2 = 2(2k^2)$, which is even. Done."* What logical mistake did they make, and how would you set up the first line of a valid proof?

---

## Cluster 2: Sets, Functions & Preimages (`PR-05` – `PR-06`)

### Quick Self-Rating
| Concept | Self-Rating (`Confident` / `Fuzzy` / `Blank`) | Notes (Optional) |
| :--- | :--- | :--- |
| `PR-05`: Set operations & proving $A = B$ by double inclusion | | |
| `PR-06`: Injective, surjective, images $f(A)$ & preimages $f^{-1}(B)$ | | |

### Bite-Sized Prompts
1. Let $f : \mathbb{R} \to \mathbb{R}$ be $f(x) = x^2$. What is the **preimage** $f^{-1}([1, 4])$ as a subset of $\mathbb{R}$? (Note: $f$ is not invertible—that's intentional!)
2. Suppose $A, B$ are subsets of the domain of $g : X \to Y$. Without proving it rigorously unless you want to, which one is *always* true, and which one can fail?
   - (a) $g(A \cap B) = g(A) \cap g(B)$
   - (b) $g^{-1}(U \cap V) = g^{-1}(U) \cap g^{-1}(V)$

---

## Cluster 3: Real Inequalities, Absolute Value & Bounds (`PR-07` + Preview of `AN-1.4`)

### Quick Self-Rating
| Concept | Self-Rating (`Confident` / `Fuzzy` / `Blank`) | Notes (Optional) |
| :--- | :--- | :--- |
| `PR-07`: Absolute value intervals $|x - a| < r$ & Triangle Inequality | | |
| `AN-1.4` *(Preview)*: Upper bounds, $\sup S$, $\inf S$, $\max S$ | | |

### Bite-Sized Prompts
1. Rewrite the inequality $|x - 3| < 0.5$ as an open interval $(a, b)$, and suppose you know $|x - y| < \frac{\epsilon}{2}$ and $|y - z| < \frac{\epsilon}{2}$. What can you conclude about $|x - z|$, and why?
2. Let $S = \left\{ 1 - \frac{1}{n} : n \in \mathbb{N},\ n \ge 1 \right\}$. Does $S$ have a maximum element? What are $\sup S$ and $\inf S$?

---

## Cluster 4: Calculus 2 Recall (`PR-08` – `PR-10`)

### Quick Self-Rating
| Concept | Self-Rating (`Confident` / `Fuzzy` / `Blank`) | Notes (Optional) |
| :--- | :--- | :--- |
| `PR-08`: Limits, derivatives & chain rule | | |
| `PR-09`: Definite integrals & Fundamental Theorem of Calculus | | |
| `PR-10`: Infinite series (geometric, $p$-series) & Taylor polynomials | | |

### Bite-Sized Prompts
1. **Intuition check**: In your own words, what is $\frac{d}{dx} \int_0^x \cos(t^2)\,dt$—and *why* doesn't it matter that $\cos(t^2)$ has no elementary antiderivative?
2. Which of these two series converges, and why?
   - $\sum_{n=1}^{\infty} \frac{1}{n}$
   - $\sum_{n=1}^{\infty} \frac{1}{2^n}$

---

## Cluster 5: Linear Algebra Recall (`PR-11` – `PR-12`)

### Quick Self-Rating
| Concept | Self-Rating (`Confident` / `Fuzzy` / `Blank`) | Notes (Optional) |
| :--- | :--- | :--- |
| `PR-11`: Vector spaces, linear independence, basis & linear maps | | |
| `PR-12`: Dot product, Euclidean norm $\|v\|$, matrices & determinants | | |

### Bite-Sized Prompts
1. What are the two defining algebraic rules that make a function $T : V \to W$ a **linear map**?
2. For vectors $u = (1, 2)$ and $v = (3, -1)$ in $\mathbb{R}^2$, compute the dot product $u \cdot v$ and the Euclidean norm $\|u\|$. Geometrically, what does the determinant $\det(A)$ of a $2 \times 2$ matrix $A$ tell you about what $A$ does to a unit square?

---

## Scoring & Concept-Mapping Guide (For Post-Diagnostic Calibration)

Once you share your answers, we will save a dated report in `diagnostics/results/` and update `knowledge-map/concepts.json`:
- **`solid` (conf 4–5)**: Clear intuition + correct answer without hesitation.
- **`rusty` (conf 2–3)**: Right general idea, minor slip or forgotten terminology $\to$ short warm-up / bridge note.
- **`gap` (conf 0–1)**: Blank or conceptual inversion $\to$ targeted bridge note before any dependent topic.
- **Candidate Split**: If half of a node is `solid` and the other half is `gap`/`rusty` (for example, `PR-06` where injectivity/surjectivity is `solid` while preimages are `gap`), we run `scripts/map_check.py --split` to isolate the exact missing piece without re-studying what you already know.
