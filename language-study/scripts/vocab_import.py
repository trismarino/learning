#!/usr/bin/env python3
"""Bulk-import known/familiar vocabulary from CSV, TSV, or Anki text exports."""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import re
from pathlib import Path
from typing import Any

LANG_ROOT = Path(__file__).resolve().parent.parent
HTML_TAG_RE = re.compile(r"<[^>]+>")
FURIGANA_BRACKET_RE = re.compile(r"\[[^\]]*\]")
STATUS_RANK = {"new": 0, "learning": 1, "familiar": 2, "known": 3}


def clean_cell(text: str, strip_brackets: bool = False) -> str:
    cleaned = HTML_TAG_RE.sub("", text).strip()
    if strip_brackets:
        cleaned = FURIGANA_BRACKET_RE.sub("", cleaned).strip()
    return cleaned


def detect_delimiter(lines: list[str], mode: str) -> str:
    if mode == "tab":
        return "\t"
    if mode == "comma":
        return ","
    sample = "\n".join(lines[:10])
    return "\t" if sample.count("\t") >= sample.count(",") else ","


def import_vocab(
    lang: str,
    file_path: Path,
    delimiter_mode: str,
    status: str,
    word_col: int,
    reading_col: int | None,
    meaning_col: int | None,
    has_header: bool,
    overwrite: bool,
    dry_run: bool,
) -> dict[str, int]:
    """Import rows into language-study/<lang>/data/vocab-bank.json."""
    vocab_path = LANG_ROOT / lang / "data" / "vocab-bank.json"
    vocab: dict[str, Any] = (
        json.loads(vocab_path.read_text(encoding="utf-8"))
        if vocab_path.is_file()
        else {"schema_version": "1.0", "language": lang, "updated_at": "", "words": {}}
    )
    words = vocab.setdefault("words", {})
    today = dt.date.today().isoformat()

    raw_lines = [
        ln for ln in file_path.read_text(encoding="utf-8").splitlines() if ln.strip() and not ln.lstrip().startswith("#")
    ]
    if not raw_lines:
        return {"read": 0, "added": 0, "updated": 0, "skipped": 0}

    delim = detect_delimiter(raw_lines, delimiter_mode)
    reader = csv.reader(raw_lines, delimiter=delim)
    rows = list(reader)
    if has_header and rows:
        rows = rows[1:]

    stats = {"read": 0, "added": 0, "updated": 0, "skipped": 0}
    target_rank = STATUS_RANK[status]

    for row in rows:
        if len(row) <= word_col:
            continue
        lemma = clean_cell(row[word_col], strip_brackets=True)
        if not lemma:
            continue
        stats["read"] += 1
        reading = clean_cell(row[reading_col]) if reading_col is not None and len(row) > reading_col else ""
        meaning = clean_cell(row[meaning_col]) if meaning_col is not None and len(row) > meaning_col else ""

        if lemma not in words:
            words[lemma] = {
                "lemma": lemma,
                "reading": reading,
                "meanings": [meaning] if meaning else [],
                "pos": "",
                "concept_slug": "",
                "status": status,
                "exposure_count": 0,
                "passages_seen": [],
                "last_seen": today,
            }
            stats["added"] += 1
            continue

        entry = words[lemma]
        cur_rank = STATUS_RANK.get(entry.get("status", "new"), 0)
        changed = False
        if overwrite or target_rank > cur_rank:
            entry["status"] = status
            changed = True
        if reading and not entry.get("reading"):
            entry["reading"] = reading
            changed = True
        if meaning and meaning not in entry.setdefault("meanings", []):
            entry["meanings"].append(meaning)
            changed = True

        if changed:
            stats["updated"] += 1
        else:
            stats["skipped"] += 1

    if not dry_run:
        vocab["updated_at"] = today
        vocab_path.parent.mkdir(parents=True, exist_ok=True)
        vocab_path.write_text(json.dumps(vocab, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    return stats


def main() -> int:
    parser = argparse.ArgumentParser(description="Import CSV/TSV/Anki vocabulary into vocab-bank.json.")
    parser.add_argument("--lang", default="japanese")
    parser.add_argument("--file", required=True, type=Path, help="Input CSV/TSV/Anki txt file.")
    parser.add_argument("--delimiter", default="auto", choices=["auto", "tab", "comma"])
    parser.add_argument("--status", default="known", choices=list(STATUS_RANK.keys()))
    parser.add_argument("--word-col", type=int, default=0)
    parser.add_argument("--reading-col", type=int, default=1)
    parser.add_argument("--meaning-col", type=int, default=2)
    parser.add_argument("--has-header", action="store_true")
    parser.add_argument("--overwrite", action="store_true", help="Allow downgrading existing word statuses.")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    stats = import_vocab(
        lang=args.lang,
        file_path=args.file,
        delimiter_mode=args.delimiter,
        status=args.status,
        word_col=args.word_col,
        reading_col=args.reading_col,
        meaning_col=args.meaning_col,
        has_header=args.has_header,
        overwrite=args.overwrite,
        dry_run=args.dry_run,
    )
    prefix = "[dry-run] " if args.dry_run else ""
    print(f"{prefix}Read {stats['read']} rows: {stats['added']} added, {stats['updated']} updated, {stats['skipped']} skipped.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
