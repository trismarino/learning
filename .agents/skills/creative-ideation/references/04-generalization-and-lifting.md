# 04 — Generalization, Abstraction & Concept Lifting

Strong creators rarely invent every idea from scratch—they **lift** a working pattern off its original surface, turn frozen assumptions into dials, and operate on concepts like mathematical objects.

---

## 1. Abstraction Laddering (Up → Lateral → Down)

- **Core Mechanism**: Moving horizontally between surface ideas stays trapped in one paradigm. Stepping **Up** strips accidental implementation details to reach the *invariant function, tension, or desire*; moving **Lateral** discovers sibling carriers at that altitude; stepping **Down** grounds the new carrier into vivid concrete form.
- **When to Use**: Escaping incremental tweaks ("a slightly faster horse") or porting a beloved idea into a new medium.
- **Agent Protocol**:
  1. Write the starting concrete idea (`Rung 0`).
  2. Climb 2 rungs (`Why does this work? What fundamental problem/pleasure is it solving?`).
  3. Generate 3 **radically different paradigms** at `Rung 2` that fulfill the same invariant.
  4. Drop back down to `Rung 0` with one vivid, specific concrete mechanism.
- **LLM Failure Mode & Countermeasure**: Climbing too high into meaningless platitudes (*"create connection"*). *Countermeasure*: Stop climbing while the abstract statement still carries *distinctive tension or constraints* (e.g., *"trade short-term legibility for long-term spatial mastery"*).
- **Worked Transformation**:
  - *Rung 0*: Spaced-repetition flashcards.
  - *Rung 2 (Invariant)*: Re-encounter a fading pattern *just before* collapse inside a fresh context that forces reconstruction rather than recognition.
  - *Lateral Rung 0*: An atmospheric exploration game whose abandoned regions slowly **fog over in real time** unless you revisit and solve a mutated variant of the puzzle that unlocked them.

---

## 2. Parameterization — Constants-to-Variables (Pólya)

- **Core Mechanism**: Every familiar concept hides **frozen constants** everyone stopped noticing: *1 protagonist, 2D flat plane, integer turns, linear time, symmetric knowledge, permanent ownership*. Turning any hidden constant into a variable **k** instantly turns one idea into an infinite family.
- **The 7 Canonical Probes for k**:
  - `k = 0`: Collapse it completely (zero players, zero melody, zero interface, zero combat).
  - `k = 1` vs `k = 2`: Collapse plural to singular, or split singular into a contested pair.
  - `k = -1` (Negative / Debt): Turn value into debt, memory into forgetting, damage into borrowing.
  - `k = fractional / continuous`: Make discrete binaries smooth dials (half-alive, 0.37 loyal, probabilistic doors).
  - `k = infinity / abundance`: Remove scarcity completely and see what *new* scarcity replaces it.
  - `k = f(t)` (Dynamic): Make the constant drift over time, age, distance, or mastery.
  - `k = f(observer)`: Make the parameter depend on who is looking, listening, or acting.
- **Agent Protocol**: Extract 4 hidden constants from the idea → draw 2 probes with `ideation_engine.py draw --deck generalize` → trace what breaks and what brand-new logic replaces it.
- **Worked Transformation**:
  - *Source*: A murder mystery with `k = 1` victim and `k = 1` culprit.
  - *Probe `k = f(t)`*: Every hour of real investigation, the *culprit role* moves to whoever gained the most leverage from the detective's previous deduction.

---

## 3. Invariant Extraction & Context Transplant

- **Core Mechanism**: Separate an artifact's **causal skeleton** (the graph of forces, feedback loops, and payoffs) from its **accidental skin** (era, genre, instruments, ingredients, aesthetic). Transplant that exact skeleton into a foreign context—keeping all edge ratios intact.
- **When to Use**: Turning a favorite work in Domain A into something genuinely original in Domain B (without plagiarizing its surface).
- **Agent Protocol**:
  1. Redact every proper noun and domain-specific noun from the reference description (`[A]`, `[B]`, `[Resource]`, `[Threshold]`).
  2. Verify the redacted skeleton still describes a compelling dynamic.
  3. Substitute concrete nouns from an unrelated domain (use `ideation_engine.py draw --deck domains`).
  4. Adapt where the new domain's physics pushes back—that friction births originality.
- **Worked Transformation**:
  - *Skeleton from sourdough baking*: A living culture decays unless regularly fed; dividing it shares potential across vessels; temperature shifts the sour-to-sweet balance over hours.
  - *Transplanted into collaborative music*: A shared audio loop bank that requires contributors to **prune and feed** stems every week or harmonic warmth drifts toward sour detuned drone.

---

## 4. Concept Algebra (Extrapolation, Dual, Quotient, Product)

- **Core Mechanism**: Treat strong creative works as vectors and structures you can manipulate algebraically:
  - **Vector Extrapolation — `B + (B - A)`**: Compare a conventional baseline **A** with a bold evolution **B**. Isolate the *directional delta* `(B - A)` and push **one full step further past B** instead of merely copying B.
  - **Concept Dual**: Invert paired poles throughout the entire structure (`figure ↔ ground`, `signal ↔ noise`, `resource ↔ constraint`, `player ↔ level`, `author ↔ reader`, `permanent ↔ ephemeral`).
  - **Quotient (Collapse Distinction)**: Take two categories everyone treats as fundamentally separate and declare them *the same object*. Trace the wild consequences.
  - **Cross-Product**: Factor two works into `(Structure, Surface, Pacing, Stakes)` and assemble an unbuilt cross-term (e.g., `Structure(A) × Stakes(B)`).
- **LLM Failure Mode & Countermeasure**: When asked to "go further than B," LLMs just exaggerate volume/budget ("bigger explosions"). *Countermeasure*: Ensure `(B - A)` captures a **structural shift** (e.g., from explicit goals → player-authored goals; from static harmony → spectral drift), then extend that exact axis.
- **Worked Transformation** *(Extrapolation `B + (B - A)`)*:
  - *A*: Traditional RPG where equipment grants numeric stat bonuses.
  - *B*: Systems where equipment unlocks new verbs/movements.
  - *Delta `(B - A)`*: Items change **what rules you interact with**, not just numbers.
  - *`B + (B - A)`*: Equipment rewrites the **game's win condition or genre**—picking up a ledger turns a dungeon crawl into an audit thriller until you drop it.

---

## 5. Reification & Recursive Self-Application

- **Core Mechanism**:
  - **Reification**: Promote an invisible *verb, transition, error, pause, or relationship* into a **first-class object** you can hold, store, trade, stack, crop, or shatter.
  - **Recursive Self-Application**: Feed an idea's output back as its own input—or apply the work's own structural law to the process of creating/editing it.
- **When to Use**: Unlocking meta-depth, elegant minimalism, or wildly memorable mechanics/premises.
- **Agent Protocol**:
  1. List 3 *invisible transitions or side effects* in the current concept (e.g., hesitation, forgetting, undo, reverb tail, spice bloom).
  2. Pick one and ask: *"What if the user/protagonist/composer could pick this up and put it in a pocket or patch bay?"*
- **Worked Transformation** *(Reification)*:
  - *Invisible transition*: **Hesitation** before sending a message or playing a note.
  - *Reified artifact*: A messaging/music instrument where *every pause before pressing send* crystallizes into a playable harmonic weight or faint watermark that shapes how the recipient receives the phrase.
