# Sound Design Diagnostic Toolbox

> **Part of [foundations/](README.md)** — Diagnose a synth patch the same way you dial in coffee: name **what your ear hears**, trace the **physical cause**, and change **one variable at a time** in Pigments 7.

---

## Symptom → Cause → First Single-Variable Test

- **Flat, static, lifeless slab** → Spectrum is not moving (`Cutoff` sits wide open or `Env 2` depth is `0`). Lower Filter `Cutoff` to `120–250 Hz`, drag **`Env 2`** onto Cutoff, and set Attack `0 ms`, Sustain `0%`, Decay `180–260 ms`.
- **Plucky, yet stiff or woody instead of rubbery** → Filter drops without a focused formant peak. Slowly raise **Filter Resonance** into `25–45%` while looping the groove.
- **Thin low end when Resonance rises** → Ladder filter (`Mini` / 24 dB) attenuates sub fundamentals as resonance increases. Turn on **Utility Engine `Sub`** (Sine, `-1` or `0` oct) and route it to **Direct Out**.
- **Too acid, laser-like, or chirpy** → Resonance is pushed too high (`>60%`) or `Env 2` depth sweeps too far. Pull Resonance down 15–20% or trim the `Env 2 → Cutoff` ring depth.
- **Notes blur into a drone (no bounce)** → Missing negative space (`Env VCA` Sustain at `1.0`, touching MIDI notes, or long Release). Shorten note gates slightly, drop `Env VCA` Release to `20–60 ms`, or lower Sustain with a `180–300 ms` Decay.
- **Dull, muffled thud with no presence** → Cutoff sits too low with narrow `Env 2` depth, or `Osc 1` is a pure Sine. Switch `Osc 1` to Saw or Square, then widen `Env 2 → Cutoff` depth slightly.
- **Soft swell instead of crisp snap** → Attack on `Env 2` or `Env VCA` exceeds `10–15 ms`, or Decay curve bends outward. Set Attack to `0 ms` and pull the Decay curve handle steeply inward (exponential).
- **Click or pop at note start or end** → Abrupt discontinuity at zero-level edges. Add `1–3 ms` Attack or `15–30 ms` Release on `Env VCA`, and check `Mono`/`Legato` retriggers.
- **Bass weakens or feels phasey in mono/headphones** → Unison detune or wide stereo FX hit sub frequencies. Turn off Unison on low oscillators, keep `Sub` strictly mono, and high-pass FX returns above `150–200 Hz`.
- **Lush pad sounds harsh or fatiguing** → Too much raw energy around `2–5 kHz`. Roll Cutoff down gently, try a `12 dB/oct` `MultiMode` or `Jup-8` slope, and lengthen Attack (`30–120 ms`).

> **Recall:** Change one control at a time. Static → add `Env 2 → Cutoff`. Stiff → `25–42%` Resonance. Thin low end → `Sub` to Direct Out. Drone → shorten gates & Release. Phasey bass → keep everything under ~150 Hz mono.
