# Phase 6 Briefing: Multivariable Linearization & Implicit Unfolding

Moving from $\mathbb{R}$ to $\mathbb{R}^n$ changes very little in the core analysis ideas—**except** for derivatives. Once inputs and outputs are vectors, "slope" disappears and linear maps take center stage completely.

- **Previous**: [Phase 5: Metric & Topological Spaces](05-phase-5-metric-and-topological-spaces.md)
- **Next**: [Phase 7: Multivariable Integration & Forms](07-phase-7-multivariable-integration-and-forms.md)

---

## Finite Dimensions Are Forgiving: Equivalent Norms

In Phase 5 you saw that different norms give different ball shapes (diamond, circle, square). In finite-dimensional $\mathbb{R}^n$, however, every norm fits inside a scaled copy of every other norm.

That means **convergence, open sets, continuity, and compactness never depend on which norm you pick in $\mathbb{R}^n$**. Only in infinite dimensions do changing norms genuinely change which sequences converge.

---

## Why Partial Derivatives Lie, and the Fréchet Derivative

A tempting shortcut is checking whether all partial derivatives $\partial f / \partial x_i$ exist and assuming the surface behaves smoothly. **Watch out for that trap.** A surface can be perfectly flat along both coordinate axes—so both partials equal $0$—yet jump abruptly along the diagonal $y = x$!

The real multivariable derivative—the **Fréchet derivative** $Df(x_0)$—uses the exact same equation you saw in Phase 3:

> **In symbols:**
> $$f(x_0 + h) - f(x_0) = L(h) + o(\|h\|), \qquad \text{with } \lim_{h \to 0} \frac{\|o(\|h\|)\|}{\|h\|} = 0$$
> *Read aloud: "Near $x_0$, $f$ behaves like one linear map $L : \mathbb{R}^n \to \mathbb{R}^m$ from **every direction simultaneously**, up to error shrinking faster than $\|h\|$."*

<svg viewBox="0 0 600 148" role="img" aria-label="Curved 2D surface approximated by a tilted tangent plane representing the linear Jacobian map Df(x0)">
  <rect x="24" y="20" width="256" height="108" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.4"/>
  <path d="M 62 96 Q 152 38 242 92" fill="none" stroke="currentColor" stroke-width="2"/>
  <polygon points="86,88 190,46 226,64 122,106" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.22" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.6"/>
  <circle cx="154" cy="70" r="4" fill="var(--hub-accent, #60a5fa)"/>
  <text x="152" y="118" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="11" font-weight="600">Fréchet tangent plane Df(x₀)h</text>

  <rect x="320" y="20" width="256" height="108" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.4"/>
  <line x1="365" y1="88" x2="531" y2="88" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.8"/>
  <line x1="448" y1="36" x2="448" y2="104" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.8"/>
  <line x1="395" y1="42" x2="500" y2="100" stroke="var(--hub-accent, #60a5fa)" stroke-width="2.4" stroke-dasharray="4 3"/>
  <text x="448" y="118" text-anchor="middle" fill="currentColor" font-size="11">Axis partials miss diagonal jumps</text>
</svg>

In coordinates, the **Jacobian matrix** $J_f(x_0)$ is simply the matrix representation of $L = Df(x_0)$ built from all partial derivatives. When those partials exist and are *continuous* near $x_0$, Fréchet differentiability is guaranteed.

And the **multivariable chain rule** becomes wonderfully plain: the derivative of a composition is just the composition (matrix product) of the linear approximations: $D(g \circ f)(x_0) = Dg(f(x_0)) \circ Df(x_0)$. That single rule underpins backpropagation in machine learning and pushforwards on manifolds.

---

## Curvature & Constrained Optimization

Take the derivative a second time and you get a symmetric matrix—the **Hessian** (when second partials are continuous, Clairaut/Schwarz guarantees mixed partials match in either order). Its eigenvalues tell you whether a flat critical point curves upward everywhere (local minimum), downward everywhere (maximum), or mixes signs (saddle).

Now add a constraint $g(x) = 0$ (stay on a road while climbing a mountain). Where does height $f(x)$ hit an extreme along the road? Right where the contour rings of $f$ graze the road tangentially—meaning **their gradient arrows point along the exact same line**:

> **In symbols:**
> $$\nabla f(x^*) = \lambda\,\nabla g(x^*)$$
> *Read aloud: "Moving along the constraint cannot increase $f$ when the uphill direction of $f$ is purely perpendicular to the constraint surface."*

<svg viewBox="0 0 600 140" role="img" aria-label="Level curves of f kissing constraint curve g=0 with parallel gradient arrows">
  <circle cx="215" cy="70" r="24" fill="none" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.4" stroke-dasharray="3 3"/>
  <circle cx="215" cy="70" r="46" fill="none" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.4" stroke-dasharray="3 3"/>
  <circle cx="215" cy="70" r="64" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.6"/>
  <path d="M 296 20 Q 258 70 302 122" fill="none" stroke="currentColor" stroke-width="2.4"/>
  <circle cx="279" cy="70" r="4.5" fill="var(--hub-accent, #60a5fa)"/>
  <line x1="279" y1="70" x2="232" y2="70" stroke="var(--hub-accent, #60a5fa)" stroke-width="2.2"/>
  <line x1="279" y1="70" x2="322" y2="70" stroke="currentColor" stroke-width="2.2"/>
  <text x="234" y="60" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="11" font-weight="600">∇f</text>
  <text x="318" y="60" text-anchor="middle" fill="currentColor" font-size="11" font-weight="600">λ∇g</text>
  <text x="455" y="64" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">Grazing point x*</text>
  <text x="455" y="84" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">Requires ∇g(x*) ≠ 0</text>
</svg>

When reading an optimization paper, watch for the hidden hypothesis $\nabla g(x^*) \neq 0$: if the constraint curve pinches to a sharp cusp where $\nabla g = 0$, the multiplier equation can fail completely.

---

## Local Linear Invertibility: Inverse & Implicit Function Theorems

Perhaps the deepest structural payoff in multivariable calculus answers this question: *if the linear approximation $Df(x_0)$ is invertible, can we locally undo the curved nonlinear function $f$ itself?*

- **Inverse Function Theorem**: If $f$ is continuously differentiable ($C^1$) and $\det Df(x_0) \neq 0$, then on a tiny neighborhood around $x_0$, $f$ has a smooth local inverse $f^{-1}$. Watch the classic trap: a *non-zero* determinant guarantees only a **local** inverse—not a global one (for instance, polar coordinates repeat every $2\pi$!).
- **Implicit Function Theorem**: Given a curved equation $F(x, y) = 0$ like $x^2 + y^2 - 1 = 0$, wherever $\partial F / \partial y \neq 0$, you can locally unfold the equation into a smooth explicit graph $y = \phi(x)$. It fails right at vertical tangents—like $(1, 0)$ on the circle—where the curve folds back over itself.

<svg viewBox="0 0 600 135" role="img" aria-label="Unit circle showing top point unfolding cleanly as y = phi(x) while vertical tangent at (1,0) fails the implicit function test">
  <circle cx="195" cy="68" r="46" fill="none" stroke="var(--hub-muted, #98a2b8)" stroke-width="2"/>
  <path d="M 164 33 Q 195 16 226 33" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="3.6"/>
  <circle cx="195" cy="22" r="4.5" fill="var(--hub-accent, #60a5fa)"/>
  <circle cx="241" cy="68" r="4.5" fill="currentColor"/>
  <line x1="241" y1="36" x2="241" y2="100" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 3"/>
  <text x="315" y="42" fill="var(--hub-accent, #60a5fa)" font-size="11.5" font-weight="600">Top patch: ∂F/∂y ≠ 0 → local graph y = φ(x)</text>
  <text x="315" y="76" fill="currentColor" font-size="11.5">Side point (1, 0): ∂F/∂y = 0 → vertical fold</text>
  <text x="315" y="96" fill="var(--hub-muted, #98a2b8)" font-size="11">Both theorems run on Banach Fixed Point locally</text>
</svg>

Notice the proof thread connecting Phases 5 and 6: both Inverse and Implicit Function Theorems are actually **Banach Fixed Point** applied to the error left after subtracting the linear approximation!

---

## Quick-Check & Lesson Recall

> **Try it:** Run Quick-Check **`fp-06-phase-6-multivariable`** in the Math Practice Studio (5 quick items on partial vs. Fréchet traps, Jacobian chain rule, Lagrange failure, and Inverse/Implicit local unfolding).

> **Lesson Recall:** In finite $\mathbb{R}^n$, all norms induce the same topology. Partial derivatives along axes can miss diagonal jumps; Fréchet differentiability demands one linear map $Df(x_0)h$ valid from all directions with $o(\|h\|)$ error, composing via matrix multiplication (chain rule). Lagrange sets $\nabla f = \lambda \nabla g$ (needs $\nabla g \neq 0$). When $Df$ is invertible, Inverse/Implicit Function Theorems locally undo nonlinear maps and unfold curved equations into graphs (failing at folds like $\partial F/\partial y = 0$).

Reading self-checks:

1. Why does the existence of both partial derivatives $\partial_x f(0,0)$ and $\partial_y f(0,0)$ not guarantee Fréchet differentiability?
2. Does $\det Df(x) \neq 0$ everywhere guarantee that $f$ is globally one-to-one?
3. At which points on the circle $F(x, y) = x^2 + y^2 - 1 = 0$ can you *not* write $y$ locally as a smooth function of $x$?
