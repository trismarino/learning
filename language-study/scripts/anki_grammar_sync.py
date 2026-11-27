#!/usr/bin/env python3
"""Sync Jlab .apkg grammar progress into grammar-map.json and write ANKI_IMPORT_REPORT.md."""

from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import re
import sys
import tempfile
from pathlib import Path
from typing import Any

SCRIPTS_DIR = Path(__file__).resolve().parent
LANG_ROOT = SCRIPTS_DIR.parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from sync_grammar_outline import sync_outline  # noqa: E402
from vocab_import import load_note_models, open_apkg_sqlite  # noqa: E402

URL_RE = re.compile(r'https?://[^"<\s]+')
TAG_RE = re.compile(r"<[^>]+>")

# Ordered from most specific fragment/URL patterns to general base pages.
URL_TO_GRAMMAR_ID: list[tuple[str, str]] = [
    ("nounparticles#The_particle_as_explanation", "TK-3.11.5-explanatory-no"),
    ("nounparticles#The_Vague_Listing", "TK-3.11.2-noun-listing"),
    ("how-to-use-%E3%81%A8%E3%81%8B-toka", "TK-3.11.2-noun-listing"),
    ("japanese-grammar/particle-to", "TK-3.11.2-noun-listing"),
    ("how-to-use-the-particles-%E3%81%AF", "TK-3.3-wa-mo-ga"),
    ("particlesintro", "TK-3.3-wa-mo-ga"),
    ("adjectives#The_na-adjective", "TK-3.4.2-na-adjectives"),
    ("learn/grammar/adjectives", "TK-3.4.3-i-adjectives"),
    ("learn/grammar/stateofbeing", "TK-3.2-state-of-being"),
    ("learn/grammar/negativeverbs", "TK-3.6-negative-verbs"),
    ("learn/grammar/verbs", "TK-3.5-verb-basics"),
    ("learn/grammar/past_tense", "TK-3.7-past-verbs"),
    ("learn/grammar/verbparticles", "TK-3.8-verb-particles"),
    ("particle-de-expressing-supplementary-information", "TK-3.8-verb-particles"),
    ("difference-between-and", "TK-3.8-verb-particles"),
    ("transitive-intransitive-verbs", "TK-3.9-trans-intrans"),
    ("learn/grammar/clause", "TK-3.10-relative-clauses"),
    ("learn/grammar/nounparticles", "TK-3.11.4-no-particle"),
    ("noun-particle-%E3%81%AE", "TK-3.11.4-no-particle"),
    ("adverbs#_sentence_ending", "TK-3.12.2-sentence-ending-ne-yo"),
    ("learn/grammar/adverbs", "TK-3.12.1-adverbs"),
    ("advanced-sentence-ending-particles", "TK-4.18-more-ending-particles"),
    ("Gender-specific_sentence-ending_particles", "TK-4.18-more-ending-particles"),
    ("sentence-ending-particle-wa", "TK-4.18-more-ending-particles"),
    ("learn/grammar/sentence_ending", "TK-3.12.2-sentence-ending-ne-yo"),
    ("learn/grammar/polite", "TK-4.1-polite-stems"),
    ("japanese-grammar/desu", "TK-4.1-polite-stems"),
    ("learn/grammar/people", "TK-4.2-addressing-people"),
    ("learn/grammar/question", "TK-4.3-question-marker"),
    ("compound#Expressing_reason_or_causation", "TK-4.4.3-kara-node"),
    ("difference-between-kara-node", "TK-4.4.3-kara-node"),
    ("compound#Using_to_mean_8220despite", "TK-4.4.4-noni"),
    ("compound#Expressing_contradiction", "TK-4.4.5-ga-kedo"),
    ("compound#Expressing_multiple_reasons", "TK-4.4.6-shi"),
    ("japanese-grammar/shi", "TK-4.4.6-shi"),
    ("compound#Expressing_multiple_actions", "TK-4.4.7-tari-suru"),
    ("%E3%80%9C%E3%81%9F%E3%82%8Atari", "TK-4.4.7-tari-suru"),
    ("learn/grammar/compound", "TK-4.4.2-te-form"),
    ("teform#Using_for_resultant_states", "TK-4.5.3-tearu"),
    ("teform#Using_the_form_as_preparation", "TK-4.5.4-teoku"),
    ("teform#Using_for_enduring_states", "TK-4.5.1-teiru"),
    ("enduring.html", "TK-4.5.1-teiru"),
    ("teiku-tekuru", "TK-4.5.5-teiku-tekuru"),
    ("japanese-grammar/helping-verbs", "TK-4.5.5-teiku-tekuru"),
    ("learn/grammar/potential", "TK-4.6-potential"),
    ("japanese-potential-form", "TK-4.6-potential"),
    ("surunaru.html", "TK-4.7-suru-naru"),
    ("learn/grammar/conditionals", "TK-4.8-conditionals"),
    ("how-conditionals-work", "TK-4.8-conditionals"),
    ("learn/grammar/try", "TK-4.13-trying"),
    ("learn/grammar/unintended", "TK-5.3-teshimau"),
    ("learn/grammar/genericnouns", "TK-5.4-generic-nouns"),
]


def map_url_to_grammar_id(url: str) -> str | None:
    lowered = url.lower()
    for needle, gid in URL_TO_GRAMMAR_ID:
        if needle.lower() in lowered:
            return gid
    return None


def strip_html_compact(raw: str) -> str:
    txt = html.unescape(TAG_RE.sub(" ", raw))
    return re.sub(r"\s+", " ", txt).strip()


def extract_jlab_progress(apkg_paths: list[Path]) -> tuple[dict[int, dict[str, Any]], dict[int, dict[str, Any]]]:
    """Read and deduplicate JlabNote and InfoNote records across one or more Jlab .apkg files."""
    jlab_notes: dict[int, dict[str, Any]] = {}
    info_notes: dict[int, dict[str, Any]] = {}

    for apkg in apkg_paths:
        with tempfile.TemporaryDirectory() as td:
            con = open_apkg_sqlite(apkg, td)
            try:
                cur = con.cursor()
                models = load_note_models(cur)
                note_rows = cur.execute("SELECT id, mid, flds FROM notes").fetchall()
                card_rows = cur.execute("SELECT nid, ord, queue, reps, ivl, lapses FROM cards").fetchall()
            finally:
                con.close()

        cards_by_nid: dict[int, list[tuple[int, int, int, int, int]]] = {}
        for nid, ord_num, queue, reps, ivl, lapses in card_rows:
            cards_by_nid.setdefault(int(nid), []).append(
                (int(ord_num or 0), int(queue or 0), int(reps or 0), int(ivl or 0), int(lapses or 0))
            )

        for nid_raw, mid_raw, flds in note_rows:
            nid = int(nid_raw)
            mname = models.get(int(mid_raw), {}).get("name", "")
            parts = flds.split("\x1f")
            ncards = cards_by_nid.get(nid, [])
            if not ncards:
                continue

            if mname == "InfoNote":
                seq = int(parts[1]) if len(parts) > 1 and parts[1].isdigit() else 0
                txt = strip_html_compact(parts[3] if len(parts) > 3 else "")
                done = any(c[2] > 0 or c[1] == -1 for c in ncards)
                prev = info_notes.get(nid)
                if prev is None:
                    info_notes[nid] = {"seq": seq, "text": txt, "done": done}
                else:
                    prev["done"] = prev["done"] or done
                continue

            if mname.startswith("JlabNote"):
                fnames = models.get(int(mid_raw), {}).get("fields", [])
                ref_idx = fnames.index("References") if "References" in fnames else 8
                kanji_idx = fnames.index("Jlab-Kanji") if "Jlab-Kanji" in fnames else 11
                seq_idx = fnames.index("Sequence") if "Sequence" in fnames else 1
                ref_str = parts[ref_idx] if ref_idx < len(parts) else ""
                sentence = strip_html_compact(parts[kanji_idx] if kanji_idx < len(parts) else "")
                seq = int(parts[seq_idx]) if seq_idx < len(parts) and parts[seq_idx].isdigit() else 0

                entry = jlab_notes.setdefault(
                    nid,
                    {
                        "seq": seq,
                        "sentence": sentence,
                        "refs": URL_RE.findall(ref_str),
                        "listen_reps": 0,
                        "listen_lapses": 0,
                        "listen_ivl": 0,
                        "read_reps": 0,
                        "read_lapses": 0,
                        "read_ivl": 0,
                    },
                )
                for ord_num, _q, reps, ivl, lapses in ncards:
                    if ord_num == 0:
                        entry["listen_reps"] = max(entry["listen_reps"], reps)
                        entry["listen_lapses"] = max(entry["listen_lapses"], lapses)
                        entry["listen_ivl"] = max(entry["listen_ivl"], ivl)
                    else:
                        entry["read_reps"] = max(entry["read_reps"], reps)
                        entry["read_lapses"] = max(entry["read_lapses"], lapses)
                        entry["read_ivl"] = max(entry["read_ivl"], ivl)

    return jlab_notes, info_notes


def compute_grammar_stats(
    jlab_notes: dict[int, dict[str, Any]],
) -> tuple[dict[str, dict[str, Any]], list[dict[str, Any]], int, int]:
    """Aggregate per-concept Jlab stats and sample high-lapse sentences."""
    reviewed = [n for n in jlab_notes.values() if n["listen_reps"] > 0 or n["read_reps"] > 0]
    listen_rev = sum(1 for n in jlab_notes.values() if n["listen_reps"] > 0)
    read_rev = sum(1 for n in jlab_notes.values() if n["read_reps"] > 0)

    by_gid: dict[str, dict[str, Any]] = {}
    for note in reviewed:
        mapped_ids = {gid for url in note["refs"] if (gid := map_url_to_grammar_id(url)) is not None}
        note_lapses = max(note["listen_lapses"], note["read_lapses"])
        for gid in mapped_ids:
            bucket = by_gid.setdefault(
                gid,
                {"cards": 0, "lapses": 0, "high_lapse_cards": 0, "samples": []},
            )
            bucket["cards"] += 1
            bucket["lapses"] += note_lapses
            if note_lapses >= 2:
                bucket["high_lapse_cards"] += 1
            if note_lapses >= 1 and len(bucket["samples"]) < 4:
                bucket["samples"].append((note_lapses, note["sentence"]))

    return by_gid, reviewed, listen_rev, read_rev


def apply_grammar_sync(lang: str, apkg_paths: list[Path], dry_run: bool) -> tuple[dict[str, Any], dict[int, dict[str, Any]], int, int]:
    """Update grammar-map.json with Jlab progress and return summary info for reporting."""
    lang_dir = LANG_ROOT / lang
    grammar_path = lang_dir / "data" / "grammar-map.json"
    grammar_data = json.loads(grammar_path.read_text(encoding="utf-8"))
    concepts = grammar_data.get("concepts", [])
    by_id = {c["id"]: c for c in concepts if "id" in c}

    jlab_notes, info_notes = extract_jlab_progress(apkg_paths)
    by_gid, reviewed_notes, listen_rev, read_rev = compute_grammar_stats(jlab_notes)
    reviewed_count = len(reviewed_notes)
    today = dt.date.today().isoformat()

    updated_concepts = 0
    friction_counts = {"high": 0, "moderate": 0, "low": 0}
    for cid, c in by_id.items():
        stats = by_gid.get(cid)
        is_foundation = reviewed_count > 500 and (
            c.get("chapter") == 2 or cid == "TK-4.4.1-chaining-states"
        )
        if not stats and not is_foundation:
            continue

        cards = stats["cards"] if stats else 0
        lapses = stats["lapses"] if stats else 0
        hi_cards = stats["high_lapse_cards"] if stats else 0

        if stats:
            if hi_cards >= 2 or lapses >= 4 or (lapses >= 3 and lapses / max(1, cards) >= 0.75):
                friction = "high"
            elif lapses >= 1:
                friction = "moderate"
            else:
                friction = "low"
            friction_counts[friction] += 1
            c["anki_cards_reviewed"] = cards
            c["anki_lapses"] = lapses
            c["anki_high_lapse_cards"] = hi_cards
            c["anki_friction"] = friction

            if friction == "high" or (cards > 0 and cards <= 5 and int(c.get("chapter", 0)) >= 4):
                c["status"] = "learning"
            elif c.get("status") in (None, "", "unseen", "learning"):
                c["status"] = "practicing"
            updated_concepts += 1
        elif is_foundation:
            c.setdefault("anki_cards_reviewed", 0)
            c.setdefault("anki_lapses", 0)
            c.setdefault("anki_high_lapse_cards", 0)
            c.setdefault("anki_friction", "low")
            if c.get("status") in (None, "", "unseen"):
                c["status"] = "practicing"
            updated_concepts += 1

    if not dry_run:
        grammar_data["updated_at"] = today
        tmp = grammar_path.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(grammar_data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        tmp.replace(grammar_path)
        sync_outline(lang)

    summary = {
        "total_jlab_notes": len(jlab_notes),
        "reviewed_unique_notes": reviewed_count,
        "listening_reviewed": listen_rev,
        "reading_reviewed": read_rev,
        "mapped_concepts": updated_concepts,
        "friction_counts": friction_counts,
        "by_gid": by_gid,
        "concepts": concepts,
    }
    return summary, info_notes, listen_rev, read_rev


def write_import_report(
    lang: str,
    report_path: Path,
    summary: dict[str, Any],
    info_notes: dict[int, dict[str, Any]],
) -> None:
    """Write a combined Kaishi vocab + Jlab grammar diagnostic report."""
    vocab_path = LANG_ROOT / lang / "data" / "vocab-bank.json"
    vocab_words = (
        json.loads(vocab_path.read_text(encoding="utf-8")).get("words", {})
        if vocab_path.is_file()
        else {}
    )
    all_words = list(vocab_words.values())
    total_w = len(all_words)
    status_counts = {"known": 0, "familiar": 0, "learning": 0, "new": 0}
    struggled_words: list[dict[str, Any]] = []
    leeches = 0
    for w in all_words:
        st = w.get("status", "new")
        status_counts[st] = status_counts.get(st, 0) + 1
        if w.get("anki_leech"):
            leeches += 1
        if w.get("struggled"):
            struggled_words.append(w)

    struggled_words.sort(
        key=lambda w: (
            -(int(w.get("anki_leech", False))),
            -(int(w.get("anki_lapses", 0) or 0)),
            -(float(w.get("anki_difficulty", 0) or 0)),
        )
    )

    concepts = summary["concepts"]
    by_gid = summary["by_gid"]
    ordered_infos = sorted(info_notes.values(), key=lambda x: x["seq"])
    done_infos = [i for i in ordered_infos if i["done"]]
    unseen_infos = [i for i in ordered_infos if not i["done"]]

    friction_rows = [
        c for c in concepts if int(c.get("anki_cards_reviewed", 0) or 0) > 0
    ]
    friction_rows.sort(
        key=lambda c: (
            -(int(c.get("anki_lapses", 0) or 0)),
            -(int(c.get("anki_high_lapse_cards", 0) or 0)),
            -(int(c.get("anki_cards_reviewed", 0) or 0)),
        )
    )

    unseen_concepts = [c for c in concepts if c.get("status", "unseen") == "unseen"]
    today = dt.date.today().isoformat()

    lines: list[str] = [
        "# Anki Import Report — Kaishi 1.5k & Jlab Beginner Course",
        "",
        f"> **Imported**: {today} · **Language**: `{lang}`",
        "",
        "Snapshot of your Anki scheduling history (FSRS difficulty, intervals, lapses, and leeches) synced into [vocab-bank.json](data/vocab-bank.json) and [GRAMMAR_OUTLINE.md](GRAMMAR_OUTLINE.md).",
        "",
        "---",
        "",
        "## 1. Vocabulary Baseline (Kaishi 1.5k)",
        "",
        f"- **Reviewed Cards Imported**: `{total_w}` words (unseen backlog excluded until encountered)",
        f"- **Breakdown**: `{status_counts['known']}` Known · `{status_counts['familiar']}` Familiar · `{status_counts['learning']}` Learning · `{leeches}` Anki Leeches",
        f"- **Struggled Words Flagged**: `{len(struggled_words)}` words (`leech`, `lapses >= 2`, or `lapses >= 1 & FSRS difficulty >= 7.5`)",
        "",
        "### Top 40 Struggled Vocabulary Words",
        "",
        "| Word | Reading | Status | Lapses | FSRS Difficulty | Interval (d) | Meaning |",
        "| :--- | :--- | :--- | ---: | ---: | ---: | :--- |",
    ]

    for w in struggled_words[:40]:
        diff = w.get("anki_difficulty")
        diff_s = f"{diff:.2f}" if isinstance(diff, (int, float)) else "—"
        leech_tag = " · leech" if w.get("anki_leech") else ""
        meaning = "; ".join(w.get("meanings", []))[:65].replace("|", "/")
        lines.append(
            f"| {w.get('lemma', '')} | {w.get('reading', '')} | `{w.get('status', '')}{leech_tag}` | {w.get('anki_lapses', 0)} | {diff_s} | {w.get('anki_ivl', 0)} | {meaning} |"
        )

    lines.extend(
        [
            "",
            "---",
            "",
            "## 2. Grammar & Immersion Baseline (Jlab Part 1 & Part 2)",
            "",
            f"- **Unique Jlab Sentence Notes Reviewed**: `{summary['reviewed_unique_notes']}` / `{summary['total_jlab_notes']}` (~{summary['reviewed_unique_notes'] * 100 // max(1, summary['total_jlab_notes'])}%)",
            f"- **Subdeck Coverage**: Part 1 Listening (`{summary['listening_reviewed']}` cards reviewed) · Part 2 Reading (`{summary['reading_reviewed']}` cards reviewed)",
            f"- **Tae Kim Milestones Reached (`InfoNote`)**: `{len(done_infos)}` / `{len(ordered_infos)}` grammar milestones passed (reached ~50%+ checkpoint; currently entering **Conditionals**)",
            f"- **Mapped Concepts Updated in Grammar Map**: `{summary['mapped_concepts']}` concepts (`{summary['friction_counts']['high']}` High Friction · `{summary['friction_counts']['moderate']}` Moderate · `{summary['friction_counts']['low']}` Low)",
            "",
            "### Highest-Friction Grammar Concepts in Jlab",
            "",
            "| Grammar Concept | ID | Cards | Lapses | 2+ Lapse Cards | Friction | Status |",
            "| :--- | :--- | ---: | ---: | ---: | :--- | :--- |",
        ]
    )

    for c in friction_rows[:20]:
        lines.append(
            f"| {c['title']} | `{c['id']}` | {c.get('anki_cards_reviewed', 0)} | {c.get('anki_lapses', 0)} | {c.get('anki_high_lapse_cards', 0)} | `{c.get('anki_friction', 'low')}` | `{c.get('status', 'unseen')}` |"
        )

    lines.extend(["", "### Example High-Lapse Jlab Cards", ""])
    shown = 0
    for c in friction_rows[:8]:
        samples = sorted(by_gid.get(c["id"], {}).get("samples", []), reverse=True)
        for lap, sent in samples[:2]:
            lines.append(f"- **`{c['id']}`** ({lap} lapses): {sent}")
            shown += 1
        if shown >= 14:
            break

    lines.extend(
        [
            "",
            "---",
            "",
            "## 3. Grammar Frontier & Story Pack 2 Targets",
            "",
            "### Immediate Next Topics in Jlab (`InfoNote` Frontier)",
        ]
    )
    for info in unseen_infos[:6]:
        lines.append(f"- {info['text'][:130]}")

    lines.extend(
        [
            "",
            f"### Unseen Tae Kim Concepts Remaining (`{len(unseen_concepts)}` total)",
        ]
    )
    for c in unseen_concepts[:10]:
        lines.append(f"- `{c['id']}` — {c['title']} (§{c['section']}, {c['jlpt_band']})")

    lines.extend(
        [
            "",
            "### Recommended Story Pack 2 Focus",
            "- Consolidate high-friction reviewed patterns (`〜ていく・てくる`, `〜てみる`, `〜ておく`, `のに`, helping/benefactive verbs) alongside your **250+ struggled Kaishi words** (`覚悟`, `せっかく`, `意外`, `我慢`, `効果`, etc.).",
            "- Introduce your right-on-frontier **Conditionals (`と・なら・ば・たら`)**, **Quotation (`という・と思う`)**, and **Giving & Receiving (`あげる・くれる・もらう`)** inside varied, everyday story scenes.",
            "",
        ]
    )

    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text("\n".join(lines), encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync Jlab .apkg grammar progress into grammar-map.json.")
    parser.add_argument("--lang", default="japanese")
    parser.add_argument("--apkg", action="append", required=True, type=Path, help="Path to a Jlab .apkg deck (can pass multiple).")
    parser.add_argument(
        "--report",
        type=Path,
        default=LANG_ROOT / "japanese" / "ANKI_IMPORT_REPORT.md",
        help="Output Markdown diagnostic report path.",
    )
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    summary, info_notes, listen_rev, read_rev = apply_grammar_sync(args.lang, args.apkg, args.dry_run)
    prefix = "[dry-run] " if args.dry_run else ""
    print(
        f"{prefix}Jlab sync: {summary['reviewed_unique_notes']}/{summary['total_jlab_notes']} unique notes reviewed "
        f"(Listening={listen_rev}, Reading={read_rev}), {summary['mapped_concepts']} grammar concepts updated "
        f"(high={summary['friction_counts']['high']}, moderate={summary['friction_counts']['moderate']}, low={summary['friction_counts']['low']})."
    )
    if not args.dry_run:
        write_import_report(args.lang, args.report, summary, info_notes)
        print(f"Wrote {args.report}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
