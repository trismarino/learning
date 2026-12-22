# Module 1.1: Equivalence Relations, Quotient Worlds & Layered Infinities

- **Visualizer**: [01-cantor-diagonal-explorer.html](../visualizers/01-cantor-diagonal-explorer.html) *(or `http://127.0.0.1:8765/visualizers/01-cantor-diagonal-explorer.html` when Studio is running)*
- **Companion Exercises**: [01-1-equivalence-and-infinity.md](../exercises/01-1-equivalence-and-infinity.md)

---

## Quick Warm-Up

Before diving in, wake up three quick tools from earlier:

1. When proving two sets $A$ and $B$ are equal, what two inclusions do you need to verify?
2. When is a function $f : X \to Y$ called **bijective**?
3. If you want to prove that no list or map with a certain property exists, what proof strategy usually gives you the cleanest opening?

Keep those handy as we build two foundational ideas: gluing different objects into clean buckets, and comparing the sizes of infinite sets.

---

## Equivalence Relations and Quotient Sets

Think about fractions and clock faces. As pairs of integers, $(1, 2)$ and $(2, 4)$ are different objects, yet as ratios we treat both as $\frac{1}{2}$. On a 12-hour clock, $14{:}00$ and $2{:}00$ are different hours in the day, yet as positions on the dial they behave identically.

Strict equality is often too rigid to capture that kind of "same for our purpose" grouping. What we need is a rule that lets us treat distinct elements as equivalent without smearing unrelated groups together. That rule is an **equivalence relation**, and the new set formed by treating each group as a single object is a **quotient set**.

First, step back to the broader idea: a **relation** on a set $X$ is just a rule saying which ordered pairs $(x, y)$ are connected. We write $x \sim y$ when $x$ relates to $y$. Signs like $=$, $<$, $\le$, and "leaves the same remainder modulo $3$" are all examples.

To act like clean sorting into non-overlapping buckets, a relation must satisfy three independent properties. Notice what breaks when each one fails:

- **Reflexivity** ($x \sim x$ for every $x$): every element must belong to its own bucket, so nothing is left orphaned outside the partition.
- **Symmetry** (if $x \sim y$, then $y \sim x$): grouping cannot be one-way. On $\mathbb{R}$, the order $x \le y$ fails here because $2 \le 5$ while $5 \not\le 2$.
- **Transitivity** (if $x \sim y$ and $y \sim z$, then $x \sim z$): buckets cannot bleed into each other along chains. On $\mathbb{R}$, the "within $1$ unit" rule $|x - y| \le 1$ links $0$ to $0.7$ and $0.7$ to $1.4$, yet $0$ is not within $1$ of $1.4$.

A common slip is assuming reflexivity comes for free from symmetry and transitivity: "Pick any $y$ with $x \sim y$; by symmetry $y \sim x$, so transitivity gives $x \sim x$." Look closely at the assumption hidden inside *"Pick any $y$ with $x \sim y$."* What if some element $x$ connects to nothing at all?

Test the rule $x \sim y \iff xy > 0$ on $\mathbb{R}$. It is symmetric ($xy > 0$ gives $yx > 0$) and transitive (if $xy > 0$ and $yz > 0$, then $x$ and $z$ share the sign of $y$, so $xz > 0$). What happens at $x = 0$? That single isolated point fails $0 \sim 0$, proving reflexivity genuinely pulls its own weight.

When a relation satisfies all three properties, every element $x \in X$ gathers everything equivalent to it into one bucket called its **equivalence class**:

$$[x] = \{ y \in X : x \sim y \}.$$

For congruence modulo $3$ on $\mathbb{Z}$, where $a \sim b$ means $3 \mid (a - b)$, every integer lands in one of three clean remainder buckets: $[0]$, $[1]$, or $[2]$. Labels like $[1]$ and $[4]$ simply point to the exact same bucket.

<svg viewBox="0 0 600 190" role="img" aria-label="Projection from set X into three disjoint equivalence buckets in the quotient set">
  <defs>
    <marker id="eq-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--hub-accent, #60a5fa)"/>
    </marker>
  </defs>
  <rect x="20" y="24" width="230" height="142" rx="14" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="135" y="46" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">Set X (integers mod 3)</text>
  <rect x="36" y="58" width="60" height="90" rx="8" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2" stroke-dasharray="4 3"/>
  <text x="66" y="84" text-anchor="middle" fill="currentColor" font-size="12">-3, 0</text>
  <text x="66" y="106" text-anchor="middle" fill="currentColor" font-size="12">3, 6</text>
  <text x="66" y="136" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">rem 0</text>
  <rect x="105" y="58" width="60" height="90" rx="8" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2" stroke-dasharray="4 3"/>
  <text x="135" y="84" text-anchor="middle" fill="currentColor" font-size="12">-2, 1</text>
  <text x="135" y="106" text-anchor="middle" fill="currentColor" font-size="12">4, 7</text>
  <text x="135" y="136" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">rem 1</text>
  <rect x="174" y="58" width="60" height="90" rx="8" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2" stroke-dasharray="4 3"/>
  <text x="204" y="84" text-anchor="middle" fill="currentColor" font-size="12">-1, 2</text>
  <text x="204" y="106" text-anchor="middle" fill="currentColor" font-size="12">5, 8</text>
  <text x="204" y="136" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">rem 2</text>
  <line x1="262" y1="95" x2="342" y2="95" stroke="var(--hub-accent, #60a5fa)" stroke-width="2" marker-end="url(#eq-arrow)"/>
  <text x="302" y="84" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="12" font-weight="600">π(x) = [x]</text>
  <rect x="354" y="24" width="226" height="142" rx="14" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="467" y="46" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">Quotient set X / ~</text>
  <circle cx="404" cy="100" r="24" fill="var(--hub-surface-alt, #202636)" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.8"/>
  <text x="404" y="105" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">[0]</text>
  <circle cx="467" cy="100" r="24" fill="var(--hub-surface-alt, #202636)" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.8"/>
  <text x="467" y="105" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">[1]</text>
  <circle cx="530" cy="100" r="24" fill="var(--hub-surface-alt, #202636)" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.8"/>
  <text x="530" y="105" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">[2]</text>
  <text x="467" y="148" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">Each bucket becomes one element</text>
</svg>

That clean split holds for every equivalence relation, not just modulo $3$. We call the collection of all buckets the **quotient set**, written $X/{\sim}$, paired with the natural map $\pi(x) = [x]$ that sends each element to its bucket.

### Theorem 1 (Partition Lemma)

> **In symbols:** If $\sim$ is an equivalence relation on $X$, then for all $x, y \in X$:
> 1. $x \in [x]$, so every class is non-empty and their union is all of $X$.
> 2. If $[x] \cap [y] \neq \emptyset$, then $[x] = [y]$ (two classes are either identical or disjoint).

How do you prove Part 2? If $[x]$ and $[y]$ overlap, grab a shared element $z$ sitting in both, so $x \sim z$ and $y \sim z$. To show $[x] \subseteq [y]$, take any $w \in [x]$ (meaning $x \sim w$) and chain from $y$ to $w$: use $y \sim z$, flip $x \sim z$ by symmetry to $z \sim x$, and append $x \sim w$. Transitivity yields $y \sim w$, so $w \in [y]$.

By the exact same chain with $x$ and $y$ swapped, what inclusion closes the equality $[x] = [y]$?

**Proof.** By reflexivity, $x \sim x$ for every $x \in X$, so $x \in [x]$. Thus every equivalence class is non-empty and $\bigcup_{x \in X} [x] = X$.

For the second claim, suppose $[x] \cap [y] \neq \emptyset$ and pick $z \in [x] \cap [y]$. Then $x \sim z$ and $y \sim z$, and symmetry gives $z \sim x$. For any $w \in [x]$, we have $x \sim w$; chaining $y \sim z$, $z \sim x$, and $x \sim w$ by transitivity gives $y \sim w$, so $w \in [y]$. Hence $[x] \subseteq [y]$. Swapping $x$ and $y$ yields $[y] \subseteq [x]$, so $[x] = [y]$. $\square$

Focus on the quotient set as a construction tool, not just a way to tidy up subsets. The same gluing pattern builds the rationals $\mathbb{Q}$ from integer pairs, constructs the real numbers $\mathbb{R}$ from converging sequences of rationals, glues opposite edges of a square into a torus, and later lets you treat two functions that agree almost everywhere as the same object.

---

## Comparing Infinities and Cantor's Diagonal Argument

Now apply that same equivalence mindset to the size of a set. For finite sets you count; for infinite sets counting never ends, so you use **one-to-one matching**: two sets $A$ and $B$ have the same **cardinality** (written $|A| = |B|$) if there is a bijection pairing every element of $A$ with a unique partner in $B$.

Notice that "admitting a bijection" is itself an equivalence relation. The identity map gives reflexivity, taking an inverse bijection gives symmetry, and composing two bijections gives transitivity.

Right away, infinite sets break finite habits. In 1638, Galileo paired $\mathbb{N} = \{1, 2, 3, \dots\}$ with just the positive even numbers $2\mathbb{N} = \{2, 4, 6, \dots\}$ via $f(n) = 2n$. An infinite set can match one-to-one with a proper subset of itself.

We call a set **countably infinite** if it matches bijectively with $\mathbb{N}$ (meaning you can list it as $s_1, s_2, s_3, \dots$), and **countable** if it is finite or countably infinite. At first, almost every familiar infinite set stays countable:

- All integers $\mathbb{Z}$: interleave them as $0, 1, -1, 2, -2, 3, -3, \dots$ so every integer appears at a finite step.
- Positive rationals $\mathbb{Q}^+$: arrange pairs $(p, q)$ in a grid and walk along anti-diagonals where $p + q = 2, 3, 4, \dots$, skipping duplicate ratios like $\frac{2}{4} \sim \frac{1}{2}$. Interleaving $0$ and negatives covers all of $\mathbb{Q}$.

> **Try it:** Open [01-cantor-diagonal-explorer.html](../visualizers/01-cantor-diagonal-explorer.html) and switch to **Tab 2 (Countable Grid)**. Step through the zig-zag path to watch reduced fractions light up while equivalent duplicates get skipped.

Just when it starts looking like every infinite set might be listable, Georg Cantor proves that the open interval $(0, 1)$ is **uncountable**: no list $r_1, r_2, r_3, \dots$ can ever contain every real number between $0$ and $1$.

Suppose someone hands you a claimed complete list of decimals in $(0, 1)$. To break their claim, you only need to build one rebel number $x \in (0, 1)$ that differs from every single row $r_k$. Making the $k$-th digit of $x$ differ from the $k$-th digit of $r_k$ guarantees $x$ misses row $k$, while keeping all earlier digits untouched.

<svg viewBox="0 0 600 185" role="img" aria-label="Cantor diagonalization grid highlighting diagonal digits d_{k,k} and flipping them to 4 or 5">
  <rect x="24" y="18" width="330" height="148" rx="12" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="52" y="50" fill="var(--hub-muted, #98a2b8)" font-size="14" font-family="monospace">r₁ = 0.</text>
  <rect x="122" y="34" width="26" height="22" rx="4" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.24" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2"/>
  <text x="135" y="50" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace" font-weight="700">3</text>
  <text x="175" y="50" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace">8</text>
  <text x="215" y="50" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace">1</text>
  <text x="255" y="50" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace">4</text>
  <text x="295" y="50" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="14" font-family="monospace">...</text>

  <text x="52" y="84" fill="var(--hub-muted, #98a2b8)" font-size="14" font-family="monospace">r₂ = 0.</text>
  <text x="135" y="84" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace">7</text>
  <rect x="162" y="68" width="26" height="22" rx="4" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.24" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2"/>
  <text x="175" y="84" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace" font-weight="700">5</text>
  <text x="215" y="84" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace">0</text>
  <text x="255" y="84" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace">9</text>
  <text x="295" y="84" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="14" font-family="monospace">...</text>

  <text x="52" y="118" fill="var(--hub-muted, #98a2b8)" font-size="14" font-family="monospace">r₃ = 0.</text>
  <text x="135" y="118" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace">4</text>
  <text x="175" y="118" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace">9</text>
  <rect x="202" y="102" width="26" height="22" rx="4" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.24" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2"/>
  <text x="215" y="118" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace" font-weight="700">9</text>
  <text x="255" y="118" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace">2</text>
  <text x="295" y="118" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="14" font-family="monospace">...</text>

  <text x="52" y="150" fill="var(--hub-muted, #98a2b8)" font-size="14" font-family="monospace">r₄ = 0.</text>
  <text x="135" y="150" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace">1</text>
  <text x="175" y="150" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace">2</text>
  <text x="215" y="150" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace">0</text>
  <rect x="242" y="134" width="26" height="22" rx="4" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.24" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.2"/>
  <text x="255" y="150" text-anchor="middle" fill="currentColor" font-size="14" font-family="monospace" font-weight="700">5</text>
  <text x="295" y="150" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="14" font-family="monospace">...</text>

  <rect x="378" y="34" width="198" height="116" rx="12" fill="var(--hub-surface, #181c26)" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.5"/>
  <text x="477" y="62" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="13" font-weight="600">Flip each diagonal digit</text>
  <text x="477" y="90" text-anchor="middle" fill="currentColor" font-size="15" font-family="monospace" font-weight="700">x = 0. 5 4 5 4 ...</text>
  <text x="477" y="118" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11.5">Only uses {4, 5}, so no</text>
  <text x="477" y="134" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11.5">.4999... = .5000... loophole</text>
</svg>

There is one subtle trap to watch before writing the proof. Some real numbers have two decimal names, such as $0.4999\dots = 0.5000\dots$. If you simply added $1 \pmod{10}$ to every diagonal digit, you could accidentally build a number ending in all $9$s that actually equals a row ending in all $0$s.

Which two digits must you ban from $x$ to guarantee it has a unique decimal representation inside $(0, 1)$? Choosing every digit solely from $\{4, 5\}$ closes that loophole completely:

> **In symbols:** Define $x = 0.\,b_1 b_2 b_3 \dots$ by picking, for each $k \in \mathbb{N}$:
>
> $$b_k = \begin{cases} 5 & \text{if } d_{k,k} \neq 5, \\ 4 & \text{if } d_{k,k} = 5. \end{cases}$$
>
> *(Avoids digits $0$ and $9$, so $x$ has a unique decimal name and differs from row $r_k$ in position $k$.)*

> **Try it:** In **Tab 1** of [01-cantor-diagonal-explorer.html](../visualizers/01-cantor-diagonal-explorer.html), click **"Try to Trap Cantor"** and toggle the **`.999...` Trap Demo** to see why $\{4, 5\}$ blocks the duplicate-decimal loophole.

### Theorem 2 (Cantor's Uncountability of $(0, 1)$ and $\mathbb{R}$)

**Proof.** Suppose for contradiction that $(0, 1)$ is countable, so all its elements appear in a list $(r_k)_{k=1}^\infty$ with decimal expansions $r_k = 0.\,d_{k,1} d_{k,2} d_{k,3} \dots$. Define $x = 0.\,b_1 b_2 b_3 \dots$ using the $\{4, 5\}$ rule above.

Because every $b_k \in \{4, 5\}$, we have $0.444\dots \le x \le 0.555\dots$, so $x \in (0, 1)$. Because $x$ contains neither $0$ nor $9$, its decimal expansion is unique. Yet for every $k \in \mathbb{N}$, $b_k \neq d_{k,k}$, so $x \neq r_k$ for every row on the list. This contradiction shows $(0, 1)$ is uncountable, and since $(0, 1) \subseteq \mathbb{R}$, $\mathbb{R}$ is uncountable too. $\square$

Scaling the same idea, the linear bijection $f(x) = a + (b - a)x$ stretches $(0, 1)$ onto any open interval $(a, b)$. Even a tiny sliver like $(0, 0.001)$ contains just as many real numbers as the entire real line.

---

## No Largest Infinity: Power Sets

Now strip away decimal digits and keep only the diagonal core. Given any set $A$, its **power set** $\mathcal{P}(A)$ is the set of all subsets of $A$. Can a function $f : A \to \mathcal{P}(A)$ ever hit every single subset of $A$?

Imagine listing each element $a \in A$ as a row, where $f(a)$ is the subset assigned to that row. Build a rebel subset $B \subseteq A$ by flipping diagonal membership for every $a$: put $a$ into $B$ if and only if $a$ is not inside its own row $f(a)$.

> **In symbols:**
> $$B = \{ a \in A : a \notin f(a) \}$$
> *(include $a$ in $B$ exactly when $a$ misses its assigned subset $f(a)$)*

### Theorem 3 (Cantor's Power-Set Theorem)

**Proof.** Suppose for contradiction that some surjection $f : A \to \mathcal{P}(A)$ exists. Then the rebel subset $B \subseteq A$ must equal $f(a_0)$ for some element $a_0 \in A$. Ask whether $a_0 \in B$:

- If $a_0 \in B = f(a_0)$, then by the definition of $B$ we must have $a_0 \notin f(a_0)$, a contradiction.
- If $a_0 \notin B = f(a_0)$, then $a_0$ satisfies the rule for joining $B$, so $a_0 \in B$, also a contradiction.

Both cases fail, so no surjection $f : A \to \mathcal{P}(A)$ exists. Therefore $|A| < |\mathcal{P}(A)|$. $\square$

Notice what this reveals: there is no largest infinity. Starting from $\mathbb{N}$ and repeatedly taking power sets climbs an endless tower of strictly larger sizes. Focus on the underlying diagonal move itself—constructing an object that flips every entry along its own index—because the exact same self-referential pattern drives major impossibility results in logic and computer science, and explains why countable sets like $\mathbb{Q}$ can sit densely inside $\mathbb{R}$ while taking up zero total length.

---

## Lesson Recall & Self-Check

> **Lesson Recall:** Equivalence relation = reflexive + symmetric + transitive (disjoint buckets; quotient $X/{\sim}$ treats each bucket as one point). Symmetry + transitivity $\not\Rightarrow$ reflexivity ($xy > 0$ orphans $0$). Cardinality = bijection existence (an equivalence relation). Countable = listable ($\mathbb{N}, \mathbb{Z}, \mathbb{Q}$). Uncountable = diagonal flip beats any list: $(0,1)$ uses $\{4,5\}$ to block $.999\dots$ ambiguity; power set uses $B = \{a \in A : a \notin f(a)\}$, so $|A| < |\mathcal{P}(A)|$ climbs forever.

Test yourself without looking back:

1. Give one relation that is symmetric and transitive but not reflexive, and identify which step in the naive proof breaks.
2. Explain in two or three sentences why two overlapping equivalence classes $[x]$ and $[y]$ must be identical.
3. Why does Cantor's decimal proof restrict digits to $\{4, 5\}$, and what rebel subset proves $|A| < |\mathcal{P}(A)|$?
