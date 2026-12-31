#!/usr/bin/env python3
"""Build the unified static Learning Hub (dist/) for GitHub Pages & multi-device PWA use."""

from __future__ import annotations

import argparse
import html
import importlib.util
import json
import os
import posixpath
import re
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
    "creativity-study/visualizers/fast-pass-quick-check.html": "creativity/visualizers/fast-pass-quick-check.html",
}

DOMAIN_META = {
    "language-study": {"label": "Languages", "badge": "Japanese · Study Path & Feed"},
    "math-study": {"label": "Math", "badge": "Real Analysis & Practice Studio"},
    "music-study": {"label": "Music", "badge": "Synthesis & Sound Design"},
    "cooking-study": {"label": "Cooking", "badge": "Flavor, Heat & Baking"},
    "creativity-study": {"label": "Creativity", "badge": "Systematic Ideation & Concept Craft"},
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
    def link_to(target_posix: str, nav_id: str, label: str, *, query: str = "") -> str:
        href = html.escape(rel_href(from_file_posix, target_posix) + query)
        cls = "hub-nav-link active" if active_nav == nav_id else "hub-nav-link"
        return f'<a class="{cls}" data-hub-nav="{html.escape(nav_id)}" href="{href}">{html.escape(label)}</a>'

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
        f'      {link_to("creativity/index.html", "creativity", "Creativity")}\n'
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


def humanize_md_text(text: str) -> str:
    """Convert inline markdown and common LaTeX snippets into crisp HTML-safe Unicode text."""
    s = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", str(text or ""))
    replacements = (
        (r"\mathbb{R}^n", "ℝⁿ"),
        (r"\mathbb{R}", "ℝ"),
        (r"\mathbb{Q}", "ℚ"),
        (r"\mathbb{C}", "ℂ"),
        (r"\mathbb{N}", "ℕ"),
        (r"\mathbb{Z}", "ℤ"),
        (r"\epsilon", "ε"),
        (r"\delta", "δ"),
        (r"\sigma", "σ"),
        (r"\limsup/\liminf", "lim sup / lim inf"),
        (r"\limsup", "lim sup"),
        (r"\liminf", "lim inf"),
        (r"\to", "→"),
        (r"L^p", "Lᵖ"),
        (r"\*", "*"),
    )
    for src, dst in replacements:
        s = s.replace(src, dst)
    s = s.replace("$", "").replace("`", "").replace("**", "")
    s = re.sub(r"(?<!\w)\*|\*(?!\w)", "", s)
    return " ".join(s.split())


def parse_math_syllabus() -> list[dict[str, Any]]:
    """Parse math-study/tracks/schroder-analysis/SYLLABUS.md into phases and module rows."""
    syl_path = REPO_ROOT / "math-study" / "tracks" / "schroder-analysis" / "SYLLABUS.md"
    if not syl_path.is_file():
        return []
    phases: list[dict[str, Any]] = []
    cur: dict[str, Any] | None = None
    for raw_line in syl_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        m_phase = re.match(r"^##\s+Phase\s+(\d+):\s+(.+)$", line)
        if m_phase:
            cur = {
                "num": int(m_phase.group(1)),
                "title": humanize_md_text(m_phase.group(2)),
                "subtitle": "",
                "modules": [],
            }
            phases.append(cur)
            continue
        if cur is None or not line:
            continue
        if not cur["subtitle"] and line.startswith("*") and line.endswith("*") and not line.startswith("|"):
            cur["subtitle"] = humanize_md_text(line.strip("*").strip())
            continue
        if line.startswith("|") and not line.startswith("| Module") and not line.startswith("| :---"):
            cells = [c.strip() for c in line.strip("|").split("|")]
            if len(cells) < 6:
                continue
            mod_cell = humanize_md_text(cells[0])
            m_mod = re.match(r"^(\d+\.\d+)\s+(.+)$", mod_cell)
            if not m_mod:
                continue
            vis_match = re.search(r"([A-Za-z0-9_.-]+\.html)", cells[4])
            cur["modules"].append(
                {
                    "code": m_mod.group(1),
                    "title": m_mod.group(2),
                    "concepts": humanize_md_text(cells[1]),
                    "prereqs": humanize_md_text(cells[2]),
                    "visualizer": vis_match.group(1) if vis_match else "",
                    "moves": humanize_md_text(cells[5]),
                }
            )
    return phases


def parse_music_stages() -> list[dict[str, Any]]:
    """Parse Stages 1–5 from music-study/STUDY_PLAN.md."""
    plan_path = REPO_ROOT / "music-study" / "STUDY_PLAN.md"
    if not plan_path.is_file():
        return []
    stages: list[dict[str, Any]] = []
    cur: dict[str, Any] | None = None
    for raw_line in plan_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        m_stage = re.match(r"^###\s+Stage\s+(\d+):\s+(.+)$", line)
        if m_stage:
            raw_title = m_stage.group(2).strip()
            active = "*(Active)*" in raw_title or "(Active)" in raw_title
            clean_title = humanize_md_text(re.sub(r"\*?\(Active\)\*?", "", raw_title).strip())
            cur = {
                "num": int(m_stage.group(1)),
                "title": clean_title,
                "active": active,
                "subtitle": "",
                "items": [],
            }
            stages.append(cur)
            continue
        if cur is None:
            continue
        if line.startswith("## ") or line == "---":
            cur = None
            continue
        if not line:
            continue
        m_num = re.match(r"^(\d+)\.\s+\*\*(.+?)\*\*(.*)$", line)
        if m_num:
            num = int(m_num.group(1))
            title = humanize_md_text(m_num.group(2))
            rest = re.sub(r"^\s*\*[^*]+\*\s*[:—–-]?\s*", "", m_num.group(3)).lstrip(":—–- ").strip()
            cur["items"].append(
                {
                    "code": f"{cur['num']}.{num}",
                    "lesson_num": num,
                    "title": title,
                    "desc": humanize_md_text(rest),
                }
            )
            continue
        m_bul = re.match(r"^-\s+(.+)$", line)
        if m_bul:
            idx = len(cur["items"]) + 1
            text = humanize_md_text(m_bul.group(1))
            cur["items"].append(
                {
                    "code": f"{cur['num']}.{idx}",
                    "lesson_num": None,
                    "title": text,
                    "desc": "",
                }
            )
            continue
        if not cur["subtitle"] and not cur["items"]:
            cur["subtitle"] = humanize_md_text(line)
    return stages


def parse_numbered_items(md_path: Path, section_filter: str | None = None) -> list[dict[str, str]]:
    """Extract numbered items (`1. **Title** ...`) optionally scoped to a subheading."""
    if not md_path.is_file():
        return []
    items: list[dict[str, str]] = []
    in_section = section_filter is None
    for raw_line in md_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if line.startswith("## ") or line.startswith("### "):
            if section_filter is not None:
                in_section = section_filter.lower() in line.lower()
            continue
        if not in_section:
            continue
        m = re.match(r"^(\d+)\.\s+\*\*(.+?)\*\*(.*)$", line)
        if not m:
            continue
        num = m.group(1)
        title = humanize_md_text(m.group(2))
        rest = m.group(3).strip().lstrip(":—–- ").strip()
        if rest.startswith("(") and rest.endswith(")"):
            rest = rest[1:-1].strip()
        items.append({"num": num, "title": title, "desc": humanize_md_text(rest)})
    return items


def export_math_studio(out_dir: Path) -> tuple[dict[str, int], list[dict[str, Any]]]:
    """Export Math Practice Studio (math/studio.html), bundled KaTeX + MathLive runtime, and visualizers."""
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
            '<div style="background:#111827;color:#e5e7eb;padding:7px 14px;font-family:system-ui,sans-serif;font-size:13px;display:flex;gap:14px;align-items:center;border-bottom:1px solid #374151;flex-wrap:wrap;">'
            '<a href="../../index.html" style="color:#93c5fd;text-decoration:none;font-weight:700;">学 Learning Hub</a>'
            '<a href="../index.html" style="color:#d1d5db;text-decoration:none;">← Math Units</a>'
            '<a href="../studio.html" style="color:#d1d5db;text-decoration:none;">Practice Studio</a>'
            '<a href="../../docs/index.html" style="color:#d1d5db;text-decoration:none;">Docs Library</a>'
            "</div>"
        )
        if "<body>" in raw_v:
            raw_v = raw_v.replace("<body>", f"<body>\n{strip}", 1)
        write_text(vis_out_dir / html_file.name, raw_v)
        vis_count += 1

    # Copy Math Studio frontend + static adapter -> math/studio.html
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
    back_to_units_link = (
        '      <div class="controls">\n'
        '        <a href="index.html" style="display:inline-flex;align-items:center;padding:6px 11px;border-radius:7px;border:1px solid var(--border);background:var(--surface-alt);color:var(--text);text-decoration:none;font-size:0.9rem;font-weight:600;">← Math Units</a>'
    )
    patched = patched.replace('      <div class="controls">', back_to_units_link, 1)
    hub_strip = build_hub_strip("math/studio.html", "math", show_theme_btn=False)
    patched = patched.replace("<body>", f"<body>\n{hub_strip}", 1)
    write_text(math_out / "studio.html", patched)

    return {"math_sets": len(sets_list), "math_visualizers": vis_count}, sets_list


def export_math_units_hub(
    out_dir: Path, sets_list: list[dict[str, Any]], docs_records: list[dict[str, str]]
) -> None:
    """Generate Unit & Module organized Math Hub at dist/math/index.html."""
    math_posix = "math/index.html"
    docs_by_rel = {d["rel_path"]: d for d in docs_records}
    sets_by_id = {s["id"]: s for s in sets_list}
    phases = parse_math_syllabus()

    def doc_link(rel_path: str) -> str | None:
        doc = docs_by_rel.get(rel_path)
        return rel_href(math_posix, f"docs/{doc['html_rel']}") if doc else None

    def find_doc_for_module(prefix_dir: str, p_num: str, m_num: str) -> dict[str, str] | None:
        pat = re.compile(rf"^0?{re.escape(p_num)}-{re.escape(m_num)}-")
        for d in docs_records:
            if d["rel_path"].startswith(prefix_dir) and pat.match(Path(d["rel_path"]).stem):
                return d
        return None

    def find_set_for_module(p_num: str, m_num: str) -> dict[str, Any] | None:
        pat = re.compile(rf"(?:^|-)0?{re.escape(p_num)}-{re.escape(m_num)}(?:-|$)")
        for s in sets_list:
            if s.get("mode") == "fast-pass" or s["id"].startswith("fp-"):
                continue
            if pat.search(s["id"]):
                return s
        return None

    # Pass 1: Fast-Pass Full Arc (Reading Literacy)
    fast_pass_specs = [
        ("0.0", "00-full-arc-map.md", None, "Full-Arc Map: From Counting to Graduate Analysis", "10-minute roadmap of all 8 phases and how Pass 1 reading fluency feeds Pass 2 active proofs.", None),
        ("P1", "01-phase-1-foundations-and-completeness.md", "fp-01-phase-1-foundations", "Phase 1: Foundations, Completeness & Complex Numbers", "Equivalence buckets, Cantor's diagonal, supremum closing holes in Q, nested intervals, and polar C.", "01-cantor-diagonal-explorer.html"),
        ("P2", "02-phase-2-sequences-and-series.md", "fp-02-phase-2-sequences-series", "Phase 2: Sequences, Envelopes & Infinite Series", "Epsilon-N tubes, Monotone Convergence, Bolzano-Weierstrass, limsup/liminf, Cauchy traps, and rearrangements.", None),
        ("P3", "03-phase-3-continuity-and-1d-calculus.md", "fp-03-phase-3-continuity-calculus", "Phase 3: Continuity & Single-Variable Calculus", "Open-preimage continuity, IVT/EVT, uniform continuity (Heine-Cantor), and derivatives as local linear maps.", None),
        ("P4", "04-phase-4-integration-and-function-series.md", "fp-04-phase-4-integration-series", "Phase 4: Integration, Uniform Swaps & Fourier Waves", "Darboux traps, pointwise vs. uniform convergence, M-test, power series, and Fourier orthogonality.", None),
        ("P5", "05-phase-5-metric-and-topological-spaces.md", "fp-05-phase-5-metric-topology", "Phase 5: Metric Spaces, Contractions & Compactness", "Norms on function spaces, Banach Fixed Point, infinite-dimensional compactness, Baire, Arzela-Ascoli & Stone-Weierstrass.", None),
        ("P6", "06-phase-6-multivariable-calculus.md", "fp-06-phase-6-multivariable", "Phase 6: Multivariable Linearization & Implicit Unfolding", "Norm equivalence, Frechet derivative & Jacobians, Lagrange multipliers, and Inverse/Implicit Function Theorems.", None),
        ("P7", "07-phase-7-multivariable-integration-and-forms.md", "fp-07-phase-7-forms-stokes", "Phase 7: Volume Distortion, Manifolds & Generalized Stokes", "Fubini, Change of Variables |det DT|, differential forms, d^2 = 0, and Generalized Stokes unifying calculus.", None),
        ("P8", "08-phase-8-measure-lebesgue-and-functional-analysis.md", "fp-08-phase-8-measure-functional", "Phase 8: Measure, Lebesgue Slicing & Function Spaces", "Sigma-algebras, Cantor null sets, horizontal range slicing, MCT/Fatou/DCT, Lp completeness & Hilbert projections.", None),
        ("Q+", "09-quests-abd-bridge.md", None, "Capstone Bridge: Entering Graduate Worlds", "How Phases 1–8 launch Topology/Manifolds, Functional Analysis/PDEs, and Probability/Optimization, plus Pass 2 routing.", None),
    ]
    fp_rows: list[str] = []
    fp_ready_count = 0
    for code, fname, set_id, title, meta, vis_file in fast_pass_specs:
        doc_href = doc_link(f"math-study/tracks/schroder-analysis/fast-pass/{fname}")
        set_obj = sets_by_id.get(set_id) if set_id else None
        vis_exists = bool(
            vis_file
            and (REPO_ROOT / "math-study" / "tracks" / "schroder-analysis" / "visualizers" / vis_file).is_file()
        )
        if doc_href or set_obj:
            fp_ready_count += 1
        actions: list[str] = []
        if doc_href:
            actions.append(f'<a class="hub-btn" href="{html.escape(doc_href)}">Briefing</a>')
        if vis_exists:
            actions.append(f'<a class="hub-btn" href="visualizers/{html.escape(vis_file)}">Visualizer ↗</a>')
        if set_obj:
            sid = html.escape(set_obj["id"])
            actions.append(f'<a class="hub-btn primary" href="studio.html?set={sid}">Quick-Check →</a>')
            actions.append(f'<span class="hub-pill math-set-status hidden" data-math-set-id="{sid}"></span>')
        fp_rows.append(
            '<div class="module-row">'
            f'<span class="module-num">{html.escape(code)}</span>'
            '<div class="module-main">'
            f'<div class="module-title-line">{html.escape(title)} <span class="hub-pill status-ready">Ready</span></div>'
            f'<p class="module-meta">{html.escape(meta)}</p>'
            "</div>"
            f'<div class="module-actions">{"".join(actions)}</div>'
            "</div>"
        )

    fast_pass_html = (
        '<details class="unit-box" open>'
        "<summary>"
        '<div class="unit-summary-left">'
        '<span class="unit-chevron" aria-hidden="true">▶</span>'
        "<div>"
        '<div class="unit-eyebrow">Pass 1 · Reading Literacy Arc</div>'
        '<h3 class="unit-summary-title">Fast-Pass Full Arc (Reading Literacy · Phases 1–8 + Quests Bridge)</h3>'
        '<p class="unit-summary-sub">Zero blocking prerequisites. Sweep the whole mathematical arc (~15–20 min per briefing + 5-item quick-check) to follow arguments before diving into heavy proof writing.</p>'
        "</div>"
        "</div>"
        '<div class="unit-summary-badges">'
        f'<span class="hub-pill status-ready">{fp_ready_count} / {len(fast_pass_specs)} ready</span>'
        "</div>"
        "</summary>"
        f'<div class="unit-box-body"><div class="module-list">{"".join(fp_rows)}</div></div>'
        "</details>"
    )

    # Unit 0: Foundations, Diagnostics & Bridges
    unit0_rows: list[str] = []
    diag_set = sets_by_id.get("00-diagnostic-clusters-2-5")
    diag_doc = doc_link("math-study/diagnostics/00-baseline-diagnostic.md")
    diag_actions: list[str] = []
    if diag_set:
        diag_actions.append(
            f'<a class="hub-btn primary" href="studio.html?set={html.escape(diag_set["id"])}">Practice Set →</a>'
        )
        diag_actions.append(f'<span class="hub-pill math-set-status hidden" data-math-set-id="{html.escape(diag_set["id"])}"></span>')
    if diag_doc:
        diag_actions.append(f'<a class="hub-btn" href="{html.escape(diag_doc)}">Overview</a>')
    unit0_rows.append(
        '<div class="module-row">'
        '<span class="module-num">0.0</span>'
        '<div class="module-main">'
        '<div class="module-title-line">Baseline Diagnostic (Clusters 2–5) <span class="hub-pill status-ready">Ready</span></div>'
        '<p class="module-meta">Functions, algebra, proof primitives, series intuition, and multivariable readiness checkpoint.</p>'
        "</div>"
        f'<div class="module-actions">{"".join(diag_actions)}</div>'
        "</div>"
    )

    bridge_set = sets_by_id.get("01-bridge-pre-phase-1")
    bridge_doc = doc_link("math-study/bridges/01-pre-phase-1-bridge.md")
    bridge_actions: list[str] = []
    if bridge_set:
        bridge_actions.append(
            f'<a class="hub-btn primary" href="studio.html?set={html.escape(bridge_set["id"])}">Practice Set →</a>'
        )
        bridge_actions.append(
            f'<span class="hub-pill math-set-status hidden" data-math-set-id="{html.escape(bridge_set["id"])}"></span>'
        )
    if bridge_doc:
        bridge_actions.append(f'<a class="hub-btn" href="{html.escape(bridge_doc)}">Bridge Notes</a>')
    unit0_rows.append(
        '<div class="module-row">'
        '<span class="module-num">0.1</span>'
        '<div class="module-main">'
        '<div class="module-title-line">Pre-Phase 1 Bridge: Logic, Quantifiers &amp; Proof Primitives <span class="hub-pill status-ready">Ready</span></div>'
        '<p class="module-meta">Bridge diagnostics covering implications, quantifiers, functions, and proof structure before Phase 1.</p>'
        "</div>"
        f'<div class="module-actions">{"".join(bridge_actions)}</div>'
        "</div>"
    )

    unit0_html = (
        '<details class="unit-box" open>'
        "<summary>"
        '<div class="unit-summary-left">'
        '<span class="unit-chevron" aria-hidden="true">▶</span>'
        "<div>"
        '<div class="unit-eyebrow">Unit 0 · Diagnostics &amp; Bridges</div>'
        '<h3 class="unit-summary-title">Foundations &amp; Pre-Phase 1 Bridge</h3>'
        '<p class="unit-summary-sub">Calibrate proof habits, quantifiers, and pre-analysis prerequisites before launching Pass 2 proof modules.</p>'
        "</div>"
        "</div>"
        '<div class="unit-summary-badges">'
        '<span class="hub-pill status-ready">2 / 2 ready</span>'
        "</div>"
        "</summary>"
        f'<div class="unit-box-body"><div class="module-list">{"".join(unit0_rows)}</div></div>'
        "</details>"
    )

    # Phases 1-8 from SYLLABUS.md
    phase_boxes: list[str] = []
    total_ready_modules = 0
    for phase in phases:
        p_num = str(phase["num"])
        mod_rows: list[str] = []
        ready_in_phase = 0
        for mod in phase["modules"]:
            code_parts = mod["code"].split(".")
            m_num = code_parts[1] if len(code_parts) > 1 else "1"
            lesson_doc = find_doc_for_module("math-study/tracks/schroder-analysis/lessons/", p_num, m_num)
            ex_doc = find_doc_for_module("math-study/tracks/schroder-analysis/exercises/", p_num, m_num)
            set_match = find_set_for_module(p_num, m_num)
            vis_file = mod["visualizer"]
            vis_exists = bool(
                vis_file
                and (REPO_ROOT / "math-study" / "tracks" / "schroder-analysis" / "visualizers" / vis_file).is_file()
            )
            has_content = bool(lesson_doc or ex_doc or set_match or vis_exists)
            if has_content:
                ready_in_phase += 1
                total_ready_modules += 1

            actions: list[str] = []
            if lesson_doc:
                lesson_href = rel_href(math_posix, f"docs/{lesson_doc['html_rel']}")
                actions.append(f'<a class="hub-btn" href="{html.escape(lesson_href)}">Lesson</a>')
            if ex_doc:
                ex_href = rel_href(math_posix, f"docs/{ex_doc['html_rel']}")
                actions.append(f'<a class="hub-btn" href="{html.escape(ex_href)}">Exercises</a>')
            if vis_exists:
                actions.append(f'<a class="hub-btn" href="visualizers/{html.escape(vis_file)}">Visualizer ↗</a>')
            if set_match:
                sid = html.escape(set_match["id"])
                actions.append(f'<a class="hub-btn primary" href="studio.html?set={sid}">Practice Set →</a>')
                actions.append(f'<span class="hub-pill math-set-status hidden" data-math-set-id="{sid}"></span>')
            if not has_content:
                actions.append('<span class="hub-pill status-planned">Planned</span>')

            status_badge = (
                '<span class="hub-pill status-ready">Ready</span>'
                if has_content
                else '<span class="hub-pill status-planned">Planned</span>'
            )
            meta_parts: list[str] = []
            if mod["concepts"]:
                meta_parts.append(f"Concepts: {mod['concepts']}")
            if mod["visualizer"] and not vis_exists:
                meta_parts.append(f"Visualizer: {mod['visualizer']} (planned)")
            meta_html = html.escape(" · ".join(meta_parts)) if meta_parts else "Self-contained analysis module."

            mod_rows.append(
                f'<div class="module-row{" is-planned" if not has_content else ""}">'
                f'<span class="module-num">{html.escape(mod["code"])}</span>'
                '<div class="module-main">'
                f'<div class="module-title-line">{html.escape(mod["title"])} {status_badge}</div>'
                f'<p class="module-meta">{meta_html}</p>'
                "</div>"
                f'<div class="module-actions">{"".join(actions)}</div>'
                "</div>"
            )

        open_attr = " open" if ready_in_phase > 0 else ""
        phase_status = (
            f'<span class="hub-pill status-ready">{ready_in_phase} / {len(phase["modules"])} ready</span>'
            if ready_in_phase > 0
            else f'<span class="hub-pill status-planned">{len(phase["modules"])} planned</span>'
        )
        phase_boxes.append(
            f'<details class="unit-box"{open_attr}>'
            "<summary>"
            '<div class="unit-summary-left">'
            '<span class="unit-chevron" aria-hidden="true">▶</span>'
            "<div>"
            f'<div class="unit-eyebrow">Phase {phase["num"]}</div>'
            f'<h3 class="unit-summary-title">{html.escape(phase["title"])}</h3>'
            + (f'<p class="unit-summary-sub">{html.escape(phase["subtitle"])}</p>' if phase["subtitle"] else "")
            + "</div>"
            "</div>"
            f'<div class="unit-summary-badges"><span class="hub-pill">{len(phase["modules"])} modules</span>{phase_status}</div>'
            "</summary>"
            f'<div class="unit-box-body"><div class="module-list">{"".join(mod_rows)}</div></div>'
            "</details>"
        )

    # Reference & Toolboxes Shelf
    ref_paths = [
        ("math-study/PROOF_TOOLBOX.md", "Proof Toolbox"),
        ("math-study/KNOWLEDGE_MAP.md", "Knowledge Map"),
        ("math-study/knowledge-map/KNOWLEDGE_MAP.md", "Knowledge Map & Graph"),
        ("math-study/MATH_LANDSCAPE.md", "Math Landscape"),
        ("math-study/PLOT_THREADS.md", "Recurring Plot Threads"),
        ("math-study/STUDY_PLAN.md", "Schröder Study Plan"),
        ("math-study/tracks/schroder-analysis/SYLLABUS.md", "Full 8-Phase Syllabus"),
        ("math-study/README.md", "Math Workspace README"),
    ]
    seen_ref: set[str] = set()
    ref_cards: list[str] = []
    for rpath, label in ref_paths:
        doc = docs_by_rel.get(rpath)
        if not doc or rpath in seen_ref:
            continue
        seen_ref.add(rpath)
        href = html.escape(rel_href(math_posix, f"docs/{doc['html_rel']}"))
        ref_cards.append(
            f'<a class="hub-doc-link-card" href="{href}">'
            f'<span class="hub-doc-meta">{html.escape(doc["rel_path"])}</span>'
            f'<span class="hub-doc-title">{html.escape(label)}</span>'
            f'<span class="hub-doc-excerpt">{html.escape(doc["excerpt"])}</span>'
            "</a>"
        )

    full_arc_href = doc_link("math-study/tracks/schroder-analysis/fast-pass/00-full-arc-map.md") or "studio.html"
    math_page = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Math Units &amp; Analysis · Learning Hub</title>
  <link rel="icon" href="../hub/icons/icon.svg" type="image/svg+xml" />
  <link rel="manifest" href="../manifest.webmanifest" />
  <link rel="stylesheet" href="../hub/hub.css" />
  <script defer src="../hub/sync.js"></script>
  <script defer src="../hub/hub.js"></script>
</head>
<body class="hub-page">
{build_hub_strip(math_posix, "math", show_theme_btn=True)}
<main class="hub-container">
  <section class="hub-hero">
    <h1>Math Study &amp; Real Analysis Units</h1>
    <p>Organized as a Two-Pass Spiral: start with <strong>Pass 1 (Fast-Pass Reading Arc)</strong> to follow mathematical arguments across all 8 phases and graduate destinations, then drop into <strong>Pass 2</strong> deep-dive lessons and proofs selectively.</p>
    <div class="hub-hero-actions">
      <a class="hub-btn primary" href="{html.escape(full_arc_href)}">Start Pass 1: Full-Arc Overview →</a>
      <a class="hub-btn" href="studio.html">Open Practice Studio →</a>
      <a class="hub-btn" href="visualizers/01-cantor-diagonal-explorer.html">Cantor Diagonal Explorer ↗</a>
      <a class="hub-btn" href="../docs/math-study/PROOF_TOOLBOX.html">Proof Toolbox</a>
    </div>
  </section>

  <section class="curriculum-section">
    <div class="curriculum-section-head">
      <h2>Pass 1 · Fast-Pass Reading Arc</h2>
      <p>{fp_ready_count} visual briefings + 8 companion quick-checks across Phases 1–8 and graduate bridges</p>
    </div>
    <div class="unit-stack">
      {fast_pass_html}
    </div>
  </section>

  <section class="curriculum-section">
    <div class="curriculum-section-head">
      <h2>Pass 2 · Active Problem-Solving &amp; Proof Modules</h2>
      <p>Unit 0 ready + {total_ready_modules} authored module(s) across {len(phases)} phases</p>
    </div>
    <div class="unit-stack">
      {unit0_html}
      {"".join(phase_boxes)}
    </div>
  </section>

  <section class="curriculum-section">
    <div class="curriculum-section-head">
      <h2>Reference &amp; Toolboxes</h2>
      <p>Proof moves, concept prerequisite map, and track philosophy</p>
    </div>
    <div class="ref-shelf">
      {"".join(ref_cards)}
    </div>
  </section>
</main>
</body>
</html>
"""
    write_text(out_dir / math_posix, math_page)


def export_music_and_cooking_portals(out_dir: Path, docs_records: list[dict[str, str]]) -> None:
    """Copy music visualizer and generate Unit/Track organized Music & Cooking domain portals."""
    docs_by_rel = {d["rel_path"]: d for d in docs_records}

    # Copy Bouncy Bass Lab
    bass_src = REPO_ROOT / "music-study" / "sound-design" / "visualizers" / "bouncy-bass-lab.html"
    bass_dest = out_dir / "music" / "visualizers" / "bouncy-bass-lab.html"
    bass_dest.parent.mkdir(parents=True, exist_ok=True)
    raw_b = bass_src.read_text(encoding="utf-8")
    strip_b = (
        '<div style="background:#111827;color:#e5e7eb;padding:7px 14px;font-family:system-ui,sans-serif;font-size:13px;display:flex;gap:14px;align-items:center;border-bottom:1px solid #374151;flex-wrap:wrap;">'
        '<a href="../../index.html" style="color:#93c5fd;text-decoration:none;font-weight:700;">学 Learning Hub</a>'
        '<a href="../index.html" style="color:#d1d5db;text-decoration:none;">← Music Units</a>'
        '<a href="../../docs/music-study/sound-design/lessons/01-bouncy-90s-electronic-bass.html" style="color:#d1d5db;text-decoration:none;">Read Lesson 1</a>'
        "</div>"
    )
    if "<body>" in raw_b:
        raw_b = raw_b.replace("<body>", f"<body>\n{strip_b}", 1)
    write_text(bass_dest, raw_b)

    def ref_cards_for(paths: list[str], from_posix: str) -> str:
        cards: list[str] = []
        for rpath in paths:
            d = docs_by_rel.get(rpath)
            if not d:
                continue
            href = html.escape(rel_href(from_posix, f"docs/{d['html_rel']}"))
            cards.append(
                f'<a class="hub-doc-link-card" href="{href}">'
                f'<span class="hub-doc-meta">{html.escape(d["rel_path"])}</span>'
                f'<span class="hub-doc-title">{html.escape(d["title"])}</span>'
                f'<span class="hub-doc-excerpt">{html.escape(d["excerpt"])}</span>'
                "</a>"
            )
        return "\n".join(cards)

    # Music Portal (Stages 1–5 + Auto-discovered lessons + Foundations)
    music_posix = "music/index.html"
    stages = parse_music_stages()
    music_lesson_docs = [
        d for d in docs_records if d["rel_path"].startswith("music-study/sound-design/lessons/") and Path(d["rel_path"]).name != "README.md"
    ]
    stage_boxes: list[str] = []
    for st in stages:
        rows_html: list[str] = []
        ready_count = 0
        for item in st["items"]:
            lnum = item["lesson_num"]
            lesson_doc = None
            if lnum is not None:
                lpat = re.compile(rf"^0?{lnum}-")
                for ld in music_lesson_docs:
                    if lpat.match(Path(ld["rel_path"]).stem):
                        lesson_doc = ld
                        break
            has_vis = st["num"] == 1 and lnum == 1
            is_ready = bool(lesson_doc or has_vis)
            if is_ready:
                ready_count += 1
            actions: list[str] = []
            if lesson_doc:
                lhref = html.escape(rel_href(music_posix, f"docs/{lesson_doc['html_rel']}"))
                actions.append(f'<a class="hub-btn primary" href="{lhref}">Read Lesson {lnum} →</a>')
            if has_vis:
                actions.append('<a class="hub-btn" href="visualizers/bouncy-bass-lab.html">Bouncy Bass Lab ↗</a>')
            if not is_ready:
                actions.append('<span class="hub-pill status-planned">Planned</span>')
            status_pill = (
                '<span class="hub-pill status-ready">Ready</span>'
                if is_ready
                else '<span class="hub-pill status-planned">Planned</span>'
            )
            rows_html.append(
                f'<div class="module-row{" is-planned" if not is_ready else ""}">'
                f'<span class="module-num">{html.escape(item["code"])}</span>'
                '<div class="module-main">'
                f'<div class="module-title-line">{html.escape(item["title"])} {status_pill}</div>'
                + (f'<p class="module-meta">{html.escape(item["desc"])}</p>' if item["desc"] else "")
                + "</div>"
                f'<div class="module-actions">{"".join(actions)}</div>'
                "</div>"
            )
        open_attr = " open" if (st["active"] or ready_count > 0) else ""
        stage_badge = (
            '<span class="hub-pill status-active">Active Stage</span>'
            if st["active"]
            else '<span class="hub-pill status-planned">Roadmap</span>'
        )
        stage_boxes.append(
            f'<details class="unit-box"{open_attr}>'
            "<summary>"
            '<div class="unit-summary-left">'
            '<span class="unit-chevron" aria-hidden="true">▶</span>'
            "<div>"
            f'<div class="unit-eyebrow">Stage {st["num"]}</div>'
            f'<h3 class="unit-summary-title">{html.escape(st["title"])}</h3>'
            + (f'<p class="unit-summary-sub">{html.escape(st["subtitle"])}</p>' if st["subtitle"] else "")
            + "</div>"
            "</div>"
            f'<div class="unit-summary-badges">{stage_badge}<span class="hub-pill">{len(st["items"])} topics</span></div>'
            "</summary>"
            f'<div class="unit-box-body"><div class="module-list">{"".join(rows_html)}</div></div>'
            "</details>"
        )

    music_ref_html = ref_cards_for(
        [
            "music-study/foundations/SYNTHESIS_MENTAL_MODEL.md",
            "music-study/foundations/SOUND_DESIGN_TOOLBOX.md",
            "music-study/STUDY_PLAN.md",
            "music-study/sound-design/README.md",
            "music-study/songwriting/README.md",
            "music-study/README.md",
        ],
        music_posix,
    )

    music_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Music Units &amp; Sound Design · Learning Hub</title>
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
    <h1>Music Production &amp; Sound Design Units</h1>
    <p>Five progressive stages from Arturia Pigments 7 sound families and FL Studio groove pockets through lush synthpop arrangement and mixing.</p>
    <div class="hub-hero-actions">
      <a class="hub-btn primary" href="../docs/music-study/sound-design/lessons/01-bouncy-90s-electronic-bass.html">Start Lesson 1: Bouncy 90s Bass →</a>
      <a class="hub-btn" href="visualizers/bouncy-bass-lab.html">Bouncy Bass Interactive Lab ↗</a>
      <a class="hub-btn" href="../docs/music-study/foundations/SYNTHESIS_MENTAL_MODEL.html">Synthesis Mental Model</a>
    </div>
  </section>

  <section class="curriculum-section">
    <div class="curriculum-section-head">
      <h2>Curriculum Stages</h2>
      <p>Stage 1 active with Lesson 1 + interactive synth lab; Stages 2–5 roadmap below</p>
    </div>
    <div class="unit-stack">
      {"".join(stage_boxes)}
    </div>
  </section>

  <section class="curriculum-section">
    <div class="curriculum-section-head">
      <h2>Foundations &amp; Toolboxes</h2>
      <p>Core synthesis mental models, Pigments 7 reference moves, and study roadmap</p>
    </div>
    <div class="ref-shelf">
      {music_ref_html}
    </div>
  </section>
</main>
</body>
</html>
"""
    write_text(out_dir / music_posix, music_html)

    # Cooking Portal (Unit 0 Foundations + Savory Food, Baking, Drinks tracks)
    cooking_posix = "cooking/index.html"
    foundation_docs = [
        ("0.1", "cooking-study/foundations/FLAVOR_AND_SENSORY.md"),
        ("0.2", "cooking-study/foundations/HEAT_EXTRACTION_SCIENCE.md"),
        ("0.3", "cooking-study/foundations/TECHNIQUE_TOOLBOX.md"),
    ]
    unit0_cook_rows: list[str] = []
    for code, rpath in foundation_docs:
        d = docs_by_rel.get(rpath)
        if not d:
            continue
        href = html.escape(rel_href(cooking_posix, f"docs/{d['html_rel']}"))
        unit0_cook_rows.append(
            '<div class="module-row">'
            f'<span class="module-num">{code}</span>'
            '<div class="module-main">'
            f'<div class="module-title-line">{html.escape(d["title"])} <span class="hub-pill status-ready">Ready</span></div>'
            f'<p class="module-meta">{html.escape(d["excerpt"])}</p>'
            "</div>"
            f'<div class="module-actions"><a class="hub-btn primary" href="{href}">Open Guide →</a></div>'
            "</div>"
        )

    unit0_cook_box = (
        '<details class="unit-box" open>'
        "<summary>"
        '<div class="unit-summary-left">'
        '<span class="unit-chevron" aria-hidden="true">▶</span>'
        "<div>"
        '<div class="unit-eyebrow">Unit 0 · Cross-Track Foundations</div>'
        '<h3 class="unit-summary-title">Flavor, Heat &amp; Technique Principles</h3>'
        '<p class="unit-summary-sub">Sensory flavor balancing, heat transfer and extraction physics, and modular cooking techniques shared across every track.</p>'
        "</div>"
        "</div>"
        f'<div class="unit-summary-badges"><span class="hub-pill status-ready">{len(unit0_cook_rows)} guides ready</span></div>'
        "</summary>"
        f'<div class="unit-box-body"><div class="module-list">{"".join(unit0_cook_rows)}</div></div>'
        "</details>"
    )

    def track_box(
        track_num: int,
        eyebrow: str,
        title: str,
        sub: str,
        plan_rel: str,
        readme_rel: str,
        items: list[dict[str, str]],
        extra_prefixes: tuple[str, ...],
        prefix_code: str = "",
    ) -> str:
        rows: list[str] = []
        plan_doc = docs_by_rel.get(plan_rel)
        readme_doc = docs_by_rel.get(readme_rel)
        for it in items:
            code = f"{prefix_code}{it['num']}" if prefix_code else f"{track_num}.{it['num']}"
            rows.append(
                '<div class="module-row is-planned">'
                f'<span class="module-num">{html.escape(code)}</span>'
                '<div class="module-main">'
                f'<div class="module-title-line">{html.escape(it["title"])} <span class="hub-pill status-planned">Skill Arc</span></div>'
                + (f'<p class="module-meta">{html.escape(it["desc"])}</p>' if it["desc"] else "")
                + "</div>"
                '<div class="module-actions"><span class="hub-pill status-planned">Planned</span></div>'
                "</div>"
            )
        authored_extras = [
            d
            for d in docs_records
            if d["rel_path"].startswith(extra_prefixes) and Path(d["rel_path"]).name != "README.md"
        ]
        for idx, d in enumerate(authored_extras, start=1):
            href = html.escape(rel_href(cooking_posix, f"docs/{d['html_rel']}"))
            rows.append(
                '<div class="module-row">'
                f'<span class="module-num">R{idx}</span>'
                '<div class="module-main">'
                f'<div class="module-title-line">{html.escape(d["title"])} <span class="hub-pill status-ready">Authored</span></div>'
                f'<p class="module-meta">{html.escape(d["excerpt"])}</p>'
                "</div>"
                f'<div class="module-actions"><a class="hub-btn primary" href="{href}">Open →</a></div>'
                "</div>"
            )
        footer_links: list[str] = []
        if plan_doc:
            footer_links.append(
                f'<a class="hub-btn" href="{html.escape(rel_href(cooking_posix, f"docs/{plan_doc["html_rel"]}"))}">Track Study Plan</a>'
            )
        if readme_doc:
            footer_links.append(
                f'<a class="hub-btn" href="{html.escape(rel_href(cooking_posix, f"docs/{readme_doc["html_rel"]}"))}">Track Guide</a>'
            )
        footer_bar = (
            f'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">{"".join(footer_links)}</div>'
            if footer_links
            else ""
        )
        open_attr = " open" if authored_extras else ""
        track_badge = (
            f'<span class="hub-pill status-ready">{len(authored_extras)} authored</span>'
            if authored_extras
            else '<span class="hub-pill status-planned">Planned</span>'
        )
        return (
            f'<details class="unit-box"{open_attr}>'
            "<summary>"
            '<div class="unit-summary-left">'
            '<span class="unit-chevron" aria-hidden="true">▶</span>'
            "<div>"
            f'<div class="unit-eyebrow">{html.escape(eyebrow)}</div>'
            f'<h3 class="unit-summary-title">{html.escape(title)}</h3>'
            f'<p class="unit-summary-sub">{html.escape(sub)}</p>'
            "</div>"
            "</div>"
            f'<div class="unit-summary-badges">{track_badge}<span class="hub-pill">{len(items)} skill arcs</span></div>'
            "</summary>"
            f'<div class="unit-box-body"><div class="module-list">{"".join(rows)}</div>{footer_bar}</div>'
            "</details>"
        )

    food_items = parse_numbered_items(REPO_ROOT / "cooking-study" / "food" / "STUDY_PLAN.md", "Core Skill Arcs")
    bread_items = parse_numbered_items(REPO_ROOT / "cooking-study" / "baking" / "STUDY_PLAN.md", "Bread")
    pastry_items = parse_numbered_items(REPO_ROOT / "cooking-study" / "baking" / "STUDY_PLAN.md", "Pastries")
    baking_items = [
        {"num": f"B{it['num']}", "title": f"Bread — {it['title']}", "desc": it["desc"]} for it in bread_items
    ] + [
        {"num": f"P{it['num']}", "title": f"Pastries — {it['title']}", "desc": it["desc"]} for it in pastry_items
    ]
    drinks_items = parse_numbered_items(REPO_ROOT / "cooking-study" / "drinks" / "STUDY_PLAN.md", "Learning Arcs")

    food_box = track_box(
        1,
        "Track 1 · Savory Food (food/)",
        "Savory Food: Technique-First Cooking",
        "Knife mechanics, heat & moisture control, seasoning architecture, sauces, and repeatable dish templates.",
        "cooking-study/food/STUDY_PLAN.md",
        "cooking-study/food/README.md",
        food_items,
        ("cooking-study/food/recipes/", "cooking-study/food/logs/"),
    )
    baking_box = track_box(
        2,
        "Track 2 · Baking (baking/)",
        "Baking: Bread & Pastries",
        "Parallel fermentation & gluten science alongside cold-fat pastry, custards, choux, foams, and lamination.",
        "cooking-study/baking/STUDY_PLAN.md",
        "cooking-study/baking/README.md",
        [
            {"num": it["num"], "title": it["title"], "desc": it["desc"]}
            for it in baking_items
        ],
        ("cooking-study/baking/bread/", "cooking-study/baking/pastries/"),
        prefix_code="",
    )
    drinks_box = track_box(
        3,
        "Track 3 · Drinks (drinks/)",
        "Drinks: Coffee & Tea",
        "Water chemistry & temperature baseline, one-variable coffee dial-in, gongfu/loose-leaf tea mastery, and cupping.",
        "cooking-study/drinks/STUDY_PLAN.md",
        "cooking-study/drinks/README.md",
        drinks_items,
        ("cooking-study/drinks/coffee/", "cooking-study/drinks/tea/"),
    )

    cooking_ref_html = ref_cards_for(
        [
            "cooking-study/README.md",
            "cooking-study/foundations/README.md",
            "cooking-study/food/README.md",
            "cooking-study/baking/README.md",
            "cooking-study/drinks/README.md",
        ],
        cooking_posix,
    )

    cooking_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Cooking Tracks &amp; Foundations · Learning Hub</title>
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
    <h1>Culinary Science, Baking &amp; Craft Tracks</h1>
    <p>Start in Unit 0 Foundations for transferable flavor and heat intuition, or jump directly into Savory Food, Baking (Bread &amp; Pastries), or Drinks (Coffee &amp; Tea).</p>
    <div class="hub-hero-actions">
      <a class="hub-btn primary" href="../docs/cooking-study/foundations/FLAVOR_AND_SENSORY.html">Start 0.1 Flavor &amp; Sensory →</a>
      <a class="hub-btn" href="../docs/cooking-study/foundations/HEAT_EXTRACTION_SCIENCE.html">0.2 Heat &amp; Extraction</a>
      <a class="hub-btn" href="../docs/cooking-study/foundations/TECHNIQUE_TOOLBOX.html">0.3 Technique Toolbox</a>
    </div>
  </section>

  <section class="curriculum-section">
    <div class="curriculum-section-head">
      <h2>Foundations &amp; Track Arcs</h2>
      <p>Unit 0 ready · 3 skill-building culinary tracks</p>
    </div>
    <div class="unit-stack">
      {unit0_cook_box}
      {food_box}
      {baking_box}
      {drinks_box}
    </div>
  </section>

  <section class="curriculum-section">
    <div class="curriculum-section-head">
      <h2>Workspace &amp; Track Overviews</h2>
      <p>Directory guides and logging conventions</p>
    </div>
    <div class="ref-shelf">
      {cooking_ref_html}
    </div>
  </section>
</main>
</body>
</html>
"""
    write_text(out_dir / cooking_posix, cooking_html)


def export_creativity_portal(out_dir: Path, docs_records: list[dict[str, str]]) -> None:
    """Copy Creativity Fast-Pass Quick-Check app and generate Two-Pass Spiral Creativity portal."""
    docs_by_rel = {d["rel_path"]: d for d in docs_records}

    # Copy Fast-Pass Quick-Check app
    qc_src = REPO_ROOT / "creativity-study" / "visualizers" / "fast-pass-quick-check.html"
    qc_dest = out_dir / "creativity" / "visualizers" / "fast-pass-quick-check.html"
    qc_dest.parent.mkdir(parents=True, exist_ok=True)
    raw_qc = qc_src.read_text(encoding="utf-8")
    strip_qc = (
        '<div style="background:#111827;color:#e5e7eb;padding:7px 14px;font-family:system-ui,sans-serif;font-size:13px;display:flex;gap:14px;align-items:center;border-bottom:1px solid #374151;flex-wrap:wrap;">'
        '<a href="../../index.html" style="color:#93c5fd;text-decoration:none;font-weight:700;">学 Learning Hub</a>'
        '<a href="../index.html" style="color:#d1d5db;text-decoration:none;">← Creativity Portal</a>'
        '<a href="../../docs/creativity-study/fast-pass/00-full-arc-map.html" style="color:#d1d5db;text-decoration:none;">Pass 1 Full-Arc Map</a>'
        "</div>"
    )
    if "<body>" in raw_qc:
        raw_qc = raw_qc.replace("<body>", f"<body>\n{strip_qc}", 1)
    write_text(qc_dest, raw_qc)

    creativity_posix = "creativity/index.html"

    def doc_link(rel_path: str) -> str | None:
        d = docs_by_rel.get(rel_path)
        return rel_href(creativity_posix, f"docs/{d['html_rel']}") if d else None

    def ref_cards_for(paths: list[str]) -> str:
        cards: list[str] = []
        for rpath in paths:
            d = docs_by_rel.get(rpath)
            if not d:
                continue
            href = html.escape(rel_href(creativity_posix, f"docs/{d['html_rel']}"))
            cards.append(
                f'<a class="hub-doc-link-card" href="{href}">'
                f'<span class="hub-doc-meta">{html.escape(d["rel_path"])}</span>'
                f'<span class="hub-doc-title">{html.escape(d["title"])}</span>'
                f'<span class="hub-doc-excerpt">{html.escape(d["excerpt"])}</span>'
                "</a>"
            )
        return "\n".join(cards)

    # Pass 1 · Fast-Pass Overview Arc (00–08)
    pass1_specs = [
        ("00", "Full-Arc Map: How Ideas Are Mapped, Fused, Lifted & Broken", "Two-Pass Spiral overview, optional Pass 1b valve, and all 7 families at a glance.", "creativity-study/fast-pass/00-full-arc-map.md", None),
        ("01", "Conceptual Spaces, Gravity Wells & Boden's Three Tiers", "Why brains and AIs collapse into clichés, Exploratory/Combinational/Transformational tiers, and Geneplore gears.", "creativity-study/fast-pass/01-foundations-conceptual-spaces.md", "fp-01"),
        ("02", "Dimensional Axes, Zwicky Boxes & Periodic-Table Gaps", "Orthogonal axes, Cross-Consistency Assessment, Mendeleev 2×2 analogy quads, seams, and MAP-Elites.", "creativity-study/fast-pass/02-space-mapping-and-periodic-gaps.md", "fp-02"),
        ("03", "Modifying One Idea Without Bloat (SIT, TRIZ & Variation)", "Closed-World SIT templates, TRIZ 4 Physical Separations, Design Heuristics, formal variation, and Janusian thinking.", "creativity-study/fast-pass/03-atomic-modification-operators.md", "fp-03"),
        ("04", "Fusing Ideas Without Mush (Blending, Bisociation & Bridges)", "Double-Scope blending, Koestler's Bisociation pivot, Synectics, Concept Slippage, and Hidden Bridges.", "creativity-study/fast-pass/04-synthesis-blending-and-analogy.md", "fp-04"),
        ("05", "Turning One Idea Into a Whole Family (Lifting & Algebra)", "Abstraction Laddering, Pólya Constants-to-Variables, Invariant Transplant, Concept Algebra, and Reification.", "creativity-study/fast-pass/05-generalization-lifting-and-algebra.md", "fp-05"),
        ("06", "Rewriting the Space (C-K Theory, Axioms & Constraints)", "C-K expansive partitions, Non-Euclidean Axiom Negation ripples, Oulipo constraints, and perspective lenses.", "creativity-study/fast-pass/06-rule-breaking-and-perspective-shifts.md", "fp-06"),
        ("07", "Beating Mode Collapse (Human + AI Ideation Craft)", "Typicality bias, Cliché Quarantine, Verbalized Tail Sampling, entropy audits, and the 4-Axis Fertility Rubric.", "creativity-study/fast-pass/07-human-ai-co-creation-and-anti-collapse.md", "fp-07"),
        ("08", "Bridge: From Pass 1 Overview to Active Creative Mastery", "Chaining 2–3 orthogonal operators, domain entry points, and choosing selective Pass 2 deep-dives.", "creativity-study/fast-pass/08-pass-2-studio-bridge.md", None),
    ]

    p1_rows: list[str] = []
    for code, title, desc, rel_path, qc_id in pass1_specs:
        dhref = doc_link(rel_path)
        actions: list[str] = []
        if dhref:
            actions.append(f'<a class="hub-btn primary" href="{html.escape(dhref)}">Read Briefing →</a>')
        if qc_id:
            actions.append(f'<a class="hub-btn" href="visualizers/fast-pass-quick-check.html#{html.escape(qc_id)}">Quick-Check ↗</a>')
        p1_rows.append(
            '<div class="module-row">'
            f'<span class="module-num">{html.escape(code)}</span>'
            '<div class="module-main">'
            f'<div class="module-title-line">{html.escape(title)} <span class="hub-pill status-ready">Ready</span></div>'
            f'<p class="module-meta">{html.escape(desc)}</p>'
            "</div>"
            f'<div class="module-actions">{"".join(actions)}</div>'
            "</div>"
        )

    pass1_box = (
        '<details class="unit-box" open>'
        "<summary>"
        '<div class="unit-summary-left">'
        '<span class="unit-chevron" aria-hidden="true">▶</span>'
        "<div>"
        '<div class="unit-eyebrow">Pass 1 · Fast-Pass Overview Arc</div>'
        '<h3 class="unit-summary-title">Seven-Family Landscape &amp; Operator Literacy (Zero Blocking Gates)</h3>'
        '<p class="unit-summary-sub">Sweep all 7 creativity families in ~10–15 min Step-by-Step briefings + 5-item Quick-Checks before diving deep</p>'
        "</div>"
        "</div>"
        '<div class="unit-summary-badges"><span class="hub-pill status-active">Start Here</span><span class="hub-pill">9 docs · 7 quick-checks</span></div>'
        "</summary>"
        f'<div class="unit-box-body"><div class="module-list">{"".join(p1_rows)}</div></div>'
        "</details>"
    )

    # Pass 2 · Selective Active Creative Mastery
    lesson1_href = doc_link("creativity-study/lessons/01-axes-and-periodic-tables.md")
    pass2_specs = [
        ("2.1", "Space Mapping, Zwicky Boxes & Periodic-Table Quads", "Full Pass 2 deep lesson with inline 2×2 Mendeleev quad diagrams and hands-on synthesis prompt.", lesson1_href, True),
        ("2.2", "Closed-World Modifications (SIT, TRIZ & Formal Variation)", "On-demand deep lesson + live sprint when you target atomic modifications.", None, False),
        ("2.3", "Double-Scope Blending, Bisociation & Hidden Bridges", "On-demand deep lesson + live sprint for non-mush cross-domain synthesis.", None, False),
        ("2.4", "Generalization, Parameterization & Concept Algebra", "On-demand deep lesson + live sprint for turning one idea into a whole family.", None, False),
        ("2.5", "C-K Expansive Partitions, Axiom Negation & Enabling Constraints", "On-demand deep lesson + live sprint for rewriting the rules of a space.", None, False),
    ]
    p2_rows: list[str] = []
    for code, title, desc, lhref, ready in pass2_specs:
        badge = '<span class="hub-pill status-ready">Ready</span>' if ready else '<span class="hub-pill status-planned">On Demand</span>'
        act = f'<a class="hub-btn primary" href="{html.escape(lhref)}">Read Lesson 1 →</a>' if lhref else '<span class="hub-pill status-planned">Unlock in Pass 2</span>'
        p2_rows.append(
            f'<div class="module-row{" is-planned" if not ready else ""}">'
            f'<span class="module-num">{html.escape(code)}</span>'
            '<div class="module-main">'
            f'<div class="module-title-line">{html.escape(title)} {badge}</div>'
            f'<p class="module-meta">{html.escape(desc)}</p>'
            "</div>"
            f'<div class="module-actions">{act}</div>'
            "</div>"
        )

    pass2_box = (
        '<details class="unit-box" open>'
        "<summary>"
        '<div class="unit-summary-left">'
        '<span class="unit-chevron" aria-hidden="true">▶</span>'
        "<div>"
        '<div class="unit-eyebrow">Pass 2 · Selective Active Mastery</div>'
        '<h3 class="unit-summary-title">Deep Lessons &amp; Live Creative Sprints</h3>'
        '<p class="unit-summary-sub">Enter any family pulled by your music, writing, games, UI, or cooking work (or use Pass 1b deep-reads first)</p>'
        "</div>"
        "</div>"
        '<div class="unit-summary-badges"><span class="hub-pill">Lesson 1 Ready</span><span class="hub-pill">5 tracks</span></div>'
        "</summary>"
        f'<div class="unit-box-body"><div class="module-list">{"".join(p2_rows)}</div></div>'
        "</details>"
    )

    creativity_ref_html = ref_cards_for(
        [
            "creativity-study/foundations/HOW_IDEAS_EMERGE.md",
            "creativity-study/foundations/IDEA_OPERATORS_TOOLBOX.md",
            "creativity-study/STUDY_PLAN.md",
            "creativity-study/README.md",
        ]
    )

    arc_href = html.escape(doc_link("creativity-study/fast-pass/00-full-arc-map.md") or "../docs/index.html")
    l1_btn_href = html.escape(lesson1_href or "../docs/index.html")

    creativity_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Creativity &amp; Systematic Ideation · Learning Hub</title>
  <link rel="icon" href="../hub/icons/icon.svg" type="image/svg+xml" />
  <link rel="manifest" href="../manifest.webmanifest" />
  <link rel="stylesheet" href="../hub/hub.css" />
  <script defer src="../hub/sync.js"></script>
  <script defer src="../hub/hub.js"></script>
</head>
<body class="hub-page">
{build_hub_strip(creativity_posix, "creativity", show_theme_btn=True)}
<main class="hub-container">
  <section class="hub-hero">
    <h1>Creativity &amp; Systematic Ideation</h1>
    <p>A Two-Pass Spiral for understanding how new ideas emerge—sweeping all seven ideation families fast in Pass 1 before diving deep on the techniques you want to master in Pass 2.</p>
    <div class="hub-hero-actions">
      <a class="hub-btn primary" href="{arc_href}">Start Pass 1: Full-Arc Map →</a>
      <a class="hub-btn" href="visualizers/fast-pass-quick-check.html#fp-01">Fast-Pass Quick-Checks ↗</a>
      <a class="hub-btn" href="{l1_btn_href}">Pass 2 Lesson 1: Axes &amp; Periodic Tables</a>
    </div>
  </section>

  <section class="curriculum-section">
    <div class="curriculum-section-head">
      <h2>Two-Pass Spiral Curriculum</h2>
      <p>Pass 1 builds landscape literacy across all seven families; Pass 2 builds active creative reflex selectively</p>
    </div>
    <div class="unit-stack">
      {pass1_box}
      {pass2_box}
    </div>
  </section>

  <section class="curriculum-section">
    <div class="curriculum-section-head">
      <h2>Foundations &amp; Operator Toolbox</h2>
      <p>Mental models, symptom-based operator lookups, and Two-Pass study roadmap</p>
    </div>
    <div class="ref-shelf">
      {creativity_ref_html}
    </div>
  </section>
</main>
</body>
</html>
"""
    write_text(out_dir / creativity_posix, creativity_html)


def chunk_rendered_doc(body_html: str) -> tuple[str, list[dict[str, Any]]]:
    """Split top-level rendered Markdown HTML at <h2> boundaries into structured section dicts."""
    lines = body_html.splitlines()
    intro_lines: list[str] = []
    sections: list[dict[str, Any]] = []
    cur_sec: dict[str, Any] | None = None
    in_pre = False
    bq_depth = 0
    h2_re = re.compile(r'^<h2 id="([^"]+)">(.*?)</h2>$')

    for line in lines:
        if not in_pre:
            m = h2_re.match(line.strip()) if bq_depth == 0 else None
            if m:
                if cur_sec is not None:
                    sections.append(cur_sec)
                raw_slug = html.unescape(m.group(1))
                plain_title = html.unescape(re.sub(r"<[^>]+>", "", m.group(2))).strip()
                cur_sec = {
                    "id": raw_slug,
                    "title": plain_title,
                    "lines": [line],
                }
                continue

        if "<pre" in line:
            in_pre = True
        if "</pre>" in line:
            in_pre = False
        if not in_pre:
            bq_depth += line.count("<blockquote") - line.count("</blockquote>")
            if bq_depth < 0:
                bq_depth = 0

        if cur_sec is None:
            intro_lines.append(line)
        else:
            cur_sec["lines"].append(line)

    if cur_sec is not None:
        sections.append(cur_sec)

    def strip_edge_hrs(chunk_lines: list[str]) -> str:
        buf = list(chunk_lines)
        while buf and (not buf[0].strip() or buf[0].strip() == "<hr />"):
            buf.pop(0)
        while buf and (not buf[-1].strip() or buf[-1].strip() == "<hr />"):
            buf.pop()
        return "\n".join(buf)

    intro_html = strip_edge_hrs(intro_lines)
    out_sections: list[dict[str, Any]] = []
    for sec in sections:
        sec_html = strip_edge_hrs(sec["lines"])
        plain_body = re.sub(r"<[^>]+>", " ", sec_html)
        words = len(plain_body.split())
        read_min = max(1, round(words / 180))
        out_sections.append(
            {
                "id": sec["id"],
                "title": sec["title"],
                "html": sec_html,
                "words": words,
                "read_min": read_min,
            }
        )
    return intro_html, out_sections


def render_curated_docs(out_dir: Path) -> list[dict[str, str]]:
    """Render all non-excluded Markdown docs into dist/docs/ with KaTeX math support & Step-by-Step pacing."""
    md_files = discover_curated_markdown()
    included_set = {p.as_posix() for p in md_files}
    docs_records: list[dict[str, str]] = []

    domain_crumb_map = {
        "language-study": ("Language Studio", "language/index.html"),
        "math-study": ("Math Units", "math/index.html"),
        "music-study": ("Music Units", "music/index.html"),
        "cooking-study": ("Cooking Tracks", "cooking/index.html"),
        "creativity-study": ("Creativity", "creativity/index.html"),
    }
    reference_index_names = {
        "README.md",
        "SYLLABUS.md",
        "PROOF_TOOLBOX.md",
        "TECHNIQUE_TOOLBOX.md",
        "SOUND_DESIGN_TOOLBOX.md",
        "IDEA_OPERATORS_TOOLBOX.md",
    }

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
                return rel_href(out_posix, "math/studio.html") + frag_sfx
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
        elif top_dir == "creativity-study":
            active_nav = "creativity"

        hub_css_href = html.escape(rel_href(out_posix, "hub/hub.css"))
        hub_js_src = html.escape(rel_href(out_posix, "hub/hub.js"))
        sync_js_src = html.escape(rel_href(out_posix, "hub/sync.js"))
        manifest_href = html.escape(rel_href(out_posix, "manifest.webmanifest"))
        icon_href = html.escape(rel_href(out_posix, "hub/icons/icon.svg"))
        katex_css_href = html.escape(rel_href(out_posix, "math/vendor/katex/katex.min.css"))
        katex_js_src = html.escape(rel_href(out_posix, "math/vendor/katex/katex.min.js"))
        katex_auto_src = html.escape(rel_href(out_posix, "math/vendor/katex/contrib/auto-render.min.js"))

        # Breadcrumbs
        crumbs = [f'<a href="{html.escape(rel_href(out_posix, "index.html"))}">Hub</a>']
        if top_dir in domain_crumb_map:
            d_label, d_target = domain_crumb_map[top_dir]
            crumbs.append(f'<a href="{html.escape(rel_href(out_posix, d_target))}">{html.escape(d_label)}</a>')
        else:
            crumbs.append(f'<a href="{html.escape(rel_href(out_posix, "docs/index.html"))}">Library</a>')
        crumbs.append(f'<span>{html.escape(rel_posix)}</span>')

        intro_html, sections = chunk_rendered_doc(body_html)
        body_cls = "hub-page"
        if len(sections) >= 2:
            total_words = sum(s["words"] for s in sections)
            doc_name = Path(rel_posix).name
            is_reference_index = doc_name in reference_index_names
            is_lesson_like = any(
                seg in rel_posix for seg in ("/lessons/", "/bridges/", "/foundations/", "/exercises/", "/fast-pass/")
            )
            default_mode = "step" if (not is_reference_index and (is_lesson_like or total_words >= 450)) else "full"
            if default_mode == "step":
                body_cls = "hub-page doc-focus-mode"
            total_secs = len(sections)
            opt_html = "\n".join(
                f'      <option value="{idx}">{idx + 1}. {html.escape(sec["title"])} (~{sec["read_min"]} min)</option>'
                for idx, sec in enumerate(sections)
            )
            first_min = sections[0]["read_min"]
            reading_bar_html = (
                f'<div class="doc-reading-bar" data-default-mode="{default_mode}" data-total-sections="{total_secs}">\n'
                '  <div class="doc-reading-top">\n'
                '    <div class="doc-mode-group" role="group" aria-label="Reading layout">\n'
                '      <button type="button" class="doc-mode-btn" data-doc-mode="step">Step-by-Step</button>\n'
                '      <button type="button" class="doc-mode-btn" data-doc-mode="full">Full Page</button>\n'
                "    </div>\n"
                '    <select id="docSectionSelect" class="doc-jump-select" aria-label="Jump to section">\n'
                f"{opt_html}\n"
                "    </select>\n"
                f'    <span id="docProgressLabel" class="doc-progress-label">Part 1 of {total_secs} · ~{first_min} min read</span>\n'
                "  </div>\n"
                '  <div class="doc-progress-track" aria-hidden="true"><div id="docProgressFill" class="doc-progress-fill"></div></div>\n'
                "</div>\n"
            )
            header_html = f'<header class="doc-header-card">\n{intro_html}\n</header>\n' if intro_html else ""
            sec_blocks: list[str] = []
            for idx, sec in enumerate(sections):
                active_cls = " is-active-section" if idx == 0 else ""
                kicker = f'<div class="doc-section-kicker">Part {idx + 1} of {total_secs} · ~{sec["read_min"]} min read</div>'
                sec_blocks.append(
                    f'<section class="doc-section{active_cls}" data-section-idx="{idx}" '
                    f'data-section-id="{html.escape(sec["id"])}" '
                    f'data-section-title="{html.escape(sec["title"])}" '
                    f'data-read-min="{sec["read_min"]}">\n'
                    f"{kicker}\n"
                    f'{sec["html"]}\n'
                    "</section>"
                )
            pager_html = (
                '<nav class="doc-pager" id="docPager" aria-label="Section navigation">\n'
                '  <button type="button" class="hub-btn" id="docPrevBtn">← Previous</button>\n'
                f'  <span class="doc-pager-count" id="docPagerCount">Part 1 of {total_secs}</span>\n'
                '  <button type="button" class="hub-btn primary" id="docNextBtn">Next →</button>\n'
                "</nav>\n"
            )
            article_inner = header_html + reading_bar_html + "\n".join(sec_blocks) + "\n" + pager_html
        else:
            article_inner = f'<div class="doc-single-card">\n{body_html}\n</div>'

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
<body class="{body_cls}">
{build_hub_strip(out_posix, active_nav, show_theme_btn=True)}
<main class="hub-doc-shell">
  <div class="hub-breadcrumbs">{" / ".join(crumbs)}</div>
  <article class="hub-prose">
{article_inner}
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


def build_discover_feed(
    out_dir: Path, math_sets: list[dict[str, Any]], docs_records: list[dict[str, str]]
) -> int:
    """Build cross-subject Discover Feed catalog (dist/hub/discover.json) and return ready card count."""
    docs_by_rel = {d["rel_path"]: d for d in docs_records}
    set_ids = {s["id"] for s in math_sets}
    cards: list[dict[str, Any]] = []

    def clip_hook(text: str, max_len: int = 200) -> str:
        clean = humanize_md_text(text)
        if not clean:
            return ""
        # Pick up to first 2 sentences for calm scannability
        sents = re.split(r"(?<=[.!?])\s+", clean)
        picked: list[str] = []
        for s in sents[:2]:
            candidate = " ".join(picked + [s]).strip()
            if len(candidate) <= max_len:
                picked.append(s)
            elif not picked:
                picked.append(s)
                break
            else:
                break
        res = " ".join(picked).strip()
        if len(res) > max_len:
            res = res[: max_len - 1].rsplit(" ", 1)[0].rstrip(",;:") + "…"
        return res

    # ---- 1. Languages (Concept Labs, Immersion Stories, Feed, Drills) ----
    gm_path = REPO_ROOT / "language-study" / "japanese" / "data" / "grammar-map.json"
    labs_path = REPO_ROOT / "language-study" / "japanese" / "data" / "concept-labs.json"
    concepts_by_id: dict[str, dict[str, Any]] = {}
    if gm_path.is_file():
        gm = json.loads(gm_path.read_text(encoding="utf-8"))
        for c in gm.get("concepts", []):
            if isinstance(c, dict) and c.get("id"):
                concepts_by_id[c["id"]] = c

    if labs_path.is_file():
        labs_obj = json.loads(labs_path.read_text(encoding="utf-8")).get("labs", {})
        for gid, lab in labs_obj.items():
            concept = concepts_by_id.get(gid, {})
            title = concept.get("title") or gid
            tags = [t for t in (concept.get("jlpt_band"), f"§{concept['section']}" if concept.get("section") else "") if t]
            cards.append(
                {
                    "id": f"lang-lab-{gid}",
                    "domain": "Languages",
                    "domain_key": "language",
                    "kind": "Concept Lab",
                    "status": "ready",
                    "title": title,
                    "hook": clip_hook(lab.get("hook_conflict") or concept.get("mental_model") or ""),
                    "time_hint": "5 min lab",
                    "href": f"language/index.html?lab={gid}",
                    "cta": "Open Concept Lab →",
                    "secondary_href": "language/index.html?view=grammar",
                    "secondary_cta": "Grammar Map",
                    "tags": tags,
                }
            )

    passages_dir = REPO_ROOT / "language-study" / "japanese" / "passages"
    if passages_dir.is_dir():
        for pfile in sorted(passages_dir.glob("*.json")):
            pdata = json.loads(pfile.read_text(encoding="utf-8"))
            pid = pdata.get("id") or pfile.stem
            title_jp = pdata.get("title") or pid
            title_en = pdata.get("title_en") or ""
            full_title = f"{title_jp} — {title_en}" if title_en else title_jp
            sents = pdata.get("sentences") or []
            hook_src = pdata.get("summary") or (sents[0].get("translation") if sents else "") or ""
            tags = [t for t in (pdata.get("level"), pdata.get("genre")) if t]
            cards.append(
                {
                    "id": f"lang-story-{pid}",
                    "domain": "Languages",
                    "domain_key": "language",
                    "kind": "Immersion Story",
                    "status": "ready",
                    "title": full_title,
                    "hook": clip_hook(hook_src),
                    "time_hint": f"{len(sents)} sentences · audio",
                    "href": f"language/index.html?passage={pid}",
                    "cta": "Read & Listen →",
                    "secondary_href": "language/index.html?view=feed",
                    "secondary_cta": "Timeline Feed",
                    "tags": tags,
                }
            )

    cards.append(
        {
            "id": "lang-timeline-feed",
            "domain": "Languages",
            "domain_key": "language",
            "kind": "Micro-Practice",
            "status": "ready",
            "title": "Japanese Timeline Anki Feed",
            "hook": "Flip through quick bite-sized sentences, struggled Kaishi words, and grammar contrasts—complete with 1-tap spaced resurfacing and JLPT filters.",
            "time_hint": "2 min burst",
            "href": "language/index.html?view=feed",
            "cta": "Open Timeline Feed →",
            "secondary_href": "language/index.html?view=study-path",
            "secondary_cta": "Study Path",
            "tags": ["1,230 cards", "Spaced Review"],
        }
    )
    cards.append(
        {
            "id": "lang-unit1-drills",
            "domain": "Languages",
            "domain_key": "language",
            "kind": "Active Drills",
            "status": "ready",
            "title": "Unit 1 Sentence Pattern Drills",
            "hook": "Sharpen particles, te-form chaining, and nuance contrasts with native audio, cloze prompts, Parsons ordering, and spot-the-bug puzzles.",
            "time_hint": "48 drills",
            "href": "language/index.html?view=practice",
            "cta": "Start Drills →",
            "secondary_href": "language/index.html?unit=unit-1",
            "secondary_cta": "Choose Act",
            "tags": ["N5 / N4", "Interactive"],
        }
    )

    # ---- 2. Math (Pass 1 Fast-Pass Arc, Lessons, Visualizers, Practice Studio, Toolbox, Planned) ----
    if "math-study/tracks/schroder-analysis/fast-pass/00-full-arc-map.md" in docs_by_rel:
        d = docs_by_rel["math-study/tracks/schroder-analysis/fast-pass/00-full-arc-map.md"]
        cards.append(
            {
                "id": "math-fast-pass-arc",
                "domain": "Math",
                "domain_key": "math",
                "kind": "Pass 1 Reading Arc",
                "status": "ready",
                "title": "Fast-Pass Full Arc: Counting to Graduate Analysis",
                "hook": "Sweep all 8 phases for reading fluency first—zero prerequisite deadlocks—before tackling active proof writing.",
                "time_hint": "10 min map · 8 briefings",
                "href": f"docs/{d['html_rel']}",
                "cta": "Open Full-Arc Map →",
                "secondary_href": "math/index.html",
                "secondary_cta": "Math Units",
                "tags": ["Fast-Pass", "Phases 1–8"],
            }
        )

    if "math-study/tracks/schroder-analysis/fast-pass/09-quests-abd-bridge.md" in docs_by_rel:
        d = docs_by_rel["math-study/tracks/schroder-analysis/fast-pass/09-quests-abd-bridge.md"]
        cards.append(
            {
                "id": "math-fast-pass-bridge",
                "domain": "Math",
                "domain_key": "math",
                "kind": "Capstone Bridge",
                "status": "ready",
                "title": "From Analysis into Topology, Functional Analysis & Probability",
                "hook": "See how quotients, preimages, Banach contractions, Stokes, and Lebesgue slicing open graduate worlds—and route Pass 2.",
                "time_hint": "10 min read",
                "href": f"docs/{d['html_rel']}",
                "cta": "Read Bridge →",
                "secondary_href": "math/index.html",
                "secondary_cta": "Math Units",
                "tags": ["Quests A/B/D", "Routing"],
            }
        )

    if "math-study/tracks/schroder-analysis/lessons/01-1-equivalence-and-infinity.md" in docs_by_rel:
        d = docs_by_rel["math-study/tracks/schroder-analysis/lessons/01-1-equivalence-and-infinity.md"]
        mod1_set = "02-module-1-1-equivalence-infinity" if "02-module-1-1-equivalence-infinity" in set_ids else None
        cards.append(
            {
                "id": "math-mod-1-1",
                "domain": "Math",
                "domain_key": "math",
                "kind": "Analysis Lesson",
                "status": "ready",
                "title": "Module 1.1: Equivalence Relations, Quotients & Infinity",
                "hook": "Why 1/2 and 2/4 are 'the same' without equality—and how Cantor's diagonal mirror splinters infinity into strictly larger worlds.",
                "time_hint": "Step-by-Step · 5 parts",
                "href": f"docs/{d['html_rel']}",
                "cta": "Read Lesson →",
                "secondary_href": f"math/studio.html?set={mod1_set}" if mod1_set else "math/index.html",
                "secondary_cta": "Practice Set" if mod1_set else "Math Units",
                "tags": ["AN-1.1", "AN-1.2"],
            }
        )

    if (out_dir / "math" / "visualizers" / "01-cantor-diagonal-explorer.html").is_file():
        cards.append(
            {
                "id": "math-vis-cantor",
                "domain": "Math",
                "domain_key": "math",
                "kind": "Interactive Visualizer",
                "status": "ready",
                "title": "Cantor Diagonal Explorer & Countable Grid",
                "hook": "Try trapping Cantor's rebel decimal on any row, toggle the .999… edge-case trap, and walk the rational numbers diagonally.",
                "time_hint": "3 min sandbox",
                "href": "math/visualizers/01-cantor-diagonal-explorer.html",
                "cta": "Launch Explorer ↗",
                "secondary_href": "math/index.html",
                "secondary_cta": "Math Units",
                "tags": ["Visual Lab", "AN-1.2"],
            }
        )

    if "math-study/bridges/01-pre-phase-1-bridge.md" in docs_by_rel:
        d = docs_by_rel["math-study/bridges/01-pre-phase-1-bridge.md"]
        b_set = "01-bridge-pre-phase-1" if "01-bridge-pre-phase-1" in set_ids else None
        cards.append(
            {
                "id": "math-bridge-01",
                "domain": "Math",
                "domain_key": "math",
                "kind": "Bridge Refresher",
                "status": "ready",
                "title": "Bridge 01: Why Backward Preimages & Detours Rule Analysis",
                "hook": "Why pulling sets backward preserves intersections when pushing forward collides, plus the stepping-stone Triangle Inequality move.",
                "time_hint": "Step-by-Step · 5 parts",
                "href": f"docs/{d['html_rel']}",
                "cta": "Read Bridge →",
                "secondary_href": f"math/studio.html?set={b_set}" if b_set else "math/index.html",
                "secondary_cta": "Practice Bridge" if b_set else "Math Units",
                "tags": ["PR-06", "PR-07b"],
            }
        )

    if "00-diagnostic-clusters-2-5" in set_ids:
        diag_doc = docs_by_rel.get("math-study/diagnostics/00-baseline-diagnostic.md")
        cards.append(
            {
                "id": "math-diag-00",
                "domain": "Math",
                "domain_key": "math",
                "kind": "Practice Studio",
                "status": "ready",
                "title": "Baseline Diagnostic: Clusters 2–5",
                "hook": "Warm up proof primitives, functions, series intuition, and multivariable readiness inside KaTeX & MathLive Practice Studio.",
                "time_hint": "Interactive set",
                "href": "math/studio.html?set=00-diagnostic-clusters-2-5",
                "cta": "Open Studio →",
                "secondary_href": f"docs/{diag_doc['html_rel']}" if diag_doc else "math/index.html",
                "secondary_cta": "Overview" if diag_doc else "Math Units",
                "tags": ["MathLive", "Parsons"],
            }
        )

    if "math-study/PROOF_TOOLBOX.md" in docs_by_rel:
        d = docs_by_rel["math-study/PROOF_TOOLBOX.md"]
        cards.append(
            {
                "id": "math-toolbox",
                "domain": "Math",
                "domain_key": "math",
                "kind": "Reference Toolbox",
                "status": "ready",
                "title": "Proof Toolbox (MOVE-01 to MOVE-20)",
                "hook": "Browse the tactical triggers behind rigorous proofs—contrapositives, ε-budget splitting, adversaries, and completeness—so proofs feel learnable.",
                "time_hint": "Quick lookup",
                "href": f"docs/{d['html_rel']}",
                "cta": "Open Toolbox →",
                "secondary_href": "math/index.html",
                "secondary_cta": "Math Units",
                "tags": ["Heuristics"],
            }
        )

    planned_added = 0
    for phase in parse_math_syllabus():
        for mod in phase["modules"]:
            if mod["code"] == "1.1":
                continue
            cards.append(
                {
                    "id": f"math-planned-{mod['code'].replace('.', '-')}",
                    "domain": "Math",
                    "domain_key": "math",
                    "kind": f"Upcoming · Phase {phase['num']}",
                    "status": "planned",
                    "title": f"Module {mod['code']}: {mod['title']}",
                    "hook": clip_hook(
                        f"Covers {mod['concepts']} in Phase {phase['num']} ({phase['title']})"
                        + (f", paired with {mod['visualizer']}." if mod["visualizer"] else ".")
                    ),
                    "time_hint": "On Roadmap",
                    "href": "math/index.html",
                    "cta": "View Phase Map →",
                    "tags": [c.strip() for c in mod["concepts"].split(",")[:2] if c.strip()],
                }
            )
            planned_added += 1
            if planned_added >= 4:
                break
        if planned_added >= 4:
            break

    # ---- 3. Music & Sound Design ----
    if "music-study/sound-design/lessons/01-bouncy-90s-electronic-bass.md" in docs_by_rel:
        d = docs_by_rel["music-study/sound-design/lessons/01-bouncy-90s-electronic-bass.md"]
        cards.append(
            {
                "id": "music-lesson-01",
                "domain": "Music",
                "domain_key": "music",
                "kind": "Sound Design Lesson",
                "status": "ready",
                "title": "Why 90s Electronic Basses Bounce (Pigments 7)",
                "hook": "Bounce isn't a waveform—it is rapid spectral recoil, a resonant vowel formant gliding downward, and tiny air pockets between notes.",
                "time_hint": "Step-by-Step · 7 parts",
                "href": f"docs/{d['html_rel']}",
                "cta": "Read Lesson 1 →",
                "secondary_href": "music/visualizers/bouncy-bass-lab.html",
                "secondary_cta": "Bouncy Bass Lab ↗",
                "tags": ["Pigments 7", "Stage 1"],
            }
        )

    if (out_dir / "music" / "visualizers" / "bouncy-bass-lab.html").is_file():
        cards.append(
            {
                "id": "music-bass-lab",
                "domain": "Music",
                "domain_key": "music",
                "kind": "Interactive Synth Lab",
                "status": "ready",
                "title": "Bouncy Bass Web Audio Synth & FFT Lab",
                "hook": "Toggle Raw Saw, Rubbery 90s Bounce, and TX81Z FM Slap while moving one knob at a time against a live harmonic spectrum.",
                "time_hint": "3 min ear lab",
                "href": "music/visualizers/bouncy-bass-lab.html",
                "cta": "Play Live Synth ↗",
                "secondary_href": "music/index.html",
                "secondary_cta": "Music Units",
                "tags": ["Web Audio", "FFT"],
            }
        )

    if "music-study/foundations/SYNTHESIS_MENTAL_MODEL.md" in docs_by_rel:
        d = docs_by_rel["music-study/foundations/SYNTHESIS_MENTAL_MODEL.md"]
        cards.append(
            {
                "id": "music-synthesis-model",
                "domain": "Music",
                "domain_key": "music",
                "kind": "Foundations Guide",
                "status": "ready",
                "title": "The Synthesis Mental Model (Zero Unlearning)",
                "hook": "Why every Pigments engine boils down to five calm roles—Source, Shaper, Contour, Modulators, and Mono Anchor + Lush Halo.",
                "time_hint": "Step-by-Step · 4 parts",
                "href": f"docs/{d['html_rel']}",
                "cta": "Read Framework →",
                "secondary_href": "music/index.html",
                "secondary_cta": "Music Units",
                "tags": ["Architecture"],
            }
        )

    if "music-study/foundations/SOUND_DESIGN_TOOLBOX.md" in docs_by_rel:
        d = docs_by_rel["music-study/foundations/SOUND_DESIGN_TOOLBOX.md"]
        cards.append(
            {
                "id": "music-toolbox",
                "domain": "Music",
                "domain_key": "music",
                "kind": "Diagnostic Toolbox",
                "status": "ready",
                "title": "Sound Design Diagnostic Toolbox",
                "hook": "Match what your ear hears ('stiff wood', 'sub disappears in stereo', 'too acid') straight to one targeted knob fix in Pigments 7.",
                "time_hint": "Quick lookup",
                "href": f"docs/{d['html_rel']}",
                "cta": "Open Toolbox →",
                "secondary_href": "music/index.html",
                "secondary_cta": "Music Units",
                "tags": ["Troubleshooting"],
            }
        )

    for st in parse_music_stages():
        if st["num"] == 1:
            continue
        cards.append(
            {
                "id": f"music-stage-{st['num']}",
                "domain": "Music",
                "domain_key": "music",
                "kind": f"Upcoming · Stage {st['num']}",
                "status": "planned",
                "title": f"Stage {st['num']}: {st['title']}",
                "hook": clip_hook(" · ".join(it["title"] for it in st["items"][:2])),
                "time_hint": f"{len(st['items'])} topics",
                "href": "music/index.html",
                "cta": "Explore Stages →",
                "tags": ["FL Studio 2026"],
            }
        )

    # ---- 4. Cooking & Foundations ----
    cook_guides = [
        (
            "cook-flavor",
            "cooking-study/foundations/FLAVOR_AND_SENSORY.md",
            "0.1 Flavor & Sensory Mental Models",
            "Break any dish or brew cleanly along Salt, Acid, Sweet, Bitter, Umami, retronasal aroma, and texture contrast instead of guessing.",
            ["Sensory", "Food · Drinks"],
        ),
        (
            "cook-heat",
            "cooking-study/foundations/HEAT_EXTRACTION_SCIENCE.md",
            "0.2 Heat, Moisture & Extraction Science",
            "See why the 100°C steam ceiling blocks browning, how hydration × fat shapes doughs from shortcrust to choux, and how coffee/tea extract in stages.",
            ["Physics", "Baking · Coffee"],
        ),
        (
            "cook-toolbox",
            "cooking-study/foundations/TECHNIQUE_TOOLBOX.md",
            "0.3 Culinary Technique & Diagnostic Toolbox",
            "Instant symptom-to-fix cards covering flat soups, fool's crumb loaves, sour under-extracted coffee, and astringent green tea.",
            ["Diagnostics"],
        ),
        (
            "cook-track-food",
            "cooking-study/food/STUDY_PLAN.md",
            "Track 1: Savory Food Skill Arcs",
            "Five modular skill arcs from knife ergonomics and heat control to layered seasoning, pan sauces, and repeatable dish templates.",
            ["Savory Track"],
        ),
        (
            "cook-track-baking",
            "cooking-study/baking/STUDY_PLAN.md",
            "Track 2: Baking (Bread & Pastries)",
            "Parallel arcs covering hydration & fermentation reading alongside cold-fat pastry crusts, custards, choux, and laminated dough.",
            ["Bread & Pastry"],
        ),
        (
            "cook-track-drinks",
            "cooking-study/drinks/STUDY_PLAN.md",
            "Track 3: Craft Drinks (Coffee & Tea)",
            "Water chemistry baselines, one-variable coffee dial-in, tea oxidation × temperature matching, and side-by-side palate tasting.",
            ["Coffee & Tea"],
        ),
    ]
    for cid, rpath, title, hook, tags in cook_guides:
        d = docs_by_rel.get(rpath)
        if not d:
            continue
        cards.append(
            {
                "id": cid,
                "domain": "Cooking",
                "domain_key": "cooking",
                "kind": "Culinary Track" if "STUDY_PLAN" in rpath else "Foundations Guide",
                "status": "ready",
                "title": title,
                "hook": hook,
                "time_hint": "3 min read",
                "href": f"docs/{d['html_rel']}",
                "cta": "Open Track Plan →" if "STUDY_PLAN" in rpath else "Read Guide →",
                "secondary_href": "cooking/index.html",
                "secondary_cta": "All Cooking Tracks",
                "tags": tags,
            }
        )

    # ---- 5. Creativity & Systematic Ideation ----
    if "creativity-study/fast-pass/00-full-arc-map.md" in docs_by_rel:
        d = docs_by_rel["creativity-study/fast-pass/00-full-arc-map.md"]
        cards.append(
            {
                "id": "creativity-fast-pass-arc",
                "domain": "Creativity",
                "domain_key": "creativity",
                "kind": "Pass 1 · Fast-Pass",
                "status": "ready",
                "title": "Two-Pass Creativity Arc: Seven Families in One Sweep",
                "hook": "Map conceptual spaces, Mendeleev periodic quads, SIT/TRIZ operators, double-scope blends, lifting, axiom breaks, and AI anti-collapse in 10–15 min briefings.",
                "time_hint": "10–15 min / briefing",
                "href": f"docs/{d['html_rel']}",
                "cta": "Open Full-Arc Map →",
                "secondary_href": "creativity/index.html",
                "secondary_cta": "Creativity Portal",
                "tags": ["Pass 1", "7 Briefings"],
            }
        )
    cards.append(
        {
            "id": "creativity-fast-pass-checks",
            "domain": "Creativity",
            "domain_key": "creativity",
            "kind": "Interactive Quick-Check",
            "status": "ready",
            "title": "Creativity Fast-Pass Quick-Checks (35 Items)",
            "hook": "Spot cliché gravity wells, complete 2×2 Mendeleev quads, separate Double-Scope blends from skins, and diagnose LLM mode collapse across 7 sets.",
            "time_hint": "3 min / set",
            "href": "creativity/visualizers/fast-pass-quick-check.html#fp-01",
            "cta": "Launch Quick-Checks ↗",
            "secondary_href": "creativity/index.html",
            "secondary_cta": "Creativity Portal",
            "tags": ["Zero-Spoiler", "Offline App"],
        }
    )
    if "creativity-study/lessons/01-axes-and-periodic-tables.md" in docs_by_rel:
        d = docs_by_rel["creativity-study/lessons/01-axes-and-periodic-tables.md"]
        cards.append(
            {
                "id": "creativity-lesson-01",
                "domain": "Creativity",
                "domain_key": "creativity",
                "kind": "Pass 2 · Deep Lesson",
                "status": "ready",
                "title": "Lesson 1: Dimensional Axes & Periodic-Table Gaps",
                "hook": "Decompose crowded genres into orthogonal axes, prune only real impossibilities, and use 2×2 analogy quads to predict unbuilt ideas.",
                "time_hint": "8 min read",
                "href": f"docs/{d['html_rel']}",
                "cta": "Read Lesson 1 →",
                "secondary_href": "creativity/index.html",
                "secondary_cta": "Creativity Portal",
                "tags": ["Zwicky Box", "Periodic Table"],
            }
        )

    # ---- 6. Cross-Domain Connections ----
    cc_path = REPO_ROOT / "CROSS_CONNECTIONS.md"
    if cc_path.is_file() and "CROSS_CONNECTIONS.md" in docs_by_rel:
        cur_heading: str | None = None
        cur_bullets: list[str] = []

        def flush_thread() -> None:
            if not cur_heading:
                return
            slug = md_render.slugify(cur_heading)
            hook = clip_hook(" ".join(cur_bullets))
            cards.append(
                {
                    "id": f"cross-{slug}",
                    "domain": "Cross-Domain",
                    "domain_key": "cross",
                    "kind": "Mental Bridge",
                    "status": "ready",
                    "title": humanize_md_text(cur_heading),
                    "hook": hook,
                    "time_hint": "2 min insight",
                    "href": f"docs/CROSS_CONNECTIONS.html#{slug}",
                    "cta": "Explore Thread →",
                    "secondary_href": "docs/LEARNING_SYSTEM.html",
                    "secondary_cta": "System Rules",
                    "tags": ["All Subjects"],
                }
            )

        for raw_line in cc_path.read_text(encoding="utf-8").splitlines():
            sline = raw_line.strip()
            m_th = re.match(r"^###\s+(Thread\s+.+)$", sline)
            if m_th:
                flush_thread()
                cur_heading = m_th.group(1).strip()
                cur_bullets = []
                continue
            if sline.startswith("## ") or sline == "---":
                flush_thread()
                cur_heading = None
                cur_bullets = []
                continue
            if cur_heading and sline.startswith("- "):
                cur_bullets.append(sline[2:].strip())
        flush_thread()

    write_json(out_dir / "hub" / "discover.json", {"cards": cards})
    return sum(1 for c in cards if c.get("status") == "ready")


def build_hub_home(out_dir: Path, counts: dict[str, int], docs_count: int) -> None:
    home_posix = "index.html"
    discover_ready = counts.get("discover_ready", 0)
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
    <div class="hub-home-switcher">
      <div class="doc-mode-group" role="tablist" aria-label="Home View">
        <button type="button" class="hub-view-tab is-active" data-hub-home-tab="feed" role="tab" aria-selected="true">Discover Feed <span class="hub-tab-count">{discover_ready}</span></button>
        <button type="button" class="hub-view-tab" data-hub-home-tab="subjects" role="tab" aria-selected="false">Subjects</button>
      </div>
      <button type="button" class="hub-btn" id="hubHeroSurpriseBtn">✦ Surprise Me</button>
    </div>
    <div class="hub-search-wrap" style="margin-bottom:0;">
      <input id="hubLibrarySearch" type="search" class="hub-search-input" placeholder="Quick search across {docs_count} lessons, grammar guides, theorems &amp; toolboxes..." aria-label="Quick search" />
      <div id="hubLibrarySearchResults" class="hub-search-results hidden"></div>
    </div>
  </section>

  <div id="hubSubjectsPanel" class="hidden" hidden>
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
          <a class="hub-btn primary" href="math/index.html">Open Math Units</a>
          <a class="hub-btn" href="math/studio.html">Practice Studio</a>
          <a class="hub-btn" href="math/visualizers/01-cantor-diagonal-explorer.html">Cantor Explorer ↗</a>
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
          <a class="hub-btn primary" href="music/index.html">Open Music Units</a>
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
          <a class="hub-btn primary" href="cooking/index.html">Open Cooking Tracks</a>
          <a class="hub-btn" href="docs/cooking-study/foundations/FLAVOR_AND_SENSORY.html">Flavor Science</a>
          <a class="hub-btn" href="docs/cooking-study/foundations/HEAT_EXTRACTION_SCIENCE.html">Heat Science</a>
        </div>
      </article>

      <article class="hub-card">
        <div class="hub-card-top">
          <div>
            <h2>Creativity &amp; Ideation</h2>
            <p>Two-Pass Spiral across 7 ideation families: axes, periodic quads, SIT/TRIZ, blending, lifting &amp; anti-collapse.</p>
          </div>
          <span class="hub-card-icon">✦</span>
        </div>
        <div class="hub-pill-row">
          <span class="hub-pill accent">Pass 1: 7 Briefings</span>
          <span class="hub-pill">35 Quick-Checks</span>
        </div>
        <div class="hub-card-links">
          <a class="hub-btn primary" href="creativity/index.html">Open Creativity</a>
          <a class="hub-btn" href="docs/creativity-study/fast-pass/00-full-arc-map.html">Full-Arc Map</a>
          <a class="hub-btn" href="creativity/visualizers/fast-pass-quick-check.html#fp-01">Quick-Checks ↗</a>
        </div>
      </article>
    </section>

    <section class="hub-card">
      <div class="hub-card-top">
        <div>
          <h2>System &amp; Cross-Domain Connections</h2>
          <p>Explore recurring structural patterns across mathematics, languages, music, cooking, and creativity, or browse all {docs_count} rendered lessons.</p>
        </div>
        <div class="hub-btn-row">
          <a class="hub-btn" href="docs/CROSS_CONNECTIONS.html">Cross Connections</a>
          <a class="hub-btn" href="docs/LEARNING_SYSTEM.html">Learning System</a>
          <a class="hub-btn primary" href="docs/index.html">Browse Full Library ({docs_count})</a>
        </div>
      </div>
    </section>
  </div>

  <section id="hubDiscoverPanel" class="hub-discover-panel" aria-label="Discover Feed">
    <div class="hub-discover-controls">
      <div class="hub-filter-pills" role="group" aria-label="Filter by domain">
        <button type="button" class="hub-filter-pill is-active" data-discover-filter="all">All</button>
        <button type="button" class="hub-filter-pill" data-discover-filter="language">Languages</button>
        <button type="button" class="hub-filter-pill" data-discover-filter="math">Math</button>
        <button type="button" class="hub-filter-pill" data-discover-filter="music">Music</button>
        <button type="button" class="hub-filter-pill" data-discover-filter="cooking">Cooking</button>
        <button type="button" class="hub-filter-pill" data-discover-filter="creativity">Creativity</button>
        <button type="button" class="hub-filter-pill" data-discover-filter="cross">Cross-Domain</button>
      </div>
      <div class="hub-discover-actions">
        <label class="hub-toggle-chip"><input type="checkbox" id="hubDiscoverUpcomingToggle" /> Include upcoming</label>
        <button type="button" class="hub-mini-btn" id="hubDiscoverShuffleBtn">↻ Shuffle</button>
        <button type="button" class="hub-mini-btn" id="hubDiscoverSurpriseBtn">✦ Surprise Me</button>
      </div>
    </div>
    <div id="hubDiscoverStream" class="hub-discover-stream">
      <div class="hub-card"><p>Loading discovery cards…</p></div>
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
    math_counts, math_sets = export_math_studio(out_dir)
    docs_records = render_curated_docs(out_dir)
    export_math_units_hub(out_dir, math_sets, docs_records)
    export_music_and_cooking_portals(out_dir, docs_records)
    export_creativity_portal(out_dir, docs_records)
    discover_ready = build_discover_feed(out_dir, math_sets, docs_records)
    counts = {**lang_counts, **math_counts, "docs": len(docs_records), "discover_ready": discover_ready}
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
        f"docs={counts['docs']}, discover_ready={counts['discover_ready']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
