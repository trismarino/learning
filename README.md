# Personal Learning Workspace

A version-controlled, multi-domain personal learning repository designed to build **forward-compatible mental models**, catalog **how you learn best**, and connect structural insights across disciplines over time.

---

## Repository Map

```text
Learning/
├── README.md                          # You are here
├── LEARNER_PROFILE.md                 # Living catalog of cognitive strengths, preferences & friction patterns
├── LEARNING_SYSTEM.md                 # Universal meta-learning pillars, rules & new-domain blueprint
├── CROSS_CONNECTIONS.md               # Genuine cross-domain threads & structural sparks
├── .agents/rules/
│   └── learning-workspace.md          # Always-on workspace rule applying preferences across sessions
├── math-study/                        # Mathematics (active: Schröder Real Analysis track + prerequisite DAG)
├── language-study/                    # Languages (shared strategies + Japanese [active] + Korean [planned])
├── cooking-study/                     # Culinary arts & science (foundations + food + baking + drinks)
├── music-study/                       # Music production & sound design (FL Studio 2026 + Pigments 7)
└── creativity-study/                  # Systematic ideation, idea spaces & concept craft
```

### Root Meta-Learning Docs
- [LEARNER_PROFILE.md](LEARNER_PROFILE.md) — Living record of how you think, what formats click, and anti-patterns to avoid.
- [LEARNING_SYSTEM.md](LEARNING_SYSTEM.md) — Shared pedagogy, clean-context workflow, and blueprint for adding new subjects.
- [CROSS_CONNECTIONS.md](CROSS_CONNECTIONS.md) — Recurring structural arcs and diagnostic analogies connecting math, languages, cooking, and future domains.

### Active & Planned Subject Domains
- **[math-study/](math-study/README.md)** — Self-contained Real Analysis curriculum (Bernd Schröder), splittable JSON prerequisite DAG (`scripts/map_check.py`), `PLOT_THREADS.md`, `PROOF_TOOLBOX.md`, and Baseline Diagnostic 0.
- **[language-study/](language-study/README.md)** — Shared [core strategies](language-study/strategies/CORE_STRATEGIES.md) & [cross-language bridges](language-study/strategies/CROSS_LANGUAGE_BRIDGES.md), plus [Japanese](language-study/japanese/README.md) (active) and [Korean](language-study/korean/README.md) (planned).
- **[cooking-study/](cooking-study/README.md)** — Shared [flavor & sensory](cooking-study/foundations/FLAVOR_AND_SENSORY.md), [heat & extraction science](cooking-study/foundations/HEAT_EXTRACTION_SCIENCE.md), and [technique toolbox](cooking-study/foundations/TECHNIQUE_TOOLBOX.md) feeding into [food](cooking-study/food/README.md), [baking](cooking-study/baking/README.md) (bread & pastries), and [drinks](cooking-study/drinks/README.md) (coffee & tea).
- **[music-study/](music-study/README.md)** — Staged synthesis, sound design, and songwriting track for FL Studio 2026 + Arturia Pigments 7, anchored by [synthesis mental models](music-study/foundations/SYNTHESIS_MENTAL_MODEL.md), [sound design toolbox](music-study/foundations/SOUND_DESIGN_TOOLBOX.md), and [Stage 1 lessons](music-study/sound-design/README.md).
- **[creativity-study/](creativity-study/README.md)** — Understanding how new ideas emerge via conceptual spaces, periodic-table gap quads, blending, lifting, and rule-breaking; paired with the portable Antigravity skill at `.agents/skills/creative-ideation/`.

---

## How to Start a Session

1. Check [LEARNER_PROFILE.md](LEARNER_PROFILE.md) if starting a new topic or adjusting study format.
2. Open the target domain's `README.md` and `SESSION_LOG.md` (or logs) to pick up where you left off.
3. Keep chat focused on coaching, questions, and reflection—write longer lessons, notes, recipes, and experiments into files.
4. End significant sessions with a 1-minute calibration check: log what clicked, what felt clunky, and any new cross-domain insight, then commit at the `Learning/` root.

---

## Adding a New Subject (`<domain>-study/`)

See [LEARNING_SYSTEM.md](LEARNING_SYSTEM.md) for the domain blueprint. In short: create `<domain>-study/` with a `README.md`, `STUDY_PLAN.md`, shared foundations if it has sub-tracks, domain-appropriate templates/logs, and link it from this file.

---

## Multi-Device Learning Hub (Static PWA & GitHub Pages)

All studios (`language-study`, `math-study`), standalone visualizers (`01-cantor-diagonal-explorer.html`, `bouncy-bass-lab.html`), and curated Markdown lessons can be compiled into a single subpath-safe static PWA (`dist/`) and deployed automatically via `.github/workflows/deploy-pages.yml` on every push to `main`:

```bash
# Build static hub (requires math-study/studio/node_modules via `npm ci --prefix math-study/studio`)
python3 site/build.py --out dist

# Preview locally
python3 -m http.server -d dist 8080
```

Progress in the static app persists automatically per browser in `localStorage`, supports portable JSON Export/Import backup, and offers opt-in cross-device sync via a private **secret GitHub Gist** in the top **Sync** menu. Local live servers (`language-study/scripts/studio.py` and `math-study/scripts/studio.py`) continue working unchanged.
