# Exercises — Module 1.1: Equivalence Relations, Partitions & Infinity

- **Lesson**: [01-1-equivalence-and-infinity.md](../lessons/01-1-equivalence-and-infinity.md)
- **Visualizer**: [01-cantor-diagonal-explorer.html](../visualizers/01-cantor-diagonal-explorer.html)
- **Target Concept IDs**: `AN-1.1`, `AN-1.2`

Tiers 0–3 (plus an optional Tier 4 upload box) are available interactively inside the **Math Practice Studio** (`http://127.0.0.1:8765`, set **`02-module-1-1-equivalence-infinity`**). Use this Markdown sheet for Tiers 4–5 written/photographed proofs and post-practice reflection.

---

## Tier 0: Concept & Boundary Check (`AN-1.1`, `AN-1.2`)
*(Interactive in Studio items 1, 2, 5, and 7)*

1. Test the three axioms (Reflexive, Symmetric, Transitive) on $x - y \in 3\mathbb{Z}$, $xy > 0$ on $\mathbb{R}$, $x \le y$ on $\mathbb{R}$, and $\lvert x - y \rvert \le 1$ on $\mathbb{R}$.
2. Spot the hidden assumption in the *"Symmetry + Transitivity $\implies$ Reflexivity"* fallacy.
3. Explain why choosing digits from $\{4, 5\}$ protects Cantor's diagonal proof from the $0.4999\dots = 0.5000\dots$ ambiguity.

---

## Tier 1: Pattern & Mechanics Drill
*(Interactive in Studio items 3 and 6)*

1. Describe the quotient set $\mathbb{Z}/{\sim}$ for $a \sim b \iff 3 \mid (a - b)$, and write down `[1]` explicitly.
2. Construct an explicit linear bijection $f : (0, 1) \to (2, 7)$.

---

## Tier 2: Faded Worked Examples
*(Interactive in Studio items 4 and 8)*

1. Order the steps proving that $[x] \cap [y] \neq \emptyset \implies [x] \subseteq [y]$.
2. Order the steps of Cantor's diagonal contradiction proving $(0, 1)$ is uncountable.

---

## Tier 3: Guided Proofs

### Problem 3.1 (`AN-1.1`)
> **Goal**: Define a relation $\sim$ on $\mathbb{R}^2$ by $(x_1, y_1) \sim (x_2, y_2) \iff x_1^2 + y_1^2 = x_2^2 + y_2^2$. Prove that $\sim$ is an equivalence relation, and describe geometrically what each equivalence class $[(x, y)]$ looks like in the plane and what the quotient $\mathbb{R}^2 / {\sim}$ corresponds to.  
> **Hint**: Use `MOVE-01` (check Reflexive, Symmetric, Transitive directly from `=`) and notice what invariant $x^2 + y^2$ measures.

### Problem 3.2 (`AN-1.2`)
> **Goal**: Construct an explicit bijection $f : \mathbb{N} \to \mathbb{Z}$ (with $\mathbb{N} = \{1, 2, 3, \dots\}$) using a piecewise formula, and verify briefly why it is both injective and surjective.  
> **Hint**: Send even $n$ to positive integers and odd $n$ to $0$ and negative integers (or vice versa).

---

## Tier 4: Independent & Interleaved Proofs
*(Write on paper/tablet and upload a photo in Studio item 9, or write out here)*

### Problem 4.1 (`AN-1.1` + `PR-05` — Constructing $\mathbb{Q}$)
> **Goal**: On $X = \mathbb{Z} \times (\mathbb{Z} \setminus \{0\})$, define $(a, b) \sim (c, d) \iff ad = bc$. Prove rigorously that $\sim$ is an equivalence relation. *(Bonus check: why did we have to forbid $0$ in the second coordinate—which of the three axioms would explode if $b = 0$ were allowed?)*

### Problem 4.2 (`AN-1.2` + `PR-03` — Cantor's Power-Set Theorem)
> **Goal**: Let $A$ be any set and let $\mathcal{P}(A)$ be the set of all subsets of $A$. Prove that no surjection $f : A \to \mathcal{P}(A)$ can exist by analyzing the rebel subset $B = \{a \in A : a \notin f(a)\}$.

---

## Tier 5: Deep Synthesis & Portal Preview (Quests A, B, D)

### Problem 5.1 (Boundary & Axis Check: Infinite Subsets)
> **Prompt**: Explain in your own words why the statement *"Any infinite subset of a countable set is countable"* is true, and use it to explain why proving $(0, 1)$ is uncountable immediately forces $\mathbb{R}$ (and even the tiny interval $(0, 10^{-9})$) to be uncountable too.

### Problem 5.2 (Quest A / B / D Foreshadowing)
> **Prompt**: Suppose we define an equivalence relation on functions $f, g : [0, 1] \to \mathbb{R}$ by saying $f \sim g$ iff the set $\{x \in [0, 1] : f(x) \neq g(x)\}$ is **countable**. Using your `AN-1.1` intuition, check mentally why $\sim$ is transitive (hint: what is the union of two countable sets?). How does collapsing such differences connect to ignoring "zero-probability events" later?

---

## Reflection & Knowledge-Map Check-In

- **What clicked easily?**
- **Where did friction appear?** (Should we split `AN-1.1` or `AN-1.2` into finer sub-concepts?)
- **Learner Profile Calibration**: How did the flowing narrative lesson style and the Cantor Explorer visualizer feel? (Log any insights in [LEARNER_PROFILE.md](../../../../LEARNER_PROFILE.md).)
- **Mastery Status Recommendation**: `learning` / `solid` / `mastered`
