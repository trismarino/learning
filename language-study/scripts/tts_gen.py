#!/usr/bin/env python3
"""Edge-TTS sentence-audio generator for Language Studio passages."""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
from pathlib import Path
from typing import Any

LANG_ROOT = Path(__file__).resolve().parent.parent

DEFAULT_VOICES = {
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
}


def sentence_text(sentence: dict[str, Any]) -> str:
    """Return spoken target-language text for a sentence entry."""
    if sentence.get("tts_text"):
        return str(sentence["tts_text"])
    if sentence.get("text"):
        return str(sentence["text"])
    return "".join(str(tok.get("surface", "")) for tok in sentence.get("tokens", []))


async def synth_edge_batch(jobs: list[tuple[str, str, Path]]) -> None:
    """Run edge-tts synthesis jobs asynchronously."""
    import edge_tts

    for text, voice, out_path in jobs:
        comm = edge_tts.Communicate(text, voice)
        await comm.save(str(out_path))


def resolve_voice(lang: str, speaker: str, override_voice: str | None) -> str:
    if override_voice:
        return override_voice
    lang_voices = DEFAULT_VOICES.get(lang, {})
    return lang_voices.get(speaker) or lang_voices.get("narrator") or "ja-JP-NanamiNeural"


def process_passage(
    passage_path: Path,
    lang: str,
    override_voice: str | None,
    force: bool,
    dry_run: bool,
) -> int:
    """Generate MP3 audio for all sentences in one passage JSON. Returns count generated."""
    data = json.loads(passage_path.read_text(encoding="utf-8"))
    if data.get("mode") == "song" and data.get("audio_track"):
        print(f"Skipping song-track passage {passage_path.name} (uses {data['audio_track']})")
        return 0

    pid = data.get("id") or passage_path.stem
    audio_dir = passage_path.parent / pid / "audio"
    cache_path = audio_dir / ".audio-cache.json"
    cache: dict[str, str] = json.loads(cache_path.read_text(encoding="utf-8")) if cache_path.is_file() else {}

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
        voice = resolve_voice(lang, speaker, override_voice)
        filename = f"{sid}.mp3"
        out_path = audio_dir / filename

        sig = hashlib.sha256(f"{text}|edge|{voice}".encode("utf-8")).hexdigest()[:16]
        if not force and cache.get(sid) == sig and out_path.is_file() and out_path.stat().st_size > 0:
            if sent.get("audio") != filename:
                sent["audio"] = filename
                changed_json = True
            continue

        if dry_run:
            print(f"[dry-run] {pid}/{filename} (edge/{voice}): {text}")
            generated += 1
            continue

        pending_edge.append((text, voice, out_path))
        generated += 1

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
    parser = argparse.ArgumentParser(description="Generate sentence MP3 audio via edge-tts for Language Studio passages.")
    parser.add_argument("--lang", default="japanese", help="Language folder under language-study/")
    parser.add_argument("--passage", type=Path, help="Single passage JSON path.")
    parser.add_argument("--all", action="store_true", help="Process all passages for --lang.")
    parser.add_argument("--voice", help="Override edge-tts voice name for all sentences.")
    parser.add_argument("--force", action="store_true", help="Regenerate even if cached.")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    print("TTS backend: edge-tts")

    if args.passage:
        targets = [args.passage]
    elif args.all:
        targets = sorted((LANG_ROOT / args.lang / "passages").glob("*.json"))
    else:
        parser.error("Specify --passage <file> or --all.")

    total = 0
    for p in targets:
        count = process_passage(p, args.lang, args.voice, args.force, args.dry_run)
        print(f"  {p.name}: {count} sentence audio files {'planned' if args.dry_run else 'generated'}")
        total += count
    print(f"Done ({total} files).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
