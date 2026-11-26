# Knowledge Map Dashboard

> Auto-generated from `knowledge-map/concepts.json` (last updated: `2026-11-26`). Do not hand-edit tables; run `python3 scripts/map_check.py --sync-md` after updating `concepts.json`.

## Phase Architecture Overview

```mermaid
flowchart LR
    P0["0. Prerequisites"] --> P1["1. Foundations & Completeness"]
    P1 --> P2["2. Sequences & Series"]
    P2 --> P3["3. Continuity & 1D Calculus"]
    P3 --> P4["4. Riemann, Function Series & Fourier"]
    P4 --> P5["5. Metric & Topological Spaces"]
    P5 --> P6["6. Multivariable R^n Calculus"]
    P6 --> P7["7. Multivariable Integrals & Forms"]
    P5 --> P8["8. Measure, Lebesgue & Functional Analysis"]
    P7 --> P8
```

## Status Overview

Total concepts tracked: **68**

| Status | Count | Meaning |
| :--- | ---: | :--- |
| `mastered` | 0 | Independent Tier 4+ proof mastery & cross-thread synthesis |
| `solid` | 0 | Clean definition recall & Tier 3 execution; unlocks dependents |
| `learning` | 0 | Currently active in lessons / scaffolded practice |
| `rusty` | 0 | Previously seen, needs quick bridge/warm-up |
| `gap` | 0 | Active prerequisite gap blocking downstream concepts |
| `unknown` | 68 | Not yet diagnosed or started |

## Active Gaps & Blockers

No active `gap` or `rusty` blockers recorded yet. Run Baseline Diagnostic 0 (`diagnostics/00-baseline-diagnostic.md`) to seed your initial state.

## Ready to Learn Next (Prerequisites Solid)

| ID | Concept | Phase | Current Status | Prerequisites |
| :--- | :--- | :--- | :--- | :--- |
| `PR-01` | Propositional Logic, Implications & Contrapositive | 0. Prerequisites | `unknown` | None (Root) |

## Spaced Deep Review Due

No spaced deep reviews are currently due.

## Master Plot Threads

| Thread ID | Arc | Summary |
| :--- | :--- | :--- |
| `thread-local-linearization` | **Local Linearization** | Approximating nonlinear phenomena locally by linear maps (1D derivatives -> Fréchet Jacobians -> tangent spaces). |
| `thread-neighborhoods-continuity` | **Neighborhoods, Preimages & Continuity** | Nearness via neighborhoods and open preimages, scaling from epsilon-delta to metric spaces, general topology, and measurability. |
| `thread-completeness-holes` | **Completeness & Closing Holes** | Ensuring internally consistent processes (monotone/Cauchy) converge inside the space (R, complete metric spaces, L^p, Banach/Hilbert). |
| `thread-compactness-finiteness` | **Compactness as Effective Finiteness** | Infinite sets behaving like finite sets (Bolzano-Weierstrass -> Heine-Borel -> open covers -> Arzela-Ascoli). |
| `thread-approximation-measure` | **Approximation, Limit Interchange & Slicing** | Building functions/integrals from simple blocks and controlling when lim commutes with integral, derivative, or sum. |
| `thread-functions-as-vectors` | **Functions as Vectors & Linear Operators** | Treating functions and sequences as vectors in normed/inner-product spaces acted upon by linear operators. |
| `thread-duality-structure` | **Algebraic Structure, Duality & Invariants** | Uniting algebra and geometry via structure-preserving maps, dual spaces, function algebras, and differential forms. |
| `thread-infinity-cardinality` | **Infinity, Diagonalization & Size** | Comparing cardinality, topological largeness (Baire category), and measure-theoretic size (null sets). |

## Full Concept Map by Phase

### 0. Prerequisites

| ID | Concept | Status | Conf | Prerequisites | Plot Threads | Portals Beyond Analysis |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `PR-01` | Propositional Logic, Implications & Contrapositive | `unknown` | 0/5 | — | `duality-structure` | Mathematical Logic, Boolean Algebras |
| `PR-02` | Quantifiers (ForAll / Exists) & Negation | `unknown` | 0/5 | `PR-01` | `neighborhoods-continuity` | Predicate Logic, Model Theory |
| `PR-03` | Core Proof Structures (Direct, Contrapositive, Contradiction) | `unknown` | 0/5 | `PR-01`, `PR-02` | `duality-structure` | Proof Theory, Constructive Mathematics |
| `PR-04` | Mathematical Induction & Well-Ordering | `unknown` | 0/5 | `PR-03` | `infinity-cardinality` | Combinatorics, Order Theory, Peano Arithmetic |
| `PR-05` | Sets, Subsets, Set Operations & Double Inclusion | `unknown` | 0/5 | `PR-02` | `neighborhoods-continuity`, `infinity-cardinality` | Set Theory, Order & Lattice Theory |
| `PR-06` | Functions, Injectivity, Surjectivity, Images & Preimages | `unknown` | 0/5 | `PR-03`, `PR-05` | `neighborhoods-continuity`, `duality-structure` | Category Theory (Morphisms), Abstract Algebra |
| `PR-07` | Real Inequalities, Absolute Value & Triangle Inequality | `unknown` | 0/5 | `PR-03` | `neighborhoods-continuity`, `completeness-holes` | Convex Optimization, Metric Geometry |
| `PR-08` | Calc 2 Recall — Limits, Derivatives & Chain Rule | `unknown` | 0/5 | `PR-07` | `local-linearization` | Differential Equations, Differential Geometry |
| `PR-09` | Calc 2 Recall — Definite Integrals & Fundamental Theorem | `unknown` | 0/5 | `PR-08` | `approximation-measure`, `duality-structure` | Differential Equations, Probability |
| `PR-10` | Calc 2 Recall — Infinite Series & Taylor Polynomials | `unknown` | 0/5 | `PR-04`, `PR-08`, `PR-09` | `approximation-measure`, `local-linearization` | Complex Analysis, Generating Functions / Combinatorics |
| `PR-11` | Linear Algebra — Vector Spaces, Span, Basis & Linear Maps | `unknown` | 0/5 | `PR-03`, `PR-06` | `functions-as-vectors`, `local-linearization` | Abstract Algebra (Modules), Representation Theory |
| `PR-12` | Linear Algebra — Inner Products, Norms, Matrices & Determinants | `unknown` | 0/5 | `PR-07`, `PR-11` | `functions-as-vectors`, `local-linearization` | Quantum Mechanics, Numerical Linear Algebra |

### 1. Foundations, Fields & Completeness

| ID | Concept | Status | Conf | Prerequisites | Plot Threads | Portals Beyond Analysis |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `AN-1.1` | Relations, Equivalence Relations & Partitions | `unknown` | 0/5 | `PR-05`, `PR-06` | `duality-structure` | Abstract Algebra (Quotient Structures), Point-Set Topology (Quotient Spaces) |
| `AN-1.2` | Cardinality, Countability & Cantor's Diagonal Argument | `unknown` | 0/5 | `PR-04`, `PR-06` | `infinity-cardinality` | Computability & Halting Problem, Logic & Incompleteness, Set Theory |
| `AN-1.3` | Ordered Fields & the Axioms of R | `unknown` | 0/5 | `PR-03`, `PR-07` | `duality-structure` | Abstract Algebra (Field Theory), Order Theory |
| `AN-1.4` | Bounds, Supremum/Infimum & the Completeness Axiom | `unknown` | 0/5 | `PR-02`, `AN-1.3` | `completeness-holes` | Order Theory (Complete Lattices), p-adic Analysis (Non-Archimedean) |
| `AN-1.5` | Archimedean Property, Density of Q & Nested Intervals | `unknown` | 0/5 | `PR-04`, `AN-1.2`, `AN-1.4` | `completeness-holes`, `infinity-cardinality` | Number Theory (Diophantine Approximation), Nonstandard Analysis |
| `AN-1.6` | Complex Numbers C & Polar Geometry | `unknown` | 0/5 | `PR-12`, `AN-1.3` | `duality-structure` | Complex Analysis, Galois Theory (Algebraic Closure), Quantum Mechanics |

### 2. Sequences, Series & Topology of R

| ID | Concept | Status | Conf | Prerequisites | Plot Threads | Portals Beyond Analysis |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `AN-2.1` | Sequence Convergence (Epsilon-N) & Uniqueness of Limits | `unknown` | 0/5 | `PR-02`, `PR-07`, `AN-1.5` | `neighborhoods-continuity`, `completeness-holes` | Dynamical Systems, Numerical Analysis |
| `AN-2.2` | Limit Laws, Boundedness & Squeeze Theorem | `unknown` | 0/5 | `AN-2.1` | `approximation-measure` | Asymptotics |
| `AN-2.3` | Monotone Convergence Theorem & Euler's Number e | `unknown` | 0/5 | `PR-04`, `AN-1.4`, `AN-2.2` | `completeness-holes`, `approximation-measure` | Probability (Borel-Cantelli / Monotone Classes) |
| `AN-2.4` | Subsequences & the Bolzano-Weierstrass Theorem | `unknown` | 0/5 | `AN-1.5`, `AN-2.3` | `compactness-finiteness` | Topological Dynamics, Variational Calculus |
| `AN-2.5` | Limit Superior & Limit Inferior (limsup / liminf) | `unknown` | 0/5 | `AN-1.4`, `AN-2.3`, `AN-2.4` | `completeness-holes`, `approximation-measure` | Probability (Borel-Cantelli Lemmas) |
| `AN-2.6` | Cauchy Sequences & Completeness of R | `unknown` | 0/5 | `AN-2.4`, `AN-2.5` | `completeness-holes` | p-adic Numbers Q_p, Functional Analysis |
| `AN-2.7` | Infinite Series, Convergence Tests & Absolute Convergence | `unknown` | 0/5 | `PR-10`, `AN-2.5`, `AN-2.6` | `completeness-holes`, `approximation-measure` | Analytic Number Theory, Complex Analysis |
| `AN-2.8` | Conditional Convergence, Rearrangements & Cauchy Products | `unknown` | 0/5 | `AN-2.7` | `approximation-measure` | Banach Spaces (Unconditional Convergence) |

### 3. Continuity & Single-Variable Calculus

| ID | Concept | Status | Conf | Prerequisites | Plot Threads | Portals Beyond Analysis |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `AN-3.1` | Topology of R (Open/Closed Sets & Accumulation Points) | `unknown` | 0/5 | `PR-05`, `AN-1.5`, `AN-2.4` | `neighborhoods-continuity` | Point-Set Topology |
| `AN-3.2` | Function Limits (Epsilon-Delta) & Sequential Criterion | `unknown` | 0/5 | `PR-08`, `AN-2.1`, `AN-3.1` | `neighborhoods-continuity` | Asymptotic Analysis |
| `AN-3.3` | Continuity (Epsilon-Delta & Open-Preimage View) | `unknown` | 0/5 | `PR-06`, `AN-3.2` | `neighborhoods-continuity` | Point-Set Topology, Algebraic Topology |
| `AN-3.4` | Intermediate Value Theorem & Connectedness of Intervals | `unknown` | 0/5 | `AN-1.4`, `AN-3.3` | `completeness-holes`, `neighborhoods-continuity` | Algebraic Topology (Brouwer Fixed Point Theorem) |
| `AN-3.5` | Extreme Value Theorem & Boundedness on [a, b] | `unknown` | 0/5 | `AN-2.4`, `AN-3.3` | `compactness-finiteness` | Optimization, Calculus of Variations |
| `AN-3.6` | Uniform Continuity & the Heine-Cantor Theorem | `unknown` | 0/5 | `PR-02`, `AN-3.5` | `compactness-finiteness`, `neighborhoods-continuity` | Uniform Spaces, Metric Geometry |
| `AN-3.7` | Differentiability as Local Linear Approximation | `unknown` | 0/5 | `PR-08`, `AN-3.3` | `local-linearization` | Differential Geometry, Algebraic Geometry (Dual Numbers) |
| `AN-3.8` | Mean Value Theorems, L'Hopital's Rule & Taylor's Theorem | `unknown` | 0/5 | `PR-10`, `AN-3.5`, `AN-3.7` | `local-linearization`, `approximation-measure` | Numerical Analysis, Perturbation Theory |

### 4. Integration, Function Sequences & Series

| ID | Concept | Status | Conf | Prerequisites | Plot Threads | Portals Beyond Analysis |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `AN-4.1` | Partitions, Darboux Sums & the Riemann Integral | `unknown` | 0/5 | `PR-09`, `AN-1.4`, `AN-3.6` | `approximation-measure` | Numerical Quadrature, Measure Theory |
| `AN-4.2` | Riemann Integrability Criteria & Integral Inequalities | `unknown` | 0/5 | `AN-4.1` | `approximation-measure`, `infinity-cardinality` | Measure Theory |
| `AN-4.3` | Fundamental Theorem of Calculus & Improper Integrals | `unknown` | 0/5 | `AN-3.8`, `AN-4.2` | `duality-structure`, `approximation-measure` | Differential Forms & Cohomology, ODEs |
| `AN-4.4` | Sequences of Functions — Pointwise vs. Uniform Convergence | `unknown` | 0/5 | `AN-2.1`, `AN-3.3` | `approximation-measure`, `functions-as-vectors` | Functional Analysis, Approximation Theory |
| `AN-4.5` | Uniform Convergence & Limit Interchange (Continuity, Integral, Derivative) | `unknown` | 0/5 | `AN-3.8`, `AN-4.3`, `AN-4.4` | `approximation-measure` | PDEs, Probability |
| `AN-4.6` | Series of Functions & the Weierstrass M-Test | `unknown` | 0/5 | `AN-2.7`, `AN-4.5` | `approximation-measure`, `completeness-holes` | Complex Analysis, Special Functions |
| `AN-4.7` | Power Series, Radius of Convergence & Real Analyticity | `unknown` | 0/5 | `AN-2.5`, `AN-4.6` | `local-linearization`, `approximation-measure` | Complex Analysis (Holomorphic Functions), Formal Power Series & Algebra |
| `AN-4.8` | Fourier Series Introduction & L^2 Orthogonality Intuition | `unknown` | 0/5 | `PR-12`, `AN-1.6`, `AN-4.6` | `functions-as-vectors`, `approximation-measure` | Harmonic Analysis, Signal Processing, PDEs (Heat & Wave Equations) |

### 5. Metric & Topological Spaces

| ID | Concept | Status | Conf | Prerequisites | Plot Threads | Portals Beyond Analysis |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `AN-5.1` | Metric Spaces, Normed Vector Spaces & Induced Metrics | `unknown` | 0/5 | `PR-12`, `AN-2.1`, `AN-4.4` | `neighborhoods-continuity`, `functions-as-vectors` | Metric Geometry, Functional Analysis, Information Geometry |
| `AN-5.2` | Open/Closed Sets, Interior, Closure, Boundary & Density | `unknown` | 0/5 | `AN-1.5`, `AN-3.1`, `AN-5.1` | `neighborhoods-continuity` | Point-Set Topology, Algebraic Geometry (Zariski Topology) |
| `AN-5.3` | Continuity via Open Preimages, Lipschitz Maps & Homeomorphisms | `unknown` | 0/5 | `PR-06`, `AN-3.3`, `AN-5.2` | `neighborhoods-continuity`, `duality-structure` | Point-Set Topology, Algebraic Topology |
| `AN-5.4` | Complete Metric Spaces & Metric Completions | `unknown` | 0/5 | `AN-1.1`, `AN-2.6`, `AN-5.2` | `completeness-holes` | p-adic Analysis, Banach Space Theory |
| `AN-5.5` | Banach Fixed Point Theorem & Applications (Picard ODEs) | `unknown` | 0/5 | `AN-4.5`, `AN-5.4` | `completeness-holes`, `functions-as-vectors` | Differential Equations (Picard-Lindelof), Dynamical Systems, Reinforcement Learning (Bellman Operator) |
| `AN-5.6` | Compactness (Open Covers, Sequential, Total Boundedness & Heine-Borel) | `unknown` | 0/5 | `AN-2.4`, `AN-3.5`, `AN-5.3`, `AN-5.4` | `compactness-finiteness` | General Topology (Tychonoff), Compact Lie Groups, Model Theory (Compactness) |
| `AN-5.7` | Connectedness & Path-Connectedness | `unknown` | 0/5 | `AN-3.4`, `AN-5.3` | `neighborhoods-continuity` | Algebraic Topology (Fundamental Group pi_1), Complex Analysis (Domains) |
| `AN-5.8` | Baire Category, Arzela-Ascoli & Stone-Weierstrass Theorems | `unknown` | 0/5 | `AN-4.5`, `AN-5.4`, `AN-5.6` | `compactness-finiteness`, `duality-structure`, `infinity-cardinality`, `functions-as-vectors` | Functional Analysis, Descriptive Set Theory, C*-Algebras (Gelfand Duality) |

### 6. Multivariable Calculus in R^n

| ID | Concept | Status | Conf | Prerequisites | Plot Threads | Portals Beyond Analysis |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `AN-6.1` | Norms, Equivalence of Norms & Topology in R^n | `unknown` | 0/5 | `PR-12`, `AN-5.1`, `AN-5.6` | `compactness-finiteness`, `functions-as-vectors` | Convex Geometry, Finite-Dimensional Functional Analysis |
| `AN-6.2` | Directional, Partial & Frechet Derivatives as Linear Maps | `unknown` | 0/5 | `PR-11`, `AN-3.7`, `AN-6.1` | `local-linearization`, `functions-as-vectors` | Differential Geometry, Calculus on Banach Spaces |
| `AN-6.3` | Jacobian Matrix, Multivariable Chain Rule & Mean Value Inequality | `unknown` | 0/5 | `AN-3.8`, `AN-6.2` | `local-linearization` | Automatic Differentiation / ML, Manifold Theory (Pushforwards) |
| `AN-6.4` | Higher Derivatives, Clairaut/Schwarz Symmetry & Multivariable Taylor | `unknown` | 0/5 | `AN-3.8`, `AN-6.3` | `local-linearization`, `duality-structure` | PDEs, Differential Geometry (Torsion & Curvature) |
| `AN-6.5` | Local Extrema, Hessian Tests & Lagrange Multipliers | `unknown` | 0/5 | `PR-12`, `AN-6.4` | `local-linearization` | Convex Optimization & KKT, Classical Mechanics (Lagrangians) |
| `AN-6.6` | Inverse Function Theorem & Implicit Function Theorem | `unknown` | 0/5 | `AN-5.5`, `AN-6.3` | `local-linearization`, `completeness-holes` | Smooth Manifolds, Differential Topology, Bifurcation Theory |

### 7. Multivariable Integration & Forms

| ID | Concept | Status | Conf | Prerequisites | Plot Threads | Portals Beyond Analysis |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `AN-7.1` | Multivariable Riemann Integration & Jordan Content | `unknown` | 0/5 | `AN-4.2`, `AN-6.1` | `approximation-measure` | Measure Theory |
| `AN-7.2` | Iterated Integrals & Fubini's Theorem (Riemann) | `unknown` | 0/5 | `AN-7.1` | `approximation-measure` | Probability (Joint Distributions) |
| `AN-7.3` | Change of Variables Formula & Jacobian Determinant | `unknown` | 0/5 | `PR-12`, `AN-6.6`, `AN-7.2` | `local-linearization`, `approximation-measure` | Riemannian Volume Forms, Probability (Normalizing Flows) |
| `AN-7.4` | Submanifolds of R^n, Parametrizations & Tangent Spaces | `unknown` | 0/5 | `AN-6.2`, `AN-6.6` | `local-linearization` | Smooth Manifolds, Riemannian Geometry, General Relativity |
| `AN-7.5` | Differential Forms, Exterior Derivative & Generalized Stokes' Theorem | `unknown` | 0/5 | `AN-4.3`, `AN-6.4`, `AN-7.3`, `AN-7.4` | `duality-structure`, `local-linearization` | De Rham Cohomology, Electromagnetism & Gauge Theory, Symplectic Geometry |

### 8. Measure Theory, Lebesgue & Functional Analysis

| ID | Concept | Status | Conf | Prerequisites | Plot Threads | Portals Beyond Analysis |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `AN-8.1` | Sigma-Algebras, Measures & Caratheodory Outer Measure | `unknown` | 0/5 | `PR-05`, `AN-5.2`, `AN-7.1` | `approximation-measure`, `neighborhoods-continuity` | Measure-Theoretic Probability, Ergodic Theory |
| `AN-8.2` | Lebesgue Measure on R^n, Null Sets & the Cantor Set | `unknown` | 0/5 | `AN-1.2`, `AN-4.2`, `AN-8.1` | `infinity-cardinality`, `approximation-measure` | Fractal Geometry (Hausdorff Dimension), Geometric Measure Theory |
| `AN-8.3` | Measurable Functions & Approximation by Simple Functions | `unknown` | 0/5 | `AN-5.3`, `AN-8.2` | `neighborhoods-continuity`, `approximation-measure` | Probability (Random Variables) |
| `AN-8.4` | Lebesgue Integral & Monotone Convergence Theorem | `unknown` | 0/5 | `AN-2.3`, `AN-4.1`, `AN-8.3` | `approximation-measure` | Probability (Expectation) |
| `AN-8.5` | Fatou's Lemma, Dominated Convergence & Fubini-Tonelli | `unknown` | 0/5 | `AN-2.5`, `AN-2.8`, `AN-4.5`, `AN-7.2`, `AN-8.4` | `approximation-measure` | Stochastic Calculus, Harmonic Analysis, PDEs |
| `AN-8.6` | L^p Spaces, Holder/Minkowski Inequalities & Riesz-Fischer Completeness | `unknown` | 0/5 | `AN-1.1`, `AN-5.1`, `AN-5.4`, `AN-8.5` | `completeness-holes`, `functions-as-vectors` | Sobolev Spaces & PDEs, Harmonic Analysis |
| `AN-8.7` | Hilbert & Banach Spaces, Bounded Operators, Duals & Hahn-Banach | `unknown` | 0/5 | `PR-11`, `AN-4.8`, `AN-5.8`, `AN-8.6` | `functions-as-vectors`, `duality-structure`, `completeness-holes` | Spectral Theory, Quantum Mechanics, C*-Algebras, Distribution Theory |

