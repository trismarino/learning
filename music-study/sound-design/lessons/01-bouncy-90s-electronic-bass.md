# Lesson 1: Why 90s Electronic Basses Bounce (and How to Sculpt Bounce in Pigments 7)

> **Part of [Stage 1: Sound Design](../README.md)** · Paired with [Bouncy Bass Interactive Lab](../visualizers/bouncy-bass-lab.html) · Foundations: [SYNTHESIS_MENTAL_MODEL.md](../../foundations/SYNTHESIS_MENTAL_MODEL.md) & [SOUND_DESIGN_TOOLBOX.md](../../foundations/SOUND_DESIGN_TOOLBOX.md).

---

## 1. The Opening Mystery: Two Basses, Same Note, Totally Different Gravity

Press the key **`F1`** (or **`G1`**) on a plain, unfiltered synth bass, and you hear a heavy, static buzz sitting flat on the floor like an iron weight.

Now cue up a classic 90s dance record—or modern pop tracks built on that lineage like **ILLIT's *"Magnetic"* **, **FIFTY FIFTY's *"Pookie"* **, **KiiiKiii's *"I Do Me"* **, or **izna's *"Lean on Me"* and *"Infinity"* **—and press that same **`F1`**. Suddenly the low end springs upward off the beat like a rubber ball off hardwood.

Nothing changed about the pitch (`F1` is still ~43.65 Hz). What changed is **choreography inside a quarter of a second**.

Beginners often hunt through presets trying to stumble across a "bouncy waveform." That fails because **bounce is not a waveform**—it is four coordinated acoustic forces firing over 150–300 milliseconds, supported by clean sub weight so lush pads from **Fickle Friends**, **Glades**, **Youha**, **Gryffin**, and **NOTD** can float cleanly overhead.

Keep this forward-compatible thesis in mind: **electronic bounce is rapid *spectral recoil* paired with *resonant roundness* and *microscopic air between notes*.**

On every hit, the synth flings a bright curtain open, lets a focused resonant peak snap back down through the overtones like an elastic band, and drops into negative space so the next note can rebound. Once you own that mechanism, it explains both 90s FM basses and shimmering indie-synthpop chord plucks.

---

## 2. Quick Orientation: Your Lab Bench (FL Studio 2026 + Pigments 7 + Web Visualizer)

Before building inside Pigments 7, open the offline **[Bouncy Bass Interactive Lab](../visualizers/bouncy-bass-lab.html)** for two minutes and click **Play Groove**.

Switch between preset **1. Raw Unfiltered Saw** and **2. Classic 90s Rubbery Bounce** while watching the **Harmonic Spectrum** graph:
- On preset 1, every upper harmonic bar stays frozen.
- On preset 2, a bright orange wave leaps rightward on each hit and snaps shut in milliseconds while the sub bar holds steady on the left.

Now bring that ear into **FL Studio 2026** with **Arturia Pigments 7** loaded on a Channel Rack slot:

1. **Switch to Synth View**: Click **Synth** (next to *Play*) along the top bar so you see both engines, dual filters, bottom envelopes (`Env VCA`, `Env 2`, `Env 3`), and the modulation strip.

2. **Start Clean**: Click the preset title dropdown (top left) and select **New Preset** to load a clean `Default` Init patch with zero hidden effects or macros.

3. **Set Up Your Loop & Keys**: Drop this 1-bar syncopated **124 BPM** groove into FL Studio's **Piano Roll** in Pattern mode so both hands stay free to sweep knobs while listening:

```text
Beat:    | 1  .  .  . | 2  .  .  . | 3  .  .  . | 4  .  .  . |
Step:      1  2  3  4   5  6  7  8   9 10 11 12  13 14 15 16
F2 (Oct):  .  .  .  .   .  .  .  .   .  .  .  .   .  . [x] .
F1 (Root):[x] .  . [x]  .  . [x] .   .  . [x] .  [x] .  .  .
Length:    2 steps     2 steps     2 steps     2  1  1  1  (short gaps!)
```

4. **Leave Gate Air & Test Live**: Shorten each Piano Roll note slightly (roughly 60–75% gate) so notes do not touch end-to-end. Pause the loop anytime to test finger staccato and velocity live on your **MIDI keyboard**.

---

## 3. Dissecting "Bounce" One Layer at a Time in Pigments 7

We will build the sound from scratch, adding **one layer at a time** so your ear connects every module to the exact shift it creates.

### Layer 1 — Harmonic Fuel (`Analog` Engine: Giving the Filter Something to Carve)

In Pigments 7's `Default` Init patch, click **Engine 1**'s engine label and switch from *Wavetable* to **Analog**. Mute `Osc 2` and `Osc 3` so only **`Osc 1`** is playing, and choose a **Sawtooth** wave.

Right now it sounds raw and buzzy—closer to an angry 8-bit horn than a 90s dance bass. Why start so harsh?

Because of **Spectrum as Raw Material**: a Sawtooth wave packs every integer harmonic ($1f, 2f, 3f, 4f, 5f, \dots$), giving you rich upper clay for the filter to sculpt.

Run a quick contrastive check across waveforms:
- Switch `Osc 1` to **Sine**: deep and heavy, yet completely inert—there are no upper harmonics to carve.
- Switch to **Square**: only *odd* harmonics ($1f, 3f, 5f, \dots$), creating a woody, hollow 90s organ-bass flavor.
- Return to **Sawtooth** for the creamiest, densest harmonic fuel.

### Layer 2 — Spectral Recoil (`Filter 1` Low-Pass + `Env 2` Dragged to `Cutoff`)

Open the center **Filter 1** panel, set it to **`MultiMode`** in **LP 24** (24 dB/octave low-pass), and drag the big **`Cutoff`** knob down into a dark rumble around **120–220 Hz**.

Right now the bass sounds heavy and completely dead—like knocking on a padded door. Watch how one modulation link creates instant pluck and spring:

1. Click **`Env 2`** in the bottom Envelopes strip (`Env VCA` handles overall volume; `Env 2` is free to drive any target).

2. Drag the **`Env 2` pill** directly onto Filter 1's **`Cutoff`** knob (or hover `Cutoff` and click `+`). Turn its modulation depth ring up to around **`+0.35` to `+0.55`**.

3. Shape **`Env 2`** cleanly:
   - **Attack**: `0 ms` (Pigments 7's smooth S-curves keep `0 ms` punchy without ugly clicks).
   - **Sustain**: **`0.00`** (essential—if Sustain stays up, the filter stays parked open instead of snapping back down).
   - **Decay**: **`180–260 ms`**, with the **Decay Curve** handle pulled inward steeply (exponential).
   - **Release**: **`~120–180 ms`** so released notes close smoothly.

Listen to the loop now: that flat rumble turns into a snappy bass immediately!

On every hit, `Env 2` throws `Cutoff` open into bright upper frequencies (`~1,500–3,000 Hz`) and slams it back down to `150 Hz` in a quarter-second. Your ear fuses that ultra-fast spectral collapse into **physical elasticity**, like a compressed spring snapping shut.

### Layer 3 — The Rubber Factor (`Resonance` + Filter Topology)

Now the patch plucks cleanly, yet probably feels dry or "tocky"—more like a muted guitar pick than a liquid 90s dance bass.

While looping your pattern, slowly turn Filter 1's **`Resonance`** knob from `0%` up to `25%`, then `35–42%`, and keep pushing toward `75%` to hear the far boundary.

At **`25–42%` resonance**, the filter adds a narrow energy hill right at the moving `Cutoff` edge. As `Env 2` sweeps downward at millisecond speed, that resonant hill glides across overtones like a throat shifting vowels (*"ow" $\to$ "oo"*), giving 90s bass its **rubbery bounce**.

Push past `60–75%`, and that rubber turns into a sharp acid-laser whistle.

Test three filter flavors in **Filter 1** without touching any other knobs:
- **`MultiMode` (LP 24)**: Tight, modern, transparent pop punch (*ILLIT / FIFTY FIFTY / KiiiKiii* clarity).
- **`Mini` (Ladder LP 24)**: Creamy vintage warmth—notice how deep sub weight dips slightly once Resonance passes `30%` (classic ladder behavior we solve in Layer 5).
- **`MS-20` (LP 12)**: Grittier, sharper resonant snarl for tougher rave basses.

### Layer 4 — Rebound Air & Pocket (`Env VCA`, `Mono` / `Legato` & `Glide`)

Play two versions on your MIDI keyboard: hold keys continuously until the next hit (`legato` overlap), then lift slightly early leaving crisp breaths between notes.

The difference is huge: **bounce requires negative space to rebound into**. Just as a basketball cannot bounce while glued to the floor, bass hits lose punch if their volume never dips between attacks.

Dial that contour inside **`Env VCA`** and **Voice / Keyboard**:

- **Attack**: `0–2 ms` for instant transient impact.
- **Auto-Air (Piano Roll / Driving Loops)**: Drop `Env VCA` **Sustain** to **`0.25–0.50`** (`0.00` for tight sub-plucks) with **Decay** at **`250–450 ms`** and **Release** at **`25–60 ms`**.
- **Finger-Controlled Pocket**: Keep **Sustain** higher (`0.70–0.85`), **Release** short (`20–45 ms`), and shape note gaps directly on your MIDI keyboard or Piano Roll.
- **Switch `Poly` $\to$ `Mono` or `Legato`**: Never let two bass pitches overlap as muddy chords. Use **`Mono`** for crisp retriggers on every hit, or **`Legato` + `Glide` (`35–75 ms`)** so non-overlapping notes bounce normally while overlapping keys glide smoothly (*ILLIT "Magnetic"* style).

### Layer 5 — Weight Without Mud (`Utility Engine` Sub + `Velocity → Cutoff`)

When high resonance on `Mini` thins out low end—or a steep filter pluck leaves the bottom feeling light—turn on Pigments 7's **Utility Engine**.

Enable its **`Sub`** oscillator on a pure **Sine** wave (`0` octave if already playing low `F1`, or `-1` octave when playing higher notes), and test its **Output Routing** dropdown:
- Route into **Filter 1** to glue the sub tightly with the filter contour.
- Route to **Direct Out** to bypass Filter 1 completely so deep fundamental weight never thins out under resonance.

For expressive live feel on your **MIDI keyboard**, drag **`Velocity`** onto Filter 1 **`Cutoff`** (`+0.15` to `+0.25`). Soft ghost notes stay tucked and warm while accented hits pop open brighter.

### Layer 6 — Two Classic Extensions: Micro Pitch Knock & the 90s FM Sibling

Once Layers 1–5 click, two small additions unlock almost every classic 90s dance bass family:

1. **Micro Pitch Snap (`Env 3 → Coarse Pitch`)**: Drag **`Env 3`** onto `Osc 1`'s **Coarse Pitch** (`+12` to `+24` semitones), set Attack `0 ms`, Sustain `0`, Decay **`15–30 ms`**. At 20 ms you won't hear a siren—just a tight, drum-like **"thock"** locking the bass onto a house kick.

2. **The 90s FM / M1 Organ Bounce Sibling (Zero-Unlearning Reveal)**: Check preset **4. 90s FM / Organ Slap** in **[Bouncy Bass Interactive Lab](../visualizers/bouncy-bass-lab.html)** (or modulate a Sine core with fast-decaying `Env 2` FM Index inside Pigments 7).

   It follows the *exact same spectral recoil arc*—a fast burst of upper overtones snapping down to a warm fundamental—simply swapping carved sawtooth harmonics for glassy, woody FM sidebands.

---

## 4. Axes of Variation: The "Bounce Periodic Table"

Rather than memorizing one fixed patch, map how **turning one knob** shifts you smoothly from cell to cell:

### Axis Map A: Filter Recoil Shape (`Env 2 Decay` × `Filter Resonance`)

| `Env 2 Decay` \ `Resonance` | **Low (`0–10%`) — Polite & Woody** | **Sweet Spot (`25–45%`) — Elastic 90s Bounce** | **High (`60%+`) — Sharp / Acid Edge** |
| :--- | :--- | :--- | :--- |
| **Ultra-Short (`60–130 ms`)** | Tight sub-thump / muted UK garage knock | Crisp modern pop sub-pluck (*FIFTY FIFTY / izna* clean pocket) | Percussive laser blip / zappy electro |
| **Medium (`160–280 ms`)** | Warm retro round bass | **Classic Rubbery 90s Dance Bounce** (signature sweet spot) | Liquid squelchy 303 / energetic rave bounce |
| **Long (`380–650 ms`)** | Lush synthwave driving pad-bass | Vocal "bwah" wah-bass / expressive synthwave solo bass | Dramatic filter-sweep lead |

### Axis Map B: Harmonic Engine × Groove Articulation

| Tone Source \ Articulation | **Tight Staccato / Short `Env VCA`** | **Syncopated 90s Dance Pocket** | **Selective `Legato` + `Glide` Overlap** |
| :--- | :--- | :--- | :--- |
| **Analog Saw + `Sub`** | Punchy synthwave / modern pop driver | Classic warm Eurodance / 90s house | Glossy modern K-pop / R&B-pop bounce (*ILLIT "Magnetic"* style) |
| **Analog Square (`Osc 1`)** | Hollow, woody sub-pluck | Classic 90s deep-house hollow bounce | Smooth rubbery garage glide |
| **Clean Core + Fast `Env 2` FM Bite** | Percussive woody slap | **TX81Z / M1 Organ 90s House Bass** | Glassy Y2K / futuristic pop bass |

---

## 5. Boundary Mapping: Where Bounce Breaks (`Inside / Edge Case / Outside`)

The fastest way to master a mechanism is to **break it on purpose** and hear the exact edge where bounce vanishes:

1. **Killing Negative Space (`Outside`)**: Turn `Env VCA` Sustain to `1.0` and stretch all Piano Roll notes end-to-end (or test **Boundary: Legato Drone** in the Web Lab). Without pockets of air between hits, groove turns flat.

2. **Softening the Attack (`Edge Case` $\to$ `Outside`)**: Raise `Env 2` Attack to `25 ms` (lazy swell), then `70 ms` (pad/brass swell—ideal for **Fickle Friends / Youha** chorus pads, fatal for bass bounce).

3. **Pushing Resonance Too Far (`Edge Case`)**: Push Resonance past `65%` on `Mini` or `MS-20`. The bass loses low weight and turns into a piercing acid whistle unless anchored by `Sub`.

4. **Stereo Smearing the Sub (`Outside`)**: Enable 4-voice Unison detune on `Osc 1` or put wide `Chorus JUN-6` directly across sub frequencies. Left/right phase cancellation hollows out the bass weight—keep sub **mono** and save stereo width for higher chords.

---

## 6. Context Reuse: Turning Your Bouncy Bass into a Lush Synthpop Chord Pluck

Watch how cleanly this same patch transforms into **Fickle Friends**, **Glades**, **Youha**, **Gryffin**, or **NOTD** sparkle by changing just three context variables:

1. Switch Voice Mode from `Mono` to **`Poly`**.
2. Play **two octaves higher** (`C3–G4`) and strike a lush chord like `F major 7` (`F3 - A3 - C4 - E4`) or `G add9` (`G3 - A3 - B3 - D4`).
3. On the **FX** tab, add **`Chorus JUN-6`** (`FX A`) plus dotted-8th stereo **`Delay`** and high-passed **`Reverb`** (`FX B`), and soften Filter Resonance to `15–22%`.

Instantly your bouncy bass becomes a shimmering synthpop chord pluck! The core recoil engine didn't change—only octave, polyphony, and stereo halo shifted.

---

## 7. 6-Rung Mastery Ladder (Active Practice)

Work through these rungs in order before designing patches from scratch:

- **Rung 1 — Contrastive Listening (Web Lab)**: Open [bouncy-bass-lab.html](../visualizers/bouncy-bass-lab.html), play *90s Dance Syncopated Bounce*, and move **one slider at a time**—predicting what your ear and the FFT spectrum will do *before* dragging.

- **Rung 2 — Guided Build in Pigments 7**: Load `New Preset` inside FL Studio 2026, loop the 1-bar Piano Roll groove, and build Layers 1–5 step by step.

- **Rung 3 — Faded Rebuild (Roles Only)**: Reset to `New Preset` and rebuild the bass purely by functional role without peeking at exact numbers (*Harmonic Fuel $\to$ Filter Recoil $\to$ Resonance $\to$ VCA Air & Mono $\to$ Sub Weight*).

- **Rung 4 — Diagnostic Ear Repair**: Intentionally break the patch three ways (stuck Cutoff, slow Attack, killed Sub), close your eyes while adjusting blindly, and repair each using [SOUND_DESIGN_TOOLBOX.md](../../foundations/SOUND_DESIGN_TOOLBOX.md).

- **Rung 5 — Three Bounce Personalities**: Dial in (1) **Warm 90s Club Rubbery** (`Analog Saw` + `Mini` + ~35% Resonance + Micro Pitch Knock), (2) **Dreamy Modern Pop Glide** (`MultiMode` + generous `Sub` + `Legato` 45 ms Glide), and (3) **TX81Z / M1 FM Slap**.

- **Rung 6 — Signature Patch & Groove**: Write an original 2-bar bassline on your MIDI keyboard or Piano Roll, save your signature Pigments preset, and log what clicked in [patches/_TEMPLATE.md](../patches/_TEMPLATE.md) and [SESSION_LOG.md](../../SESSION_LOG.md).
