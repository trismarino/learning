# Bridge 01: Pre-Phase 1 Essentials (`PR-06a`, `PR-06b`, `PR-07b`, `PR-03`)

Before stepping into Phase 1 of Schröder's *Analysis*, it is worth pausing for a short story about three modest-looking tools that turned out to be far bigger than anyone originally suspected.

In Baseline Diagnostic 0, your core logic, quantifiers, set intuition, and series instincts were already working nicely. What felt blank or rusty fell into three compact spots: **pulling sets backwards through functions (`PR-06`)**, **bounding distances through stepping stones (`PR-07b`)**, and **choosing which direction to push a proof (`PR-03`)**. At first glance, those look like routine warm-up exercises from an undergraduate transitions course. Yet if you zoom out toward where you want to go—universal structures and topology (**Quest A**), infinite-dimensional spaces and approximation (**Quest B**), and probability over complex systems (**Quest D**)—you quickly notice something remarkable: almost the entire machinery of higher mathematics is built by repeatedly composing these exact three moves.

Take your time reading through this bridge. Rather than rushing straight to symbols, we will trace the conflict behind each idea, watch how it behaves on concrete patterns and boundary cases, and see how it naturally expands into the larger worlds ahead.

---

## Act I: Why Functions Behave Better Backward Than Forward (`PR-06a`, `PR-06b`)

Imagine you are trying to build a mathematical theory of maps between worlds—continuous maps between curved spaces, linear operators between function spaces, or random variables mapping outcomes of a complex market to real numbers. In high school, functions feel like tidy algebraic formulas that take an input $x$ and spit out an output $f(x)$. Once you start moving entire *collections* of points through a function, however, an unexpected asymmetry shows up: **pushing sets forward through a function breaks structure, while pulling sets backward preserves almost everything.**

Before seeing why, let us make sure our compass on maps themselves is sharp. Given any function $f : X \to Y$, we can ask two completely independent questions about how inputs in $X$ land inside the target set $Y$. First, can two distinct inputs ever collide on the same output? When they never do—that is, whenever $f(x_1) = f(x_2)$ forces $x_1 = x_2$—we call $f$ **injective**. Second, does every element of the target world $Y$ actually get hit by at least one input? When $\forall y \in Y,\ \exists x \in X$ with $f(x) = y$, we call $f$ **surjective**. A map that satisfies both conditions—no collisions and no missed targets—is **bijective**, meaning inputs and targets pair up one-to-one.

What makes these two properties so instructive is that they vary independently along two perpendicular axes. Even restricting to familiar functions $\mathbb{R} \to \mathbb{R}$, sliding along either axis produces four completely different geometric behaviors:

| | Surjective *(Hits all of $\mathbb{R}$)* | Not Surjective *(Misses part of $\mathbb{R}$)* |
| :--- | :--- | :--- |
| **Injective** *(No input collisions)* | **$f(x) = 2x + 3$** *(Bijective: every height $y$ has one $x$)* | **$f(x) = e^x$** *(Strictly increasing, so no collisions, yet values $\le 0$ are never reached)* |
| **Not Injective** *(Inputs collide)* | **$f(x) = x^3 - x$** *(Reaches every height from $-\infty$ to $+\infty$, yet $f(-1)=f(0)=f(1)=0$)* | **$f(x) = \lvert x \rvert$** *(Negative targets are missed, and $-2$ collides with $+2$)* |

Now suppose $f$ is *not* bijective—say $f(x) = x^2$ on $\mathbb{R}$, where inputs collide constantly and negative targets are missed entirely. A common beginner trap is thinking that the notation $f^{-1}(B)$ only makes sense when $f$ has an inverse function. That fragile habit has to be thrown out almost immediately in real analysis, topology, and probability.

Instead, hold onto this forward-compatible mental model: for *any* function $f : X \to Y$ and *any* target subset $B \subseteq Y$, the **preimage** $f^{-1}(B)$ is simply a **membership filter on the inputs**:
$$f^{-1}(B) = \{ x \in X : f(x) \in B \}.$$
You are not trying to "undo" $f$ as a formula. You are standing over the domain $X$, holding a sieve labeled $B$, and asking each input $x$: *"Does your output $f(x)$ land inside $B$?"* If yes, keep $x$; if no, discard it. Notice how cleanly that translates any preimage membership statement into a statement about outputs:
$$x \in f^{-1}(B) \iff f(x) \in B.$$

Test this filter on concrete intervals using $f(x) = x^2$. Asking for $f^{-1}([1, 4])$ just asks which real numbers $x$ satisfy $1 \le x^2 \le 4$. Both $[-2, -1]$ and $[1, 2]$ pass the filter, so $f^{-1}([1, 4]) = [-2, -1] \cup [1, 2]$. What if the target set misses the range completely, like $f^{-1}([-5, -1])$? No real square lies between $-5$ and $-1$, so zero inputs pass the filter—meaning $f^{-1}([-5, -1]) = \emptyset$, a perfectly valid preimage.

Here is the deeper mystery from Diagnostic 0 Q6: why does **preimage** preserve intersections without blinking,
$$g^{-1}(U \cap V) = g^{-1}(U) \cap g^{-1}(V),$$
whereas the **forward image** identity $g(A \cap B) = g(A) \cap g(B)$ can fail?

Watch what happens when inputs collide. Let $g(x) = x^2$, and pick two completely disjoint input sets $A = \{-2\}$ and $B = \{2\}$. Their intersection $A \cap B$ is empty, so pushing that empty intersection forward gives $g(A \cap B) = \emptyset$. Yet pushing each set forward separately gives $g(A) = \{4\}$ and $g(B) = \{4\}$, whose intersection is $\{4\} \neq \emptyset$! Two separate inputs collided at the same output $4$, manufacturing a fake overlap on the target side. That tells us the exact boundary of the forward-image identity: $g(A \cap B) \subseteq g(A) \cap g(B)$ always holds, while the reverse inclusion $g(A) \cap g(B) \subseteq g(A \cap B)$ can fail unless $g$ is injective (no collisions allowed).

Why can't a preimage ever suffer that kind of split? Because **a function is forbidden from sending one input to two different outputs!** Each $x \in X$ has a single, unambiguous output $g(x)$. So asking whether $g(x)$ lands in both $U$ and $V$ is logically identical to asking whether $g(x)$ lands in $U$ *and* $g(x)$ lands in $V$. Nothing collides on the way back.

Let us watch that insight turn into a clean proof—using double inclusion (`PR-05` + `MOVE-08`). On scratch paper, our goal is set equality $g^{-1}(U \cap V) = g^{-1}(U) \cap g^{-1}(V)$, which normally means proving $\subseteq$ and $\supseteq$ separately. Because every step in the preimage filter is an "if and only if" ($\iff$), we can actually run both directions in one crisp chain:

> **Proposition**: For any map $g : X \to Y$ and subsets $U, V \subseteq Y$, $g^{-1}(U \cap V) = g^{-1}(U) \cap g^{-1}(V)$.  
> **Proof**: Let $x \in X$ be arbitrary. Then
> $$\begin{aligned}
> x \in g^{-1}(U \cap V) &\iff g(x) \in U \cap V \\
> &\iff g(x) \in U \text{ and } g(x) \in V \\
> &\iff x \in g^{-1}(U) \text{ and } x \in g^{-1}(V) \\
> &\iff x \in g^{-1}(U) \cap g^{-1}(V).
> \end{aligned}$$
> Because an arbitrary element $x \in X$ lies in the left set if and only if it lies in the right set, the two sets are equal. $\square$

*(Notice the exact same argument works for unions $g^{-1}(U \cup V) = g^{-1}(U) \cup g^{-1}(V)$ and complements $g^{-1}(Y \setminus U) = X \setminus g^{-1}(U)$.)*

That seemingly small fact is why preimages quietly run the world in **Quest A** and **Quest D**. When you reach general topology, a map $f : X \to Y$ is defined as continuous precisely when $f^{-1}(V)$ is open for every open set $V \subseteq Y$—and preimages preserving $\cap$ and $\cup$ is what guarantees compositions and algebraic operations on open sets behave cleanly. Even later, in measure-theoretic probability, a random variable $X : \Omega \to \mathbb{R}$ is just a function whose preimage $X^{-1}(B)$ of every reasonable interval $B$ is a measurable event—so "the probability that $X \in U \text{ and } X \in V$" works cleanly precisely because preimages commute with set operations!

---

## Act II: Detouring Through Stepping Stones (`PR-07b`)

Now turn to a second recurring problem in analysis. Very often you want to prove that two quantities $x$ and $z$ are close—that $|x - z|$ is smaller than some tolerance $\epsilon > 0$—yet you know nothing directly about how $x$ relates to $z$. What you *do* have is an intermediate quantity $y$: maybe $x_n$ is close to $y_n$, and $y_n$ is close to $z$, or maybe you are comparing a complicated real system $x$ to a finite approximation $y$, which in turn sits close to an ideal limit $z$.

To bridge from $x$ to $z$ through $y$, you rely on one of the simplest yet deepest inequalities in mathematics—the **Triangle Inequality**:
$$|a + b| \le |a| + |b| \quad \text{for all } a, b \in \mathbb{R}.$$
Why does it hold? Every real number sits between minus its magnitude and plus its magnitude: $-|a| \le a \le |a|$ and $-|b| \le b \le |b|$. Adding those two inequalities side by side traps the sum $u = a + b$ inside a symmetric sandwich around zero with half-width $M = |a| + |b|$:
$$-M \le u \le M, \quad \text{i.e.,} \quad -(|a| + |b|) \le a + b \le |a| + |b|.$$
To see why $-M \le u \le M$ always forces $|u| \le M$, unpack the two sides of the sandwich one at a time. The right side already says $u \le M$. The left side says $-M \le u$, and multiplying both sides by $-1$ (which flips the inequality sign) gives $-u \le M$. Now check whichever sign $u$ happens to have: if $u \ge 0$, then $|u| = u \le M$; if $u < 0$, then $|u| = -u \le M$. Either way, $|u| \le M$—which is $|a + b| \le |a| + |b|$. (That two-sided sandwich rule, $-M \le u \le M \iff |u| \le M$, is one you will reuse constantly whenever an inequality needs to be wrapped into an absolute value.)

If you set $a = x - y$ and $b = y - z$, something magical happens inside the sum: the $-y$ and $+y$ cancel, leaving $a + b = x - z$. The Triangle Inequality immediately turns into its distance form:
$$|x - z| = |(x - y) + (y - z)| \le |x - y| + |y - z|.$$
Think geometrically about walking along the real line: going straight from $x$ to $z$ can never be longer than detouring from $x$ to a stepping stone $y$ and then from $y$ to $z$.

Just as important as the inequality itself is knowing its **boundary**—when does equality hold, and when is the inequality strict? Walk on the number line to see it immediately. If $a = 3$ and $b = 2$ (both positive), you take $3$ steps right and $2$ more steps right, so $|3 + 2| = 5 = |3| + |2|$. If both are negative, both step left and again add cleanly. Even if one is $0$, nothing cancels. **Equality $|a + b| = |a| + |b|$ holds if and only if $a$ and $b$ have the same sign (or at least one is $0$).** By contrast, if $a = 3$ and $b = -2$, your second step doubles back against the first, partially canceling it: $|3 + (-2)| = 1 < 3 + 2 = 5$. Thus **strict inequality $|a + b| < |a| + |b|$ holds if and only if $a$ and $b$ have opposite signs and neither is $0$.**

Notice also a useful twin that comes straight from the same detour idea—the **Reverse Triangle Inequality**:
$$\big|\,|x| - |y|\,\big| \le |x - y|.$$
Why do those outer absolute-value bars show up on the left? Watch the exact same sandwich rule in action. First, write $|x| = |(x - y) + y| \le |x - y| + |y|$ and subtract $|y|$ from both sides to get $|x| - |y| \le |x - y|$. Next, swap the roles of $x$ and $y$ to get $|y| - |x| \le |y - x| = |x - y|$; multiplying both sides by $-1$ flips that to $-|x - y| \le |x| - |y|$. Putting both bounds together sandwiches $|x| - |y|$ between $-|x - y|$ and $+|x - y|$:
$$-|x - y| \le |x| - |y| \le |x - y|.$$
By our sandwich equivalence, that becomes $\big|\,|x| - |y|\,\big| \le |x - y|$. Intuitively, it says the gap between two magnitudes can never exceed the distance between the numbers themselves—which will guarantee later that if $x_n \to L$, then $|x_n| \to |L|$.

Now watch how the Triangle Inequality pairs with **$\epsilon$-budget splitting** (`MOVE-05` + `MOVE-06`) in practice. Suppose you know $|x - y| < \frac{\epsilon}{2}$ and $|y - z| < \frac{\epsilon}{2}$, and you want $|x - z| < \epsilon$. On scratch paper, whenever you see two separate distances you *do* control and a gap $|x - z|$ you *want* to control, your signal is to insert $+y - y$ inside the absolute value:
$$|x - z| = |(x - y) + (y - z)| \le |x - y| + |y - z| < \frac{\epsilon}{2} + \frac{\epsilon}{2} = \epsilon.$$
If you have *two* stepping stones $y$ and $w$ instead of one, you telescope $(x - y) + (y - w) + (w - z)$ and give each of the three pieces a budget of $\frac{\epsilon}{3}$.

And notice where this simple stepping-stone rule goes long-term (**Quest B** and **Quest D**): in Phase 5, the Triangle Inequality $d(x, z) \le d(x, y) + d(y, z)$ becomes one of the three axioms defining *every metric space*—meaning the exact same $\epsilon/2$ detour move lets you bound distances between continuous functions, $L^2$ signals, PDE approximations, or probability distributions on high-dimensional spaces!

---

## Act III: Choosing Which Door to Open First (`PR-03`)

Our third piece closes the loop on Diagnostic 0 Q1. Whenever you face a theorem shaped like *"If $P$, then $Q$"* ($P \implies Q$), you have three strategic doors into the proof (`MOVE-03`):

| Strategy | What You Assume | What You Deduce | When to Reach for This Door |
| :--- | :--- | :--- | :--- |
| **Direct** | Assume $P$ | Prove $Q$ | $P$ gives you clean formulas or algebraic handles you can push forward effortlessly |
| **Contrapositive** | Assume $\neg Q$ | Prove $\neg P$ | $P$ is awkward to unpack directly, while negating $Q$ hands you crisp structure |
| **Contradiction** | Assume $P$ and $\neg Q$ | Reach an impossibility ($R \land \neg R$) | The claim is negative or asserts uniqueness/non-existence (*"irrational"*, *"no smallest..."*, *"unique"*) |

Look back at Diagnostic 0 Q1: *"For any integer $n$, if $n^2$ is even, then $n$ is even."* You immediately spotted the bug when someone assumed the conclusion ($n$ is even) instead of starting from a valid premise. Why does a **direct** proof starting with *"Assume $n^2$ is even, so $n^2 = 2k$"* feel so sticky? Because to talk about $n$, you'd have to take $\sqrt{2k}$, dragging yourself out of the clean integers into square roots!

Flipping to the **contrapositive** ($\neg Q \implies \neg P$) turns the statement into: *"If $n$ is odd, then $n^2$ is odd."* Suddenly the assumption hands you clean integer algebra right on line 1:
- Assume $n$ is odd, so $n = 2k + 1$ for some $k \in \mathbb{Z}$.
- Expand directly: $n^2 = (2k + 1)^2 = 4k^2 + 4k + 1 = 2(2k^2 + 2k) + 1$.
- Since $2k^2 + 2k$ is an integer, $n^2$ is odd.
- By contrapositive equivalence, whenever $n^2$ is even, $n$ must be even. $\square$

Whenever a direct proof stalls on line 2 because the hypothesis hides behind a square, a limit, or a negation, pause and peek through the contrapositive door—often the algebra reverses effortlessly.

---

## Quick Note Before We Practice (`PR-12a`)

One tiny loose end from Diagnostic 0 Q13: your dot product $(1, 2) \cdot (3, -1) = 1(3) + 2(-1) = 1$ was exact. For the Euclidean norm of $u = (1, 2)$, remember it sums the squares of $u$'s own components: $\|u\| = \sqrt{1^2 + 2^2} = \sqrt{5}$ (you'll see that norm again in Module 1.3 when we look at complex numbers as points in $\mathbb{R}^2$).

---

## Ready for Practice

When you finish reading, let me know how this flowing style felt and tell me whenever you'd like me to bring up the **Math Practice Studio** (`http://127.0.0.1:8765`) so you can run through the short **"Bridge 01: Pre-Phase 1 Essentials"** set and unlock Phase 1!
