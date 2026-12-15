#!/usr/bin/env python3
"""Automated unit & HTTP integration tests for the Language Studio Timeline Feed."""

from __future__ import annotations

import datetime as dt
import json
import random
import shutil
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
LANG_ROOT = SCRIPTS_DIR.parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import feed_engine  # noqa: E402
import studio  # noqa: E402


class FeedEngineTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.tmp_root = Path(self.tmp.name)
        self.lang_dir = self.tmp_root / "japanese"
        shutil.copytree(LANG_ROOT / "japanese", self.lang_dir)
        # Ensure clean starting data inside temp dir regardless of workspace study state
        feed_file = self.lang_dir / "data" / "feed-state.json"
        if feed_file.exists():
            feed_file.unlink()
        (self.lang_dir / "data" / "daily-log.json").write_text(
            json.dumps({"schema_version": "1.0", "language": "japanese", "totals": {"sentences": 0, "passages_completed": 0}, "by_date": {}}, indent=2),
            encoding="utf-8",
        )
        (self.lang_dir / "data" / "vocab-bank.json").write_text(
            json.dumps({"schema_version": "1.0", "language": "japanese", "updated_at": "2026-11-26", "words": {}}, indent=2),
            encoding="utf-8",
        )
        self.vocab = studio.load_vocab_bank(self.lang_dir, "japanese")
        self.grammar = studio.load_grammar_map(self.lang_dir, "japanese")
        self.manifest = studio.load_concept_manifest()

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def test_catalog_completeness_and_zero_spoiler_contrasts(self) -> None:
        cards, by_id, passages_meta = feed_engine.build_card_catalog(
            self.lang_dir, "japanese", self.vocab, self.grammar, self.manifest
        )
        sents = [c for c in cards if c["kind"] == "sentence"]
        words = [c for c in cards if c["kind"] == "word"]
        contrasts = [c for c in cards if c["kind"] == "contrast"]

        self.assertEqual(len(passages_meta), 3)
        self.assertEqual(len(sents), 60)
        self.assertGreater(len(words), 300)
        self.assertGreaterEqual(len(contrasts), 10)

        # Ensure bare particles were excluded from word cards
        self.assertNotIn("word:は", by_id)
        self.assertNotIn("word:。", by_id)

        # Ensure multi-context word has >= 2 examples
        multi = [w for w in words if len(w.get("examples", [])) >= 2]
        self.assertGreater(len(multi), 80)

        # Contrast cards pair two distinct sentences and keep zero-spoiler prompt
        for c in contrasts:
            a = c["item_a"]
            b = c["item_b"]
            self.assertNotEqual(f"{a['passage_id']}:{a['sentence_id']}", f"{b['passage_id']}:{b['sentence_id']}")
            self.assertNotIn(a["variation"], c["prompt"])
            self.assertNotIn(b["variation"], c["prompt"])

    def test_difficulty_curriculum_and_passage_filters(self) -> None:
        n5_batch = feed_engine.get_feed_batch(
            self.lang_dir, "japanese", self.vocab, self.grammar, self.manifest,
            filter_mode="sentence", level="N5", limit=40,
        )
        self.assertGreater(len(n5_batch["cards"]), 0)
        for c in n5_batch["cards"]:
            self.assertIn("N5", c["levels"])

        ch4_batch = feed_engine.get_feed_batch(
            self.lang_dir, "japanese", self.vocab, self.grammar, self.manifest,
            filter_mode="for_you", chapter="4", limit=20,
        )
        self.assertGreater(len(ch4_batch["cards"]), 0)
        for c in ch4_batch["cards"]:
            self.assertIn(4, c["chapters"])

        teiru_batch = feed_engine.get_feed_batch(
            self.lang_dir, "japanese", self.vocab, self.grammar, self.manifest,
            filter_mode="for_you", grammar_id="TK-4.5.1-teiru", limit=20,
        )
        self.assertGreater(len(teiru_batch["cards"]), 0)
        for c in teiru_batch["cards"]:
            self.assertIn("TK-4.5.1-teiru", c["grammar_ids"])

        p1_batch = feed_engine.get_feed_batch(
            self.lang_dir, "japanese", self.vocab, self.grammar, self.manifest,
            filter_mode="sentence", passage_id="01-rainy-bakery-cat", limit=30,
        )
        self.assertEqual(len(p1_batch["cards"]), 20)
        for c in p1_batch["cards"]:
            self.assertEqual(c["passage_id"], "01-rainy-bakery-cat")

    def test_sm2_hybrid_scheduling_and_anti_double_count(self) -> None:
        t0 = dt.datetime(2026, 12, 15, 10, 0, 0)
        cards, _, _ = feed_engine.build_card_catalog(
            self.lang_dir, "japanese", self.vocab, self.grammar, self.manifest
        )
        multi_word = next(c for c in cards if c["kind"] == "word" and len(c["examples"]) >= 2)
        wid = multi_word["card_id"]

        # 1. Dwell view -> seen_count = 1, interval = 4h, cursor advances
        r1 = feed_engine.record_feed_event(self.lang_dir, "japanese", wid, "view", now_dt=t0)
        self.assertEqual(r1["card_state"]["seen_count"], 1)
        self.assertEqual(r1["card_state"]["interval_hours"], 4.0)
        self.assertEqual(r1["card_state"]["context_cursor"], 1)
        self.assertIsNone(r1["requeue_after"])

        # 2. Rating same instance with already_viewed=True must NOT double-count seen_count
        r2 = feed_engine.record_feed_event(
            self.lang_dir, "japanese", wid, "good", already_viewed=True, now_dt=t0 + dt.timedelta(seconds=5)
        )
        self.assertEqual(r2["card_state"]["seen_count"], 1)
        self.assertEqual(r2["card_state"]["streak"], 1)
        self.assertEqual(r2["card_state"]["interval_hours"], 24.0)
        self.assertEqual(r2["word_state"]["status"], "learning")

        # 3. Second good -> 72h and word becomes familiar
        r3 = feed_engine.record_feed_event(
            self.lang_dir, "japanese", wid, "good", already_viewed=False, now_dt=t0 + dt.timedelta(days=1)
        )
        self.assertEqual(r3["card_state"]["seen_count"], 2)
        self.assertEqual(r3["card_state"]["streak"], 2)
        self.assertEqual(r3["card_state"]["interval_hours"], 72.0)
        self.assertEqual(r3["word_state"]["status"], "familiar")

        # 4. Again -> lapses=1, streak=0, requeue_after=4, status=learning
        r4 = feed_engine.record_feed_event(
            self.lang_dir, "japanese", wid, "again", already_viewed=False, now_dt=t0 + dt.timedelta(days=4)
        )
        self.assertEqual(r4["card_state"]["lapses"], 1)
        self.assertEqual(r4["card_state"]["streak"], 0)
        self.assertEqual(r4["card_state"]["interval_hours"], 0.05)
        self.assertEqual(r4["requeue_after"], 4)
        self.assertEqual(r4["word_state"]["status"], "learning")

        # 5. Easy -> >= 14d (336h) and word becomes known
        r5 = feed_engine.record_feed_event(
            self.lang_dir, "japanese", wid, "easy", already_viewed=False, now_dt=t0 + dt.timedelta(days=4, minutes=5)
        )
        self.assertGreaterEqual(r5["card_state"]["interval_hours"], 336.0)
        self.assertEqual(r5["word_state"]["status"], "known")

        # 6. Save toggle does not change seen_count
        r6 = feed_engine.record_feed_event(self.lang_dir, "japanese", wid, "save", now_dt=t0 + dt.timedelta(days=4, minutes=6))
        self.assertTrue(r6["card_state"]["saved"])
        self.assertEqual(r6["card_state"]["seen_count"], 4)

    def test_context_rotation_and_endless_refill(self) -> None:
        t0 = dt.datetime(2026, 12, 15, 12, 0, 0)
        cards, _, _ = feed_engine.build_card_catalog(
            self.lang_dir, "japanese", self.vocab, self.grammar, self.manifest
        )
        multi_word = next(c for c in cards if c["kind"] == "word" and len(c["examples"]) >= 2)
        wid = multi_word["card_id"]

        b0 = feed_engine.get_feed_batch(
            self.lang_dir, "japanese", self.vocab, self.grammar, self.manifest,
            filter_mode="word", limit=40, now_dt=t0,
        )
        # Check active_example_idx rotates after view and card resurfaces when due (after 4h)
        feed_engine.record_feed_event(self.lang_dir, "japanese", wid, "view", now_dt=t0)
        b1 = feed_engine.get_feed_batch(
            self.lang_dir, "japanese", self.vocab, self.grammar, self.manifest,
            filter_mode="word", limit=12, now_dt=t0 + dt.timedelta(hours=5),
        )
        card1 = next(c for c in b1["cards"] if c["card_id"] == wid)
        self.assertEqual(card1["active_example_idx"], 1 % len(card1["examples"]))
        self.assertTrue(card1["srs"]["is_due"])

        # Mark ALL sentence cards as seen and future-due; endless refill still returns early_review!
        sent_cards = [c for c in cards if c["kind"] == "sentence"]
        for sc in sent_cards:
            feed_engine.record_feed_event(self.lang_dir, "japanese", sc["card_id"], "easy", now_dt=t0)

        refill = feed_engine.get_feed_batch(
            self.lang_dir, "japanese", self.vocab, self.grammar, self.manifest,
            filter_mode="sentence", limit=12, now_dt=t0 + dt.timedelta(minutes=5),
        )
        self.assertEqual(len(refill["cards"]), 12)
        self.assertTrue(refill["meta"]["has_more"])
        self.assertTrue(all(c["srs"]["schedule_bucket"] == "early_review" for c in refill["cards"]))

    def test_for_you_interleaving_and_cross_store_sync(self) -> None:
        t0 = dt.datetime(2026, 12, 15, 14, 0, 0)
        batch = feed_engine.get_feed_batch(
            self.lang_dir, "japanese", self.vocab, self.grammar, self.manifest,
            filter_mode="for_you", limit=12, seed=42, now_dt=t0,
        )
        kinds = [c["kind"] for c in batch["cards"]]
        self.assertEqual(len(kinds), 12)
        self.assertIn("sentence", kinds)
        self.assertIn("word", kinds)
        self.assertIn("contrast", kinds)
        # Never 3 identical kinds in a row
        for i in range(len(kinds) - 2):
            self.assertFalse(kinds[i] == kinds[i + 1] == kinds[i + 2])

        # Record 'good' on a spotlighted sentence -> updates daily-log, vocab-bank, grammar-map, GRAMMAR_OUTLINE.md
        sent_with_spot = next(c for c in batch["cards"] if c["kind"] == "sentence" and c.get("spotlights"))
        gid = sent_with_spot["spotlights"][0]["grammar_id"]
        feed_engine.record_feed_event(self.lang_dir, "japanese", sent_with_spot["card_id"], "good", now_dt=t0)

        daily = json.loads((self.lang_dir / "data" / "daily-log.json").read_text(encoding="utf-8"))
        self.assertEqual(daily["totals"]["sentences"], 1)

        grammar_after = json.loads((self.lang_dir / "data" / "grammar-map.json").read_text(encoding="utf-8"))
        c_after = next(c for c in grammar_after["concepts"] if c["id"] == gid)
        self.assertGreaterEqual(c_after["exposure_count"], 1)
        outline_text = (self.lang_dir / "GRAMMAR_OUTLINE.md").read_text(encoding="utf-8")
        self.assertIn("Studio exposures)", outline_text)

    def test_http_endpoints_roundtrip(self) -> None:
        orig_studio_root = studio.LANG_ROOT
        orig_outline_root = studio.sync_grammar_outline.LANG_ROOT
        try:
            studio.LANG_ROOT = self.tmp_root
            studio.sync_grammar_outline.LANG_ROOT = self.tmp_root
            server = ThreadingHTTPServer(("127.0.0.1", 0), studio.LanguageStudioHandler)
            port = server.server_port
            t = threading.Thread(target=server.serve_forever, daemon=True)
            t.start()

            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/japanese/feed/batch?limit=6") as resp:
                    self.assertEqual(resp.status, 200)
                    batch = json.loads(resp.read().decode("utf-8"))
                self.assertEqual(len(batch["cards"]), 6)
                first_id = batch["cards"][0]["card_id"]

                req = urllib.request.Request(
                    f"http://127.0.0.1:{port}/api/japanese/feed/event",
                    data=json.dumps({"card_id": first_id, "action": "again"}).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urllib.request.urlopen(req) as resp:
                    self.assertEqual(resp.status, 200)
                    ev = json.loads(resp.read().decode("utf-8"))
                self.assertTrue(ev["ok"])
                self.assertEqual(ev["requeue_after"], 4)
                self.assertEqual(ev["card_state"]["seen_count"], 1)
                self.assertIn("feed_due", ev["stats"])

                bad_req = urllib.request.Request(
                    f"http://127.0.0.1:{port}/api/japanese/feed/event",
                    data=json.dumps({"card_id": first_id, "action": "bogus_action"}).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with self.assertRaises(urllib.error.HTTPError) as ctx:
                    urllib.request.urlopen(bad_req)
                self.assertEqual(ctx.exception.code, 400)
            finally:
                server.shutdown()
                server.server_close()
        finally:
            studio.LANG_ROOT = orig_studio_root
            studio.sync_grammar_outline.LANG_ROOT = orig_outline_root

    def test_kaishi_vocab_metadata_preserved_and_prioritized(self) -> None:
        shutil.copy2(LANG_ROOT / "japanese" / "data" / "vocab-bank.json", self.lang_dir / "data" / "vocab-bank.json")
        vocab = studio.load_vocab_bank(self.lang_dir, "japanese")
        cards, _, _ = feed_engine.build_card_catalog(
            self.lang_dir, "japanese", vocab, self.grammar, self.manifest
        )
        words = [c for c in cards if c["kind"] == "word"]
        self.assertGreater(len(words), 1000)

        struggled_ctx = next(
            (w for w in words if w.get("struggled") and w.get("examples") and "置く" == w["lemma"]),
            next(w for w in words if w.get("struggled") and w.get("examples")),
        )
        known_bare = next(
            w for w in words if w.get("vocab_status") == "known" and not w.get("examples") and not w.get("struggled")
        )

        # In For You, struggled contextual words rank ahead of already-known bare Anki words
        self.assertLess(
            feed_engine._fresh_priority(struggled_ctx, random.Random(1)),
            feed_engine._fresh_priority(known_bare, random.Random(1)),
        )
        t0 = dt.datetime(2026, 12, 15, 16, 0, 0)
        batch = feed_engine.get_feed_batch(
            self.lang_dir, "japanese", vocab, self.grammar, self.manifest,
            filter_mode="word", limit=40, now_dt=t0,
        )
        top_ids = {c["card_id"] for c in batch["cards"]}
        self.assertIn(struggled_ctx["card_id"], top_ids)
        self.assertNotIn(known_bare["card_id"], top_ids)

        # Recording a review preserves Kaishi Anki metadata on vocab-bank.json
        before_entry = dict(vocab["words"][struggled_ctx["lemma"]])
        feed_engine.record_feed_event(
            self.lang_dir, "japanese", struggled_ctx["card_id"], "good", now_dt=t0
        )
        vocab_after = studio.load_vocab_bank(self.lang_dir, "japanese")
        after_entry = vocab_after["words"][struggled_ctx["lemma"]]
        self.assertEqual(after_entry["anki_ivl"], before_entry["anki_ivl"])
        self.assertEqual(after_entry["anki_lapses"], before_entry["anki_lapses"])
        self.assertEqual(after_entry["anki_leech"], before_entry["anki_leech"])
        self.assertEqual(after_entry["struggled"], before_entry["struggled"])
        self.assertEqual(after_entry["source"], before_entry["source"])


if __name__ == "__main__":
    unittest.main()
