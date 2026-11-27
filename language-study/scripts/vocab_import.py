#!/usr/bin/env python3
"""Bulk-import vocabulary from CSV/TSV exports or Anki .apkg decks with FSRS & lapse telemetry."""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import html
import json
import re
import sqlite3
import subprocess
import tempfile
import zipfile
from pathlib import Path
from typing import Any

LANG_ROOT = Path(__file__).resolve().parent.parent
HTML_TAG_RE = re.compile(r"<[^>]+>")
FURIGANA_BRACKET_RE = re.compile(r"\[[^\]]*\]")
STATUS_RANK = {"new": 0, "learning": 1, "familiar": 2, "known": 3}

WORD_FIELD_CANDIDATES = ("word", "expression", "vocab", "vocabulary", "front", "kanji", "term")
READING_FIELD_CANDIDATES = ("word reading", "reading", "kana", "hiragana", "furigana")
MEANING_FIELD_CANDIDATES = ("word meaning", "meaning", "english", "glossary", "definition", "translation", "back")


def clean_cell(text: str, strip_brackets: bool = False) -> str:
    cleaned = html.unescape(HTML_TAG_RE.sub("", text)).strip()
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


def open_apkg_sqlite(apkg_path: Path, tmpdir: str) -> sqlite3.Connection:
    """Extract Anki's SQLite DB from .apkg (supporting collection.anki21b zstd format)."""
    with zipfile.ZipFile(apkg_path) as zf:
        names = set(zf.namelist())
        chosen = next((c for c in ("collection.anki21b", "collection.anki21", "collection.anki2") if c in names), None)
        if chosen is None:
            raise ValueError(f"No collection database found inside {apkg_path}")
        raw_path = Path(tmpdir) / chosen
        raw_path.write_bytes(zf.read(chosen))

    if chosen.endswith("b"):
        db_path = Path(tmpdir) / "collection.sqlite"
        proc = subprocess.run(["zstd", "-d", "-f", str(raw_path), "-o", str(db_path)], capture_output=True, text=True)
        if proc.returncode != 0:
            raise RuntimeError(f"zstd decompression failed for {apkg_path}: {proc.stderr.strip()}")
    else:
        db_path = raw_path

    con = sqlite3.connect(str(db_path))
    con.create_collation("unicase", lambda a, b: (a.lower() > b.lower()) - (a.lower() < b.lower()))
    return con


def load_note_models(cur: sqlite3.Cursor) -> dict[int, dict[str, Any]]:
    """Read model ID -> {'name': str, 'fields': list[str]} from modern or legacy Anki tables."""
    tables = {r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
    models: dict[int, dict[str, Any]] = {}
    if "notetypes" in tables and "fields" in tables:
        for ntid, name in cur.execute("SELECT id, name FROM notetypes").fetchall():
            flds = [r[0] for r in cur.execute("SELECT name FROM fields WHERE ntid=? ORDER BY ord", (ntid,)).fetchall()]
            models[int(ntid)] = {"name": name, "fields": flds}
        return models
    row = cur.execute("SELECT models FROM col").fetchone()
    if row and row[0]:
        for mid, m in json.loads(row[0]).items():
            models[int(mid)] = {"name": m.get("name", str(mid)), "fields": [f["name"] for f in m.get("flds", [])]}
    return models


def find_field_idx(field_names: list[str], explicit: str | None, candidates: tuple[str, ...]) -> int | None:
    lowered = [f.strip().lower() for f in field_names]
    if explicit:
        target = explicit.strip().lower()
        if target in lowered:
            return lowered.index(target)
    for cand in candidates:
        if cand in lowered:
            return lowered.index(cand)
    return None


def classify_anki_card(reps: int, ivl: int, lapses: int, difficulty: float | None, is_leech: bool) -> tuple[str, bool]:
    """Classify an Anki note into (status, struggled) from scheduling stats."""
    if reps <= 0:
        return "new", False
    struggled = bool(
        is_leech
        or lapses >= 2
        or (lapses >= 1 and difficulty is not None and difficulty >= 7.5)
    )
    if is_leech or lapses >= 3 or ivl < 14:
        return "learning", struggled
    if ivl < 30 or lapses == 2:
        return "familiar", struggled
    return "known", struggled


def load_vocab_bank(lang: str) -> tuple[Path, dict[str, Any]]:
    vocab_path = LANG_ROOT / lang / "data" / "vocab-bank.json"
    vocab: dict[str, Any] = (
        json.loads(vocab_path.read_text(encoding="utf-8"))
        if vocab_path.is_file()
        else {"schema_version": "1.0", "language": lang, "updated_at": "", "words": {}}
    )
    return vocab_path, vocab


def save_vocab_bank(vocab_path: Path, vocab: dict[str, Any], today: str) -> None:
    vocab["updated_at"] = today
    vocab_path.parent.mkdir(parents=True, exist_ok=True)
    tmp = vocab_path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(vocab, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp.replace(vocab_path)


def upsert_word_entry(
    words: dict[str, Any],
    lemma: str,
    reading: str,
    meaning: str,
    status: str,
    today: str,
    overwrite: bool,
    extra: dict[str, Any] | None = None,
) -> str:
    """Insert or update a vocab-bank word entry. Returns 'added', 'updated', or 'skipped'."""
    target_rank = STATUS_RANK[status]
    if lemma not in words:
        entry: dict[str, Any] = {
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
        if extra:
            entry.update(extra)
        words[lemma] = entry
        return "added"

    entry = words[lemma]
    cur_rank = STATUS_RANK.get(entry.get("status", "new"), 0)
    changed = False
    if overwrite or target_rank > cur_rank:
        if entry.get("status") != status:
            entry["status"] = status
            changed = True
    if reading and not entry.get("reading"):
        entry["reading"] = reading
        changed = True
    if meaning and meaning not in entry.setdefault("meanings", []):
        entry["meanings"].append(meaning)
        changed = True
    if extra:
        for k, v in extra.items():
            if v is not None and entry.get(k) != v:
                entry[k] = v
                changed = True
    return "updated" if changed else "skipped"


def import_text_vocab(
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
    """Import rows from CSV/TSV/txt into vocab-bank.json."""
    vocab_path, vocab = load_vocab_bank(lang)
    words = vocab.setdefault("words", {})
    today = dt.date.today().isoformat()

    raw_lines = [
        ln for ln in file_path.read_text(encoding="utf-8").splitlines() if ln.strip() and not ln.lstrip().startswith("#")
    ]
    if not raw_lines:
        return {"read": 0, "added": 0, "updated": 0, "skipped": 0}

    delim = detect_delimiter(raw_lines, delimiter_mode)
    rows = list(csv.reader(raw_lines, delimiter=delim))
    if has_header and rows:
        rows = rows[1:]

    stats = {"read": 0, "added": 0, "updated": 0, "skipped": 0}
    for row in rows:
        if len(row) <= word_col:
            continue
        lemma = clean_cell(row[word_col], strip_brackets=True)
        if not lemma:
            continue
        stats["read"] += 1
        reading = clean_cell(row[reading_col]) if reading_col is not None and len(row) > reading_col else ""
        meaning = clean_cell(row[meaning_col]) if meaning_col is not None and len(row) > meaning_col else ""
        outcome = upsert_word_entry(words, lemma, reading, meaning, status, today, overwrite)
        stats[outcome] += 1

    if not dry_run:
        save_vocab_bank(vocab_path, vocab, today)
    return stats


def import_apkg_vocab(
    lang: str,
    apkg_path: Path,
    include_unseen: bool,
    word_field: str | None,
    reading_field: str | None,
    meaning_field: str | None,
    source_label: str | None,
    overwrite: bool,
    dry_run: bool,
) -> dict[str, Any]:
    """Import vocabulary and scheduling telemetry directly from an Anki .apkg deck."""
    vocab_path, vocab = load_vocab_bank(lang)
    words = vocab.setdefault("words", {})
    today = dt.date.today().isoformat()
    label = source_label or apkg_path.stem

    stats: dict[str, Any] = {
        "read": 0,
        "added": 0,
        "updated": 0,
        "skipped": 0,
        "known": 0,
        "familiar": 0,
        "learning": 0,
        "new": 0,
        "struggled": 0,
        "leeches": 0,
    }

    with tempfile.TemporaryDirectory() as td:
        con = open_apkg_sqlite(apkg_path, td)
        try:
            cur = con.cursor()
            models = load_note_models(cur)
            note_rows = cur.execute("SELECT id, mid, tags, flds FROM notes").fetchall()
            card_rows = cur.execute("SELECT nid, ivl, reps, lapses, data FROM cards").fetchall()
        finally:
            con.close()

    cards_by_nid: dict[int, list[tuple[int, int, int, str | None]]] = {}
    for nid, ivl, reps, lapses, data_str in card_rows:
        cards_by_nid.setdefault(int(nid), []).append((int(ivl or 0), int(reps or 0), int(lapses or 0), data_str))

    for nid, mid, tags, flds in note_rows:
        fnames = models.get(int(mid), {}).get("fields", [])
        if not fnames:
            continue
        w_idx = find_field_idx(fnames, word_field, WORD_FIELD_CANDIDATES)
        if w_idx is None:
            continue
        r_idx = find_field_idx(fnames, reading_field, READING_FIELD_CANDIDATES)
        m_idx = find_field_idx(fnames, meaning_field, MEANING_FIELD_CANDIDATES)

        parts = flds.split("\x1f")
        if w_idx >= len(parts):
            continue
        lemma = clean_cell(parts[w_idx], strip_brackets=True)
        if not lemma:
            continue
        reading = clean_cell(parts[r_idx], strip_brackets=True) if r_idx is not None and r_idx < len(parts) else ""
        meaning = clean_cell(parts[m_idx]) if m_idx is not None and m_idx < len(parts) else ""

        ncards = cards_by_nid.get(int(nid), [])
        max_reps = max((c[1] for c in ncards), default=0)
        if max_reps <= 0 and not include_unseen:
            continue

        max_ivl = max((c[0] for c in ncards), default=0)
        max_lapses = max((c[2] for c in ncards), default=0)
        is_leech = "leech" in (tags or "").lower().split()

        best_diff: float | None = None
        best_stab: float | None = None
        for _, _, _, djson in ncards:
            if not djson:
                continue
            try:
                parsed = json.loads(djson)
            except json.JSONDecodeError:
                continue
            d_val = parsed.get("d")
            s_val = parsed.get("s")
            if isinstance(d_val, (int, float)) and (best_diff is None or float(d_val) > best_diff):
                best_diff = round(float(d_val), 2)
                if isinstance(s_val, (int, float)):
                    best_stab = round(float(s_val), 1)
            elif best_stab is None and isinstance(s_val, (int, float)):
                best_stab = round(float(s_val), 1)

        status, struggled = classify_anki_card(max_reps, max_ivl, max_lapses, best_diff, is_leech)
        stats["read"] += 1
        stats[status] += 1
        if struggled:
            stats["struggled"] += 1
        if is_leech:
            stats["leeches"] += 1

        extra: dict[str, Any] = {
            "source": label,
            "anki_ivl": max_ivl,
            "anki_reps": max_reps,
            "anki_lapses": max_lapses,
            "anki_difficulty": best_diff,
            "anki_stability": best_stab,
            "anki_leech": is_leech,
            "struggled": struggled,
        }
        # Never downgrade active Studio words unless overwrite is requested; for struggled Anki imports on initial seed or overwrite, keep classified status.
        outcome = upsert_word_entry(words, lemma, reading, meaning, status, today, overwrite or struggled, extra=extra)
        stats[outcome] += 1

    if not dry_run:
        save_vocab_bank(vocab_path, vocab, today)
    return stats


def main() -> int:
    parser = argparse.ArgumentParser(description="Import CSV/TSV or Anki .apkg vocabulary into vocab-bank.json.")
    parser.add_argument("--lang", default="japanese")
    src = parser.add_mutually_exclusive_group(required=True)
    src.add_argument("--file", type=Path, help="Input CSV/TSV/Anki txt file.")
    src.add_argument("--apkg", type=Path, help="Input Anki .apkg deck with scheduling info.")

    # CSV/TSV flags
    parser.add_argument("--delimiter", default="auto", choices=["auto", "tab", "comma"])
    parser.add_argument("--status", default="known", choices=list(STATUS_RANK.keys()))
    parser.add_argument("--word-col", type=int, default=0)
    parser.add_argument("--reading-col", type=int, default=1)
    parser.add_argument("--meaning-col", type=int, default=2)
    parser.add_argument("--has-header", action="store_true")

    # APKG flags
    parser.add_argument("--include-unseen", action="store_true", help="Also import unreviewed (reps=0) cards as 'new'.")
    parser.add_argument("--word-field", help="Override field name for word/lemma inside .apkg.")
    parser.add_argument("--reading-field", help="Override field name for reading inside .apkg.")
    parser.add_argument("--meaning-field", help="Override field name for meaning inside .apkg.")
    parser.add_argument("--source-label", help="Custom source tag stored on imported words.")

    parser.add_argument("--overwrite", action="store_true", help="Allow overwriting/downgrading existing word statuses.")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    prefix = "[dry-run] " if args.dry_run else ""
    if args.apkg:
        stats = import_apkg_vocab(
            lang=args.lang,
            apkg_path=args.apkg,
            include_unseen=args.include_unseen,
            word_field=args.word_field,
            reading_field=args.reading_field,
            meaning_field=args.meaning_field,
            source_label=args.source_label,
            overwrite=args.overwrite,
            dry_run=args.dry_run,
        )
        print(
            f"{prefix}Read {stats['read']} notes from {args.apkg.name}: "
            f"{stats['added']} added, {stats['updated']} updated, {stats['skipped']} skipped "
            f"(known={stats['known']}, familiar={stats['familiar']}, learning={stats['learning']}, "
            f"new={stats['new']}, struggled={stats['struggled']}, leeches={stats['leeches']})."
        )
        return 0

    stats = import_text_vocab(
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
    print(f"{prefix}Read {stats['read']} rows: {stats['added']} added, {stats['updated']} updated, {stats['skipped']} skipped.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
