#!/usr/bin/env python3
"""Validate grammar-map.json and render a readable GRAMMAR_OUTLINE.md."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

LANG_ROOT = Path(__file__).resolve().parent.parent


def validate_grammar_map(data: dict[str, Any]) -> list[str]:
    """Return a list of validation errors (empty if valid)."""
    errors: list[str] = []
    concepts = data.get("concepts", [])
    if not isinstance(concepts, list) or not concepts:
        return ["grammar-map.json has no concepts list."]

    ids = [c.get("id") for c in concepts]
    seen_ids: set[str] = set()
    for cid in ids:
        if not cid or not isinstance(cid, str):
            errors.append(f"Invalid concept id: {cid!r}")
        elif cid in seen_ids:
            errors.append(f"Duplicate concept id: {cid}")
        else:
            seen_ids.add(cid)

    chapter_nums = {ch.get("chapter") for ch in data.get("chapters", [])}
    for c in concepts:
        cid = c.get("id", "<missing>")
        if c.get("chapter") not in chapter_nums:
            errors.append(f"{cid}: unknown chapter {c.get('chapter')!r}")
        for field in ("title", "section", "jlpt_band", "mental_model", "core_forms"):
            if not str(c.get(field, "")).strip():
                errors.append(f"{cid}: missing or empty '{field}'")
        if not isinstance(c.get("variation_axes"), list) or not c["variation_axes"]:
            errors.append(f"{cid}: variation_axes must be a non-empty list")
        for prereq in c.get("prerequisites", []):
            if prereq not in seen_ids:
                errors.append(f"{cid}: unknown prerequisite '{prereq}'")
    return errors


def render_outline_markdown(data: dict[str, Any]) -> str:
    """Render grammar-map.json into a structured, human-readable Markdown outline."""
    concepts: list[dict[str, Any]] = data.get("concepts", [])
    chapters: list[dict[str, Any]] = data.get("chapters", [])
    total = len(concepts)
    practiced = sum(
        1 for c in concepts if int(c.get("exposure_count", 0)) > 0 or c.get("status", "unseen") != "unseen"
    )
    total_exposures = sum(int(c.get("exposure_count", 0)) for c in concepts)

    lines: list[str] = [
        "# Japanese Grammar Outline — Tae Kim's Guide Distilled (Chapters 2–6)",
        "",
        f"> **Source**: {data.get('source', 'Tae Kim Japanese Grammar Guide')}  ",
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
        ch_num = ch["chapter"]
        ch_count = sum(1 for c in concepts if c.get("chapter") == ch_num)
        lines.append(f"| **Ch. {ch_num}: {ch['title']}** | {ch['summary']} | {ch_count} |")

    lines.extend(["", "---", ""])

    for ch in chapters:
        ch_num = ch["chapter"]
        ch_concepts = [c for c in concepts if c.get("chapter") == ch_num]
        lines.append(f"## Chapter {ch_num}: {ch['title']}")
        lines.append("")
        lines.append(ch["summary"])
        lines.append("")
        lines.append("| ID | § | Topic | Band | Status | Studio | Anki (Jlab) |")
        lines.append("| :--- | :--- | :--- | :--- | :--- | ---: | ---: |")
        for c in ch_concepts:
            anki_c = int(c.get("anki_cards_reviewed", 0) or 0)
            anki_l = int(c.get("anki_lapses", 0) or 0)
            anki_cell = f"{anki_c}c / {anki_l}l" if anki_c > 0 else "—"
            lines.append(
                f"| `{c['id']}` | {c['section']} | {c['title']} | {c['jlpt_band']} | `{c.get('status', 'unseen')}` | {c.get('exposure_count', 0)} | {anki_cell} |"
            )
        lines.append("")

        for c in ch_concepts:
            patterns = " · ".join(f"`{p}`" for p in c.get("patterns", []))
            prereqs = ", ".join(f"`{p}`" for p in c.get("prerequisites", [])) or "None"
            seen_set = set(c.get("variations_seen", []))
            lines.append(f"### `{c['id']}` — {c['title']} (§{c['section']}, {c['jlpt_band']})")
            lines.append(f"- **Patterns**: {patterns}")
            lines.append(f"- **Prerequisites**: {prereqs}")
            lines.append(f"- **Mental Model**: {c['mental_model']}")
            lines.append(f"- **Core Forms**: {c['core_forms']}")
            lines.append("- **Variation & Nuance Axes**:")
            for axis in c.get("variation_axes", []):
                mark = "x" if axis in seen_set else " "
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
