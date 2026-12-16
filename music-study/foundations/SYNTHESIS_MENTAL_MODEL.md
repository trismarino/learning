# The Synthesis Mental Model (Mapped to Arturia Pigments 7)

> **Part of [foundations/](README.md)** — A forward-compatible framework designed for zero unlearning as you move from your first bouncy bass to lush synthwave pads, FM bells, and full mixes.

---

## 1. The Central Illusion: Why Static Waves Sound Dead

Beginners often assume the secret to great synth sound design hides inside one magical static waveform—like a "bouncy 90s bass" shape frozen inside an oscillator.

Real instruments never work that way. Strike a bass string or marimba bar and two things shift in the first quarter-second: **upper harmonics decay rapidly from bright to dark**, and **loudness peaks and fades into space**.

Every synthesizer from a 1970s Minimoog to **Arturia Pigments 7** follows that same blueprint: generate raw harmonic fuel, then **sculpt how it moves over time**. Once you see synthesis as *spectrum shaped over time*, six intimidating engines become variations on one clean machine.

```mermaid
flowchart LR
    S["1. Source (Raw Harmonics)<br/>Engine 1 & 2 + Utility Sub/Noise"] --> F["2. Shaper (Spectral Sculpture)<br/>Filter 1 & 2 (Cutoff + Resonance)"]
    F --> A["3. Contour (Volume & Air)<br/>Env VCA + Note Gate + Voice Mode"]
    A --> FX["4. Space & Color<br/>FX A / B / Aux (Chorus, Tape, Delay, Reverb)"]
    M["Modulators (Motion Over Time)<br/>Env 2, Env 3, LFOs, Velocity, Macros"] -.->|"Opens & closes spectrum"| F
    M -.->|"Micro pitch snap / vibrato / timbre"| S
```

---

## 2. The Five Functional Roles (From Physics to Pigments 7)

### Role 1: The Source — Harmonic Fuel, Not Yet a Sound

Think of oscillators like uncarved marble or raw aromatics. A pure **sine wave** carries energy at only *one frequency* (your fundamental note), making it a clean sub anchor—yet leaving zero upper harmonics for a filter to carve.

A **sawtooth** or **square** wave packs a dense staircase of **upper harmonics** ($2f, 3f, 4f, 5f, \dots$) that your ear perceives as buzz, brassiness, or shine:
- **Sawtooth**: Every harmonic present—rich, warm, creamy clay for carving.
- **Square / Pulse**: Mainly odd harmonics—woody, hollow, clarinet-like house character.
- **Wavetable / FM**: Metallic, glassy, or evolving overtone clusters.

Inside **Pigments 7**, you get two main slots (**Engine 1** and **Engine 2**, each switchable across *Analog*, *Wavetable*, *Sample*, *Granular*, *Harmonic*, and *Modal*) plus a **Utility Engine** beside them.

That **Utility Engine** gives you a dedicated **Sub oscillator** and noise layers that can bypass the filters directly to the output—protecting your sub weight whenever filters sweep aggressively.

### Role 2: The Shaper — Carving Brightness and Focus

A **low-pass filter** acts like an adjustable ceiling over the spectrum. Everything below **`Cutoff`** passes untouched; frequencies above it roll off gently (`12 dB/oct`, bright Juno air) or steeply (`24 dB/oct`, punchy Moog focus).

Right at that cutoff cliff sits **`Resonance`** (`Res`). Instead of dropping smoothly, resonance builds a narrow hill right before the drop-off—creating an artificial vocal formant (*"oo" $\to$ "oh" $\to$ "aw"*) at moderate settings, or an acid laser whistle when pushed high.

In **Pigments 7**, **Filter 1** and **Filter 2** run in series or parallel with distinct characters: **`MultiMode`** (clean pop precision), **`Mini`** (creamy ladder that subtly thins sub weight as resonance rises), **`Jup-8`** (silky synthpop sweep), **`MS-20`** (aggressive bite), and creative filters (`Rage`, `Ripple`, `Reverb`).

### Role 3: The Contour — Volume, Release, and Negative Space

**Env VCA** (upgraded in Pigments 7 with click-free S-shaped onset curves) governs loudness across a note's life:

- **Attack**: How fast volume rises from silence when a key strikes.
- **Decay**: How fast volume settles from its peak down to the sustain plateau.
- **Sustain**: The held level *while your finger stays down* (or a Piano Roll bar holds).
- **Release**: How long the tail lingers *after* the note ends.

Crucially, **Env VCA** pairs with **Keyboard / Voice** mode (`Poly` for chords vs. `Mono` or `Legato` + `Glide` for bass). Bounce relies just as much on tiny breaths *between* notes as on the hits themselves.

### Role 4: Modulators — The Hidden Hands Turning Knobs at Millisecond Speed

A human hand cannot snap `Cutoff` from 2,500 Hz down to 180 Hz inside 180 ms on every sixteenth note. That is what **Modulators** do.

In **Pigments 7**, grab **`Env 2`** (or `Env 3`, an `LFO`, or `Velocity`) and drag it onto any knob like **Filter Cutoff**, or click the knob's **`+`** badge. A color-coded ring wraps around the knob to animate its motion on every hit.

This single idea—*an envelope temporarily displacing a knob from its resting home*—accounts for almost everything listeners describe as "lush," "bouncy," "breathing," or "alive."

### Role 5: Space & Color — Framing the Halo Around the Core

Finally, **FX A**, **FX B**, and the **Aux** send add stereo sheen and saturation (**Chorus JUN-6**, **Tape Echo**, **Shimmer/Plate Reverb**, **Multiband**, **Corroder**).

Carry this habit all the way to Stage 5 mixing: **Mono Anchor + Lush Halo**. Keep sub-bass dead-center and dry; save stereo chorus, detuned saws, and shimmering delays for chords and pads overhead.

---

## 3. Pigments 7 Quick Reference Map

| Conceptual Role | Where to Look in Pigments 7 (**Synth View**) | Key Controls to Know First |
| :--- | :--- | :--- |
| **View Switch** | Top header bar: **Play** vs. **Synth** | Use **Synth** when learning/designing; **Play** gives the audio-reactive visualizers & macros once patched |
| **Reset to Clean Slate** | Preset Menu (top left) $\to$ **New Preset** | Loads a clean `Default` init patch (Wavetable/Analog basics, clean filter, zero clutter) |
| **Source (Harmonics)** | **Engine 1** & **Engine 2** tabs + **Utility Engine** | Select `Analog` (3 oscs), `Wavetable`, `Harmonic`, etc.; toggle `Sub` Osc in Utility |
| **Shaper (Tone Ceiling)** | **Filter 1** & **Filter 2** center panels | Filter type (`MultiMode`, `Mini`, `Jup-8`, `MS-20`), `Cutoff`, `Resonance`, `Routing` |
| **Contour (Volume)** | **Envelopes** strip (bottom center): **`Env VCA`** | `Attack`, `Decay`, `Sustain`, `Release` + Decay curve bend |
| **Modulators (Motion)** | **Env 2**, **Env 3**, **LFO 1–3**, **Velocity** | Click-drag source strip onto any knob, or click the knob's `+` modulation slot |
| **Feel & Glide** | **Keyboard / Voice** section (bottom right / toolbar) | `Poly` vs. `Mono` vs. `Legato`, `Glide` (Portamento) time |
| **Space & Gloss** | **FX** tab (`FX A`, `FX B`, `Aux`) | `Chorus JUN-6`, `Delay`, `Reverb`, `Tape`, `Multiband` |

---

## 4. Fragile Myths to Discard on Day One (Zero Unlearning)

1. **"Filter Cutoff is just a volume knob."** Lowering Cutoff trims *upper harmonics first* while preserving fundamental pitch—changing brightness and distance ("close/bright" vs. "warm/muffled"), not just volume.

2. **"Unison and stereo chorus make a bass sound bigger."** Detuned stereo copies on sub-bass cause left/right phase cancellation, hollowing out weight. Build stereo width **above** the sub.

3. **"Subtractive and FM synthesis are separate worlds."** Both classic rubbery analog basses and 90s FM basses (*TX81Z Lately Bass*, *M1 Organ*) use a **fast decaying envelope collapsing a burst of upper harmonics down to a warm fundamental**—only the overtone texture differs.

4. **"More layers equal a fuller sound."** Fullness comes from **clear frequency zones without collisions** and **contrast against silence**—one well-shaped bass + clean sub beats five muddy presets fighting around 200 Hz.
