# The Synthesis Mental Model (Mapped to Arturia Pigments 7)

> **Part of [foundations/](README.md)** — A forward-compatible framework designed for zero unlearning as you move from your first bouncy bass to lush synthwave pads, FM bells, and full mixes.

---

## 1. The Central Illusion: Why Static Waves Sound Dead

When someone opens a synthesizer for the first time, it is easy to assume the secret to great sound design hides in finding one magical waveform—as if a "bouncy 90s bass" or a "lush Fickle Friends pad" is a special static shape frozen inside an oscillator.

Real acoustic instruments never work that way, and neither do memorable synth sounds. Strike a real bass guitar string or a marimba bar, and two things happen within the first quarter-second: first, the **harmonic content collapses rapidly from bright to dark** as high-frequency vibrations lose energy faster than the fundamental pitch; second, the **volume rises sharply and decays into space**. A piano key held down does not stay frozen—its brightness, pitch stability, and loudness are constantly shifting curves over time.

Every synthesizer on Earth, from a 1970s Minimoog to **Arturia Pigments 7**, is simply an architecture for generating raw harmonic material and **sculpting how that material moves across time**. Once you see synthesis as *raw spectrum shaped over time*, six seemingly intimidating synth engines stop looking like six separate worlds and reveal themselves as variations on one clean machine.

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
Think of oscillators the way a sculptor thinks of uncarved marble or a cook thinks of raw aromatics. A pure **sine wave** has energy at *only one frequency* (the fundamental pitch you pressed on your MIDI keyboard). It feels heavy and clean, which makes it priceless as a sub-bass anchor—yet there is nothing extra inside it for a filter to carve.

By contrast, a **sawtooth** or **square** wave packs a dense staircase of **upper harmonics** (integer multiples of your played pitch: $2f, 3f, 4f, 5f, \dots$). Those upper frequencies are what your ear interprets as buzz, grit, brassiness, or shine. Even before touching a filter, choosing between a sawtooth (every harmonic present, rich and brassy), a square/pulse (odd harmonics dominant, hollow and woody), or a wavetable/FM carrier (evolving or metallic overtone clusters) simply decides **what raw overtones exist on the table**.

Inside **Pigments 7**, you have two main engine slots (**Engine 1** and **Engine 2**—each switchable across *Analog*, *Wavetable*, *Sample*, *Granular*, *Harmonic*, and *Modal*) plus a dedicated **Utility Engine** tucked beside them. That Utility Engine is a quiet superpower for your taste references: it gives you a **Sub oscillator** (pure low-end weight) and two noise layers that can either go through the filters or bypass them directly to the output so your low end never gets thinned out by aggressive mid-range sculpting.

### Role 2: The Shaper — Carving Brightness and Focus
Once you have an overtone-rich source, a **low-pass filter** acts like an adjustable ceiling over the frequency spectrum. Everything below the **Cutoff** frequency passes through untouched; frequencies above it get rolled off gently (`12 dB/oct`, bright and airy like a classic Roland Juno) or steeply (`24 dB/oct`, focused and punchy like a classic Moog ladder).

Right at that cutoff boundary sits **Resonance** (`Res`). Instead of dropping smoothly down the cliff, resonance builds a narrow hill of energy right before the drop-off. Turn resonance down to zero and the cutoff feels smooth and polite; push resonance into its middle sweet spot and the synth emphasizes a specific narrow band of frequencies—an artificial **formant**, much like shaping your mouth from *"oo"* to *"oh"* to *"aw"* while humming the same note. Push resonance very high and that narrow hill begins ringing on its own like a whistle or laser.

In **Pigments 7**, **Filter 1** and **Filter 2** can run in series (one feeding the next) or parallel, and each gives you selectable topologies: **MultiMode** (clean, versatile 12/24/36 dB precision), **Mini** (warm Moog-style ladder that subtly thins low bass as resonance rises—a crucial physical quirk!), **Jup-8** (silky, glassy synthpop sweep), **MS-20** (sharp, aggressive bite), **Matrix 12**, plus Pigments 7's character filters (**Rage**, **Ripple**, **Reverb**).

### Role 3: The Contour — Volume, Release, and Negative Space
Before modulation enters the story, **Env VCA** (Pigments 7's dedicated amplifier envelope, upgraded in v7 with smooth **S-shaped curves** that eliminate ugly onset clicks while keeping punchy transients) governs how loud the sound is across a note's life:
- **Attack**: How fast volume rises from silence when a key is pressed.
- **Decay**: How fast volume settles from its initial peak down to the sustain plateau.
- **Sustain**: The held volume level *while your finger stays down* (or while a Piano Roll bar continues).
- **Release**: How long the tail lingers *after* the key is lifted.

Crucially, **Env VCA** works hand-in-hand with your **Keyboard / Voice** mode (`Poly` for lush chords vs. `Mono` or `Legato` for tight basslines, plus `Glide` time) and your note lengths. Bounce, groove, and clarity depend just as much on the tiny pockets of silence *between* notes as on the notes themselves.

### Role 4: Modulators — The Hidden Hands Turning Knobs at Millisecond Speed
A human hand cannot twist a Filter Cutoff knob from 2,500 Hz down to 180 Hz in 180 milliseconds on every single sixteenth note—and reset cleanly every time. That is what **Modulators** do.

In **Pigments 7**, modulation is completely visual: grab **`Env 2`** (or `Env 3`, an `LFO`, or `Velocity`) and drag it directly onto a parameter knob like **Filter Cutoff**, or hover the knob and click the small **`+`** badge. A color-coded ring immediately wraps around that knob showing the exact range of motion. Instead of a frozen tone, every note now triggers a miniature choreography: `Env 2` flings the filter ceiling open on impact and snaps it closed; `Env 3` can briefly kick oscillator pitch up by an octave for 20 milliseconds to create a drum-like knock; `Velocity` can widen the filter sweep only on accented MIDI hits.

This single idea—*an envelope or LFO temporarily displacing a parameter from its resting home*—accounts for almost everything ears describe as "lush," "bouncy," "breathing," or "alive."

### Role 5: Space & Color — Framing the Halo Around the Core
Finally, **FX A**, **FX B**, and the **Aux** send bus add width, saturation, and room (**Chorus JUN-6**, **Tape Echo**, **Shimmer/Plate Reverb**, **Multiband**, **Distortion**, **Corroder**). Here we foreshadow one of the most protective habits you will carry all the way to Stage 5 mixing: **Mono Anchor + Lush Halo**. Keep sub-bass frequencies centered, dry, and solid; save lush stereo chorus, wide detuned saws, and sparkling delays for mid/high layers and pads so your full mix hits hard in the chest *and* wraps widely around the listener's head.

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

1. **"Filter Cutoff is just a volume knob."** Lowering a low-pass cutoff removes *upper harmonics first* while leaving fundamental bass pitch intact until very low frequencies. Changing cutoff changes **timbre and perceived distance** ("bright/close" vs. "warm/behind glass"), not merely loudness.
2. **"Adding unison and stereo chorus makes a bass sound bigger."** Unison and stereo chorus multiply detuned copies across Left and Right speakers—gorgeous on pads and synth leads (*Fickle Friends / Glades* chorus chords), yet destructive on sub-bass because out-of-phase low frequencies cancel each other out, turning weight into hollow mush. Build width **above** the sub, never inside it.
3. **"Subtractive synthesis and FM synthesis are totally different universes."** Classic 90s house/pop FM basses (*TX81Z Lately Bass*, *M1 Organ*) feel weirdly related to rubbery analog filter basses for a simple physical reason: both use a **fast decaying envelope to trigger a burst of upper harmonics that rapidly collapses back to a warm fundamental**. One opens a low-pass gate over existing harmonics; the other briefly injects FM depth to generate harmonics and pull them back. Same perceptual physics, different overtone flavor.
4. **"More layers and effects equal a fuller sound."** Fullness comes from **each frequency zone having a clear job without fighting** and **contrast against silence**. A single well-shaped sawtooth + clean sub with breathing room sounds twice as huge in a mix as five smeared presets competing for 200 Hz.
