# Bridge 01: Pre-Phase 1 Essentials

Before starting real analysis, three modest-looking tools carry most of the weight ahead: pulling sets backward through functions, bounding distances through stepping stones, and choosing which direction to push a proof.

You already have solid instincts for logic, quantifiers, sets, and series. This bridge sharpens the three spots that felt fuzzy so the next chapters build smoothly without hidden friction.

---

## Functions Backward and Forward: Preimages

Think about $f(x) = x^2$ on $\mathbb{R}$. Moving individual numbers forward is straightforward, yet the moment you move entire *sets* through a function, a striking asymmetry appears: pushing sets forward can break structure, while pulling sets backward preserves almost everything.

Before looking at sets, keep two independent properties of any function $f : X \to Y$ sharp:

- **Injective** (no input collisions): whenever $f(x_1) = f(x_2)$, we must have $x_1 = x_2$.
- **Surjective** (no missed targets): for every $y \in Y$, some $x \in X$ satisfies $f(x) = y$.
- **Bijective**: both injective and surjective at once, pairing inputs and targets one-to-one.

Even on functions from $\mathbb{R}$ to $\mathbb{R}$, all four combinations occur independently:

- **Injective and surjective**: $f(x) = 2x + 3$ hits every height exactly once.
- **Injective only**: $f(x) = e^x$ never collides, yet misses every value $\le 0$.
- **Surjective only**: $f(x) = x^3 - x$ hits every height, yet sends $-1, 0, 1$ all to $0$.
- **Neither**: $f(x) = |x|$ misses negative targets and sends $-2$ and $2$ to the same output.

Now suppose $f$ is not bijective, such as $f(x) = x^2$. It is tempting to assume $f^{-1}(B)$ only makes sense when $f$ has an inverse function. Drop that habit early. For *any* function $f : X \to Y$ and *any* target subset $B \subseteq Y$, the **preimage** $f^{-1}(B)$ is simply a **membership sieve on the domain**:

> **In symbols:**
> $$f^{-1}(B) = \{ x \in X : f(x) \in B \}$$
> *(Equivalently: $x \in f^{-1}(B) \iff f(x) \in B$.)*

Stand over the domain $X$ with a sieve labeled $B$ and test each input $x$: does its output $f(x)$ land inside $B$? On $f(x) = x^2$:

- $f^{-1}([1, 4]) = [-2, -1] \cup [1, 2]$, because both intervals square into $[1, 4]$.
- What about $f^{-1}([-5, -1])$? Since no real square lands below $0$, the sieve catches nothing and returns $\emptyset$, which is still a completely valid preimage.

That sieve picture explains why pulling intersections backward always works, while pushing intersections forward can fail. Test $g(x) = x^2$ on disjoint sets $A = \{-2\}$ and $B = \{2\}$. Their intersection is empty, so $g(A \cap B) = \emptyset$. Yet pushing each set forward separately yields $g(A) = \{4\}$ and $g(B) = \{4\}$, whose intersection is $\{4\} \neq \emptyset$. Two different inputs collided at output $4$ and manufactured a fake overlap.

<svg viewBox="0 0 600 185" role="img" aria-label="Comparison showing forward image collision on g(x) = x^2 versus clean preimage filtering">
  <defs>
    <marker id="br-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--hub-accent, #60a5fa)"/>
    </marker>
    <marker id="br-muted-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--hub-muted, #98a2b8)"/>
    </marker>
  </defs>
  <rect x="18" y="18" width="268" height="149" rx="12" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="152" y="42" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">Forward image: inputs collide</text>
  <circle cx="72" cy="80" r="19" fill="var(--hub-surface-alt, #202636)" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.5"/>
  <text x="72" y="85" text-anchor="middle" fill="currentColor" font-size="12">-2</text>
  <text x="72" y="109" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">set A</text>
  <circle cx="72" cy="134" r="19" fill="var(--hub-surface-alt, #202636)" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.5"/>
  <text x="72" y="139" text-anchor="middle" fill="currentColor" font-size="12">+2</text>
  <text x="72" y="161" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">set B</text>
  <line x1="94" y1="84" x2="188" y2="104" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.6" marker-end="url(#br-muted-arrow)"/>
  <line x1="94" y1="130" x2="188" y2="112" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.6" marker-end="url(#br-muted-arrow)"/>
  <circle cx="216" cy="107" r="22" fill="var(--hub-surface-alt, #202636)" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.8"/>
  <text x="216" y="112" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">4</text>
  <text x="216" y="144" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">A ∩ B = ∅, yet</text>
  <text x="216" y="157" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">g(A) ∩ g(B) = {4}</text>

  <rect x="314" y="18" width="268" height="149" rx="12" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="448" y="42" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">Preimage: one output per x</text>
  <circle cx="372" cy="107" r="22" fill="var(--hub-surface-alt, #202636)" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.8"/>
  <text x="372" y="112" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">x</text>
  <text x="372" y="145" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">single point</text>
  <line x1="398" y1="107" x2="466" y2="107" stroke="var(--hub-accent, #60a5fa)" stroke-width="2" marker-end="url(#br-arrow)"/>
  <text x="432" y="96" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="12" font-weight="600">g(x)</text>
  <circle cx="508" cy="107" r="30" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.5" stroke-dasharray="4 3"/>
  <circle cx="534" cy="107" r="30" fill="none" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.5" stroke-dasharray="4 3"/>
  <text x="498" y="88" text-anchor="middle" fill="currentColor" font-size="11.5">U</text>
  <text x="545" y="88" text-anchor="middle" fill="currentColor" font-size="11.5">V</text>
  <circle cx="521" cy="107" r="5" fill="var(--hub-accent, #60a5fa)"/>
  <text x="520" y="154" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">g(x) ∈ U ∩ V ⇔ g(x) ∈ U and V</text>
</svg>

Why can a preimage never manufacture a fake overlap? Because a function sends each input $x$ to a single output $g(x)$. If $g(x)$ lands inside $U \cap V$, it simply lies inside $U$ and inside $V$. Every step is reversible:

> **In symbols:** For any map $g : X \to Y$ and subsets $U, V \subseteq Y$, $g^{-1}(U \cap V) = g^{-1}(U) \cap g^{-1}(V)$.
>
> **Proof:** Let $x \in X$ be arbitrary. Then
>
> $$\begin{aligned}
> x \in g^{-1}(U \cap V) &\iff g(x) \in U \cap V \\
> &\iff g(x) \in U \text{ and } g(x) \in V \\
> &\iff x \in g^{-1}(U) \text{ and } x \in g^{-1}(V) \\
> &\iff x \in g^{-1}(U) \cap g^{-1}(V).
> \end{aligned}$$
>
> Since an arbitrary $x \in X$ belongs to the left set if and only if it belongs to the right set, the two sets are equal. $\square$

The exact same three-line check works for unions and complements too. Keep that backward-filtering view front and center: later, both continuity on abstract spaces and random variables in probability rely directly on preimages preserving intersections, unions, and complements without needing an inverse function.

---

## Stepping Stones: The Triangle Inequality

Often you want to prove that two numbers $x$ and $z$ sit closer than some tolerance $\epsilon$, yet you have no formula comparing $x$ and $z$ directly. Instead, you know $x$ sits close to an intermediate stepping stone $y$, and $y$ sits close to $z$.

The **Triangle Inequality** bridges across that stepping stone:

> **In symbols:**
> $$|a + b| \le |a| + |b| \quad \text{for all } a, b \in \mathbb{R}.$$

Why is it guaranteed? Every real number lies inside $-|a| \le a \le |a|$ and $-|b| \le b \le |b|$. Adding both pairs traps $a + b$ in a symmetric sandwich with half-width $M = |a| + |b|$:

$$-(|a| + |b|) \le a + b \le |a| + |b|.$$

Unpacking the two sign cases of $u = a + b$ shows that $-M \le u \le M$ is exactly the same statement as $|u| \le M$ (when $u \ge 0$, take the right side; when $u < 0$, negate the left side).

Now substitute $a = x - y$ and $b = y - z$ so the middle terms cancel. Walking straight from $x$ to $z$ is never longer than detouring through $y$:

<svg viewBox="0 0 600 132" role="img" aria-label="Number line showing direct distance |x - z| bounded by detour |x - y| + |y - z|">
  <line x1="40" y1="86" x2="560" y2="86" stroke="var(--hub-border, #2a3142)" stroke-width="2"/>
  <path d="M 130 86 Q 290 22 450 86" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="2.2"/>
  <text x="290" y="42" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="12.5" font-weight="600">direct: |x - z|</text>
  <line x1="130" y1="98" x2="310" y2="98" stroke="var(--hub-muted, #98a2b8)" stroke-width="2"/>
  <line x1="310" y1="106" x2="450" y2="106" stroke="var(--hub-muted, #98a2b8)" stroke-width="2"/>
  <text x="220" y="118" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11.5">|x - y|</text>
  <text x="380" y="124" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11.5">|y - z|</text>
  <circle cx="130" cy="86" r="5" fill="currentColor"/>
  <text x="130" y="72" text-anchor="middle" fill="currentColor" font-size="12.5" font-weight="600">x</text>
  <circle cx="310" cy="86" r="5" fill="currentColor"/>
  <text x="310" y="72" text-anchor="middle" fill="currentColor" font-size="12.5" font-weight="600">y</text>
  <circle cx="450" cy="86" r="5" fill="currentColor"/>
  <text x="450" y="72" text-anchor="middle" fill="currentColor" font-size="12.5" font-weight="600">z</text>
  <text x="515" y="64" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">detour can be</text>
  <text x="515" y="77" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">even longer if</text>
  <text x="515" y="99" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">y sits outside [x, z]</text>
</svg>

Check its exact boundary: when $a$ and $b$ share the same sign (or one is $0$), nothing cancels and $|a + b| = |a| + |b|$. What happens when $a$ and $b$ have opposite nonzero signs, like $3$ and $-2$? Partial cancellation shrinks the left side strictly below the right.

Apply the same sandwich once more to get the **Reverse Triangle Inequality**: $\big|\,|x| - |y|\,\big| \le |x - y|$. Starting from $|x| = |(x - y) + y| \le |x - y| + |y|$ gives $|x| - |y| \le |x - y|$; swapping $x$ and $y$ gives the matching lower bound $-|x - y| \le |x| - |y|$. Magnitudes are never farther apart than the numbers themselves.

In proofs, you pair this detour with **$\epsilon$-budget splitting**. If you want $|x - z| < \epsilon$ and control both hops to $y$ separately, keep each hop under $\frac{\epsilon}{2}$:

> **In symbols:**
> $$|x - z| = |(x - y) + (y - z)| \le |x - y| + |y - z| < \frac{\epsilon}{2} + \frac{\epsilon}{2} = \epsilon.$$

With two stepping stones, split the budget into thirds ($\frac{\epsilon}{3}$ each). Notice how general this pattern is: any abstract notion of "distance" later on keeps the triangle inequality as one of its defining axioms, so the exact same detour move works on curves, signals, and probability distributions.

---

## Choosing a Proof Direction

Facing a claim of the form "If $P$, then $Q$" ($P \implies Q$), you do not have to push straight forward from $P$. You have three distinct openings:

- **Direct** (assume $P$, prove $Q$): best when $P$ hands you clean formulas or algebraic handles right away.
- **Contrapositive** (assume $\neg Q$, prove $\neg P$): best when $P$ is awkward to unpack directly, while negating $Q$ gives crisp algebraic structure.
- **Contradiction** (assume $P$ and $\neg Q$, derive an impossibility): best for negative claims ("no such list exists", "is irrational") or uniqueness proofs.

Test this on a familiar claim: *"For any integer $n$, if $n^2$ is even, then $n$ is even."* Starting directly from $n^2 = 2k$ stalls right away, because taking $\sqrt{2k}$ leaves the clean world of integers.

Flipping to the contrapositive turns the claim into *"If $n$ is odd, then $n^2$ is odd."* Write $n = 2k + 1$ for some $k \in \mathbb{Z}$, square both sides to get $n^2 = 4k^2 + 4k + 1 = 2(2k^2 + 2k) + 1$, and conclude $n^2$ is odd. Because the contrapositive is logically identical to the original statement, the proof is complete.

---

## Quick Note on Vector Length

One small clarification before practicing: for $u = (1, 2)$ and $v = (3, -1)$, the dot product $u \cdot v = 1(3) + 2(-1) = 1$ pairs matching components across two vectors.

The **Euclidean norm** $\|u\|$ pairs a vector with itself: sum the squares of $u$'s own components and take the square root, giving $\|u\| = \sqrt{1^2 + 2^2} = \sqrt{5}$. That exact formula reappears soon for lengths of complex numbers in the plane.

---

## Lesson Recall & Practice

> **Try it:** Open **Math Practice Studio** and load **`01-bridge-pre-phase-1`** to run the interactive exercises for these three tools before starting Phase 1.

> **Lesson Recall:** Preimage $f^{-1}(B) = \{x \in X : f(x) \in B\}$ is a domain sieve (no inverse needed); preserves $\cap, \cup$, complements because each $x$ has one output, whereas forward images collide. Triangle inequality: $|a + b| \le |a| + |b|$ (strict when signs oppose); insert $+y - y$ and split budget $\epsilon/2$ per hop. Proof doors for $P \implies Q$: direct ($P \to Q$), contrapositive ($\neg Q \to \neg P$ when $P$ is awkward), contradiction (non-existence/uniqueness). Euclidean norm: $\|u\| = \sqrt{\sum u_i^2}$.
