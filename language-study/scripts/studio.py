#!/usr/bin/env python3
"""Language-agnostic local web server for the Interactive Language Studio."""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
import urllib.error
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlparse

SCRIPTS_DIR = Path(__file__).resolve().parent
LANG_ROOT = SCRIPTS_DIR.parent
STUDIO_DIR = LANG_ROOT / "studio"
MEDIA_CONCEPTS_DIR = LANG_ROOT / "media" / "concepts"

if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from sync_grammar_outline import sync_outline  # noqa: E402

SERVICE_NAME = "language-study-studio"
DEFAULT_PORT = 8766
SAFE_ID_RE = re.compile(r"^[A-Za-z0-9._-]+$")
VALID_WORD_STATUSES = {"new", "learning", "familiar", "known"}
EXCLUDED_LANG_DIRS = {"studio", "scripts", "strategies", "media", ".venv", "__pycache__"}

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
    clean = unquote(rel_path).lstrip("/")
    if not clean or ".." in Path(clean).parts:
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


def write_json_atomic(path: Path, payload: Any) -> None:
    """Write JSON atomically using a temporary sibling file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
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
        "history_7d": history,
    }


def update_word_status(lang_dir: Path, lang: str, body: dict[str, Any]) -> dict[str, Any]:
    """Update a single word's familiarity status in vocab-bank.json."""
    lemma = str(body.get("lemma") or "").strip()
    status = str(body.get("status") or "").strip().lower()
    if not lemma:
        raise ValueError("Missing 'lemma'.")
    if status not in VALID_WORD_STATUSES:
        raise ValueError(f"Invalid status '{status}'. Expected one of {sorted(VALID_WORD_STATUSES)}.")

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

    return {"ok": True, "word": entry, "stats": compute_stats(lang_dir, lang)}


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
        sync_outline(lang)

    return {
        "ok": True,
        "passage_id": passage_id,
        "sentences_logged": sent_count,
        "words_updated": len(seen_in_passage),
        "stats": compute_stats(lang_dir, lang),
    }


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
                start = int(parts[0]) if parts[0] else 0
                end = int(parts[1]) if len(parts) > 1 and parts[1] else size - 1
            except ValueError:
                self.send_error(416, "Invalid Range")
                return
            if start < 0 or start >= size:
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
                if ldir is not None and SAFE_ID_RE.match(sub):
                    base = (ldir / "audio") if sub == "tracks" else (ldir / "passages" / sub / "audio")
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

        try:
            if action == "word":
                result = update_word_status(ldir, lang, body)
            elif action == "passage":
                result = record_passage_completion(ldir, lang, body)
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

    server = ThreadingHTTPServer(("127.0.0.1", args.port), LanguageStudioHandler)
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
