#!/usr/bin/env python3
"""Unit tests for ideation_engine.py."""

from __future__ import annotations

import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import ideation_engine as ie  # noqa: E402


def run_cli(argv: list[str]) -> tuple[int, str, str]:
    stdout = io.StringIO()
    stderr = io.StringIO()
    with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
        code = ie.main(argv)
    return code, stdout.getvalue(), stderr.getvalue()


class TestDecksAndDraw(unittest.TestCase):
    def test_decks_nonempty_unique_ids(self) -> None:
        all_ids: set[str] = set()
        expected_min = {
            "sit": 5,
            "triz": 24,
            "heuristics": 24,
            "oblique": 24,
            "generalize": 12,
            "rulebreak": 12,
            "lenses": 16,
            "domains": 32,
        }
        for name, min_len in expected_min.items():
            self.assertIn(name, ie.DECKS)
            self.assertGreaterEqual(len(ie.DECKS[name]), min_len)
            for card in ie.DECKS[name]:
                self.assertTrue(card["id"])
                self.assertTrue(card["name"])
                self.assertTrue(card["prompt"])
                self.assertNotIn(card["id"], all_ids)
                all_ids.add(card["id"])

    def test_draw_deterministic_seed(self) -> None:
        c1, out1, _ = run_cli(["draw", "--deck", "all", "--count", "6", "--seed", "123", "--format", "json"])
        c2, out2, _ = run_cli(["draw", "--deck", "all", "--count", "6", "--seed", "123", "--format", "json"])
        self.assertEqual(c1, 0)
        self.assertEqual(c2, 0)
        self.assertEqual(json.loads(out1), json.loads(out2))
        d1 = json.loads(out1)
        self.assertEqual(len({c["deck"] for c in d1["cards"]}), 6)

    def test_draw_state_file_no_repeat_until_reshuffle(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            state_file = str(Path(tmp) / "state.json")
            c1, out1, _ = run_cli(
                ["draw", "--deck", "sit", "--count", "3", "--state-file", state_file, "--seed", "7", "--format", "json"]
            )
            c2, out2, _ = run_cli(
                ["draw", "--deck", "sit", "--count", "2", "--state-file", state_file, "--seed", "7", "--format", "json"]
            )
            self.assertEqual(c1, 0)
            self.assertEqual(c2, 0)
            ids1 = {c["id"] for c in json.loads(out1)["cards"]}
            ids2 = {c["id"] for c in json.loads(out2)["cards"]}
            self.assertEqual(len(ids1 | ids2), 5)
            self.assertEqual(len(ids1 & ids2), 0)

            # 6th draw must trigger reshuffle
            c3, out3, _ = run_cli(
                ["draw", "--deck", "sit", "--count", "2", "--state-file", state_file, "--seed", "7", "--format", "json"]
            )
            self.assertEqual(c3, 0)
            self.assertIn("sit", json.loads(out3)["reshuffled_decks"])

    def test_draw_pipeline(self) -> None:
        code, out, _ = run_cli(["draw", "--pipeline", "4", "--seed", "99", "--format", "json"])
        self.assertEqual(code, 0)
        data = json.loads(out)
        self.assertEqual(data["mode"], "pipeline")
        self.assertEqual(len(data["steps"]), 4)
        self.assertEqual(data["steps"][0]["stage"], "Seed / Stimulus")
        self.assertEqual(data["steps"][1]["stage"], "Core Operator")
        self.assertEqual(data["steps"][2]["stage"], "Lift / Rule-Break")
        self.assertEqual(data["steps"][3]["stage"], "Lateral Disruptor")


class TestMorph(unittest.TestCase):
    def test_morph_cca_filtering_and_dead_state(self) -> None:
        spec = {
            "name": "Test Matrix",
            "axes": {
                "A": ["a1", "a2"],
                "B": ["b1", "b2"],
                "C": ["c1", "c2", "c3"],
            },
            "forbidden_pairs": [
                [["A", "a1"], ["C", "c3"]],
                [["A", "a2"], ["C", "c3"]],
                [["A", "a1"], ["B", "b2"]],
            ],
            "tension_pairs": [
                [["A", "a2"], ["B", "b1"]],
            ],
        }
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "spec.json"
            p.write_text(json.dumps(spec), encoding="utf-8")
            code, out, _ = run_cli(["morph", "--spec", str(p), "--count", "4", "--seed", "42", "--format", "json"])
        self.assertEqual(code, 0)
        data = json.loads(out)
        # Total = 12; c3 blocked with all A (4 lost); (a1, b2, c1/c2) blocked (2 lost) -> 6 valid
        self.assertEqual(data["total_cartesian"], 12)
        self.assertEqual(data["valid_count"], 6)
        self.assertTrue(data["exact_enumeration"])
        self.assertEqual(data["dead_states"], [{"axis": "C", "value": "c3"}])
        for item in data["selected"]:
            coords = item["coords"]
            self.assertNotEqual(coords["C"], "c3")
            self.assertFalse(coords["A"] == "a1" and coords["B"] == "b2")

    def test_morph_dispersion_maximizes_distance(self) -> None:
        code, out, _ = run_cli(["morph", "--example", "--count", "4", "--seed", "42", "--format", "json"])
        self.assertEqual(code, 0)
        data = json.loads(out)
        self.assertEqual(data["selected_count"], 4)
        self.assertGreaterEqual(data["min_normalized_distance"], 0.6)


class TestGrid(unittest.TestCase):
    def test_grid_example_analogy_quads_and_crossovers(self) -> None:
        code, out, _ = run_cli(["grid", "--example", "--format", "json"])
        self.assertEqual(code, 0)
        data = json.loads(out)
        self.assertEqual(data["coverage"]["filled"], 6)
        self.assertEqual(data["coverage"]["total"], 9)
        self.assertGreaterEqual(len(data["analogy_quads"]), 2)
        # Check that every analogy quad really points to an empty cell
        for q in data["analogy_quads"]:
            tk = ie.cell_key(q["target"]["row"], q["target"]["col"])
            self.assertNotIn(tk, data["cells"])
            self.assertIn("EMPTY", q["statement"])
        self.assertEqual(len(data["crossover_pairs"]), 3)
        self.assertGreaterEqual(data["crossover_pairs"][0]["manhattan_distance"], 3)

    def test_grid_init_and_set_lifecycle(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            gf = str(Path(tmp) / "archive.json")
            c1, _, _ = run_cli(
                ["grid", "--init", "--file", gf, "--rows", "R1,R2", "--cols", "C1,C2", "--title", "Mini"]
            )
            self.assertEqual(c1, 0)
            for r, c, t in [("R1", "C1", "Alpha"), ("R1", "C2", "Beta"), ("R2", "C1", "Gamma")]:
                code, _, _ = run_cli(["grid", "--file", gf, "--set", r, c, t, "--summary", "s", "--tags", "t1,t2"])
                self.assertEqual(code, 0)
            code, out, _ = run_cli(["grid", "--file", gf, "--format", "json"])
            self.assertEqual(code, 0)
            data = json.loads(out)
            self.assertEqual(data["coverage"]["filled"], 3)
            self.assertEqual(len(data["analogy_quads"]), 1)
            self.assertEqual(data["analogy_quads"][0]["target"], {"row": "R2", "col": "C2"})
            self.assertIn("Alpha", data["analogy_quads"][0]["statement"])


class TestAudit(unittest.TestCase):
    def test_audit_detects_collapse_and_near_duplicates(self) -> None:
        code, out, _ = run_cli(["audit", "--example", "--format", "json"])
        self.assertEqual(code, 0)
        data = json.loads(out)
        self.assertGreater(len(data["collapse_warnings"]), 0)
        self.assertGreater(len(data["near_duplicates"]), 0)
        collapsed_axes = {a["axis"] for a in data["axes"] if a["collapsed"]}
        self.assertIn("Tone", collapsed_axes)
        self.assertIn("Scale", collapsed_axes)
        self.assertIn("CoreOperator", collapsed_axes)
        self.assertEqual(data["recommended_target"]["Tone"], "Playful")
        self.assertEqual(data["recommended_target"]["Scale"], "Intimate")

    def test_audit_uniform_set_has_no_warnings(self) -> None:
        payload = {
            "axes": {
                "X": ["x1", "x2", "x3"],
                "Y": ["y1", "y2", "y3"],
            },
            "candidates": [
                {"id": "1", "title": "One", "coords": {"X": "x1", "Y": "y1"}},
                {"id": "2", "title": "Two", "coords": {"X": "x2", "Y": "y2"}},
                {"id": "3", "title": "Three", "coords": {"X": "x3", "Y": "y3"}},
            ],
        }
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "audit.json"
            p.write_text(json.dumps(payload), encoding="utf-8")
            code, out, _ = run_cli(["audit", "--file", str(p), "--format", "json"])
        self.assertEqual(code, 0)
        data = json.loads(out)
        self.assertEqual(data["collapse_warnings"], [])
        self.assertEqual(data["min_pairwise_distance"], 1.0)
        for ax in data["axes"]:
            self.assertAlmostEqual(ax["normalized_entropy"], 1.0, places=3)


if __name__ == "__main__":
    unittest.main()
