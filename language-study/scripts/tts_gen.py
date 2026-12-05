#!/usr/bin/env python3
"""Edge-TTS audio generator for Language Studio passages, concept labs, and drills."""

from __future__ import annotations

import argparse
import asyncio
from dataclasses import dataclass
import hashlib
import json
from pathlib import Path
import re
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

BLANK_RE = re.compile(r"_{2,}|＿+|\[___\]|（\s*）|\(\s*\)")


@dataclass(frozen=True)
class AudioJob:
    cache_key: str
    text: str
    voice: str
    out_path: Path
    sig: str
    label: str


def compute_signature(text: str, voice: str) -> str:
    """Return the 16-char SHA-256 cache signature for a text+voice pair."""
    return hashlib.sha256(f"{text}|edge|{voice}".encode("utf-8")).hexdigest()[:16]


def load_audio_cache(cache_path: Path) -> dict[str, str]:
    if not cache_path.is_file():
        return {}
    try:
        raw = json.loads(cache_path.read_text(encoding="utf-8"))
        if isinstance(raw, dict):
            return {str(k): str(v) for k, v in raw.items()}
    except (OSError, json.JSONDecodeError):
        pass
    return {}


def save_audio_cache(cache_path: Path, cache: dict[str, str]) -> None:
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    tmp = cache_path.with_name(f".{cache_path.name}.tmp")
    tmp.write_text(json.dumps(cache, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp.replace(cache_path)


def is_audio_cached(cache: dict[str, str], cache_key: str, sig: str, out_path: Path, force: bool) -> bool:
    return (
        not force
        and cache.get(cache_key) == sig
        and out_path.is_file()
        and out_path.stat().st_size > 0
    )


def safe_audio_filename(raw: Any, context: str) -> str | None:
    """Validate and return a safe audio filename, or None if unset/empty."""
    if raw is None:
        return None
    if not isinstance(raw, str):
        raise ValueError(f"{context}: audio filename must be a string, got {type(raw).__name__}")
    name = raw.strip()
    if not name:
        return None
    if "\x00" in name or "/" in name or "\\" in name or ".." in Path(name).parts or name.startswith("."):
        raise ValueError(f"{context}: unsafe audio filename '{name}'")
    return name


def sentence_text(sentence: dict[str, Any]) -> str:
    """Return spoken target-language text for a sentence entry."""
    if sentence.get("tts_text"):
        return str(sentence["tts_text"])
    if sentence.get("text"):
        return str(sentence["text"])
    return "".join(str(tok.get("surface", "")) for tok in sentence.get("tokens", []))


def lab_item_text(item: dict[str, Any]) -> str:
    """Extract spoken target-language text for a concept-lab contrast pair or example."""
    for key in ("tts_text", "jp", "text"):
        val = item.get(key)
        if isinstance(val, str) and val.strip():
            return val.strip()
    return ""


def drill_text(drill: dict[str, Any]) -> str:
    """Extract spoken target-language text for a drill item."""
    for key in ("tts_text", "tts"):
        val = drill.get(key)
        if isinstance(val, str) and val.strip():
            return val.strip()

    mechanic = str(drill.get("mechanic") or "").strip()
    if mechanic == "spot_bug":
        for key in ("correction", "sentence"):
            val = drill.get(key)
            if isinstance(val, str) and val.strip():
                return val.strip()
    elif mechanic == "cloze":
        blank_sent = drill.get("sentence_with_blank")
        if isinstance(blank_sent, str) and blank_sent.strip():
            options = drill.get("options")
            idx = drill.get("answer_index")
            if (
                isinstance(options, list)
                and isinstance(idx, int)
                and not isinstance(idx, bool)
                and 0 <= idx < len(options)
                and isinstance(options[idx], str)
            ):
                replacement = options[idx].strip()
                filled = BLANK_RE.sub(lambda _m: replacement, blank_sent, count=1)
                return filled.strip()
            return blank_sent.strip()
    elif mechanic == "parsons":
        blocks = drill.get("blocks")
        order = drill.get("answer_order")
        if isinstance(blocks, list) and blocks:
            if isinstance(order, list) and order and all(
                isinstance(i, int) and not isinstance(i, bool) and 0 <= i < len(blocks) for i in order
            ):
                return "".join(str(blocks[i]) for i in order).strip()
            return "".join(str(b) for b in blocks).strip()

    for key in ("jp", "text", "sentence", "prompt"):
        val = drill.get(key)
        if isinstance(val, str) and val.strip():
            return val.strip()
    return ""


async def synth_edge_batch(jobs: list[tuple[str, str, Path]]) -> None:
    """Run edge-tts synthesis jobs asynchronously."""
    import edge_tts

    for text, voice, out_path in jobs:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        comm = edge_tts.Communicate(text, voice)
        await comm.save(str(out_path))


def resolve_voice(lang: str, speaker: str, override_voice: str | None) -> str:
    if override_voice:
        return override_voice
    lang_voices = DEFAULT_VOICES.get(lang, {})
    return lang_voices.get(speaker) or lang_voices.get("narrator") or "ja-JP-NanamiNeural"


def plan_passage_jobs(
    passage_path: Path,
    lang: str,
    override_voice: str | None = None,
    force: bool = False,
) -> list[AudioJob]:
    """Plan uncached AudioJobs for a passage JSON without creating files."""
    data = json.loads(passage_path.read_text(encoding="utf-8"))
    if data.get("mode") == "song" and data.get("audio_track"):
        return []

    pid = data.get("id") or passage_path.stem
    audio_dir = passage_path.parent / pid / "audio"
    cache = load_audio_cache(audio_dir / ".audio-cache.json")
    jobs: list[AudioJob] = []

    for idx, sent in enumerate(data.get("sentences", []), start=1):
        sid = sent.get("id") or f"s{idx:02d}"
        text = sentence_text(sent)
        if not text:
            continue
        speaker = str(sent.get("speaker") or "narrator").lower()
        voice = resolve_voice(lang, speaker, override_voice)
        filename = f"{sid}.mp3"
        out_path = audio_dir / filename
        sig = compute_signature(text, voice)
        if is_audio_cached(cache, sid, sig, out_path, force):
            continue
        jobs.append(
            AudioJob(
                cache_key=sid,
                text=text,
                voice=voice,
                out_path=out_path,
                sig=sig,
                label=f"{pid}/{filename}",
            )
        )
    return jobs


def plan_lab_jobs(
    labs_path: Path,
    audio_dir: Path,
    lang: str,
    override_voice: str | None = None,
    force: bool = False,
) -> list[AudioJob]:
    """Plan uncached AudioJobs for concept-labs.json without creating files."""
    if not labs_path.is_file():
        return []
    data = json.loads(labs_path.read_text(encoding="utf-8"))
    raw_labs = data.get("labs", {})
    lab_entries = raw_labs.values() if isinstance(raw_labs, dict) else (raw_labs if isinstance(raw_labs, list) else [])

    cache = load_audio_cache(audio_dir / ".audio-cache.json")
    jobs: list[AudioJob] = []
    seen_files: set[str] = set()

    for lab in lab_entries:
        if not isinstance(lab, dict):
            continue
        gid = str(lab.get("grammar_id") or "<lab>")
        for list_name in ("contrast_pairs", "jlab_examples"):
            items = lab.get(list_name, [])
            if not isinstance(items, list):
                continue
            for idx, item in enumerate(items):
                if not isinstance(item, dict):
                    continue
                if item.get("unacceptable") is True and not (isinstance(item.get("audio"), str) and item.get("audio", "").strip()):
                    continue
                filename = safe_audio_filename(item.get("audio"), f"{gid}.{list_name}[{idx}]")
                if filename is None or filename in seen_files:
                    continue
                text = lab_item_text(item)
                if not text:
                    continue
                seen_files.add(filename)
                speaker = str(item.get("speaker") or "narrator").lower()
                voice = resolve_voice(lang, speaker, override_voice)
                out_path = audio_dir / filename
                sig = compute_signature(text, voice)
                if is_audio_cached(cache, filename, sig, out_path, force):
                    continue
                jobs.append(
                    AudioJob(
                        cache_key=filename,
                        text=text,
                        voice=voice,
                        out_path=out_path,
                        sig=sig,
                        label=f"labs/{filename}",
                    )
                )
    return jobs


def plan_drill_jobs(
    drills_path: Path,
    audio_dir: Path,
    lang: str,
    override_voice: str | None = None,
    force: bool = False,
) -> list[AudioJob]:
    """Plan uncached AudioJobs for drills.json without creating files."""
    if not drills_path.is_file():
        return []
    data = json.loads(drills_path.read_text(encoding="utf-8"))
    drills = data.get("drills", [])
    if not isinstance(drills, list):
        return []

    cache = load_audio_cache(audio_dir / ".audio-cache.json")
    jobs: list[AudioJob] = []
    seen_files: set[str] = set()

    for idx, drill in enumerate(drills):
        if not isinstance(drill, dict):
            continue
        did = str(drill.get("id") or f"drill[{idx}]")
        filename = safe_audio_filename(drill.get("audio"), did)
        if filename is None or filename in seen_files:
            continue
        text = drill_text(drill)
        if not text:
            continue
        seen_files.add(filename)
        speaker = str(drill.get("speaker") or "narrator").lower()
        voice = resolve_voice(lang, speaker, override_voice)
        out_path = audio_dir / filename
        sig = compute_signature(text, voice)
        if is_audio_cached(cache, filename, sig, out_path, force):
            continue
        jobs.append(
            AudioJob(
                cache_key=filename,
                text=text,
                voice=voice,
                out_path=out_path,
                sig=sig,
                label=f"drills/{filename}",
            )
        )
    return jobs


def run_audio_jobs(jobs: list[AudioJob], audio_dir: Path, dry_run: bool = False) -> int:
    """Execute planned AudioJobs (or print dry-run plan without touching disk)."""
    if not jobs:
        return 0
    if dry_run:
        for job in jobs:
            print(f"[dry-run] {job.label} (edge/{job.voice}): {job.text}")
        return len(jobs)

    audio_dir.mkdir(parents=True, exist_ok=True)
    cache_path = audio_dir / ".audio-cache.json"
    cache = load_audio_cache(cache_path)

    asyncio.run(synth_edge_batch([(j.text, j.voice, j.out_path) for j in jobs]))

    for job in jobs:
        cache[job.cache_key] = job.sig
    save_audio_cache(cache_path, cache)
    return len(jobs)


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
    jobs = plan_passage_jobs(passage_path, lang, override_voice=override_voice, force=force)
    count = run_audio_jobs(jobs, audio_dir, dry_run=dry_run)

    if not dry_run:
        changed_json = False
        for idx, sent in enumerate(data.get("sentences", []), start=1):
            sid = sent.get("id") or f"s{idx:02d}"
            filename = f"{sid}.mp3"
            if sent.get("audio") != filename:
                sent["audio"] = filename
                changed_json = True
        if changed_json:
            passage_path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    return count


def process_labs(
    labs_path: Path,
    audio_dir: Path,
    lang: str,
    override_voice: str | None = None,
    force: bool = False,
    dry_run: bool = False,
) -> int:
    jobs = plan_lab_jobs(labs_path, audio_dir, lang, override_voice=override_voice, force=force)
    return run_audio_jobs(jobs, audio_dir, dry_run=dry_run)


def process_drills(
    drills_path: Path,
    audio_dir: Path,
    lang: str,
    override_voice: str | None = None,
    force: bool = False,
    dry_run: bool = False,
) -> int:
    jobs = plan_drill_jobs(drills_path, audio_dir, lang, override_voice=override_voice, force=force)
    return run_audio_jobs(jobs, audio_dir, dry_run=dry_run)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Generate MP3 audio via edge-tts for Language Studio passages, concept labs, and drills."
    )
    parser.add_argument("--lang", default="japanese", help="Language folder under language-study/")
    parser.add_argument("--passage", type=Path, help="Single passage JSON path.")
    parser.add_argument("--all", action="store_true", help="Process all passages for --lang.")
    parser.add_argument("--labs", action="store_true", help="Process <lang>/data/concept-labs.json audio.")
    parser.add_argument("--drills", action="store_true", help="Process <lang>/data/drills.json audio.")
    parser.add_argument("--all-media", action="store_true", help="Process passages, concept labs, and drills.")
    parser.add_argument("--voice", help="Override edge-tts voice name for all items.")
    parser.add_argument("--force", action="store_true", help="Regenerate even if cached.")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args(argv)

    if not (args.passage or args.all or args.labs or args.drills or args.all_media):
        parser.error("Specify --passage <file>, --all, --labs, --drills, or --all-media.")

    print("TTS backend: edge-tts")
    verb = "planned" if args.dry_run else "generated"
    total = 0

    if args.passage or args.all or args.all_media:
        if args.passage:
            targets = [args.passage]
        else:
            targets = sorted((LANG_ROOT / args.lang / "passages").glob("*.json"))
        for p in targets:
            count = process_passage(p, args.lang, args.voice, args.force, args.dry_run)
            print(f"  {p.name}: {count} sentence audio files {verb}")
            total += count

    if args.labs or args.all_media:
        labs_path = LANG_ROOT / args.lang / "data" / "concept-labs.json"
        labs_audio_dir = LANG_ROOT / args.lang / "audio" / "labs"
        if not labs_path.is_file():
            if args.labs and not args.all_media:
                print(f"Error: missing {labs_path}")
                return 1
            print(f"  concept-labs.json: not found, skipping labs")
        else:
            count = process_labs(labs_path, labs_audio_dir, args.lang, args.voice, args.force, args.dry_run)
            print(f"  concept-labs.json: {count} lab audio files {verb}")
            total += count

    if args.drills or args.all_media:
        drills_path = LANG_ROOT / args.lang / "data" / "drills.json"
        drills_audio_dir = LANG_ROOT / args.lang / "audio" / "drills"
        if not drills_path.is_file():
            if args.drills and not args.all_media:
                print(f"Error: missing {drills_path}")
                return 1
            print(f"  drills.json: not found, skipping drills")
        else:
            count = process_drills(drills_path, drills_audio_dir, args.lang, args.voice, args.force, args.dry_run)
            print(f"  drills.json: {count} drill audio files {verb}")
            total += count

    print(f"Done ({total} files).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
