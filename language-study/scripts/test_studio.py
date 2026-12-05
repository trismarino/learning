#!/usr/bin/env python3
"""Isolated temp-dir unittest suite for Language Studio backend, TTS planner, and validator."""

from __future__ import annotations

import contextlib
import datetime as dt
import hashlib
import http.client
import io
import json
from pathlib import Path
import sys
import tempfile
import threading
import unittest
from unittest import mock

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import studio  # noqa: E402
import sync_grammar_outline  # noqa: E402
import tts_gen  # noqa: E402
import validate_content  # noqa: E402

DUMMY_MP3 = b"ID3\x03\x00" + b"0123456789" * 6
MINIMAL_SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">'
    '<circle cx="128" cy="128" r="40"/></svg>\n'
)

CORE_CONCEPT_SPECS = [
    ("TK-3.3-wa-mo-ga", 3, "3.3", "Topic & Identifier Particles", "learning", "high", []),
    ("TK-3.8-verb-particles", 3, "3.8", "Verb Particles (を・に・へ・で)", "learning", "high", ["TK-3.3-wa-mo-ga"]),
    ("TK-4.3-question-marker", 4, "4.3", "Question Marker か & Embedded Questions", "learning", "high", ["TK-3.8-verb-particles"]),
    ("TK-4.4.4-noni", 4, "4.4.4", "Unexpected Contrast (のに)", "learning", "high", ["TK-3.8-verb-particles"]),
    ("TK-4.5.4-teoku", 4, "4.5.4", "Preparatory Action (〜ておく)", "learning", "high", []),
    ("TK-4.5.5-teiku-tekuru", 4, "4.5.5", "Directional Trajectory (〜ていく・〜てくる)", "unseen", "high", []),
    ("TK-4.13-trying", 4, "4.13", "Trying Something (〜てみる・〜ようとする)", "learning", "high", []),
]


def _write_json(path: Path, payload: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def _write_mp3(path: Path, data: bytes = DUMMY_MP3) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


def _make_concept(
    cid: str,
    chapter: int,
    section: str,
    title: str,
    status: str = "learning",
    friction: str = "low",
    prereqs: list[str] | None = None,
) -> dict[str, object]:
    return {
        "id": cid,
        "chapter": chapter,
        "section": section,
        "title": title,
        "patterns": [title],
        "jlpt_band": "N5",
        "prerequisites": prereqs or [],
        "mental_model": f"Mental model for {cid}.",
        "core_forms": f"Core forms for {cid}.",
        "variation_axes": ["axis one", "axis two"],
        "status": status,
        "exposure_count": 0,
        "variations_seen": [],
        "last_practiced": None,
        "anki_cards_reviewed": 5,
        "anki_lapses": 3 if friction == "high" else 0,
        "anki_high_lapse_cards": 1 if friction == "high" else 0,
        "anki_friction": friction,
    }


def _make_deep_lab(gid: str, diagram_key: str) -> dict[str, object]:
    slug = gid.lower().replace(".", "_")
    return {
        "grammar_id": gid,
        "hook_conflict": f"Why {gid} trips learners up.",
        "mental_model_deep": f"Deep model for {gid}.",
        "foreshadowing": f"How {gid} connects to later grammar.",
        "diagram_key": diagram_key,
        "extra_diagrams": [],
        "axis_matrix": {
            "title": f"{gid} Matrix",
            "x_label": "Context",
            "y_label": "Nuance",
            "columns": ["Col A", "Col B"],
            "rows": [{"label": "Row 1", "cells": ["val 1a", "val 1b"]}],
        },
        "contrast_pairs": [
            {
                "id": f"{slug}_in",
                "boundary": "inside",
                "label": "Inside core usage",
                "jp": "傘を持っていく。",
                "reading": "かさをもっていく。",
                "en": "Take an umbrella along.",
                "note": "Core spatial trajectory.",
                "audio": f"{slug}_in.mp3",
                "tts_text": "傘を持っていく。",
            },
            {
                "id": f"{slug}_edge",
                "boundary": "edge",
                "label": "Edge contrast",
                "jp": "雨が降ってきた。",
                "reading": "あめがふってきた。",
                "en": "It started raining.",
                "note": "Shift into perceivable state.",
                "audio": f"{slug}_edge.mp3",
                "tts_text": "雨が降ってきた。",
            },
            {
                "id": f"{slug}_out",
                "boundary": "outside",
                "label": "Outside boundary",
                "jp": "傘を持ってくた。",
                "reading": "—",
                "en": "(ungrammatical)",
                "note": "Invalid inflection.",
                "audio": None,
                "unacceptable": True,
            },
        ],
        "jlab_examples": [
            {
                "id": f"{slug}_j1",
                "jp": "パンを買っておく。",
                "reading": "パンをかっておく。",
                "en": "Buy bread in advance.",
                "note": "Preparatory framing.",
                "audio": f"{slug}_j1.mp3",
            }
        ],
        "recycled_vocab": ["傘", "雨"],
    }


def _build_drills_list(full_unit1: bool = False) -> list[dict[str, object]]:
    arc_ids = ["u1-arc-a", "u1-arc-b", "u1-arc-c", "u1-arc-d"]
    grammar_ids = [
        "TK-3.8-verb-particles",
        "TK-4.4.4-noni",
        "TK-4.3-question-marker",
        "TK-4.13-trying",
        "TK-4.5.4-teoku",
        "TK-4.5.5-teiku-tekuru",
    ]
    base_specs = [
        ("contrast", "Choose the correct particle for an action stage."),
        ("cloze", "Fill the blank with the particle showing frustrated expectation."),
        ("parsons", "Assemble the Japanese blocks in a natural order."),
        ("spot_bug", "Identify the broken segment in this sentence."),
        ("listening_seg", "Listen to the audio and select the matching meaning."),
    ]
    total = 48 if full_unit1 else 5
    drills: list[dict[str, object]] = []
    for i in range(total):
        mech, prompt = base_specs[i % len(base_specs)]
        dset = arc_ids[i % len(arc_ids)] if full_unit1 else arc_ids[i % 2]
        gid = grammar_ids[i % len(grammar_ids)]
        did = f"u1-d{i + 1:02d}"
        audio_name = f"{did}.mp3"
        item: dict[str, object] = {
            "id": did,
            "set": dset,
            "grammar_id": gid,
            "mechanic": mech,
            "prompt": prompt,
            "explanation": f"Explanation for {did} testing {gid}.",
            "audio": audio_name,
            "tts_text": "パン屋でパンを買った。",
            "audio_when": "prompt" if mech == "listening_seg" else "feedback",
            "recycled_vocab": ["傘", "雨"],
        }
        if mech == "contrast":
            item["options"] = ["駅でパンを買う", "駅にパンを買う", "駅へパンを買う"]
            item["answer_index"] = 0
        elif mech == "cloze":
            item["sentence_with_blank"] = "七時半な___、店は開いている。"
            item["options"] = ["のに", "から", "ので"]
            item["answer_index"] = 0
        elif mech == "spot_bug":
            item["sentence"] = "駅にパンを食べた。"
            item["correction"] = "駅でパンを食べた。"
            item["options"] = ["駅に", "パンを", "食べた"]
            item["answer_index"] = 0
        elif mech == "listening_seg":
            item["options"] = [
                "Bought bread at the bakery.",
                "Walked past the station.",
                "Left the umbrella at home.",
            ]
            item["answer_index"] = 0
        elif mech == "parsons":
            item["prompt_en"] = "I will buy bread in advance."
            item["blocks"] = ["パンを", "買って", "おく", "よ"]
            item["answer_order"] = [0, 1, 2, 3]
            item["alt_orders"] = [[0, 1, 2, 3]]
        drills.append(item)
    return drills


def build_temp_studio_root(root: Path, *, full_unit1: bool = False) -> None:
    """Create a complete isolated Language Studio root inside `root`."""
    # Static frontend & concept manifest
    (root / "studio").mkdir(parents=True, exist_ok=True)
    (root / "studio" / "index.html").write_text(
        "<!doctype html><html><body>Studio Test</body></html>\n", encoding="utf-8"
    )
    concepts_dir = root / "media" / "concepts"
    concepts_dir.mkdir(parents=True, exist_ok=True)
    for slug in ("rain", "umbrella", "bakery"):
        (concepts_dir / f"{slug}.svg").write_text(MINIMAL_SVG, encoding="utf-8")
    _write_json(
        concepts_dir / "manifest.json",
        {"concepts": {"rain": "rain.svg", "umbrella": "umbrella.svg", "bakery": "bakery.svg"}},
    )

    # Japanese grammar-map.json (7 core concepts, or padded to 71 in full_unit1 mode)
    concepts = [_make_concept(*spec) for spec in CORE_CONCEPT_SPECS]
    if full_unit1:
        for idx in range(len(concepts), 71):
            concepts.append(
                _make_concept(f"TK-3.99-extra-{idx:02d}", 3, f"3.{idx}", f"Extra Concept {idx}")
            )
    _write_json(
        root / "japanese" / "data" / "grammar-map.json",
        {
            "schema_version": "1.0",
            "language": "japanese",
            "source": "Test Fixture",
            "updated_at": "2026-12-01",
            "chapters": [
                {"chapter": 3, "title": "Basic Grammar", "summary": "Particles and basic clauses."},
                {"chapter": 4, "title": "Essential Grammar", "summary": "Aspect, contrast, and questions."},
            ],
            "concepts": concepts,
        },
    )

    # Vocab bank & daily log
    _write_json(
        root / "japanese" / "data" / "vocab-bank.json",
        {
            "schema_version": "1.0",
            "language": "japanese",
            "updated_at": "2026-12-01",
            "words": {
                "雨": {
                    "lemma": "雨",
                    "reading": "あめ",
                    "meanings": ["rain"],
                    "pos": "noun",
                    "concept_slug": "rain",
                    "status": "known",
                    "exposure_count": 0,
                    "passages_seen": [],
                    "last_seen": "2026-12-01",
                    "anki_lapses": 0,
                    "anki_leech": False,
                    "struggled": False,
                },
                "傘": {
                    "lemma": "傘",
                    "reading": "かさ",
                    "meanings": ["umbrella"],
                    "pos": "noun",
                    "concept_slug": "umbrella",
                    "status": "learning",
                    "exposure_count": 0,
                    "passages_seen": [],
                    "last_seen": "2026-12-01",
                    "anki_lapses": 4,
                    "anki_leech": True,
                    "anki_difficulty": 7.8,
                    "struggled": True,
                },
                "パン屋": {
                    "lemma": "パン屋",
                    "reading": "パンや",
                    "meanings": ["bakery"],
                    "pos": "noun",
                    "concept_slug": "bakery",
                    "status": "new",
                    "exposure_count": 0,
                    "passages_seen": [],
                    "last_seen": "2026-12-01",
                    "anki_lapses": 0,
                    "anki_leech": False,
                    "struggled": False,
                },
            },
        },
    )
    _write_json(
        root / "japanese" / "data" / "daily-log.json",
        {
            "schema_version": "1.0",
            "language": "japanese",
            "totals": {"sentences": 0, "passages_completed": 0},
            "by_date": {},
        },
    )

    # Passage 01 + MP3s + track MP3
    _write_json(
        root / "japanese" / "passages" / "01-rainy-bakery-cat.json",
        {
            "id": "01-rainy-bakery-cat",
            "language": "japanese",
            "title": "雨のパン屋",
            "title_en": "Rainy Bakery",
            "genre": "slice-of-life",
            "mode": "story",
            "level": "N5",
            "summary": "A short rainy bakery walk.",
            "target_grammar": ["TK-3.8-verb-particles", "TK-4.4.4-noni"],
            "grammar_spotlights": [
                {"sentence_id": "s02", "grammar_id": "TK-4.4.4-noni", "variation": "unexpected state"},
            ],
            "sentences": [
                {
                    "id": "s01",
                    "speaker": "narrator",
                    "text": "雨に傘。",
                    "audio": "s01.mp3",
                    "translation": "An umbrella in the rain.",
                    "literal": "rain-at umbrella",
                    "tokens": [
                        {
                            "surface": "雨",
                            "reading": "あめ",
                            "ruby": [["雨", "あめ"]],
                            "lemma": "雨",
                            "pos": "noun",
                            "gloss": "rain",
                            "core_meaning": "rain",
                            "concept_slug": "rain",
                        },
                        {
                            "surface": "に",
                            "reading": "に",
                            "ruby": [],
                            "lemma": "に",
                            "pos": "particle",
                            "gloss": "target",
                            "core_meaning": "at/in",
                            "grammar_id": "TK-3.8-verb-particles",
                            "diagram": "ni",
                        },
                        {
                            "surface": "傘",
                            "reading": "かさ",
                            "ruby": [["傘", "かさ"]],
                            "lemma": "傘",
                            "pos": "noun",
                            "gloss": "umbrella",
                            "core_meaning": "umbrella",
                            "concept_slug": "umbrella",
                        },
                        {
                            "surface": "。",
                            "reading": "",
                            "ruby": [],
                            "lemma": "。",
                            "pos": "punct",
                            "gloss": ".",
                        },
                    ],
                },
                {
                    "id": "s02",
                    "speaker": "female",
                    "text": "パン屋なのに。",
                    "audio": "s02.mp3",
                    "translation": "Even though it is a bakery.",
                    "literal": "bakery-despite",
                    "tokens": [
                        {
                            "surface": "パン屋",
                            "reading": "パンや",
                            "ruby": [["パン", ""], ["屋", "や"]],
                            "lemma": "パン屋",
                            "pos": "noun",
                            "gloss": "bakery",
                            "core_meaning": "bakery",
                            "concept_slug": "bakery",
                        },
                        {
                            "surface": "なのに",
                            "reading": "なのに",
                            "ruby": [],
                            "lemma": "のに",
                            "pos": "particle",
                            "gloss": "even though",
                            "core_meaning": "even though",
                            "grammar_id": "TK-4.4.4-noni",
                            "diagram": "noni",
                        },
                        {
                            "surface": "。",
                            "reading": "",
                            "ruby": [],
                            "lemma": "。",
                            "pos": "punct",
                            "gloss": ".",
                        },
                    ],
                },
            ],
        },
    )
    _write_mp3(root / "japanese" / "passages" / "01-rainy-bakery-cat" / "audio" / "s01.mp3")
    _write_mp3(root / "japanese" / "passages" / "01-rainy-bakery-cat" / "audio" / "s02.mp3")
    _write_mp3(root / "japanese" / "audio" / "tracks" / "sample-track.mp3")
    # Also place sample-track.mp3 under japanese/audio/ for /audio/japanese/tracks/<file>
    _write_mp3(root / "japanese" / "audio" / "sample-track.mp3")

    # Concept Labs (6 deep labs; TK-3.3-wa-mo-ga intentionally omitted to test baseline fallback)
    deep_lab_diagrams = {
        "TK-3.8-verb-particles": "ni",
        "TK-4.4.4-noni": "noni",
        "TK-4.3-question-marker": "question_ka",
        "TK-4.13-trying": "temiru",
        "TK-4.5.4-teoku": "teoku",
        "TK-4.5.5-teiku-tekuru": "teiku_tekuru",
    }
    labs_dict = {gid: _make_deep_lab(gid, diag) for gid, diag in deep_lab_diagrams.items()}
    _write_json(
        root / "japanese" / "data" / "concept-labs.json",
        {"schema_version": "1.0", "language": "japanese", "labs": labs_dict},
    )
    for lab in labs_dict.values():
        for pair in lab["contrast_pairs"]:
            if pair.get("audio"):
                _write_mp3(root / "japanese" / "audio" / "labs" / pair["audio"])
        for ex in lab["jlab_examples"]:
            if ex.get("audio"):
                _write_mp3(root / "japanese" / "audio" / "labs" / ex["audio"])

    # Drills
    drills = _build_drills_list(full_unit1=full_unit1)
    _write_json(
        root / "japanese" / "data" / "drills.json",
        {"schema_version": "1.0", "language": "japanese", "drills": drills},
    )
    for d in drills:
        _write_mp3(root / "japanese" / "audio" / "drills" / str(d["audio"]))

    # Study Path (4 steps in fast mode, 13 steps across 4 arcs in full_unit1 mode)
    if full_unit1:
        arcs = [
            {
                "id": "u1-arc-a",
                "title": "Arc 1A",
                "description": "Particles & Contrast",
                "steps": [
                    {"id": "u1-s01", "type": "lab", "title": "Lab 1", "grammar_id": "TK-3.8-verb-particles"},
                    {"id": "u1-s02", "type": "passage", "title": "Read 1", "passage_id": "01-rainy-bakery-cat", "mode": "reading"},
                    {"id": "u1-s03", "type": "drill", "title": "Drill A", "drill_set": "u1-arc-a"},
                    {"id": "u1-s04", "type": "lab", "title": "Lab 2", "grammar_id": "TK-4.4.4-noni"},
                ],
            },
            {
                "id": "u1-arc-b",
                "title": "Arc 1B",
                "description": "Questions",
                "steps": [
                    {"id": "u1-s05", "type": "lab", "title": "Lab 3", "grammar_id": "TK-4.3-question-marker"},
                    {"id": "u1-s06", "type": "passage", "title": "Listen 1", "passage_id": "01-rainy-bakery-cat", "mode": "listening"},
                    {"id": "u1-s07", "type": "drill", "title": "Drill B", "drill_set": "u1-arc-b"},
                ],
            },
            {
                "id": "u1-arc-c",
                "title": "Arc 1C",
                "description": "Trying & Prep",
                "steps": [
                    {"id": "u1-s08", "type": "lab", "title": "Lab 4", "grammar_id": "TK-4.13-trying"},
                    {"id": "u1-s09", "type": "lab", "title": "Lab 5", "grammar_id": "TK-4.5.4-teoku"},
                    {"id": "u1-s10", "type": "drill", "title": "Drill C", "drill_set": "u1-arc-c"},
                ],
            },
            {
                "id": "u1-arc-d",
                "title": "Arc 1D",
                "description": "Trajectory & Review",
                "steps": [
                    {"id": "u1-s11", "type": "lab", "title": "Lab 6", "grammar_id": "TK-4.5.5-teiku-tekuru"},
                    {"id": "u1-s12", "type": "drill", "title": "Drill D", "drill_set": "u1-arc-d"},
                    {"id": "u1-s13", "type": "review", "title": "Unit Review", "target_grammar": ["TK-4.5.5-teiku-tekuru"]},
                ],
            },
        ]
    else:
        arcs = [
            {
                "id": "u1-arc-a",
                "title": "Arc 1A",
                "description": "Particles & Contrast",
                "steps": [
                    {"id": "u1-s01", "type": "lab", "title": "Lab 1", "grammar_id": "TK-3.8-verb-particles"},
                    {"id": "u1-s02", "type": "passage", "title": "Read 1", "passage_id": "01-rainy-bakery-cat", "mode": "reading"},
                ],
            },
            {
                "id": "u1-arc-b",
                "title": "Arc 1B",
                "description": "Drills",
                "steps": [
                    {"id": "u1-s03", "type": "drill", "title": "Drill B", "drill_set": "u1-arc-b"},
                ],
            },
        ]
    _write_json(
        root / "japanese" / "data" / "study-path.json",
        {
            "schema_version": "1.0",
            "language": "japanese",
            "units": [
                {
                    "id": "u1-high-friction-rescue",
                    "title": "Unit 1: High-Friction Rescue",
                    "description": "Rescue high-friction grammar and struggled words.",
                    "arcs": arcs,
                }
            ],
        },
    )

    # Minimal Korean language track (no study-path/labs/drills) for fallback testing
    _write_json(
        root / "korean" / "data" / "grammar-map.json",
        {
            "schema_version": "1.0",
            "language": "korean",
            "chapters": [{"chapter": 1, "title": "Basics", "summary": "Core basics."}],
            "concepts": [_make_concept("KR-1.1-topic", 1, "1.1", "Topic Marker 은/는")],
        },
    )


class IsolatedStudioTestCase(unittest.TestCase):
    full_unit1 = False

    def setUp(self) -> None:
        self.tmpdir = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmpdir.cleanup)
        self.root = Path(self.tmpdir.name)
        build_temp_studio_root(self.root, full_unit1=self.full_unit1)

        stack = contextlib.ExitStack()
        self.addCleanup(stack.close)
        stack.enter_context(mock.patch.object(studio, "LANG_ROOT", self.root))
        stack.enter_context(mock.patch.object(sync_grammar_outline, "LANG_ROOT", self.root))
        stack.enter_context(mock.patch.object(studio, "STUDIO_DIR", self.root / "studio"))
        stack.enter_context(mock.patch.object(studio, "MEDIA_CONCEPTS_DIR", self.root / "media" / "concepts"))
        stack.enter_context(mock.patch.object(tts_gen, "LANG_ROOT", self.root))
        stack.enter_context(mock.patch.object(validate_content, "LANG_ROOT", self.root))
        stack.enter_context(
            mock.patch.object(
                validate_content,
                "DEFAULT_MANIFEST_PATH",
                self.root / "media" / "concepts" / "manifest.json",
            )
        )
        stack.enter_context(mock.patch.object(studio.LanguageStudioHandler, "log_message", lambda *args, **kwargs: None))

        self.server = studio.StudioHTTPServer(("127.0.0.1", 0), studio.LanguageStudioHandler)
        self.assertGreaterEqual(self.server.request_queue_size, 64)
        self.port = self.server.server_port
        self.thread = threading.Thread(
            target=self.server.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True
        )
        self.thread.start()
        self.addCleanup(self._stop_server)

    def _stop_server(self) -> None:
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2.0)

    def request(
        self,
        method: str,
        path: str,
        body: object = None,
        headers: dict[str, str] | None = None,
    ) -> tuple[int, dict[str, str], bytes]:
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5.0)
        req_headers = dict(headers or {})
        raw_body: bytes | None = None
        if body is not None:
            if isinstance(body, (dict, list)):
                raw_body = json.dumps(body).encode("utf-8")
                req_headers.setdefault("Content-Type", "application/json")
            elif isinstance(body, str):
                raw_body = body.encode("utf-8")
            else:
                raw_body = body
        try:
            conn.request(method, path, body=raw_body, headers=req_headers)
            resp = conn.getresponse()
            data = resp.read()
            resp_headers = {k.lower(): v for k, v in resp.getheaders()}
            return resp.status, resp_headers, data
        finally:
            conn.close()

    def request_json(
        self,
        method: str,
        path: str,
        body: object = None,
    ) -> tuple[int, dict[str, object]]:
        status, _, raw = self.request(method, path, body=body)
        return status, json.loads(raw.decode("utf-8"))


class TestStudioAPIAndPersistence(IsolatedStudioTestCase):
    def test_health_and_languages(self) -> None:
        status, health = self.request_json("GET", "/api/health")
        self.assertEqual(status, 200)
        self.assertTrue(health["ok"])
        self.assertEqual(health["service"], "language-study-studio")
        self.assertEqual(health["port"], self.port)

        status, langs_payload = self.request_json("GET", "/api/languages")
        self.assertEqual(status, 200)
        by_lang = {item["language"]: item for item in langs_payload["languages"]}
        self.assertEqual(by_lang["japanese"]["passage_count"], 1)
        self.assertEqual(by_lang["korean"]["passage_count"], 0)
        # Non-mutating compute_stats must not auto-create study-state.json
        self.assertFalse((self.root / "japanese" / "data" / "study-state.json").exists())

    def test_existing_passages_grammar_vocab_stats_and_static(self) -> None:
        st, plist = self.request_json("GET", "/api/japanese/passages")
        self.assertEqual(st, 200)
        self.assertEqual(len(plist["passages"]), 1)
        self.assertEqual(plist["passages"][0]["sentence_count"], 2)
        self.assertTrue(plist["passages"][0]["has_audio"])

        st, pdetail = self.request_json("GET", "/api/japanese/passages/01-rainy-bakery-cat")
        self.assertEqual(st, 200)
        self.assertEqual(pdetail["passage"]["id"], "01-rainy-bakery-cat")
        self.assertIn("傘", pdetail["word_states"])
        self.assertIn("rain", pdetail["concept_manifest"])

        st, missing = self.request_json("GET", "/api/japanese/passages/does-not-exist")
        self.assertEqual(st, 404)
        self.assertFalse(missing["ok"])

        st, gmap = self.request_json("GET", "/api/japanese/grammar")
        self.assertEqual(st, 200)
        self.assertEqual(len(gmap["concepts"]), 7)

        st, vbank = self.request_json("GET", "/api/japanese/vocab")
        self.assertEqual(st, 200)
        self.assertIn("concept_manifest", vbank)

        st, stats = self.request_json("GET", "/api/japanese/stats")
        self.assertEqual(st, 200)
        self.assertEqual(stats["grammar_total"], 7)
        self.assertEqual(stats["tracked_words"], 3)
        self.assertEqual(len(stats["history_7d"]), 7)

        st, hdrs, raw = self.request("GET", "/audio/japanese/01-rainy-bakery-cat/s01.mp3")
        self.assertEqual(st, 200)
        self.assertEqual(hdrs["content-type"], "audio/mpeg")
        self.assertEqual(raw, DUMMY_MP3)

        st, _, track_raw = self.request("GET", "/audio/japanese/tracks/sample-track.mp3")
        self.assertEqual(st, 200)
        self.assertEqual(track_raw, DUMMY_MP3)

        st, hdrs, svg_raw = self.request("GET", "/media/concepts/rain.svg")
        self.assertEqual(st, 200)
        self.assertEqual(hdrs["content-type"], "image/svg+xml")
        self.assertIn(b"<svg", svg_raw)

        st, hdrs, html_raw = self.request("GET", "/")
        self.assertEqual(st, 200)
        self.assertIn("text/html", hdrs["content-type"])
        self.assertIn(b"Studio Test", html_raw)

    def test_post_word_and_passage_update_temp_only(self) -> None:
        st, res = self.request_json(
            "POST", "/api/japanese/progress/word", {"lemma": "傘", "status": "familiar"}
        )
        self.assertEqual(st, 200)
        self.assertEqual(res["word"]["status"], "familiar")

        st, bad = self.request_json(
            "POST", "/api/japanese/progress/word", {"lemma": "傘", "status": "mastered"}
        )
        self.assertEqual(st, 400)
        self.assertFalse(bad["ok"])

        st, non_dict = self.request_json("POST", "/api/japanese/progress/word", ["not", "an", "object"])
        self.assertEqual(st, 400)
        self.assertFalse(non_dict["ok"])

        st, pres = self.request_json(
            "POST",
            "/api/japanese/progress/passage",
            {"passage_id": "01-rainy-bakery-cat", "mode": "reading"},
        )
        self.assertEqual(st, 200)
        self.assertEqual(pres["sentences_logged"], 2)

        daily = json.loads((self.root / "japanese" / "data" / "daily-log.json").read_text(encoding="utf-8"))
        self.assertEqual(daily["totals"]["sentences"], 2)
        self.assertEqual(daily["totals"]["passages_completed"], 1)

        vocab = json.loads((self.root / "japanese" / "data" / "vocab-bank.json").read_text(encoding="utf-8"))
        self.assertEqual(vocab["words"]["雨"]["exposure_count"], 1)
        self.assertNotIn("。", vocab["words"])

        gmap = json.loads((self.root / "japanese" / "data" / "grammar-map.json").read_text(encoding="utf-8"))
        by_id = {c["id"]: c for c in gmap["concepts"]}
        self.assertEqual(by_id["TK-4.4.4-noni"]["exposure_count"], 1)
        self.assertIn("unexpected state", by_id["TK-4.4.4-noni"]["variations_seen"])
        self.assertTrue((self.root / "japanese" / "GRAMMAR_OUTLINE.md").is_file())

    def test_study_path_and_language_fallback(self) -> None:
        self.assertFalse((self.root / "japanese" / "data" / "study-state.json").exists())
        st, jp = self.request_json("GET", "/api/japanese/study-path")
        self.assertEqual(st, 200)
        self.assertTrue(jp["ok"])
        self.assertEqual(jp["study_path"]["units"][0]["id"], "u1-high-friction-rescue")
        self.assertTrue((self.root / "japanese" / "data" / "study-state.json").is_file())

        st, kr = self.request_json("GET", "/api/korean/study-path")
        self.assertEqual(st, 200)
        self.assertEqual(kr["study_path"], {"schema_version": "1.0", "language": "korean", "units": []})
        self.assertTrue((self.root / "korean" / "data" / "study-state.json").is_file())

    def test_labs_deep_baseline_and_404(self) -> None:
        st, deep = self.request_json("GET", "/api/japanese/labs/TK-4.4.4-noni")
        self.assertEqual(st, 200)
        self.assertTrue(deep["has_deep_lab"])
        self.assertEqual(deep["lab"]["diagram_key"], "noni")
        self.assertIn("axis_matrix", deep["lab"])
        self.assertGreaterEqual(len(deep["lab"]["contrast_pairs"]), 3)
        # s02 matches both token.grammar_id and grammar_spotlight -> deduplicated to 1 entry
        self.assertEqual(len(deep["passage_examples"]), 1)
        self.assertEqual(deep["passage_examples"][0]["sentence_id"], "s02")
        self.assertEqual(deep["drill_count"], 1)

        st, traj = self.request_json("GET", "/api/japanese/labs/TK-4.5.5-teiku-tekuru")
        self.assertEqual(st, 200)
        self.assertEqual(traj["lab"]["diagram_key"], "teiku_tekuru")

        st, baseline = self.request_json("GET", "/api/japanese/labs/TK-3.3-wa-mo-ga")
        self.assertEqual(st, 200)
        self.assertFalse(baseline["has_deep_lab"])
        self.assertEqual(baseline["lab"]["diagram_key"], "wa")
        self.assertEqual(baseline["lab"]["extra_diagrams"], ["ga", "mo"])
        self.assertTrue(baseline["lab"]["mental_model"])
        self.assertTrue(baseline["lab"]["core_forms"])

        st, missing = self.request_json("GET", "/api/japanese/labs/TK-99-missing")
        self.assertEqual(st, 404)
        self.assertFalse(missing["ok"])

    def test_drills_filters_and_review_mode(self) -> None:
        st, all_res = self.request_json("GET", "/api/japanese/drills")
        self.assertEqual(st, 200)
        self.assertEqual(all_res["total"], 5)

        st, set_res = self.request_json("GET", "/api/japanese/drills?set=u1-arc-a")
        self.assertEqual(st, 200)
        self.assertTrue(all(d["set"] == "u1-arc-a" for d in set_res["drills"]))

        st, gram_res = self.request_json("GET", "/api/japanese/drills?grammar=TK-4.4.4-noni")
        self.assertEqual(st, 200)
        self.assertEqual(gram_res["total"], 1)
        self.assertEqual(gram_res["drills"][0]["id"], "u1-d02")

        st, mech_res = self.request_json("GET", "/api/japanese/drills?mechanic=parsons")
        self.assertEqual(st, 200)
        self.assertEqual(mech_res["total"], 1)
        self.assertEqual(mech_res["drills"][0]["mechanic"], "parsons")

        # Mark d01 as future-due hit, d02 as missed -> mode=review returns only d02
        self.request_json("POST", "/api/japanese/progress/drill", {"drill_id": "u1-d01", "correct": True})
        self.request_json("POST", "/api/japanese/progress/drill", {"drill_id": "u1-d02", "correct": False})
        st, rev_due = self.request_json("GET", "/api/japanese/drills?mode=review")
        self.assertEqual(st, 200)
        self.assertEqual([d["id"] for d in rev_due["drills"]], ["u1-d02"])

        # Clear d02 by passing it + pass all others -> no due items -> fallback returns all 5 actionable drills
        for i in range(1, 6):
            self.request_json("POST", "/api/japanese/progress/drill", {"drill_id": f"u1-d{i:02d}", "correct": True})
        st, rev_fallback = self.request_json("GET", "/api/japanese/drills?mode=review")
        self.assertEqual(st, 200)
        self.assertEqual(rev_fallback["total"], 5)

    def test_next_brief_empty_and_populated(self) -> None:
        self.assertFalse((self.root / "japanese" / "data" / "friction-log.json").exists())
        st, empty_brief = self.request_json("GET", "/api/japanese/next-brief")
        self.assertEqual(st, 200)
        self.assertTrue((self.root / "japanese" / "data" / "friction-log.json").is_file())
        self.assertEqual(empty_brief["summary"]["telemetry_event_count"], 0)
        self.assertIn("Baseline-only mode", empty_brief["markdown"])
        self.assertEqual(empty_brief["summary"]["frontier_unseen_grammar"][0]["grammar_id"], "TK-4.5.5-teiku-tekuru")

        self.request_json(
            "POST",
            "/api/japanese/progress/telemetry",
            {
                "category": "word_lookup",
                "passage_id": "01-rainy-bakery-cat",
                "sentence_id": "s01",
                "lemma": "傘",
                "grammar_id": "TK-3.8-verb-particles",
            },
        )
        self.request_json(
            "POST",
            "/api/japanese/progress/drill",
            {"drill_id": "u1-d02", "correct": False, "grammar_id": "TK-4.4.4-noni", "mechanic": "cloze"},
        )
        st, pop_brief = self.request_json("GET", "/api/japanese/next-brief")
        self.assertEqual(st, 200)
        self.assertEqual(pop_brief["summary"]["telemetry_event_count"], 1)
        self.assertEqual(pop_brief["summary"]["top_friction_grammar"][0]["grammar_id"], "TK-3.8-verb-particles")
        self.assertEqual(pop_brief["summary"]["weak_drills"][0]["drill_id"], "u1-d02")
        self.assertIn("u1-d02", pop_brief["markdown"])

    def test_post_cursor_step_drill_telemetry_and_validation(self) -> None:
        # Partial cursor merges
        st, c1 = self.request_json(
            "POST",
            "/api/japanese/progress/cursor",
            {"unit_id": "u1-high-friction-rescue", "passage_id": "01-rainy-bakery-cat", "sentence_idx": 1},
        )
        self.assertEqual(st, 200)
        st, c2 = self.request_json(
            "POST",
            "/api/japanese/progress/cursor",
            {"drill_set": "u1-arc-a", "drill_idx": 2},
        )
        self.assertEqual(st, 200)
        self.assertEqual(c2["study_state"]["cursor"]["passage_id"], "01-rainy-bakery-cat")
        self.assertEqual(c2["study_state"]["cursor"]["sentence_idx"], 1)
        self.assertEqual(c2["study_state"]["cursor"]["drill_idx"], 2)

        for bad_patch in (
            {},
            {"sentence_idx": -1},
            {"drill_idx": True},
            {"passage_id": "../secret"},
        ):
            st, _ = self.request_json("POST", "/api/japanese/progress/cursor", bad_patch)
            self.assertEqual(st, 400)

        # Step completion idempotency + uncomplete + next_cursor
        self.request_json("POST", "/api/japanese/progress/step", {"step_id": "u1-s01"})
        self.request_json("POST", "/api/japanese/progress/step", {"step_id": "u1-s01"})
        st, s_res = self.request_json(
            "POST",
            "/api/japanese/progress/step",
            {"step_id": "u1-s02", "completed": True, "next_cursor": {"step_id": "u1-s03"}},
        )
        self.assertEqual(st, 200)
        self.assertEqual(s_res["study_state"]["completed_steps"], ["u1-s01", "u1-s02"])
        self.assertEqual(s_res["study_state"]["cursor"]["step_id"], "u1-s03")
        st, s_un = self.request_json(
            "POST",
            "/api/japanese/progress/step",
            {"step_id": "u1-s02", "completed": False},
        )
        self.assertEqual(st, 200)
        self.assertEqual(s_un["study_state"]["completed_steps"], ["u1-s01"])

        # Drill SRS progression [1, 3, 7, 14, 30, 30] and reset
        observed_intervals: list[int] = []
        for idx in range(6):
            st, d_hit = self.request_json(
                "POST",
                "/api/japanese/progress/drill",
                {"drill_id": "u1-d01", "correct": True, "drill_idx": idx + 1},
            )
            self.assertEqual(st, 200)
            self.assertEqual(d_hit["srs"]["streak"], idx + 1)
            self.assertTrue(str(d_hit["srs"]["due_at"]).endswith("Z"))
            observed_intervals.append(d_hit["srs"]["interval_days"])
        self.assertEqual(observed_intervals, [1, 3, 7, 14, 30, 30])

        st, d_miss = self.request_json(
            "POST", "/api/japanese/progress/drill", {"drill_id": "u1-d01", "correct": False}
        )
        self.assertEqual(st, 200)
        self.assertEqual(d_miss["srs"]["streak"], 0)
        self.assertEqual(d_miss["srs"]["interval_days"], 0)
        self.assertFalse(d_miss["srs"]["last_result"])
        self.assertEqual(d_miss["srs"]["lapses"], 1)

        st, _ = self.request_json("POST", "/api/japanese/progress/drill", {"drill_id": "u1-d01", "correct": "yes"})
        self.assertEqual(st, 400)

        # All 5 telemetry categories + invalid category 400
        for cat in ("word_lookup", "audio_replay", "speed_slow", "early_reveal", "translation_peek"):
            st, tres = self.request_json(
                "POST",
                "/api/japanese/progress/telemetry",
                {"category": cat, "passage_id": "01-rainy-bakery-cat", "lemma": "傘"},
            )
            self.assertEqual(st, 200)
            self.assertEqual(tres["totals"][cat], 1)

        st, tbad = self.request_json(
            "POST", "/api/japanese/progress/telemetry", {"category": "invalid_cat"}
        )
        self.assertEqual(st, 400)
        self.assertFalse(tbad["ok"])

    def test_labs_and_drills_audio_range_and_traversal(self) -> None:
        for sub, fname in (
            ("labs", "tk-4_4_4-noni_in.mp3"),
            ("drills", "u1-d01.mp3"),
        ):
            st, hdrs, raw = self.request("GET", f"/audio/japanese/{sub}/{fname}")
            self.assertEqual(st, 200)
            self.assertEqual(hdrs["content-type"], "audio/mpeg")
            self.assertEqual(raw, DUMMY_MP3)

            st, hdrs, part = self.request(
                "GET", f"/audio/japanese/{sub}/{fname}", headers={"Range": "bytes=0-9"}
            )
            self.assertEqual(st, 206)
            self.assertEqual(hdrs["content-range"], f"bytes 0-9/{len(DUMMY_MP3)}")
            self.assertEqual(part, DUMMY_MP3[:10])

            st, hdrs, suffix = self.request(
                "GET", f"/audio/japanese/{sub}/{fname}", headers={"Range": "bytes=-8"}
            )
            self.assertEqual(st, 206)
            self.assertEqual(suffix, DUMMY_MP3[-8:])

            st, _, _ = self.request(
                "GET", f"/audio/japanese/{sub}/{fname}", headers={"Range": "bytes=999-1000"}
            )
            self.assertEqual(st, 416)

            st, _, _ = self.request("GET", f"/audio/japanese/{sub}/missing.mp3")
            self.assertEqual(st, 404)

            st, _, _ = self.request("GET", f"/audio/japanese/{sub}/..%2f..%2fdata/grammar-map.json")
            self.assertEqual(st, 404)

        # Dotfiles such as .audio-cache.json must never be served
        _write_json(self.root / "japanese" / "audio" / "labs" / ".audio-cache.json", {"k": "v"})
        st, _, _ = self.request("GET", "/audio/japanese/labs/.audio-cache.json")
        self.assertEqual(st, 404)

    def test_concurrent_post_writes_stay_valid(self) -> None:
        errors: list[Exception] = []

        def worker(idx: int) -> None:
            try:
                st, _ = self.request_json(
                    "POST",
                    "/api/japanese/progress/telemetry",
                    {"category": "word_lookup", "lemma": f"word{idx % 3}"},
                )
                if st != 200:
                    errors.append(RuntimeError(f"Expected 200, got {st}"))
            except Exception as exc:  # noqa: BLE001
                errors.append(exc)

        threads = [threading.Thread(target=worker, args=(i,)) for i in range(12)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        self.assertEqual(errors, [])
        flog = json.loads((self.root / "japanese" / "data" / "friction-log.json").read_text(encoding="utf-8"))
        self.assertEqual(flog["totals"]["word_lookup"], 12)

    def test_telemetry_detail_dict_list_and_bounds(self) -> None:
        detail_obj = {"count": 2, "speed": 0.75, "bulk": True}
        st, res = self.request_json(
            "POST",
            "/api/japanese/progress/telemetry",
            {
                "category": "speed_slow",
                "passage_id": "01-rainy-bakery-cat",
                "sentence_id": "s01",
                "detail": detail_obj,
            },
        )
        self.assertEqual(st, 200)
        self.assertEqual(res["totals"]["speed_slow"], 1)

        st_list, _ = self.request_json(
            "POST",
            "/api/japanese/progress/telemetry",
            {"category": "audio_replay", "detail": [1, "two"]},
        )
        self.assertEqual(st_list, 200)

        flog = json.loads((self.root / "japanese" / "data" / "friction-log.json").read_text(encoding="utf-8"))
        self.assertEqual(flog["recent_events"][-2]["detail"], detail_obj)
        self.assertEqual(flog["recent_events"][-1]["detail"], [1, "two"])

        st_big, bad_big = self.request_json(
            "POST",
            "/api/japanese/progress/telemetry",
            {"category": "word_lookup", "detail": {"blob": "x" * 5000}},
        )
        self.assertEqual(st_big, 400)
        self.assertFalse(bad_big["ok"])

        for scalar in ("passage_id", "sentence_id", "lemma", "grammar_id"):
            for bad_val in ({"nested": 1}, ["list"]):
                with self.subTest(field=scalar, val=bad_val):
                    st_scalar, _ = self.request_json(
                        "POST",
                        "/api/japanese/progress/telemetry",
                        {"category": "word_lookup", scalar: bad_val},
                    )
                    self.assertEqual(st_scalar, 400)

    def test_concurrent_20_thread_barrier_burst(self) -> None:
        n_threads = 20
        iters = 5
        barrier = threading.Barrier(n_threads)
        errors: list[Exception] = []

        def burst_worker(tid: int) -> None:
            try:
                barrier.wait(timeout=5.0)
                for j in range(iters):
                    st, _ = self.request_json(
                        "POST",
                        "/api/japanese/progress/telemetry",
                        {
                            "category": "audio_replay",
                            "passage_id": "01-rainy-bakery-cat",
                            "detail": {"tid": tid, "iter": j},
                        },
                    )
                    if st != 200:
                        errors.append(RuntimeError(f"tid={tid} expected 200, got {st}"))
            except Exception as exc:  # noqa: BLE001
                errors.append(exc)

        threads = [threading.Thread(target=burst_worker, args=(i,)) for i in range(n_threads)]
        for t in threads:
            t.start()
        for t in threads:
            t.join(timeout=15.0)
        self.assertEqual(errors, [])
        flog = json.loads((self.root / "japanese" / "data" / "friction-log.json").read_text(encoding="utf-8"))
        self.assertEqual(flog["totals"]["audio_replay"], n_threads * iters)

    def test_null_byte_and_dot_segment_paths_return_404(self) -> None:
        for bad_path in (
            "/audio/japanese/labs/a%00.mp3",
            "/media/concepts/a%00.svg",
            "/index%00.html",
            "/audio/japanese/./s01.mp3",
            "/audio/japanese/../sample-track.mp3",
        ):
            with self.subTest(path=bad_path):
                st, _, _ = self.request("GET", bad_path)
                self.assertEqual(st, 404)


class TestValidateContent(unittest.TestCase):
    def _make_full_root(self) -> tuple[tempfile.TemporaryDirectory[str], Path]:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        build_temp_studio_root(root, full_unit1=True)
        return tmp, root

    def _run_validator(self, root: Path, lang: str = "japanese") -> tuple[int, str]:
        buf = io.StringIO()
        with (
            mock.patch.object(validate_content, "LANG_ROOT", root),
            mock.patch.object(
                validate_content,
                "DEFAULT_MANIFEST_PATH",
                root / "media" / "concepts" / "manifest.json",
            ),
            contextlib.redirect_stdout(buf),
        ):
            code = validate_content.main(["--lang", lang])
        return code, buf.getvalue()

    def test_positive_unit1_fixture_passes(self) -> None:
        _, root = self._make_full_root()
        code, out = self._run_validator(root)
        self.assertEqual(code, 0, out)
        self.assertIn("PASS: 0 errors, 0 spoiler violations.", out)

    def test_missing_required_json_fails(self) -> None:
        for rel in ("drills.json", "study-path.json", "concept-labs.json"):
            with self.subTest(missing=rel):
                _, root = self._make_full_root()
                (root / "japanese" / "data" / rel).unlink()
                code, out = self._run_validator(root)
                self.assertEqual(code, 1)
                self.assertIn("Missing required file", out)

    def test_spoiler_label_detection(self) -> None:
        for bad_opt in ("Distractor: で", "Wrong: へ", "Hint: に", "[Wrong] へ", "(Correct) に"):
            with self.subTest(opt=bad_opt):
                _, root = self._make_full_root()
                dpath = root / "japanese" / "data" / "drills.json"
                data = json.loads(dpath.read_text(encoding="utf-8"))
                data["drills"][0]["options"][1] = bad_opt
                _write_json(dpath, data)
                code, out = self._run_validator(root)
                self.assertEqual(code, 1)
                self.assertIn("spoiler label", out)

    def test_duplicate_options_fail(self) -> None:
        _, root = self._make_full_root()
        dpath = root / "japanese" / "data" / "drills.json"
        data = json.loads(dpath.read_text(encoding="utf-8"))
        data["drills"][0]["options"] = ["に", " に ", "で"]
        _write_json(dpath, data)
        code, out = self._run_validator(root)
        self.assertEqual(code, 1)
        self.assertIn("duplicate option", out)

    def test_out_of_range_answer_index_fails(self) -> None:
        for bad_idx in (-1, 3, True):
            with self.subTest(answer_index=bad_idx):
                _, root = self._make_full_root()
                dpath = root / "japanese" / "data" / "drills.json"
                data = json.loads(dpath.read_text(encoding="utf-8"))
                data["drills"][0]["answer_index"] = bad_idx
                _write_json(dpath, data)
                code, out = self._run_validator(root)
                self.assertEqual(code, 1)
                self.assertIn("answer_index", out)

    def test_empty_explanation_fails(self) -> None:
        _, root = self._make_full_root()
        dpath = root / "japanese" / "data" / "drills.json"
        data = json.loads(dpath.read_text(encoding="utf-8"))
        data["drills"][0]["explanation"] = "   "
        _write_json(dpath, data)
        code, out = self._run_validator(root)
        self.assertEqual(code, 1)
        self.assertIn("explanation", out)

    def test_invalid_parsons_alt_orders_fail(self) -> None:
        parsons_bad_alts = [
            [[0, 1, 2]],
            [[0, 1, 1, 2]],
            [[0, 1, 2, 9]],
        ]
        for bad_alt in parsons_bad_alts:
            with self.subTest(alt_orders=bad_alt):
                _, root = self._make_full_root()
                dpath = root / "japanese" / "data" / "drills.json"
                data = json.loads(dpath.read_text(encoding="utf-8"))
                parsons = next(d for d in data["drills"] if d["mechanic"] == "parsons")
                parsons["alt_orders"] = bad_alt
                _write_json(dpath, data)
                code, out = self._run_validator(root)
                self.assertEqual(code, 1)
                self.assertIn("alt_orders", out)

    def test_unknown_grammar_id_and_concept_slug_fail(self) -> None:
        _, root = self._make_full_root()
        dpath = root / "japanese" / "data" / "drills.json"
        data = json.loads(dpath.read_text(encoding="utf-8"))
        data["drills"][0]["grammar_id"] = "TK-99.9-fake"
        _write_json(dpath, data)
        code, out = self._run_validator(root)
        self.assertEqual(code, 1)
        self.assertIn("unknown grammar_id", out)

        _, root2 = self._make_full_root()
        ppath = root2 / "japanese" / "passages" / "01-rainy-bakery-cat.json"
        pdata = json.loads(ppath.read_text(encoding="utf-8"))
        pdata["sentences"][0]["tokens"][0]["concept_slug"] = "nonexistent_slug"
        _write_json(ppath, pdata)
        code2, out2 = self._run_validator(root2)
        self.assertEqual(code2, 1)
        self.assertIn("unknown concept_slug", out2)

    def test_missing_mp3_fails(self) -> None:
        _, root = self._make_full_root()
        (root / "japanese" / "audio" / "drills" / "u1-d01.mp3").unlink()
        code, out = self._run_validator(root)
        self.assertEqual(code, 1)
        self.assertIn("missing drill MP3", out)

        _, root2 = self._make_full_root()
        (root2 / "japanese" / "audio" / "labs" / "tk-4_4_4-noni_in.mp3").unlink()
        code2, out2 = self._run_validator(root2)
        self.assertEqual(code2, 1)
        self.assertIn("missing lab MP3", out2)

    def test_zero_byte_mp3_fails(self) -> None:
        _, root = self._make_full_root()
        (root / "japanese" / "audio" / "drills" / "u1-d01.mp3").write_bytes(b"")
        code, out = self._run_validator(root)
        self.assertEqual(code, 1)
        self.assertIn("empty (0-byte) drill MP3", out)

    def test_invalid_diagram_key_and_extra_diagrams_fail(self) -> None:
        _, root = self._make_full_root()
        lpath = root / "japanese" / "data" / "concept-labs.json"
        data = json.loads(lpath.read_text(encoding="utf-8"))
        data["labs"]["TK-4.4.4-noni"]["diagram_key"] = "nonexistent_diagram"
        _write_json(lpath, data)
        code, out = self._run_validator(root)
        self.assertEqual(code, 1)
        self.assertIn("unknown diagram_key", out)

        _, root2 = self._make_full_root()
        lpath2 = root2 / "japanese" / "data" / "concept-labs.json"
        data2 = json.loads(lpath2.read_text(encoding="utf-8"))
        data2["labs"]["TK-4.4.4-noni"]["extra_diagrams"] = ["bad_extra_diag"]
        _write_json(lpath2, data2)
        code2, out2 = self._run_validator(root2)
        self.assertEqual(code2, 1)
        self.assertIn("extra_diagrams[0] unknown diagram_key", out2)

    def test_audio_when_and_recycled_vocab_requirements(self) -> None:
        _, root = self._make_full_root()
        dpath = root / "japanese" / "data" / "drills.json"
        data = json.loads(dpath.read_text(encoding="utf-8"))
        del data["drills"][0]["audio_when"]
        _write_json(dpath, data)
        code, out = self._run_validator(root)
        self.assertEqual(code, 1)
        self.assertIn("audio_when", out)

        _, root2 = self._make_full_root()
        dpath2 = root2 / "japanese" / "data" / "drills.json"
        data2 = json.loads(dpath2.read_text(encoding="utf-8"))
        lseg = next(d for d in data2["drills"] if d["mechanic"] == "listening_seg")
        lseg["audio_when"] = "feedback"
        _write_json(dpath2, data2)
        code2, out2 = self._run_validator(root2)
        self.assertEqual(code2, 1)
        self.assertIn("requires audio_when='prompt'", out2)

        _, root3 = self._make_full_root()
        dpath3 = root3 / "japanese" / "data" / "drills.json"
        data3 = json.loads(dpath3.read_text(encoding="utf-8"))
        del data3["drills"][0]["recycled_vocab"]
        _write_json(dpath3, data3)
        code3, out3 = self._run_validator(root3)
        self.assertEqual(code3, 1)
        self.assertIn("recycled_vocab", out3)

        _, root4 = self._make_full_root()
        dpath4 = root4 / "japanese" / "data" / "drills.json"
        data4 = json.loads(dpath4.read_text(encoding="utf-8"))
        data4["drills"][0]["recycled_vocab"] = []
        _write_json(dpath4, data4)
        code4, out4 = self._run_validator(root4)
        self.assertEqual(code4, 0, out4)

    def test_duplicate_audio_filenames_fail(self) -> None:
        _, root = self._make_full_root()
        dpath = root / "japanese" / "data" / "drills.json"
        data = json.loads(dpath.read_text(encoding="utf-8"))
        data["drills"][1]["audio"] = data["drills"][0]["audio"]
        _write_json(dpath, data)
        code, out = self._run_validator(root)
        self.assertEqual(code, 1)
        self.assertIn("duplicate audio filename", out)

        _, root2 = self._make_full_root()
        lpath2 = root2 / "japanese" / "data" / "concept-labs.json"
        data2 = json.loads(lpath2.read_text(encoding="utf-8"))
        first_audio = data2["labs"]["TK-3.8-verb-particles"]["contrast_pairs"][0]["audio"]
        data2["labs"]["TK-4.4.4-noni"]["jlab_examples"][0]["audio"] = first_audio
        _write_json(lpath2, data2)
        code2, out2 = self._run_validator(root2)
        self.assertEqual(code2, 1)
        self.assertIn("duplicate audio filename", out2)

    def test_null_passage_lists_fail_cleanly(self) -> None:
        _, root = self._make_full_root()
        ppath = root / "japanese" / "passages" / "01-rainy-bakery-cat.json"
        pdata = json.loads(ppath.read_text(encoding="utf-8"))
        pdata["grammar_spotlights"] = None
        pdata["target_grammar"] = None
        _write_json(ppath, pdata)
        code, out = self._run_validator(root)
        self.assertEqual(code, 1)
        self.assertIn("'grammar_spotlights' must be a list", out)
        self.assertIn("'target_grammar' must be a list", out)

    def test_midline_prompt_spoilers_and_legitimate_prompts(self) -> None:
        for bad_prompt in ("Choose the particle. Correct: を", "Select option. Answer：に"):
            with self.subTest(prompt=bad_prompt):
                _, root = self._make_full_root()
                dpath = root / "japanese" / "data" / "drills.json"
                data = json.loads(dpath.read_text(encoding="utf-8"))
                data["drills"][0]["prompt"] = bad_prompt
                _write_json(dpath, data)
                code, out = self._run_validator(root)
                self.assertEqual(code, 1)
                self.assertIn("spoiler label in prompt", out)

        for good_prompt in ("Choose the correct particle.", "Select the best answer for this context."):
            with self.subTest(prompt=good_prompt):
                _, root = self._make_full_root()
                dpath = root / "japanese" / "data" / "drills.json"
                data = json.loads(dpath.read_text(encoding="utf-8"))
                data["drills"][0]["prompt"] = good_prompt
                _write_json(dpath, data)
                code, out = self._run_validator(root)
                self.assertEqual(code, 0, out)

    def test_unacceptable_contrast_pair_non_string_audio_fails(self) -> None:
        _, root = self._make_full_root()
        lpath = root / "japanese" / "data" / "concept-labs.json"
        data = json.loads(lpath.read_text(encoding="utf-8"))
        out_pair = next(p for p in data["labs"]["TK-4.4.4-noni"]["contrast_pairs"] if p.get("unacceptable"))
        out_pair["audio"] = 123
        _write_json(lpath, data)
        code, out = self._run_validator(root)
        self.assertEqual(code, 1)
        self.assertIn("audio invalid or missing", out)


class TestTTSGenDryRun(unittest.TestCase):
    def _make_tts_root(self) -> Path:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        _write_json(
            root / "japanese" / "passages" / "01-story.json",
            {
                "id": "01-story",
                "mode": "story",
                "sentences": [
                    {"id": "s01", "speaker": "narrator", "text": "雨が降る。"},
                    {"id": "s02", "speaker": "male", "text": "傘を持つ。"},
                ],
            },
        )
        _write_json(
            root / "japanese" / "passages" / "02-song.json",
            {
                "id": "02-song",
                "mode": "song",
                "audio_track": "song.mp3",
                "sentences": [{"id": "s01", "text": "歌う。"}],
            },
        )
        _write_json(
            root / "japanese" / "data" / "concept-labs.json",
            {
                "schema_version": "1.0",
                "language": "japanese",
                "labs": {
                    "TK-4.5.5-teiku-tekuru": {
                        "grammar_id": "TK-4.5.5-teiku-tekuru",
                        "contrast_pairs": [
                            {
                                "id": "c1",
                                "boundary": "inside",
                                "jp": "持っていく",
                                "tts_text": "傘を持っていく。",
                                "audio": "lab_c1.mp3",
                            },
                            {
                                "id": "c2",
                                "boundary": "edge",
                                "jp": "雨が降ってきた。",
                                "audio": "lab_c2.mp3",
                            },
                            {
                                "id": "c3",
                                "boundary": "outside",
                                "jp": "持ってくた",
                                "audio": None,
                                "unacceptable": True,
                            },
                        ],
                        "jlab_examples": [],
                    }
                },
            },
        )
        _write_json(
            root / "japanese" / "data" / "drills.json",
            {
                "schema_version": "1.0",
                "language": "japanese",
                "drills": [
                    {"id": "d1", "mechanic": "contrast", "tts_text": "パンを買う。", "audio": "d1.mp3"},
                    {"id": "d2", "mechanic": "cloze", "tts": "駅で降りる。", "audio": "d2.mp3"},
                    {
                        "id": "d3",
                        "mechanic": "parsons",
                        "blocks": ["パンを", "買って", "おく"],
                        "answer_order": [0, 1, 2],
                        "audio": "d3.mp3",
                    },
                ],
            },
        )
        return root

    def _run_tts(self, root: Path, argv: list[str]) -> tuple[int, str]:
        buf = io.StringIO()
        with (
            mock.patch.object(tts_gen, "LANG_ROOT", root),
            mock.patch.dict(sys.modules, {"edge_tts": None}),
            contextlib.redirect_stdout(buf),
        ):
            code = tts_gen.main(argv)
        return code, buf.getvalue()

    def test_no_edge_tts_import_on_dry_run(self) -> None:
        root = self._make_tts_root()
        for flag in ("--labs", "--drills", "--all-media"):
            with self.subTest(flag=flag):
                code, out = self._run_tts(root, ["--lang", "japanese", flag, "--dry-run"])
                self.assertEqual(code, 0)
                self.assertIn("[dry-run]", out)

    def test_labs_dry_run_job_planning(self) -> None:
        root = self._make_tts_root()
        code, out = self._run_tts(root, ["--lang", "japanese", "--labs", "--dry-run"])
        self.assertEqual(code, 0)
        self.assertIn("labs/lab_c1.mp3 (edge/ja-JP-NanamiNeural): 傘を持っていく。", out)
        self.assertIn("labs/lab_c2.mp3 (edge/ja-JP-NanamiNeural): 雨が降ってきた。", out)
        self.assertIn("2 lab audio files planned", out)
        self.assertFalse((root / "japanese" / "audio" / "labs").exists())

    def test_drills_dry_run_job_planning(self) -> None:
        root = self._make_tts_root()
        code, out = self._run_tts(root, ["--lang", "japanese", "--drills", "--dry-run"])
        self.assertEqual(code, 0)
        self.assertIn("drills/d1.mp3", out)
        self.assertIn("drills/d2.mp3", out)
        self.assertIn("drills/d3.mp3 (edge/ja-JP-NanamiNeural): パンを買っておく", out)
        self.assertIn("3 drill audio files planned", out)
        self.assertFalse((root / "japanese" / "audio" / "drills").exists())

    def test_all_media_dry_run_combines_sources_and_skips_songs(self) -> None:
        root = self._make_tts_root()
        code, out = self._run_tts(root, ["--lang", "japanese", "--all-media", "--dry-run"])
        self.assertEqual(code, 0)
        self.assertIn("Skipping song-track passage 02-song.json", out)
        self.assertIn("Done (7 files).", out)

    def test_cache_hit_skip_vs_force_and_empty_file(self) -> None:
        root = self._make_tts_root()
        labs_audio = root / "japanese" / "audio" / "labs"
        _write_mp3(labs_audio / "lab_c1.mp3")
        _write_mp3(labs_audio / "lab_c2.mp3")
        sig1 = hashlib.sha256("傘を持っていく。|edge|ja-JP-NanamiNeural".encode("utf-8")).hexdigest()[:16]
        sig2 = hashlib.sha256("雨が降ってきた。|edge|ja-JP-NanamiNeural".encode("utf-8")).hexdigest()[:16]
        _write_json(labs_audio / ".audio-cache.json", {"lab_c1.mp3": sig1, "lab_c2.mp3": sig2})

        code, out = self._run_tts(root, ["--lang", "japanese", "--labs", "--dry-run"])
        self.assertEqual(code, 0)
        self.assertIn("0 lab audio files planned", out)

        (labs_audio / "lab_c1.mp3").write_bytes(b"")
        code, out = self._run_tts(root, ["--lang", "japanese", "--labs", "--dry-run"])
        self.assertEqual(code, 0)
        self.assertIn("1 lab audio files planned", out)

        _write_mp3(labs_audio / "lab_c1.mp3")
        code, out = self._run_tts(root, ["--lang", "japanese", "--labs", "--dry-run", "--force"])
        self.assertEqual(code, 0)
        self.assertIn("2 lab audio files planned", out)

    def test_unsafe_audio_filename_rejected(self) -> None:
        root = self._make_tts_root()
        dpath = root / "japanese" / "data" / "drills.json"
        data = json.loads(dpath.read_text(encoding="utf-8"))
        data["drills"][0]["audio"] = "../escape.mp3"
        _write_json(dpath, data)
        with self.assertRaises(ValueError):
            tts_gen.plan_drill_jobs(dpath, root / "japanese" / "audio" / "drills", "japanese")


if __name__ == "__main__":
    unittest.main()
