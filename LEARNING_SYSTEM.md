# Universal Learning System

This document defines the shared philosophy, workflow rules, and structural conventions across `/home/fuzzypumpking/Learning/`. Individual domains adapt these pillars to fit their subject matter rather than forcing every field into one rigid mold.

---

## 1. Four Universal Pillars

### Pillar 1: Forward-Compatible Mental Models (Zero Unlearning)
Every subject has beginner shortcuts that backfire later (*"continuous means don't lift your pencil"*, *"Japanese `は` = English 'is'"*, *"bake bread for exactly 35 minutes"*). Lessons and notes here build **accurate, extensible models** from day one—simple enough to grasp through concrete patterns, yet true enough to scale to graduate math, fluent reading, or dialed-in sourdough and espresso.

### Pillar 2: Connections, Plot Threads & Expanding Worlds
Ideas are easier to remember and apply when they live inside a web of relationships rather than isolated silos:
- **Vertical threads**: How today's concept generalizes or unlocks tomorrow's level.
- **Lateral links**: Alternate ways of viewing the same problem (multiple tools when stuck).
- **Cross-domain threads**: Shared habits of modeling, diagnosing, and decomposing complex systems captured in [CROSS_CONNECTIONS.md](CROSS_CONNECTIONS.md).

### Pillar 3: Granular Mastery, Splitting & Deep Spaced Review
Inspired by mastery-graph thinking, tuned for **deep understanding** rather than test-taking:
- **Check prerequisites / foundations** before piling complexity on shaky ground.
- **Split friction surgically**: Whenever a single topic proves half-understood, break it into distinct sub-skills immediately.
- **Deep spaced review**: Revisit older material by reconstructing mental models, testing boundary/contrastive cases, and applying ideas in new contexts.

### Pillar 4: Intellectual Curiosity & Authentic Engagement
Motivation comes from genuine fascination—seeing the tension a concept resolves, tasting or hearing a subtle difference yourself, or noticing a mechanism click into place. Connect practice to real curiosity, not empty checklists.

---

## 2. Standing Workspace Rules

1. **Learner Profile First**: Check [LEARNER_PROFILE.md](LEARNER_PROFILE.md) before authoring new lessons, study plans, or practice templates, and refine it as new evidence accumulates.
2. **Clean-Context Discipline**: Substantial documents live in files; chat stays focused on coaching, Q&A, feedback, and concise summaries with links.
3. **Domain-Tailored Tracking**:
   - **Math (`math-study/`)**: Strict prerequisite DAG (`knowledge-map/concepts.json`), `scripts/map_check.py`, `PLOT_THREADS.md`, `PROOF_TOOLBOX.md`, 6-rung proof ladder.
   - **Languages (`language-study/`)**: Shared strategy playbook + cross-language bridges, per-language skill tracking, pattern-first grammar/nuance notes, and immersion logs.
   - **Cooking (`cooking-study/`)**: Shared flavor/sensory and heat/extraction science foundations + diagnostic toolbox, paired with sensory/parameter logs for food, bread, pastries, coffee, and tea.
4. **Git Commit Cadence**: Commit at `/home/fuzzypumpking/Learning/` after meaningful milestones (completed diagnostics, new lessons/notes, strategy updates, or iterative kitchen/brew breakthroughs).

---

## 3. Blueprint for Adding a New Domain (`<subject>-study/`)

When adding a new area of study later (e.g., `music-study/`, `physics-study/`, `design-study/`):

1. Create `<subject>-study/README.md` with scope, folder map, and links back to root docs (`../LEARNER_PROFILE.md`, `../LEARNING_SYSTEM.md`).
2. Create `<subject>-study/STUDY_PLAN.md` defining domain-specific goals, pillars, and kickoff diagnostic/baseline questions.
3. If the domain spans multiple sub-tracks (like `language-study/` or `cooking-study/`), create a `strategies/` or `foundations/` directory first so shared mental models aren't duplicated.
4. Add lightweight, domain-native templates (`_TEMPLATE.md`) and logs (`SESSION_LOG.md` or `logs/`) suited to how that skill is actually practiced.
5. Link the new directory in root [README.md](README.md) and log any genuine cross-domain insights in [CROSS_CONNECTIONS.md](CROSS_CONNECTIONS.md).
