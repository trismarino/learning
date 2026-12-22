# Proof Toolbox

Creative problem solving in math is rarely pure magic. Most of the time, it is recognizing a familiar situation and reaching for the right structural move. Use this lookup when a proof stalls, organized as **Signal → Move → Pitfall**.

---

## Foundation Moves

### `MOVE-01`: Unpack Definitions
- **Signal**: You do not know where to start, or the statement names a formal property (injective, supremum, open set, Cauchy).
- **Move**: Write down the exact definition of every hypothesis and the goal side by side. Many proofs fall out immediately once the definitions are unpacked.
- **Pitfall**: Reasoning from vague intuition before writing what the symbols actually require.

### `MOVE-02`: Quantifier Game
- **Signal**: A definition or goal starts with $\forall \dots \exists \dots$ (limits, continuity, uniform bounds).
- **Move**: Read quantifiers left to right like a two-player game. To prove $\forall x$, let an adversary pick an arbitrary $x$ you cannot control. To prove $\exists y$, you pick a concrete $y$ that may depend on earlier choices, never later ones. When a *hypothesis* gives $\forall u$, plug in any useful value; when it gives $\exists v$, accept the fixed $v$ handed to you.
- **Pitfall**: Letting a chosen threshold depend on a variable introduced *after* it.

### `MOVE-03`: Contrapositive vs. Contradiction
- **Signal**: Goal is $P \implies Q$ where $P$ is awkward while $\neg Q$ gives clean structure (use **contrapositive**, $\neg Q \implies \neg P$). Goal is non-existence, irrationality, or uniqueness (use **contradiction**, assume $P \land \neg Q$ and derive an impossibility).
- **Move**: Prefer contrapositive whenever it works, because it avoids juggling an extra negated assumption.
- **Pitfall**: Reaching for contradiction when direct or contrapositive reasoning is shorter and clearer.

### `MOVE-04`: Reverse-Engineer Inequalities
- **Signal**: You need $|A - B| < \epsilon$ by picking a cutoff $N$ or window $\delta$.
- **Move**: Start in scratchwork with $|A - B| < \epsilon$, replace $|A - B|$ with a simpler *larger* expression, and solve for $n$ or $|x - x_0|$ to discover $N$ or $\delta$. In the final proof, run the chain forward from that choice.
- **Pitfall**: Presenting backward scratchwork as the final proof (assuming what you set out to prove).

### `MOVE-05`: Add-and-Subtract Stepping Stone
- **Signal**: You need to bound $|X - Z|$ and already control $X$ relative to $Y$ and $Y$ relative to $Z$ (or a product $a_n b_n - AB$).
- **Move**: Insert a stepping stone with $+Y - Y$ and apply the triangle inequality:
  $$|X - Z| = |(X - Y) + (Y - Z)| \le |X - Y| + |Y - Z|.$$
  For products, insert $-a_n B + a_n B$:
  $$|a_n b_n - AB| = |a_n(b_n - B) + B(a_n - A)| \le |a_n|\,|b_n - B| + |B|\,|a_n - A|.$$
- **Pitfall**: Forgetting to bound the stray factor $|a_n|$ by a constant (such as using boundedness of a convergent sequence).

### `MOVE-06`: Budget Splitting ($\epsilon/2$ and $\epsilon/3$)
- **Signal**: A bound splits into 2 or 3 additive pieces (often right after adding a stepping stone).
- **Move**: Make each of the $k$ pieces strictly less than $\epsilon / k$, taking $N = \max(N_1, \dots, N_k)$ or $\delta = \min(\delta_1, \dots, \delta_k)$ so every piece is controlled at once and their sum stays under $\epsilon$.
- **Pitfall**: Taking $\max$ instead of $\min$ for $\delta$.

### `MOVE-07`: Induction & Strong Induction
- **Signal**: A claim is indexed by $n \in \mathbb{N}$ (recursive sequences, finite sums, $n$-th derivatives, nested sets).
- **Move**: Verify the base case ($n = 1$ or $0$), assume $P(k)$ (or all earlier cases for strong induction), and rewrite $P(k+1)$ to expose $P(k)$ inside it.
- **Pitfall**: Using an inductive step that silently assumes $k \ge 2$ without checking $k = 1 \to 2$.

### `MOVE-08`: Double Inclusion & Preimage Sieve
- **Signal**: Goal is set equality $A = B$, or pushing sets through a function.
- **Move**: For $A = B$, prove $A \subseteq B$ and $B \subseteq A$ separately. For preimages, convert straight to outputs via $x \in f^{-1}(S) \iff f(x) \in S$.
- **Pitfall**: Assuming forward images preserve intersections or $f(f^{-1}(B)) = B$ without injectivity or surjectivity.

### `MOVE-09`: Supremum $\epsilon$-Room
- **Signal**: A hypothesis or goal involves $s = \sup A$ (or $\inf A$).
- **Move**: Unpack $s = \sup A$ into two usable facts:
  - Upper bound: $a \le s$ for all $a \in A$.
  - Tightness: for any $\epsilon > 0$, some $a \in A$ satisfies $s - \epsilon < a \le s$.
- **Pitfall**: Assuming $\sup A$ must belong to $A$ itself (consider $(0, 1)$).

### `MOVE-10`: Counterexample Suite
- **Signal**: Testing whether a claim is true or why a theorem needs a specific hypothesis.
- **Move**: Test familiar edge cases before trying a proof:
  - Constant/zero functions, $|x|$ (corner), $x^2 \sin(1/x)$ (oscillation), $\mathbf{1}_{\mathbb{Q}}$ (everywhere discontinuous).
  - Harmonic series $\sum 1/n$, $f_n(x) = x^n$ on $[0, 1]$ (pointwise vs. uniform), $(0, 1)$ vs. $[0, 1]$.
  - Discrete metric vs. standard Euclidean distance.
- **Pitfall**: Testing only smooth polynomials on closed intervals, which hides most edge cases in analysis.

---

## Upcoming Moves in Schröder's Track

As you move through `tracks/schroder-analysis/SYLLABUS.md`, new entries will be added for:

- **`MOVE-11` (Phase 1)**: Archimedean & density squeezing (finding a rational inside any open interval)
- **`MOVE-12` (Phase 2)**: Passing to a subsequence (Bolzano–Weierstrass & diagonal extraction)
- **`MOVE-13` (Phase 2)**: Cauchy tail control & geometric comparison
- **`MOVE-14` (Phase 3)**: Bisection / nested-interval trapping
- **`MOVE-15` (Phase 3)**: Mean Value Theorem bridge ($|f(x) - f(y)| \le M|x - y|$)
- **`MOVE-16` (Phase 4)**: $3\epsilon$ limit-interchange argument
- **`MOVE-17` (Phase 5)**: Finite subcover extraction & Lebesgue number
- **`MOVE-18` (Phase 5)**: Contraction iteration ($d(x_{n+1}, x_n) \le c^n d(x_1, x_0)$)
- **`MOVE-19` (Phase 6)**: Linearization + remainder control ($f(x + h) = f(x) + Lh + o(\|h\|)$)
- **`MOVE-20` (Phase 8)**: Monotone simple-function approximation & dominated control

> **Recall:** Unpack definitions first (`MOVE-01`). Play $\forall/\exists$ left-to-right (`MOVE-02`). Pick contrapositive over contradiction when possible (`MOVE-03`). Reverse-engineer $\epsilon$ bounds, insert $+y-y$ stepping stones, split budgets $\epsilon/k$ (`MOVE-04`–`06`). Preimages convert to outputs (`MOVE-08`). Stress-test claims with corners, jumps, open intervals, and $x^n$ (`MOVE-10`).
