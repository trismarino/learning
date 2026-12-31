#!/usr/bin/env python3
"""Automated build, link integrity, subpath-safety, privacy, & math integrity tests for site/build.py."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path

SITE_DIR = Path(__file__).resolve().parent
if str(SITE_DIR) not in sys.path:
    sys.path.insert(0, str(SITE_DIR))

import build as site_build  # noqa: E402


class AttrCollector(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.refs: list[tuple[str, str]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        for k, v in attrs:
            if k in {"href", "src"} and v is not None:
                self.refs.append((k, v.strip()))


class TestBuildSite(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.tmp = tempfile.TemporaryDirectory()
        cls.out_dir = Path(cls.tmp.name) / "dist"
        cls.counts = site_build.build_site(cls.out_dir)

    @classmethod
    def tearDownClass(cls) -> None:
        cls.tmp.cleanup()

    def test_expected_bundle_and_counts(self) -> None:
        self.assertGreaterEqual(self.counts["feed_cards"], 1200)
        self.assertEqual(self.counts["passages"], 3)
        self.assertGreaterEqual(self.counts["math_sets"], 11)
        self.assertGreaterEqual(self.counts["math_visualizers"], 1)
        self.assertGreaterEqual(self.counts["docs"], 25)

        required_files = [
            ".nojekyll",
            "index.html",
            "manifest.webmanifest",
            "sw.js",
            "hub/hub.css",
            "hub/hub.js",
            "hub/sync.js",
            "hub/discover.json",
            "hub/icons/icon.svg",
            "language/index.html",
            "language/static-api.js",
            "language/api/languages.json",
            "language/api/japanese/feed-catalog.json",
            "language/api/japanese/labs.json",
            "language/api/japanese/drills.json",
            "language/api/japanese/study-path.json",
            "language/audio/japanese/01-rainy-bakery-cat/s01.mp3",
            "language/media/concepts/manifest.json",
            "language/media/concepts/rain.png",
            "language/media/concepts/place.svg",
            "math/index.html",
            "math/studio.html",
            "math/static-math-api.js",
            "math/api/sets.json",
            "math/vendor/katex/katex.min.js",
            "math/vendor/mathlive/mathlive.min.js",
            "math/visualizers/01-cantor-diagonal-explorer.html",
            "music/index.html",
            "music/visualizers/bouncy-bass-lab.html",
            "cooking/index.html",
            "creativity/index.html",
            "creativity/visualizers/fast-pass-quick-check.html",
            "docs/index.html",
            "docs/index.json",
            "docs/math-study/tracks/schroder-analysis/lessons/01-1-equivalence-and-infinity.html",
            "docs/math-study/bridges/01-pre-phase-1-bridge.html",
        ]
        for rel in required_files:
            self.assertTrue((self.out_dir / rel).is_file(), f"Missing built file: {rel}")

    def test_zero_broken_internal_links_and_strict_subpath_safety(self) -> None:
        html_files = sorted(self.out_dir.rglob("*.html"))
        self.assertGreater(len(html_files), 25)

        for html_file in html_files:
            content = html_file.read_text(encoding="utf-8")
            parser = AttrCollector()
            parser.feed(content)
            for attr, val in parser.refs:
                if not val or val.startswith(("http://", "https://", "mailto:", "data:", "blob:", "#")):
                    continue
                self.assertFalse(
                    val.startswith("/"),
                    f"Root-relative URL '{val}' found in {html_file.relative_to(self.out_dir)} ({attr})",
                )
                clean_target = val.split("#", 1)[0].split("?", 1)[0]
                if not clean_target:
                    continue
                resolved = (html_file.parent / clean_target).resolve()
                self.assertTrue(
                    resolved.exists(),
                    f"Broken link '{val}' in {html_file.relative_to(self.out_dir)} -> {resolved}",
                )

        manifest = json.loads((self.out_dir / "manifest.webmanifest").read_text(encoding="utf-8"))
        self.assertFalse(str(manifest.get("start_url", "")).startswith("/"))
        self.assertFalse(str(manifest.get("scope", "")).startswith("/"))
        for icon in manifest.get("icons", []):
            src = str(icon.get("src", ""))
            self.assertFalse(src.startswith("/"))
            self.assertTrue((self.out_dir / src).is_file())

    def test_privacy_exclusions_enforced(self) -> None:
        docs_dir = self.out_dir / "docs"
        all_doc_paths = [p.relative_to(docs_dir).as_posix() for p in docs_dir.rglob("*.html")]
        for rel in all_doc_paths:
            self.assertNotIn("LEARNER_PROFILE", rel)
            self.assertNotIn("SESSION_LOG", rel)
            self.assertNotIn("ANKI_IMPORT_REPORT", rel)
            self.assertNotIn("_TEMPLATE", rel)
            self.assertFalse(rel.startswith("math-study/submissions/"))
            self.assertFalse(rel.startswith("math-study/diagnostics/results/"))

    def test_rendered_math_preserves_latex_without_emphasis_mangling(self) -> None:
        lesson = (
            self.out_dir
            / "docs"
            / "math-study"
            / "tracks"
            / "schroder-analysis"
            / "lessons"
            / "01-1-equivalence-and-infinity.html"
        ).read_text(encoding="utf-8")
        self.assertIn("$$[x] = \\{ y \\in X : x \\sim y \\}.$$", lesson)
        self.assertIn("$f : X \\to Y$", lesson)
        self.assertIn("d_{k,k} \\neq 5", lesson)
        self.assertNotIn("<em>", lesson.split("$$")[1])

        bridge = (
            self.out_dir / "docs" / "math-study" / "bridges" / "01-pre-phase-1-bridge.html"
        ).read_text(encoding="utf-8")
        self.assertIn("\\begin{aligned}", bridge)
        self.assertIn("&lt;", bridge)  # HTML-escaped '<' inside math so KaTeX reads it intact

    def test_subject_portals_organized_around_units_and_tracks(self) -> None:
        math_units = (self.out_dir / "math" / "index.html").read_text(encoding="utf-8")
        self.assertIn("Pass 1 · Fast-Pass Reading Arc", math_units)
        for fp_id in (
            "fp-01-phase-1-foundations",
            "fp-02-phase-2-sequences-series",
            "fp-03-phase-3-continuity-calculus",
            "fp-04-phase-4-integration-series",
            "fp-05-phase-5-metric-topology",
            "fp-06-phase-6-multivariable",
            "fp-07-phase-7-forms-stokes",
            "fp-08-phase-8-measure-functional",
        ):
            self.assertIn(f"studio.html?set={fp_id}", math_units)
        self.assertIn("Unit 0", math_units)
        self.assertIn("Phase 1", math_units)
        self.assertIn("Phase 8", math_units)
        self.assertIn("studio.html?set=02-module-1-1-equivalence-infinity", math_units)
        self.assertIn('data-math-set-id="02-module-1-1-equivalence-infinity"', math_units)
        self.assertIn("Proof Toolbox", math_units)

        math_studio = (self.out_dir / "math" / "studio.html").read_text(encoding="utf-8")
        self.assertIn("← Math Units", math_studio)
        self.assertIn('href="index.html"', math_studio)
        self.assertIn('id="setSelect"', math_studio)

        music_units = (self.out_dir / "music" / "index.html").read_text(encoding="utf-8")
        self.assertIn("Stage 1", music_units)
        self.assertIn("Stage 5", music_units)
        self.assertIn("01-bouncy-90s-electronic-bass.html", music_units)
        self.assertIn("visualizers/bouncy-bass-lab.html", music_units)

        cooking_units = (self.out_dir / "cooking" / "index.html").read_text(encoding="utf-8")
        self.assertIn("Unit 0", cooking_units)
        self.assertIn("Savory Food", cooking_units)
        self.assertIn("Baking: Bread &amp; Pastries", cooking_units)
        self.assertIn("Drinks: Coffee &amp; Tea", cooking_units)

        creativity_portal = (self.out_dir / "creativity" / "index.html").read_text(encoding="utf-8")
        self.assertIn("Pass 1 · Fast-Pass Overview Arc", creativity_portal)
        for fp_id in ("fp-01", "fp-02", "fp-03", "fp-04", "fp-05", "fp-06", "fp-07"):
            self.assertIn(f"visualizers/fast-pass-quick-check.html#{fp_id}", creativity_portal)
        self.assertIn("01-axes-and-periodic-tables.html", creativity_portal)

        home = (self.out_dir / "index.html").read_text(encoding="utf-8")
        self.assertIn("Open Math Units", home)
        self.assertIn("math/studio.html", home)
        self.assertIn("Open Music Units", home)
        self.assertIn("Open Cooking Tracks", home)
        self.assertIn("Open Creativity", home)

    def test_airy_step_by_step_lesson_reader(self) -> None:
        math_lesson = (
            self.out_dir
            / "docs"
            / "math-study"
            / "tracks"
            / "schroder-analysis"
            / "lessons"
            / "01-1-equivalence-and-infinity.html"
        ).read_text(encoding="utf-8")
        self.assertIn('class="doc-reading-bar"', math_lesson)
        self.assertIn('data-default-mode="step"', math_lesson)
        self.assertIn('id="docSectionSelect"', math_lesson)
        self.assertIn('id="docPager"', math_lesson)
        self.assertIn("Math Units", math_lesson)
        self.assertGreaterEqual(math_lesson.count('class="doc-section'), 4)

        music_lesson = (
            self.out_dir
            / "docs"
            / "music-study"
            / "sound-design"
            / "lessons"
            / "01-bouncy-90s-electronic-bass.html"
        ).read_text(encoding="utf-8")
        self.assertIn('class="doc-reading-bar"', music_lesson)
        self.assertIn('data-default-mode="step"', music_lesson)
        self.assertIn('id="docSectionSelect"', music_lesson)
        self.assertIn("Music Units", music_lesson)
        self.assertGreaterEqual(music_lesson.count('class="doc-section'), 5)

    def test_discover_feed_and_theme_parity(self) -> None:
        import json
        from urllib.parse import urlsplit

        discover = json.loads((self.out_dir / "hub" / "discover.json").read_text(encoding="utf-8"))
        cards = discover.get("cards", [])
        ready_cards = [c for c in cards if c.get("status") == "ready"]
        self.assertGreaterEqual(len(ready_cards), 15)

        domains = {c.get("domain") for c in ready_cards}
        for expected_domain in ("Languages", "Math", "Music", "Cooking", "Creativity", "Cross-Domain"):
            self.assertIn(expected_domain, domains)

        for card in cards:
            for key in ("href", "secondary_href"):
                target = card.get(key)
                if not target:
                    continue
                self.assertFalse(target.startswith("/"), f"Root-relative URL in discover card: {target}")
                target_path = urlsplit(target).path
                self.assertTrue(
                    (self.out_dir / target_path).exists(),
                    f"Discover card {card.get('id')} target missing in dist/: {target}",
                )

        index_html = (self.out_dir / "index.html").read_text(encoding="utf-8")
        self.assertNotIn('data-hub-nav="discover"', index_html)
        self.assertIn('<button type="button" class="hub-view-tab is-active" data-hub-home-tab="feed"', index_html)
        self.assertIn('<section id="hubDiscoverPanel" class="hub-discover-panel"', index_html)
        self.assertIn('<div id="hubSubjectsPanel" class="hidden" hidden>', index_html)
        self.assertIn('id="hubDiscoverStream"', index_html)

        hub_css = (self.out_dir / "hub" / "hub.css").read_text(encoding="utf-8")
        self.assertIn(".hub-page .hidden", hub_css)

        lang_app = (self.out_dir / "language" / "app.js").read_text(encoding="utf-8")
        self.assertIn("prefers-color-scheme: dark", lang_app)
        self.assertIn("LearningSync", lang_app)
        self.assertNotIn('localStorage.getItem(THEME_KEY) || "light"', lang_app)

    def test_ruby_and_inline_svg_rendering(self) -> None:
        import md_render

        sample = (
            "# Title\n\n"
            "<ruby>試験<rt>しけん</rt></ruby>と<ruby>危険<script>alert(1)</script><rt>きけん</rt></ruby>\n\n"
            "<script>bad()</script>\n\n"
            "<svg viewBox=\"0 0 10 10\">\n"
            "  <circle cx=\"5\" cy=\"5\" r=\"4\" />\n"
            "</svg>\n"
        )
        _, rendered = md_render.render_markdown(sample)
        self.assertIn("<ruby>試験<rt>しけん</rt></ruby>", rendered)
        self.assertIn("&lt;script&gt;alert(1)&lt;/script&gt;", rendered)
        self.assertIn("&lt;script&gt;bad()&lt;/script&gt;", rendered)
        self.assertIn('<figure class="hub-svg-diagram">\n<svg viewBox="0 0 10 10">', rendered)
        self.assertIn("</svg>\n</figure>", rendered)

        excerpt = md_render.extract_excerpt("<svg viewBox=\"0 0 10 10\">\n<text>skip</text>\n</svg>\n\nReal intro text.")
        self.assertEqual(excerpt, "Real intro text.")

        math_lesson = (
            self.out_dir
            / "docs"
            / "math-study"
            / "tracks"
            / "schroder-analysis"
            / "lessons"
            / "01-1-equivalence-and-infinity.html"
        ).read_text(encoding="utf-8")
        self.assertIn('<figure class="hub-svg-diagram">', math_lesson)
        self.assertIn("<svg", math_lesson)
        self.assertIn("Lesson Recall", math_lesson)

    def test_fast_pass_briefings_step_mode_and_svgs(self) -> None:
        expected_docs = [
            "00-full-arc-map.html",
            "01-phase-1-foundations-and-completeness.html",
            "02-phase-2-sequences-and-series.html",
            "03-phase-3-continuity-and-1d-calculus.html",
            "04-phase-4-integration-and-function-series.html",
            "05-phase-5-metric-and-topological-spaces.html",
            "06-phase-6-multivariable-calculus.html",
            "07-phase-7-multivariable-integration-and-forms.html",
            "08-phase-8-measure-lebesgue-and-functional-analysis.html",
            "09-quests-abd-bridge.html",
        ]
        fp_dir = self.out_dir / "docs" / "math-study" / "tracks" / "schroder-analysis" / "fast-pass"
        for name in expected_docs:
            page = (fp_dir / name).read_text(encoding="utf-8")
            self.assertIn('data-default-mode="step"', page, f"{name} missing step mode default")
            self.assertIn('<figure class="hub-svg-diagram">', page, f"{name} missing inline SVG figure")
            self.assertIn("<svg", page, f"{name} missing <svg>")
            self.assertIn("Lesson Recall", page, f"{name} missing Lesson Recall block")

    def test_creativity_fast_pass_briefings_step_mode_and_svgs(self) -> None:
        expected_docs = [
            "00-full-arc-map.html",
            "01-foundations-conceptual-spaces.html",
            "02-space-mapping-and-periodic-gaps.html",
            "03-atomic-modification-operators.html",
            "04-synthesis-blending-and-analogy.html",
            "05-generalization-lifting-and-algebra.html",
            "06-rule-breaking-and-perspective-shifts.html",
            "07-human-ai-co-creation-and-anti-collapse.html",
            "08-pass-2-studio-bridge.html",
        ]
        fp_dir = self.out_dir / "docs" / "creativity-study" / "fast-pass"
        for name in expected_docs:
            page = (fp_dir / name).read_text(encoding="utf-8")
            self.assertIn('data-default-mode="step"', page, f"{name} missing step mode default")
            self.assertIn('<figure class="hub-svg-diagram">', page, f"{name} missing inline SVG figure")
            self.assertIn("<svg", page, f"{name} missing <svg>")
            self.assertIn("Lesson Recall", page, f"{name} missing Lesson Recall block")


if __name__ == "__main__":
    unittest.main()
