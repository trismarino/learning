# Lesson 1: Why 90s Electronic Basses Bounce (Pigments 7)

> **Part of [Stage 1: Sound Design](../README.md)** · Visualizer: [Bouncy Bass Interactive Lab](../visualizers/bouncy-bass-lab.html) · Foundations: [SYNTHESIS_MENTAL_MODEL.md](../../foundations/SYNTHESIS_MENTAL_MODEL.md) & [SOUND_DESIGN_TOOLBOX.md](../../foundations/SOUND_DESIGN_TOOLBOX.md).

---

## Why 90s Electronic Basses Bounce

Play `F1` on an unfiltered sawtooth synth, and you hear a heavy, static buzz sitting flat on the floor. Now play that same `F1` in a classic 90s dance track (or modern pop built on that lineage like **ILLIT's *"Magnetic"***, **FIFTY FIFTY's *"Pookie"***, **KiiiKiii's *"I Do Me"***, or **izna's *"Lean on Me"*** and ***"Infinity"***). The low end immediately springs off the beat.

The pitch never changed (`F1` is still ~43.65 Hz). What changed is **how the spectrum moves inside a quarter of a second**.

Beginners often hunt through presets looking for a "bouncy waveform." That misses the mechanism because **bounce is not a static waveform**. It is four coordinated forces acting over 150–300 milliseconds: **spectral recoil** (rapid brightness drop), **resonant roundness**, **negative space between notes**, and **clean sub weight** that leaves upper room free for pads (**Fickle Friends**, **Glades**, **Youha**, **Gryffin**, **NOTD**).

Keep that single mechanism in mind: the same recoil arc explains both classic 90s analog/FM basses and bright indie-synthpop chord plucks.

> **Try it:** Open **[Bouncy Bass Interactive Lab](../visualizers/bouncy-bass-lab.html)**, click **Play Groove**, and switch between **1. Raw Unfiltered Saw** and **2. Classic 90s Rubbery Bounce**. Watch the harmonic bars: preset 1 stays frozen, while preset 2 jumps bright on each hit and snaps shut over a steady sub bar.

---

## Setting Up Your Loop in FL Studio & Pigments 7

To hear each parameter change cleanly while keeping both hands free for knobs, set up a simple 1-bar syncopated **124 BPM** loop in **FL Studio 2026** with **Arturia Pigments 7** loaded on a Channel Rack slot:

- Click **Synth** along Pigments 7's top bar (next to *Play*) so you see both engines, dual filters, bottom envelopes (`Env VCA`, `Env 2`, `Env 3`), and the modulation strip.
- Click the preset title dropdown (top left) and pick **New Preset** for a clean `Default` Init patch with zero hidden effects.
- Program this 1-bar 16-step groove in Pattern mode, leaving short note lengths (roughly 60–75% gate) so consecutive hits have breathing room:

<svg viewBox="0 0 600 132" role="img" aria-label="16-step 124 BPM Piano Roll groove with F1 root hits and F2 octave pickup, showing short gaps between notes">
  <rect x="16" y="16" width="568" height="100" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="48" y="42" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11" font-weight="600">BEAT</text>
  <text x="48" y="69" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">F2</text>
  <text x="48" y="99" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">F1</text>

  <text x="92" y="42" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11" font-weight="600">1</text>
  <text x="216" y="42" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11" font-weight="600">2</text>
  <text x="340" y="42" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11" font-weight="600">3</text>
  <text x="464" y="42" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11" font-weight="600">4</text>

  <g stroke="var(--hub-border, #2a3142)" stroke-width="1">
    <line x1="76" y1="50" x2="76" y2="110"/>
    <line x1="200" y1="50" x2="200" y2="110"/>
    <line x1="324" y1="50" x2="324" y2="110"/>
    <line x1="448" y1="50" x2="448" y2="110"/>
    <line x1="572" y1="50" x2="572" y2="110"/>
    <line x1="76" y1="80" x2="572" y2="80"/>
  </g>

  <g fill="var(--hub-surface-alt, #202636)" stroke="var(--hub-border, #2a3142)" stroke-width="0.6" opacity="0.55">
    <rect x="76" y="54" width="31" height="22"/><rect x="107" y="54" width="31" height="22"/><rect x="138" y="54" width="31" height="22"/><rect x="169" y="54" width="31" height="22"/>
    <rect x="200" y="54" width="31" height="22"/><rect x="231" y="54" width="31" height="22"/><rect x="262" y="54" width="31" height="22"/><rect x="293" y="54" width="31" height="22"/>
    <rect x="324" y="54" width="31" height="22"/><rect x="355" y="54" width="31" height="22"/><rect x="386" y="54" width="31" height="22"/><rect x="417" y="54" width="31" height="22"/>
    <rect x="448" y="54" width="31" height="22"/><rect x="479" y="54" width="31" height="22"/><rect x="510" y="54" width="31" height="22"/><rect x="541" y="54" width="31" height="22"/>
    <rect x="76" y="84" width="31" height="22"/><rect x="107" y="84" width="31" height="22"/><rect x="138" y="84" width="31" height="22"/><rect x="169" y="84" width="31" height="22"/>
    <rect x="200" y="84" width="31" height="22"/><rect x="231" y="84" width="31" height="22"/><rect x="262" y="84" width="31" height="22"/><rect x="293" y="84" width="31" height="22"/>
    <rect x="324" y="84" width="31" height="22"/><rect x="355" y="84" width="31" height="22"/><rect x="386" y="84" width="31" height="22"/><rect x="417" y="84" width="31" height="22"/>
    <rect x="448" y="84" width="31" height="22"/><rect x="479" y="84" width="31" height="22"/><rect x="510" y="84" width="31" height="22"/><rect x="541" y="84" width="31" height="22"/>
  </g>

  <rect x="78" y="87" width="46" height="16" rx="4" fill="var(--hub-accent, #60a5fa)"/>
  <rect x="171" y="87" width="46" height="16" rx="4" fill="var(--hub-accent, #60a5fa)"/>
  <rect x="264" y="87" width="46" height="16" rx="4" fill="var(--hub-accent, #60a5fa)"/>
  <rect x="388" y="87" width="46" height="16" rx="4" fill="var(--hub-accent, #60a5fa)"/>
  <rect x="450" y="87" width="46" height="16" rx="4" fill="var(--hub-accent, #60a5fa)"/>
  <rect x="512" y="57" width="24" height="16" rx="4" fill="var(--hub-accent, #60a5fa)" fill-opacity="0.85"/>
</svg>

Pause the loop anytime to test finger staccato and velocity directly on your **MIDI keyboard**.

---

## Building the Patch One Layer at a Time

Add one layer at a time so your ear ties each module directly to the physical shift it creates.

### Layer 1: Harmonic Fuel (`Analog` Engine)

Switch **Engine 1** from *Wavetable* to **Analog**, mute `Osc 2` and `Osc 3`, and set `Osc 1` to a **Sawtooth** wave. It sounds harsh right now, which is intentional: a sawtooth contains every integer harmonic ($1f, 2f, 3f, 4f, \dots$), giving the filter dense raw material to carve.

Compare the three basic shapes directly:

- **Sine**: deep and clean, yet inert because there are no upper harmonics to sweep.
- **Square**: only odd harmonics ($1f, 3f, 5f, \dots$), giving a hollow, woody 90s house flavor.
- **Sawtooth**: every harmonic present, giving the creamiest clay for shaping.

### Layer 2: Spectral Recoil (`Filter 1` + `Env 2 → Cutoff`)

Open **Filter 1**, choose **`MultiMode`** in **LP 24** (24 dB/octave low-pass), and turn **`Cutoff`** down to **120–220 Hz**. Now drag **`Env 2`** from the bottom Envelopes strip onto **`Cutoff`** (depth ring around **`+0.35` to `+0.55`**), and shape `Env 2`:

- **Attack**: `0 ms` (Pigments 7's smooth S-curves prevent harsh clicks).
- **Sustain**: `0.00` (if Sustain stays up, the filter stays parked open instead of recoiling).
- **Decay**: `180–260 ms` with the curve handle pulled steeply inward (exponential).
- **Release**: `120–180 ms` so released notes close cleanly.

On every hit, `Env 2` throws `Cutoff` open into upper frequencies (~1,500–3,000 Hz) and pulls it back down to 150 Hz in about 200 ms. Your ear hears that rapid downward collapse in spectral energy as a tight percussive pluck.

### Layer 3: Resonant Roundness (`Resonance` + Filter Flavor)

At `0%` resonance the pluck feels dry and "tocky." Adding **Resonance** puts a narrow amplitude boost right at the moving cutoff edge. As `Env 2` sweeps downward across the overtones, it mimics how your vocal tract shifts a resonant formant when moving from *"ow"* to *"oo"*. That vowel-like sweep over a steady fundamental is what reads as rubbery bounce.

<svg viewBox="0 0 600 165" role="img" aria-label="Resonant low-pass filter sweep curve moving from high cutoff down to 150 Hz while sub fundamental stays steady">
  <defs>
    <marker id="filt-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--hub-accent, #60a5fa)"/>
    </marker>
  </defs>
  <rect x="18" y="16" width="564" height="133" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <line x1="54" y1="120" x2="552" y2="120" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <line x1="54" y1="36" x2="54" y2="120" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="86" y="138" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">44 Hz (Sub)</text>
  <text x="206" y="138" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">150 Hz (Rest)</text>
  <text x="418" y="138" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="11">2,500 Hz (Hit)</text>

  <line x1="86" y1="54" x2="86" y2="120" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
  <text x="86" y="44" text-anchor="middle" fill="currentColor" font-size="10.5">steady sub</text>

  <path d="M 54 74 L 368 74 Q 408 74 416 42 Q 424 74 446 119" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="2" stroke-dasharray="5 4"/>
  <path d="M 54 74 L 154 74 Q 194 74 202 44 Q 210 74 234 119" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="2.5"/>
  <line x1="396" y1="52" x2="224" y2="52" stroke="var(--hub-accent, #60a5fa)" stroke-width="2" marker-end="url(#filt-arrow)"/>
  <text x="310" y="43" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="11.5" font-weight="600">Env 2 sweep (~200 ms)</text>
  <text x="504" y="88" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">Resonance peak</text>
  <text x="504" y="102" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">(25–42% = rubbery)</text>
</svg>

While looping, sweep **`Resonance`** from `0%` through `25–42%` and up to `75%` to hear where rubber turns into an acid whistle. Then compare three filter topologies without touching another knob:

- **`MultiMode` (LP 24)**: tight, transparent modern pop punch (*ILLIT / FIFTY FIFTY / KiiiKiii* clarity).
- **`Mini` (Ladder LP 24)**: creamy vintage warmth, though deep sub weight dips slightly above `30%` resonance (solved in Layer 5).
- **`MS-20` (LP 12)**: grittier, sharper resonant snarl for tougher rave basses.

### Layer 4: Rebound Air & Voice Mode (`Env VCA` + `Mono` / `Legato`)

Play two versions on your MIDI keyboard: hold keys until they overlap, then lift slightly early to leave short gaps. Bounce needs negative space to rebound into; if loudness never dips between hits, the groove flattens out.

- **Auto-Air (driving loops)**: set `Env VCA` Attack `0–2 ms`, Sustain `0.25–0.50` (`0.00` for tight sub-plucks), Decay `250–450 ms`, Release `25–60 ms`.
- **Finger-Controlled Pocket**: keep Sustain higher (`0.70–0.85`), Release short (`20–45 ms`), and carve note gaps directly with your fingers or Piano Roll.
- **Voice Mode**: switch `Poly` to **`Mono`** (clean retrigger every hit) or **`Legato` + `Glide` (`35–75 ms`)** so separated notes bounce while overlapping notes glide smoothly (*"Magnetic"* style).

### Layer 5: Sub Weight Without Mud (`Utility Engine` + `Velocity`)

If high resonance on `Mini` thins out the bottom, turn on Pigments 7's **Utility Engine**, enable its **Sub** sine oscillator (`0` oct at low `F1`, `-1` oct higher up), and compare routing: into **Filter 1** glues it to the sweep, while **Direct Out** bypasses Filter 1 so deep fundamental weight never thins under resonance.

For expressive playing, drag **`Velocity`** onto Filter 1 **`Cutoff`** (`+0.15` to `+0.25`). Soft ghost notes stay warm and tucked while accented notes pop brighter.

### Layer 6: Two Quick Extensions (Pitch Knock & FM Sibling)

- **Micro Pitch Snap**: drag **`Env 3`** onto `Osc 1` **Coarse Pitch** (`+12` to `+24` semitones), Attack `0 ms`, Sustain `0`, Decay **`15–30 ms`**. At 20 ms you do not hear a siren—just a tight, drum-like knock locking onto a kick.
- **90s FM / M1 Organ Sibling**: check preset **4. 90s FM / Organ Slap** in **[Bouncy Bass Interactive Lab](../visualizers/bouncy-bass-lab.html)**. It uses the exact same spectral recoil arc, simply swapping carved sawtooth harmonics for glassy, woody FM sidebands.

---

## Shaping Variations and Finding Where Bounce Breaks

Shift one knob at a time to move smoothly across bass personalities:

- **Low resonance (`0–10%`)**: short decay gives a muted garage knock; medium gives warm round retro bass; long gives a lush synthwave pad-bass.
- **Sweet-spot resonance (`25–45%`)**: short decay gives crisp modern pop sub-pluck (*FIFTY FIFTY / izna*); medium gives the **classic rubbery 90s dance bounce**; long gives a vocal wah-bass.
- **High resonance (`60%+`)**: short decay turns into a laser blip; medium turns into squelchy 303/rave bounce; long becomes a dramatic filter-sweep lead.

Swap the source and articulation for classic family shifts:

- **Saw + Sub**: tight staccato gives punchy synthwave; syncopated pocket gives 90s house/Eurodance; selective legato glide gives glossy modern K-pop/R&B bounce.
- **Square (`Osc 1`)**: hollow, woody deep-house bounce and rubbery garage glides.
- **Clean core + fast `Env 2` FM bite**: percussive woody slap, **TX81Z / M1 organ house bass**, or glassy Y2K pop bass.

Now test the boundaries by breaking the patch on purpose. Notice which single choice collapses bounce in each case:

- **No negative space**: set `Env VCA` Sustain to `1.0` and stretch notes end-to-end; the groove flattens into a drone.
- **Slow attack**: raise `Env 2` Attack to `25–70 ms`; punch melts into a pad swell.
- **Excess resonance without sub**: push Resonance past `65%` on `Mini` or `MS-20`; low weight disappears into an acid whistle unless anchored by `Sub`.
- **Stereo sub smear**: turn on 4-voice Unison detune or wide `Chorus` across sub frequencies; phase cancellation hollows out the bass. Keep sub mono.

If your bass still punches on attack yet sounds glued together with zero groove, which single layer (1–5) should you check first?

---

## Reusing the Same Patch as a Synthpop Chord Pluck

The exact same recoil engine turns into a bright **Fickle Friends / Glades / Youha / Gryffin / NOTD** chord pluck with three context shifts:

- Switch Voice Mode from `Mono` to **`Poly`**.
- Play two octaves higher (`C3–G4`) using open chords like `Fmaj7` or `Gadd9`.
- Soften Resonance to `15–22%`, then add **`Chorus JUN-6`**, dotted-8th stereo **`Delay`**, and high-passed **`Reverb`** on the FX tab.

Notice how the core mechanism never changed—only octave, polyphony, and stereo halo shifted.

---

## Lesson Recall & Practice Ladder

> **Lesson Recall:** Bounce = rapid spectral recoil (`Env 2` Decay `180–260 ms`, Sustain `0`, `0 ms` Attack) + resonant peak (`25–42%`, "ow → oo" formant sweep) + negative space (`Env VCA` + short note gates + `Mono`/`Legato`) + steady mono `Sub` weight. Stereo width belongs above the sub; the same patch shifts into a synthpop chord pluck with `Poly`, +2 octaves, and FX.

Work through these six active rungs in order:

- **Rung 1 — Contrastive Listening**: In [bouncy-bass-lab.html](../visualizers/bouncy-bass-lab.html), predict what each slider will do to the sound and spectrum *before* dragging it.
- **Rung 2 — Guided Build**: Start from `New Preset` in Pigments 7 and build Layers 1–5 over the 1-bar loop.
- **Rung 3 — Faded Rebuild**: Reset and rebuild purely from functional roles (Fuel → Recoil → Resonance → Air/Mono → Sub) without peeking at numbers.
- **Rung 4 — Ear Repair**: Deliberately break Cutoff, Attack, or Sub, then fix each using [SOUND_DESIGN_TOOLBOX.md](../../foundations/SOUND_DESIGN_TOOLBOX.md).
- **Rung 5 — Three Personalities**: Dial in warm 90s club rubber (`Mini` + pitch knock), dreamy modern pop glide (`MultiMode` + `Sub` + `Legato`), and TX81Z/M1 FM slap.
- **Rung 6 — Signature Groove**: Write a 2-bar original bassline, save your preset, and log what clicked in [patches/_TEMPLATE.md](../patches/_TEMPLATE.md) and [SESSION_LOG.md](../../SESSION_LOG.md).
