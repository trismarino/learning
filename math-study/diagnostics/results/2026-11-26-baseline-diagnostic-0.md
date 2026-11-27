# Baseline Diagnostic 0 — Calibration Report

- **Date**: 2026-11-26
- **Sources**:
  - Cluster 1 (`PR-01`–`PR-04`): Interactive chat responses
  - Clusters 2–5 (`PR-05`–`PR-12`, `AN-1.4` preview): [2026-11-26-201104-00-diagnostic-clusters-2-5.md](../../submissions/2026-11-26-201104-00-diagnostic-clusters-2-5.md)

---

## 1. Prerequisite Knowledge Map After Surgical Splits

| ID | Concept | Status | Conf | Evidence & Notes |
| :--- | :--- | :--- | :---: | :--- |
| `PR-01` | Propositional Logic, Implications & Contrapositive | `solid` | 4/5 | Spotted converse fallacy in Q1 immediately |
| `PR-02` | Quantifiers ($\forall / \exists$) & Negation | `solid` | 5/5 | Clear plain-English $\epsilon$-$N$ reading + exact quantifier negation (Q2) |
| `PR-03` | Core Proof Structures (Direct, Contrapositive, Contradiction) | `rusty` | 3/5 | Good direct-proof instinct; quick warm-up on reaching for contrapositive vs. contradiction |
| `PR-04` | Mathematical Induction & Well-Ordering | `solid` | 4/5 | Clean base case, inductive step, and domino intuition (Q3) |
| `PR-05` | Sets, Subsets, Set Operations & Double Inclusion | `solid` | 4/5 | Ordered double inclusion cleanly (Q4 caveat: block `d1` leaked `"Distractor:"` label; quick sanity check in Phase 1) |
| `PR-06a` | Injectivity & Surjectivity *(split from `PR-06`)* | `rusty` | 3/5 | Gave valid counterexamples for $x^2$, flagged `Concept` fuzzy, and Q5a had one-to-one/onto hint; needs quick un-hinted check |
| `PR-06b` | Preimages & Set-Map Identities *(split from `PR-06`)* | `gap` | 1/5 | Q5b placeholder leaked answer; Q6 placed $g^{-1}(U \cap V) = g^{-1}(U) \cap g^{-1}(V)$ in *Can Fail*. **Priority Phase 1 bridge** |
| `PR-07a` | Absolute-Value Intervals *(split from `PR-07`)* | `solid` | 4/5 | Nailed $|x - 3| < 0.5 \iff (2.5, 3.5)$ |
| `PR-07b` | Triangle Inequality & $\epsilon$-Splitting *(split from `PR-07`)* | `gap` | 1/5 | Flagged `Not sure` / `Recall` on Triangle Inequality and $\epsilon/2$ splitting. **Priority Phase 1 bridge** |
| `PR-08a` | Limit Intuition & Point Behavior *(split from `PR-08`)* | `solid` | 4/5 | Clear limit vs. $f(2)$ intuition; revisit why limit doesn't imply differentiability in Phase 3 |
| `PR-08b` | Derivative Rules & Chain Rule *(split from `PR-08`)* | `gap` | 1/5 | Chain rule blank; **deferred until Phase 3** |
| `PR-09` | Definite Integrals & Fundamental Theorem | `gap` | 1/5 | FTC blank; **deferred until Phase 4** |
| `PR-10a` | Basic Infinite Series Intuition *(split from `PR-10`)* | `solid` | 4/5 | Sorted all 4 series accurately with sharp harmonic vs. geometric grouping/tail intuition |
| `PR-10b` | Taylor Polynomials *(split from `PR-10`)* | `gap` | 1/5 | Taylor polynomials blank; **deferred until Phase 3/4** |
| `PR-11a` | Linear Map Axioms *(split from `PR-11`)* | `solid` | 4/5 | Caught bug at line 3 and proved $T(x)=x+1$ fails additivity and homogeneity |
| `PR-11b` | Span, Linear Independence & Basis *(split from `PR-11`)* | `gap` | 1/5 | Blank; **deferred until Phase 6** |
| `PR-12a` | Dot Product & Euclidean Norm *(split from `PR-12`)* | `rusty` | 3/5 | Dot product $u \cdot v = 1$ exact; minor arithmetic slip on $\|u\| = \sqrt{1^2+2^2} = \sqrt{5}$ (entered $\sqrt{13}$) |
| `PR-12b` | Matrices & Geometric Determinant *(split from `PR-12`)* | `gap` | 1/5 | Determinant blank; **deferred until Phase 6/7** |

### Preview Highlight (`AN-1.4`)
- **Q8 ($\sup / \inf$ vs. $\max$)**: Answered `No` max, $\sup S = 1$, $\inf S = 0$, with an accurate mini-proof (*"$S_{n+1} > S_n$ so for any element we can always find a greater one"*). Strong intuitive foundation heading into Phase 1!

---

## 2. Diagnostic Caveats & Studio UX Takeaways

1. **Spoiler Caveats**: Q4 labeled the distractor, Q5(a) included parenthetical glosses for injective/surjective, and Q5(b) leaked the answer in the placeholder. All three were fixed in [00-diagnostic-clusters-2-5.json](../../studio/sets/00-diagnostic-clusters-2-5.json), and `Zero-Spoiler Question Hygiene` was added to [LEARNER_PROFILE.md](../../../LEARNER_PROFILE.md).
2. **MathLive Highlight Visibility**: Fixed CSS highlight variables in [styles.css](../../studio/styles.css) so active expressions remain legible while typing.

---

## 3. Action Plan Before Phase 1

- **Immediate Pre-Phase 1 Bridge (1 focused refresher + short Studio practice set)**:
  1. `PR-06b` (Preimages $f^{-1}(B)$ and why preimages preserve $\cap, \cup, ^c$ while forward images break $\cap$) + quick un-hinted `PR-06a` check.
  2. `PR-07b` (Triangle Inequality $|x - z| \le |x - y| + |y - z|$ and $\epsilon/2$ splitting).
  3. Light `PR-03` warm-up (choosing direct vs. contrapositive vs. contradiction).
  4. Quick `PR-05` double-inclusion sanity check (without distractor labels).
- **Cleanly Deferred Until Needed Later**: `PR-08b` (Phase 3), `PR-09` (Phase 4), `PR-10b` (Phase 3/4), `PR-11b` (Phase 6), `PR-12a`/`PR-12b` (Module 1.3 norm check / Phase 6–7 determinant).
