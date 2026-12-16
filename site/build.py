#!/usr/bin/env python3
"""Build the unified static Learning Hub (dist/) for GitHub Pages & multi-device PWA use."""

from __future__ import annotations

import argparse
import html
import importlib.util
import json
import os
import posixpath
import shutil
import sys
from pathlib import Path
from typing import Any

SITE_DIR = Path(__file__).resolve().parent
REPO_ROOT = SITE_DIR.parent

if str(SITE_DIR) not in sys.path:
    sys.path.insert(0, str(SITE_DIR))

import md_render  # noqa: E402

LANG_SCRIPTS_DIR = REPO_ROOT / "language-study" / "scripts"
MATH_SCRIPTS_DIR = REPO_ROOT / "math-study" / "scripts"

EXCLUDED_TOP_DIRS = {
    ".git",
    ".github",
    ".agents",
    "dist",
    "site",
    "node_modules",
    "browser_evidence",
    "scratch",
}
EXCLUDED_FILENAMES = {"SESSION_LOG.md", "ANKI_IMPORT_REPORT.md", "_TEMPLATE.md"}
EXCLUDED_REL_PATHS = {"LEARNER_PROFILE.md"}
EXCLUDED_REL_PREFIXES = (
    "math-study/submissions/",
    "math-study/diagnostics/results/",
)

VISUALIZER_DEST_MAP = {
    "math-study/tracks/schroder-analysis/visualizers/01-cantor-diagonal-explorer.html": "math/visualizers/01-cantor-diagonal-explorer.html",
    "music-study/sound-design/visualizers/bouncy-bass-lab.html": "music/visualizers/bouncy-bass-lab.html",
}

DOMAIN_META = {
    "language-study": {"label": "Languages", "badge": "Japanese · Study Path & Feed"},
    "math-study": {"label": "Math", "badge": "Real Analysis & Practice Studio"},
    "music-study": {"label": "Music", "badge": "Synthesis & Sound Design"},
    "cooking-study": {"label": "Cooking", "badge": "Flavor, Heat & Baking"},
}


def load_module(name: str, path: Path, prepend_sys_path: Path | None = None):
    if prepend_sys_path is not None and str(prepend_sys_path) not in sys.path:
        sys.path.insert(0, str(prepend_sys_path))
    spec = importlib.util.spec_from_file_location(name, str(path))
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Could not load module spec from {path}")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")


def write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def rel_href(from_file_posix: str, to_file_posix: str) -> str:
    """Compute a strictly relative POSIX href from one file inside dist/ to another."""
    from_dir = posixpath.dirname(from_file_posix) or "."
    rel = posixpath.relpath(to_file_posix, start=from_dir)
    return rel


def build_hub_strip(from_file_posix: str, active_nav: str, *, show_theme_btn: bool = False) -> str:
    def link_to(target_posix: str, nav_id: str, label: str) -> str:
        href = html.escape(rel_href(from_file_posix, target_posix))
        cls = "hub-nav-link active" if active_nav == nav_id else "hub-nav-link"
        return f'<a class="{cls}" href="{href}">{html.escape(label)}</a>'

    home_href = html.escape(rel_href(from_file_posix, "index.html"))
    theme_btn = (
        '<button id="hubPageThemeBtn" type="button" class="hub-mini-btn" title="Toggle light/dark theme">Theme</button>'
        if show_theme_btn
        else ""
    )
    return (
        f'<nav class="hub-strip" data-hub-root="{html.escape(posixpath.relpath(".", start=posixpath.dirname(from_file_posix) or "."))}" aria-label="Learning Hub Switcher">\n'
        '  <div class="hub-strip-inner">\n'
        f'    <a class="hub-strip-brand" href="{home_href}"><span class="hub-strip-logo">学</span><span>Learning Hub</span></a>\n'
        '    <div class="hub-strip-links">\n'
        f'      {link_to("index.html", "hub", "Hub")}\n'
        f'      {link_to("language/index.html", "language", "Languages")}\n'
        f'      {link_to("math/index.html", "math", "Math")}\n'
        f'      {link_to("music/index.html", "music", "Music")}\n'
        f'      {link_to("cooking/index.html", "cooking", "Cooking")}\n'
        f'      {link_to("docs/index.html", "library", "Library")}\n'
        "    </div>\n"
        '    <div class="hub-strip-actions">\n'
        f"      {theme_btn}\n"
        '      <button id="hubSyncPill" type="button" class="hub-sync-pill" data-sync-state="local" title="Progress backup & cross-device GitHub Gist sync"><span class="hub-sync-dot"></span><span class="hub-sync-label">Local Save</span></button>\n'
        "    </div>\n"
        "  </div>\n"
        "</nav>"
    )


def discover_curated_markdown() -> list[Path]:
    """Return sorted relative Paths (to REPO_ROOT) of publishable Markdown docs."""
    results: list[Path] = []
    for root, dirs, files in os.walk(REPO_ROOT):
        rel_dir = Path(root).relative_to(REPO_ROOT).as_posix()
        # Filter excluded directories in-place
        pruned: list[str] = []
        for d in sorted(dirs):
            if d.startswith(".") or d in EXCLUDED_TOP_DIRS:
                continue
            cand = f"{rel_dir}/{d}" if rel_dir != "." else d
            if any((cand + "/").startswith(pref) for pref in EXCLUDED_REL_PREFIXES):
                continue
            pruned.append(d)
        dirs[:] = pruned

        for fname in sorted(files):
            if not fname.lower().endswith(".md"):
                continue
            if fname in EXCLUDED_FILENAMES:
                continue
            rel_path = (Path(root) / fname).relative_to(REPO_ROOT)
            rel_posix = rel_path.as_posix()
            if rel_posix in EXCLUDED_REL_PATHS:
                continue
            if any(rel_posix.startswith(pref) for pref in EXCLUDED_REL_PREFIXES):
                continue
            results.append(rel_path)
    return sorted(results, key=lambda p: p.as_posix())


def domain_for_rel(rel_posix: str) -> str:
    top = rel_posix.split("/", 1)[0]
    if top in DOMAIN_META:
        return DOMAIN_META[top]["label"]
    return "System"


def export_language_studio(out_dir: Path) -> dict[str, int]:
    """Export Language Studio static site + JSON API + MP3/SVG media into dist/language/."""
    lang_out = out_dir / "language"
    lang_out.mkdir(parents=True, exist_ok=True)

    # Load language backend modules cleanly
    sync_mod = load_module("lang_sync_outline", LANG_SCRIPTS_DIR / "sync_grammar_outline.py", LANG_SCRIPTS_DIR)
    feed_mod = load_module("lang_feed_engine", LANG_SCRIPTS_DIR / "feed_engine.py", LANG_SCRIPTS_DIR)
    lang_studio = load_module("lang_studio_backend", LANG_SCRIPTS_DIR / "studio.py", LANG_SCRIPTS_DIR)

    langs: list[dict[str, Any]] = []
    for lang in lang_studio.discover_languages():
        ldir = lang_studio.get_lang_dir(lang)
        if ldir is None:
            continue
        st = lang_studio.compute_stats(ldir, lang)
        st["label"] = lang_studio.LANGUAGE_LABELS.get(lang, lang.title())
        st["passage_count"] = len(lang_studio.list_passages(ldir, lang))
        langs.append(st)
    write_json(lang_out / "api" / "languages.json", {"languages": langs})

    manifest = lang_studio.load_concept_manifest()
    total_feed_cards = 0
    total_passages = 0

    for item in langs:
        lang = item["language"]
        ldir = lang_studio.get_lang_dir(lang)
        if ldir is None:
            continue
        api_dir = lang_out / "api" / lang
        passages_list = lang_studio.list_passages(ldir, lang)
        # Clear local completion counts from static baseline (localStorage tracks completions per browser)
        clean_passages_meta = [{**p, "completions": 0} for p in passages_list]
        write_json(api_dir / "passages.json", {"language": lang, "passages": clean_passages_meta})
        total_passages += len(clean_passages_meta)

        vocab = lang_studio.load_vocab_bank(ldir, lang)
        grammar = lang_studio.load_grammar_map(ldir, lang)
        daily = lang_studio.load_daily_log(ldir, lang)
        study_path_raw = lang_studio.load_study_path(ldir, lang)
        study_state_ro = lang_studio.load_study_state(ldir, lang, create=False)
        drills_raw = lang_studio.load_drills(ldir, lang)

        write_json(api_dir / "grammar.json", grammar)
        write_json(api_dir / "vocab.json", {**vocab, "concept_manifest": manifest})
        write_json(api_dir / "daily-log.json", daily)
        write_json(
            api_dir / "study-path.json",
            {
                "ok": True,
                "language": lang,
                "study_path": study_path_raw,
                "study_state": study_state_ro,
                "stats": item,
            },
        )
        all_drills = [d for d in drills_raw.get("drills", []) if isinstance(d, dict)]
        write_json(
            api_dir / "drills.json",
            {
                "ok": True,
                "language": lang,
                "drills": all_drills,
                "total": len(all_drills),
                "drill_srs": study_state_ro.get("drill_srs", {}),
                "cursor": study_state_ro.get("cursor", {}),
            },
        )

        # Individual passages
        p_out_dir = api_dir / "passages"
        for pmeta in passages_list:
            pid = pmeta["id"]
            pdata = lang_studio.load_passage(ldir, pid)
            if pdata is not None:
                write_json(p_out_dir / f"{pid}.json", {"passage": pdata})

        # Labs map for every concept in grammar-map.json
        labs_map: dict[str, Any] = {}
        for c in grammar.get("concepts", []):
            if isinstance(c, dict) and isinstance(c.get("id"), str) and c["id"]:
                payload = lang_studio.get_lab_payload(ldir, lang, c["id"])
                if payload is not None:
                    labs_map[c["id"]] = payload
        write_json(api_dir / "labs.json", labs_map)

        # Feed card catalog & facets
        cards, _, pmeta_feed = feed_mod.build_card_catalog(ldir, lang, vocab, grammar, manifest)
        facets = feed_mod.build_facets(cards, grammar, pmeta_feed)
        write_json(
            api_dir / "feed-catalog.json",
            {
                "cards": cards,
                "facets": facets,
                "passages_meta": pmeta_feed,
                "concept_manifest": manifest,
            },
        )
        total_feed_cards += len(cards)

        # Audio assets for this language (tracks, labs, drills, passages/*/audio)
        audio_dest = lang_out / "audio" / lang
        audio_src = ldir / "audio"
        if audio_src.is_dir():
            for src_file in audio_src.rglob("*"):
                if not src_file.is_file() or any(part.startswith(".") for part in src_file.relative_to(audio_src).parts):
                    continue
                rel = src_file.relative_to(audio_src)
                dest_file = audio_dest / rel
                dest_file.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(src_file, dest_file)

        passages_dir = ldir / "passages"
        if passages_dir.is_dir():
            for p_audio in passages_dir.glob("*/audio/*"):
                if not p_audio.is_file() or p_audio.name.startswith("."):
                    continue
                pid = p_audio.parent.parent.name
                dest_file = audio_dest / pid / p_audio.name
                dest_file.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(p_audio, dest_file)

    # Shared concept media (SVGs + manifest.json)
    media_src = REPO_ROOT / "language-study" / "media" / "concepts"
    media_dest = lang_out / "media" / "concepts"
    if media_src.is_dir():
        for src_file in media_src.rglob("*"):
            if not src_file.is_file() or any(part.startswith(".") for part in src_file.relative_to(media_src).parts):
                continue
            rel = src_file.relative_to(media_src)
            dest = media_dest / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src_file, dest)

    # Copy studio frontend files
    studio_src = REPO_ROOT / "language-study" / "studio"
    for fname in ("styles.css", "diagrams.js", "app.js", "study-path.js", "labs.js", "practice.js", "feed.js"):
        shutil.copy2(studio_src / fname, lang_out / fname)
    shutil.copy2(SITE_DIR / "adapters" / "language-static-api.js", lang_out / "static-api.js")

    # Patch language/index.html with Hub strip, manifest, sync.js, hub.js, and static-api.js
    raw_html = (studio_src / "index.html").read_text(encoding="utf-8")
    head_inject = (
        '  <link rel="manifest" href="../manifest.webmanifest" />\n'
        '  <link rel="stylesheet" href="../hub/hub.css" />\n'
        '  <link rel="stylesheet" href="styles.css" />\n'
        '  <script defer src="../hub/sync.js"></script>\n'
        '  <script defer src="../hub/hub.js"></script>\n'
        '  <script defer src="static-api.js"></script>'
    )
    patched = raw_html.replace('  <link rel="stylesheet" href="styles.css" />', head_inject, 1)
    hub_strip = build_hub_strip("language/index.html", "language", show_theme_btn=False)
    patched = patched.replace("<body>", f"<body>\n{hub_strip}", 1)
    write_text(lang_out / "index.html", patched)

    return {"feed_cards": total_feed_cards, "passages": total_passages}


def export_math_studio(out_dir: Path) -> dict[str, int]:
    """Export Math Practice Studio, bundled KaTeX + MathLive runtime, and visualizers."""
    math_out = out_dir / "math"
    math_out.mkdir(parents=True, exist_ok=True)

    math_studio = load_module("math_studio_backend", MATH_SCRIPTS_DIR / "studio.py")
    sets_list = math_studio.list_sets()
    write_json(math_out / "api" / "sets.json", {"sets": sets_list})
    for s in sets_list:
        sid = s["id"]
        sdata = math_studio.load_set(sid)
        if sdata is not None:
            write_json(math_out / "api" / "sets" / f"{sid}.json", sdata)

    # Vendor KaTeX + minimal MathLive runtime assets
    katex_src = REPO_ROOT / "math-study" / "studio" / "node_modules" / "katex" / "dist"
    mathlive_src = REPO_ROOT / "math-study" / "studio" / "node_modules" / "mathlive"
    if not katex_src.is_dir() or not mathlive_src.is_dir():
        raise RuntimeError(
            "KaTeX/MathLive node_modules missing in math-study/studio/. Run: npm ci --prefix math-study/studio"
        )
    shutil.copytree(katex_src, math_out / "vendor" / "katex", dirs_exist_ok=True)

    ml_dest = math_out / "vendor" / "mathlive"
    ml_dest.mkdir(parents=True, exist_ok=True)
    for fname in ("mathlive.min.js", "mathlive-static.css", "mathlive-fonts.css"):
        fpath = mathlive_src / fname
        if fpath.is_file():
            shutil.copy2(fpath, ml_dest / fname)
    for dname in ("fonts", "sounds"):
        dpath = mathlive_src / dname
        if dpath.is_dir():
            shutil.copytree(dpath, ml_dest / dname, dirs_exist_ok=True)

    # Copy visualizers & inject non-intrusive Hub nav strip
    vis_src_dir = REPO_ROOT / "math-study" / "tracks" / "schroder-analysis" / "visualizers"
    vis_out_dir = math_out / "visualizers"
    vis_out_dir.mkdir(parents=True, exist_ok=True)
    vis_count = 0
    for html_file in sorted(vis_src_dir.glob("*.html")):
        raw_v = html_file.read_text(encoding="utf-8")
        strip = (
            '<div style="background:#111827;color:#e5e7eb;padding:7px 14px;font-family:system-ui,sans-serif;font-size:13px;display:flex;gap:14px;align-items:center;border-bottom:1px solid #374151;">'
            '<a href="../../index.html" style="color:#93c5fd;text-decoration:none;font-weight:700;">学 Learning Hub</a>'
            '<a href="../index.html" style="color:#d1d5db;text-decoration:none;">← Math Practice Studio</a>'
            '<a href="../../docs/index.html" style="color:#d1d5db;text-decoration:none;">Docs Library</a>'
            "</div>"
        )
        if "<body>" in raw_v:
            raw_v = raw_v.replace("<body>", f"<body>\n{strip}", 1)
        write_text(vis_out_dir / html_file.name, raw_v)
        vis_count += 1

    # Copy Math Studio frontend + static adapter
    m_studio_src = REPO_ROOT / "math-study" / "studio"
    shutil.copy2(m_studio_src / "styles.css", math_out / "styles.css")
    shutil.copy2(m_studio_src / "app.js", math_out / "app.js")
    shutil.copy2(SITE_DIR / "adapters" / "math-static-api.js", math_out / "static-math-api.js")

    raw_html = (m_studio_src / "index.html").read_text(encoding="utf-8")
    css_inject = (
        '  <link rel="manifest" href="../manifest.webmanifest" />\n'
        '  <link rel="stylesheet" href="../hub/hub.css" />\n'
        '  <link rel="stylesheet" href="vendor/katex/katex.min.css" />'
    )
    js_inject = (
        '  <script defer src="../hub/sync.js"></script>\n'
        '  <script defer src="../hub/hub.js"></script>\n'
        '  <script defer src="static-math-api.js"></script>\n'
        '  <script defer src="app.js"></script>'
    )
    patched = raw_html.replace('  <link rel="stylesheet" href="vendor/katex/katex.min.css" />', css_inject, 1)
    patched = patched.replace('  <script defer src="app.js"></script>', js_inject, 1)
    hub_strip = build_hub_strip("math/index.html", "math", show_theme_btn=False)
    patched = patched.replace("<body>", f"<body>\n{hub_strip}", 1)
    write_text(math_out / "index.html", patched)

    return {"math_sets": len(sets_list), "math_visualizers": vis_count}


def export_music_and_cooking_portals(out_dir: Path, docs_records: list[dict[str, str]]) -> None:
    """Copy music visualizer and generate dedicated Music & Cooking domain portals."""
    # Copy Bouncy Bass Lab
    bass_src = REPO_ROOT / "music-study" / "sound-design" / "visualizers" / "bouncy-bass-lab.html"
    bass_dest = out_dir / "music" / "visualizers" / "bouncy-bass-lab.html"
    bass_dest.parent.mkdir(parents=True, exist_ok=True)
    raw_b = bass_src.read_text(encoding="utf-8")
    strip_b = (
        '<div style="background:#111827;color:#e5e7eb;padding:7px 14px;font-family:system-ui,sans-serif;font-size:13px;display:flex;gap:14px;align-items:center;border-bottom:1px solid #374151;">'
        '<a href="../../index.html" style="color:#93c5fd;text-decoration:none;font-weight:700;">学 Learning Hub</a>'
        '<a href="../index.html" style="color:#d1d5db;text-decoration:none;">← Music Study Portal</a>'
        '<a href="../../docs/music-study/sound-design/lessons/01-bouncy-90s-electronic-bass.html" style="color:#d1d5db;text-decoration:none;">Read Lesson 1</a>'
        "</div>"
    )
    if "<body>" in raw_b:
        raw_b = raw_b.replace("<body>", f"<body>\n{strip_b}", 1)
    write_text(bass_dest, raw_b)

    def doc_cards_html(prefix: str, from_posix: str) -> str:
        matching = [d for d in docs_records if d["rel_path"].startswith(prefix)]
        out: list[str] = []
        for d in matching:
            href = html.escape(rel_href(from_posix, f"docs/{d['html_rel']}"))
            out.append(
                f'<a class="hub-doc-link-card" href="{href}">'
                f'<span class="hub-doc-meta">{html.escape(d["rel_path"])}</span>'
                f'<span class="hub-doc-title">{html.escape(d["title"])}</span>'
                f'<span class="hub-doc-excerpt">{html.escape(d["excerpt"])}</span>'
                "</a>"
            )
        return "\n".join(out)

    # Music Portal
    music_posix = "music/index.html"
    music_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Music Study · Learning Hub</title>
  <link rel="icon" href="../hub/icons/icon.svg" type="image/svg+xml" />
  <link rel="manifest" href="../manifest.webmanifest" />
  <link rel="stylesheet" href="../hub/hub.css" />
  <script defer src="../hub/sync.js"></script>
  <script defer src="../hub/hub.js"></script>
</head>
<body class="hub-page">
{build_hub_strip(music_posix, "music", show_theme_btn=True)}
<main class="hub-container">
  <section class="hub-hero">
    <h1>Music Production &amp; Sound Design</h1>
    <p>Interactive Web Audio synth explorer paired with synthesis mental models and Lesson 1 (Bouncy 90s Electronic Bass).</p>
    <div class="hub-hero-actions">
      <a class="hub-btn primary" href="visualizers/bouncy-bass-lab.html">Open Bouncy Bass Interactive Lab ↗</a>
      <a class="hub-btn" href="../docs/music-study/sound-design/lessons/01-bouncy-90s-electronic-bass.html">Lesson 1: Bouncy 90s Bass</a>
      <a class="hub-btn" href="../docs/music-study/foundations/SYNTHESIS_MENTAL_MODEL.html">Synthesis Mental Model</a>
    </div>
  </section>
  <h2 style="margin:0 0 12px;">Music Guides &amp; Lessons</h2>
  <div class="hub-list-grid">
    {doc_cards_html("music-study/", music_posix)}
  </div>
</main>
</body>
</html>
"""
    write_text(out_dir / music_posix, music_html)

    # Cooking Portal
    cooking_posix = "cooking/index.html"
    cooking_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Cooking Study · Learning Hub</title>
  <link rel="icon" href="../hub/icons/icon.svg" type="image/svg+xml" />
  <link rel="manifest" href="../manifest.webmanifest" />
  <link rel="stylesheet" href="../hub/hub.css" />
  <script defer src="../hub/sync.js"></script>
  <script defer src="../hub/hub.js"></script>
</head>
<body class="hub-page">
{build_hub_strip(cooking_posix, "cooking", show_theme_btn=True)}
<main class="hub-container">
  <section class="hub-hero">
    <h1>Culinary Science, Baking &amp; Craft</h1>
    <p>Flavor &amp; sensory chemistry, heat &amp; extraction physics, technique toolboxes, and recipes organized across Food, Baking, and Drinks.</p>
    <div class="hub-hero-actions">
      <a class="hub-btn primary" href="../docs/cooking-study/foundations/FLAVOR_AND_SENSORY.html">Flavor &amp; Sensory</a>
      <a class="hub-btn" href="../docs/cooking-study/foundations/HEAT_EXTRACTION_SCIENCE.html">Heat &amp; Extraction Science</a>
      <a class="hub-btn" href="../docs/cooking-study/foundations/TECHNIQUE_TOOLBOX.html">Technique Toolbox</a>
    </div>
  </section>
  <h2 style="margin:0 0 12px;">Cooking Guides &amp; Tracks</h2>
  <div class="hub-list-grid">
    {doc_cards_html("cooking-study/", cooking_posix)}
  </div>
</main>
</body>
</html>
"""
    write_text(out_dir / cooking_posix, cooking_html)


def render_curated_docs(out_dir: Path) -> list[dict[str, str]]:
    """Render all non-excluded Markdown docs into dist/docs/ with KaTeX math support."""
    md_files = discover_curated_markdown()
    included_set = {p.as_posix() for p in md_files}
    docs_records: list[dict[str, str]] = []

    for rel_path in md_files:
        rel_posix = rel_path.as_posix()
        html_rel = rel_path.with_suffix(".html").as_posix()
        out_posix = f"docs/{html_rel}"
        out_file = out_dir / out_posix
        md_text = (REPO_ROOT / rel_path).read_text(encoding="utf-8")

        def rewrite_link(raw_href: str) -> str | None:
            if raw_href.startswith(("http://", "https://", "mailto:")):
                return raw_href
            if raw_href.startswith("#"):
                return raw_href

            if "#" in raw_href:
                target_part, frag = raw_href.split("#", 1)
                frag_sfx = f"#{frag}"
            else:
                target_part, frag_sfx = raw_href, ""

            clean_part = target_part.rstrip("/")
            joined = posixpath.normpath(posixpath.join(rel_path.parent.as_posix(), clean_part))
            if joined.startswith(".."):
                return None

            if joined in VISUALIZER_DEST_MAP:
                return rel_href(out_posix, VISUALIZER_DEST_MAP[joined]) + frag_sfx
            if joined in ("language-study/studio", "language-study/studio/index.html"):
                return rel_href(out_posix, "language/index.html") + frag_sfx
            if joined in ("math-study/studio", "math-study/studio/index.html"):
                return rel_href(out_posix, "math/index.html") + frag_sfx
            if joined in included_set:
                target_html = f"docs/{Path(joined).with_suffix('.html').as_posix()}"
                return rel_href(out_posix, target_html) + frag_sfx
            readme_cand = f"{joined}/README.md" if joined != "." else "README.md"
            if readme_cand in included_set:
                target_html = f"docs/{Path(readme_cand).with_suffix('.html').as_posix()}"
                return rel_href(out_posix, target_html) + frag_sfx
            return None

        inferred_title, body_html = md_render.render_markdown(md_text, link_rewriter=rewrite_link)
        title = inferred_title or rel_path.stem.replace("-", " ").replace("_", " ").title()
        domain = domain_for_rel(rel_posix)
        excerpt = md_render.extract_excerpt(md_text)

        top_dir = rel_posix.split("/", 1)[0]
        active_nav = "library"
        if top_dir == "language-study":
            active_nav = "language"
        elif top_dir == "math-study":
            active_nav = "math"
        elif top_dir == "music-study":
            active_nav = "music"
        elif top_dir == "cooking-study":
            active_nav = "cooking"

        hub_css_href = html.escape(rel_href(out_posix, "hub/hub.css"))
        hub_js_src = html.escape(rel_href(out_posix, "hub/hub.js"))
        sync_js_src = html.escape(rel_href(out_posix, "hub/sync.js"))
        manifest_href = html.escape(rel_href(out_posix, "manifest.webmanifest"))
        icon_href = html.escape(rel_href(out_posix, "hub/icons/icon.svg"))
        katex_css_href = html.escape(rel_href(out_posix, "math/vendor/katex/katex.min.css"))
        katex_js_src = html.escape(rel_href(out_posix, "math/vendor/katex/katex.min.js"))
        katex_auto_src = html.escape(rel_href(out_posix, "math/vendor/katex/contrib/auto-render.min.js"))

        # Breadcrumbs
        crumbs = [
            f'<a href="{html.escape(rel_href(out_posix, "index.html"))}">Hub</a>',
            f'<a href="{html.escape(rel_href(out_posix, "docs/index.html"))}">Library</a>',
            f'<span>{html.escape(rel_posix)}</span>',
        ]

        page_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{html.escape(title)} · Learning Hub</title>
  <link rel="icon" href="{icon_href}" type="image/svg+xml" />
  <link rel="manifest" href="{manifest_href}" />
  <link rel="stylesheet" href="{katex_css_href}" />
  <link rel="stylesheet" href="{hub_css_href}" />
  <script defer src="{sync_js_src}"></script>
  <script defer src="{hub_js_src}"></script>
  <script defer src="{katex_js_src}"></script>
  <script defer src="{katex_auto_src}"></script>
  <script>
    window.addEventListener("DOMContentLoaded", () => {{
      if (typeof window.renderMathInElement === "function") {{
        window.renderMathInElement(document.querySelector(".hub-prose"), {{
          delimiters: [
            {{ left: "$$", right: "$$", display: true }},
            {{ left: "$", right: "$", display: false }},
            {{ left: "\\\\(", right: "\\\\)", display: false }},
            {{ left: "\\\\[", right: "\\\\]", display: true }}
          ],
          throwOnError: false
        }});
      }}
    }});
  </script>
</head>
<body class="hub-page">
{build_hub_strip(out_posix, active_nav, show_theme_btn=True)}
<main class="hub-doc-shell">
  <div class="hub-breadcrumbs">{" / ".join(crumbs)}</div>
  <article class="hub-prose">
{body_html}
  </article>
</main>
</body>
</html>
"""
        write_text(out_file, page_html)
        docs_records.append(
            {
                "title": title,
                "domain": domain,
                "rel_path": rel_posix,
                "html_rel": html_rel,
                "headings": md_render.extract_headings(md_text),
                "excerpt": excerpt,
            }
        )

    write_json(out_dir / "docs" / "index.json", docs_records)

    # Generate browsable docs/index.html
    lib_posix = "docs/index.html"
    grouped: dict[str, list[dict[str, str]]] = {}
    for rec in docs_records:
        grouped.setdefault(rec["domain"], []).append(rec)

    sections_html: list[str] = []
    for dom in ("Math", "Languages", "Music", "Cooking", "System"):
        items = grouped.get(dom)
        if not items:
            continue
        cards = "\n".join(
            f'<a class="hub-doc-link-card" href="{html.escape(d["html_rel"])}">'
            f'<span class="hub-doc-meta">{html.escape(d["rel_path"])}</span>'
            f'<span class="hub-doc-title">{html.escape(d["title"])}</span>'
            f'<span class="hub-doc-excerpt">{html.escape(d["excerpt"])}</span>'
            "</a>"
            for d in items
        )
        sections_html.append(f'<section style="margin-bottom:26px;"><h2 style="margin:0 0 12px;">{html.escape(dom)} ({len(items)})</h2><div class="hub-list-grid">{cards}</div></section>')

    lib_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Library · Learning Hub</title>
  <link rel="icon" href="../hub/icons/icon.svg" type="image/svg+xml" />
  <link rel="manifest" href="../manifest.webmanifest" />
  <link rel="stylesheet" href="../hub/hub.css" />
  <script defer src="../hub/sync.js"></script>
  <script defer src="../hub/hub.js"></script>
</head>
<body class="hub-page">
{build_hub_strip(lib_posix, "library", show_theme_btn=True)}
<main class="hub-container">
  <section class="hub-hero">
    <h1>Curriculum &amp; Lesson Library</h1>
    <p>{len(docs_records)} curated lessons, foundations, toolboxes, and study plans across all domains (math rendered offline with KaTeX).</p>
    <div class="hub-search-wrap" style="margin-bottom:0;">
      <input id="hubLibrarySearch" type="search" class="hub-search-input" placeholder="Search lessons, formulas, topics (e.g. Cantor, te-form, bass, sourdough)..." aria-label="Search library" />
      <div id="hubLibrarySearchResults" class="hub-search-results hidden"></div>
    </div>
  </section>
  {"".join(sections_html)}
</main>
</body>
</html>
"""
    write_text(out_dir / lib_posix, lib_html)
    return docs_records


def build_hub_home(out_dir: Path, counts: dict[str, int], docs_count: int) -> None:
    home_posix = "index.html"
    home_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Learning Hub · Multi-Domain Studio</title>
  <link rel="icon" href="hub/icons/icon.svg" type="image/svg+xml" />
  <link rel="manifest" href="manifest.webmanifest" />
  <link rel="stylesheet" href="hub/hub.css" />
  <script defer src="hub/sync.js"></script>
  <script defer src="hub/hub.js"></script>
</head>
<body class="hub-page">
{build_hub_strip(home_posix, "hub", show_theme_btn=True)}
<main class="hub-container">
  <section class="hub-hero">
    <h1>Learning Hub</h1>
    <p>One unified PWA for active Japanese practice, Schröder Real Analysis labs, sound design synthesis experiments, culinary foundations, and cross-domain lessons.</p>
    <div class="hub-search-wrap" style="margin-bottom:0;">
      <input id="hubLibrarySearch" type="search" class="hub-search-input" placeholder="Quick search across {docs_count} lessons, grammar guides, theorems &amp; toolboxes..." aria-label="Quick search" />
      <div id="hubLibrarySearchResults" class="hub-search-results hidden"></div>
    </div>
  </section>

  <section class="hub-domain-grid" aria-label="Subject Studios">
    <article class="hub-card">
      <div class="hub-card-top">
        <div>
          <h2>Language Studio</h2>
          <p>Japanese Study Path, Timeline Anki Feed, Interactive Reader, Concept Labs &amp; Drills.</p>
        </div>
        <span class="hub-card-icon">語</span>
      </div>
      <div class="hub-pill-row">
        <span class="hub-pill accent">{counts["feed_cards"]} Feed cards</span>
        <span class="hub-pill">{counts["passages"]} passages</span>
        <span class="hub-pill" id="hubCardLangProgress">Local + Gist Sync</span>
      </div>
      <div class="hub-card-links">
        <a class="hub-btn primary" href="language/index.html">Open Language Studio</a>
        <a class="hub-btn" href="docs/language-study/japanese/STUDY_PLAN.html">Study Plan</a>
        <a class="hub-btn" href="docs/language-study/japanese/GRAMMAR_OUTLINE.html">Grammar Outline</a>
      </div>
    </article>

    <article class="hub-card">
      <div class="hub-card-top">
        <div>
          <h2>Math Studio &amp; Analysis</h2>
          <p>KaTeX &amp; MathLive problem studio, Cantor Diagonal Explorer &amp; Real Analysis track.</p>
        </div>
        <span class="hub-card-icon">∑</span>
      </div>
      <div class="hub-pill-row">
        <span class="hub-pill accent">{counts["math_sets"]} problem sets</span>
        <span class="hub-pill">{counts["math_visualizers"]} visualizer</span>
        <span class="hub-pill" id="hubCardMathProgress">Drafts auto-saved</span>
      </div>
      <div class="hub-card-links">
        <a class="hub-btn primary" href="math/index.html">Open Math Studio</a>
        <a class="hub-btn" href="math/visualizers/01-cantor-diagonal-explorer.html">Cantor Explorer ↗</a>
        <a class="hub-btn" href="docs/math-study/tracks/schroder-analysis/lessons/01-1-equivalence-and-infinity.html">Lesson 1.1</a>
      </div>
    </article>

    <article class="hub-card">
      <div class="hub-card-top">
        <div>
          <h2>Music &amp; Sound Design</h2>
          <p>Pigments 7 synthesis mental models, harmonic sculpting &amp; Web Audio Bouncy Bass Lab.</p>
        </div>
        <span class="hub-card-icon">♫</span>
      </div>
      <div class="hub-pill-row">
        <span class="hub-pill accent">Interactive Synth Lab</span>
        <span class="hub-pill">Stage 1: 90s Bass</span>
      </div>
      <div class="hub-card-links">
        <a class="hub-btn primary" href="music/index.html">Open Music Portal</a>
        <a class="hub-btn" href="music/visualizers/bouncy-bass-lab.html">Bouncy Bass Lab ↗</a>
        <a class="hub-btn" href="docs/music-study/sound-design/lessons/01-bouncy-90s-electronic-bass.html">Lesson 1</a>
      </div>
    </article>

    <article class="hub-card">
      <div class="hub-card-top">
        <div>
          <h2>Cooking &amp; Foundations</h2>
          <p>Flavor &amp; sensory chemistry, heat transfer, technique toolboxes, baking &amp; craft drinks.</p>
        </div>
        <span class="hub-card-icon">🍳</span>
      </div>
      <div class="hub-pill-row">
        <span class="hub-pill accent">Foundations</span>
        <span class="hub-pill">Food · Baking · Drinks</span>
      </div>
      <div class="hub-card-links">
        <a class="hub-btn primary" href="cooking/index.html">Open Cooking Portal</a>
        <a class="hub-btn" href="docs/cooking-study/foundations/FLAVOR_AND_SENSORY.html">Flavor Science</a>
        <a class="hub-btn" href="docs/cooking-study/foundations/HEAT_EXTRACTION_SCIENCE.html">Heat Science</a>
      </div>
    </article>
  </section>

  <section class="hub-card">
    <div class="hub-card-top">
      <div>
        <h2>System &amp; Cross-Domain Connections</h2>
        <p>Explore recurring structural patterns across mathematics, languages, music, and cooking, or browse all {docs_count} rendered lessons.</p>
      </div>
      <div class="hub-btn-row">
        <a class="hub-btn" href="docs/CROSS_CONNECTIONS.html">Cross Connections</a>
        <a class="hub-btn" href="docs/LEARNING_SYSTEM.html">Learning System</a>
        <a class="hub-btn primary" href="docs/index.html">Browse Full Library ({docs_count})</a>
      </div>
    </div>
  </section>
</main>
</body>
</html>
"""
    write_text(out_dir / home_posix, home_html)


def build_site(out_dir: Path) -> dict[str, int]:
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    write_text(out_dir / ".nojekyll", "")

    # Shared Hub shell + PWA assets
    shutil.copytree(SITE_DIR / "hub" / "icons", out_dir / "hub" / "icons", dirs_exist_ok=True)
    shutil.copy2(SITE_DIR / "hub" / "hub.css", out_dir / "hub" / "hub.css")
    shutil.copy2(SITE_DIR / "hub" / "hub.js", out_dir / "hub" / "hub.js")
    shutil.copy2(SITE_DIR / "hub" / "sync.js", out_dir / "hub" / "sync.js")
    shutil.copy2(SITE_DIR / "hub" / "manifest.webmanifest", out_dir / "manifest.webmanifest")
    shutil.copy2(SITE_DIR / "hub" / "sw.js", out_dir / "sw.js")

    lang_counts = export_language_studio(out_dir)
    math_counts = export_math_studio(out_dir)
    docs_records = render_curated_docs(out_dir)
    export_music_and_cooking_portals(out_dir, docs_records)
    counts = {**lang_counts, **math_counts, "docs": len(docs_records)}
    build_hub_home(out_dir, counts, len(docs_records))
    return counts


def main() -> int:
    parser = argparse.ArgumentParser(description="Build the unified static Learning Hub PWA site.")
    parser.add_argument("--out", default="dist", help="Output directory relative to repo root or absolute (default: dist)")
    args = parser.parse_args()

    out_path = Path(args.out)
    if not out_path.is_absolute():
        out_path = REPO_ROOT / out_path

    counts = build_site(out_path)
    print(
        f"Built unified Learning Hub in {out_path} -> "
        f"feed_cards={counts['feed_cards']}, passages={counts['passages']}, "
        f"math_sets={counts['math_sets']}, math_visualizers={counts['math_visualizers']}, "
        f"docs={counts['docs']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
