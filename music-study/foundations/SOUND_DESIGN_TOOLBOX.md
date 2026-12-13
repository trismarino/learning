# Sound Design Diagnostic Toolbox

> **Part of [foundations/](README.md)** — Just as tasting under- vs. over-extracted coffee isolates one variable at a time, diagnosing a synth patch works best by naming **what your ear hears**, tracing the **physical cause**, and testing **one control change** in Pigments 7.

---

## Quick Symptom $\to$ Cause $\to$ Single-Variable Fix

| What You Hear | Likely Physical / Synth Cause | First Single-Variable Experiment in Pigments 7 |
| :--- | :--- | :--- |
| **Flat, static, lifeless slab** | Spectrum isn't changing over time (`Cutoff` sits wide open or `Env 2` modulation depth is `0`) | Lower **Filter Cutoff** (`120–250 Hz`), drag **`Env 2`** onto Cutoff, set `Env 2` Attack `0 ms`, Sustain `0%`, Decay `180–260 ms`. |
| **Plucky, yet stiff/woody instead of "rubbery"** | Filter sweeps smoothly downward without a focused resonant formant peak | Slowly raise **Filter Resonance** into the `25–45%` sweet spot while looping a bass groove. |
| **Thin or hollow low end when Resonance goes up** | Classic ladder-filter behavior (`Mini` / 24 dB topologies attenuate sub fundamentals as resonance rises) | Enable **Utility Engine `Sub`** (Sine wave, `-1` or `0` oct) and route it to **Direct Out** (or Filter 2) so fundamental weight stays untouched. |
| **Too "acid," laser-like, or chirpy** | `Resonance` is pushed too high (`>60%`) or `Env 2` modulation depth sweeps too high too fast | Pull **Resonance** down 15–20% or trim the `Env 2 → Cutoff` modulation ring depth. |
| **Buzzy notes blur into a drone (no bounce)** | Missing **negative space**: `Env VCA` Sustain is max (`1.0`) + MIDI notes touch end-to-end, or Release is too long | Shorten note gate lengths slightly in Piano Roll (or lift finger earlier on MIDI keyboard), pull `Env VCA` Release down (`20–60 ms`), or lower `Env VCA` Sustain slightly with a `180–300 ms` Decay. |
| **Dull, muffled thud with no presence** | Cutoff starts too low *and* `Env 2` depth is too narrow, or harmonic source is just a pure Sine wave | Check that **Osc 1** is Saw or Square (not Sine), then widen `Env 2 → Cutoff` depth slightly so bright transients peek through. |
| **Soft "bwah" swell instead of crisp snap** | `Env 2` Attack or `Env VCA` Attack is > `10–15 ms`, or Decay curve is bowed outward (linear/log) | Set Attack to `0 ms` (relying on Pigments 7's anti-click S-curve) and curve **Decay** steeply inward (exponential) for rapid recoil. |
| **Click or pop at note start/end** | Instant `0 ms` discontinuity on pure low frequencies or abrupt Release cut | Add `1–3 ms` Attack or `15–30 ms` Release on `Env VCA` (or enable `Mono/Legato` appropriately for bass). |
| **Bass disappears or feels phasey in headphones/mono** | Unison detune, stereo `Chorus`, or wide stereo `Reverb` applied to low frequencies | Turn off Unison on low oscillators, keep `Sub` strictly mono, and high-pass any Chorus/Reverb return above `150–200 Hz` (or turn FX off on the bass patch while sculpting). |
| **Lush pad sounds harsh, fatiguing, or pokes out** | Too much energy around `2–5 kHz` (`Cutoff` too high or bright saw unison left raw) | Roll Filter Cutoff down slightly, use `12 dB/oct` `MultiMode` or `Jup-8` slope for silky air, and keep Attack gentle (`30–120 ms`) for chords. |
