#!/usr/bin/env python3
"""Offline-first local web server for the Math Practice Studio."""

from __future__ import annotations

import argparse
import base64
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

MATH_ROOT = Path(__file__).resolve().parent.parent
LEARNING_ROOT = MATH_ROOT.parent
STUDIO_DIR = MATH_ROOT / "studio"
SETS_DIR = STUDIO_DIR / "sets"
SUBMISSIONS_DIR = MATH_ROOT / "submissions"
VISUALIZERS_DIR = MATH_ROOT / "tracks" / "schroder-analysis" / "visualizers"
KATEX_DIST = STUDIO_DIR / "node_modules" / "katex" / "dist"
MATHLIVE_DIST = STUDIO_DIR / "node_modules" / "mathlive"

SERVICE_NAME = "math-practice-studio"
DEFAULT_PORT = 8765
MAX_IMAGE_BYTES = 12 * 1024 * 1024
SAFE_ID_RE = re.compile(r"^[A-Za-z0-9._-]+$")
DATA_IMAGE_RE = re.compile(r"^data:image/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$", re.IGNORECASE)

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
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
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


def list_sets() -> list[dict[str, Any]]:
    """Return metadata for all JSON sets in studio/sets/."""
    items: list[dict[str, Any]] = []
    if not SETS_DIR.is_dir():
        return items
    for path in sorted(SETS_DIR.glob("*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        set_id = data.get("id") or path.stem
        questions = []
        for cluster in data.get("clusters", []):
            questions.extend(cluster.get("items", []))
        if not questions and isinstance(data.get("items"), list):
            questions = data["items"]
        concept_ids: list[str] = []
        for q in questions:
            for cid in q.get("concept_ids", []):
                if cid not in concept_ids:
                    concept_ids.append(cid)
        items.append(
            {
                "id": set_id,
                "title": data.get("title", set_id),
                "mode": data.get("mode", "practice"),
                "description": data.get("description", ""),
                "item_count": len(questions),
                "concept_ids": concept_ids,
            }
        )
    return items


def load_set(set_id: str) -> dict[str, Any] | None:
    """Load a set JSON by id safely."""
    if not SAFE_ID_RE.match(set_id):
        return None
    direct = SETS_DIR / f"{set_id}.json"
    if direct.is_file():
        return json.loads(direct.read_text(encoding="utf-8"))
    for path in sorted(SETS_DIR.glob("*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        if data.get("id") == set_id:
            return data
    return None


def sanitize_filename(name: str, fallback: str) -> str:
    stem = re.sub(r"[^A-Za-z0-9._-]+", "-", name).strip("-.")
    return stem[:64] or fallback


def save_photo_blob(
    photo: dict[str, Any], assets_dir: Path, stamp: str, idx: int
) -> dict[str, Any]:
    """Decode and save a base64 image data URL into assets_dir."""
    data_url = photo.get("data_url", "")
    match = DATA_IMAGE_RE.match(data_url)
    if not match:
        raise ValueError("Unsupported or invalid image data URL (PNG/JPEG/WEBP only).")
    ext = match.group(1).lower()
    if ext == "jpeg":
        ext = "jpg"
    raw = base64.b64decode(match.group(2), validate=True)
    if len(raw) > MAX_IMAGE_BYTES:
        raise ValueError(f"Image exceeds {MAX_IMAGE_BYTES // (1024 * 1024)} MB limit.")

    assets_dir.mkdir(parents=True, exist_ok=True)
    base_name = sanitize_filename(Path(photo.get("name", f"photo-{idx}")).stem, f"photo-{idx}")
    filename = f"{idx:02d}-{base_name}.{ext}"
    dest = assets_dir / filename
    dest.write_bytes(raw)
    rel_from_sub = f"{stamp}-assets/{filename}"
    rel_from_learning = str(dest.relative_to(LEARNING_ROOT))
    return {
        "name": photo.get("name", filename),
        "filename": filename,
        "rel_path": rel_from_sub,
        "workspace_path": rel_from_learning,
        "bytes": len(raw),
        "item_id": photo.get("item_id"),
    }


def render_submission_markdown(
    payload: dict[str, Any], stamp: str, saved_assets: list[dict[str, Any]]
) -> str:
    """Render a concise, AI-readable Markdown report of the student's attempt."""
    set_title = payload.get("set_title") or payload.get("set_id", "Untitled Set")
    set_id = payload.get("set_id", "unknown")
    mode = payload.get("mode", "practice")
    submitted_at = payload.get("submitted_at", dt.datetime.now().isoformat(timespec="seconds"))
    answers = payload.get("answers", [])

    all_concepts: list[str] = []
    for ans in answers:
        for cid in ans.get("concept_ids", []):
            if cid not in all_concepts:
                all_concepts.append(cid)

    lines: list[str] = [
        f"# Studio Submission — {set_title}",
        "",
        f"- **Set ID**: `{set_id}`",
        f"- **Mode**: `{mode}`",
        f"- **Submitted**: `{submitted_at}`",
        f"- **Concepts**: {', '.join(f'`{c}`' for c in all_concepts) or 'None listed'}",
        f"- **Submission Stamp**: `{stamp}`",
        "",
        "---",
        "",
    ]

    for idx, ans in enumerate(answers, start=1):
        title = ans.get("title") or ans.get("item_id", f"Item {idx}")
        qtype = ans.get("type", "unknown")
        cids = ", ".join(f"`{c}`" for c in ans.get("concept_ids", [])) or "—"
        lines.append(f"## {idx}. {title}")
        lines.append(f"- **ID / Type**: `{ans.get('item_id', idx)}` (`{qtype}`) | **Concepts**: {cids}")

        if ans.get("not_sure"):
            lines.append("- **Flagged**: `Not sure / Blank`")
        fuzzy = ans.get("fuzzy_reasons") or []
        if fuzzy:
            lines.append(f"- **What felt fuzzy**: {', '.join(f'`{r}`' for r in fuzzy)}")

        resp = ans.get("response") or {}
        if qtype == "parsons":
            ordered = resp.get("ordered_blocks") or []
            if ordered:
                lines.append("- **Ordered Proof Steps**:")
                for step_i, blk in enumerate(ordered, start=1):
                    indent = "  " * int(blk.get("indent", 0))
                    lines.append(f"  {step_i}. {indent}{blk.get('text', blk.get('id', ''))}")
            else:
                lines.append("- **Ordered Proof Steps**: *(none placed)*")
        elif qtype == "cloze":
            slots = resp.get("slots") or {}
            if slots:
                lines.append("- **Filled Slots**:")
                for sid, val in slots.items():
                    lines.append(f"  - `{sid}`: `{val}`")
            if resp.get("why"):
                lines.append(f"- **Explanation / Notes**: {resp['why']}")
        elif qtype == "bucket_sort":
            assignments = resp.get("buckets") or {}
            if assignments:
                lines.append("- **Bucket Assignments**:")
                for bname, items_list in assignments.items():
                    joined = "; ".join(items_list) if items_list else "*(empty)*"
                    lines.append(f"  - **{bname}**: {joined}")
            if resp.get("why"):
                lines.append(f"- **Explanation / Notes**: {resp['why']}")
        elif qtype == "spot_bug":
            flagged = resp.get("selected_lines") or []
            lines.append(f"- **Flagged Line(s)**: {', '.join(str(x) for x in flagged) if flagged else '*(none)*'}")
            if resp.get("why"):
                lines.append(f"- **Diagnosis / Rules**: {resp['why']}")
        elif qtype == "mcq_why":
            lines.append(f"- **Selected Option**: {resp.get('selected_label') or resp.get('selected_id') or '*(none)*'}")
            if resp.get("why"):
                lines.append(f"- **Why / Intuition**: {resp['why']}")
        elif qtype == "math_free":
            fields = resp.get("math_fields") or {}
            for fname, fval in fields.items():
                lines.append(f"- **Math Input (`{fname}`)**: `{fval}`")
            if resp.get("text"):
                lines.append(f"- **Words / Rough Notes**: {resp['text']}")
        else:
            lines.append(f"- **Raw Response**: `{json.dumps(resp, ensure_ascii=False)}`")

        item_photos = [a for a in saved_assets if a.get("item_id") == ans.get("item_id")]
        for photo in item_photos:
            lines.append(f"- **Attached Image**: ![{photo['name']}]({photo['rel_path']})")

        lines.append("")

    unscoped_photos = [a for a in saved_assets if not a.get("item_id")]
    if unscoped_photos:
        lines.extend(["---", "", "## Uploaded Scratch / Handwritten Photos", ""])
        for photo in unscoped_photos:
            lines.append(f"- ![{photo['name']}]({photo['rel_path']})")
        lines.append("")

    return "\n".join(lines)


def handle_submit(body: dict[str, Any]) -> dict[str, Any]:
    """Validate, persist photos, JSON, and Markdown report for a submission."""
    set_id = str(body.get("set_id") or "attempt")
    safe_set = sanitize_filename(set_id, "attempt")
    now = dt.datetime.now()
    base_stamp = f"{now.strftime('%Y-%m-%d-%H%M%S')}-{safe_set}"
    stamp = base_stamp
    counter = 1
    while (SUBMISSIONS_DIR / f"{stamp}.json").exists():
        stamp = f"{base_stamp}-{counter}"
        counter += 1

    SUBMISSIONS_DIR.mkdir(parents=True, exist_ok=True)
    assets_dir = SUBMISSIONS_DIR / f"{stamp}-assets"
    saved_assets: list[dict[str, Any]] = []
    photo_idx = 1

    clean_body = json.loads(json.dumps(body))
    clean_body["submitted_at"] = now.isoformat(timespec="seconds")
    clean_body["stamp"] = stamp

    for photo in body.get("photos") or []:
        saved = save_photo_blob(photo, assets_dir, stamp, photo_idx)
        saved_assets.append(saved)
        photo_idx += 1

    for ans in clean_body.get("answers") or []:
        ans_photos = ans.get("photos") or []
        saved_paths: list[str] = []
        for photo in ans_photos:
            photo_copy = dict(photo)
            photo_copy.setdefault("item_id", ans.get("item_id"))
            saved = save_photo_blob(photo_copy, assets_dir, stamp, photo_idx)
            saved_assets.append(saved)
            saved_paths.append(saved["rel_path"])
            photo_idx += 1
        if ans_photos:
            ans["photos"] = saved_paths

    clean_body["photos"] = [a["rel_path"] for a in saved_assets]

    json_path = SUBMISSIONS_DIR / f"{stamp}.json"
    md_path = SUBMISSIONS_DIR / f"{stamp}.md"
    json_path.write_text(json.dumps(clean_body, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    md_path.write_text(render_submission_markdown(clean_body, stamp, saved_assets) + "\n", encoding="utf-8")

    return {
        "ok": True,
        "stamp": stamp,
        "json_path": str(json_path),
        "md_path": str(md_path),
        "rel_md_path": str(md_path.relative_to(LEARNING_ROOT)),
        "assets": [a["workspace_path"] for a in saved_assets],
    }


class StudioHandler(BaseHTTPRequestHandler):
    server_version = "MathPracticeStudio/0.1"

    def log_message(self, format: str, *args: Any) -> None:
        # Keep daemon logs tidy and informative
        sys.stderr.write(f"[studio] {self.address_string()} - {format % args}\n")

    def send_json(self, status: int, payload: Any) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def send_file(self, path: Path) -> None:
        data = path.read_bytes()
        mime = MIME_TYPES.get(path.suffix.lower(), "application/octet-stream")
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        if path.suffix.lower() in {".html", ".js", ".css", ".json"}:
            self.send_header("Cache-Control", "no-cache")
        else:
            self.send_header("Cache-Control", "public, max-age=86400")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        req_path = parsed.path

        if req_path == "/api/health":
            self.send_json(
                200,
                {
                    "ok": True,
                    "service": SERVICE_NAME,
                    "port": self.server.server_port,
                    "pid": os.getpid(),
                },
            )
            return

        if req_path == "/api/sets":
            self.send_json(200, {"sets": list_sets()})
            return

        if req_path.startswith("/api/sets/"):
            set_id = unquote(req_path[len("/api/sets/") :]).strip("/")
            data = load_set(set_id)
            if data is None:
                self.send_json(404, {"ok": False, "error": f"Set '{set_id}' not found."})
            else:
                self.send_json(200, data)
            return

        if req_path == "/api/submissions":
            files = []
            if SUBMISSIONS_DIR.is_dir():
                files = [p.name for p in sorted(SUBMISSIONS_DIR.glob("*.md"), reverse=True)[:25]]
            self.send_json(200, {"submissions": files})
            return

        if req_path.startswith("/vendor/katex/"):
            rel = req_path[len("/vendor/katex/") :]
            target = safe_resolve(KATEX_DIST, rel)
            if target is None:
                self.send_error(404, "Not found")
                return
            self.send_file(target)
            return

        if req_path.startswith("/vendor/mathlive/"):
            rel = req_path[len("/vendor/mathlive/") :]
            target = safe_resolve(MATHLIVE_DIST, rel)
            if target is None:
                self.send_error(404, "Not found")
                return
            self.send_file(target)
            return

        if req_path.startswith("/visualizers/"):
            rel = req_path[len("/visualizers/") :]
            target = safe_resolve(VISUALIZERS_DIR, rel)
            if target is None:
                self.send_error(404, "Not found")
                return
            self.send_file(target)
            return

        rel_static = "index.html" if req_path in {"/", ""} else req_path.lstrip("/")
        if rel_static.startswith("node_modules/"):
            self.send_error(403, "Forbidden")
            return
        target = safe_resolve(STUDIO_DIR, rel_static)
        if target is None:
            self.send_error(404, "Not found")
            return
        self.send_file(target)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path != "/api/submit":
            self.send_json(404, {"ok": False, "error": "Unknown endpoint."})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self.send_json(400, {"ok": False, "error": "Invalid Content-Length."})
            return

        if length <= 0 or length > 40 * 1024 * 1024:
            self.send_json(400, {"ok": False, "error": "Request body empty or exceeds 40 MB."})
            return

        raw = self.rfile.read(length)
        try:
            body = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            self.send_json(400, {"ok": False, "error": f"Invalid JSON: {exc}"})
            return

        try:
            result = handle_submit(body)
        except ValueError as exc:
            self.send_json(400, {"ok": False, "error": str(exc)})
            return
        except OSError as exc:
            self.send_json(500, {"ok": False, "error": f"Failed to write submission: {exc}"})
            return

        self.send_json(200, result)


def main() -> int:
    parser = argparse.ArgumentParser(description="Run or check the local Math Practice Studio server.")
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

    if not KATEX_DIST.is_dir() or not MATHLIVE_DIST.is_dir():
        print(
            "ERROR: Local KaTeX/MathLive assets not found. Run:\n"
            f"  npm --prefix {STUDIO_DIR} install",
            file=sys.stderr,
        )
        return 1

    if check_health(args.port):
        url = f"http://127.0.0.1:{args.port}"
        print(f"Already running at {url}")
        if args.open:
            webbrowser.open(url)
        return 0

    server = ThreadingHTTPServer(("127.0.0.1", args.port), StudioHandler)
    actual_port = server.server_port
    url = f"http://127.0.0.1:{actual_port}"
    print(f"Math Practice Studio listening at {url}", flush=True)
    if args.open:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Math Practice Studio.", flush=True)
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
