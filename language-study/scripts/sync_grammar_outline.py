#!/usr/bin/env python3
"""Validate grammar-map.json and render a readable GRAMMAR_OUTLINE.md."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

LANG_ROOT = Path(__file__).resolve().parent.parent


def _safe_int(val: Any, default: int = 0) -> int:
    if isinstance(val, bool) or val is None:
        return default
    try:
        return int(val)
    except (TypeError, ValueError):
        return default


def validate_grammar_map(data: dict[str, Any]) -> list[str]:
    """Return a list of validation errors (empty if valid)."""
    if not isinstance(data, dict):
        return ["grammar-map.json top-level value must be an object."]
    errors: list[str] = []
    concepts = data.get("concepts")
    if not isinstance(concepts, list) or not concepts:
        return ["grammar-map.json has no concepts list."]

    seen_ids: set[str] = set()
    for idx, c in enumerate(concepts):
        if not isinstance(c, dict):
            errors.append(f"concepts[{idx}] must be an object")
            continue
        cid = c.get("id")
        if not isinstance(cid, str) or not cid.strip():
            errors.append(f"Invalid concept id: {cid!r}")
        elif cid in seen_ids:
            errors.append(f"Duplicate concept id: {cid}")
        else:
            seen_ids.add(cid)

    raw_chapters = data.get("chapters")
    chapter_nums: set[int | str] = set()
    if not isinstance(raw_chapters, list):
        errors.append("grammar-map.json 'chapters' must be a list.")
    else:
        for ch in raw_chapters:
            if not isinstance(ch, dict):
                continue
            ch_val = ch.get("chapter")
            if isinstance(ch_val, (int, str)) and not isinstance(ch_val, bool):
                chapter_nums.add(ch_val)

    for idx, c in enumerate(concepts):
        if not isinstance(c, dict):
            continue
        raw_cid = c.get("id")
        cid = raw_cid if isinstance(raw_cid, str) and raw_cid else f"<concepts[{idx}]>"
        ch_val = c.get("chapter")
        if not isinstance(ch_val, (int, str)) or isinstance(ch_val, bool) or ch_val not in chapter_nums:
            errors.append(f"{cid}: unknown chapter {ch_val!r}")
        for field in ("title", "section", "jlpt_band", "mental_model", "core_forms"):
            fval = c.get(field)
            if fval is None or not str(fval).strip():
                errors.append(f"{cid}: missing or empty '{field}'")
        if not isinstance(c.get("variation_axes"), list) or not c["variation_axes"]:
            errors.append(f"{cid}: variation_axes must be a non-empty list")
        if "prerequisites" in c:
            prereqs = c.get("prerequisites")
            if not isinstance(prereqs, list):
                errors.append(f"{cid}: prerequisites must be a list")
            else:
                for prereq in prereqs:
                    if not isinstance(prereq, str) or prereq not in seen_ids:
                        errors.append(f"{cid}: unknown prerequisite '{prereq}'")
    return errors


def render_outline_markdown(data: dict[str, Any]) -> str:
    """Render grammar-map.json into a structured, human-readable Markdown outline."""
    raw_concepts = data.get("concepts") if isinstance(data, dict) else []
    concepts: list[dict[str, Any]] = (
        [c for c in raw_concepts if isinstance(c, dict)] if isinstance(raw_concepts, list) else []
    )
    raw_chapters = data.get("chapters") if isinstance(data, dict) else []
    chapters: list[dict[str, Any]] = (
        [ch for ch in raw_chapters if isinstance(ch, dict)] if isinstance(raw_chapters, list) else []
    )
    total = len(concepts)
    practiced = sum(
        1 for c in concepts if _safe_int(c.get("exposure_count", 0)) > 0 or (c.get("status") or "unseen") != "unseen"
    )
    total_exposures = sum(_safe_int(c.get("exposure_count", 0)) for c in concepts)

    lines: list[str] = [
        "# Japanese Grammar Outline — Tae Kim's Guide Distilled (Chapters 2–6)",
        "",
        f"> **Source**: {data.get('source', 'Tae Kim Japanese Grammar Guide') if isinstance(data, dict) else 'Tae Kim Japanese Grammar Guide'}  ",
        f"> **Auto-synced from**: [data/grammar-map.json](data/grammar-map.json) via [sync_grammar_outline.py](../scripts/sync_grammar_outline.py)  ",
        f"> **Coverage**: `{total}` concepts · `{practiced}` reached/practiced (`{total_exposures}` Studio exposures)",
        "",
        "Use this outline to pick targets for crafted stories, track variation coverage, and spot prerequisite dependencies without reopening the PDF.",
        "",
        "---",
        "",
        "## Chapter Index",
        "",
        "| Chapter | Focus | Concepts |",
        "| :--- | :--- | ---: |",
    ]

    for ch in chapters:
        ch_num = ch.get("chapter", "")
        ch_title = ch.get("title", "")
        ch_summary = ch.get("summary", "")
        ch_count = sum(1 for c in concepts if c.get("chapter") == ch_num)
        lines.append(f"| **Ch. {ch_num}: {ch_title}** | {ch_summary} | {ch_count} |")

    lines.extend(["", "---", ""])

    for ch in chapters:
        ch_num = ch.get("chapter", "")
        ch_title = ch.get("title", "")
        ch_summary = ch.get("summary", "")
        ch_concepts = [c for c in concepts if c.get("chapter") == ch_num]
        lines.append(f"## Chapter {ch_num}: {ch_title}")
        lines.append("")
        lines.append(str(ch_summary))
        lines.append("")
        lines.append("| ID | § | Topic | Band | Status | Studio | Anki (Jlab) |")
        lines.append("| :--- | :--- | :--- | :--- | :--- | ---: | ---: |")
        for c in ch_concepts:
            anki_c = _safe_int(c.get("anki_cards_reviewed", 0) or 0)
            anki_l = _safe_int(c.get("anki_lapses", 0) or 0)
            anki_cell = f"{anki_c}c / {anki_l}l" if anki_c > 0 else "—"
            exp_val = _safe_int(c.get("exposure_count", 0))
            cid = c.get("id", "")
            lines.append(
                f"| `{cid}` | {c.get('section', '')} | {c.get('title', '')} | {c.get('jlpt_band', '')} | `{c.get('status') or 'unseen'}` | {exp_val} | {anki_cell} |"
            )
        lines.append("")

        for c in ch_concepts:
            raw_patterns = c.get("patterns")
            patterns = " · ".join(f"`{p}`" for p in (raw_patterns if isinstance(raw_patterns, list) else []))
            raw_prereqs = c.get("prerequisites")
            prereqs = ", ".join(f"`{p}`" for p in (raw_prereqs if isinstance(raw_prereqs, list) else [])) or "None"
            raw_seen = c.get("variations_seen")
            seen_set = (
                {item for item in raw_seen if isinstance(item, str)}
                if isinstance(raw_seen, list)
                else set()
            )
            cid = c.get("id", "")
            lines.append(f"### `{cid}` — {c.get('title', '')} (§{c.get('section', '')}, {c.get('jlpt_band', '')})")
            lines.append(f"- **Patterns**: {patterns}")
            lines.append(f"- **Prerequisites**: {prereqs}")
            lines.append(f"- **Mental Model**: {c.get('mental_model', '')}")
            lines.append(f"- **Core Forms**: {c.get('core_forms', '')}")
            lines.append("- **Variation & Nuance Axes**:")
            raw_axes = c.get("variation_axes")
            axes = raw_axes if isinstance(raw_axes, list) else []
            for axis in axes:
                mark = "x" if isinstance(axis, str) and axis in seen_set else " "
                lines.append(f"  - [{mark}] {axis}")
            lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def sync_outline(lang: str) -> Path:
    """Validate grammar-map.json and write GRAMMAR_OUTLINE.md for the given language."""
    lang_dir = LANG_ROOT / lang
    map_path = lang_dir / "data" / "grammar-map.json"
    out_path = lang_dir / "GRAMMAR_OUTLINE.md"
    data = json.loads(map_path.read_text(encoding="utf-8"))
    errors = validate_grammar_map(data)
    if errors:
        raise ValueError("Grammar map validation failed:\n- " + "\n- ".join(errors))
    out_path.write_text(render_outline_markdown(data), encoding="utf-8")
    return out_path


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate grammar-map.json and sync GRAMMAR_OUTLINE.md.")
    parser.add_argument("--lang", default="japanese", help="Target language directory under language-study/")
    args = parser.parse_args()
    out_path = sync_outline(args.lang)
    print(f"Synced {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
