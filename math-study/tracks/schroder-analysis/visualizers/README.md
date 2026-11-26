# Interactive HTML Visualizers

Standalone, zero-dependency `.html` files paired with lessons in `../lessons/`.

## Design Conventions
- **Zero dependencies & offline-ready**: Plain HTML5 + CSS + vanilla JS (SVG or `<canvas>`). No npm, no build step, no external CDNs required.
- **Direct browser launch**: Open any file directly (`xdg-open tracks/schroder-analysis/visualizers/<name>.html` or double-click).
- **Pedagogical controls**: Every visualizer exposes interactive parameters (e.g., $\epsilon$, $\delta$, $N$, sequence choice, norm $p$, partition count) alongside a live translation into symbolic quantifier status ("Challenger picks $\epsilon = \dots \implies$ Responder's $N = \dots$ works/fails").
