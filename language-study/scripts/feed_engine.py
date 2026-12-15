#!/usr/bin/env python3
"""Infinite-scroll feed catalog builder, facet filter, and hybrid SM-2 scheduler."""

from __future__ import annotations

import copy
import datetime as dt
import hashlib
import json
import random
import re
import threading
from pathlib import Path
from typing import Any
from urllib.parse import quote

import sync_grammar_outline

JLPT_ORDER = ["N5", "N4", "N3", "N2", "N1"]
LEVEL_LABELS = {
    "N5": "N5 · Foundations",
    "N4": "N4 · Bridge",
    "N3": "N3 · Intermediate",
    "N2": "N2 · Upper-Int",
    "N1": "N1 · Advanced",
}

NON_CONTENT_POS = {
    "punct",
    "punctuation",
    "symbol",
    "particle",
    "copula",
    "copula+sfp",
    "copula+q",
    "sfp",
    "aux",
    "aux+sfp",
    "particle+past",
}

VALID_ACTIONS = {"view", "again", "good", "easy", "save"}
CROSS_CONCEPT_CONTRASTS = [
    ("TK-4.4.4-noni", "TK-4.4.5-ga-kedo", "noni-vs-ga-kedo", "Unexpected Contrast (のに) vs. Soft Bridge (が・けど)"),
    ("TK-4.4.3-kara-node", "TK-4.4.4-noni", "kara-node-vs-noni", "Cause & Reason (から・ので) vs. Unexpected Contrast (のに)"),
]

BAND_TOKEN_RE = re.compile(r"N[1-5]")
_FEED_LOCK = threading.RLock()


def read_json(path: Path, default: Any) -> Any:
    if not path.is_file():
        return copy.deepcopy(default)
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError):
        return copy.deepcopy(default)
    return data if isinstance(data, dict) else copy.deepcopy(default)


def write_json_atomic(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp.replace(path)


def default_feed_state(lang: str, now_iso: str | None = None) -> dict[str, Any]:
    return {
        "schema_version": "1.0",
        "language": lang,
        "updated_at": now_iso or dt.datetime.now().isoformat(timespec="seconds"),
        "totals": {"views": 0, "ratings": 0},
        "by_date": {},
        "cards": {},
    }


def load_feed_state(lang_dir: Path, lang: str) -> dict[str, Any]:
    path = lang_dir / "data" / "feed-state.json"
    data = read_json(path, default_feed_state(lang))
    data.setdefault("schema_version", "1.0")
    data.setdefault("language", lang)
    if not isinstance(data.get("totals"), dict):
        data["totals"] = {"views": 0, "ratings": 0}
    else:
        data["totals"].setdefault("views", 0)
        data["totals"].setdefault("ratings", 0)
    if not isinstance(data.get("by_date"), dict):
        data["by_date"] = {}
    if not isinstance(data.get("cards"), dict):
        data["cards"] = {}
    return data


def save_feed_state(lang_dir: Path, state: dict[str, Any]) -> None:
    write_json_atomic(lang_dir / "data" / "feed-state.json", state)


def default_card_entry(card_id: str, kind: str) -> dict[str, Any]:
    return {
        "card_id": card_id,
        "kind": kind,
        "seen_count": 0,
        "pass_views": 0,
        "review_count": 0,
        "lapses": 0,
        "streak": 0,
        "ease": 2.5,
        "interval_hours": 0.0,
        "due_at": "",
        "last_seen": "",
        "last_action": "",
        "saved": False,
        "context_cursor": 0,
    }


def format_interval(hours: float) -> str:
    if hours <= 0:
        return "Now"
    if hours < 1.0:
        mins = max(1, round(hours * 60))
        return f"{mins}m"
    if hours < 24.0:
        return f"{max(1, round(hours))}h"
    days = hours / 24.0
    if days < 30.0:
        return f"{max(1, round(days))}d"
    months = days / 30.0
    return f"{max(1, round(months))}mo"


def expand_jlpt_band(band: str | None) -> list[str]:
    found = BAND_TOKEN_RE.findall(band or "")
    if not found:
        return []
    if len(found) == 1:
        return [found[0]]
    i0 = JLPT_ORDER.index(found[0])
    i1 = JLPT_ORDER.index(found[1])
    lo, hi = min(i0, i1), max(i0, i1)
    return JLPT_ORDER[lo : hi + 1]


def sort_levels(levels: set[str] | list[str]) -> list[str]:
    lvl_set = set(levels)
    ordered = [lvl for lvl in JLPT_ORDER if lvl in lvl_set]
    return ordered or ["N5"]


def classify_sentence_levels(
    sent: dict[str, Any],
    passage_level: str,
    spotlight_gids: list[str],
    concept_by_id: dict[str, dict[str, Any]],
) -> list[str]:
    p_levels = expand_jlpt_band(passage_level)
    if any(lvl not in {"N5", "N4"} for lvl in p_levels):
        return p_levels
    if p_levels == ["N5"]:
        return ["N5"]

    gids = set(spotlight_gids)
    for tok in sent.get("tokens", []):
        gid = tok.get("grammar_id")
        if gid:
            gids.add(gid)

    bands = [expand_jlpt_band(concept_by_id[gid].get("jlpt_band", "")) for gid in gids if gid in concept_by_id]
    has_n4_only = any("N4" in b and "N5" not in b for b in bands)
    has_n4_any = any("N4" in b for b in bands)
    tok_count = sum(
        1 for tok in sent.get("tokens", []) if str(tok.get("pos") or "").lower() not in {"punct", "punctuation", "symbol"}
    )

    if has_n4_only or tok_count >= 13:
        return ["N4"]
    if has_n4_any and tok_count >= 9:
        return ["N5", "N4"]
    return ["N5"]


def _resolve_sentence_audio(lang: str, passage: dict[str, Any], pid: str, sent: dict[str, Any]) -> tuple[str, float | None, float | None]:
    if passage.get("mode") == "song" and passage.get("audio_track") and isinstance(sent.get("start_sec"), (int, float)):
        audio_url = f"/audio/{quote(lang)}/tracks/{quote(str(passage['audio_track']))}"
        end_sec = float(sent["end_sec"]) if isinstance(sent.get("end_sec"), (int, float)) else None
        return audio_url, float(sent["start_sec"]), end_sec
    if sent.get("audio"):
        audio_url = f"/audio/{quote(lang)}/{quote(pid)}/{quote(str(sent['audio']))}"
        return audio_url, None, None
    return "", None, None


def _build_contrast_cards(
    spotlight_items: list[dict[str, Any]],
    concept_by_id: dict[str, dict[str, Any]],
) -> list[dict[str, Any]]:
    by_gid_var: dict[str, dict[str, list[dict[str, Any]]]] = {}
    for item in spotlight_items:
        gid = item["grammar_id"]
        var = item["variation"]
        by_gid_var.setdefault(gid, {}).setdefault(var, []).append(item)

    contrast_cards: list[dict[str, Any]] = []
    seen_pair_keys: set[tuple[str, str]] = set()

    def pick_rep(candidates: list[dict[str, Any]], avoid_sid: str | None = None) -> dict[str, Any]:
        for c in candidates:
            key = f"{c['passage_id']}:{c['sentence_id']}"
            if key != avoid_sid and c.get("diagram"):
                return c
        for c in candidates:
            key = f"{c['passage_id']}:{c['sentence_id']}"
            if key != avoid_sid:
                return c
        return candidates[0]

    for gid, var_map in sorted(by_gid_var.items()):
        variations = list(var_map.keys())
        if len(variations) < 2:
            continue
        concept = concept_by_id.get(gid, {})
        pair_indices: list[tuple[int, int]] = []
        if len(variations) == 2:
            pair_indices = [(0, 1)]
        elif len(variations) == 3:
            pair_indices = [(0, 1), (0, 2), (1, 2)]
        else:
            pair_indices = [(0, 1), (2, 3), (0, 2)]

        for idx_a, idx_b in pair_indices:
            va, vb = variations[idx_a], variations[idx_b]
            rep_a = pick_rep(var_map[va])
            rep_b = pick_rep(var_map[vb], avoid_sid=f"{rep_a['passage_id']}:{rep_a['sentence_id']}")
            key_a = f"{rep_a['passage_id']}:{rep_a['sentence_id']}"
            key_b = f"{rep_b['passage_id']}:{rep_b['sentence_id']}"
            if key_a == key_b:
                continue
            pair_sig = tuple(sorted([key_a, key_b]))
            seen_pair_keys.add(pair_sig)

            slug_hash = hashlib.sha1(f"{gid}|{va}|{vb}".encode("utf-8")).hexdigest()[:8]
            diagrams: list[str] = []
            for d in (rep_a.get("diagram"), rep_b.get("diagram")):
                if d and d not in diagrams:
                    diagrams.append(d)

            levels = sort_levels(set(rep_a["levels"]) | set(rep_b["levels"]))
            ch = concept.get("chapter")
            chapters = [ch] if isinstance(ch, int) else sorted(set(rep_a["chapters"]) | set(rep_b["chapters"]))
            passage_ids = sorted({rep_a["passage_id"], rep_b["passage_id"]})

            contrast_cards.append(
                {
                    "card_id": f"contrast:{gid}:{slug_hash}",
                    "kind": "contrast",
                    "title": concept.get("title", gid),
                    "section": concept.get("section", ""),
                    "patterns": concept.get("patterns", []),
                    "mental_model": concept.get("mental_model", ""),
                    "core_forms": concept.get("core_forms", ""),
                    "prompt": "Compare how the highlighted pattern shifts meaning or structure between A and B.",
                    "item_a": rep_a,
                    "item_b": rep_b,
                    "diagrams": diagrams,
                    "levels": levels,
                    "chapters": chapters,
                    "grammar_ids": [gid],
                    "passage_ids": passage_ids,
                }
            )

    for gid_a, gid_b, slug, custom_title in CROSS_CONCEPT_CONTRASTS:
        vars_a = by_gid_var.get(gid_a)
        vars_b = by_gid_var.get(gid_b)
        if not vars_a or not vars_b:
            continue
        rep_a = pick_rep(next(iter(vars_a.values())))
        rep_b = pick_rep(next(iter(vars_b.values())), avoid_sid=f"{rep_a['passage_id']}:{rep_a['sentence_id']}")
        key_a = f"{rep_a['passage_id']}:{rep_a['sentence_id']}"
        key_b = f"{rep_b['passage_id']}:{rep_b['sentence_id']}"
        if key_a == key_b or tuple(sorted([key_a, key_b])) in seen_pair_keys:
            continue

        c_a = concept_by_id.get(gid_a, {})
        c_b = concept_by_id.get(gid_b, {})
        diagrams = []
        for d in (rep_a.get("diagram"), rep_b.get("diagram")):
            if d and d not in diagrams:
                diagrams.append(d)

        chapters = sorted({c for c in (c_a.get("chapter"), c_b.get("chapter")) if isinstance(c, int)})
        levels = sort_levels(set(rep_a["levels"]) | set(rep_b["levels"]))
        mental_model = " | ".join(
            part for part in (c_a.get("mental_model", ""), c_b.get("mental_model", "")) if part
        )
        patterns = list(dict.fromkeys([*(c_a.get("patterns", [])), *(c_b.get("patterns", []))]))

        contrast_cards.append(
            {
                "card_id": f"contrast:cross:{slug}",
                "kind": "contrast",
                "title": custom_title,
                "section": f"{c_a.get('section', '')} vs {c_b.get('section', '')}".strip(),
                "patterns": patterns,
                "mental_model": mental_model,
                "core_forms": f"{c_a.get('core_forms', '')} / {c_b.get('core_forms', '')}".strip(" /"),
                "prompt": "Compare the relationship between clauses in A vs. B before flipping for the rule.",
                "item_a": rep_a,
                "item_b": rep_b,
                "diagrams": diagrams,
                "levels": levels,
                "chapters": chapters,
                "grammar_ids": [gid_a, gid_b],
                "passage_ids": sorted({rep_a["passage_id"], rep_b["passage_id"]}),
            }
        )

    return contrast_cards


def build_card_catalog(
    lang_dir: Path,
    lang: str,
    vocab: dict[str, Any],
    grammar: dict[str, Any],
    concept_manifest: dict[str, Any],
) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]], list[dict[str, Any]]]:
    """Build sentence, word, and contrast cards dynamically from passages and data banks."""
    concepts = grammar.get("concepts", [])
    concept_by_id = {c["id"]: c for c in concepts if "id" in c}
    passages_dir = lang_dir / "passages"

    cards: list[dict[str, Any]] = []
    passages_meta: list[dict[str, Any]] = []
    spotlight_items: list[dict[str, Any]] = []
    word_acc: dict[str, dict[str, Any]] = {}

    if passages_dir.is_dir():
        for path in sorted(passages_dir.glob("*.json")):
            try:
                passage = json.loads(path.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                continue

            pid = passage.get("id") or path.stem
            ptitle = passage.get("title", pid)
            ptitle_en = passage.get("title_en", "")
            pgenre = passage.get("genre", passage.get("mode", "story"))
            plevel = passage.get("level", "N5-N4")
            sentences = passage.get("sentences", [])

            passages_meta.append(
                {
                    "id": pid,
                    "title": ptitle,
                    "title_en": ptitle_en,
                    "level": plevel,
                }
            )

            spotlights_by_sid: dict[str, list[dict[str, Any]]] = {}
            for sp in passage.get("grammar_spotlights", []):
                sid = sp.get("sentence_id")
                gid = sp.get("grammar_id")
                if sid and gid:
                    c_obj = concept_by_id.get(gid, {})
                    spotlights_by_sid.setdefault(sid, []).append(
                        {
                            "grammar_id": gid,
                            "variation": str(sp.get("variation") or ""),
                            "title": c_obj.get("title", gid),
                            "section": c_obj.get("section", ""),
                            "mental_model": c_obj.get("mental_model", ""),
                        }
                    )

            for s_idx, sent in enumerate(sentences):
                sid = sent.get("id") or f"s{s_idx + 1:02d}"
                sent_spotlights = spotlights_by_sid.get(sid, [])
                sp_gids = [sp["grammar_id"] for sp in sent_spotlights]
                levels = classify_sentence_levels(sent, plevel, sp_gids, concept_by_id)

                tok_gids: list[str] = []
                diagrams: list[str] = []
                diagram_by_gid: dict[str, str] = {}

                for tok in sent.get("tokens", []):
                    gid = tok.get("grammar_id")
                    diag = tok.get("diagram")
                    if gid and gid not in tok_gids:
                        tok_gids.append(gid)
                    if gid and diag and gid not in diagram_by_gid:
                        diagram_by_gid[gid] = diag
                    if diag and (gid or tok.get("grammar_note")) and diag not in diagrams:
                        diagrams.append(diag)

                for tok in sent.get("tokens", []):
                    diag = tok.get("diagram")
                    if diag and diag not in diagrams:
                        diagrams.append(diag)

                all_gids = sorted(set(sp_gids) | set(tok_gids))
                chapters = sorted(
                    {
                        concept_by_id[gid]["chapter"]
                        for gid in all_gids
                        if gid in concept_by_id and isinstance(concept_by_id[gid].get("chapter"), int)
                    }
                )
                audio_url, start_sec, end_sec = _resolve_sentence_audio(lang, passage, pid, sent)

                sent_card = {
                    "card_id": f"sent:{pid}:{sid}",
                    "kind": "sentence",
                    "passage_id": pid,
                    "passage_title": ptitle,
                    "passage_title_en": ptitle_en,
                    "genre": pgenre,
                    "passage_level": plevel,
                    "sentence_id": sid,
                    "sentence_idx": s_idx,
                    "speaker": sent.get("speaker", "narrator"),
                    "speaker_label": sent.get("speaker_label", "Narrator"),
                    "text": sent.get("text", ""),
                    "tokens": sent.get("tokens", []),
                    "translation": sent.get("translation", ""),
                    "literal": sent.get("literal", ""),
                    "audio_url": audio_url,
                    "start_sec": start_sec,
                    "end_sec": end_sec,
                    "spotlights": sent_spotlights,
                    "diagrams": diagrams,
                    "levels": levels,
                    "chapters": chapters,
                    "grammar_ids": all_gids,
                    "passage_ids": [pid],
                }
                cards.append(sent_card)

                for sp in sent_spotlights:
                    gid = sp["grammar_id"]
                    diag = diagram_by_gid.get(gid) or (diagrams[0] if diagrams else "")
                    spotlight_items.append(
                        {
                            "passage_id": pid,
                            "passage_title": ptitle,
                            "sentence_id": sid,
                            "sentence_idx": s_idx,
                            "text": sent.get("text", ""),
                            "tokens": sent.get("tokens", []),
                            "translation": sent.get("translation", ""),
                            "literal": sent.get("literal", ""),
                            "audio_url": audio_url,
                            "start_sec": start_sec,
                            "end_sec": end_sec,
                            "variation": sp["variation"],
                            "grammar_id": gid,
                            "diagram": diag,
                            "levels": levels,
                            "chapters": chapters,
                        }
                    )

                # Accumulate word cards from content tokens
                seen_lemmas_in_sent: dict[str, dict[str, Any]] = {}
                for tok in sent.get("tokens", []):
                    pos = str(tok.get("pos") or "").lower()
                    if pos in NON_CONTENT_POS:
                        continue
                    lemma = str(tok.get("lemma") or tok.get("surface") or "").strip()
                    if not lemma:
                        continue

                    acc = word_acc.get(lemma)
                    if acc is None:
                        acc = {
                            "lemma": lemma,
                            "reading": "",
                            "ruby": None,
                            "pos": pos,
                            "glosses": [],
                            "core_meanings": [],
                            "concept_slug": "",
                            "emoji": "",
                            "examples": [],
                            "levels": set(),
                            "chapters": set(),
                            "grammar_ids": set(),
                            "passage_ids": set(),
                        }
                        word_acc[lemma] = acc

                    surface = str(tok.get("surface") or "")
                    reading = str(tok.get("reading") or "")
                    if surface == lemma and reading and not acc["reading"]:
                        acc["reading"] = reading
                        if isinstance(tok.get("ruby"), list) and tok["ruby"]:
                            acc["ruby"] = tok["ruby"]
                    elif not acc["reading"] and reading:
                        acc["reading"] = reading
                        if surface == lemma and isinstance(tok.get("ruby"), list):
                            acc["ruby"] = tok["ruby"]

                    if not acc["pos"] and pos:
                        acc["pos"] = pos
                    if tok.get("concept_slug") and not acc["concept_slug"]:
                        acc["concept_slug"] = str(tok["concept_slug"])
                    if tok.get("emoji") and not acc["emoji"]:
                        acc["emoji"] = str(tok["emoji"])
                    gloss = str(tok.get("gloss") or "").strip()
                    core = str(tok.get("core_meaning") or "").strip()
                    if gloss and gloss not in acc["glosses"]:
                        acc["glosses"].append(gloss)
                    if core and core not in acc["core_meanings"]:
                        acc["core_meanings"].append(core)

                    acc["levels"].update(levels)
                    acc["chapters"].update(chapters)
                    acc["grammar_ids"].update(all_gids)
                    acc["passage_ids"].add(pid)
                    if tok.get("grammar_id"):
                        gid = tok["grammar_id"]
                        acc["grammar_ids"].add(gid)
                        if gid in concept_by_id and isinstance(concept_by_id[gid].get("chapter"), int):
                            acc["chapters"].add(concept_by_id[gid]["chapter"])

                    ex_entry = seen_lemmas_in_sent.get(lemma)
                    if ex_entry is None:
                        ex_entry = {
                            "passage_id": pid,
                            "passage_title": ptitle,
                            "sentence_id": sid,
                            "sentence_idx": s_idx,
                            "text": sent.get("text", ""),
                            "tokens": sent.get("tokens", []),
                            "translation": sent.get("translation", ""),
                            "literal": sent.get("literal", ""),
                            "audio_url": audio_url,
                            "start_sec": start_sec,
                            "end_sec": end_sec,
                            "matched_surfaces": [],
                        }
                        seen_lemmas_in_sent[lemma] = ex_entry
                    if surface and surface not in ex_entry["matched_surfaces"]:
                        ex_entry["matched_surfaces"].append(surface)

                for lemma, ex_entry in seen_lemmas_in_sent.items():
                    word_acc[lemma]["examples"].append(ex_entry)

    # Merge any extra words from vocab-bank.json (e.g., imported Kaishi/Anki decks)
    vocab_words = vocab.get("words", {})
    if not isinstance(vocab_words, dict):
        vocab_words = {}
    for lemma, w_entry in sorted(vocab_words.items()):
        if not lemma or not isinstance(w_entry, dict):
            continue
        pos = str(w_entry.get("pos") or "").lower()
        if pos in NON_CONTENT_POS:
            continue
        if lemma not in word_acc:
            word_acc[lemma] = {
                "lemma": lemma,
                "reading": str(w_entry.get("reading") or ""),
                "ruby": None,
                "pos": pos or "word",
                "glosses": list(w_entry.get("meanings") or []),
                "core_meanings": list(w_entry.get("meanings") or []),
                "concept_slug": str(w_entry.get("concept_slug") or ""),
                "emoji": "",
                "examples": [],
                "levels": {"N5"},
                "chapters": set(),
                "grammar_ids": set(),
                "passage_ids": set(),
            }
        else:
            acc = word_acc[lemma]
            if w_entry.get("reading") and not acc["reading"]:
                acc["reading"] = str(w_entry["reading"])
            if w_entry.get("concept_slug") and not acc["concept_slug"]:
                acc["concept_slug"] = str(w_entry["concept_slug"])
            for m in w_entry.get("meanings") or []:
                if isinstance(m, str) and m and m not in acc["glosses"]:
                    acc["glosses"].append(m)

    # Finalize word cards
    for lemma in sorted(word_acc.keys()):
        acc = word_acc[lemma]
        w_entry = vocab_words.get(lemma) if isinstance(vocab_words.get(lemma), dict) else {}
        slug = acc["concept_slug"]
        image_url = f"/media/concepts/{quote(str(concept_manifest[slug]))}" if slug and slug in concept_manifest else ""
        meanings = list(dict.fromkeys([*acc["core_meanings"], *acc["glosses"]]))
        core_meaning = acc["core_meanings"][0] if acc["core_meanings"] else (meanings[0] if meanings else "")
        cards.append(
            {
                "card_id": f"word:{lemma}",
                "kind": "word",
                "lemma": lemma,
                "reading": acc["reading"],
                "ruby": acc["ruby"],
                "pos": acc["pos"] or "word",
                "core_meaning": core_meaning,
                "meanings": meanings,
                "concept_slug": slug,
                "image_url": image_url,
                "emoji": acc["emoji"],
                "examples": acc["examples"],
                "struggled": bool(w_entry.get("struggled", False)),
                "anki_lapses": int(w_entry.get("anki_lapses", 0) or 0),
                "anki_ivl": w_entry.get("anki_ivl"),
                "vocab_status": str(w_entry.get("status") or "new"),
                "levels": sort_levels(acc["levels"]),
                "chapters": sorted(acc["chapters"]),
                "grammar_ids": sorted(acc["grammar_ids"]),
                "passage_ids": sorted(acc["passage_ids"]),
            }
        )

    # Add contrast cards
    cards.extend(_build_contrast_cards(spotlight_items, concept_by_id))

    by_id = {c["card_id"]: c for c in cards}
    return cards, by_id, passages_meta


def build_facets(
    catalog: list[dict[str, Any]],
    grammar: dict[str, Any],
    passages_meta: list[dict[str, Any]],
) -> dict[str, Any]:
    """Compute live counts for Difficulty, Curriculum, and Passage sidebar filters."""
    level_counts = {lvl: 0 for lvl in JLPT_ORDER}
    chapter_counts: dict[int, int] = {}
    grammar_counts: dict[str, int] = {}
    passage_counts: dict[str, int] = {}

    for card in catalog:
        for lvl in card.get("levels", []):
            if lvl in level_counts:
                level_counts[lvl] += 1
        for ch in card.get("chapters", []):
            chapter_counts[ch] = chapter_counts.get(ch, 0) + 1
        for gid in card.get("grammar_ids", []):
            grammar_counts[gid] = grammar_counts.get(gid, 0) + 1
        for pid in card.get("passage_ids", []):
            passage_counts[pid] = passage_counts.get(pid, 0) + 1

    levels_facet = [
        {"id": lvl, "label": LEVEL_LABELS[lvl], "count": level_counts[lvl]}
        for lvl in JLPT_ORDER
    ]

    concepts_by_chapter: dict[int, list[dict[str, Any]]] = {}
    for c in grammar.get("concepts", []):
        ch = c.get("chapter")
        gid = c.get("id")
        if not isinstance(ch, int) or not gid:
            continue
        cnt = grammar_counts.get(gid, 0)
        if cnt > 0:
            concepts_by_chapter.setdefault(ch, []).append(
                {
                    "id": gid,
                    "section": c.get("section", ""),
                    "title": c.get("title", gid),
                    "jlpt_band": c.get("jlpt_band", ""),
                    "count": cnt,
                }
            )

    chapters_facet = []
    for ch in grammar.get("chapters", []):
        ch_num = ch.get("chapter")
        if not isinstance(ch_num, int):
            continue
        chapters_facet.append(
            {
                "chapter": ch_num,
                "title": ch.get("title", f"Chapter {ch_num}"),
                "count": chapter_counts.get(ch_num, 0),
                "concepts": concepts_by_chapter.get(ch_num, []),
            }
        )

    passages_facet = [
        {
            "id": p["id"],
            "title": p["title"],
            "title_en": p.get("title_en", ""),
            "level": p.get("level", ""),
            "count": passage_counts.get(p["id"], 0),
        }
        for p in passages_meta
    ]

    return {
        "total_cards": len(catalog),
        "levels": levels_facet,
        "chapters": chapters_facet,
        "passages": passages_facet,
    }


def _matches_sidebar(
    card: dict[str, Any],
    level: str,
    chapter: str,
    grammar_id: str,
    passage_id: str,
) -> bool:
    if level and level != "all":
        if level not in card.get("levels", []):
            return False
    if chapter and chapter != "all":
        try:
            ch_num = int(chapter)
        except ValueError:
            return False
        if ch_num not in card.get("chapters", []):
            return False
    if grammar_id and grammar_id != "all":
        if grammar_id not in card.get("grammar_ids", []):
            return False
    if passage_id and passage_id != "all":
        if passage_id not in card.get("passage_ids", []):
            return False
    return True


def _is_card_due(entry: dict[str, Any] | None, now_dt: dt.datetime) -> bool:
    if not entry or int(entry.get("seen_count", 0)) <= 0:
        return False
    due_str = entry.get("due_at") or ""
    if not due_str:
        return False
    try:
        due_dt = dt.datetime.fromisoformat(due_str)
    except ValueError:
        return False
    return due_dt <= now_dt


def _decorate_card(
    card: dict[str, Any],
    entry: dict[str, Any] | None,
    vocab_words: dict[str, Any],
    schedule_bucket: str,
    now_dt: dt.datetime,
) -> dict[str, Any]:
    out = dict(card)
    state_entry = entry or default_card_entry(card["card_id"], card["kind"])
    seen = int(state_entry.get("seen_count", 0))
    interval_h = float(state_entry.get("interval_hours", 0.0))
    is_due = _is_card_due(state_entry, now_dt)

    out["srs"] = {
        "seen_count": seen,
        "pass_views": int(state_entry.get("pass_views", 0)),
        "review_count": int(state_entry.get("review_count", 0)),
        "lapses": int(state_entry.get("lapses", 0)),
        "streak": int(state_entry.get("streak", 0)),
        "ease": float(state_entry.get("ease", 2.5)),
        "interval_hours": interval_h,
        "due_at": state_entry.get("due_at", ""),
        "last_seen": state_entry.get("last_seen", ""),
        "last_action": state_entry.get("last_action", ""),
        "saved": bool(state_entry.get("saved", False)),
        "is_due": is_due,
        "schedule_bucket": schedule_bucket,
        "next_interval_label": format_interval(interval_h) if seen > 0 else "New",
        "context_cursor": int(state_entry.get("context_cursor", 0)),
    }

    if card["kind"] == "word":
        examples = card.get("examples", [])
        cursor = int(state_entry.get("context_cursor", 0))
        out["active_example_idx"] = (cursor % len(examples)) if examples else 0
        w_state = vocab_words.get(card["lemma"], {})
        out["word_status"] = w_state.get("status", "new")
        out["vocab_exposure_count"] = int(w_state.get("exposure_count", 0))

    return out


def _fresh_priority(card: dict[str, Any], rng: random.Random) -> tuple[int, float]:
    score = 0
    if card["kind"] == "word":
        if card.get("examples"):
            score += 4
        if card.get("image_url"):
            score += 3
        if card.get("struggled"):
            score += 2
        if len(card.get("examples", [])) >= 2:
            score += 1
        if card.get("grammar_ids"):
            score += 1
        if card.get("vocab_status") == "known":
            score -= 4
    elif card["kind"] == "sentence":
        if card.get("spotlights"):
            score += 3
        if card.get("diagrams"):
            score += 1
    elif card["kind"] == "contrast":
        if card.get("diagrams"):
            score += 3
    return (-score, rng.random())


def _interleave_for_you(
    ordered_by_kind: dict[str, list[tuple[dict[str, Any], str]]],
    limit: int,
) -> list[tuple[dict[str, Any], str]]:
    """Interleave roughly 5 sentence : 5 word : 2 contrast per 12 cards without 3 identical types in a row."""
    pattern = [
        "sentence",
        "word",
        "sentence",
        "word",
        "contrast",
        "sentence",
        "word",
        "sentence",
        "word",
        "contrast",
        "sentence",
        "word",
    ]
    queues = {k: list(v) for k, v in ordered_by_kind.items()}
    picked: list[tuple[dict[str, Any], str]] = []
    last_two: list[str] = []

    def has_any() -> bool:
        return any(queues[k] for k in queues)

    step = 0
    while len(picked) < limit and has_any():
        desired = pattern[step % len(pattern)]
        step += 1

        chosen_kind = None
        if queues.get(desired) and not (len(last_two) == 2 and last_two[0] == desired and last_two[1] == desired):
            chosen_kind = desired
        else:
            # Find another non-empty kind avoiding 3-in-a-row if possible
            for fallback in ("sentence", "word", "contrast"):
                if queues.get(fallback) and not (len(last_two) == 2 and last_two[0] == fallback and last_two[1] == fallback):
                    chosen_kind = fallback
                    break
            if chosen_kind is None:
                for fallback in ("sentence", "word", "contrast"):
                    if queues.get(fallback):
                        chosen_kind = fallback
                        break

        if chosen_kind is None:
            break
        item = queues[chosen_kind].pop(0)
        picked.append(item)
        last_two = (last_two + [chosen_kind])[-2:]

    return picked


def get_feed_batch(
    lang_dir: Path,
    lang: str,
    vocab: dict[str, Any],
    grammar: dict[str, Any],
    concept_manifest: dict[str, Any],
    *,
    filter_mode: str = "for_you",
    level: str = "all",
    chapter: str = "all",
    grammar_id: str = "all",
    passage_id: str = "all",
    limit: int = 12,
    exclude_ids: list[str] | None = None,
    now_dt: dt.datetime | None = None,
    seed: int | None = None,
) -> dict[str, Any]:
    """Build an endless, balanced, filter-aware batch of cards for the Feed."""
    now = now_dt or dt.datetime.now()
    rng = random.Random(seed)
    limit = max(1, min(int(limit or 12), 40))
    exclude_set = set(exclude_ids or [])

    feed_state = load_feed_state(lang_dir, lang)
    cards_state = feed_state.get("cards", {})
    vocab_words = vocab.get("words", {})

    catalog, _, passages_meta = build_card_catalog(lang_dir, lang, vocab, grammar, concept_manifest)
    facets = build_facets(catalog, grammar, passages_meta)

    scoped = [
        c
        for c in catalog
        if _matches_sidebar(c, level=level, chapter=chapter, grammar_id=grammar_id, passage_id=passage_id)
    ]

    due_count = sum(1 for c in scoped if _is_card_due(cards_state.get(c["card_id"]), now))
    saved_count = sum(1 for c in scoped if bool((cards_state.get(c["card_id"]) or {}).get("saved", False)))
    unseen_count = sum(1 for c in scoped if int((cards_state.get(c["card_id"]) or {}).get("seen_count", 0)) == 0)

    if filter_mode in {"sentence", "word", "contrast"}:
        candidates = [c for c in scoped if c["kind"] == filter_mode]
    elif filter_mode == "due":
        candidates = [
            c
            for c in scoped
            if _is_card_due(cards_state.get(c["card_id"]), now)
            or (cards_state.get(c["card_id"]) or {}).get("last_action") == "again"
        ]
    elif filter_mode == "saved":
        candidates = [c for c in scoped if bool((cards_state.get(c["card_id"]) or {}).get("saved", False))]
    else:
        candidates = scoped

    # For strict empty views (Due / Saved with 0 items), return empty list cleanly
    if filter_mode in {"due", "saved"} and not candidates:
        return {
            "cards": [],
            "word_states": {},
            "concept_manifest": concept_manifest,
            "facets": facets,
            "meta": {
                "filter": filter_mode,
                "scoped_total": len(scoped),
                "due_count": due_count,
                "saved_count": saved_count,
                "unseen_count": unseen_count,
                "has_more": False,
            },
        }

    # Exclude recently seen cards unless doing so leaves fewer than limit items
    available = [c for c in candidates if c["card_id"] not in exclude_set]
    if len(available) < min(limit, len(candidates)):
        # Keep non-excluded first, then refill from oldest in exclude_ids
        available_ids = {c["card_id"] for c in available}
        by_cid = {c["card_id"]: c for c in candidates}
        refill = [by_cid[cid] for cid in (exclude_ids or []) if cid in by_cid and cid not in available_ids]
        available.extend(refill)
        if len(available) < min(limit, len(candidates)):
            for c in candidates:
                if c["card_id"] not in available_ids:
                    available.append(c)
                    available_ids.add(c["card_id"])

    due_bucket: list[tuple[dict[str, Any], str]] = []
    fresh_bucket: list[tuple[dict[str, Any], str]] = []
    early_bucket: list[tuple[dict[str, Any], str]] = []

    for c in available:
        st = cards_state.get(c["card_id"])
        seen = int((st or {}).get("seen_count", 0))
        if _is_card_due(st, now):
            due_bucket.append((c, "due"))
        elif seen <= 0:
            fresh_bucket.append((c, "new"))
        else:
            early_bucket.append((c, "early_review"))

    due_bucket.sort(
        key=lambda pair: (
            -int((cards_state.get(pair[0]["card_id"]) or {}).get("lapses", 0)),
            -int(bool((cards_state.get(pair[0]["card_id"]) or {}).get("saved", False))),
            str((cards_state.get(pair[0]["card_id"]) or {}).get("due_at", "")),
        )
    )
    fresh_bucket.sort(key=lambda pair: _fresh_priority(pair[0], rng))
    early_bucket.sort(
        key=lambda pair: (
            float((cards_state.get(pair[0]["card_id"]) or {}).get("interval_hours", 0.0)),
            str((cards_state.get(pair[0]["card_id"]) or {}).get("last_seen", "")),
        )
    )

    combined = [*due_bucket, *fresh_bucket, *early_bucket]

    if filter_mode == "for_you":
        by_kind: dict[str, list[tuple[dict[str, Any], str]]] = {"sentence": [], "word": [], "contrast": []}
        for pair in combined:
            by_kind.setdefault(pair[0]["kind"], []).append(pair)
        selected_pairs = _interleave_for_you(by_kind, limit=limit)
    else:
        selected_pairs = combined[:limit]

    decorated = [
        _decorate_card(card, cards_state.get(card["card_id"]), vocab_words, bucket, now)
        for card, bucket in selected_pairs
    ]

    # Collect word_states for all tokens present in this batch so popovers work immediately
    batch_word_states: dict[str, Any] = {}
    def collect_tokens(toks: list[dict[str, Any]]) -> None:
        for tok in toks:
            lem = str(tok.get("lemma") or tok.get("surface") or "").strip()
            if lem and lem not in batch_word_states:
                batch_word_states[lem] = vocab_words.get(lem, {"status": "new", "exposure_count": 0})

    for card in decorated:
        if card["kind"] == "sentence":
            collect_tokens(card.get("tokens", []))
        elif card["kind"] == "word":
            lem = card.get("lemma")
            if lem:
                batch_word_states[lem] = vocab_words.get(lem, {"status": "new", "exposure_count": 0})
            for ex in card.get("examples", []):
                collect_tokens(ex.get("tokens", []))
        elif card["kind"] == "contrast":
            collect_tokens(card.get("item_a", {}).get("tokens", []))
            collect_tokens(card.get("item_b", {}).get("tokens", []))

    has_more = len(candidates) > 0 and filter_mode not in {"due", "saved"}
    if filter_mode in {"due", "saved"}:
        has_more = len(candidates) > len(decorated) and len(available) > len(decorated)

    return {
        "cards": decorated,
        "word_states": batch_word_states,
        "concept_manifest": concept_manifest,
        "facets": facets,
        "meta": {
            "filter": filter_mode,
            "scoped_total": len(scoped),
            "due_count": due_count,
            "saved_count": saved_count,
            "unseen_count": unseen_count,
            "has_more": has_more,
        },
    }


def compute_feed_summary(lang_dir: Path, lang: str) -> dict[str, Any]:
    """Return lightweight due and view counts for studio header/stats."""
    feed_state = load_feed_state(lang_dir, lang)
    now = dt.datetime.now()
    today = now.date().isoformat()
    cards = feed_state.get("cards", {})
    due_count = sum(1 for entry in cards.values() if _is_card_due(entry, now))
    today_views = int(feed_state.get("by_date", {}).get(today, {}).get("views", 0))
    total_views = int(feed_state.get("totals", {}).get("views", 0))
    return {
        "feed_due": due_count,
        "feed_views_today": today_views,
        "feed_views_total": total_views,
    }


def _sync_grammar_outline_for_dir(lang_dir: Path, lang: str, grammar: dict[str, Any]) -> None:
    if (sync_grammar_outline.LANG_ROOT / lang).resolve() == lang_dir.resolve():
        sync_grammar_outline.sync_outline(lang)
        return
    errors = sync_grammar_outline.validate_grammar_map(grammar)
    if errors:
        raise ValueError("Grammar map validation failed:\n- " + "\n- ".join(errors))
    (lang_dir / "GRAMMAR_OUTLINE.md").write_text(
        sync_grammar_outline.render_outline_markdown(grammar),
        encoding="utf-8",
    )


def record_feed_event(
    lang_dir: Path,
    lang: str,
    card_id: str,
    action: str,
    *,
    already_viewed: bool = False,
    vocab: dict[str, Any] | None = None,
    grammar: dict[str, Any] | None = None,
    daily: dict[str, Any] | None = None,
    concept_manifest: dict[str, Any] | None = None,
    now_dt: dt.datetime | None = None,
) -> dict[str, Any]:
    with _FEED_LOCK:
        return _record_feed_event_unlocked(
            lang_dir,
            lang,
            card_id,
            action,
            already_viewed=already_viewed,
            vocab=vocab,
            grammar=grammar,
            daily=daily,
            concept_manifest=concept_manifest,
            now_dt=now_dt,
        )


def _record_feed_event_unlocked(
    lang_dir: Path,
    lang: str,
    card_id: str,
    action: str,
    *,
    already_viewed: bool = False,
    vocab: dict[str, Any] | None = None,
    grammar: dict[str, Any] | None = None,
    daily: dict[str, Any] | None = None,
    concept_manifest: dict[str, Any] | None = None,
    now_dt: dt.datetime | None = None,
) -> dict[str, Any]:
    """Record a Feed view, rating, or bookmark event and sync across Studio stores."""
    action = str(action or "").strip().lower()
    if action not in VALID_ACTIONS:
        raise ValueError(f"Invalid feed action '{action}'. Expected one of {sorted(VALID_ACTIONS)}.")
    card_id = str(card_id or "").strip()
    if not card_id:
        raise ValueError("Missing 'card_id'.")

    now = now_dt or dt.datetime.now()
    now_iso = now.isoformat(timespec="seconds")
    today = now.date().isoformat()

    vocab_path = lang_dir / "data" / "vocab-bank.json"
    grammar_path = lang_dir / "data" / "grammar-map.json"
    daily_path = lang_dir / "data" / "daily-log.json"

    if vocab is None:
        vocab = read_json(
            vocab_path,
            {"schema_version": "1.0", "language": lang, "updated_at": today, "words": {}},
        )
    if grammar is None:
        grammar = read_json(
            grammar_path,
            {"schema_version": "1.0", "language": lang, "chapters": [], "concepts": []},
        )
    if daily is None:
        daily = read_json(
            daily_path,
            {"schema_version": "1.0", "language": lang, "totals": {"sentences": 0, "passages_completed": 0}, "by_date": {}},
        )
    if concept_manifest is None:
        manifest_path = sync_grammar_outline.LANG_ROOT / "media" / "concepts" / "manifest.json"
        mdata = read_json(manifest_path, {})
        concept_manifest = mdata.get("concepts", mdata) if isinstance(mdata, dict) else {}

    catalog, by_id, _ = build_card_catalog(lang_dir, lang, vocab, grammar, concept_manifest)
    card = by_id.get(card_id)
    if card is None:
        raise ValueError(f"Feed card '{card_id}' not found.")

    feed_state = load_feed_state(lang_dir, lang)
    cards_state = feed_state.setdefault("cards", {})
    entry = cards_state.get(card_id) or default_card_entry(card_id, card["kind"])

    requeue_after: int | None = None
    count_this_encounter = action != "save" and (action == "view" or not already_viewed)

    by_date = feed_state.setdefault("by_date", {})
    day_feed = by_date.setdefault(today, {"views": 0, "ratings": 0})

    if action == "save":
        entry["saved"] = not bool(entry.get("saved", False))
    elif action == "view":
        entry["seen_count"] = int(entry.get("seen_count", 0)) + 1
        entry["pass_views"] = int(entry.get("pass_views", 0)) + 1
        entry["last_seen"] = now_iso
        entry["last_action"] = "view"
        cur_iv = float(entry.get("interval_hours", 0.0))
        new_iv = 4.0 if cur_iv <= 0.0 else min(max(round(cur_iv * 1.15, 2), 4.0), 168.0)
        entry["interval_hours"] = new_iv
        entry["due_at"] = (now + dt.timedelta(hours=new_iv)).isoformat(timespec="seconds")
        if card["kind"] == "word":
            entry["context_cursor"] = int(entry.get("context_cursor", 0)) + 1
        feed_state["totals"]["views"] = int(feed_state["totals"].get("views", 0)) + 1
        day_feed["views"] = int(day_feed.get("views", 0)) + 1
    else:
        # SRS Rating: again | good | easy
        if not already_viewed:
            entry["seen_count"] = int(entry.get("seen_count", 0)) + 1
            feed_state["totals"]["views"] = int(feed_state["totals"].get("views", 0)) + 1
            day_feed["views"] = int(day_feed.get("views", 0)) + 1
            if card["kind"] == "word":
                entry["context_cursor"] = int(entry.get("context_cursor", 0)) + 1

        entry["review_count"] = int(entry.get("review_count", 0)) + 1
        entry["last_seen"] = now_iso
        entry["last_action"] = action
        feed_state["totals"]["ratings"] = int(feed_state["totals"].get("ratings", 0)) + 1
        day_feed["ratings"] = int(day_feed.get("ratings", 0)) + 1

        ease = float(entry.get("ease", 2.5))
        streak = int(entry.get("streak", 0))
        cur_iv = float(entry.get("interval_hours", 0.0))

        if action == "again":
            entry["lapses"] = int(entry.get("lapses", 0)) + 1
            entry["streak"] = 0
            entry["ease"] = max(1.3, round(ease - 0.2, 2))
            entry["interval_hours"] = 0.05
            entry["due_at"] = (now + dt.timedelta(minutes=3)).isoformat(timespec="seconds")
            requeue_after = 4
        elif action == "good":
            streak += 1
            entry["streak"] = streak
            entry["ease"] = min(2.8, round(ease + 0.05, 2))
            if streak == 1:
                new_iv = 24.0
            elif streak == 2:
                new_iv = 72.0
            else:
                new_iv = min(round(max(72.0, cur_iv) * entry["ease"], 1), 2160.0)
            entry["interval_hours"] = new_iv
            entry["due_at"] = (now + dt.timedelta(hours=new_iv)).isoformat(timespec="seconds")
        elif action == "easy":
            streak += 1
            entry["streak"] = streak
            entry["ease"] = min(3.0, round(ease + 0.15, 2))
            new_iv = min(max(336.0, round(max(cur_iv, 24.0) * entry["ease"] * 1.3, 1)), 4320.0)
            entry["interval_hours"] = new_iv
            entry["due_at"] = (now + dt.timedelta(hours=new_iv)).isoformat(timespec="seconds")

    cards_state[card_id] = entry
    feed_state["updated_at"] = now_iso
    save_feed_state(lang_dir, feed_state)

    # Cross-store synchronization
    vocab_changed = False
    daily_changed = False
    grammar_changed = False
    updated_word_entry: dict[str, Any] | None = None

    words = vocab.setdefault("words", {})

    if card["kind"] == "sentence" and count_this_encounter:
        totals = daily.setdefault("totals", {"sentences": 0, "passages_completed": 0})
        totals["sentences"] = int(totals.get("sentences", 0)) + 1
        d_by_date = daily.setdefault("by_date", {})
        day_entry = d_by_date.setdefault(
            today,
            {"sentences": 0, "passages_completed": 0, "reading_passages": 0, "listening_passages": 0, "events": []},
        )
        day_entry["sentences"] = int(day_entry.get("sentences", 0)) + 1
        day_entry["feed_sentences"] = int(day_entry.get("feed_sentences", 0)) + 1
        daily_changed = True

        seen_tok_lemmas: set[str] = set()
        for tok in card.get("tokens", []):
            pos = str(tok.get("pos") or "").lower()
            lemma = str(tok.get("lemma") or tok.get("surface") or "").strip()
            if not lemma or pos in {"punct", "punctuation", "symbol"} or lemma in seen_tok_lemmas:
                continue
            seen_tok_lemmas.add(lemma)
            w_ent = words.get(lemma) or {
                "lemma": lemma,
                "reading": str(tok.get("reading") or ""),
                "meanings": [],
                "pos": str(tok.get("pos") or ""),
                "concept_slug": str(tok.get("concept_slug") or ""),
                "status": "new",
                "exposure_count": 0,
                "passages_seen": [],
                "last_seen": today,
            }
            w_ent["exposure_count"] = int(w_ent.get("exposure_count", 0)) + 1
            meaning = str(tok.get("core_meaning") or tok.get("gloss") or "").strip()
            if meaning and meaning not in w_ent.setdefault("meanings", []):
                w_ent["meanings"].append(meaning)
            if tok.get("concept_slug") and not w_ent.get("concept_slug"):
                w_ent["concept_slug"] = str(tok["concept_slug"])
            if tok.get("reading") and not w_ent.get("reading"):
                w_ent["reading"] = str(tok["reading"])
            w_ent["last_seen"] = today
            words[lemma] = w_ent
            vocab_changed = True

    if card["kind"] == "word" and action != "save":
        lemma = card["lemma"]
        w_ent = words.get(lemma) or {
            "lemma": lemma,
            "reading": card.get("reading", ""),
            "meanings": list(card.get("meanings") or []),
            "pos": card.get("pos", ""),
            "concept_slug": card.get("concept_slug", ""),
            "status": "new",
            "exposure_count": 0,
            "passages_seen": [],
            "last_seen": today,
        }
        if count_this_encounter:
            w_ent["exposure_count"] = int(w_ent.get("exposure_count", 0)) + 1
        w_ent["last_seen"] = today
        cur_status = w_ent.get("status", "new")
        if action == "again":
            w_ent["status"] = "learning"
        elif action == "good":
            if cur_status == "new":
                w_ent["status"] = "learning"
            elif cur_status == "learning" and int(entry.get("streak", 0)) >= 2:
                w_ent["status"] = "familiar"
        elif action == "easy":
            w_ent["status"] = "known"
        words[lemma] = w_ent
        updated_word_entry = w_ent
        vocab_changed = True

    if action in {"good", "easy"} and card["kind"] in {"sentence", "contrast"} and grammar.get("concepts"):
        concept_by_id = {c["id"]: c for c in grammar.get("concepts", []) if "id" in c}
        spot_entries: list[tuple[str, str]] = []
        if card["kind"] == "sentence":
            for sp in card.get("spotlights", []):
                spot_entries.append((sp["grammar_id"], sp.get("variation", "")))
            if not spot_entries:
                for gid in card.get("grammar_ids", []):
                    spot_entries.append((gid, ""))
        else:
            for item in (card.get("item_a", {}), card.get("item_b", {})):
                if item.get("grammar_id"):
                    spot_entries.append((item["grammar_id"], item.get("variation", "")))

        touched: dict[str, list[str]] = {}
        for gid, var in spot_entries:
            if gid in concept_by_id:
                touched.setdefault(gid, [])
                if var:
                    touched[gid].append(var)

        for gid, vars_list in touched.items():
            c_obj = concept_by_id[gid]
            c_obj["exposure_count"] = int(c_obj.get("exposure_count", 0)) + 1
            c_obj["last_practiced"] = today
            seen_vars = c_obj.setdefault("variations_seen", [])
            for v in vars_list:
                if v and v not in seen_vars:
                    seen_vars.append(v)
            if c_obj.get("status") in {None, "", "unseen"}:
                c_obj["status"] = "learning"
            elif c_obj.get("status") == "learning" and int(c_obj["exposure_count"]) >= 5:
                c_obj["status"] = "practicing"
            grammar_changed = True

    if daily_changed:
        write_json_atomic(daily_path, daily)
    if vocab_changed:
        vocab["updated_at"] = today
        write_json_atomic(vocab_path, vocab)
    if grammar_changed:
        grammar["updated_at"] = today
        write_json_atomic(grammar_path, grammar)
        _sync_grammar_outline_for_dir(lang_dir, lang, grammar)

    due_count = sum(1 for c in catalog if _is_card_due(cards_state.get(c["card_id"]), now))
    saved_count = sum(1 for c in catalog if bool((cards_state.get(c["card_id"]) or {}).get("saved", False)))

    next_label = format_interval(float(entry.get("interval_hours", 0.0))) if int(entry.get("seen_count", 0)) > 0 else "New"
    decorated_srs = {
        "seen_count": int(entry.get("seen_count", 0)),
        "pass_views": int(entry.get("pass_views", 0)),
        "review_count": int(entry.get("review_count", 0)),
        "lapses": int(entry.get("lapses", 0)),
        "streak": int(entry.get("streak", 0)),
        "ease": float(entry.get("ease", 2.5)),
        "interval_hours": float(entry.get("interval_hours", 0.0)),
        "due_at": entry.get("due_at", ""),
        "last_seen": entry.get("last_seen", ""),
        "last_action": entry.get("last_action", ""),
        "saved": bool(entry.get("saved", False)),
        "is_due": _is_card_due(entry, now),
        "next_interval_label": next_label,
        "context_cursor": int(entry.get("context_cursor", 0)),
    }

    return {
        "ok": True,
        "card_id": card_id,
        "action": action,
        "card_state": decorated_srs,
        "requeue_after": requeue_after,
        "next_interval_label": next_label,
        "word_state": updated_word_entry,
        "feed_meta": {
            "due_count": due_count,
            "saved_count": saved_count,
        },
    }
