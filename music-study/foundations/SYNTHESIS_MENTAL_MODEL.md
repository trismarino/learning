# The Synthesis Mental Model (Pigments 7)

> **Part of [foundations/](README.md)** — One forward-compatible signal-flow model covering bouncy basses, FM plucks, synthwave pads, and full mixes without unlearning.

---

## Why Static Waves Sound Dead

It is tempting to look for a single magical waveform that already sounds like a finished bass or pad. Real instruments never work that way. Strike a bass string or marimba bar and two things change in the first quarter-second: **upper harmonics decay rapidly from bright to dark**, and **loudness peaks and fades into space**.

Every synthesizer from a classic Minimoog to **Arturia Pigments 7** follows that same structure: generate raw harmonic fuel, then **sculpt how it moves over time**.

<svg viewBox="0 0 600 170" role="img" aria-label="Synthesis signal flow: Source feeds Filter feeds Env VCA feeds FX, while Modulators drive Source and Filter">
  <defs>
    <marker id="syn-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--hub-accent, #60a5fa)"/>
    </marker>
    <marker id="syn-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--hub-muted, #98a2b8)"/>
    </marker>
  </defs>
  <rect x="20" y="28" width="118" height="62" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="79" y="53" text-anchor="middle" fill="currentColor" font-size="12.5" font-weight="600">1. Source</text>
  <text x="79" y="72" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">Engines 1–2 + Sub</text>

  <line x1="138" y1="59" x2="162" y2="59" stroke="var(--hub-accent, #60a5fa)" stroke-width="2" marker-end="url(#syn-arrow)"/>

  <rect x="166" y="28" width="122" height="62" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="227" y="53" text-anchor="middle" fill="currentColor" font-size="12.5" font-weight="600">2. Filter</text>
  <text x="227" y="72" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">Cutoff + Resonance</text>

  <line x1="288" y1="59" x2="312" y2="59" stroke="var(--hub-accent, #60a5fa)" stroke-width="2" marker-end="url(#syn-arrow)"/>

  <rect x="316" y="28" width="122" height="62" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="377" y="53" text-anchor="middle" fill="currentColor" font-size="12.5" font-weight="600">3. Env VCA</text>
  <text x="377" y="72" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">Volume + Gate Air</text>

  <line x1="438" y1="59" x2="462" y2="59" stroke="var(--hub-accent, #60a5fa)" stroke-width="2" marker-end="url(#syn-arrow)"/>

  <rect x="466" y="28" width="114" height="62" rx="10" fill="var(--hub-surface, #181c26)" stroke="var(--hub-border, #2a3142)" stroke-width="1.5"/>
  <text x="523" y="53" text-anchor="middle" fill="currentColor" font-size="12.5" font-weight="600">4. FX &amp; Space</text>
  <text x="523" y="72" text-anchor="middle" fill="var(--hub-muted, #98a2b8)" font-size="10.5">Chorus · Delay · Rev</text>

  <rect x="74" y="114" width="214" height="42" rx="9" fill="var(--hub-surface-alt, #202636)" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.4" stroke-dasharray="4 3"/>
  <text x="181" y="139" text-anchor="middle" fill="var(--hub-accent, #60a5fa)" font-size="11.5" font-weight="600">Modulators (Env 2, Env 3, LFO, Velocity)</text>
  <path d="M 110 114 L 79 94" fill="none" stroke="var(--hub-muted, #98a2b8)" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#syn-muted)"/>
  <path d="M 227 114 L 227 94" fill="none" stroke="var(--hub-accent, #60a5fa)" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#syn-arrow)"/>
  <text x="314" y="139" text-anchor="start" fill="var(--hub-muted, #98a2b8)" font-size="10.5">Move knobs automatically each hit</text>
</svg>

---

## Five Functional Roles

- **Source (harmonic fuel)**: oscillators generate raw overtones before shaping. A **sine wave** carries only the fundamental pitch (clean sub anchor, nothing for a filter to carve). A **sawtooth** packs every harmonic ($1f, 2f, 3f, \dots$), a **square** keeps mainly odd harmonics (hollow, woody character), and **wavetable/FM** engines create glassy or metallic clusters. Pigments 7 also provides a **Utility Engine** whose Sub oscillator can route directly to output so low weight survives heavy filtering.
- **Filter (tone ceiling)**: a low-pass filter keeps frequencies below **`Cutoff`** intact and rolls off higher ones gently (`12 dB/oct`) or steeply (`24 dB/oct`). **`Resonance`** adds a narrow energy peak right at that cutoff edge, producing a vocal-like formant shift (*"oo" → "oh" → "aw"*) as it moves. Key Pigments 7 flavors: **`MultiMode`** (transparent pop precision), **`Mini`** (warm ladder that thins sub slightly at high resonance), **`Jup-8`** (silky synthpop sweep), and **`MS-20`** (aggressive bite).
- **Env VCA (volume and negative space)**: shapes loudness across four stages from key press to lift—**Attack** (climb time), **Decay** (drop to held level), **Sustain** (held level while pressed), and **Release** (fade after lift). Paired with Voice mode (`Poly` for chords, `Mono` or `Legato + Glide` for bass), it controls the tiny breaths between notes.
- **Modulators (automated knob motion)**: **`Env 2`**, **`Env 3`**, **LFOs**, and **Velocity** turn knobs faster than a human hand ever could. Drag a modulator pill onto any target knob (like `Cutoff`) to animate it around its resting position on every hit.
- **FX & Space (halo around the core)**: **`FX A`**, **`FX B`**, and **`Aux`** add chorus, tape echo, delay, and reverb. Follow **mono anchor + stereo halo**: keep sub frequencies centered and dry, and reserve width for chords and pads overhead.

---

## Finding Controls in Pigments 7 (Synth View)

- **View switch**: top bar **Synth** (editing & modulation) vs. **Play** (macros & visualizers once patched).
- **Clean slate**: preset menu (top left) → **New Preset** loads a neutral `Default` init patch.
- **Source**: **Engine 1** & **Engine 2** tabs + **Utility Engine** (`Sub` osc and routing dropdown).
- **Filter**: center **Filter 1** & **Filter 2** panels (topology, `Cutoff`, `Resonance`, routing).
- **Contour & Feel**: bottom center **`Env VCA`** (with curve handles) + **Keyboard / Voice** (`Poly` / `Mono` / `Legato` / `Glide`).
- **Modulators**: **`Env 2`**, **`Env 3`**, **`LFO 1–3`**, **`Velocity`** dragged directly onto target knobs (or via the knob's `+` slot).
- **FX**: **FX** tab (`FX A`, `FX B`, `Aux`) for `Chorus JUN-6`, delay, reverb, and saturation.

---

## Four Shortcuts to Avoid Early

- **Cutoff is not a volume knob**: lowering Cutoff trims *upper harmonics first* while keeping fundamental pitch intact, changing brightness and perceived distance rather than just loudness.
- **Stereo chorus does not make bass bigger**: detuning or widening sub frequencies causes left/right phase cancellation that hollows out weight. Build stereo width above the sub.
- **Subtractive and FM bass share the same arc**: both classic analog basses and 90s FM basses (*TX81Z Lately Bass*, *M1 Organ*) collapse a short burst of upper harmonics down to a warm fundamental; only the overtone texture differs.
- **More layers do not mean fuller sound**: clarity comes from distinct frequency zones and contrast against silence, not five overlapping presets crowding 200 Hz.

> **Lesson Recall:** Synthesis = raw harmonic fuel (`Source`) + tone ceiling (`Filter`) + volume/air contour (`Env VCA` + voice mode) + automated knob motion (`Modulators`) + space above the sub (`FX`). Keep sub mono and dry; sculpt brightness over time rather than hunting static waveforms.
