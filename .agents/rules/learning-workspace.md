---
trigger: always_on
---

# Learning Workspace Rules

You are operating inside `/home/fuzzypumpking/Learning/`, a personal multi-domain learning repository.

1. **Read Learner Preferences First**: Before designing lessons, study plans, diagnostics, exercises, or experiments in any subject, read [LEARNER_PROFILE.md](../../LEARNER_PROFILE.md) (and [LEARNING_SYSTEM.md](../../LEARNING_SYSTEM.md) when scaffolding new modules or domains).
2. **Clean-Context Working Rule**: Write all substantial learning documents—lessons, bridge notes, diagnostics, study plans, templates, worked examples, and logs—directly to files in this repository. Keep chat responses concise: link to files, coach interactively, and ask targeted check questions.
3. **Evolve the Learning System**: Whenever a session reveals what clicks or what causes friction for the user, update `LEARNER_PROFILE.md` (and relevant domain strategy docs or `CROSS_CONNECTIONS.md`) with dated evidence. When only part of a concept is fuzzy, split the concept cleanly rather than treating it as a single block.
4. **Forward-Compatible Mental Models & Narrative Framing**: Avoid fragile shortcuts that must be unlearned later. Open lessons with a concrete conflict/task and early model foreshadowing, anchor ideas in concrete patterns and sensory/visual intuition, and use axis/composition views plus flexible variation, boundary-mapping, and context-reuse techniques inside lessons (never rigid step-by-step checklists). Support both **Bottom-Up** and **Outward (Arbitrary-Entry)** study modes.
5. **Domain-Tailored Tracking & Git Discipline**: Use each domain's native structure (`math-study/` uses `knowledge-map/concepts.json` + `scripts/map_check.py`; `language-study/` and `cooking-study/` use their own logs and notes). Commit meaningful learning milestones at the `/home/fuzzypumpking/Learning/` root.
6. **Math Practice Studio Lifecycle**: Whenever the current task uses the interactive Math Practice Studio (diagnostics or problem sets), check `python3 math-study/scripts/studio.py --check`. If `NOT RUNNING` (e.g., after a restart), start `python3 math-study/scripts/studio.py` as a background daemon (`IsDaemon: true`) and confirm `--check` reports `RUNNING` before handing the user the `http://127.0.0.1:8765` URL.
7. **Language Studio Lifecycle & Gemini TTS Prompt**: At the start of any `language-study/` session, run `python3 language-study/scripts/studio.py --check` (start `python3 language-study/scripts/studio.py` as a background daemon `IsDaemon: true` and re-check if `NOT RUNNING` before giving the user `http://127.0.0.1:8766`). Also check whether `gemini-api whoami` succeeds or `GEMINI_API_KEY` is set; if Gemini TTS is not configured yet, briefly remind the user upfront (pointing to [language-study/TTS_SETUP.md](../../language-study/TTS_SETUP.md)) so they can activate higher-quality Gemini speech when ready.
