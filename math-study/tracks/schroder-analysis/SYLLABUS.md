# Schröder Analysis Track — Complete Self-Contained Syllabus

This track covers the full mathematical arc of Bernd Schröder's *Mathematical Analysis: A Concise Introduction* in **8 self-contained phases**. Because every lesson is written to stand on its own (no external book required), all definitions, theorem proofs, counterexamples, visualizers, and scaffolded exercises live directly under `tracks/schroder-analysis/`.

---

## Phase 1: Foundations, Ordered Fields & Completeness
*How rigorous mathematics avoids paradoxes and fills the holes inside the rational numbers $\mathbb{Q}$.*

| Module | Concept IDs | Prerequisites | Plot Threads & Portals | Planned HTML Visualizer | Toolbox Moves |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1.1 Equivalence & Infinity** | `AN-1.1`, `AN-1.2` | `PR-04`, `PR-05`, `PR-06` | `thread-duality-structure`, `thread-infinity-cardinality` $\to$ *Set Theory, Logic, Abstract Algebra* | `01-cantor-diagonal-explorer.html` | `MOVE-03`, `MOVE-08` |
| **1.2 Ordered Fields & $\mathbb{R}$** | `AN-1.3`, `AN-1.4` | `PR-02`, `PR-03`, `PR-07` | `thread-duality-structure`, `thread-completeness-holes` $\to$ *Field Theory, Complete Lattices* | `02-supremum-completeness-lab.html` | `MOVE-01`, `MOVE-09` |
| **1.3 Archimedean, Density & $\mathbb{C}$** | `AN-1.5`, `AN-1.6` | `PR-04`, `PR-12`, `AN-1.2`–`AN-1.4` | `thread-completeness-holes`, `thread-infinity-cardinality` $\to$ *Complex Analysis, Number Theory* | `03-complex-polar-multiplier.html` | `MOVE-11` |

---

## Phase 2: Sequences, Series & Topology of $\mathbb{R}$
*Turning "getting close forever" into a precision instrument.*

| Module | Concept IDs | Prerequisites | Plot Threads & Portals | Planned HTML Visualizer | Toolbox Moves |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **2.1 $\epsilon$-$N$ Convergence & Limit Laws** | `AN-2.1`, `AN-2.2` | `PR-02`, `PR-07`, `AN-1.5` | `thread-neighborhoods-continuity`, `thread-completeness-holes` $\to$ *Dynamical Systems* | `04-epsilon-N-sequence-game.html` | `MOVE-02`, `MOVE-04`, `MOVE-05`, `MOVE-06` |
| **2.2 Monotone Limits & Bolzano-Weierstrass** | `AN-2.3`, `AN-2.4` | `PR-04`, `AN-1.4`, `AN-1.5`, `AN-2.2` | `thread-completeness-holes`, `thread-compactness-finiteness` $\to$ *Variational Calculus* | `05-subsequence-cluster-finder.html` | `MOVE-12` |
| **2.3 $\limsup/\liminf$ & Cauchy Sequences** | `AN-2.5`, `AN-2.6` | `AN-1.4`, `AN-2.3`–`AN-2.5` | `thread-completeness-holes`, `thread-approximation-measure` $\to$ *$p$-adic Numbers, Probability* | `06-limsup-cauchy-tail.html` | `MOVE-13` |
| **2.4 Infinite Series & Rearrangements** | `AN-2.7`, `AN-2.8` | `PR-10`, `AN-2.5`, `AN-2.6` | `thread-approximation-measure`, `thread-completeness-holes` $\to$ *Analytic Number Theory, Banach Spaces* | `07-riemann-rearrangement-playground.html` | `MOVE-10` |

---

## Phase 3: Continuity & Single-Variable Calculus
*Why topological properties of intervals guarantee roots, extrema, and local linear approximations.*

| Module | Concept IDs | Prerequisites | Plot Threads & Portals | Planned HTML Visualizer | Toolbox Moves |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **3.1 Open/Closed Sets & Function Limits** | `AN-3.1`, `AN-3.2` | `PR-05`, `PR-08`, `AN-1.5`, `AN-2.1`, `AN-2.4` | `thread-neighborhoods-continuity` $\to$ *Point-Set Topology* | `08-epsilon-delta-sandbox.html` | `MOVE-02`, `MOVE-04` |
| **3.2 Continuity, IVT & EVT** | `AN-3.3`, `AN-3.4`, `AN-3.5` | `PR-06`, `AN-1.4`, `AN-2.4`, `AN-3.2` | `thread-neighborhoods-continuity`, `thread-compactness-finiteness` $\to$ *Algebraic Topology, Optimization* | `09-continuity-preimage-lens.html` | `MOVE-14` |
| **3.3 Uniform Continuity (Heine-Cantor)** | `AN-3.6` | `PR-02`, `AN-3.5` | `thread-compactness-finiteness`, `thread-neighborhoods-continuity` $\to$ *Uniform Spaces* | `10-pointwise-vs-uniform-continuity.html` | `MOVE-02`, `MOVE-03` |
| **3.4 Differentiation, MVT & Taylor** | `AN-3.7`, `AN-3.8` | `PR-08`, `PR-10`, `AN-3.3`, `AN-3.5` | `thread-local-linearization`, `thread-approximation-measure` $\to$ *Differential Geometry, Numerical Analysis* | `11-linear-approx-and-taylor.html` | `MOVE-15` |

---

## Phase 4: Riemann Integration, Function Sequences, Power & Fourier Series
*Approximating integrals by rectangles, functions by simpler functions, and discovering when limits commute.*

| Module | Concept IDs | Prerequisites | Plot Threads & Portals | Planned HTML Visualizer | Toolbox Moves |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **4.1 Darboux/Riemann Integral & FTC** | `AN-4.1`, `AN-4.2`, `AN-4.3` | `PR-09`, `AN-1.4`, `AN-3.6`, `AN-3.8` | `thread-approximation-measure`, `thread-duality-structure` $\to$ *Measure Theory, Differential Forms* | `12-darboux-sum-refiner.html` | `MOVE-09`, `MOVE-15` |
| **4.2 Pointwise vs. Uniform Convergence** | `AN-4.4`, `AN-4.5` | `AN-2.1`, `AN-3.3`, `AN-3.8`, `AN-4.3` | `thread-approximation-measure`, `thread-functions-as-vectors` $\to$ *Functional Analysis, PDEs* | `13-uniform-tube-visualizer.html` | `MOVE-16` |
| **4.3 Function Series, Power Series & Fourier** | `AN-4.6`, `AN-4.7`, `AN-4.8` | `PR-12`, `AN-1.6`, `AN-2.5`, `AN-2.7`, `AN-4.5` | `thread-functions-as-vectors`, `thread-local-linearization` $\to$ *Complex Analysis, Harmonic Analysis* | `14-fourier-partial-sums.html` | `MOVE-05`, `MOVE-16` |

---

## Phase 5: Metric & Topological Spaces
*Abstracting "distance" so geometric intuition works on points, matrices, curves, and entire spaces of functions.*

| Module | Concept IDs | Prerequisites | Plot Threads & Portals | Planned HTML Visualizer | Toolbox Moves |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **5.1 Metrics, Norms & Open/Closed Sets** | `AN-5.1`, `AN-5.2` | `PR-12`, `AN-1.5`, `AN-2.1`, `AN-3.1`, `AN-4.4` | `thread-neighborhoods-continuity`, `thread-functions-as-vectors` $\to$ *Metric Geometry, Point-Set Topology* | `15-metric-ball-shapes.html` | `MOVE-01`, `MOVE-08` |
| **5.2 Continuity, Completeness & Banach Fixed Point** | `AN-5.3`, `AN-5.4`, `AN-5.5` | `PR-06`, `AN-1.1`, `AN-2.6`, `AN-3.3`, `AN-4.5`, `AN-5.2` | `thread-completeness-holes`, `thread-neighborhoods-continuity` $\to$ *ODEs, Dynamical Systems, RL* | `16-contraction-fixed-point.html` | `MOVE-18` |
| **5.3 Compactness & Connectedness** | `AN-5.6`, `AN-5.7` | `AN-2.4`, `AN-3.4`, `AN-3.5`, `AN-5.3`, `AN-5.4` | `thread-compactness-finiteness`, `thread-neighborhoods-continuity` $\to$ *Algebraic Topology, Tychonoff* | `17-open-cover-compactness.html` | `MOVE-17` |
| **5.4 Baire Category, Arzelà-Ascoli & Stone-Weierstrass** | `AN-5.8` | `AN-4.5`, `AN-5.4`, `AN-5.6` | `thread-compactness-finiteness`, `thread-duality-structure`, `thread-infinity-cardinality` $\to$ *Functional Analysis, C\*-Algebras* | `18-equicontinuity-explorer.html` | `MOVE-12`, `MOVE-17` |

---

## Phase 6: Multivariable Calculus in $\mathbb{R}^n$
*Replacing single slopes with linear maps, Jacobians, and local manifold inversion.*

| Module | Concept IDs | Prerequisites | Plot Threads & Portals | Planned HTML Visualizer | Toolbox Moves |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **6.1 Norms in $\mathbb{R}^n$ & Fréchet Derivative** | `AN-6.1`, `AN-6.2`, `AN-6.3` | `PR-11`, `PR-12`, `AN-3.7`, `AN-3.8`, `AN-5.1`, `AN-5.6` | `thread-local-linearization`, `thread-functions-as-vectors` $\to$ *Differential Geometry, ML/Autodiff* | `19-frechet-tangent-plane.html` | `MOVE-19` |
| **6.2 Higher Derivatives, Extrema & Lagrange** | `AN-6.4`, `AN-6.5` | `PR-12`, `AN-3.8`, `AN-6.3` | `thread-local-linearization`, `thread-duality-structure` $\to$ *Convex Optimization, Mechanics* | `20-lagrange-level-sets.html` | `MOVE-19` |
| **6.3 Inverse & Implicit Function Theorems** | `AN-6.6` | `AN-5.5`, `AN-6.3` | `thread-local-linearization`, `thread-completeness-holes` $\to$ *Smooth Manifolds, Bifurcation Theory* | `21-implicit-curve-unfolder.html` | `MOVE-18`, `MOVE-19` |

---

## Phase 7: Multivariable Integration, Submanifolds & Differential Forms
*Building toward the grand unification: Generalized Stokes' Theorem.*

| Module | Concept IDs | Prerequisites | Plot Threads & Portals | Planned HTML Visualizer | Toolbox Moves |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **7.1 Multivariable Riemann, Fubini & Change of Variables** | `AN-7.1`, `AN-7.2`, `AN-7.3` | `PR-12`, `AN-4.2`, `AN-6.1`, `AN-6.6` | `thread-approximation-measure`, `thread-local-linearization` $\to$ *Probability, Normalizing Flows* | `22-jacobian-area-warper.html` | `MOVE-16` |
| **7.2 Submanifolds & Generalized Stokes' Theorem** | `AN-7.4`, `AN-7.5` | `AN-4.3`, `AN-6.2`, `AN-6.4`, `AN-6.6`, `AN-7.3` | `thread-duality-structure`, `thread-local-linearization` $\to$ *De Rham Cohomology, Physics/Gauge Theory* | `23-differential-forms-flux.html` | `MOVE-19` |

---

## Phase 8: Measure Theory, Lebesgue Integration & Functional Analysis Foundations
*Slicing the range instead of the domain, closing $L^p$, and entering infinite-dimensional Hilbert/Banach geometry.*

| Module | Concept IDs | Prerequisites | Plot Threads & Portals | Planned HTML Visualizer | Toolbox Moves |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **8.1 $\sigma$-Algebras, Outer Measure & Lebesgue Measure** | `AN-8.1`, `AN-8.2` | `PR-05`, `AN-1.2`, `AN-4.2`, `AN-5.2`, `AN-7.1` | `thread-approximation-measure`, `thread-infinity-cardinality` $\to$ *Probability Theory, Fractal Geometry* | `24-cantor-set-measure-zero.html` | `MOVE-08`, `MOVE-20` |
| **8.2 Measurable Functions, Lebesgue Integral & Limit Theorems** | `AN-8.3`, `AN-8.4`, `AN-8.5` | `AN-2.3`, `AN-2.5`, `AN-2.8`, `AN-4.1`, `AN-4.5`, `AN-5.3`, `AN-7.2`, `AN-8.2` | `thread-approximation-measure`, `thread-neighborhoods-continuity` $\to$ *Stochastic Calculus, Ergodic Theory* | `25-riemann-vs-lebesgue-slicer.html` | `MOVE-20` |
| **8.3 $L^p$ Spaces, Hilbert/Banach & Hahn-Banach** | `AN-8.6`, `AN-8.7` | `PR-11`, `AN-1.1`, `AN-4.8`, `AN-5.1`, `AN-5.4`, `AN-5.8`, `AN-8.5` | `thread-functions-as-vectors`, `thread-completeness-holes`, `thread-duality-structure` $\to$ *Spectral Theory, Quantum Mechanics, PDEs* | `26-lp-unit-balls-and-projections.html` | `MOVE-18`, `MOVE-20` |
