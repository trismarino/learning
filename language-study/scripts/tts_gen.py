#!/usr/bin/env python3
"""Pluggable sentence-audio generator for Language Studio passages (Gemini TTS / Edge-TTS)."""

from __future__ import annotations

import argparse
import asyncio
import base64
import hashlib
import json
import os
import shutil
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

LANG_ROOT = Path(__file__).resolve().parent.parent

GEMINI_LANG_CODES = {
    "japanese": "ja-JP",
    "korean": "ko-KR",
}

DEFAULT_VOICES = {
    "gemini": {
        "japanese": {"narrator": "Kore", "female": "Aoede", "male": "Puck"},
        "korean": {"narrator": "Kore", "female": "Aoede", "male": "Puck"},
    },
    "edge": {
        "japanese": {
            "narrator": "ja-JP-NanamiNeural",
            "female": "ja-JP-NanamiNeural",
            "male": "ja-JP-KeitaNeural",
        },
        "korean": {
            "narrator": "ko-KR-SunHiNeural",
            "female": "ko-KR-SunHiNeural",
            "male": "ko-KR-InJoonNeural",
        },
    },
}


def detect_backend(requested: str) -> str:
    """Resolve 'auto' backend in priority order: gemini-cli -> gemini-http -> edge."""
    if requested != "auto":
        return requested
    gemini_bin = shutil.which("gemini-api")
    if gemini_bin:
        try:
            proc = subprocess.run([gemini_bin, "whoami"], capture_output=True, text=True, timeout=5)
            if proc.returncode == 0:
                return "gemini-cli"
        except (OSError, subprocess.SubprocessError):
            pass
    if os.environ.get("GEMINI_API_KEY"):
        return "gemini-http"
    return "edge"


def sentence_text(sentence: dict[str, Any]) -> str:
    """Return spoken Japanese/target text for a sentence entry."""
    if sentence.get("tts_text"):
        return str(sentence["tts_text"])
    if sentence.get("text"):
        return str(sentence["text"])
    return "".join(str(tok.get("surface", "")) for tok in sentence.get("tokens", []))


def synth_gemini_cli(text: str, lang: str, voice: str, out_path: Path) -> None:
    """Synthesize speech using the official gemini-api CLI."""
    lang_code = GEMINI_LANG_CODES.get(lang, "ja-JP")
    cmd = [
        "gemini-api",
        "tts",
        text,
        "-m",
        "gemini-3.8-flash-tts",
        "-v",
        voice,
        "--language",
        lang_code,
        "--out",
        str(out_path),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    if proc.returncode != 0:
        raise RuntimeError(f"gemini-api tts failed: {proc.stderr.strip() or proc.stdout.strip()}")


def synth_gemini_http(text: str, lang: str, voice: str, out_path: Path) -> None:
    """Synthesize speech via Gemini REST generateContent audio output."""
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY not set.")
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.5-flash-preview-tts:generateContent?key={api_key}"
    )
    payload = {
        "contents": [{"parts": [{"text": text}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}},
            },
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    parts = data["candidates"][0]["content"]["parts"]
    inline = parts[0]["inlineData"]
    raw = base64.b64decode(inline["data"])
    # Gemini REST TTS returns raw PCM16 24kHz mono if audio/L16; wrap in WAV header if needed.
    mime = str(inline.get("mimeType", ""))
    if "pcm" in mime.lower() or "l16" in mime.lower():
        import wave

        with wave.open(str(out_path), "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(24000)
            wf.writeframes(raw)
    else:
        out_path.write_bytes(raw)


async def synth_edge_batch(jobs: list[tuple[str, str, Path]]) -> None:
    """Run edge-tts synthesis jobs asynchronously."""
    import edge_tts

    for text, voice, out_path in jobs:
        comm = edge_tts.Communicate(text, voice)
        await comm.save(str(out_path))


def resolve_voice(backend: str, lang: str, speaker: str, override_voice: str | None) -> str:
    if override_voice:
        return override_voice
    group = "gemini" if backend.startswith("gemini") else "edge"
    lang_voices = DEFAULT_VOICES.get(group, {}).get(lang, {})
    return lang_voices.get(speaker) or lang_voices.get("narrator") or "ja-JP-NanamiNeural"


def process_passage(
    passage_path: Path,
    lang: str,
    backend: str,
    override_voice: str | None,
    force: bool,
    dry_run: bool,
) -> int:
    """Generate audio for all sentences in one passage JSON. Returns count generated."""
    data = json.loads(passage_path.read_text(encoding="utf-8"))
    if data.get("mode") == "song" and data.get("audio_track"):
        print(f"Skipping song-track passage {passage_path.name} (uses {data['audio_track']})")
        return 0

    pid = data.get("id") or passage_path.stem
    audio_dir = passage_path.parent / pid / "audio"
    cache_path = audio_dir / ".audio-cache.json"
    cache: dict[str, str] = json.loads(cache_path.read_text(encoding="utf-8")) if cache_path.is_file() else {}

    ext = ".wav" if backend.startswith("gemini") else ".mp3"
    sentences = data.get("sentences", [])
    pending_edge: list[tuple[str, str, Path]] = []
    generated = 0
    changed_json = False

    if not dry_run:
        audio_dir.mkdir(parents=True, exist_ok=True)

    for idx, sent in enumerate(sentences, start=1):
        sid = sent.get("id") or f"s{idx:02d}"
        text = sentence_text(sent)
        speaker = str(sent.get("speaker") or "narrator").lower()
        voice = resolve_voice(backend, lang, speaker, override_voice)
        filename = f"{sid}{ext}"
        out_path = audio_dir / filename

        sig = hashlib.sha256(f"{text}|{backend}|{voice}".encode("utf-8")).hexdigest()[:16]
        if not force and cache.get(sid) == sig and out_path.is_file() and out_path.stat().st_size > 0:
            if sent.get("audio") != filename:
                sent["audio"] = filename
                changed_json = True
            continue

        if dry_run:
            print(f"[dry-run] {pid}/{filename} ({backend}/{voice}): {text}")
            generated += 1
            continue

        if backend == "gemini-cli":
            synth_gemini_cli(text, lang, voice, out_path)
            generated += 1
        elif backend == "gemini-http":
            synth_gemini_http(text, lang, voice, out_path)
            generated += 1
        elif backend == "edge":
            pending_edge.append((text, voice, out_path))
            generated += 1
        else:
            raise ValueError(f"Unsupported backend: {backend}")

        cache[sid] = sig
        if sent.get("audio") != filename:
            sent["audio"] = filename
            changed_json = True

    if pending_edge and not dry_run:
        asyncio.run(synth_edge_batch(pending_edge))

    if not dry_run:
        cache_path.write_text(json.dumps(cache, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        if changed_json:
            passage_path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    return generated


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate sentence audio for Language Studio passages.")
    parser.add_argument("--lang", default="japanese", help="Language folder under language-study/")
    parser.add_argument("--passage", type=Path, help="Single passage JSON path.")
    parser.add_argument("--all", action="store_true", help="Process all passages for --lang.")
    parser.add_argument("--backend", default="auto", choices=["auto", "gemini-cli", "gemini-http", "edge"])
    parser.add_argument("--voice", help="Override voice name for all sentences.")
    parser.add_argument("--force", action="store_true", help="Regenerate even if cached.")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    backend = detect_backend(args.backend)
    print(f"TTS backend: {backend}")

    if args.passage:
        targets = [args.passage]
    elif args.all:
        targets = sorted((LANG_ROOT / args.lang / "passages").glob("*.json"))
    else:
        parser.error("Specify --passage <file> or --all.")

    total = 0
    for p in targets:
        count = process_passage(p, args.lang, backend, args.voice, args.force, args.dry_run)
        print(f"  {p.name}: {count} sentence audio files {'planned' if args.dry_run else 'generated'}")
        total += count
    print(f"Done ({total} files).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
