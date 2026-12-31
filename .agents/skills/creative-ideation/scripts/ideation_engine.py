#!/usr/bin/env python3
"""Computational ideation engine for the creative-ideation Antigravity skill.

Zero-dependency Python 3.10+ CLI providing operations LLMs cannot reliably
perform in-context:
  - draw:  True-entropy / seeded stratified card draws, multi-stage operator
           pipelines, and persistent non-repeating deck state.
  - morph: Exact Zwicky morphological matrix CSP solver with Cross-Consistency
           Assessment (CCA), dead-state detection, and farthest-point
           (max-min Hamming distance) diverse sampling.
  - grid:  Persistent Periodic-Table / MAP-Elites archive manager & analyzer
           with Mendeleev gap ranking, exact 2x2 analogy quad detection
           (A : B :: C : ?), frontier cells, and distant crossover pairs.
  - audit: Mode-collapse & diversity auditor computing per-axis normalized
           Shannon entropy, pairwise Hamming distance, near-duplicate flags,
           and under-represented target coordinates.
"""

from __future__ import annotations

import argparse
import itertools
import json
import math
import random
import secrets
import sys
from collections import Counter
from pathlib import Path
from typing import Any

# ---------------------------------------------------------------------------
# Curated Domain-General Ideation Decks
# ---------------------------------------------------------------------------

DECKS: dict[str, list[dict[str, str]]] = {
    "sit": [
        {
            "id": "sit-01",
            "category": "closed-world-operator",
            "name": "Subtraction",
            "prompt": "Remove an essential, load-bearing component rather than a minor ornament. What new role, aesthetic, or emergent workaround replaces it?",
        },
        {
            "id": "sit-02",
            "category": "closed-world-operator",
            "name": "Division",
            "prompt": "Split a unified element physically, functionally, or temporally and rearrange the pieces. Preserve the pieces, break the default arrangement.",
        },
        {
            "id": "sit-03",
            "category": "closed-world-operator",
            "name": "Multiplication",
            "prompt": "Duplicate an existing component inside the system, then alter one key parameter on the copy (scale, timing, phase, audience, or constraint).",
        },
        {
            "id": "sit-04",
            "category": "closed-world-operator",
            "name": "Task Unification",
            "prompt": "Assign a second, unexpected job to an element that is already present—especially a byproduct, constraint, or passive background piece.",
        },
        {
            "id": "sit-05",
            "category": "closed-world-operator",
            "name": "Attribute Dependency",
            "prompt": "Couple two variables that are currently independent (or decouple two that always move together) so one dynamically shifts in response to the other.",
        },
    ],
    "triz": [
        {
            "id": "triz-01",
            "category": "inventive-principle",
            "name": "Segmentation",
            "prompt": "Break the whole into independent, modular, or reconfigurable parts so different zones obey different rules.",
        },
        {
            "id": "triz-02",
            "category": "inventive-principle",
            "name": "Taking Out / Extraction",
            "prompt": "Isolate the single offending or essential property and remove it from the rest—or keep only that pure signal.",
        },
        {
            "id": "triz-03",
            "category": "inventive-principle",
            "name": "Local Quality",
            "prompt": "Replace uniform structure with deliberate gradients or distinct zones optimized for different roles.",
        },
        {
            "id": "triz-04",
            "category": "inventive-principle",
            "name": "Asymmetry",
            "prompt": "Break an assumed symmetry (timing, rhythm, visual balance, power, information) to unlock direction or tension.",
        },
        {
            "id": "triz-05",
            "category": "inventive-principle",
            "name": "Merging",
            "prompt": "Bring adjacent or parallel elements together in space or time so they share one mechanism or moment.",
        },
        {
            "id": "triz-06",
            "category": "inventive-principle",
            "name": "Universality",
            "prompt": "Make one compact structure perform multiple incompatible-looking functions simultaneously.",
        },
        {
            "id": "triz-07",
            "category": "inventive-principle",
            "name": "Nesting (Matryoshka)",
            "prompt": "Place one structure inside another—conceptually, spatially, or narratively—so layers reveal themselves sequentially.",
        },
        {
            "id": "triz-08",
            "category": "inventive-principle",
            "name": "Preliminary Counteraction",
            "prompt": "Pre-load an opposing tension or preparation so the main event resolves cleanly or snaps with surprising momentum.",
        },
        {
            "id": "triz-09",
            "category": "inventive-principle",
            "name": "Beforehand Cushioning",
            "prompt": "Prepare graceful recovery, alternate reading, or soft landing before the failure or peak ever hits.",
        },
        {
            "id": "triz-10",
            "category": "inventive-principle",
            "name": "The Other Way Round (Inversion)",
            "prompt": "Invert the primary action: make the moving piece fixed and the fixed piece move, or flip cause and effect.",
        },
        {
            "id": "triz-11",
            "category": "inventive-principle",
            "name": "Dynamics",
            "prompt": "Turn a static setting, form, or rule into something that continuously adapts over time or interaction.",
        },
        {
            "id": "triz-12",
            "category": "inventive-principle",
            "name": "Periodic Action",
            "prompt": "Replace continuous effort with pulses, beats, intervals, or rhythmic cycles—and vary their frequency.",
        },
        {
            "id": "triz-13",
            "category": "inventive-principle",
            "name": "Blessing in Disguise",
            "prompt": "Capture a waste product, error, noise floor, or weakness and amplify it into the signature asset.",
        },
        {
            "id": "triz-14",
            "category": "inventive-principle",
            "name": "Feedback",
            "prompt": "Route the output back to steer the input—creating self-tuning loops, escalation, or emergent instability.",
        },
        {
            "id": "triz-15",
            "category": "inventive-principle",
            "name": "Intermediary",
            "prompt": "Insert a temporary translator, buffer, or third object that bridges two elements that refuse to connect directly.",
        },
        {
            "id": "triz-16",
            "category": "inventive-principle",
            "name": "Self-Service",
            "prompt": "Let the system maintain, explain, score, or remix itself using energy/information already produced during use.",
        },
        {
            "id": "triz-17",
            "category": "inventive-principle",
            "name": "Cheap Disposable Proxy",
            "prompt": "Replace an expensive, permanent, or sacred artifact with an ephemeral, low-stakes draft that encourages risk.",
        },
        {
            "id": "triz-18",
            "category": "inventive-principle",
            "name": "Another Dimension",
            "prompt": "Step out of the current flat line or plane: stack vertically, fold, tilt, or shift into a second time/context layer.",
        },
        {
            "id": "triz-19",
            "category": "inventive-principle",
            "name": "Porous / Selective Permeability",
            "prompt": "Instead of a solid wall or open door, build a membrane that lets one property pass while blocking another.",
        },
        {
            "id": "triz-20",
            "category": "inventive-principle",
            "name": "Phase Transition",
            "prompt": "Push a continuous variable past a threshold so the artifact changes state completely (liquid-to-solid, whisper-to-roar, rule-to-play).",
        },
        {
            "id": "triz-s1",
            "category": "physical-separation",
            "name": "Separate in Time",
            "prompt": "Resolve a contradiction (both P and not-P) by assigning P to one moment/phase and not-P to another.",
        },
        {
            "id": "triz-s2",
            "category": "physical-separation",
            "name": "Separate in Space",
            "prompt": "Resolve a contradiction by assigning P to one zone/layer/channel and not-P to another.",
        },
        {
            "id": "triz-s3",
            "category": "physical-separation",
            "name": "Separate by Scale (Whole vs. Part)",
            "prompt": "Let the micro-elements obey property P while the macro-system exhibits property not-P (or vice versa).",
        },
        {
            "id": "triz-s4",
            "category": "physical-separation",
            "name": "Separate by Condition",
            "prompt": "Make the same element express P under trigger/context A and not-P under trigger/context B.",
        },
    ],
    "heuristics": [
        {
            "id": "dh-01",
            "category": "spatial-structural",
            "name": "Collapse or Expand Space",
            "prompt": "Allow the structure to fold flat, telescope, inflate, or compress when inactive or transitioning.",
        },
        {
            "id": "dh-02",
            "category": "spatial-structural",
            "name": "Hollow Out / Create Interiority",
            "prompt": "Turn a solid core into a shell, vessel, or frame so something unexpected can live inside the void.",
        },
        {
            "id": "dh-03",
            "category": "spatial-structural",
            "name": "Flip Inside-Out",
            "prompt": "Expose the hidden skeleton, wiring, or backstage logic as the primary surface feature.",
        },
        {
            "id": "dh-04",
            "category": "spatial-structural",
            "name": "Repeat with Progressive Drift",
            "prompt": "Array similar units in sequence while steadily mutating one parameter across the series.",
        },
        {
            "id": "dh-05",
            "category": "spatial-structural",
            "name": "Merge Separate Components",
            "prompt": "Fuse two parts that currently live apart into a single continuous silhouette or interaction.",
        },
        {
            "id": "dh-06",
            "category": "spatial-structural",
            "name": "Bend, Skew, or Twist the Axis",
            "prompt": "Take a rigidly orthogonal grid, curve, or sequence and introduce deliberate torsion or slant.",
        },
        {
            "id": "dh-07",
            "category": "temporal-behavioral",
            "name": "Stage Gradual Reveal",
            "prompt": "Hide key capability or meaning behind a sequence of discovered layers rather than showing everything upfront.",
        },
        {
            "id": "dh-08",
            "category": "temporal-behavioral",
            "name": "Add Adjustable Threshold",
            "prompt": "Give the user or system a dial between two qualitative modes instead of locking one fixed preset.",
        },
        {
            "id": "dh-09",
            "category": "temporal-behavioral",
            "name": "Design for Pause / Idle State",
            "prompt": "Make what happens *between* active moments (rests, silences, wait states) carry structure and charm.",
        },
        {
            "id": "dh-10",
            "category": "temporal-behavioral",
            "name": "Trigger via Decay or Accumulation",
            "prompt": "Change behavior based on wear, age, memory, residue, or how many times it has been touched.",
        },
        {
            "id": "dh-11",
            "category": "temporal-behavioral",
            "name": "Reverse Order of Operations",
            "prompt": "Force the final step to happen first, or ask the audience to commit before revealing the full context.",
        },
        {
            "id": "dh-12",
            "category": "temporal-behavioral",
            "name": "Convert Linear to Looping / Cyclic",
            "prompt": "Wire the endpoint back into the beginning so completion feeds the next cycle with slight variation.",
        },
        {
            "id": "dh-13",
            "category": "sensory-experiential",
            "name": "Cross-Modal Translation",
            "prompt": "Translate a signal typically experienced in one sense (sound, weight, rhythm, temperature, visual) into another.",
        },
        {
            "id": "dh-14",
            "category": "sensory-experiential",
            "name": "Amplify a Micro-Contrast",
            "prompt": "Exaggerate one subtle texture, frequency, delay, or edge detail until it defines the whole mood.",
        },
        {
            "id": "dh-15",
            "category": "sensory-experiential",
            "name": "Strip to Monochromatic / Single-Material",
            "prompt": "Restrict palette, instrumentation, or ingredients to one family so form and pacing must do all the work.",
        },
        {
            "id": "dh-16",
            "category": "sensory-experiential",
            "name": "Pair Harsh with Soft",
            "prompt": "Juxtapose two opposing tactile or emotional qualities side by side without smoothing them into a beige middle.",
        },
        {
            "id": "dh-17",
            "category": "sensory-experiential",
            "name": "Use Natural Affordance Signals",
            "prompt": "Communicate rules or state through physical/sensory cues rather than explicit labels or exposition.",
        },
        {
            "id": "dh-18",
            "category": "sensory-experiential",
            "name": "Embed Controlled Imperfection",
            "prompt": "Introduce small deterministic drift, grain, rubato, or asymmetry so perfection feels alive rather than sterile.",
        },
        {
            "id": "dh-19",
            "category": "contextual-environmental",
            "name": "Repurpose an Existing Surface",
            "prompt": "Piggyback on an environment, routine, or artifact that already exists instead of inventing a new container.",
        },
        {
            "id": "dh-20",
            "category": "contextual-environmental",
            "name": "Design for Extreme Context",
            "prompt": "Force the idea to function at midnight, one-handed, underwater, without sight, or with zero budget—then port the breakthroughs back.",
        },
        {
            "id": "dh-21",
            "category": "contextual-environmental",
            "name": "Convert Solo to Social (or Vice Versa)",
            "prompt": "Flip the participation topology: turn private practice into asymmetric cooperation, or crowd noise into a solitary ritual.",
        },
        {
            "id": "dh-22",
            "category": "contextual-environmental",
            "name": "Borrow Biological Strategy",
            "prompt": "Ask how an organism solves an analogous survival constraint (symbiosis, camouflage, molting, echolocation, dormancy).",
        },
        {
            "id": "dh-23",
            "category": "contextual-environmental",
            "name": "Add Reusable / Secondary Life",
            "prompt": "Give the artifact a genuinely different purpose after its primary arc ends.",
        },
        {
            "id": "dh-24",
            "category": "contextual-environmental",
            "name": "Turn Limitation into Signature",
            "prompt": "Treat the tightest resource constraint (time, memory, space, range) as the headline aesthetic feature.",
        },
    ],
    "oblique": [
        {
            "id": "obl-01",
            "category": "lateral-directive",
            "name": "Honor Thy Error",
            "prompt": "Treat the most awkward flaw or mismatch in your current draft as a deliberate, hidden rule and build around it.",
        },
        {
            "id": "obl-02",
            "category": "lateral-directive",
            "name": "Make the Background Loud",
            "prompt": "Mute the nominal hero and promote the supporting texture, accompaniment, or setting into the lead role.",
        },
        {
            "id": "obl-03",
            "category": "lateral-directive",
            "name": "What Would the Oldest Tool Do?",
            "prompt": "Solve the core problem as if digital automation, modern steel, or written instruction did not exist.",
        },
        {
            "id": "obl-04",
            "category": "lateral-directive",
            "name": "Remove the Climax",
            "prompt": "Delete the expected peak moment entirely. Let the surrounding buildup and aftermath carry the emotional charge.",
        },
        {
            "id": "obl-05",
            "category": "lateral-directive",
            "name": "Start from the Residue",
            "prompt": "Begin after the main event has already finished and reconstruct what happened strictly from what remains.",
        },
        {
            "id": "obl-06",
            "category": "lateral-directive",
            "name": "Cut Everything in Half",
            "prompt": "Keep the exact ambition while cutting duration, element count, or word budget strictly in half.",
        },
        {
            "id": "obl-07",
            "category": "lateral-directive",
            "name": "Translate Across Two Media",
            "prompt": "Describe the concept as a dance, then as an architectural floorplan, then bring one structural insight back.",
        },
        {
            "id": "obl-08",
            "category": "lateral-directive",
            "name": "Follow the Weakest Link",
            "prompt": "Find the least developed footnote or throwaway detail and promote it into the central premise.",
        },
        {
            "id": "obl-09",
            "category": "lateral-directive",
            "name": "Obey a Private Ritual",
            "prompt": "Introduce one unexplained rule of etiquette, cadence, or geometry that every element must quietly obey.",
        },
        {
            "id": "obl-10",
            "category": "lateral-directive",
            "name": "Two Truths, No Reconciliation",
            "prompt": "Refuse to choose between two incompatible directions—make them coexist visibly inside one frame.",
        },
        {
            "id": "obl-11",
            "category": "lateral-directive",
            "name": "Keep Only the Edges",
            "prompt": "Delete the familiar center of the idea and preserve only its transitions, borders, and edge cases.",
        },
        {
            "id": "obl-12",
            "category": "lateral-directive",
            "name": "Make It Unreasonably Slow",
            "prompt": "Stretch a one-second gesture across an entire scene, piece, or session—notice what hidden layers emerge.",
        },
        {
            "id": "obl-13",
            "category": "lateral-directive",
            "name": "Design for an Audience of One",
            "prompt": "Abandon universal appeal and craft something intensely specific to one sharply imagined person's obsession.",
        },
        {
            "id": "obl-14",
            "category": "lateral-directive",
            "name": "Turn the Verb into a Noun",
            "prompt": "Take the core action of your concept and materialize it as a physical object people can hold, trade, or break.",
        },
        {
            "id": "obl-15",
            "category": "lateral-directive",
            "name": "Use Only What Is Lying Nearby",
            "prompt": "Forbid introducing any new lore, sound, ingredient, or mechanic; compose strictly by rearranging what is already on the table.",
        },
        {
            "id": "obl-16",
            "category": "lateral-directive",
            "name": "Invert the Stakes",
            "prompt": "Make the massive conflict trivial and the tiny mundane detail carry irreversible consequences.",
        },
        {
            "id": "obl-17",
            "category": "lateral-directive",
            "name": "Leave a Deliberate Gap",
            "prompt": "Remove 20% of the explanation so the viewer, listener, or player must actively complete the circuit.",
        },
        {
            "id": "obl-18",
            "category": "lateral-directive",
            "name": "Smuggle It Inside a Mundane Form",
            "prompt": "Package a radical or surreal idea inside an intensely boring container (invoice, recipe card, weather report, lullaby).",
        },
        {
            "id": "obl-19",
            "category": "lateral-directive",
            "name": "Switch the Temperature",
            "prompt": "Take a hot, frantic concept and render it cold and clinical—or take a sterile concept and make it feverish and tactile.",
        },
        {
            "id": "obl-20",
            "category": "lateral-directive",
            "name": "What Happens Three Cycles Later?",
            "prompt": "Skip the impressive launch moment and design for the weird, tired, evolved state after the third repetition.",
        },
        {
            "id": "obl-21",
            "category": "lateral-directive",
            "name": "Let the Material Refuse",
            "prompt": "Introduce one stubborn physical/logical friction that resists the protagonist's, user's, or composer's goal.",
        },
        {
            "id": "obl-22",
            "category": "lateral-directive",
            "name": "Build an Anti-Prototype",
            "prompt": "Sketch the most predictable, boring version in 30 seconds just to see which three instincts you must outlaw.",
        },
        {
            "id": "obl-23",
            "category": "lateral-directive",
            "name": "Replace Adjectives with Mechanisms",
            "prompt": "Ban vague mood words (epic, eerie, cozy, futuristic) and invent a concrete structural rule that produces that feeling.",
        },
        {
            "id": "obl-24",
            "category": "lateral-directive",
            "name": "Stop One Step Before Familiar",
            "prompt": "Follow your favorite template 80% of the way, then freeze and pivot sharply at the final turn.",
        },
    ],
    "generalize": [
        {
            "id": "gen-01",
            "category": "lifting-operator",
            "name": "Abstraction Ladder (Up-Lateral-Down)",
            "prompt": "Lift the idea two rungs up to its abstract function/tension, step laterally to a totally different carrier at that altitude, then instantiate concretely.",
        },
        {
            "id": "gen-02",
            "category": "lifting-operator",
            "name": "Constant-to-Variable (k = 0)",
            "prompt": "Find a frozen count or assumption k (usually 1 or 2) and collapse k to 0. What remains and how does it still function?",
        },
        {
            "id": "gen-03",
            "category": "lifting-operator",
            "name": "Constant-to-Variable (k = infinity)",
            "prompt": "Push a hidden constant (copies, memory, time, voices, agents) to infinity or abundance. What new regime replaces scarcity?",
        },
        {
            "id": "gen-04",
            "category": "lifting-operator",
            "name": "Constant-to-Variable (k = -1 or fractional)",
            "prompt": "Make an assumed positive integer parameter negative (debt/anti-state) or fractional (half-done, probabilistic, continuous).",
        },
        {
            "id": "gen-05",
            "category": "lifting-operator",
            "name": "Constant-to-Variable (k = f(t))",
            "prompt": "Turn a static constant into a function of time, distance, skill, or mood so the core rule drifts as you move through it.",
        },
        {
            "id": "gen-06",
            "category": "lifting-operator",
            "name": "Invariant Transplant",
            "prompt": "Strip away the genre/era/medium skin to isolate the bare causal skeleton, then re-dress that skeleton in an alien domain.",
        },
        {
            "id": "gen-07",
            "category": "concept-algebra",
            "name": "Vector Extrapolation: B + (B - A)",
            "prompt": "Compare an older reference A with a bolder evolution B. Isolate the delta (B - A) and push one full step further past B.",
        },
        {
            "id": "gen-08",
            "category": "concept-algebra",
            "name": "Concept Dual",
            "prompt": "Swap figure/ground, signal/noise, active/passive, resource/cost, or creator/audience while keeping the structural graph intact.",
        },
        {
            "id": "gen-09",
            "category": "concept-algebra",
            "name": "Quotient / Collapse Distinction",
            "prompt": "Identify two categories everyone treats as fundamentally distinct and declare them identical. Trace what collapses and what emerges.",
        },
        {
            "id": "gen-10",
            "category": "concept-algebra",
            "name": "Product / Cross-Factoring",
            "prompt": "Factor two works into independent traits and form the cross-product: keep A's pacing/structure with B's material/stakes.",
        },
        {
            "id": "gen-11",
            "category": "lifting-operator",
            "name": "Reification (Promote Process to Object)",
            "prompt": "Turn an invisible verb, error, transition, or relationship into a first-class object that can be stored, traded, bent, or destroyed.",
        },
        {
            "id": "gen-12",
            "category": "lifting-operator",
            "name": "Recursive Self-Application",
            "prompt": "Feed the idea's output back as its own input—or apply the rule of the artifact to the way the artifact itself is made.",
        },
    ],
    "rulebreak": [
        {
            "id": "rb-01",
            "category": "transformational",
            "name": "C-K Expansive Partition",
            "prompt": "Attach a property to the object that is currently undecidable/untrue in existing knowledge (e.g., 'a room that remembers who argued in it'). Now invent the mechanism that makes it real.",
        },
        {
            "id": "rb-02",
            "category": "transformational",
            "name": "Non-Euclidean Axiom Negation",
            "prompt": "Name one silent, load-bearing axiom of the genre, invert it completely, and trace 2nd- and 3rd-order consequence ripples.",
        },
        {
            "id": "rb-03",
            "category": "transformational",
            "name": "Enabling Constraint (Oulipo)",
            "prompt": "Impose a strict, arbitrary formal constraint that kills your default habits (e.g., no repeated pitches, only 3 verbs, single camera plane, zero sugar).",
        },
        {
            "id": "rb-04",
            "category": "transformational",
            "name": "Anti-Problem Inversion",
            "prompt": "Engineer the absolute worst, dullest, or most disastrous version of the project, list its 5 structural causes, and flip each one.",
        },
        {
            "id": "rb-05",
            "category": "transformational",
            "name": "Geneplore Preinventive First",
            "prompt": "Temporarily drop the goal. Generate 3 weird, vivid structural shapes/patterns/rules with no utility attached, then discover what problem they solve.",
        },
        {
            "id": "rb-06",
            "category": "transformational",
            "name": "Janusian Simultaneous Opposites",
            "prompt": "State two contradictory truths about the artifact that are both fully active at once—without softening either into a compromise.",
        },
        {
            "id": "rb-07",
            "category": "transformational",
            "name": "Homospatial Superimposition",
            "prompt": "Overlay two distinct images, motifs, or sonic spaces in the exact same perceptual slot until a third hybrid form snaps into view.",
        },
        {
            "id": "rb-08",
            "category": "transformational",
            "name": "Double-Scope Frame Clash",
            "prompt": "Blend two domains with incompatible organizing rules (e.g., courtroom trial + jazz combo) and keep causal logic from *both*.",
        },
        {
            "id": "rb-09",
            "category": "transformational",
            "name": "Hidden-Bridge Pairing",
            "prompt": "Link two unrelated domains via an obscure shared micro-property (physical mechanism, curve shape, failure mode, or chemical compound).",
        },
        {
            "id": "rb-10",
            "category": "transformational",
            "name": "Concept Slippage",
            "prompt": "Keep a pattern's high-level symmetry intact while letting one key role 'slip' to its closest conceptual neighbor.",
        },
        {
            "id": "rb-11",
            "category": "transformational",
            "name": "Redefine the Victory Metric",
            "prompt": "What counts as 'good' or 'finished' right now? Swap it for a radically different success criterion (longevity, misreadability, silence, reversibility).",
        },
        {
            "id": "rb-12",
            "category": "transformational",
            "name": "Break the Fourth Wall of Rules",
            "prompt": "Allow participants, elements, or motifs inside the work to notice, budget, trade, or edit the medium's own rules.",
        },
    ],
    "lenses": [
        {"id": "len-01", "category": "scale", "name": "Zoom 100x In", "prompt": "Inspect the artifact at microscopic grain/millisecond/syllable scale; build the main hook out of phenomena only visible here."},
        {"id": "len-02", "category": "scale", "name": "Zoom 100x Out", "prompt": "View 1,000 instances as a single ecosystem, cityscape, or geological pattern; design the emergent aggregate behavior."},
        {"id": "len-03", "category": "scale", "name": "Single-Unit Microcosm", "prompt": "Shrink the entire saga, album, or system into a single 10-second loop, room, or bite."},
        {"id": "len-04", "category": "scale", "name": "Architectural Span", "prompt": "Expand a fleeting motif into multi-hour, multi-year, or city-scale infrastructure."},
        {"id": "len-05", "category": "time", "name": "10 Seconds Before", "prompt": "Reframe around anticipation, setup, and the tension right before anything actually happens."},
        {"id": "len-06", "category": "time", "name": "10 Years After", "prompt": "Reframe around patina, maintenance, fossils, nostalgia, and unintended side effects."},
        {"id": "len-07", "category": "time", "name": "Reverse Chronology", "prompt": "Run the timeline strictly backward and track how surprise and causality invert."},
        {"id": "len-08", "category": "time", "name": "Freeze One Frame", "prompt": "Lock time at the sharpest imbalance point and explore density rather than sequence."},
        {"id": "len-09", "category": "stakeholder", "name": "Alien Anthropologist", "prompt": "Describe the concept as a stranger with zero cultural assumptions—what bizarre ritual stands out?"},
        {"id": "len-10", "category": "stakeholder", "name": "Inanimate Component POV", "prompt": "Tell or design the system from the perspective of the quietest part, wire, spice, or background prop."},
        {"id": "len-11", "category": "stakeholder", "name": "Skeptical Saboteur", "prompt": "Look for the easiest way to exploit, misread, or break the system—turn that exploit into a core feature."},
        {"id": "len-12", "category": "stakeholder", "name": "Weary Maintainer", "prompt": "Ignore the flashy debut; optimize for the person repairing or performing this at 2 AM on day 400."},
        {"id": "len-13", "category": "stakeholder", "name": "500-Year-Later Curator", "prompt": "Imagine only 30% of this survives in a museum. Which fragments become legendary and why?"},
        {"id": "len-14", "category": "stakeholder", "name": "First-Time Outsider", "prompt": "Strip every insider convention; where does genuine awe or confusion appear on contact?"},
        {"id": "len-15", "category": "stakeholder", "name": "Rival Competitor", "prompt": "Imagine a brilliant rival copying your work next month—what single uncopyable structural move protects your identity?"},
        {"id": "len-16", "category": "stakeholder", "name": "Child / Beginner Mind", "prompt": "Ask the embarrassingly literal 'why can't we just...?' question an expert stopped asking years ago."},
    ],
    "domains": [
        {"id": "dom-01", "category": "natural-science", "name": "Mycelial Networks", "prompt": "Distributed nutrient trading, silent signaling, decomposition into new substrate."},
        {"id": "dom-02", "category": "natural-science", "name": "Glacial Geology", "prompt": "Ultra-slow sculpting, pressure melting, trapped air bubbles from past eras, moraines."},
        {"id": "dom-03", "category": "natural-science", "name": "Tidal Estuaries", "prompt": "Brackish mixing zones, twice-daily reversals, salinity gradients, migrating nurseries."},
        {"id": "dom-04", "category": "natural-science", "name": "Meteorology & Fronts", "prompt": "Invisible pressure gradients, dew points, nucleation seeds, abrupt convective release."},
        {"id": "dom-05", "category": "natural-science", "name": "Acoustic Physics", "prompt": "Standing waves, phase cancellation, sympathetic resonance, room nodes, decay tails."},
        {"id": "dom-06", "category": "natural-science", "name": "Fermentation", "prompt": "Controlled decay, microbial succession, temperature-steered flavor forks, dormancy & wake."},
        {"id": "dom-07", "category": "natural-science", "name": "Immune Tolerance", "prompt": "Self vs. non-self boundary checks, clonal memory, false-positive fatigue, inoculation."},
        {"id": "dom-08", "category": "natural-science", "name": "Echolocation", "prompt": "Painting hidden geometry by firing cheap probes and reading delayed reflections."},
        {"id": "dom-09", "category": "craft-engineering", "name": "Origami & Kirigami", "prompt": "Flat-to-3D structural stiffness, crease memory, zero-glue folding sequences."},
        {"id": "dom-10", "category": "craft-engineering", "name": "Typography & Kerning", "prompt": "Negative space balancing, optical illusions of weight, grid rhythm, legibility at tiny scale."},
        {"id": "dom-11", "category": "craft-engineering", "name": "Clockmaking / Horology", "prompt": "Escapements metering stored energy into discrete ticks, jewel bearings, temperature compensation."},
        {"id": "dom-12", "category": "craft-engineering", "name": "Japanese Joinery", "prompt": "Tension-locked joints needing no fasteners, wood expansion tolerance, invisible load paths."},
        {"id": "dom-13", "category": "craft-engineering", "name": "Shipbuilding & Ballast", "prompt": "Sacrificial hulls, buoyancy trim, compartmental bulkheads, wake drag."},
        {"id": "dom-14", "category": "craft-engineering", "name": "Bookbinding", "prompt": "Signatures, spine tension, fold-out maps, marginalia, archival wear patterns."},
        {"id": "dom-15", "category": "craft-engineering", "name": "Stained Glass", "prompt": "Color that only exists via transmitted light, structural lead came outlines, time-of-day shifts."},
        {"id": "dom-16", "category": "craft-engineering", "name": "Air Traffic Control", "prompt": "Handoff sectors, altitude stacking, holding patterns, terse unambiguous call-outs."},
        {"id": "dom-17", "category": "systems-human", "name": "Container Logistics", "prompt": "Standardized interfaces hiding chaotic cargo, port bottlenecks, return-leg empty repositioning."},
        {"id": "dom-18", "category": "systems-human", "name": "Jurisprudence & Precedent", "prompt": "Case edge-hunting, burden of proof, dissenting opinions, jurisdictional seams."},
        {"id": "dom-19", "category": "systems-human", "name": "Double-Entry Accounting", "prompt": "Every movement touches two ledgers symmetrically; audits hunt hidden leaks via imbalance."},
        {"id": "dom-20", "category": "systems-human", "name": "Stage Magic & Misdirection", "prompt": "Directing attention's spotlight, false closures, sleights hidden inside natural gestures."},
        {"id": "dom-21", "category": "systems-human", "name": "Urban Zoning", "prompt": "Setback rules, mixed-use friction, shadow envelopes, informal desire paths."},
        {"id": "dom-22", "category": "systems-human", "name": "Archaeology", "prompt": "Stratigraphy (older is deeper), bias of durable trash, reading absences as clues."},
        {"id": "dom-23", "category": "systems-human", "name": "Cartography", "prompt": "Projection distortions, level-of-detail omission, legend grammar, contour compression."},
        {"id": "dom-24", "category": "systems-human", "name": "Auction Design", "prompt": "Ascending vs. Dutch descending clocks, sealed bids, winner's curse, reserve prices."},
        {"id": "dom-25", "category": "arts-ritual", "name": "Counterpoint & Fugue", "prompt": "One theme chasing itself inverted, stretched, or overlapped across independent voices."},
        {"id": "dom-26", "category": "arts-ritual", "name": "Bonsai & Pruning", "prompt": "Sustained miniature tension, intentional scars, guiding growth by removing options."},
        {"id": "dom-27", "category": "arts-ritual", "name": "Perfumery Pyramids", "prompt": "Top/heart/base volatility curves unfolding over minutes vs. hours, fixative anchors."},
        {"id": "dom-28", "category": "arts-ritual", "name": "Kintsugi Repair", "prompt": "Repairing fracture with visible precious seams so history becomes the ornament."},
        {"id": "dom-29", "category": "arts-ritual", "name": "Wayfinding Signage", "prompt": "Zero-instruction comprehension under stress, progressive disclosure at decision forks."},
        {"id": "dom-30", "category": "arts-ritual", "name": "Stand-Up Comedy", "prompt": "Misdirected premises, callback echoes, rule-of-three rhythm, micro-pause timing."},
        {"id": "dom-31", "category": "systems-human", "name": "Coral Reef Ecology", "prompt": "Scaffold built by dead generations, nocturnal role swaps, mutualist cleaning stations."},
        {"id": "dom-32", "category": "craft-engineering", "name": "Weaving & Looms", "prompt": "Binary warp/weft crossings generating emergent 2D patterns from simple tensioned threads."},
    ],
}

# Example payloads for quick smoke testing & onboarding
EXAMPLE_MORPH_SPEC: dict[str, Any] = {
    "name": "Creative Artifact Morphology (Example)",
    "axes": {
        "Structure": ["Modular-Grid", "Continuous-Loop", "Branching-Tree", "Nested-Layer"],
        "PrimaryTension": ["Scarcity-vs-Overflow", "Hidden-vs-Exposed", "Speed-vs-Decay", "Order-vs-Drift"],
        "Agency": ["Solo-Contemplative", "Asymmetric-Duet", "Anonymous-Crowd", "Self-Playing"],
        "Feedback": ["Instant-Crisp", "Delayed-Echo", "Irreversible-Scar", "Threshold-Snap"],
        "Register": ["Clinical-Sparse", "Warm-Tactile", "Playful-Dry", "Ceremonial-Slow"],
    },
    "forbidden_pairs": [
        [["Agency", "Self-Playing"], ["Feedback", "Instant-Crisp"]],
        [["Structure", "Continuous-Loop"], ["Feedback", "Irreversible-Scar"]],
    ],
    "tension_pairs": [
        [["Register", "Clinical-Sparse"], ["PrimaryTension", "Speed-vs-Decay"]],
        [["Agency", "Anonymous-Crowd"], ["Register", "Ceremonial-Slow"]],
        [["Structure", "Nested-Layer"], ["Feedback", "Delayed-Echo"]],
    ],
}

EXAMPLE_GRID: dict[str, Any] = {
    "title": "Periodic Table of Interactive & Narrative Time Mechanics",
    "row_axis": "Temporal Control (Low -> High)",
    "col_axis": "Memory / Consequence Model",
    "rows": ["Linear-Drift", "Looping-Cycle", "Player-Steered"],
    "cols": ["Ephemeral", "Cumulative-Patina", "Reversible-Undo"],
    "cells": {
        "Linear-Drift|Ephemeral": {
            "title": "Live Radio Broadcast",
            "summary": "Flows once in real time; missed moments vanish permanently.",
            "tags": ["audio", "urgency"],
        },
        "Linear-Drift|Cumulative-Patina": {
            "title": "Aging Polaroid / Cassette Wear",
            "summary": "Moves forward while accumulating irreversible grain and fade.",
            "tags": ["texture", "decay"],
        },
        "Looping-Cycle|Ephemeral": {
            "title": "Ambient Drum Loop",
            "summary": "Repeats cleanly without retaining memory of prior cycles.",
            "tags": ["rhythm", "groove"],
        },
        "Looping-Cycle|Cumulative-Patina": {
            "title": "Tape Loop Disintegration",
            "summary": "Each pass overlays and erodes prior generations (Basinski-style).",
            "tags": ["memory", "haunting"],
        },
        "Looping-Cycle|Reversible-Undo": {
            "title": "Rehearsal Bar Scrubbing",
            "summary": "Loops a tight bar while freely rolling back mistakes.",
            "tags": ["craft", "precision"],
        },
        "Player-Steered|Reversible-Undo": {
            "title": "Time-Rewind Puzzle",
            "summary": "Participant controls direction freely and erases branches cleanly.",
            "tags": ["puzzle", "agency"],
        },
    },
}

EXAMPLE_AUDIT: dict[str, Any] = {
    "axes": {
        "Tone": ["Cozy", "Eerie", "Clinical", "Playful"],
        "Scale": ["Intimate", "Room", "City", "Cosmic"],
        "CoreOperator": ["Subtraction", "Blend", "Inversion", "Parameterize"],
        "Ending": ["Resolved", "Ambiguous", "Cyclical", "Inverted"],
    },
    "candidates": [
        {"id": "c1", "title": "Cozy Neon Tea Shop", "coords": {"Tone": "Cozy", "Scale": "Room", "CoreOperator": "Blend", "Ending": "Resolved"}},
        {"id": "c2", "title": "Cozy Floating Bookshop", "coords": {"Tone": "Cozy", "Scale": "Room", "CoreOperator": "Blend", "Ending": "Resolved"}},
        {"id": "c3", "title": "Cozy Clockwork Bakery", "coords": {"Tone": "Cozy", "Scale": "Room", "CoreOperator": "Blend", "Ending": "Ambiguous"}},
        {"id": "c4", "title": "Quiet Orbital Greenhouse", "coords": {"Tone": "Eerie", "Scale": "Room", "CoreOperator": "Subtraction", "Ending": "Resolved"}},
        {"id": "c5", "title": "Municipal Debt Symphony", "coords": {"Tone": "Clinical", "Scale": "City", "CoreOperator": "Inversion", "Ending": "Cyclical"}},
    ],
}


def make_rng(seed: int | None) -> tuple[random.Random, int]:
    actual_seed = seed if seed is not None else secrets.randbits(64)
    return random.Random(actual_seed), actual_seed


def cell_key(row: str, col: str) -> str:
    return f"{row}|{col}"


# ---------------------------------------------------------------------------
# Subcommand 1: draw
# ---------------------------------------------------------------------------

def _load_draw_state(path: Path | None) -> dict[str, list[str]]:
    if path is None or not path.exists():
        return {}
    raw = json.loads(path.read_text(encoding="utf-8"))
    return {str(k): [str(x) for x in v] for k, v in raw.items()} if isinstance(raw, dict) else {}


def _save_draw_state(path: Path | None, state: dict[str, list[str]]) -> None:
    if path is None:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(state, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def _sample_from_deck(
    deck_name: str,
    count: int,
    rng: random.Random,
    state: dict[str, list[str]],
) -> tuple[list[dict[str, str]], bool]:
    cards = DECKS[deck_name]
    used_ids = set(state.get(deck_name, []))
    available = [c for c in cards if c["id"] not in used_ids]
    reshuffled = False
    chosen: list[dict[str, str]] = []

    while len(chosen) < count:
        if not available:
            used_ids.clear()
            available = list(cards)
            reshuffled = True
        rng.shuffle(available)
        take = min(count - len(chosen), len(available))
        picked = available[:take]
        available = available[take:]
        for card in picked:
            used_ids.add(card["id"])
            entry = dict(card)
            entry["deck"] = deck_name
            chosen.append(entry)

    state[deck_name] = sorted(used_ids)
    return chosen, reshuffled


def cmd_draw(args: argparse.Namespace) -> int:
    rng, used_seed = make_rng(args.seed)
    state_path = Path(args.state_file) if args.state_file else None
    state = _load_draw_state(state_path)

    if args.pipeline is not None:
        if args.pipeline < 1:
            raise ValueError("--pipeline must be >= 1")
        stage_pools = [
            ("Seed / Stimulus", ["domains", "lenses"]),
            ("Core Operator", ["sit", "triz", "heuristics"]),
            ("Lift / Rule-Break", ["generalize", "rulebreak"]),
            ("Lateral Disruptor", ["oblique"]),
        ]
        pipeline: list[dict[str, Any]] = []
        reshuffled_decks: list[str] = []
        for idx in range(args.pipeline):
            label, decks = stage_pools[idx % len(stage_pools)]
            picked_deck = rng.choice(decks)
            cards, reshuffled = _sample_from_deck(picked_deck, 1, rng, state)
            if reshuffled:
                reshuffled_decks.append(picked_deck)
            pipeline.append({"step": idx + 1, "stage": label, **cards[0]})

        _save_draw_state(state_path, state)
        payload = {
            "mode": "pipeline",
            "seed": used_seed,
            "steps": pipeline,
            "reshuffled_decks": sorted(set(reshuffled_decks)),
        }
        if args.format == "json":
            print(json.dumps(payload, indent=2, ensure_ascii=False))
        else:
            print(f"Operator Pipeline (seed={used_seed}):")
            for step in pipeline:
                print(
                    f"  {step['step']}. [{step['stage']} | {step['deck']}:{step['id']}] "
                    f"{step['name']} — {step['prompt']}"
                )
            if payload["reshuffled_decks"]:
                print(f"Note: Reshuffled exhausted deck(s): {', '.join(payload['reshuffled_decks'])}")
        return 0

    if args.count < 1:
        raise ValueError("--count must be >= 1")

    reshuffled_decks = []
    drawn: list[dict[str, str]] = []
    if args.deck == "all":
        deck_names = list(DECKS.keys())
        rng.shuffle(deck_names)
        # Stratified draw across distinct decks first, then cycle
        for i in range(args.count):
            dname = deck_names[i % len(deck_names)]
            cards, reshuffled = _sample_from_deck(dname, 1, rng, state)
            if reshuffled:
                reshuffled_decks.append(dname)
            drawn.extend(cards)
    else:
        if args.deck not in DECKS:
            raise ValueError(f"Unknown deck '{args.deck}'. Choose from: all, {', '.join(DECKS.keys())}")
        drawn, reshuffled = _sample_from_deck(args.deck, args.count, rng, state)
        if reshuffled:
            reshuffled_decks.append(args.deck)

    _save_draw_state(state_path, state)
    payload = {
        "mode": "draw",
        "deck": args.deck,
        "seed": used_seed,
        "count": len(drawn),
        "cards": drawn,
        "reshuffled_decks": sorted(set(reshuffled_decks)),
    }
    if args.format == "json":
        print(json.dumps(payload, indent=2, ensure_ascii=False))
    else:
        print(f"Drawn {len(drawn)} card(s) from '{args.deck}' (seed={used_seed}):")
        for idx, card in enumerate(drawn, start=1):
            print(f"  {idx}. [{card['deck']}:{card['id']} | {card['category']}] {card['name']}")
            print(f"     {card['prompt']}")
        if payload["reshuffled_decks"]:
            print(f"Note: Reshuffled exhausted deck(s): {', '.join(payload['reshuffled_decks'])}")
    return 0


# ---------------------------------------------------------------------------
# Subcommand 2: morph (Zwicky Box + CCA + Farthest-Point Dispersion)
# ---------------------------------------------------------------------------

def _pair_key(a: tuple[str, str], b: tuple[str, str]) -> frozenset[tuple[str, str]]:
    return frozenset((a, b))


def _enumerate_valid_morph(
    axes: dict[str, list[str]],
    forbidden: set[frozenset[tuple[str, str]]],
    rng: random.Random,
    *,
    exact_limit: int = 100_000,
    sample_cap: int = 5_000,
) -> tuple[list[dict[str, str]], int, bool]:
    axis_names = list(axes.keys())
    total_cartesian = 1
    for name in axis_names:
        if not axes[name]:
            raise ValueError(f"Axis '{name}' has no values.")
        total_cartesian *= len(axes[name])

    is_exact = total_cartesian <= exact_limit
    solutions: list[dict[str, str]] = []

    if is_exact:
        current: dict[str, str] = {}

        def backtrack(idx: int) -> None:
            if idx == len(axis_names):
                solutions.append(dict(current))
                return
            aname = axis_names[idx]
            for val in axes[aname]:
                ok = True
                pair_item = (aname, val)
                for prev_name, prev_val in current.items():
                    if _pair_key((prev_name, prev_val), pair_item) in forbidden:
                        ok = False
                        break
                if ok:
                    current[aname] = val
                    backtrack(idx + 1)
                    del current[aname]

        backtrack(0)
    else:
        seen: set[tuple[str, ...]] = set()
        attempts = 0
        max_attempts = sample_cap * 12

        def random_backtrack(idx: int, current: dict[str, str]) -> bool:
            if idx == len(axis_names):
                return True
            aname = axis_names[idx]
            vals = list(axes[aname])
            rng.shuffle(vals)
            for val in vals:
                pair_item = (aname, val)
                if any(_pair_key((p, pv), pair_item) in forbidden for p, pv in current.items()):
                    continue
                current[aname] = val
                if random_backtrack(idx + 1, current):
                    return True
                del current[aname]
            return False

        while len(solutions) < sample_cap and attempts < max_attempts:
            attempts += 1
            cand: dict[str, str] = {}
            if random_backtrack(0, cand):
                sig = tuple(cand[n] for n in axis_names)
                if sig not in seen:
                    seen.add(sig)
                    solutions.append(cand)

    return solutions, total_cartesian, is_exact


def _hamming_distance(a: dict[str, str], b: dict[str, str], axis_names: list[str]) -> int:
    return sum(1 for name in axis_names if a[name] != b[name])


def _tension_score(
    combo: dict[str, str],
    tension_pairs: set[frozenset[tuple[str, str]]],
) -> int:
    if not tension_pairs:
        return 0
    items = list(combo.items())
    score = 0
    for i in range(len(items)):
        for j in range(i + 1, len(items)):
            if _pair_key(items[i], items[j]) in tension_pairs:
                score += 1
    return score


def _farthest_point_select(
    solutions: list[dict[str, str]],
    count: int,
    axis_names: list[str],
    tension_pairs: set[frozenset[tuple[str, str]]],
    rng: random.Random,
) -> list[dict[str, str]]:
    if count >= len(solutions):
        out = list(solutions)
        rng.shuffle(out)
        return out

    pool = list(solutions)
    rng.shuffle(pool)
    # Start with a random valid point (favoring tension_pairs slightly among top ties)
    first_idx = rng.randrange(len(pool))
    if tension_pairs:
        best_t = max(_tension_score(c, tension_pairs) for c in pool)
        if best_t > 0:
            t_indices = [i for i, c in enumerate(pool) if _tension_score(c, tension_pairs) == best_t]
            first_idx = rng.choice(t_indices)

    selected = [pool.pop(first_idx)]
    while len(selected) < count and pool:
        best_key = (-1, -1)
        best_indices: list[int] = []
        for idx, cand in enumerate(pool):
            min_d = min(_hamming_distance(cand, s, axis_names) for s in selected)
            t_score = _tension_score(cand, tension_pairs)
            key = (min_d, t_score)
            if key > best_key:
                best_key = key
                best_indices = [idx]
            elif key == best_key:
                best_indices.append(idx)
        chosen_idx = rng.choice(best_indices)
        selected.append(pool.pop(chosen_idx))
    return selected


def cmd_morph(args: argparse.Namespace) -> int:
    rng, used_seed = make_rng(args.seed)
    if args.example:
        spec = EXAMPLE_MORPH_SPEC
    elif args.spec:
        spec = json.loads(Path(args.spec).read_text(encoding="utf-8"))
    else:
        raise ValueError("Provide either --spec <json_file> or --example.")

    axes: dict[str, list[str]] = {str(k): [str(x) for x in v] for k, v in spec["axes"].items()}
    axis_names = list(axes.keys())
    if not axis_names:
        raise ValueError("Spec must define at least one axis.")

    forbidden: set[frozenset[tuple[str, str]]] = set()
    for pair in spec.get("forbidden_pairs", []):
        if len(pair) != 2:
            raise ValueError(f"Each forbidden_pair must have 2 [axis, value] items: {pair}")
        (a1, v1), (a2, v2) = pair
        forbidden.add(_pair_key((str(a1), str(v1)), (str(a2), str(v2))))

    tensions: set[frozenset[tuple[str, str]]] = set()
    for pair in spec.get("tension_pairs", []):
        if len(pair) != 2:
            raise ValueError(f"Each tension_pair must have 2 [axis, value] items: {pair}")
        (a1, v1), (a2, v2) = pair
        tensions.add(_pair_key((str(a1), str(v1)), (str(a2), str(v2))))

    solutions, total_cartesian, is_exact = _enumerate_valid_morph(axes, forbidden, rng)
    if not solutions:
        raise ValueError("Zero valid combinations remain after applying forbidden_pairs.")

    # Detect dead / unreachable states (in exact mode guaranteed exact; in sample mode marked as observed)
    dead_states: list[dict[str, str]] = []
    for aname in axis_names:
        present = {s[aname] for s in solutions}
        for val in axes[aname]:
            if val not in present:
                dead_states.append({"axis": aname, "value": val})

    selected = _farthest_point_select(solutions, args.count, axis_names, tensions, rng)

    pair_dists = [
        _hamming_distance(a, b, axis_names) / len(axis_names)
        for a, b in itertools.combinations(selected, 2)
    ]
    pruning_pct = (1.0 - (len(solutions) / total_cartesian)) * 100.0 if is_exact else None

    payload = {
        "name": spec.get("name", "Morphological Matrix"),
        "seed": used_seed,
        "exact_enumeration": is_exact,
        "total_cartesian": total_cartesian,
        "valid_count": len(solutions),
        "pruned_percent": round(pruning_pct, 2) if pruning_pct is not None else None,
        "dead_states": dead_states,
        "selected_count": len(selected),
        "min_normalized_distance": round(min(pair_dists), 3) if pair_dists else None,
        "mean_normalized_distance": round(sum(pair_dists) / len(pair_dists), 3) if pair_dists else None,
        "selected": [
            {
                "index": idx,
                "coords": combo,
                "tension_hits": _tension_score(combo, tensions),
            }
            for idx, combo in enumerate(selected, start=1)
        ],
    }

    if args.format == "json":
        print(json.dumps(payload, indent=2, ensure_ascii=False))
    else:
        print(f"Morphological Analysis: {payload['name']} (seed={used_seed})")
        if is_exact:
            print(
                f"  Cartesian space: {total_cartesian} | Valid after CCA: {len(solutions)} "
                f"| Pruned: {payload['pruned_percent']:.1f}%"
            )
        else:
            print(
                f"  Cartesian space: {total_cartesian} (exceeds exact cap) | "
                f"Distinct valid samples drawn: {len(solutions)}"
            )
        if dead_states:
            dead_label = "Dead/unreachable states" if is_exact else "Unobserved states in sample"
            print(f"  {dead_label}: " + ", ".join(f"{d['axis']}={d['value']}" for d in dead_states))
        else:
            print("  Dead/unreachable states: none (all states reachable)")
        if pair_dists:
            print(
                f"  Selected dispersion (normalized Hamming): "
                f"min={payload['min_normalized_distance']:.3f}, mean={payload['mean_normalized_distance']:.3f}"
            )
        print("  Selected Diverse Combinations:")
        for item in payload["selected"]:
            coords_str = " | ".join(f"{k}={v}" for k, v in item["coords"].items())
            t_note = f" [tension_hits={item['tension_hits']}]" if tensions else ""
            print(f"    {item['index']}. {coords_str}{t_note}")
    return 0


# ---------------------------------------------------------------------------
# Subcommand 3: grid (Periodic-Table / MAP-Elites Analyzer)
# ---------------------------------------------------------------------------

def _load_grid(args: argparse.Namespace) -> dict[str, Any]:
    if args.example:
        return json.loads(json.dumps(EXAMPLE_GRID))
    if not args.file:
        raise ValueError("Provide --file <json_file> or --example.")
    path = Path(args.file)
    return json.loads(path.read_text(encoding="utf-8"))


def _save_grid(path_str: str, grid: dict[str, Any]) -> None:
    path = Path(path_str)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(grid, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def _analyze_grid(grid: dict[str, Any]) -> dict[str, Any]:
    rows: list[str] = [str(r) for r in grid["rows"]]
    cols: list[str] = [str(c) for c in grid["cols"]]
    cells: dict[str, dict[str, Any]] = grid.get("cells", {})

    total = len(rows) * len(cols)
    filled_coords = [(ri, ci) for ri, r in enumerate(rows) for ci, c in enumerate(cols) if cell_key(r, c) in cells]
    filled_count = len(filled_coords)

    # Mendeleev Gap Targets
    gap_targets: list[dict[str, Any]] = []
    frontier_cells: list[dict[str, Any]] = []
    ortho_dirs = [("North", -1, 0), ("South", 1, 0), ("West", 0, -1), ("East", 0, 1)]
    diag_dirs = [(-1, -1), (-1, 1), (1, -1), (1, 1)]

    for ri, r in enumerate(rows):
        for ci, c in enumerate(cols):
            k = cell_key(r, c)
            if k in cells:
                continue
            neighbors: dict[str, dict[str, str]] = {}
            for dname, dr, dc in ortho_dirs:
                nr, nc = ri + dr, ci + dc
                if 0 <= nr < len(rows) and 0 <= nc < len(cols):
                    nk = cell_key(rows[nr], cols[nc])
                    if nk in cells:
                        neighbors[dname] = {
                            "row": rows[nr],
                            "col": cols[nc],
                            "title": cells[nk]["title"],
                        }
            diag_count = 0
            for dr, dc in diag_dirs:
                nr, nc = ri + dr, ci + dc
                if 0 <= nr < len(rows) and 0 <= nc < len(cols):
                    if cell_key(rows[nr], cols[nc]) in cells:
                        diag_count += 1

            entry = {
                "row": r,
                "col": c,
                "orthogonal_count": len(neighbors),
                "diagonal_count": diag_count,
                "neighbors": neighbors,
            }
            gap_targets.append(entry)
            if len(neighbors) == 1:
                frontier_cells.append(entry)

    gap_targets.sort(key=lambda g: (-g["orthogonal_count"], -g["diagonal_count"], g["row"], g["col"]))

    # Exact 2x2 Analogy Quads (A : B :: C : ?)
    analogy_quads: list[dict[str, Any]] = []
    for r1, r2 in itertools.combinations(range(len(rows)), 2):
        for c1, c2 in itertools.combinations(range(len(cols)), 2):
            corners = [(r1, c1), (r1, c2), (r2, c1), (r2, c2)]
            empty = [(rr, cc) for rr, cc in corners if cell_key(rows[rr], cols[cc]) not in cells]
            if len(empty) != 1:
                continue
            er, ec = empty[0]
            # Arrange quad so the empty cell is always in the 4th position: A : B :: C : ?
            same_row_c = c2 if ec == c1 else c1
            same_col_r = r2 if er == r1 else r1
            # A is diagonally opposite to empty, B is same row as A (same col as empty), C is same col as A (same row as empty)
            ar, ac = same_col_r, same_row_c
            br, bc = same_col_r, ec
            cr, cc = er, same_row_c
            a_entry = cells[cell_key(rows[ar], cols[ac])]
            b_entry = cells[cell_key(rows[br], cols[bc])]
            c_entry = cells[cell_key(rows[cr], cols[cc])]
            analogy_quads.append({
                "target": {"row": rows[er], "col": cols[ec]},
                "a": {"row": rows[ar], "col": cols[ac], "title": a_entry["title"]},
                "b": {"row": rows[br], "col": cols[bc], "title": b_entry["title"]},
                "c": {"row": rows[cr], "col": cols[cc], "title": c_entry["title"]},
                "statement": (
                    f"{a_entry['title']} ({rows[ar]}, {cols[ac]}) : "
                    f"{b_entry['title']} ({rows[br]}, {cols[bc]}) :: "
                    f"{c_entry['title']} ({rows[cr]}, {cols[cc]}) : "
                    f"[EMPTY ({rows[er]}, {cols[ec]})]"
                ),
            })

    # Distant-Elite Crossover Pairs (top 3 by Manhattan distance)
    crossover_pairs: list[dict[str, Any]] = []
    for (r1, c1), (r2, c2) in itertools.combinations(filled_coords, 2):
        dist = abs(r1 - r2) + abs(c1 - c2)
        e1 = cells[cell_key(rows[r1], cols[c1])]
        e2 = cells[cell_key(rows[r2], cols[c2])]
        crossover_pairs.append({
            "manhattan_distance": dist,
            "first": {"row": rows[r1], "col": cols[c1], "title": e1["title"]},
            "second": {"row": rows[r2], "col": cols[c2], "title": e2["title"]},
        })
    crossover_pairs.sort(key=lambda p: (-p["manhattan_distance"], p["first"]["title"], p["second"]["title"]))

    return {
        "title": grid.get("title", "Idea Archive Grid"),
        "row_axis": grid.get("row_axis", "Row"),
        "col_axis": grid.get("col_axis", "Column"),
        "rows": rows,
        "cols": cols,
        "coverage": {
            "filled": filled_count,
            "total": total,
            "percent": round((filled_count / total) * 100.0, 1) if total else 0.0,
        },
        "mendeleev_gaps": gap_targets,
        "analogy_quads": analogy_quads,
        "frontier_cells": frontier_cells,
        "crossover_pairs": crossover_pairs[:3],
        "cells": cells,
    }


def _render_grid_markdown(analysis: dict[str, Any]) -> str:
    lines: list[str] = []
    cov = analysis["coverage"]
    lines.append(f"# {analysis['title']}")
    lines.append(
        f"Axes: Rows = {analysis['row_axis']} | Columns = {analysis['col_axis']} | "
        f"Coverage: {cov['filled']}/{cov['total']} ({cov['percent']}%)"
    )
    lines.append("")

    cols = analysis["cols"]
    rows = analysis["rows"]
    cells = analysis["cells"]
    header = "| " + analysis["row_axis"] + " \\ " + analysis["col_axis"] + " | " + " | ".join(cols) + " |"
    sep = "| :--- | " + " | ".join(":---" for _ in cols) + " |"
    lines.append(header)
    lines.append(sep)
    for r in rows:
        row_vals = []
        for c in cols:
            k = cell_key(r, c)
            row_vals.append(cells[k]["title"] if k in cells else "*[GAP]*")
        lines.append(f"| **{r}** | " + " | ".join(row_vals) + " |")
    lines.append("")

    lines.append("## Mendeleev Gap Targets (ranked by occupied neighbors)")
    if not analysis["mendeleev_gaps"]:
        lines.append("  Grid is completely full.")
    else:
        for g in analysis["mendeleev_gaps"]:
            nb_str = ", ".join(f"{d}={info['title']}" for d, info in g["neighbors"].items()) or "none"
            lines.append(
                f"  - ({g['row']}, {g['col']}) [ortho={g['orthogonal_count']}, diag={g['diagonal_count']}]: {nb_str}"
            )
    lines.append("")

    lines.append("## 2x2 Analogy Quads (A : B :: C : ?)")
    if not analysis["analogy_quads"]:
        lines.append("  No 3-of-4 analogy rectangles found.")
    else:
        for q in analysis["analogy_quads"]:
            lines.append(f"  - {q['statement']}")
    lines.append("")

    lines.append("## Frontier Extrapolation Cells (1 orthogonal neighbor)")
    if not analysis["frontier_cells"]:
        lines.append("  None.")
    else:
        for f in analysis["frontier_cells"]:
            nb = next(iter(f["neighbors"].items()))
            lines.append(f"  - ({f['row']}, {f['col']}) extending {nb[0]} from '{nb[1]['title']}'")
    lines.append("")

    lines.append("## Distant-Elite Crossover Pairs (max Manhattan distance)")
    if not analysis["crossover_pairs"]:
        lines.append("  Need at least 2 occupied cells.")
    else:
        for p in analysis["crossover_pairs"]:
            lines.append(
                f"  - [dist={p['manhattan_distance']}] {p['first']['title']} ({p['first']['row']}, {p['first']['col']}) "
                f"x {p['second']['title']} ({p['second']['row']}, {p['second']['col']})"
            )
    return "\n".join(lines)


def cmd_grid(args: argparse.Namespace) -> int:
    if args.init:
        if not args.file or not args.rows or not args.cols:
            raise ValueError("--init requires --file, --rows, and --cols.")
        rows = [x.strip() for x in args.rows.split(",") if x.strip()]
        cols = [x.strip() for x in args.cols.split(",") if x.strip()]
        if not rows or not cols:
            raise ValueError("--rows and --cols must each contain at least one value.")
        grid: dict[str, Any] = {
            "title": args.title or "Idea Periodic Table",
            "row_axis": args.row_axis or "Row Axis",
            "col_axis": args.col_axis or "Column Axis",
            "rows": rows,
            "cols": cols,
            "cells": {},
        }
        _save_grid(args.file, grid)
        analysis = _analyze_grid(grid)
        if args.format == "json":
            print(json.dumps(analysis, indent=2, ensure_ascii=False))
        else:
            print(f"Initialized grid at {args.file} ({len(rows)}x{len(cols)}).")
        return 0

    if args.set_cell is not None:
        if not args.file:
            raise ValueError("--set requires --file <json_file>.")
        row, col, title = args.set_cell
        grid = _load_grid(args)
        if row not in grid["rows"] or col not in grid["cols"]:
            raise ValueError(f"Coordinate ({row}, {col}) not in grid rows={grid['rows']} cols={grid['cols']}.")
        tags = [t.strip() for t in (args.tags or "").split(",") if t.strip()]
        grid.setdefault("cells", {})[cell_key(row, col)] = {
            "title": title,
            "summary": args.summary or "",
            "tags": tags,
        }
        _save_grid(args.file, grid)
        analysis = _analyze_grid(grid)
        if args.format == "json":
            print(json.dumps(analysis, indent=2, ensure_ascii=False))
        else:
            print(f"Updated ({row}, {col}) -> '{title}' in {args.file}.\n")
            print(_render_grid_markdown(analysis))
        return 0

    grid = _load_grid(args)
    analysis = _analyze_grid(grid)
    if args.format == "json":
        print(json.dumps(analysis, indent=2, ensure_ascii=False))
    else:
        print(_render_grid_markdown(analysis))
    return 0


# ---------------------------------------------------------------------------
# Subcommand 4: audit (Shannon Entropy & Mode-Collapse Auditor)
# ---------------------------------------------------------------------------

def _normalized_shannon_entropy(counts: Counter[str], num_states: int) -> float:
    if num_states <= 1:
        return 1.0
    total = sum(counts.values())
    if total == 0:
        return 0.0
    entropy = 0.0
    for c in counts.values():
        if c > 0:
            p = c / total
            entropy -= p * math.log2(p)
    return entropy / math.log2(num_states)


def cmd_audit(args: argparse.Namespace) -> int:
    if args.example:
        data = EXAMPLE_AUDIT
    elif args.file:
        data = json.loads(Path(args.file).read_text(encoding="utf-8"))
    else:
        raise ValueError("Provide either --file <json_file> or --example.")

    axes: dict[str, list[str]] = {str(k): [str(x) for x in v] for k, v in data["axes"].items()}
    candidates: list[dict[str, Any]] = list(data["candidates"])
    if not axes or not candidates:
        raise ValueError("Audit input requires non-empty 'axes' and 'candidates'.")

    axis_names = list(axes.keys())
    n = len(candidates)
    axis_reports: list[dict[str, Any]] = []
    warnings: list[str] = []
    target_coords: dict[str, str] = {}

    for aname in axis_names:
        valid_states = axes[aname]
        counts: Counter[str] = Counter()
        for cand in candidates:
            val = str(cand["coords"][aname])
            counts[val] += 1
        norm_h = _normalized_shannon_entropy(counts, len(valid_states))
        top_state, top_count = counts.most_common(1)[0]
        dom_share = top_count / n
        unused = [s for s in valid_states if counts[s] == 0]
        collapsed = (norm_h < 0.55) or (dom_share >= 0.60)
        if collapsed:
            reasons = []
            if norm_h < 0.55:
                reasons.append(f"entropy={norm_h:.2f} < 0.55")
            if dom_share >= 0.60:
                reasons.append(f"'{top_state}'={dom_share * 100:.0f}% >= 60%")
            warnings.append(f"Axis '{aname}' shows mode collapse ({', '.join(reasons)}).")

        # Suggest least-represented state (preferring unused states)
        if unused:
            target_coords[aname] = unused[0]
        else:
            least_state = min(valid_states, key=lambda s: (counts[s], s))
            target_coords[aname] = least_state

        axis_reports.append({
            "axis": aname,
            "normalized_entropy": round(norm_h, 3),
            "dominant_state": top_state,
            "dominant_share": round(dom_share, 3),
            "counts": {s: counts[s] for s in valid_states},
            "unused_states": unused,
            "collapsed": collapsed,
        })

    near_duplicates: list[dict[str, Any]] = []
    pair_distances: list[float] = []
    for c1, c2 in itertools.combinations(candidates, 2):
        dist = _hamming_distance(
            {k: str(v) for k, v in c1["coords"].items()},
            {k: str(v) for k, v in c2["coords"].items()},
            axis_names,
        ) / len(axis_names)
        pair_distances.append(dist)
        if dist <= 0.25:
            near_duplicates.append({
                "first_id": str(c1.get("id", c1.get("title"))),
                "first_title": str(c1.get("title", "")),
                "second_id": str(c2.get("id", c2.get("title"))),
                "second_title": str(c2.get("title", "")),
                "normalized_distance": round(dist, 3),
            })

    if near_duplicates:
        warnings.append(f"Found {len(near_duplicates)} near-duplicate pair(s) (normalized Hamming <= 0.25).")

    payload = {
        "candidate_count": n,
        "axis_count": len(axis_names),
        "mean_pairwise_distance": round(sum(pair_distances) / len(pair_distances), 3) if pair_distances else None,
        "min_pairwise_distance": round(min(pair_distances), 3) if pair_distances else None,
        "axes": axis_reports,
        "near_duplicates": near_duplicates,
        "collapse_warnings": warnings,
        "recommended_target": target_coords,
    }

    if args.format == "json":
        print(json.dumps(payload, indent=2, ensure_ascii=False))
    else:
        print(f"Diversity & Mode-Collapse Audit ({n} candidates across {len(axis_names)} axes)")
        if pair_distances:
            print(
                f"  Pairwise normalized Hamming: min={payload['min_pairwise_distance']:.3f}, "
                f"mean={payload['mean_pairwise_distance']:.3f}"
            )
        print("  Per-Axis Entropy:")
        for rep in axis_reports:
            flag = " [COLLAPSE]" if rep["collapsed"] else ""
            unused_str = f" | unused: {', '.join(rep['unused_states'])}" if rep["unused_states"] else ""
            print(
                f"    - {rep['axis']}: H_norm={rep['normalized_entropy']:.3f} | "
                f"dominant='{rep['dominant_state']}' ({rep['dominant_share']*100:.0f}%){flag}{unused_str}"
            )
        if near_duplicates:
            print("  Near-Duplicate Pairs (distance <= 0.25):")
            for nd in near_duplicates:
                print(
                    f"    - {nd['first_id']} ('{nd['first_title']}') <-> "
                    f"{nd['second_id']} ('{nd['second_title']}') [dist={nd['normalized_distance']:.3f}]"
                )
        if warnings:
            print("  Collapse Warnings:")
            for w in warnings:
                print(f"    ! {w}")
        else:
            print("  Collapse Warnings: none")
        tgt = " | ".join(f"{k}={v}" for k, v in target_coords.items())
        print(f"  Under-Represented Target Coordinate: {tgt}")
    return 0


# ---------------------------------------------------------------------------
# Argument Parser
# ---------------------------------------------------------------------------

def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="ideation_engine.py",
        description="Computational ideation helper: entropy draws, Zwicky CSP morphing, Periodic-Table gap quads, and diversity auditing.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_draw = sub.add_parser("draw", help="Draw unbiased random ideation operators or multi-stage pipelines.")
    p_draw.add_argument("--deck", default="all", help=f"Deck name (all, {', '.join(DECKS.keys())})")
    p_draw.add_argument("--count", type=int, default=3, help="Number of cards to draw (ignored if --pipeline set).")
    p_draw.add_argument("--pipeline", type=int, default=None, help="Build a K-step cross-family operator pipeline.")
    p_draw.add_argument("--state-file", default=None, help="Optional JSON file persisting drawn card IDs to avoid repeats.")
    p_draw.add_argument("--seed", type=int, default=None, help="Deterministic RNG seed (omit for OS entropy).")
    p_draw.add_argument("--format", choices=["text", "json"], default="text")
    p_draw.set_defaults(func=cmd_draw)

    p_morph = sub.add_parser("morph", help="Exact Zwicky Box CSP solver with CCA and max-min Hamming dispersion.")
    p_morph.add_argument("--spec", default=None, help="Path to morphological matrix JSON spec.")
    p_morph.add_argument("--example", action="store_true", help="Run using the built-in example matrix.")
    p_morph.add_argument("--count", type=int, default=4, help="Number of maximally dispersed valid combinations.")
    p_morph.add_argument("--seed", type=int, default=None, help="Deterministic RNG seed (omit for OS entropy).")
    p_morph.add_argument("--format", choices=["text", "json"], default="text")
    p_morph.set_defaults(func=cmd_morph)

    p_grid = sub.add_parser("grid", help="Manage and analyze Periodic-Table / MAP-Elites idea archives.")
    p_grid.add_argument("--file", default=None, help="Path to grid archive JSON file.")
    p_grid.add_argument("--example", action="store_true", help="Analyze built-in example periodic table.")
    p_grid.add_argument("--init", action="store_true", help="Initialize a new archive JSON file.")
    p_grid.add_argument("--title", default=None, help="Archive title (used with --init).")
    p_grid.add_argument("--row-axis", default=None, help="Row axis label (used with --init).")
    p_grid.add_argument("--col-axis", default=None, help="Column axis label (used with --init).")
    p_grid.add_argument("--rows", default=None, help="Comma-separated row labels (used with --init).")
    p_grid.add_argument("--cols", default=None, help="Comma-separated column labels (used with --init).")
    p_grid.add_argument(
        "--set",
        dest="set_cell",
        nargs=3,
        metavar=("ROW", "COL", "TITLE"),
        default=None,
        help="Insert or update an archive cell.",
    )
    p_grid.add_argument("--summary", default="", help="Optional summary text (used with --set).")
    p_grid.add_argument("--tags", default="", help="Comma-separated tags (used with --set).")
    p_grid.add_argument("--analyze", action="store_true", help="Analyze grid (default when not --init/--set).")
    p_grid.add_argument("--format", choices=["text", "json"], default="text")
    p_grid.set_defaults(func=cmd_grid)

    p_audit = sub.add_parser("audit", help="Audit candidate ideas for LLM mode collapse via Shannon entropy & Hamming distance.")
    p_audit.add_argument("--file", default=None, help="Path to candidates JSON file.")
    p_audit.add_argument("--example", action="store_true", help="Audit built-in example candidate set.")
    p_audit.add_argument("--format", choices=["text", "json"], default="text")
    p_audit.set_defaults(func=cmd_audit)

    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        return args.func(args)
    except Exception as exc:  # noqa: BLE001
        print(f"Error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
