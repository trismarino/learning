# Bridge 01: Pre-Phase 1 Essentials (`PR-06a`, `PR-06b`, `PR-07b`, `PR-03`)

**Estimated Time**: ~10 minutes  
**Purpose**: Clear the small foundation gaps surfaced in Baseline Diagnostic 0 so you can start Phase 1 (`AN-1.1`–`AN-1.6`) with zero hidden friction.

---

## The Conflict & Early Foreshadowing

Almost every proof in Real Analysis rests on three surprisingly simple moves:
1. **Pulling sets backwards through functions (`PR-06b`)**—because forward images collide and break, whereas preimages never do.
2. **Detouring through a stepping stone (`PR-07b`)**—splitting one big distance $|x - z|$ into two or three controllable pieces via the Triangle Inequality.
3. **Picking the cleanest proof direction (`PR-03`)**—knowing when to flip $P \implies Q$ around rather than forcing an awkward direct path.

**Early Foreshadowing**: These aren't just "Chapter 0 warm-ups." Pulling sets backwards becomes the **definition of continuity** in Topology (Phase 5) and **measurability** in Measure Theory (Phase 8); the Triangle Inequality becomes the **defining axiom of all metric spaces**; and contrapositive flips unlock compactness and uniqueness proofs everywhere.

---

## Part 1: Functions, Injectivity/Surjectivity & Preimages (`PR-06a`, `PR-06b`)

### 1A. The 2$\times$2 Map Axis (`Injective` $\times$ `Surjective`)

Let $f : X \to Y$.
- **Injective**: Different inputs never collide on the same output.  
  $$f(x_1) = f(x_2) \implies x_1 = x_2 \quad \text{(equivalently, } x_1 \neq x_2 \implies f(x_1) \neq f(x_2)\text{)}.$$
- **Surjective**: Every target in $Y$ gets hit at least once.  
  $$\forall y \in Y,\ \exists x \in X \text{ such that } f(x) = y.$$
- **Bijective**: Both injective and surjective (every target has *exactly one* input).

Notice how **varying a function along these two independent axes** produces four distinct behaviors for $\mathbb{R} \to \mathbb{R}$:

| | Surjective (Hits all of $\mathbb{R}$) | Not Surjective (Misses some of $\mathbb{R}$) |
| :--- | :--- | :--- |
| **Injective** *(No input collisions)* | **$f(x) = 2x + 3$** *(Bijective)* | **$f(x) = e^x$** *(Always $> 0$, misses $\le 0$)* |
| **Not Injective** *(Inputs collide)* | **$f(x) = x^3 - x$** *(Hits $\mathbb{R}$, but $f(-1)=f(0)=f(1)=0$)* | **$f(x) = \|x\|$** *(Misses $< 0$, and $f(-2)=f(2)$)* |

### 1B. Preimages Without Invertibility (`PR-06b`)

- **Fragile Shortcut to Avoid**: *"Thinking $f^{-1}(B)$ only makes sense when $f$ has an inverse function."*
- **Forward-Compatible Mental Model**: For *any* function $f : X \to Y$ and *any* target subset $B \subseteq Y$, the **preimage** $f^{-1}(B)$ is simply a **membership filter on inputs**:
  $$f^{-1}(B) = \{ x \in X : f(x) \in B \}.$$
  You don't invert $f$—you just ask every input $x \in X$: *"Does your output land inside $B$?"* So:
  $$x \in f^{-1}(B) \iff f(x) \in B.$$

**Concrete Pattern**: Let $f : \mathbb{R} \to \mathbb{R}$ be $f(x) = x^2$ (not invertible!).
- $f^{-1}([1, 4]) = \{x \in \mathbb{R} : 1 \le x^2 \le 4\} = [-2, -1] \cup [1, 2]$.
- $f^{-1}([-5, -1]) = \{x \in \mathbb{R} : -5 \le x^2 \le -1\} = \emptyset$ (valid preimage—just empty!).

### 1C. Contrastive Boundary: Why Preimages Are Cleaner Than Forward Images

Why does $g^{-1}(U \cap V) = g^{-1}(U) \cap g^{-1}(V)$ **always** hold, while $g(A \cap B) = g(A) \cap g(B)$ **can fail**?

- **Forward image failure (input collision)**: Let $g(x) = x^2$, $A = \{-2\}$, $B = \{2\}$.
  - $A \cap B = \emptyset \implies g(A \cap B) = \emptyset$.
  - Yet $g(A) = \{4\}$ and $g(B) = \{4\}$, so $g(A) \cap g(B) = \{4\} \neq \emptyset$!  
  *(Two disjoint input sets collided onto the same output $4$.)*
- **Why preimage never breaks**: Each input $x$ produces **only one** output $g(x)$ (that's the definition of a function!). So asking *"does $g(x)$ land in both $U$ and $V$?"* is identical to asking *"does $g(x)$ land in $U$, AND does $g(x)$ land in $V$?"*

#### Worked Example (`PR-05` + `MOVE-08`): Prove $g^{-1}(U \cap V) = g^{-1}(U) \cap g^{-1}(V)$
- **Human Scratchwork**: Goal is set equality ($A = B$), so use double inclusion (`MOVE-08`). Since both sides are governed by `iff` ($\iff$) via the membership filter $x \in g^{-1}(S) \iff g(x) \in S$, one clean chain of equivalences proves both $\subseteq$ and $\supseteq$ at once!
- **Polished Proof**: Let $x \in X$ be arbitrary. Then:
  $$\begin{aligned}
  x \in g^{-1}(U \cap V) &\iff g(x) \in U \cap V \\
  &\iff g(x) \in U \ \text{ and }\ g(x) \in V \\
  &\iff x \in g^{-1}(U) \ \text{ and }\ x \in g^{-1}(V) \\
  &\iff x \in g^{-1}(U) \cap g^{-1}(V).
  \end{aligned}$$
  Since an arbitrary $x \in X$ belongs to the left side if and only if it belongs to the right side, $g^{-1}(U \cap V) = g^{-1}(U) \cap g^{-1}(V)$. $\square$

---

## Part 2: Triangle Inequality & $\epsilon$-Budget Splitting (`PR-07b`)

- **Forward-Compatible Mental Model**: For all $a, b \in \mathbb{R}$,
  $$|a + b| \le |a| + |b|.$$
  Setting $a = x - y$ and $b = y - z$ (so $a + b = x - z$ via the $+y - y$ telescope, `MOVE-05`) gives the distance form:
  $$|x - z| \le |x - y| + |y - z|.$$
  **Picture**: Detouring from $x$ to $z$ through a stepping stone $y$ can never be shorter than going straight from $x$ to $z$. (In Phase 5, this exact rule defines every **metric space** $d(x, z) \le d(x, y) + d(y, z)$.)

- **Why It's True (2-Line Proof)**: Since $-|a| \le a \le |a|$ and $-|b| \le b \le |b|$, adding the inequalities gives $-(|a| + |b|) \le a + b \le |a| + |b|$, which means $|a + b| \le |a| + |b|$.

- **Boundary Check (`=` vs. `<`)**:
  - **Equality** $|a + b| = |a| + |b|$ holds iff $a$ and $b$ have the **same sign** (or at least one is $0$): on the number line, both steps walk in the same direction.
  - **Strict inequality** $|a + b| < |a| + |b|$ holds iff $a$ and $b$ have **opposite signs** (neither is $0$): the steps partially cancel!
  - **Sibling (Reverse Triangle Inequality)**: $||x| - |y|| \le |x - y|$ (useful when proving $|x_n| \to |L|$).

#### Worked Example (`MOVE-05` + `MOVE-06`): $\epsilon/2$ Stepping-Stone Bound
- **Problem**: Suppose $|x - y| < \frac{\epsilon}{2}$ and $|y - z| < \frac{\epsilon}{2}$. Show $|x - z| < \epsilon$.
- **Human Scratchwork**: We have pieces relating $x$ to $y$ and $y$ to $z$, and want $x$ to $z$. Signal $\to$ `MOVE-05` (add and subtract $y$ inside $|x - z|$) + `MOVE-06` (both halves share the $\epsilon/2$ budget).
- **Polished Proof**:
  $$|x - z| = |(x - y) + (y - z)| \le |x - y| + |y - z| < \frac{\epsilon}{2} + \frac{\epsilon}{2} = \epsilon. \quad \square$$

---

## Part 3: Choosing Proof Strategies (`PR-03`)

To prove an implication $P \implies Q$, you always have three strategic doors (`MOVE-03`):

| Strategy | Starting Assumption | Target | Reach for It When... |
| :--- | :--- | :--- | :--- |
| **Direct** | Assume $P$ | Prove $Q$ | $P$ gives concrete formulas/structure you can push forward cleanly |
| **Contrapositive** | Assume $\neg Q$ | Prove $\neg P$ | $P$ is awkward to unpack (e.g., $n^2$ even), while $\neg Q$ gives clean algebra ($n$ odd) |
| **Contradiction** | Assume $P \land \neg Q$ | Derive $R \land \neg R$ | The claim is negative/non-existence (*"irrational"*, *"no smallest..."*, *"unique"*) |

#### Worked Example (Closing Diagnostic 0 Q1): *"If $n^2$ is even, then $n$ is even."*
- **Why not direct?** Starting with $n^2 = 2k$ forces taking $\sqrt{2k}$, which leaves integers behind.
- **Contrapositive flip**: Prove instead *"If $n$ is odd, then $n^2$ is odd."*
- **Polished Proof**: Assume $n$ is odd, so $n = 2k + 1$ for some $k \in \mathbb{Z}$. Then:
  $$n^2 = (2k + 1)^2 = 4k^2 + 4k + 1 = 2(2k^2 + 2k) + 1,$$
  which is odd. By contrapositive equivalence, if $n^2$ is even, then $n$ must be even. $\square$

---

## Quick Note on `PR-12a` (Closing Q13)
In Diagnostic 0 Q13, your dot product $(1, 2) \cdot (3, -1) = 1(3) + 2(-1) = 1$ was exact. For the Euclidean norm of $u = (1, 2)$, remember we sum the squares of $u$'s components:
$$\|u\| = \sqrt{1^2 + 2^2} = \sqrt{5} \quad (\text{not } \sqrt{13}).$$

---

## Next Step: Clear the Pre-Phase 1 Gate
Refresh the **Math Practice Studio** at `http://127.0.0.1:8765`, pick **"Bridge 01: Pre-Phase 1 Essentials"** in the top dropdown, work through the 8 interactive items (use **Check** / **Hint** as needed), and click **Save Attempt to Workspace**.
