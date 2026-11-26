# Proof Toolbox

Creative problem solving in math is rarely pure magic—most of the time it is **pattern recognition over a catalog of standard moves**. Whenever you learn a new proof technique, add it here under a concrete **Signal $\to$ Move** trigger so you know *when* to reach for it.

---

## Foundation Moves (Unlocked from Start)

### `MOVE-01`: Unpack Definitions (Follow Your Nose)
- **Signal**: You don't know where to start, or the statement involves an unfamiliar/formal term (e.g., injective, supremum, open set, Cauchy).
- **Move**: Write down the exact formal definition of *every* hypothesis and of the *goal* on scratch paper. Half of undergraduate proofs collapse immediately once the definitions are expanded side-by-side.
- **Pitfall**: Trying to prove a statement from vague intuition before writing down what the symbols literally require.

### `MOVE-02`: Quantifier Challenger–Responder Game
- **Signal**: A definition or goal begins with $\forall \dots \exists \dots$ (like limits, continuity, uniform continuity, boundedness).
- **Move**: Play a two-player game:
  - Whenever you must **prove** $\forall x \in A$, let your **adversary** pick an arbitrary fixed $x \in A$ (you have zero control over $x$).
  - Whenever you must **prove** $\exists y \in B$, **you** get to construct a specific formula or choice for $y$—and $y$ *may depend on variables introduced earlier*, never on variables introduced *later*!
  - Conversely, when a **hypothesis** gives you $\forall u$, *you* get to plug in any clever value of $u$ you want; when it gives $\exists v$, the universe hands you one fixed $v$ whose existence is guaranteed.
- **Pitfall**: Letting an existential choice depend on a universally quantified variable that comes *after* it (e.g., choosing $\delta$ depending on $x$ when proving uniform continuity).

### `MOVE-03`: Contrapositive vs. Contradiction
- **Signal**:
  - Goal is $P \implies Q$, and $P$ is messy while $\neg Q$ gives concrete algebraic structure (e.g., "$x \neq 0$", "there exists an element...") $\to$ **Contrapositive** ($\neg Q \implies \neg P$).
  - Goal is a negative statement ("no such element exists", "is irrational", "is unique") $\to$ **Contradiction** (assume $P \land \neg Q$, derive $R \land \neg R$).
- **Move**: Prefer **contrapositive** over contradiction whenever possible—it keeps your assumptions clean and avoids carrying extra negation clutter.
- **Pitfall**: Using contradiction when a direct or contrapositive proof works cleanly, making the logic harder to track.

### `MOVE-04`: Reverse-Engineering Inequalities (Scratchwork Backwards)
- **Signal**: You need to prove $|A - B| < \epsilon$ by choosing a threshold $N$ or $\delta$.
- **Move**:
  1. Start in **Scratchwork** with the *target* $|A - B| < \epsilon$.
  2. Replace $|A - B|$ with something **larger and simpler** ($|A - B| \le \text{simpler expression}$).
  3. Solve $\text{simpler expression} < \epsilon$ for $n$ or $|x - x_0|$ to discover your formula for $N$ or $\delta$.
  4. In the **Polished Proof**, run the chain *forwards* starting from your discovered $N$ or $\delta$!
- **Pitfall**: Writing the backwards scratchwork in the final proof (assuming the conclusion you are trying to prove).

### `MOVE-05`: Add-and-Subtract Telescope (Triangle Inequality Bridge)
- **Signal**: You need to bound $|X - Z|$, and you know facts about $X$ relative to $Y$ and $Y$ relative to $Z$ (or $f(x)g(x) - LM$).
- **Move**: Insert a stepping stone $Y$ using $+Y - Y$:
  $$|X - Z| = |(X - Y) + (Y - Z)| \le |X - Y| + |Y - Z|.$$
  For products $a_n b_n - AB$, insert $-a_n B + a_n B$:
  $$|a_n b_n - AB| = |a_n(b_n - B) + B(a_n - A)| \le |a_n|\,|b_n - B| + |B|\,|a_n - A|.$$
- **Pitfall**: Forgetting to bound the stray coefficient $|a_n|$ by a constant (e.g., convergent sequences are bounded!).

### `MOVE-06`: $\epsilon/2$ and $\epsilon/3$ Budget Splitting
- **Signal**: Your reverse-engineered bound breaks into 2 or 3 additive pieces (often after `MOVE-05`).
- **Move**: Allocate an $\epsilon$-budget: make each of $k$ pieces strictly less than $\epsilon / k$ (taking $N = \max(N_1, \dots, N_k)$ or $\delta = \min(\delta_1, \dots, \delta_k)$) so their sum is $< \epsilon$.
- **Pitfall**: Taking $\max$ instead of $\min$ for $\delta$, or forgetting that $N$ / $\delta$ must work for *both* pieces simultaneously.

### `MOVE-07`: Induction & Strong Induction
- **Signal**: Statement is indexed by $n \in \mathbb{N}$ (recursive sequences, finite sums, $n$-fold derivatives, nested sets).
- **Move**: Prove Base Case ($n=1$ or $n=0$), assume $P(k)$ (or $P(1)\land\dots\land P(k)$ for strong induction), and explicitly rewrite $P(k+1)$ to expose the $P(k)$ piece inside it.
- **Pitfall**: Proving $P(k+1)$ from $P(k)$ in a way that implicitly assumes $k \ge 2$ without checking $k=1 \to 2$.

### `MOVE-08`: Double Inclusion & Preimage Pushing
- **Signal**: Goal is set equality $A = B$, or properties of $f^{-1}(U \cap V)$, $f(A \cup B)$, closures/interiors.
- **Move**:
  - For $A = B$, prove $A \subseteq B$ ("let $x \in A \dots$ therefore $x \in B$") and $B \subseteq A$ separately.
  - For preimages: start directly with $x \in f^{-1}(S) \iff f(x) \in S$.
- **Pitfall**: Assuming $f(A \cap B) = f(A) \cap f(B)$ or $f(f^{-1}(B)) = B$ without injectivity/surjectivity.

### `MOVE-09`: Supremum $\epsilon$-Characterization
- **Signal**: A hypothesis or goal involves $s = \sup A$ (or $\inf A$).
- **Move**: Translate $s = \sup A$ into two usable tools:
  1. **Upper bound**: $\forall a \in A,\ a \le s$.
  2. **$\epsilon$-room below $s$**: $\forall \epsilon > 0,\ \exists a \in A$ such that $s - \epsilon < a \le s$.
- **Pitfall**: Thinking $\sup A$ must belong to $A$ itself (it doesn't—consider $A = (0,1)$!).

### `MOVE-10`: Counterexample Hunting (Test Small & Pathological Cases)
- **Signal**: Asked "Is this statement true or false?" or trying to understand why a theorem needs a hypothesis.
- **Move**: Run a standard mental stress-test suite before attempting a proof:
  - Constant / zero functions, $x \mapsto |x|$ (corner), $x \mapsto x^2 \sin(1/x)$ (oscillation), Dirichlet function $\mathbf{1}_\mathbb{Q}$ (everywhere discontinuous), Thomae's popcorn function, harmonic series $\sum 1/n$, $f_n(x) = x^n$ on $[0,1]$ (pointwise vs. uniform), open vs. closed intervals $(0,1)$ vs. $[0,1]$, discrete metric vs. Euclidean metric.
- **Pitfall**: Only testing smooth polynomials on $[0,1]$, which hides almost every subtle phenomenon in analysis!

---

## Upcoming Moves to Unlock in Schröder's Track

As we progress through `tracks/schroder-analysis/SYLLABUS.md`, we will expand this toolbox with dedicated entries for:
- **`MOVE-11` (Phase 1)**: Archimedean & Density Squeezing (finding a rational inside any open interval)
- **`MOVE-12` (Phase 2)**: Passing to a Subsequence (Bolzano-Weierstrass & diagonal extraction)
- **`MOVE-13` (Phase 2)**: Cauchy Tail Control & Geometric Comparison
- **`MOVE-14` (Phase 3)**: Bisection / Nested-Interval Trap (IVT / EVT / Heine-Borel style)
- **`MOVE-15` (Phase 3)**: Mean Value Theorem Bridge ($|f(x) - f(y)| \le M|x - y|$)
- **`MOVE-16` (Phase 4)**: $3\epsilon$ Interchange Argument (uniform convergence + pointwise limit)
- **`MOVE-17` (Phase 5)**: Finite Subcover Extraction & Lebesgue Number Trick
- **`MOVE-18` (Phase 5)**: Contraction Iteration ($d(x_{n+1}, x_n) \le c^n d(x_1, x_0)$)
- **`MOVE-19` (Phase 6)**: Linearization + Remainder Control ($f(x+h) = f(x) + Lh + o(\|h\|)$)
- **`MOVE-20` (Phase 8)**: Monotone Approximation by Simple Functions & Dominated Majorant Control
