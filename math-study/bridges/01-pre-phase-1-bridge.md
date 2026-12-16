# Bridge 01: Pre-Phase 1 Essentials (`PR-06a`, `PR-06b`, `PR-07b`, `PR-03`)

Before stepping into Phase 1 of Schröder's *Analysis*, it is worth pausing for three modest-looking tools that turned out to run much of modern math.

In Baseline Diagnostic 0, your logic, quantifiers, set intuition, and series instincts were already working smoothly. The three spots that felt fuzzy were:
- pulling sets backwards through functions (`PR-06`)
- bounding distances through stepping stones (`PR-07b`)
- choosing which direction to push a proof (`PR-03`)

Almost the entire machinery of higher mathematics—universal structures (**Quest A**), infinite-dimensional approximation (**Quest B**), and probability over complex systems (**Quest D**)—is built by repeatedly composing these three moves.

Take your time reading through this bridge. We will trace the friction behind each idea, test it on concrete boundary cases, and preview how it scales up.

---

## Act I: Why Functions Behave Better Backward Than Forward (`PR-06a`, `PR-06b`)

Imagine studying continuous maps between curved spaces, linear operators between function spaces, or random variables mapping market outcomes to real numbers.

In high school, functions feel like tidy formulas sending $x$ to $f(x)$. Once you move entire *sets* through a function, however, a striking asymmetry appears: **pushing sets forward breaks structure, while pulling sets backward preserves almost everything.**

First, make sure our compass on maps is sharp. Given any function $f : X \to Y$, ask two independent questions:
- **Injective** (no input collisions): whenever $f(x_1) = f(x_2)$, must $x_1 = x_2$?
- **Surjective** (no missed targets): for every $y \in Y$, does there exist at least one $x \in X$ with $f(x) = y$?

A map satisfying both conditions is **bijective**, pairing inputs and targets one-to-one. Because injectivity and surjectivity vary independently, they form two perpendicular axes even on maps $\mathbb{R} \to \mathbb{R}$:

| | Surjective *(Hits all of $\mathbb{R}$)* | Not Surjective *(Misses part of $\mathbb{R}$)* |
| :--- | :--- | :--- |
| **Injective** *(No input collisions)* | **$f(x) = 2x + 3$** *(Bijective: every height $y$ has one $x$)* | **$f(x) = e^x$** *(Strictly increasing, so no collisions, yet values $\le 0$ are never reached)* |
| **Not Injective** *(Inputs collide)* | **$f(x) = x^3 - x$** *(Reaches every height from $-\infty$ to $+\infty$, yet $f(-1)=f(0)=f(1)=0$)* | **$f(x) = \lvert x \rvert$** *(Negative targets are missed, and $-2$ collides with $+2$)* |

Now suppose $f$ is *not* bijective—say $f(x) = x^2$ on $\mathbb{R}$, where inputs collide and negatives are missed. Beginners often assume $f^{-1}(B)$ only makes sense when $f$ has an inverse function, which breaks immediately in analysis, topology, and probability.

Hold onto this forward-compatible mental model instead: for *any* function $f : X \to Y$ and *any* target subset $B \subseteq Y$, the **preimage** $f^{-1}(B)$ is simply a **membership filter on inputs**:

$$f^{-1}(B) = \{ x \in X : f(x) \in B \}.$$

You are not trying to invert $f$ algebraically. You stand over the domain $X$ with a sieve labeled $B$ and ask each input $x$: *"Does your output $f(x)$ land inside $B$?"*

That immediately turns any preimage membership test into a test about outputs:

$$x \in f^{-1}(B) \iff f(x) \in B.$$

Try this sieve on $f(x) = x^2$:
- For $f^{-1}([1, 4])$, solve $1 \le x^2 \le 4$: both $[-2, -1]$ and $[1, 2]$ pass, so $f^{-1}([1, 4]) = [-2, -1] \cup [1, 2]$.
- For $f^{-1}([-5, -1])$, zero real squares land between $-5$ and $-1$, so $f^{-1}([-5, -1]) = \emptyset$—a perfectly valid preimage.

Now solve the mystery from Diagnostic 0 Q6: why does **preimage** preserve intersections effortlessly,

$$g^{-1}(U \cap V) = g^{-1}(U) \cap g^{-1}(V),$$

while the **forward image** equation $g(A \cap B) = g(A) \cap g(B)$ can fail?

Watch what happens when inputs collide under $g(x) = x^2$. Take disjoint sets $A = \{-2\}$ and $B = \{2\}$: since $A \cap B = \emptyset$, pushing the intersection forward gives $g(A \cap B) = \emptyset$.

Yet pushing each set forward separately produces $g(A) = \{4\}$ and $g(B) = \{4\}$, whose intersection is $\{4\} \neq \emptyset$! Two separate inputs collided at output $4$, manufacturing a fake overlap on the target side.

So $g(A \cap B) \subseteq g(A) \cap g(B)$ always holds, while the reverse inclusion can fail unless $g$ is injective.

Why can a preimage *never* break like that? Because **a function cannot send one input $x$ to two different outputs!** Each $x$ has a single output $g(x)$, so landing in both $U$ and $V$ means landing in $U$ *and* landing in $V$. Nothing collides on the way back.

Look how cleanly that turns into a proof (`PR-05` + `MOVE-08`)—every step is an $\iff$, handling both inclusions at once:

> **Proposition**: For any map $g : X \to Y$ and subsets $U, V \subseteq Y$, $g^{-1}(U \cap V) = g^{-1}(U) \cap g^{-1}(V)$.  
> **Proof**: Let $x \in X$ be arbitrary. Then
> $$\begin{aligned}
> x \in g^{-1}(U \cap V) &\iff g(x) \in U \cap V \\
> &\iff g(x) \in U \text{ and } g(x) \in V \\
> &\iff x \in g^{-1}(U) \text{ and } x \in g^{-1}(V) \\
> &\iff x \in g^{-1}(U) \cap g^{-1}(V).
> \end{aligned}$$
> Because an arbitrary element $x \in X$ lies in the left set if and only if it lies in the right set, the two sets are equal. $\square$

*(The exact same argument works for unions $g^{-1}(U \cup V) = g^{-1}(U) \cup g^{-1}(V)$ and complements $g^{-1}(Y \setminus U) = X \setminus g^{-1}(U)$.)*

That small fact powers both **Quest A** and **Quest D**. In topology, continuity is defined by open preimages $f^{-1}(V)$; in probability, random variables $X : \Omega \to \mathbb{R}$ behave cleanly under *"and / or / not"* precisely because preimages commute with set operations.

---

## Act II: Detouring Through Stepping Stones (`PR-07b`)

Very often in analysis, you want to bound $|x - z|$ below some tolerance $\epsilon > 0$, yet you have no direct handle comparing $x$ and $z$.

Instead, you have a stepping stone $y$: $x_n$ stays close to $y_n$, and $y_n$ stays close to $z$. To bridge across $y$, you reach for the **Triangle Inequality**:

$$|a + b| \le |a| + |b| \quad \text{for all } a, b \in \mathbb{R}.$$

Why does it hold? Every real number sits inside $-|a| \le a \le |a|$ and $-|b| \le b \le |b|$. Adding both bounds traps $u = a + b$ inside a symmetric sandwich with half-width $M = |a| + |b|$:

$$-M \le u \le M, \quad \text{i.e.,} \quad -(|a| + |b|) \le a + b \le |a| + |b|.$$

Why does $-M \le u \le M$ force $|u| \le M$? Unpack the two cases of $u$: if $u \ge 0$, the right bound gives $|u| = u \le M$; if $u < 0$, multiplying $-M \le u$ by $-1$ flips it to $|u| = -u \le M$.

Either way, $|u| \le M$—giving $|a + b| \le |a| + |b|$. (That sandwich rule, $-M \le u \le M \iff |u| \le M$, is worth keeping close by.)

Now plug in $a = x - y$ and $b = y - z$. The $-y$ and $+y$ cancel inside the sum, producing the distance form:

$$|x - z| = |(x - y) + (y - z)| \le |x - y| + |y - z|.$$

Geometrically along the number line: walking straight from $x$ to $z$ is never longer than detouring through a stepping stone $y$.

Notice its exact **equality vs. strict boundary**:
- If $a$ and $b$ point the **same way** (same sign, or one is $0$), nothing cancels, so $|a + b| = |a| + |b|$.
- If $a$ and $b$ point in **opposite ways** (opposite nonzero signs, like $3$ and $-2$), partial cancellation makes $|a + b| < |a| + |b|$ strictly.

The exact same detour trick also unlocks the **Reverse Triangle Inequality**:

$$\big|\,|x| - |y|\,\big| \le |x - y|.$$

Watch the sandwich again: $|x| = |(x - y) + y| \le |x - y| + |y|$ gives $|x| - |y| \le |x - y|$. Swapping $x$ and $y$ gives $|y| - |x| \le |x - y|$, or equivalently $-|x - y| \le |x| - |y|$.

Combining both bounds traps $|x| - |y|$ in $-|x - y| \le |x| - |y| \le |x - y|$, which wraps straight into $\big|\,|x| - |y|\,\big| \le |x - y|$. Intuitively, magnitudes never sit farther apart than the numbers themselves—which later proves $|x_n| \to |L|$ whenever $x_n \to L$.

Now pair the Triangle Inequality with **$\epsilon$-budget splitting** (`MOVE-05` + `MOVE-06`). Whenever you want $|x - z| < \epsilon$ and already control gaps to a stepping stone $y$, insert $+y - y$:

$$|x - z| = |(x - y) + (y - z)| \le |x - y| + |y - z| < \frac{\epsilon}{2} + \frac{\epsilon}{2} = \epsilon.$$

With *two* stepping stones $y$ and $w$, split into three terms with budget $\frac{\epsilon}{3}$ each.

In Phase 5 (**Quest B** and **Quest D**), $d(x, z) \le d(x, y) + d(y, z)$ becomes a defining axiom of *every metric space*—letting the exact same detour bound distances between continuous curves, $L^2$ signals, and probability distributions!

---

## Act III: Choosing Which Door to Open First (`PR-03`)

Our third piece closes Diagnostic 0 Q1. Facing *"If $P$, then $Q$"* ($P \implies Q$), you have three strategic doors into the proof (`MOVE-03`):

| Strategy | What You Assume | What You Deduce | When to Reach for This Door |
| :--- | :--- | :--- | :--- |
| **Direct** | Assume $P$ | Prove $Q$ | $P$ gives you clean formulas or algebraic handles you can push forward effortlessly |
| **Contrapositive** | Assume $\neg Q$ | Prove $\neg P$ | $P$ is awkward to unpack directly, while negating $Q$ hands you crisp structure |
| **Contradiction** | Assume $P$ and $\neg Q$ | Reach an impossibility ($R \land \neg R$) | The claim is negative or asserts uniqueness/non-existence (*"irrational"*, *"no smallest..."*, *"unique"*) |

Revisit Diagnostic 0 Q1: *"For any integer $n$, if $n^2$ is even, then $n$ is even."* Starting **directly** from *"Assume $n^2 = 2k$"* stalls because taking $\sqrt{2k}$ drags you out of the clean integers!

Flipping to the **contrapositive** ($\neg Q \implies \neg P$) rewrites the task as *"If $n$ is odd, then $n^2$ is odd"*, handing you clean algebra immediately:
- Assume $n$ is odd, so $n = 2k + 1$ for some $k \in \mathbb{Z}$.
- Expand directly: $n^2 = (2k + 1)^2 = 4k^2 + 4k + 1 = 2(2k^2 + 2k) + 1$.
- Since $2k^2 + 2k$ is an integer, $n^2$ is odd.
- By contrapositive equivalence, whenever $n^2$ is even, $n$ must be even. $\square$

Whenever a direct proof stalls behind a square, a limit, or a negation, peek through the contrapositive door first.

---

## Quick Note Before We Practice (`PR-12a`)

One quick note from Diagnostic 0 Q13: your dot product $(1, 2) \cdot (3, -1) = 1(3) + 2(-1) = 1$ was exact.

For the Euclidean norm of $u = (1, 2)$, sum the squares of $u$'s own components: $\|u\| = \sqrt{1^2 + 2^2} = \sqrt{5}$ (which returns in Module 1.3 for complex numbers in $\mathbb{R}^2$).

---

## Ready for Practice

When you finish reading, open **Math Practice Studio** on **`01-bridge-pre-phase-1`** to run through the short **"Bridge 01: Pre-Phase 1 Essentials"** set and unlock Phase 1!
