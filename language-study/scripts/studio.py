#!/usr/bin/env python3
"""Language-agnostic local web server for the Interactive Language Studio."""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
import threading
import urllib.error
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, unquote, urlparse

SCRIPTS_DIR = Path(__file__).resolve().parent
LANG_ROOT = SCRIPTS_DIR.parent
STUDIO_DIR = LANG_ROOT / "studio"
MEDIA_CONCEPTS_DIR = LANG_ROOT / "media" / "concepts"

if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import sync_grammar_outline  # noqa: E402
from sync_grammar_outline import sync_outline  # noqa: E402

SERVICE_NAME = "language-study-studio"
DEFAULT_PORT = 8766
SAFE_ID_RE = re.compile(r"^[A-Za-z0-9._-]+$")
VALID_WORD_STATUSES = {"new", "learning", "familiar", "known"}
EXCLUDED_LANG_DIRS = {"studio", "scripts", "strategies", "media", ".venv", "__pycache__"}
STATE_LOCK = threading.RLock()
SRS_INTERVAL_DAYS = [1, 3, 7, 14, 30]
VALID_TELEMETRY_CATEGORIES = (
    "word_lookup",
    "audio_replay",
    "speed_slow",
    "early_reveal",
    "translation_peek",
)
MAX_RECENT_TELEMETRY_EVENTS = 100
MAX_TELEMETRY_DETAIL_CHARS = 4096
CURSOR_KEYS = ("unit_id", "arc_id", "step_id", "passage_id", "sentence_idx", "drill_set", "drill_idx")
CURSOR_INT_KEYS = {"sentence_idx", "drill_idx"}

KNOWN_DIAGRAM_KEYS = frozenset(
    {
        "wa",
        "ga",
        "mo",
        "wo",
        "ni",
        "e",
        "de",
        "no",
        "te_chain",
        "teiru_ongoing",
        "teiru_result",
        "relative_clause",
        "kara",
        "node",
        "noni",
        "kedo",
        "to_list",
        "made",
        "dake",
        "demo_conj",
        "dakara",
        "sorekara",
        "nara_cond",
        "noda",
        "desu_pol",
        "sfp_yo",
        "mitai_you",
        "kosoado_ko",
        "kosoado_so",
        "kosoado_a",
        "tari_list",
        "nagara",
        "tame_youni",
        "te_aru",
        "teiku_tekuru",
        "teoku",
        "temiru",
        "question_ka",
    }
)

GRAMMAR_DIAGRAM_MAP: dict[str, tuple[str, list[str]]] = {
    "TK-3.3-wa-mo-ga": ("wa", ["ga", "mo"]),
    "TK-3.8-verb-particles": ("ni", ["wo", "e", "de"]),
    "TK-3.10-relative-clauses": ("relative_clause", []),
    "TK-3.11.2-noun-listing": ("to_list", []),
    "TK-3.11.4-no-particle": ("no", []),
    "TK-3.11.5-explanatory-no": ("noda", []),
    "TK-3.12.2-sentence-ending-ne-yo": ("sfp_yo", []),
    "TK-4.1-polite-stems": ("desu_pol", []),
    "TK-4.3-question-marker": ("question_ka", []),
    "TK-4.4.2-te-form": ("te_chain", []),
    "TK-4.4.3-kara-node": ("kara", ["node"]),
    "TK-4.4.4-noni": ("noni", []),
    "TK-4.4.5-ga-kedo": ("kedo", []),
    "TK-4.4.7-tari-suru": ("tari_list", []),
    "TK-4.5.1-teiru": ("teiru_ongoing", ["teiru_result"]),
    "TK-4.5.3-tearu": ("te_aru", []),
    "TK-4.5.4-teoku": ("teoku", []),
    "TK-4.5.5-teiku-tekuru": ("teiku_tekuru", []),
    "TK-4.8-conditionals": ("nara_cond", []),
    "TK-4.13-trying": ("temiru", []),
    "TK-5.6-amounts": ("dake", ["made"]),
    "TK-5.7-similarity-hearsay": ("mitai_you", []),
}

MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
    ".m4a": "audio/mp4",
}

LANGUAGE_LABELS = {
    "japanese": "Japanese (日本語)",
    "korean": "Korean (한국어)",
}


def check_health(port: int, timeout: float = 1.5) -> dict[str, Any] | None:
    """Ping /api/health on localhost:port. Return parsed payload if healthy, else None."""
    url = f"http://127.0.0.1:{port}/api/health"
    try:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            if resp.status != 200:
                return None
            payload = json.loads(resp.read().decode("utf-8"))
            if payload.get("ok") is True and payload.get("service") == SERVICE_NAME:
                return payload
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError):
        return None
    return None


def safe_resolve(base: Path, rel_path: str) -> Path | None:
    """Resolve rel_path safely inside base, returning None on traversal or missing file."""
    if "\x00" in rel_path:
        return None
    clean = unquote(rel_path).lstrip("/")
    if not clean or "\x00" in clean or ".." in Path(clean).parts:
        return None
    candidate = (base / clean).resolve()
    base_resolved = base.resolve()
    if candidate != base_resolved and base_resolved not in candidate.parents:
        return None
    if not candidate.is_file():
        return None
    return candidate


def read_json(path: Path, default: Any) -> Any:
    """Read JSON file or return default if missing."""
    if not path.is_file():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def utc_now() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0)


def utc_now_iso(ts: dt.datetime | None = None) -> str:
    return (ts or utc_now()).isoformat().replace("+00:00", "Z")


def parse_utc_iso(value: Any) -> dt.datetime | None:
    if not isinstance(value, str) or not value.strip():
        return None
    text = value.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        parsed = dt.datetime.fromisoformat(text)
    except ValueError:
        return None
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=dt.timezone.utc)
    return parsed.astimezone(dt.timezone.utc)


def write_json_atomic(path: Path, payload: Any) -> None:
    """Write JSON atomically using a thread-unique temporary sibling file."""
    with STATE_LOCK:
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_name(f".{path.name}.{os.getpid()}.{threading.get_ident()}.tmp")
        tmp.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        tmp.replace(path)


def discover_languages() -> list[str]:
    """Return sorted language directory names under language-study/."""
    langs: list[str] = []
    for entry in sorted(LANG_ROOT.iterdir()):
        if not entry.is_dir() or entry.name.startswith(".") or entry.name in EXCLUDED_LANG_DIRS:
            continue
        if (entry / "passages").is_dir() or (entry / "data").is_dir():
            langs.append(entry.name)
    return langs


def get_lang_dir(lang: str) -> Path | None:
    """Validate and return language directory path if configured."""
    if not SAFE_ID_RE.match(lang) or lang in EXCLUDED_LANG_DIRS:
        return None
    lang_dir = (LANG_ROOT / lang).resolve()
    if lang_dir.parent != LANG_ROOT.resolve() or not lang_dir.is_dir():
        return None
    if not ((lang_dir / "passages").is_dir() or (lang_dir / "data").is_dir()):
        return None
    return lang_dir


def load_concept_manifest() -> dict[str, Any]:
    """Return concept image manifest mapping slug -> relative filename."""
    manifest_path = MEDIA_CONCEPTS_DIR / "manifest.json"
    if manifest_path.is_file():
        data = read_json(manifest_path, {})
        concepts = data.get("concepts", data)
        if isinstance(concepts, dict):
            return concepts
    concepts: dict[str, str] = {}
    if MEDIA_CONCEPTS_DIR.is_dir():
        for ext in ("svg", "png", "webp", "jpg"):
            for p in MEDIA_CONCEPTS_DIR.glob(f"*.{ext}"):
                concepts[p.stem] = p.name
    return concepts


def load_vocab_bank(lang_dir: Path, lang: str) -> dict[str, Any]:
    return read_json(
        lang_dir / "data" / "vocab-bank.json",
        {"schema_version": "1.0", "language": lang, "updated_at": dt.date.today().isoformat(), "words": {}},
    )


def load_daily_log(lang_dir: Path, lang: str) -> dict[str, Any]:
    return read_json(
        lang_dir / "data" / "daily-log.json",
        {"schema_version": "1.0", "language": lang, "totals": {"sentences": 0, "passages_completed": 0}, "by_date": {}},
    )


def load_grammar_map(lang_dir: Path, lang: str) -> dict[str, Any]:
    return read_json(
        lang_dir / "data" / "grammar-map.json",
        {"schema_version": "1.0", "language": lang, "chapters": [], "concepts": []},
    )


def load_study_path(lang_dir: Path, lang: str) -> dict[str, Any]:
    data = read_json(
        lang_dir / "data" / "study-path.json",
        {"schema_version": "1.0", "language": lang, "units": []},
    )
    if not isinstance(data, dict):
        return {"schema_version": "1.0", "language": lang, "units": []}
    data.setdefault("schema_version", "1.0")
    data.setdefault("language", lang)
    if not isinstance(data.get("units"), list):
        data["units"] = []
    return data


def load_concept_labs(lang_dir: Path, lang: str) -> dict[str, Any]:
    data = read_json(
        lang_dir / "data" / "concept-labs.json",
        {"schema_version": "1.0", "language": lang, "labs": {}},
    )
    if not isinstance(data, dict):
        return {"schema_version": "1.0", "language": lang, "labs": {}}
    data.setdefault("schema_version", "1.0")
    data.setdefault("language", lang)
    if not isinstance(data.get("labs"), dict):
        data["labs"] = {}
    return data


def load_drills(lang_dir: Path, lang: str) -> dict[str, Any]:
    data = read_json(
        lang_dir / "data" / "drills.json",
        {"schema_version": "1.0", "language": lang, "drills": []},
    )
    if not isinstance(data, dict):
        return {"schema_version": "1.0", "language": lang, "drills": []}
    data.setdefault("schema_version", "1.0")
    data.setdefault("language", lang)
    if not isinstance(data.get("drills"), list):
        data["drills"] = []
    return data


def default_study_state(lang: str) -> dict[str, Any]:
    return {
        "schema_version": "1.0",
        "language": lang,
        "updated_at": utc_now_iso(),
        "cursor": {
            "unit_id": None,
            "arc_id": None,
            "step_id": None,
            "passage_id": None,
            "sentence_idx": 0,
            "drill_set": None,
            "drill_idx": 0,
        },
        "completed_steps": [],
        "drill_srs": {},
    }


def load_study_state(lang_dir: Path, lang: str, create: bool = True) -> dict[str, Any]:
    path = lang_dir / "data" / "study-state.json"
    with STATE_LOCK:
        if not path.is_file():
            state = default_study_state(lang)
            if create:
                write_json_atomic(path, state)
            return state
        raw = read_json(path, {})
        if not isinstance(raw, dict):
            raw = {}
        defaults = default_study_state(lang)
        raw.setdefault("schema_version", defaults["schema_version"])
        raw.setdefault("language", lang)
        raw.setdefault("updated_at", defaults["updated_at"])
        cursor = raw.get("cursor")
        if not isinstance(cursor, dict):
            cursor = dict(defaults["cursor"])
            raw["cursor"] = cursor
        else:
            for k, v in defaults["cursor"].items():
                cursor.setdefault(k, v)
        if not isinstance(raw.get("completed_steps"), list):
            raw["completed_steps"] = []
        if not isinstance(raw.get("drill_srs"), dict):
            raw["drill_srs"] = {}
        return raw


def default_friction_log(lang: str) -> dict[str, Any]:
    return {
        "schema_version": "1.0",
        "language": lang,
        "updated_at": utc_now_iso(),
        "totals": {cat: 0 for cat in VALID_TELEMETRY_CATEGORIES},
        "by_grammar": {},
        "by_lemma": {},
        "by_passage": {},
        "recent_events": [],
    }


def load_friction_log(lang_dir: Path, lang: str, create: bool = True) -> dict[str, Any]:
    path = lang_dir / "data" / "friction-log.json"
    with STATE_LOCK:
        if not path.is_file():
            log = default_friction_log(lang)
            if create:
                write_json_atomic(path, log)
            return log
        raw = read_json(path, {})
        if not isinstance(raw, dict):
            raw = {}
        defaults = default_friction_log(lang)
        raw.setdefault("schema_version", defaults["schema_version"])
        raw.setdefault("language", lang)
        raw.setdefault("updated_at", defaults["updated_at"])
        totals = raw.get("totals")
        if not isinstance(totals, dict):
            totals = dict(defaults["totals"])
            raw["totals"] = totals
        else:
            for cat in VALID_TELEMETRY_CATEGORIES:
                totals.setdefault(cat, 0)
        for bucket in ("by_grammar", "by_lemma", "by_passage"):
            if not isinstance(raw.get(bucket), dict):
                raw[bucket] = {}
        if not isinstance(raw.get("recent_events"), list):
            raw["recent_events"] = []
        return raw


def list_passages(lang_dir: Path, lang: str) -> list[dict[str, Any]]:
    """Return passage metadata list for a language."""
    passages_dir = lang_dir / "passages"
    if not passages_dir.is_dir():
        return []
    daily = load_daily_log(lang_dir, lang)
    completions_by_id: dict[str, int] = {}
    for day_data in daily.get("by_date", {}).values():
        for ev in day_data.get("events", []):
            pid = ev.get("passage_id")
            if pid:
                completions_by_id[pid] = completions_by_id.get(pid, 0) + 1

    items: list[dict[str, Any]] = []
    for path in sorted(passages_dir.glob("*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        pid = data.get("id") or path.stem
        sentences = data.get("sentences", [])
        audio_dir = passages_dir / pid / "audio"
        has_audio = bool(data.get("audio_track")) or any(
            s.get("audio") and (audio_dir / s["audio"]).is_file() for s in sentences
        )
        items.append(
            {
                "id": pid,
                "title": data.get("title", pid),
                "title_en": data.get("title_en", ""),
                "genre": data.get("genre", "story"),
                "mode": data.get("mode", "story"),
                "level": data.get("level", ""),
                "summary": data.get("summary", ""),
                "sentence_count": len(sentences),
                "target_grammar": data.get("target_grammar", []),
                "completions": completions_by_id.get(pid, 0),
                "has_audio": has_audio,
            }
        )
    return items


def load_passage(lang_dir: Path, passage_id: str) -> dict[str, Any] | None:
    """Load passage JSON by id safely."""
    if not SAFE_ID_RE.match(passage_id):
        return None
    passages_dir = lang_dir / "passages"
    direct = passages_dir / f"{passage_id}.json"
    if direct.is_file():
        return json.loads(direct.read_text(encoding="utf-8"))
    for path in sorted(passages_dir.glob("*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        if data.get("id") == passage_id:
            return data
    return None


def compute_stats(lang_dir: Path, lang: str) -> dict[str, Any]:
    """Compute summary stats for header pills and dashboard."""
    today = dt.date.today().isoformat()
    daily = load_daily_log(lang_dir, lang)
    vocab = load_vocab_bank(lang_dir, lang)
    grammar = load_grammar_map(lang_dir, lang)
    study_state = load_study_state(lang_dir, lang, create=False)

    today_entry = daily.get("by_date", {}).get(today, {})
    words = vocab.get("words", {})
    word_counts = {"new": 0, "learning": 0, "familiar": 0, "known": 0}
    for w in words.values():
        st = w.get("status", "new")
        word_counts[st] = word_counts.get(st, 0) + 1

    concepts = grammar.get("concepts", [])
    grammar_practiced = sum(
        1 for c in concepts if int(c.get("exposure_count", 0)) > 0 or c.get("status", "unseen") != "unseen"
    )
    struggled_words = sum(1 for w in words.values() if w.get("struggled"))

    # Last 7 days history
    history: list[dict[str, Any]] = []
    for offset in range(6, -1, -1):
        d = (dt.date.today() - dt.timedelta(days=offset)).isoformat()
        day = daily.get("by_date", {}).get(d, {})
        history.append({"date": d, "sentences": int(day.get("sentences", 0))})

    return {
        "language": lang,
        "today": today,
        "today_sentences": int(today_entry.get("sentences", 0)),
        "today_passages": int(today_entry.get("passages_completed", 0)),
        "total_sentences": int(daily.get("totals", {}).get("sentences", 0)),
        "total_passages": int(daily.get("totals", {}).get("passages_completed", 0)),
        "tracked_words": len(words),
        "known_words": word_counts.get("known", 0),
        "struggled_words": struggled_words,
        "word_counts": word_counts,
        "grammar_total": len(concepts),
        "grammar_practiced": grammar_practiced,
        "completed_steps": len(study_state.get("completed_steps", [])),
        "drills_practiced": len(study_state.get("drill_srs", {})),
        "history_7d": history,
    }


def get_study_path_payload(lang_dir: Path, lang: str) -> dict[str, Any]:
    study_path = load_study_path(lang_dir, lang)
    study_state = load_study_state(lang_dir, lang, create=True)
    stats = compute_stats(lang_dir, lang)
    return {
        "ok": True,
        "language": lang,
        "study_path": study_path,
        "study_state": study_state,
        "stats": stats,
    }


def collect_passage_examples(lang_dir: Path, lang: str, grammar_id: str) -> tuple[list[dict[str, Any]], list[str]]:
    passages_dir = lang_dir / "passages"
    if not passages_dir.is_dir():
        return [], []
    examples: list[dict[str, Any]] = []
    discovered_diagrams: list[str] = []

    for path in sorted(passages_dir.glob("*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        pid = data.get("id") or path.stem
        ptitle = data.get("title", pid)
        ptitle_en = data.get("title_en", "")
        spotlight_sids = {
            sp.get("sentence_id")
            for sp in data.get("grammar_spotlights", [])
            if isinstance(sp, dict) and sp.get("grammar_id") == grammar_id
        }
        seen_sids: set[str] = set()
        for idx, sent in enumerate(data.get("sentences", [])):
            if not isinstance(sent, dict):
                continue
            sid = sent.get("id") or f"s{idx + 1:02d}"
            tok_match = False
            for tok in sent.get("tokens", []):
                if not isinstance(tok, dict):
                    continue
                if tok.get("grammar_id") == grammar_id:
                    tok_match = True
                    diag = tok.get("diagram")
                    if diag in KNOWN_DIAGRAM_KEYS and diag not in discovered_diagrams:
                        discovered_diagrams.append(diag)
            if (tok_match or sid in spotlight_sids) and sid not in seen_sids:
                seen_sids.add(sid)
                if sent.get("audio"):
                    audio_url: str | None = f"/audio/{lang}/{pid}/{sent['audio']}"
                elif data.get("mode") == "song" and data.get("audio_track"):
                    audio_url = f"/audio/{lang}/tracks/{data['audio_track']}"
                else:
                    audio_url = None
                examples.append(
                    {
                        "passage_id": pid,
                        "passage_title": ptitle,
                        "passage_title_en": ptitle_en,
                        "sentence_id": sid,
                        "sentence_idx": idx,
                        "text": sent.get("text", ""),
                        "translation": sent.get("translation", ""),
                        "audio_url": audio_url,
                    }
                )
    return examples, discovered_diagrams


def get_lab_payload(lang_dir: Path, lang: str, grammar_id: str) -> dict[str, Any] | None:
    grammar = load_grammar_map(lang_dir, lang)
    concept = next((c for c in grammar.get("concepts", []) if c.get("id") == grammar_id), None)
    if concept is None:
        return None

    labs_map = load_concept_labs(lang_dir, lang).get("labs", {})
    raw_lab = labs_map.get(grammar_id) if isinstance(labs_map, dict) else None
    has_deep_lab = isinstance(raw_lab, dict)
    passage_examples, passage_diagrams = collect_passage_examples(lang_dir, lang, grammar_id)
    mapped_primary, mapped_extra = GRAMMAR_DIAGRAM_MAP.get(grammar_id, (None, []))

    if has_deep_lab:
        lab = dict(raw_lab)
        cand = lab.get("diagram_key")
        if cand not in KNOWN_DIAGRAM_KEYS:
            if mapped_primary in KNOWN_DIAGRAM_KEYS:
                cand = mapped_primary
            elif passage_diagrams:
                cand = passage_diagrams[0]
            else:
                cand = None
        lab["diagram_key"] = cand
        raw_extra = lab.get("extra_diagrams")
        if not isinstance(raw_extra, list):
            raw_extra = mapped_extra
        lab["extra_diagrams"] = [k for k in raw_extra if k in KNOWN_DIAGRAM_KEYS and k != cand]
        lab.setdefault("grammar_id", grammar_id)
        lab.setdefault("contrast_pairs", [])
        lab.setdefault("jlab_examples", [])
        lab.setdefault("recycled_vocab", [])
    else:
        if mapped_primary in KNOWN_DIAGRAM_KEYS:
            cand = mapped_primary
        elif passage_diagrams:
            cand = passage_diagrams[0]
        else:
            cand = None
        raw_extra = mapped_extra or passage_diagrams
        extra = [k for k in raw_extra if k in KNOWN_DIAGRAM_KEYS and k != cand]
        lab = {
            "grammar_id": grammar_id,
            "is_baseline": True,
            "title": concept.get("title", grammar_id),
            "section": concept.get("section", ""),
            "jlpt_band": concept.get("jlpt_band", ""),
            "mental_model": concept.get("mental_model", ""),
            "core_forms": concept.get("core_forms", ""),
            "patterns": concept.get("patterns", []),
            "variation_axes": concept.get("variation_axes", []),
            "prerequisites": concept.get("prerequisites", []),
            "diagram_key": cand,
            "extra_diagrams": extra,
            "contrast_pairs": [],
            "jlab_examples": [],
            "recycled_vocab": [],
        }

    drills_list = load_drills(lang_dir, lang).get("drills", [])
    drill_count = sum(1 for d in drills_list if isinstance(d, dict) and d.get("grammar_id") == grammar_id)
    return {
        "ok": True,
        "language": lang,
        "grammar_id": grammar_id,
        "has_deep_lab": has_deep_lab,
        "concept": concept,
        "lab": lab,
        "passage_examples": passage_examples,
        "drill_count": drill_count,
    }


def get_drills_payload(lang_dir: Path, lang: str, query_params: dict[str, list[str]]) -> dict[str, Any]:
    set_filter = (query_params.get("set") or [""])[0].strip()
    grammar_filter = (query_params.get("grammar") or [""])[0].strip()
    mechanic_filter = (query_params.get("mechanic") or [""])[0].strip()
    mode = (query_params.get("mode") or [""])[0].strip().lower()

    all_drills = [d for d in load_drills(lang_dir, lang).get("drills", []) if isinstance(d, dict)]
    study_state = load_study_state(lang_dir, lang, create=True)
    drill_srs = study_state.get("drill_srs", {})
    cursor = study_state.get("cursor", {})

    filtered: list[dict[str, Any]] = []
    for d in all_drills:
        if set_filter and d.get("set") != set_filter:
            continue
        if grammar_filter and d.get("grammar_id") != grammar_filter:
            continue
        if mechanic_filter and d.get("mechanic") != mechanic_filter:
            continue
        filtered.append(d)

    if mode == "review" and filtered:
        now = utc_now()
        due_items: list[tuple[tuple[int, int, float, int], dict[str, Any]]] = []
        other_items: list[tuple[tuple[int, float, int], dict[str, Any]]] = []
        for idx, d in enumerate(filtered):
            srs = drill_srs.get(d.get("id"))
            if isinstance(srs, dict):
                last_res = srs.get("last_result")
                streak = int(srs.get("streak", 0))
                due_dt = parse_utc_iso(srs.get("due_at"))
                is_due = (last_res is False) or (streak == 0) or (due_dt is not None and due_dt <= now)
                due_ts = due_dt.timestamp() if due_dt is not None else 0.0
                if is_due:
                    due_items.append(((0 if last_res is False else 1, streak, due_ts, idx), d))
                else:
                    other_items.append(((1, due_ts, idx), d))
            else:
                other_items.append(((0, 0.0, idx), d))

        if due_items:
            due_items.sort(key=lambda pair: pair[0])
            result_drills = [d for _, d in due_items]
        else:
            other_items.sort(key=lambda pair: pair[0])
            result_drills = [d for _, d in other_items]
    else:
        result_drills = filtered

    return {
        "ok": True,
        "language": lang,
        "drills": result_drills,
        "total": len(result_drills),
        "drill_srs": drill_srs,
        "cursor": cursor,
    }


def get_next_brief_payload(lang_dir: Path, lang: str) -> dict[str, Any]:
    friction = load_friction_log(lang_dir, lang, create=True)
    study_state = load_study_state(lang_dir, lang, create=True)
    vocab = load_vocab_bank(lang_dir, lang)
    grammar = load_grammar_map(lang_dir, lang)
    drills_data = load_drills(lang_dir, lang)

    concept_list = [c for c in grammar.get("concepts", []) if isinstance(c, dict) and c.get("id")]
    concept_by_id = {c["id"]: c for c in concept_list}
    drill_by_id = {
        d["id"]: d for d in drills_data.get("drills", []) if isinstance(d, dict) and d.get("id")
    }

    passage_grammar_hits: dict[str, int] = {}
    passages_dir = lang_dir / "passages"
    if passages_dir.is_dir():
        for path in sorted(passages_dir.glob("*.json")):
            try:
                pdata = json.loads(path.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                continue
            for gid in pdata.get("target_grammar", []):
                if isinstance(gid, str) and gid:
                    passage_grammar_hits[gid] = passage_grammar_hits.get(gid, 0) + 1
            for sp in pdata.get("grammar_spotlights", []):
                if isinstance(sp, dict) and isinstance(sp.get("grammar_id"), str) and sp["grammar_id"]:
                    gid = sp["grammar_id"]
                    passage_grammar_hits[gid] = passage_grammar_hits.get(gid, 0) + 1
            for sent in pdata.get("sentences", []):
                if not isinstance(sent, dict):
                    continue
                for tok in sent.get("tokens", []):
                    if isinstance(tok, dict) and isinstance(tok.get("grammar_id"), str) and tok["grammar_id"]:
                        gid = tok["grammar_id"]
                        passage_grammar_hits[gid] = passage_grammar_hits.get(gid, 0) + 1

    telemetry_totals = {
        cat: int(friction.get("totals", {}).get(cat, 0)) for cat in VALID_TELEMETRY_CATEGORIES
    }
    telemetry_event_count = sum(telemetry_totals.values())

    top_friction_grammar: list[dict[str, Any]] = []
    for gid, bucket in friction.get("by_grammar", {}).items():
        if not isinstance(bucket, dict):
            continue
        concept = concept_by_id.get(gid, {})
        top_friction_grammar.append(
            {
                "grammar_id": gid,
                "title": concept.get("title", gid),
                "total": int(bucket.get("total", 0)),
                "breakdown": {k: int(v) for k, v in bucket.items() if k != "total"},
            }
        )
    top_friction_grammar.sort(key=lambda item: (-item["total"], item["grammar_id"]))
    top_friction_grammar = top_friction_grammar[:10]

    top_friction_lemmas: list[dict[str, Any]] = []
    for lemma, bucket in friction.get("by_lemma", {}).items():
        if not isinstance(bucket, dict):
            continue
        top_friction_lemmas.append(
            {
                "lemma": lemma,
                "total": int(bucket.get("total", 0)),
                "breakdown": {k: int(v) for k, v in bucket.items() if k != "total"},
            }
        )
    top_friction_lemmas.sort(key=lambda item: (-item["total"], item["lemma"]))
    top_friction_lemmas = top_friction_lemmas[:15]

    top_friction_passages: list[dict[str, Any]] = []
    for pid, bucket in friction.get("by_passage", {}).items():
        if not isinstance(bucket, dict):
            continue
        top_friction_passages.append(
            {
                "passage_id": pid,
                "total": int(bucket.get("total", 0)),
                "breakdown": {k: int(v) for k, v in bucket.items() if k != "total"},
            }
        )
    top_friction_passages.sort(key=lambda item: (-item["total"], item["passage_id"]))
    top_friction_passages = top_friction_passages[:10]

    weak_drills: list[dict[str, Any]] = []
    for did, srs in study_state.get("drill_srs", {}).items():
        if not isinstance(srs, dict):
            continue
        last_res = srs.get("last_result")
        lapses = int(srs.get("lapses", 0))
        streak = int(srs.get("streak", 0))
        if last_res is False or lapses > 0 or streak == 0:
            meta = drill_by_id.get(did, {})
            weak_drills.append(
                {
                    "drill_id": did,
                    "grammar_id": srs.get("grammar_id") or meta.get("grammar_id") or "",
                    "mechanic": srs.get("mechanic") or meta.get("mechanic") or "",
                    "last_result": last_res,
                    "lapses": lapses,
                    "streak": streak,
                    "attempts": int(srs.get("attempts", 0)),
                }
            )
    weak_drills.sort(key=lambda item: (item["last_result"] is not False, -item["lapses"], item["streak"], item["drill_id"]))

    words = vocab.get("words", {})
    struggled_vocab_all: list[dict[str, Any]] = []
    for lemma, entry in words.items():
        if not isinstance(entry, dict):
            continue
        lapses = int(entry.get("anki_lapses") or 0)
        is_struggled = bool(entry.get("struggled") or entry.get("anki_leech") or lapses >= 2)
        if not is_struggled:
            continue
        passages_seen = entry.get("passages_seen") or []
        struggled_vocab_all.append(
            {
                "lemma": lemma,
                "reading": entry.get("reading", ""),
                "meanings": entry.get("meanings", []),
                "status": entry.get("status", "new"),
                "anki_lapses": lapses,
                "anki_leech": bool(entry.get("anki_leech")),
                "anki_difficulty": float(entry.get("anki_difficulty") or 0.0),
                "passages_seen": passages_seen,
                "unseen_in_passages": len(passages_seen) == 0,
            }
        )
    struggled_vocab_all.sort(
        key=lambda item: (
            not item["unseen_in_passages"],
            not item["anki_leech"],
            -item["anki_lapses"],
            -item["anki_difficulty"],
            item["lemma"],
        )
    )
    unseen_struggled_count = sum(1 for item in struggled_vocab_all if item["unseen_in_passages"])
    top_struggled_vocab = struggled_vocab_all[:20]

    passage_coverage_gaps: list[dict[str, Any]] = []
    for c in concept_list:
        cid = c["id"]
        friction_band = str(c.get("anki_friction") or "").lower()
        status = str(c.get("status") or "unseen").lower()
        if friction_band != "high" and status != "learning":
            continue
        hits = passage_grammar_hits.get(cid, 0)
        axes = c.get("variation_axes") or []
        seen_vars = c.get("variations_seen") or []
        if hits == 0 or len(seen_vars) < len(axes):
            passage_coverage_gaps.append(
                {
                    "grammar_id": cid,
                    "title": c.get("title", cid),
                    "status": status,
                    "anki_friction": friction_band or "unknown",
                    "anki_lapses": int(c.get("anki_lapses") or 0),
                    "passage_hits": hits,
                    "variations_seen": len(seen_vars),
                    "variation_axes_total": len(axes),
                }
            )
    passage_coverage_gaps.sort(
        key=lambda item: (
            item["passage_hits"] > 0,
            item["anki_friction"] != "high",
            -item["anki_lapses"],
            item["grammar_id"],
        )
    )
    passage_coverage_gaps = passage_coverage_gaps[:15]

    frontier_unseen_grammar = [
        {
            "grammar_id": c["id"],
            "title": c.get("title", c["id"]),
            "section": c.get("section", ""),
            "jlpt_band": c.get("jlpt_band", ""),
            "anki_friction": c.get("anki_friction", "unknown"),
        }
        for c in concept_list
        if c.get("status", "unseen") == "unseen"
    ][:10]

    completed_steps_count = len(study_state.get("completed_steps", []))
    summary = {
        "completed_steps": completed_steps_count,
        "telemetry_totals": telemetry_totals,
        "telemetry_event_count": telemetry_event_count,
        "top_friction_grammar": top_friction_grammar,
        "top_friction_lemmas": top_friction_lemmas,
        "top_friction_passages": top_friction_passages,
        "weak_drills": weak_drills,
        "struggled_vocab_total": len(struggled_vocab_all),
        "unseen_struggled_count": unseen_struggled_count,
        "top_struggled_vocab": top_struggled_vocab,
        "passage_coverage_gaps": passage_coverage_gaps,
        "frontier_unseen_grammar": frontier_unseen_grammar,
    }

    lines = [
        f"# Next Content Brief — {lang.title()}",
        "",
        f"Generated: {utc_now_iso()}",
        "",
        "## 1. Overview",
        f"- Completed Study Path steps: **{completed_steps_count}**",
        f"- Reader telemetry events: **{telemetry_event_count}**",
        f"- Struggled / leech words tracked: **{len(struggled_vocab_all)}** ({unseen_struggled_count} not yet seen in passages)",
        f"- Grammar coverage / variation gaps: **{len(passage_coverage_gaps)}**",
        "",
        "## 2. Live Reader & Drill Friction",
    ]
    if telemetry_event_count == 0 and not weak_drills:
        lines.append(
            "- Baseline-only mode: no live Reader telemetry or drill misses recorded yet. Falling back to Anki friction and passage coverage baselines below."
        )
    else:
        lines.append(
            "- Telemetry breakdown: "
            + ", ".join(f"{cat}={telemetry_totals[cat]}" for cat in VALID_TELEMETRY_CATEGORIES)
        )
        if top_friction_grammar:
            lines.append("- Top friction grammar:")
            for g in top_friction_grammar[:5]:
                lines.append(f"  - `{g['grammar_id']}` ({g['title']}): {g['total']} events")
        if top_friction_lemmas:
            lines.append("- Top friction words:")
            for w in top_friction_lemmas[:5]:
                lines.append(f"  - {w['lemma']}: {w['total']} events")
        if weak_drills:
            lines.append("- Weak / missed drills:")
            for wd in weak_drills[:8]:
                lines.append(
                    f"  - `{wd['drill_id']}` ({wd['grammar_id']} / {wd['mechanic']}): last={wd['last_result']}, lapses={wd['lapses']}, streak={wd['streak']}"
                )

    lines.extend(["", "## 3. Uncovered High-Friction Grammar & Variation Gaps"])
    if passage_coverage_gaps:
        for gap in passage_coverage_gaps[:8]:
            lines.append(
                f"- `{gap['grammar_id']}` — {gap['title']} (hits={gap['passage_hits']}, variations={gap['variations_seen']}/{gap['variation_axes_total']}, anki_friction={gap['anki_friction']})"
            )
    else:
        lines.append("- No high-friction grammar or variation gaps remaining.")

    lines.extend(["", "## 4. Priority Struggled / Leech Vocabulary to Recycle"])
    if top_struggled_vocab:
        for item in top_struggled_vocab[:10]:
            meanings = "; ".join(item["meanings"][:2]) if item["meanings"] else ""
            seen_tag = "unseen in passages" if item["unseen_in_passages"] else f"seen in {len(item['passages_seen'])} passage(s)"
            lines.append(
                f"- **{item['lemma']}** ({item['reading']}) — {meanings} [lapses={item['anki_lapses']}, {seen_tag}]"
            )
    else:
        lines.append("- No struggled vocabulary items flagged.")

    lines.extend(["", "## 5. Next Grammar Frontier (`status == \"unseen\"`)"])
    if frontier_unseen_grammar:
        for fitem in frontier_unseen_grammar[:6]:
            lines.append(
                f"- `{fitem['grammar_id']}` — {fitem['title']} (§{fitem['section']}, {fitem['jlpt_band']}, friction={fitem['anki_friction']})"
            )
    else:
        lines.append("- All grammar concepts have been reached.")

    lines.extend(["", "## 6. Recommended Authoring Focus for Next Content Pack"])
    focus_grammar = [g["grammar_id"] for g in top_friction_grammar[:3]] or [
        g["grammar_id"] for g in passage_coverage_gaps[:3]
    ]
    focus_vocab = [w["lemma"] for w in top_struggled_vocab[:6]]
    lines.append(f"- Target grammar: {', '.join(f'`{g}`' for g in focus_grammar) if focus_grammar else 'Frontier concepts'}")
    lines.append(f"- Target vocabulary to weave into next story/drills: {', '.join(focus_vocab) if focus_vocab else 'None flagged'}")

    return {
        "ok": True,
        "language": lang,
        "generated_at": utc_now_iso(),
        "summary": summary,
        "markdown": "\n".join(lines).rstrip() + "\n",
    }


def update_word_status(lang_dir: Path, lang: str, body: dict[str, Any]) -> dict[str, Any]:
    """Update a single word's familiarity status in vocab-bank.json."""
    lemma = str(body.get("lemma") or "").strip()
    status = str(body.get("status") or "").strip().lower()
    if not lemma:
        raise ValueError("Missing 'lemma'.")
    if status not in VALID_WORD_STATUSES:
        raise ValueError(f"Invalid status '{status}'. Expected one of {sorted(VALID_WORD_STATUSES)}.")

    with STATE_LOCK:
        vocab_path = lang_dir / "data" / "vocab-bank.json"
        vocab = load_vocab_bank(lang_dir, lang)
        words = vocab.setdefault("words", {})
        today = dt.date.today().isoformat()

        entry = words.get(lemma) or {
            "lemma": lemma,
            "reading": str(body.get("reading") or ""),
            "meanings": [],
            "pos": str(body.get("pos") or ""),
            "concept_slug": str(body.get("concept_slug") or ""),
            "status": status,
            "exposure_count": 0,
            "passages_seen": [],
            "last_seen": today,
        }
        entry["status"] = status
        if body.get("reading") and not entry.get("reading"):
            entry["reading"] = str(body["reading"])
        if body.get("pos") and not entry.get("pos"):
            entry["pos"] = str(body["pos"])
        if body.get("concept_slug") and not entry.get("concept_slug"):
            entry["concept_slug"] = str(body["concept_slug"])
        meaning = str(body.get("meaning") or "").strip()
        if meaning and meaning not in entry.setdefault("meanings", []):
            entry["meanings"].append(meaning)
        entry["last_seen"] = today
        words[lemma] = entry
        vocab["updated_at"] = today
        write_json_atomic(vocab_path, vocab)
        stats = compute_stats(lang_dir, lang)

    return {"ok": True, "word": entry, "stats": stats}


def record_passage_completion(lang_dir: Path, lang: str, body: dict[str, Any]) -> dict[str, Any]:
    """Log passage completion, update vocab exposures and grammar variation coverage."""
    passage_id = str(body.get("passage_id") or "").strip()
    mode = str(body.get("mode") or "reading").strip().lower()
    if mode not in {"reading", "listening"}:
        mode = "reading"
    passage = load_passage(lang_dir, passage_id)
    if passage is None:
        raise ValueError(f"Passage '{passage_id}' not found.")

    sentences = passage.get("sentences", [])
    sent_count = int(body.get("sentences_count") or len(sentences))
    if sent_count <= 0:
        sent_count = len(sentences)
    today = str(body.get("date") or dt.date.today().isoformat())
    now_iso = dt.datetime.now().isoformat(timespec="seconds")

    with STATE_LOCK:
        # 1. Update daily-log.json
        daily_path = lang_dir / "data" / "daily-log.json"
        daily = load_daily_log(lang_dir, lang)
        totals = daily.setdefault("totals", {"sentences": 0, "passages_completed": 0})
        totals["sentences"] = int(totals.get("sentences", 0)) + sent_count
        totals["passages_completed"] = int(totals.get("passages_completed", 0)) + 1

        by_date = daily.setdefault("by_date", {})
        day_entry = by_date.setdefault(
            today,
            {"sentences": 0, "passages_completed": 0, "reading_passages": 0, "listening_passages": 0, "events": []},
        )
        day_entry["sentences"] = int(day_entry.get("sentences", 0)) + sent_count
        day_entry["passages_completed"] = int(day_entry.get("passages_completed", 0)) + 1
        mode_key = f"{mode}_passages"
        day_entry[mode_key] = int(day_entry.get(mode_key, 0)) + 1
        day_entry.setdefault("events", []).append(
            {"timestamp": now_iso, "passage_id": passage_id, "mode": mode, "sentences": sent_count}
        )
        write_json_atomic(daily_path, daily)

        # 2. Update vocab-bank.json exposures for all content tokens
        vocab_path = lang_dir / "data" / "vocab-bank.json"
        vocab = load_vocab_bank(lang_dir, lang)
        words = vocab.setdefault("words", {})
        seen_in_passage: dict[str, dict[str, Any]] = {}
        for sent in sentences:
            for tok in sent.get("tokens", []):
                pos = str(tok.get("pos") or "").lower()
                lemma = str(tok.get("lemma") or tok.get("surface") or "").strip()
                if not lemma or pos in {"punct", "punctuation", "symbol"}:
                    continue
                info = seen_in_passage.setdefault(
                    lemma,
                    {
                        "count": 0,
                        "reading": str(tok.get("reading") or ""),
                        "meaning": str(tok.get("core_meaning") or tok.get("gloss") or ""),
                        "pos": str(tok.get("pos") or ""),
                        "concept_slug": str(tok.get("concept_slug") or ""),
                    },
                )
                info["count"] += 1

        for lemma, info in seen_in_passage.items():
            entry = words.get(lemma) or {
                "lemma": lemma,
                "reading": info["reading"],
                "meanings": [],
                "pos": info["pos"],
                "concept_slug": info["concept_slug"],
                "status": "new",
                "exposure_count": 0,
                "passages_seen": [],
                "last_seen": today,
            }
            entry["exposure_count"] = int(entry.get("exposure_count", 0)) + info["count"]
            if passage_id not in entry.setdefault("passages_seen", []):
                entry["passages_seen"].append(passage_id)
            if info["meaning"] and info["meaning"] not in entry.setdefault("meanings", []):
                entry["meanings"].append(info["meaning"])
            if info["concept_slug"] and not entry.get("concept_slug"):
                entry["concept_slug"] = info["concept_slug"]
            if info["reading"] and not entry.get("reading"):
                entry["reading"] = info["reading"]
            entry["last_seen"] = today
            words[lemma] = entry

        vocab["updated_at"] = today
        write_json_atomic(vocab_path, vocab)

        # 3. Update grammar-map.json exposures & variations_seen
        grammar_path = lang_dir / "data" / "grammar-map.json"
        if grammar_path.is_file():
            grammar = load_grammar_map(lang_dir, lang)
            concept_by_id = {c["id"]: c for c in grammar.get("concepts", []) if "id" in c}
            touched_counts: dict[str, int] = {}
            variations_added: dict[str, list[str]] = {}

            for sp in passage.get("grammar_spotlights", []):
                gid = sp.get("grammar_id")
                if gid in concept_by_id:
                    touched_counts[gid] = touched_counts.get(gid, 0) + 1
                    var_text = str(sp.get("variation") or "").strip()
                    if var_text:
                        variations_added.setdefault(gid, []).append(var_text)

            for gid in passage.get("target_grammar", []):
                if gid in concept_by_id and gid not in touched_counts:
                    touched_counts[gid] = 1

            for gid, hits in touched_counts.items():
                c = concept_by_id[gid]
                c["exposure_count"] = int(c.get("exposure_count", 0)) + hits
                c["last_practiced"] = today
                seen_vars = c.setdefault("variations_seen", [])
                for v in variations_added.get(gid, []):
                    if v not in seen_vars:
                        seen_vars.append(v)
                if c.get("status") in {None, "", "unseen"}:
                    c["status"] = "learning"
                elif c.get("status") == "learning" and c["exposure_count"] >= 5:
                    c["status"] = "practicing"

            grammar["updated_at"] = today
            write_json_atomic(grammar_path, grammar)
            sync_grammar_outline.LANG_ROOT = LANG_ROOT
            sync_outline(lang)

        stats = compute_stats(lang_dir, lang)

    return {
        "ok": True,
        "passage_id": passage_id,
        "sentences_logged": sent_count,
        "words_updated": len(seen_in_passage),
        "stats": stats,
    }


def _validate_cursor_patch(patch: Any) -> dict[str, Any]:
    if not isinstance(patch, dict):
        raise ValueError("Cursor payload must be an object.")
    updates: dict[str, Any] = {}
    for key in CURSOR_KEYS:
        if key not in patch:
            continue
        val = patch[key]
        if key in CURSOR_INT_KEYS:
            if val is not None:
                if not isinstance(val, int) or isinstance(val, bool) or val < 0:
                    raise ValueError(f"'{key}' must be a non-negative integer.")
            updates[key] = 0 if val is None else val
        else:
            if val is None:
                updates[key] = None
            else:
                if not isinstance(val, str):
                    raise ValueError(f"'{key}' must be a string or null.")
                cleaned = val.strip()
                if not cleaned:
                    updates[key] = None
                else:
                    if not SAFE_ID_RE.match(cleaned):
                        raise ValueError(f"Invalid identifier for '{key}'.")
                    updates[key] = cleaned
    if not updates:
        raise ValueError("Missing valid cursor fields.")
    return updates


def update_study_cursor(lang_dir: Path, lang: str, body: dict[str, Any]) -> dict[str, Any]:
    updates = _validate_cursor_patch(body)
    with STATE_LOCK:
        state = load_study_state(lang_dir, lang, create=True)
        state["cursor"].update(updates)
        state["updated_at"] = utc_now_iso()
        write_json_atomic(lang_dir / "data" / "study-state.json", state)
    return {"ok": True, "study_state": state}


def record_step_progress(lang_dir: Path, lang: str, body: dict[str, Any]) -> dict[str, Any]:
    raw_step_id = body.get("step_id")
    if not isinstance(raw_step_id, str) or not raw_step_id.strip():
        raise ValueError("Missing or invalid 'step_id'.")
    step_id = raw_step_id.strip()
    if not SAFE_ID_RE.match(step_id):
        raise ValueError("Invalid 'step_id'.")

    completed = body.get("completed", True)
    if not isinstance(completed, bool):
        raise ValueError("'completed' must be a boolean.")

    next_cursor = body.get("next_cursor")
    cursor_updates = _validate_cursor_patch(next_cursor) if next_cursor is not None else None

    with STATE_LOCK:
        state = load_study_state(lang_dir, lang, create=True)
        steps = list(state.get("completed_steps", []))
        if completed and step_id not in steps:
            steps.append(step_id)
        elif not completed:
            steps = [s for s in steps if s != step_id]
        state["completed_steps"] = steps
        if cursor_updates:
            state["cursor"].update(cursor_updates)
        state["updated_at"] = utc_now_iso()
        write_json_atomic(lang_dir / "data" / "study-state.json", state)
    return {"ok": True, "study_state": state}


def record_drill_progress(lang_dir: Path, lang: str, body: dict[str, Any]) -> dict[str, Any]:
    raw_drill_id = body.get("drill_id")
    if not isinstance(raw_drill_id, str) or not raw_drill_id.strip():
        raise ValueError("Missing or invalid 'drill_id'.")
    drill_id = raw_drill_id.strip()
    if not SAFE_ID_RE.match(drill_id):
        raise ValueError("Invalid 'drill_id'.")

    correct = body.get("correct")
    if not isinstance(correct, bool):
        raise ValueError("'correct' must be a boolean.")

    drill_idx = body.get("drill_idx")
    if drill_idx is not None:
        if not isinstance(drill_idx, int) or isinstance(drill_idx, bool) or drill_idx < 0:
            raise ValueError("'drill_idx' must be a non-negative integer.")

    mechanic = body.get("mechanic")
    if mechanic is not None and not isinstance(mechanic, str):
        raise ValueError("'mechanic' must be a string.")
    grammar_id = body.get("grammar_id")
    if grammar_id is not None and not isinstance(grammar_id, str):
        raise ValueError("'grammar_id' must be a string.")

    with STATE_LOCK:
        state = load_study_state(lang_dir, lang, create=True)
        srs_map = state.setdefault("drill_srs", {})
        prev = srs_map.get(drill_id) if isinstance(srs_map.get(drill_id), dict) else {}
        now = utc_now()
        now_iso = utc_now_iso(now)
        attempts = int(prev.get("attempts", 0)) + 1
        lapses = int(prev.get("lapses", 0))

        if correct:
            streak = int(prev.get("streak", 0)) + 1
            interval_days = SRS_INTERVAL_DAYS[min(streak - 1, len(SRS_INTERVAL_DAYS) - 1)]
            due_at = utc_now_iso(now + dt.timedelta(days=interval_days))
        else:
            streak = 0
            lapses += 1
            interval_days = 0
            due_at = now_iso

        srs_entry: dict[str, Any] = {
            "drill_id": drill_id,
            "streak": streak,
            "interval_days": interval_days,
            "due_at": due_at,
            "last_result": correct,
            "last_reviewed_at": now_iso,
            "attempts": attempts,
            "lapses": lapses,
        }
        resolved_grammar = (grammar_id.strip() if isinstance(grammar_id, str) and grammar_id.strip() else prev.get("grammar_id"))
        resolved_mechanic = (mechanic.strip() if isinstance(mechanic, str) and mechanic.strip() else prev.get("mechanic"))
        if resolved_grammar:
            srs_entry["grammar_id"] = resolved_grammar
        if resolved_mechanic:
            srs_entry["mechanic"] = resolved_mechanic

        srs_map[drill_id] = srs_entry
        if drill_idx is not None:
            state["cursor"]["drill_idx"] = drill_idx
        state["updated_at"] = now_iso
        write_json_atomic(lang_dir / "data" / "study-state.json", state)

    return {"ok": True, "srs": srs_entry, "study_state": state}


def _bump_friction_bucket(container: dict[str, Any], key: str, category: str) -> None:
    bucket = container.get(key)
    if not isinstance(bucket, dict):
        bucket = {"total": 0}
        container[key] = bucket
    bucket["total"] = int(bucket.get("total", 0)) + 1
    bucket[category] = int(bucket.get(category, 0)) + 1


def record_telemetry_event(lang_dir: Path, lang: str, body: dict[str, Any]) -> dict[str, Any]:
    raw_cat = body.get("category")
    category = raw_cat.strip() if isinstance(raw_cat, str) else ""
    if category not in VALID_TELEMETRY_CATEGORIES:
        raise ValueError(
            f"Invalid telemetry category '{category}'. Expected one of {list(VALID_TELEMETRY_CATEGORIES)}."
        )

    event_extras: dict[str, Any] = {}
    for field in ("passage_id", "sentence_id", "lemma", "grammar_id", "detail"):
        if field not in body or body[field] is None:
            continue
        val = body[field]
        if isinstance(val, str):
            cleaned = val.strip()
            if cleaned:
                if field == "detail" and len(json.dumps(cleaned, ensure_ascii=False)) > MAX_TELEMETRY_DETAIL_CHARS:
                    raise ValueError(f"Telemetry 'detail' exceeds {MAX_TELEMETRY_DETAIL_CHARS} chars.")
                event_extras[field] = cleaned
        elif field == "detail" and isinstance(val, (int, float, bool, dict, list)):
            if isinstance(val, (dict, list)) and len(json.dumps(val, ensure_ascii=False)) > MAX_TELEMETRY_DETAIL_CHARS:
                raise ValueError(f"Telemetry 'detail' exceeds {MAX_TELEMETRY_DETAIL_CHARS} chars.")
            event_extras[field] = val
        else:
            raise ValueError(f"Invalid type for telemetry field '{field}'.")

    with STATE_LOCK:
        log = load_friction_log(lang_dir, lang, create=True)
        now_iso = utc_now_iso()
        totals = log.setdefault("totals", {cat: 0 for cat in VALID_TELEMETRY_CATEGORIES})
        totals[category] = int(totals.get(category, 0)) + 1

        if "grammar_id" in event_extras:
            _bump_friction_bucket(log.setdefault("by_grammar", {}), event_extras["grammar_id"], category)
        if "lemma" in event_extras:
            _bump_friction_bucket(log.setdefault("by_lemma", {}), event_extras["lemma"], category)
        if "passage_id" in event_extras:
            _bump_friction_bucket(log.setdefault("by_passage", {}), event_extras["passage_id"], category)

        ev = {"timestamp": now_iso, "category": category, **event_extras}
        recent = list(log.get("recent_events", []))
        recent.append(ev)
        log["recent_events"] = recent[-MAX_RECENT_TELEMETRY_EVENTS:]
        log["updated_at"] = now_iso
        write_json_atomic(lang_dir / "data" / "friction-log.json", log)

    return {"ok": True, "totals": dict(totals)}


class LanguageStudioHandler(BaseHTTPRequestHandler):
    server_version = "LanguageStudio/0.1"

    def log_message(self, format: str, *args: Any) -> None:
        sys.stderr.write(f"[language-studio] {self.address_string()} - {format % args}\n")

    def send_json(self, status: int, payload: Any) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def send_file(self, path: Path) -> None:
        mime = MIME_TYPES.get(path.suffix.lower(), "application/octet-stream")
        size = path.stat().st_size
        range_header = self.headers.get("Range")

        if range_header and range_header.startswith("bytes="):
            spec = range_header[6:].strip()
            parts = spec.split("-", 1)
            try:
                if not parts[0]:
                    if len(parts) < 2 or not parts[1]:
                        raise ValueError("Empty suffix range")
                    suffix = int(parts[1])
                    if suffix <= 0:
                        raise ValueError("Non-positive suffix range")
                    start = max(0, size - suffix)
                    end = size - 1
                else:
                    start = int(parts[0])
                    end = int(parts[1]) if len(parts) > 1 and parts[1] else size - 1
            except ValueError:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.end_headers()
                return
            if size == 0 or start < 0 or start >= size or end < start:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.end_headers()
                return
            end = min(end, size - 1)
            length = end - start + 1
            with path.open("rb") as fh:
                fh.seek(start)
                chunk = fh.read(length)
            self.send_response(206)
            self.send_header("Content-Type", mime)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            self.send_header("Content-Length", str(len(chunk)))
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            self.wfile.write(chunk)
            return

        data = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(len(data)))
        if path.suffix.lower() in {".html", ".js", ".css", ".json", ".svg"}:
            self.send_header("Cache-Control", "no-cache")
        else:
            self.send_header("Cache-Control", "public, max-age=3600")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        req_path = parsed.path
        query_params = parse_qs(parsed.query)

        if req_path == "/api/health":
            self.send_json(
                200,
                {"ok": True, "service": SERVICE_NAME, "port": self.server.server_port, "pid": os.getpid()},
            )
            return

        if req_path == "/api/languages":
            langs = []
            for lang in discover_languages():
                ldir = get_lang_dir(lang)
                assert ldir is not None
                st = compute_stats(ldir, lang)
                st["label"] = LANGUAGE_LABELS.get(lang, lang.title())
                st["passage_count"] = len(list_passages(ldir, lang))
                langs.append(st)
            self.send_json(200, {"languages": langs})
            return

        if req_path.startswith("/api/"):
            parts = [unquote(p) for p in req_path[5:].split("/") if p]
            if len(parts) >= 2:
                lang = parts[0]
                ldir = get_lang_dir(lang)
                if ldir is None:
                    self.send_json(404, {"ok": False, "error": f"Unknown language '{lang}'."})
                    return

                resource = parts[1]
                if resource == "passages" and len(parts) == 2:
                    self.send_json(200, {"passages": list_passages(ldir, lang)})
                    return

                if resource == "passages" and len(parts) == 3:
                    passage = load_passage(ldir, parts[2])
                    if passage is None:
                        self.send_json(404, {"ok": False, "error": f"Passage '{parts[2]}' not found."})
                        return
                    vocab = load_vocab_bank(ldir, lang).get("words", {})
                    word_states: dict[str, Any] = {}
                    for sent in passage.get("sentences", []):
                        for tok in sent.get("tokens", []):
                            lemma = str(tok.get("lemma") or tok.get("surface") or "").strip()
                            if lemma and lemma not in word_states:
                                word_states[lemma] = vocab.get(lemma, {"status": "new", "exposure_count": 0})
                    self.send_json(
                        200,
                        {
                            "passage": passage,
                            "word_states": word_states,
                            "concept_manifest": load_concept_manifest(),
                        },
                    )
                    return

                if resource == "grammar" and len(parts) == 2:
                    self.send_json(200, load_grammar_map(ldir, lang))
                    return

                if resource == "vocab" and len(parts) == 2:
                    vocab = load_vocab_bank(ldir, lang)
                    vocab["concept_manifest"] = load_concept_manifest()
                    self.send_json(200, vocab)
                    return

                if resource == "stats" and len(parts) == 2:
                    self.send_json(200, compute_stats(ldir, lang))
                    return

                if resource == "study-path" and len(parts) == 2:
                    self.send_json(200, get_study_path_payload(ldir, lang))
                    return

                if resource == "labs" and len(parts) == 3:
                    payload = get_lab_payload(ldir, lang, parts[2])
                    if payload is None:
                        self.send_json(404, {"ok": False, "error": f"Grammar concept '{parts[2]}' not found."})
                        return
                    self.send_json(200, payload)
                    return

                if resource == "drills" and len(parts) == 2:
                    self.send_json(200, get_drills_payload(ldir, lang, query_params))
                    return

                if resource == "next-brief" and len(parts) == 2:
                    self.send_json(200, get_next_brief_payload(ldir, lang))
                    return

            self.send_json(404, {"ok": False, "error": "Unknown API endpoint."})
            return

        if req_path.startswith("/media/concepts/"):
            rel = req_path[len("/media/concepts/") :]
            target = safe_resolve(MEDIA_CONCEPTS_DIR, rel)
            if target is None:
                self.send_error(404, "Concept image not found")
                return
            self.send_file(target)
            return

        if req_path.startswith("/audio/"):
            parts = [unquote(p) for p in req_path[len("/audio/") :].split("/") if p]
            if len(parts) == 3:
                lang, sub, filename = parts
                ldir = get_lang_dir(lang)
                if (
                    ldir is not None
                    and SAFE_ID_RE.match(sub)
                    and sub not in {".", ".."}
                    and filename
                    and not filename.startswith(".")
                    and "/" not in filename
                    and "\\" not in filename
                    and ".." not in Path(filename).parts
                ):
                    if sub == "tracks":
                        base = ldir / "audio"
                    elif sub == "labs":
                        base = ldir / "audio" / "labs"
                    elif sub == "drills":
                        base = ldir / "audio" / "drills"
                    else:
                        base = ldir / "passages" / sub / "audio"
                    target = safe_resolve(base, filename)
                    if target is not None:
                        self.send_file(target)
                        return
            self.send_error(404, "Audio file not found")
            return

        rel_static = "index.html" if req_path in {"/", ""} else req_path.lstrip("/")
        target = safe_resolve(STUDIO_DIR, rel_static)
        if target is None:
            self.send_error(404, "Not found")
            return
        self.send_file(target)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        parts = [unquote(p) for p in parsed.path.lstrip("/").split("/") if p]
        if len(parts) != 4 or parts[0] != "api" or parts[2] != "progress":
            self.send_json(404, {"ok": False, "error": "Unknown POST endpoint."})
            return

        lang, action = parts[1], parts[3]
        ldir = get_lang_dir(lang)
        if ldir is None:
            self.send_json(404, {"ok": False, "error": f"Unknown language '{lang}'."})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self.send_json(400, {"ok": False, "error": "Invalid Content-Length."})
            return
        if length <= 0 or length > 2 * 1024 * 1024:
            self.send_json(400, {"ok": False, "error": "Request body empty or too large."})
            return

        try:
            body = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            self.send_json(400, {"ok": False, "error": f"Invalid JSON: {exc}"})
            return

        if not isinstance(body, dict):
            self.send_json(400, {"ok": False, "error": "JSON body must be an object."})
            return

        try:
            if action == "word":
                result = update_word_status(ldir, lang, body)
            elif action == "passage":
                result = record_passage_completion(ldir, lang, body)
            elif action == "cursor":
                result = update_study_cursor(ldir, lang, body)
            elif action == "step":
                result = record_step_progress(ldir, lang, body)
            elif action == "drill":
                result = record_drill_progress(ldir, lang, body)
            elif action == "telemetry":
                result = record_telemetry_event(ldir, lang, body)
            else:
                self.send_json(404, {"ok": False, "error": f"Unknown progress action '{action}'."})
                return
        except ValueError as exc:
            self.send_json(400, {"ok": False, "error": str(exc)})
            return
        except OSError as exc:
            self.send_json(500, {"ok": False, "error": f"Persistence failed: {exc}"})
            return

        self.send_json(200, result)


class StudioHTTPServer(ThreadingHTTPServer):
    request_queue_size = 64


def main() -> int:
    parser = argparse.ArgumentParser(description="Run or check the local Language Studio server.")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help=f"Port on 127.0.0.1 (default: {DEFAULT_PORT})")
    parser.add_argument("--check", action="store_true", help="Ping /api/health and exit 0 if running, 1 otherwise.")
    parser.add_argument("--open", action="store_true", help="Open the Studio URL in the default browser.")
    args = parser.parse_args()

    if args.check:
        if check_health(args.port):
            print(f"RUNNING: http://127.0.0.1:{args.port}")
            return 0
        print("NOT RUNNING")
        return 1

    if check_health(args.port):
        url = f"http://127.0.0.1:{args.port}"
        print(f"Already running at {url}")
        if args.open:
            webbrowser.open(url)
        return 0

    server = StudioHTTPServer(("127.0.0.1", args.port), LanguageStudioHandler)
    actual_port = server.server_port
    url = f"http://127.0.0.1:{actual_port}"
    print(f"Language Studio listening at {url}", flush=True)
    if args.open:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Language Studio.", flush=True)
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
