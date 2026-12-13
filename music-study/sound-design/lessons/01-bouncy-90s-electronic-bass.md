# Lesson 1: Why 90s Electronic Basses Bounce (and How to Sculpt Bounce in Pigments 7)

> **Part of [Stage 1: Sound Design](../README.md)** · Paired with [Bouncy Bass Interactive Lab](../visualizers/bouncy-bass-lab.html) · Foundations: [SYNTHESIS_MENTAL_MODEL.md](../../foundations/SYNTHESIS_MENTAL_MODEL.md) & [SOUND_DESIGN_TOOLBOX.md](../../foundations/SOUND_DESIGN_TOOLBOX.md).

---

## 1. The Opening Mystery: Two Basses, Same Note, Totally Different Gravity

Press the key **`F1`** (or **`G1`**) on a plain, unfiltered synthesizer bass, and you hear a heavy, static buzz—it sits on the floor like an iron weight. Now cue up a classic 90s dance record, or modern pop tracks built on that lineage like **ILLIT's *"Magnetic"* **, **FIFTY FIFTY's *"Pookie"* **, **KiiiKiii's *"I Do Me"* **, or **izna's *"Lean on Me"* and *"Infinity"* **, and press the exact same **`F1`**. Suddenly the low end springs upward off the beat like a taut rubber ball hitting hardwood. Your head nods before a single drum fill even arrives.

Nothing magical happened to the pitch—the fundamental frequency is still the same ~43.65 Hz `F1`. What changed is **choreography inside a quarter of a second**.

When most beginners hear a bouncy 90s electronic bass, they try to hunt through hundreds of Pigments presets or twist random knobs hoping to stumble across a "bouncy waveform." That search frustrates almost everyone, because **bounce is not a waveform**. Bounce is what happens when **four distinct acoustic forces** fire in coordination over roughly 150 to 300 milliseconds—plus two structural supports that keep the low end massive instead of thin, and leave wide-open room above it for the lush, chorus-washed **Fickle Friends**, **Glades**, **Youha**, **Gryffin**, and **NOTD** synth layers you eventually want floating overhead.

Before we touch a single knob in **Arturia Pigments 7**, keep this forward-compatible thesis in mind: **electronic bounce is rapid *spectral recoil* paired with *resonant roundness* and *microscopic air between notes*.** Every time a note lands, the synthesizer briefly flings a curtain open to expose bright upper frequencies, lets a focused resonant peak glide backward down through the overtones like an elastic band snapping back to rest, and then drops into a pocket of breathing room so the next note has somewhere to rebound from. Once you own that mechanism, you will never have to guess why a bass feels stiff, flat, muddy, or overly acid—and you will discover that the exact same physics also explains classic 90s FM basses *and* crisp indie-synthpop chord plucks.

---

## 2. Quick Orientation: Your Lab Bench (FL Studio 2026 + Pigments 7 + Web Visualizer)

Before building inside Pigments 7, open the offline **[Bouncy Bass Interactive Lab](../visualizers/bouncy-bass-lab.html)** in your browser for two minutes. Click **Play Groove** and toggle between preset **1. Raw Unfiltered Saw** and **2. Classic 90s Rubbery Bounce** while watching the **Harmonic Spectrum** graph at the top. You will literally *see* why static waveforms feel lifeless: on preset 1, every upper harmonic bar stays frozen in place; on preset 2, a bright wave of orange harmonics leaps rightward on each note and snaps shut within a fraction of a second while the low sub bar stays rock-steady on the left.

Now bring that ear into **FL Studio 2026** with **Arturia Pigments 7** loaded on a Channel Rack slot:

1. **Switch to Synth View**: Along the top bar of Pigments 7, click **Synth** (next to *Play*) so you see the full two-engine architecture, central dual filters, bottom envelopes (`Env VCA`, `Env 2`, `Env 3`), and modulation strip. (Version 7's redesigned *Play* view is fantastic for performing macros later, but *Synth* view is our microscope.)
2. **Start from a True Clean Slate**: Click the preset title dropdown in the top left and select **New Preset** (this loads Pigments' clean `Default` Init patch—no hidden reverb tails, macros, or mystery modulation muddying what you hear).
3. **Use Both of Your Inputs Deliberately**:
   - When **sculpting tone**, drop a short 1-bar test groove into FL Studio's **Piano Roll** at **124 BPM** and press Play in Pattern mode so **both hands stay free** to turn knobs slowly and listen critically. Here is a classic 90s syncopated bounce test pattern across one 16-step bar (each column is one 16th note, starting on `F1`, with an upbeat octave jump to `F2` on step 15):

```text
Beat:    | 1  .  .  . | 2  .  .  . | 3  .  .  . | 4  .  .  . |
Step:      1  2  3  4   5  6  7  8   9 10 11 12  13 14 15 16
F2 (Oct):  .  .  .  .   .  .  .  .   .  .  .  .   .  . [x] .
F1 (Root):[x] .  . [x]  .  . [x] .   .  . [x] .  [x] .  .  .
Length:    2 steps     2 steps     2 steps     2  1  1  1  (short gaps!)
```

   - Leave tiny gaps between notes (make each 16th-note bar slightly shorter than full grid length—roughly 60–75% gate) so they do not touch end-to-end.
   - Whenever you want to test **feel, finger staccato vs. held notes, and velocity dynamics**, pause FL Studio's loop and play the exact same groove live on your **MIDI keyboard**.

---

## 3. Dissecting "Bounce" One Layer at a Time in Pigments 7

We are going to build the sound from absolute zero, adding **one feature at a time** so your ear connects every single Pigments 7 module to the exact perceptual shift it causes.

### Layer 1 — Harmonic Fuel (`Analog` Engine: Giving the Filter Something to Carve)
In Pigments 7's `Default` Init patch, **Engine 1** defaults to *Wavetable*. Click the engine type label on Engine 1 and switch it to **Analog**. Mute or turn down `Osc 2` and `Osc 3` for a moment so only **`Osc 1`** is audible, and set `Osc 1` to a **Sawtooth** waveform.

Play your 1-bar loop (or strike `F1` on your MIDI keyboard). Right now it sounds raw, bright, and slightly abrasive—closer to an angry 8-bit horn than a 90s dance bass. Why start with something harsh?

Because of **Spectrum as Raw Material**, our first plot thread. A Sawtooth wave packs every integer harmonic ($1f, 2f, 3f, 4f, 5f, \dots$) smoothly tapering upward. Now perform a quick contrastive test: switch `Osc 1` to a **Sine** wave for four bars, then to a **Square**, then back to **Sawtooth**. Notice how the Sine feels round and deep yet totally inert—there are no upper harmonics above the fundamental `F1`. A Square wave contains only *odd* harmonics ($1f, 3f, 5f, \dots$), giving a hollow, woody, slightly clarinet-like 90s organ bass character (a secret weapon for certain house basses, as we will test shortly). Sawtooth gives the densest, creamiest harmonic clay to sculpt from. Leave `Osc 1` on **Sawtooth** (or blend a subtle `-12` / `0` octave Square on `Osc 2` later once the core works).

### Layer 2 — Spectral Recoil (`Filter 1` Low-Pass + `Env 2` Dragged to `Cutoff`)
Now look at the center **Filter 1** panel. Ensure it is active and set to **`MultiMode`** (or **`Mini`**—we will compare them in Layer 3) in **LP 24** (Low-Pass, 24 dB/octave steepness). Slowly drag the big **`Cutoff`** knob all the way down until the sound turns into a dark, muffled rumble sitting somewhere around **120–220 Hz**.

At this moment, the bass is warm, heavy, and completely dead—like knocking on a padded door from outside the room. Now watch how one modulation connection invents "pluck and spring":

1. Look down at the Envelopes section and click **`Env 2`** (notice `Env VCA` is already hardwired to overall volume; `Env 2` is free to drive any target).
2. Click and drag the **`Env 2` modulation pill** directly onto Filter 1's **`Cutoff`** knob (or hover `Cutoff` and click `+`, then turn up `Env 2`). Set the glowing modulation ring around `Cutoff` to roughly **`+0.35` to `+0.55`** (roughly half to two-thirds of a clockwise sweep upward from your low dark resting Cutoff).
3. Shape **`Env 2`** cleanly:
   - **Attack**: `0 ms` (or `~1–2 ms` if you want softer clicklessness—Pigments 7 already uses smooth S-shaped envelope onset curves to keep `0 ms` clean and punchy).
   - **Sustain**: **`0.00`** (all the way down! This is critical: if Sustain stays high, the filter stays parked open instead of snapping back down).
   - **Decay**: Start around **`180–260 ms`**, and pull the **Decay Curve** handle slightly inward (exponential—a steep drop at first that tapers smoothly at the bottom).
   - **Release**: Match the Decay or keep slightly shorter (`~120–180 ms`) so released notes close smoothly rather than popping.

Listen to the loop now. Instantaneously, that lifeless rumble transforms into a snappy synth bass! Why? On the exact millisecond a note strikes, `Env 2` leaps to its peak and temporarily shoves Filter 1's `Cutoff` ceiling high up into the bright upper harmonics (`~1,500–3,000 Hz`). Before your ear even finishes registering the brightness, `Env 2` collapses exponentially back down to zero—slammimg the filter ceiling back to `150 Hz`. Your brain does not hear "bright then dark" as two separate events; it fuses that fast downward spectral sweep into **physical elasticity**, the sensation of a compressed spring releasing and snapping home.

### Layer 3 — The Rubber Factor (`Resonance` + Filter Topology)
Right now the patch plucks, yet it probably feels a bit dry, stiff, or "tocky"—more like a muted guitar pick than a glossy, liquid 90s dance bass. Reach for the **`Resonance`** knob right next to `Cutoff` on Filter 1.

While the loop plays, turn `Resonance` up slowly from `0%` toward `25%`, then `35–42%`, and keep going up to `75%` just to hear the far side of the cliff.

Here is the physics of what just happened in your headphones: at `0%` resonance, the low-pass filter rolls off harmonics smoothly. As you dial `Resonance` into the **`25–42%` sweet spot**, the filter injects a narrow energy spike—a glowing resonant hill—right at the edge of the moving `Cutoff` frequency. Because `Env 2` is sweeping that Cutoff downward at millisecond speed, that boosted hill **glides through harmonic after harmonic on the way down**, accentuating each overtone briefly like a finger sliding down a tight string or a throat changing vowel shapes (*"ow" $\to$ "oo"*). That sweeping formant peak is the unmistakable **rubbery "boing / bwomp"** of 90s electronic bass. Push Resonance past `60–75%` and the rubber turns into a whistling acid laser (iconic for 303 acid techno, yet usually too sharp for glossy pop or synthwave).

Now do a quick contrastive topology test inside **Filter 1** without moving anything else:
- **`MultiMode` (LP 24)**: Clean, punchy, transparent modern pop precision—fantastic for *ILLIT / FIFTY FIFTY / KiiiKiii* clarity.
- **`Mini` (Ladder LP 24)**: Creamy, thick vintage warmth—and notice one fascinating quirk: as you push `Resonance` past `30%` on `Mini`, the deep sub-bass fundamental subtly drops in volume! That classic Moog ladder gain-compensation behavior is famous in hardware, and knowing *why* it happens brings us directly to Layer 5.
- **`MS-20` (LP 12)**: Grittier, sharper resonant bite—great when you want an edgier 90s rave snarl.

Pick whichever flavor smiles back at your ear (start with `MultiMode LP 24` or `Mini` for now).

### Layer 4 — Rebound Air & Pocket (`Env VCA`, `Mono` / `Legato` & `Glide`)
Even with `Env 2` and `Resonance` dialed in, play two versions of the bassline on your MIDI keyboard: first hold each key all the way down until the next key (`legato` overlap), then play crisp notes where your finger lifts slightly early leaving tiny breaths between notes.

The difference is shocking. When notes bleed together continuously, the sound loses half its bounce—because **bounce requires negative space to rebound into**. Just as a basketball cannot bounce if it stays glued to the floor, a bass note feels punchier when its amplitude drops briefly before the next hit.

In Pigments 7, **`Env VCA`** controls that volume contour:
- Keep **`Attack`** at `0–2 ms` for instant transient impact.
- You have two musical options depending on how you play/program notes:
  - **Plucky Auto-Air (Great for Piano Roll & Driving Grooves)**: Lower `Env VCA` **`Sustain`** to **`0.25–0.50`** (or even `0.00` for ultra-tight modern sub-plucks) with **`Decay`** around **`250–450 ms`** and short **`Release`** (`25–60 ms`). Now even if you hold a key slightly too long, the volume naturally tucks inward after the attack, carving room for the next bounce!
  - **Finger-Controlled Pocket**: Keep `Env VCA` **`Sustain`** higher (`0.70–0.85`), **`Release`** short (`20–45 ms`), and shape the groove directly with your **MIDI keyboard gate lengths** or **Piano Roll note ends**.
- Check the **Voice / Keyboard** panel in Pigments 7: switch from `Poly` to **`Mono`** (or **`Legato`**). Why? On bass, you never want two low notes overlapping accidentally and creating muddy chord mud in the sub octave.
  - Use **`Mono`** (retriggering envelopes on every note) when you want crisp, bouncy 90s dance articulation on every hit.
  - Try **`Legato` + `Glide` (`35–75 ms`)** when you want that liquid modern K-pop / pluggnb bass slide (*ILLIT "Magnetic"* / *KiiiKiii* style): non-overlapping notes bounce normally with full filter snap, while deliberately **overlapping two notes** slides smoothly between pitches without re-plucking!

### Layer 5 — Weight Without Mud (`Utility Engine` Sub + `Velocity → Cutoff`)
Remember how the `Mini` ladder filter thinned out deep sub weight when we raised Resonance—or how a steep filter pluck can leave the bottom feeling light between notes? That is why Pigments 7 gives you a **Utility Engine** sitting right beside Engines 1 and 2.

Turn on the **Utility Engine**, enable its **`Sub`** oscillator, choose a pure **Sine** (or soft Triangle) wave, set its octave so it matches or sits cleanly underneath `Osc 1` (careful not to go *too* low if `Osc 1` is already at `F1` = 43 Hz; match `0` octave or play `F2` if dropping `-1` octave!), and watch its **Output Routing** dropdown. You can route the Sub into **Filter 1** (so it shares the filter envelope) *or* send it to **Direct Out** (bypassing Filter 1 completely so your deep fundamental weight stays unshakeable regardless of how aggressively Filter 1's resonance moves!). If routed to Direct Out, remember to keep `Osc 1` or `Filter` clean enough—or better yet, blend a subtle amount of `Sub` through `Filter 1` vs. `Direct Out` and hear which glues tighter with `Env VCA`.

One extra secret for expressive bounce when playing on your **MIDI keyboard**: drag **`Velocity`** onto Filter 1's **`Cutoff`** (subtle positive depth, around `+0.15` to `+0.25`). Suddenly soft ghost notes stay dark, round, and tucked into the pocket while accented hits pop open brighter—breathing human life into a mechanical pattern.

### Layer 6 — Two Classic Extensions: Micro Pitch Knock & the 90s FM Sibling
Once Layers 1–5 click, two optional extensions unlock almost every famous 90s dance bass variation:

1. **Micro Pitch Snap (`Env 3 → Coarse Pitch`)**: Grab **`Env 3`**, drag it onto `Osc 1`'s **Coarse Pitch** (or Engine Pitch), set `Env 3` Attack `0 ms`, Sustain `0`, Decay **`15–30 ms`**, and nudge modulation depth up **`+12` to `+24` semitones**. At 20 milliseconds, your ear does not hear a siren or pitch bend—it hears a tight, drum-like **"thock / knock"** right at the start of the bass note, gluing the bass onto a 90s house kick drum! (Turn `Env 3` on and off to hear how subtle yet addictive that transient punch is.)
2. **The 90s FM / M1 Organ Bounce Sibling (Zero-Unlearning Reveal)**: Earlier in [SYNTHESIS_MENTAL_MODEL.md](../../foundations/SYNTHESIS_MENTAL_MODEL.md), we debunked the myth that subtractive analog and 90s FM basses (*Yamaha TX81Z "Lately Bass"* or Korg M1 organ basses) belong to different worlds. Test this right now in the **[Bouncy Bass Interactive Lab](../visualizers/bouncy-bass-lab.html)** by clicking preset **4. 90s FM / Organ Slap**, or inside Pigments 7 by switching Engine 1 to **Wavetable** (or Analog with `Osc 2` modulating `Osc 1` via **FM** on `Modulator`): use a clean Sine/Triangle core and modulate the **FM Index / Depth** with a fast-decaying `Env 2` (`0 ms` attack, `~180 ms` decay, `0` sustain). You get the *exact same spectral recoil arc*—burst of upper overtones collapsing rapidly to a warm fundamental—except instead of smooth sawtooth harmonics carved by a filter, the burst carries glassy, woody, metallic FM sidebands. Same physics, different coat of paint!

---

## 4. Axes of Variation: The "Bounce Periodic Table"

Rather than memorizing one fixed bass recipe, map where your sound lives along two intersecting axes. Turning **one knob** shifts you cleanly from cell to cell:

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

The fastest way to master a sound is to **break it on purpose** and listen to the exact moment the magic vanishes. Run these four quick boundary checks in Pigments 7 or the Web Lab:

1. **Boundary 1 — Killing Negative Space (`Outside`)**: Turn `Env VCA` Sustain to `1.0` and stretch all Piano Roll notes so they touch end-to-end with zero gap (or click **Boundary: Legato Drone** in the Web Lab). Notice how `Env 2` still triggers, yet without pockets of air and crisp amplitude decay, the groove flattens out.
2. **Boundary 2 — Softening the Transient (`Edge Case` $\to$ `Outside`)**: Raise `Env 2` Attack from `0 ms` to `25 ms`, then `70 ms`. Around `25 ms`, the bounce turns into a lazy rubbery swell ("bwaaah"); by `70 ms`, it has crossed into a pad/brass swell—great for **Fickle Friends / Youha** chorus pads, fatal for bass bounce.
3. **Boundary 3 — Pushing Resonance Past the Sweet Spot (`Edge Case`)**: Push Filter Resonance past `65%` on `Mini` or `MS-20`. The bass stops feeling weighty and turns into a piercing nasal whistle—especially if you didn't anchor the low end with the Utility `Sub` oscillator.
4. **Boundary 4 — Stereo Smearing the Sub (`Outside`)**: Turn **Unison** up to 4 voices with detune on `Osc 1`, or slap a wide `Chorus JUN-6` directly across the entire bass patch with no high-pass filter. On stereo speakers or headphones, the upper buzz sounds wide, yet the sub weight wobbles and thins out intermittently due to phase cancellation. Keep bass cores **mono**; save stereo width for **Context Reuse** below!

---

## 6. Context Reuse: Turning Your Bouncy Bass into a Lush Synthpop Chord Pluck

Here is where our fourth plot thread—and your bridge toward **Fickle Friends**, **Glades**, **Youha**, **Gryffin**, and **NOTD**—reveals itself in thirty seconds. Take the exact bouncy bass patch you just built in Pigments 7 and change only **three contextual things**:

1. Switch Voice Mode from `Mono` back to **`Poly`**.
2. Play **two octaves higher** on your MIDI keyboard (`C3–G4` instead of `F1`) and strike a dreamy four-note chord—for instance `F major 7` (`F3 - A3 - C4 - E4`) or `G add9` (`G3 - A3 - B3 - D4`).
3. Now—because you are no longer sitting in the mono sub-bass zone—go to Pigments' **FX** tab, drop **`Chorus JUN-6`** into `FX A` and a dotted-8th stereo **`Delay`** (plus a touch of high-passed **`Reverb`**) into `FX B`, and gently pull `Resonance` down slightly (`15–22%`).

Instantly, your 90s rubbery bass becomes a **shimmering, wide, glossy modern synthpop chord pluck**! The *internal architecture*—sawtooth harmonics + fast `Env 2` filter recoil + crisp gate air—did not change at all. Only the octave, polyphony, and stereo halo shifted.

---

## 7. 6-Rung Mastery Ladder (Active Practice)

Work through these rungs in order—never skip straight to guessing from scratch until the ear-feedback loops in Rungs 1–4 feel effortless:

- **Rung 1 — Contrastive Listening (Web Lab + Ear)**: Open [bouncy-bass-lab.html](../visualizers/bouncy-bass-lab.html), run the *90s Dance Syncopated Bounce* pattern, and click through all presets while watching the live FFT spectrum and waveform. Change **one slider at a time** (`Cutoff`, `Resonance`, `Env 2 Decay`, `VCA Gate`, `Sub`, `Pitch Snap`, `FM Bite`) and predict what the spectrum and your ear will do *before* dragging.
- **Rung 2 — Guided Build in Pigments 7**: Load `New Preset` in FL Studio 2026, set up the 1-bar Piano Roll loop (or play live on your MIDI keyboard), and build Layers 1–5 step by step until you hear crisp, weighty bounce.
- **Rung 3 — Faded Rebuild (Structure Only, No Numbers)**: Reset Pigments to `New Preset` again. Without re-reading any millisecond or percentage numbers, rebuild the bass purely by functional roles: *Harmonic Fuel $\to$ Filter Recoil $\to$ Resonant Formant $\to$ VCA Air & Mono $\to$ Sub Weight*.
- **Rung 4 — Diagnostic Ear Repair**: Ask yourself to break the patch three ways (e.g., open `Cutoff` too high; zero out `Env 2` Sustain/Decay improperly; disable `Sub` with high `Mini` Resonance), close your eyes while twisting blindly or loading a broken variant, and fix each using [SOUND_DESIGN_TOOLBOX.md](../../foundations/SOUND_DESIGN_TOOLBOX.md).
- **Rung 5 — Target-Character Matching (Three Voices)**: Starting from your clean build, dial in three distinct bounce personalities by ear:
  1. **Warm 90s Club Rubbery** (`Analog Saw` + `Mini` LP24 + ~35% Resonance + `Env 3` Micro Pitch Knock).
  2. **Dreamy Modern Pop Pluck + Glide** (`Saw/Square` blend + `MultiMode` LP24 + generous `Utility Sub` + `Legato` with `45 ms` Glide, testing overlapping octave slides on your MIDI keyboard).
  3. **90s Organ / FM Slap** (clean core + fast-decay FM modulation instead of heavy filter resonance).
- **Rung 6 — Signature Patch & Groove Creation**: Create a 2-bar bassline you genuinely love on your MIDI keyboard or FL Studio Piano Roll, sculpt your own signature bouncy bass preset in Pigments 7, save the preset inside Pigments, and document what made it work using [patches/_TEMPLATE.md](../patches/_TEMPLATE.md) (plus a quick 1-minute note in [SESSION_LOG.md](../../SESSION_LOG.md)).
