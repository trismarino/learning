#!/usr/bin/env python3
"""Static content, media, and Zero-Spoiler Hygiene validator for Language Studio."""

from __future__ import annotations

import argparse
from dataclasses import dataclass, field
import datetime as dt
import json
from pathlib import Path
import re
import sys
from typing import Any

SCRIPTS_DIR = Path(__file__).resolve().parent
LANG_ROOT = SCRIPTS_DIR.parent
_DEFAULT_MANIFEST = LANG_ROOT / "media" / "concepts" / "manifest.json"
DEFAULT_MANIFEST_PATH = _DEFAULT_MANIFEST

if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from studio import KNOWN_DIAGRAM_KEYS  # noqa: E402
from sync_grammar_outline import validate_grammar_map  # noqa: E402

VALID_WORD_STATUSES = {"new", "learning", "familiar", "known"}
VALID_GRAMMAR_STATUSES = {"unseen", "learning", "practicing", "mastered"}
VALID_STEP_TYPES = {"lab", "passage", "drill", "review"}
VALID_BOUNDARIES = {"inside", "edge", "outside"}
VALID_MECHANICS = ("contrast", "cloze", "parsons", "spot_bug", "listening_seg")
VALID_MECHANICS_SET = set(VALID_MECHANICS)

U1_UNIT_ID = "u1-high-friction-rescue"
U1_ARC_IDS = ("u1-arc-a", "u1-arc-b", "u1-arc-c", "u1-arc-d")
U1_EXPECTED_STEPS = 13
U1_EXPECTED_DRILLS = 48
U1_EXPECTED_CONCEPTS = 71
U1_DEEP_LAB_IDS = frozenset(
    {
        "TK-3.8-verb-particles",
        "TK-4.4.4-noni",
        "TK-4.3-question-marker",
        "TK-4.13-trying",
        "TK-4.5.4-teoku",
        "TK-4.5.5-teiku-tekuru",
    }
)

SPOILER_BRACKET_RE = re.compile(
    r"[\[(]\s*(?:distractor|wrong|incorrect|correct|answer|solution|hint|spoiler|trap|decoy)\b[^\]\)]*[\])]",
    re.IGNORECASE,
)
SPOILER_LABEL_ANYWHERE_RE = re.compile(
    r"(?:^|[\s\"'({\[])(?:distractor|wrong|incorrect|hint|spoiler|trap|decoy)\s*[:：]",
    re.IGNORECASE,
)
SPOILER_ANSWER_IN_CHOICE_RE = re.compile(
    r"(?:^|[\s\"'({\[])(?:correct|answer|solution)\s*[:：]",
    re.IGNORECASE,
)
SPOILER_ANSWER_LINE_PREFIX_RE = re.compile(
    r"(?:^|\n)\s*(?:correct|answer|solution)\s*[:：]",
    re.IGNORECASE,
)


@dataclass
class ValidationReport:
    language: str
    unit1_mode: bool
    errors: list[str] = field(default_factory=list)
    stats: dict[str, Any] = field(default_factory=dict)

    @property
    def ok(self) -> bool:
        return not self.errors


def is_non_bool_int(val: Any) -> bool:
    return isinstance(val, int) and not isinstance(val, bool)


def is_safe_audio_filename(val: Any) -> bool:
    if not isinstance(val, str):
        return False
    name = val.strip()
    if not name or not name.lower().endswith(".mp3"):
        return False
    if "/" in name or "\\" in name or ".." in Path(name).parts or name.startswith("."):
        return False
    return True


def is_valid_permutation(order: Any, n: int) -> bool:
    if not isinstance(order, list) or len(order) != n:
        return False
    if not all(is_non_bool_int(x) for x in order):
        return False
    return sorted(order) == list(range(n))


def find_spoiler_matches(text: str, *, is_choice: bool = False) -> list[str]:
    del is_choice
    matches: list[str] = []
    for regex in (SPOILER_BRACKET_RE, SPOILER_LABEL_ANYWHERE_RE, SPOILER_ANSWER_IN_CHOICE_RE):
        matches.extend(m.group(0).strip() for m in regex.finditer(text))
    return matches


def _load_json(path: Path, section: str, errors: list[str]) -> Any | None:
    if not path.is_file():
        errors.append(f"[{section}] Missing required file: {path}")
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        errors.append(f"[{section}] Invalid JSON in {path}: {exc}")
        return None


def load_manifest_concepts(manifest_path: Path, errors: list[str]) -> set[str]:
    data = _load_json(manifest_path, "manifest", errors)
    if not isinstance(data, dict):
        if data is not None:
            errors.append(f"[manifest] Expected JSON object in {manifest_path}")
        return set()
    concepts = data.get("concepts", data)
    if not isinstance(concepts, dict):
        errors.append(f"[manifest] Expected 'concepts' dict in {manifest_path}")
        return set()
    return {str(k) for k in concepts.keys()}


def validate_grammar(grammar_path: Path, lang: str, unit1: bool) -> tuple[list[str], set[str], int]:
    errors: list[str] = []
    data = _load_json(grammar_path, "grammar", errors)
    if data is None:
        return errors, set(), 0
    if not isinstance(data, dict):
        return ["[grammar] Top-level value must be an object."], set(), 0
    if data.get("language") != lang:
        errors.append(f"[grammar] Expected language={lang!r}, got {data.get('language')!r}")

    for err in validate_grammar_map(data):
        errors.append(f"[grammar] {err}")

    concepts = data.get("concepts", [])
    grammar_ids: set[str] = set()
    if isinstance(concepts, list):
        if unit1 and len(concepts) != U1_EXPECTED_CONCEPTS:
            errors.append(
                f"[grammar] Unit 1 expects {U1_EXPECTED_CONCEPTS} concepts, found {len(concepts)}"
            )
        for c in concepts:
            if not isinstance(c, dict):
                continue
            cid = str(c.get("id") or "")
            if cid:
                grammar_ids.add(cid)
            st = c.get("status", "unseen")
            if not isinstance(st, str) or st not in VALID_GRAMMAR_STATUSES:
                errors.append(f"[grammar] {cid}: invalid status {st!r}")
            exp = c.get("exposure_count", 0)
            if not is_non_bool_int(exp) or exp < 0:
                errors.append(f"[grammar] {cid}: exposure_count must be non-negative int, got {exp!r}")
    return errors, grammar_ids, len(grammar_ids)


def validate_vocab(vocab_path: Path, lang: str, manifest_concepts: set[str]) -> tuple[list[str], int]:
    errors: list[str] = []
    data = _load_json(vocab_path, "vocab", errors)
    if data is None:
        return errors, 0
    if not isinstance(data, dict):
        return ["[vocab] Top-level value must be an object."], 0
    if data.get("language") != lang:
        errors.append(f"[vocab] Expected language={lang!r}, got {data.get('language')!r}")
    words = data.get("words")
    if not isinstance(words, dict):
        errors.append("[vocab] 'words' must be a dict.")
        return errors, 0

    for key, entry in words.items():
        if not isinstance(entry, dict):
            errors.append(f"[vocab] {key!r}: entry must be a dict")
            continue
        if entry.get("lemma") != key or not str(key).strip():
            errors.append(f"[vocab] {key!r}: lemma {entry.get('lemma')!r} must match key")
        meanings = entry.get("meanings")
        if not isinstance(meanings, list) or not meanings or not all(isinstance(m, str) and m.strip() for m in meanings):
            errors.append(f"[vocab] {key}: meanings must be a non-empty list of strings")
        st = entry.get("status")
        if not isinstance(st, str) or st not in VALID_WORD_STATUSES:
            errors.append(f"[vocab] {key}: invalid status {st!r}")
        exp = entry.get("exposure_count")
        if not is_non_bool_int(exp) or exp < 0:
            errors.append(f"[vocab] {key}: exposure_count must be non-negative int, got {exp!r}")
        if not isinstance(entry.get("passages_seen"), list):
            errors.append(f"[vocab] {key}: passages_seen must be a list")
        slug = entry.get("concept_slug")
        if isinstance(slug, str) and slug.strip() and manifest_concepts and slug not in manifest_concepts:
            errors.append(f"[vocab] {key}: unknown concept_slug {slug!r}")
    return errors, len(words)


def validate_daily_log(daily_path: Path, lang: str) -> list[str]:
    errors: list[str] = []
    data = _load_json(daily_path, "daily-log", errors)
    if data is None:
        return errors
    if not isinstance(data, dict):
        return ["[daily-log] Top-level value must be an object."]
    if data.get("language") != lang:
        errors.append(f"[daily-log] Expected language={lang!r}, got {data.get('language')!r}")
    totals = data.get("totals")
    if not isinstance(totals, dict):
        errors.append("[daily-log] 'totals' must be a dict.")
    else:
        for k in ("sentences", "passages_completed"):
            val = totals.get(k)
            if not is_non_bool_int(val) or val < 0:
                errors.append(f"[daily-log] totals.{k} must be non-negative int, got {val!r}")
    by_date = data.get("by_date")
    if not isinstance(by_date, dict):
        errors.append("[daily-log] 'by_date' must be a dict.")
    else:
        for date_key, day_val in by_date.items():
            try:
                dt.date.fromisoformat(str(date_key))
            except ValueError:
                errors.append(f"[daily-log] Invalid ISO date key {date_key!r}")
            if not isinstance(day_val, dict):
                errors.append(f"[daily-log] by_date[{date_key!r}] must be a dict")
                continue
            for k in ("sentences", "passages_completed"):
                if k in day_val and (not is_non_bool_int(day_val[k]) or day_val[k] < 0):
                    errors.append(f"[daily-log] by_date[{date_key!r}].{k} must be non-negative int")
            if "events" in day_val and not isinstance(day_val["events"], list):
                errors.append(f"[daily-log] by_date[{date_key!r}].events must be a list")
    return errors


def validate_passages(
    passages_dir: Path,
    lang_dir: Path,
    lang: str,
    grammar_ids: set[str],
    manifest_concepts: set[str],
) -> tuple[list[str], set[str], int, int]:
    errors: list[str] = []
    passage_ids: set[str] = set()
    total_sentences = 0
    total_audio = 0

    if not passages_dir.is_dir():
        return [f"[passages] Missing passages directory: {passages_dir}"], passage_ids, 0, 0
    files = sorted(passages_dir.glob("*.json"))
    if not files:
        return [f"[passages] No passage JSON files found in {passages_dir}"], passage_ids, 0, 0

    for path in files:
        data = _load_json(path, f"passages:{path.name}", errors)
        if not isinstance(data, dict):
            if data is not None:
                errors.append(f"[passages:{path.name}] Top-level value must be an object.")
            continue
        pid = str(data.get("id") or "").strip()
        if not pid:
            errors.append(f"[passages:{path.name}] Missing 'id'")
            continue
        if pid in passage_ids:
            errors.append(f"[passages:{path.name}] Duplicate passage id {pid!r}")
        passage_ids.add(pid)
        if data.get("language") != lang:
            errors.append(f"[passages:{pid}] Expected language={lang!r}, got {data.get('language')!r}")

        target_grammar = data.get("target_grammar", [])
        if not isinstance(target_grammar, list):
            errors.append(f"[passages:{pid}] 'target_grammar' must be a list")
        else:
            for gid in target_grammar:
                if not isinstance(gid, str) or not gid.strip():
                    errors.append(f"[passages:{pid}] Invalid target_grammar {gid!r}")
                elif grammar_ids and gid not in grammar_ids:
                    errors.append(f"[passages:{pid}] Unknown target_grammar {gid!r}")

        sentences = data.get("sentences")
        if not isinstance(sentences, list) or not sentences:
            errors.append(f"[passages:{pid}] 'sentences' must be a non-empty list")
            continue

        is_song_track = data.get("mode") == "song" and bool(data.get("audio_track"))
        if is_song_track:
            track = data.get("audio_track")
            if not is_safe_audio_filename(track):
                errors.append(f"[passages:{pid}] Invalid audio_track {track!r}")
            else:
                tpath = lang_dir / "audio" / str(track).strip()
                if not tpath.is_file() or tpath.stat().st_size <= 0:
                    errors.append(f"[passages:{pid}] Missing or empty song audio track: {tpath}")
                else:
                    total_audio += 1

        sentence_ids: set[str] = set()
        for idx, sent in enumerate(sentences):
            total_sentences += 1
            if not isinstance(sent, dict):
                errors.append(f"[passages:{pid}] Sentence #{idx} must be an object")
                continue
            sid = str(sent.get("id") or "").strip()
            if not sid:
                errors.append(f"[passages:{pid}] Sentence #{idx} missing 'id'")
            elif sid in sentence_ids:
                errors.append(f"[passages:{pid}] Duplicate sentence id {sid!r}")
            else:
                sentence_ids.add(sid)

            text = sent.get("text")
            if not isinstance(text, str) or not text.strip():
                errors.append(f"[passages:{pid}:{sid or idx}] Missing or empty sentence 'text'")
            tokens = sent.get("tokens")
            if not isinstance(tokens, list) or not tokens:
                errors.append(f"[passages:{pid}:{sid or idx}] Missing or empty 'tokens'")
            else:
                reconstructed = "".join(str(tok.get("surface", "")) for tok in tokens if isinstance(tok, dict))
                if isinstance(text, str) and reconstructed != text:
                    errors.append(
                        f"[passages:{pid}:{sid or idx}] Token surface join {reconstructed!r} != text {text!r}"
                    )
                for tidx, tok in enumerate(tokens):
                    if not isinstance(tok, dict):
                        errors.append(f"[passages:{pid}:{sid}] Token #{tidx} must be a dict")
                        continue
                    surface = str(tok.get("surface") or "")
                    ruby = tok.get("ruby")
                    if isinstance(ruby, list) and ruby:
                        ruby_join = "".join(str(pair[0]) for pair in ruby if isinstance(pair, (list, tuple)) and pair)
                        if ruby_join != surface:
                            errors.append(
                                f"[passages:{pid}:{sid}] Token #{tidx} ruby join {ruby_join!r} != surface {surface!r}"
                            )
                    cslug = tok.get("concept_slug")
                    if isinstance(cslug, str) and cslug.strip() and manifest_concepts and cslug not in manifest_concepts:
                        errors.append(
                            f"[passages:{pid}:{sid}] Token #{tidx} unknown concept_slug {cslug!r}"
                        )
                    tgid = tok.get("grammar_id")
                    if isinstance(tgid, str) and tgid.strip() and grammar_ids and tgid not in grammar_ids:
                        errors.append(
                            f"[passages:{pid}:{sid}] Token #{tidx} unknown grammar_id {tgid!r}"
                        )

            if not is_song_track:
                audio_name = sent.get("audio")
                if not is_safe_audio_filename(audio_name):
                    errors.append(f"[passages:{pid}:{sid}] Invalid or missing sentence audio {audio_name!r}")
                else:
                    apath = passages_dir / pid / "audio" / str(audio_name).strip()
                    if not apath.is_file():
                        errors.append(f"[passages:{pid}:{sid}] Missing MP3: {apath}")
                    elif apath.stat().st_size <= 0:
                        errors.append(f"[passages:{pid}:{sid}] Empty (0-byte) MP3: {apath}")
                    else:
                        total_audio += 1

        spotlights = data.get("grammar_spotlights", [])
        if not isinstance(spotlights, list):
            errors.append(f"[passages:{pid}] 'grammar_spotlights' must be a list")
        else:
            for sp_idx, sp in enumerate(spotlights):
                if not isinstance(sp, dict):
                    errors.append(f"[passages:{pid}] Spotlight #{sp_idx} must be an object")
                    continue
                sp_gid = sp.get("grammar_id")
                sp_sid = sp.get("sentence_id")
                if not isinstance(sp_gid, str) or (grammar_ids and sp_gid not in grammar_ids):
                    errors.append(f"[passages:{pid}] Spotlight #{sp_idx} unknown grammar_id {sp_gid!r}")
                if not isinstance(sp_sid, str) or sp_sid not in sentence_ids:
                    errors.append(f"[passages:{pid}] Spotlight #{sp_idx} unknown sentence_id {sp_sid!r}")

    return errors, passage_ids, total_sentences, total_audio


def validate_concept_labs(
    labs_path: Path,
    lang_dir: Path,
    lang: str,
    grammar_ids: set[str],
    unit1: bool,
) -> tuple[list[str], int, int]:
    errors: list[str] = []
    data = _load_json(labs_path, "concept-labs", errors)
    if data is None:
        return errors, 0, 0
    if not isinstance(data, dict):
        return ["[concept-labs] Top-level value must be an object."], 0, 0
    if data.get("language") != lang:
        errors.append(f"[concept-labs] Expected language={lang!r}, got {data.get('language')!r}")

    labs = data.get("labs")
    if not isinstance(labs, dict) or not labs:
        errors.append("[concept-labs] 'labs' must be a non-empty object.")
        return errors, 0, 0

    if unit1:
        missing_u1 = sorted(U1_DEEP_LAB_IDS - set(labs.keys()))
        if missing_u1:
            errors.append(f"[concept-labs] Unit 1 missing required deep labs: {', '.join(missing_u1)}")

    audio_dir = lang_dir / "audio" / "labs"
    audio_count = 0
    seen_lab_audio: dict[str, str] = {}

    for key, lab in labs.items():
        if not isinstance(lab, dict):
            errors.append(f"[concept-labs] {key}: lab entry must be an object")
            continue
        if lab.get("grammar_id") != key:
            errors.append(f"[concept-labs] {key}: grammar_id {lab.get('grammar_id')!r} must match key")
        if grammar_ids and key not in grammar_ids:
            errors.append(f"[concept-labs] {key}: unknown grammar_id (not in grammar-map.json)")
        for field_name in ("hook_conflict", "mental_model_deep", "foreshadowing", "diagram_key"):
            val = lab.get(field_name)
            if not isinstance(val, str) or not val.strip():
                errors.append(f"[concept-labs] {key}: missing or empty '{field_name}'")
        dkey = lab.get("diagram_key")
        if isinstance(dkey, str) and dkey.strip() and dkey not in KNOWN_DIAGRAM_KEYS:
            errors.append(f"[concept-labs] {key}: unknown diagram_key {dkey!r}")
        if "extra_diagrams" in lab and lab["extra_diagrams"] is not None:
            extra_diagrams = lab["extra_diagrams"]
            if not isinstance(extra_diagrams, list):
                errors.append(f"[concept-labs] {key}: extra_diagrams must be a list")
            else:
                for ed_idx, ed_key in enumerate(extra_diagrams):
                    if not isinstance(ed_key, str) or ed_key not in KNOWN_DIAGRAM_KEYS:
                        errors.append(
                            f"[concept-labs] {key}: extra_diagrams[{ed_idx}] unknown diagram_key {ed_key!r}"
                        )

        matrix = lab.get("axis_matrix")
        if not isinstance(matrix, dict):
            errors.append(f"[concept-labs] {key}: axis_matrix must be an object")
        else:
            for mf in ("title", "x_label", "y_label"):
                if not isinstance(matrix.get(mf), str) or not matrix[mf].strip():
                    errors.append(f"[concept-labs] {key}: axis_matrix.{mf} must be non-empty string")
            cols = matrix.get("columns")
            rows = matrix.get("rows")
            if not isinstance(cols, list) or not cols:
                errors.append(f"[concept-labs] {key}: axis_matrix.columns must be non-empty list")
                col_count = 0
            else:
                col_count = len(cols)
            if not isinstance(rows, list) or not rows:
                errors.append(f"[concept-labs] {key}: axis_matrix.rows must be non-empty list")
            else:
                for ridx, row in enumerate(rows):
                    if not isinstance(row, dict):
                        errors.append(f"[concept-labs] {key}: axis_matrix.rows[{ridx}] must be an object")
                        continue
                    if not isinstance(row.get("label"), str) or not row["label"].strip():
                        errors.append(f"[concept-labs] {key}: axis_matrix.rows[{ridx}].label must be non-empty")
                    cells = row.get("cells")
                    if not isinstance(cells, list) or (col_count and len(cells) != col_count):
                        errors.append(
                            f"[concept-labs] {key}: axis_matrix.rows[{ridx}].cells must have length {col_count}"
                        )

        pairs = lab.get("contrast_pairs")
        if not isinstance(pairs, list) or not pairs:
            errors.append(f"[concept-labs] {key}: contrast_pairs must be a non-empty list")
        else:
            seen_boundaries: set[str] = set()
            for pidx, pair in enumerate(pairs):
                if not isinstance(pair, dict):
                    errors.append(f"[concept-labs] {key}: contrast_pairs[{pidx}] must be an object")
                    continue
                boundary = pair.get("boundary")
                if not isinstance(boundary, str) or boundary not in VALID_BOUNDARIES:
                    errors.append(f"[concept-labs] {key}: contrast_pairs[{pidx}].boundary invalid: {boundary!r}")
                else:
                    seen_boundaries.add(boundary)
                for pf in ("id", "label", "jp", "en", "note"):
                    if not isinstance(pair.get(pf), str) or not pair[pf].strip():
                        errors.append(f"[concept-labs] {key}: contrast_pairs[{pidx}].{pf} must be non-empty string")
                is_unacceptable = pair.get("unacceptable") is True
                audio_val = pair.get("audio")
                if not is_unacceptable or audio_val is not None:
                    if not is_safe_audio_filename(audio_val):
                        errors.append(
                            f"[concept-labs] {key}: contrast_pairs[{pidx}].audio invalid or missing: {audio_val!r}"
                        )
                    else:
                        aname = str(audio_val).strip()
                        if aname in seen_lab_audio:
                            errors.append(
                                f"[concept-labs] {key}: contrast_pairs[{pidx}] duplicate audio filename {aname!r} (already used by {seen_lab_audio[aname]})"
                            )
                        else:
                            seen_lab_audio[aname] = f"{key}.contrast_pairs[{pidx}]"
                        apath = audio_dir / aname
                        if not apath.is_file():
                            errors.append(f"[concept-labs] {key}: missing lab MP3: {apath}")
                        elif apath.stat().st_size <= 0:
                            errors.append(f"[concept-labs] {key}: empty (0-byte) lab MP3: {apath}")
                        else:
                            audio_count += 1
            missing_bounds = sorted(VALID_BOUNDARIES - seen_boundaries)
            if missing_bounds:
                errors.append(
                    f"[concept-labs] {key}: contrast_pairs missing boundaries: {', '.join(missing_bounds)}"
                )

        examples = lab.get("jlab_examples")
        if examples is not None:
            if not isinstance(examples, list):
                errors.append(f"[concept-labs] {key}: jlab_examples must be a list")
            else:
                for eidx, ex in enumerate(examples):
                    if not isinstance(ex, dict):
                        errors.append(f"[concept-labs] {key}: jlab_examples[{eidx}] must be an object")
                        continue
                    for ef in ("id", "jp", "en", "note"):
                        if not isinstance(ex.get(ef), str) or not ex[ef].strip():
                            errors.append(f"[concept-labs] {key}: jlab_examples[{eidx}].{ef} must be non-empty")
                    ex_audio = ex.get("audio")
                    if ex_audio is not None:
                        if not is_safe_audio_filename(ex_audio):
                            errors.append(f"[concept-labs] {key}: jlab_examples[{eidx}].audio invalid: {ex_audio!r}")
                        else:
                            aname = str(ex_audio).strip()
                            if aname in seen_lab_audio:
                                errors.append(
                                    f"[concept-labs] {key}: jlab_examples[{eidx}] duplicate audio filename {aname!r} (already used by {seen_lab_audio[aname]})"
                                )
                            else:
                                seen_lab_audio[aname] = f"{key}.jlab_examples[{eidx}]"
                            apath = audio_dir / aname
                            if not apath.is_file():
                                errors.append(f"[concept-labs] {key}: missing jlab MP3: {apath}")
                            elif apath.stat().st_size <= 0:
                                errors.append(f"[concept-labs] {key}: empty (0-byte) jlab MP3: {apath}")
                            else:
                                audio_count += 1

    return errors, len(labs), audio_count


def validate_drills(
    drills_path: Path,
    lang_dir: Path,
    lang: str,
    grammar_ids: set[str],
    unit1: bool,
) -> tuple[list[str], set[str], dict[str, int], int, int]:
    errors: list[str] = []
    drill_sets: set[str] = set()
    mechanic_counts: dict[str, int] = {m: 0 for m in VALID_MECHANICS}
    audio_count = 0

    data = _load_json(drills_path, "drills", errors)
    if data is None:
        return errors, drill_sets, mechanic_counts, 0, 0
    if not isinstance(data, dict):
        return ["[drills] Top-level value must be an object."], drill_sets, mechanic_counts, 0, 0
    if data.get("language") != lang:
        errors.append(f"[drills] Expected language={lang!r}, got {data.get('language')!r}")

    drills = data.get("drills")
    if not isinstance(drills, list) or not drills:
        errors.append("[drills] 'drills' must be a non-empty list.")
        return errors, drill_sets, mechanic_counts, 0, 0

    audio_dir = lang_dir / "audio" / "drills"
    seen_ids: set[str] = set()
    seen_drill_audio: dict[str, str] = {}
    u1_drill_count = 0

    for idx, drill in enumerate(drills):
        if not isinstance(drill, dict):
            errors.append(f"[drills] Item #{idx} must be an object")
            continue
        did = str(drill.get("id") or "").strip()
        if not did:
            errors.append(f"[drills] Item #{idx} missing 'id'")
            did = f"#{idx}"
        elif did in seen_ids:
            errors.append(f"[drills] Duplicate drill id {did!r}")
        else:
            seen_ids.add(did)

        dset = str(drill.get("set") or "").strip()
        if not dset:
            errors.append(f"[drills] {did}: missing 'set'")
        else:
            drill_sets.add(dset)
            if dset in U1_ARC_IDS:
                u1_drill_count += 1

        gid = str(drill.get("grammar_id") or "").strip()
        if not gid:
            errors.append(f"[drills] {did}: missing 'grammar_id'")
        elif grammar_ids and gid not in grammar_ids:
            errors.append(f"[drills] {did}: unknown grammar_id {gid!r}")

        mech = drill.get("mechanic")
        if not isinstance(mech, str) or mech not in VALID_MECHANICS_SET:
            errors.append(f"[drills] {did}: invalid mechanic {mech!r}")
            continue
        mechanic_counts[mech] += 1

        for req_str in ("prompt", "explanation"):
            val = drill.get(req_str)
            if not isinstance(val, str) or not val.strip():
                errors.append(f"[drills] {did}: missing or empty '{req_str}'")

        tts_val = drill.get("tts_text") if isinstance(drill.get("tts_text"), str) else drill.get("tts")
        if not isinstance(tts_val, str) or not tts_val.strip():
            errors.append(f"[drills] {did}: missing non-empty 'tts_text' (or 'tts')")

        audio_when = drill.get("audio_when")
        expected_when = "prompt" if mech == "listening_seg" else "feedback"
        if not isinstance(audio_when, str) or audio_when not in {"prompt", "feedback"}:
            errors.append(f"[drills] {did}: missing or invalid audio_when {audio_when!r}")
        elif audio_when != expected_when:
            errors.append(
                f"[drills] {did}: mechanic {mech!r} requires audio_when={expected_when!r}, got {audio_when!r}"
            )

        if "recycled_vocab" not in drill:
            errors.append(f"[drills] {did}: missing 'recycled_vocab'")
        else:
            rv = drill["recycled_vocab"]
            if not isinstance(rv, list) or not all(isinstance(w, str) and w.strip() for w in rv):
                errors.append(f"[drills] {did}: recycled_vocab must be a list of non-empty strings")

        audio_name = drill.get("audio")
        if not is_safe_audio_filename(audio_name):
            errors.append(f"[drills] {did}: invalid or missing audio {audio_name!r}")
        else:
            aname = str(audio_name).strip()
            if aname in seen_drill_audio:
                errors.append(
                    f"[drills] {did}: duplicate audio filename {aname!r} (already used by {seen_drill_audio[aname]})"
                )
            else:
                seen_drill_audio[aname] = did
            apath = audio_dir / aname
            if not apath.is_file():
                errors.append(f"[drills] {did}: missing drill MP3: {apath}")
            elif apath.stat().st_size <= 0:
                errors.append(f"[drills] {did}: empty (0-byte) drill MP3: {apath}")
            else:
                audio_count += 1

        # Zero-spoiler checks on text fields
        for text_field in ("prompt", "prompt_en", "sentence_with_blank", "sentence"):
            tval = drill.get(text_field)
            if isinstance(tval, str) and tval.strip():
                hits = find_spoiler_matches(tval, is_choice=False)
                if hits:
                    errors.append(f"[drills] {did}: spoiler label in {text_field}: {hits}")

        if mech in {"contrast", "cloze", "spot_bug", "listening_seg"}:
            if mech == "cloze":
                swb = drill.get("sentence_with_blank")
                if not isinstance(swb, str) or not swb.strip():
                    errors.append(f"[drills] {did}: cloze drill requires non-empty 'sentence_with_blank'")
            if mech == "spot_bug":
                for sf in ("sentence", "correction"):
                    sval = drill.get(sf)
                    if not isinstance(sval, str) or not sval.strip():
                        errors.append(f"[drills] {did}: spot_bug drill requires non-empty '{sf}'")

            options = drill.get("options")
            if not isinstance(options, list) or not (3 <= len(options) <= 4):
                errors.append(f"[drills] {did}: options must be a list of 3–4 strings")
            else:
                norm_seen: set[str] = set()
                for oidx, opt in enumerate(options):
                    if not isinstance(opt, str) or not opt.strip():
                        errors.append(f"[drills] {did}: options[{oidx}] must be non-empty string")
                        continue
                    hits = find_spoiler_matches(opt, is_choice=True)
                    if hits:
                        errors.append(f"[drills] {did}: spoiler label in options[{oidx}]: {hits}")
                    norm = re.sub(r"\s+", " ", opt.strip().casefold())
                    if norm in norm_seen:
                        errors.append(f"[drills] {did}: duplicate option {opt!r}")
                    norm_seen.add(norm)

                ans_idx = drill.get("answer_index")
                if not is_non_bool_int(ans_idx) or not (0 <= ans_idx < len(options)):
                    errors.append(
                        f"[drills] {did}: answer_index {ans_val_repr(ans_idx)} out of range for {len(options)} options"
                    )
        elif mech == "parsons":
            prompt_en = drill.get("prompt_en")
            if not isinstance(prompt_en, str) or not prompt_en.strip():
                errors.append(f"[drills] {did}: parsons drill requires non-empty 'prompt_en'")
            blocks = drill.get("blocks")
            if not isinstance(blocks, list) or len(blocks) < 3:
                errors.append(f"[drills] {did}: parsons blocks must be a list of >= 3 strings")
            else:
                for bidx, blk in enumerate(blocks):
                    if not isinstance(blk, str) or not blk.strip():
                        errors.append(f"[drills] {did}: blocks[{bidx}] must be non-empty string")
                        continue
                    hits = find_spoiler_matches(blk, is_choice=True)
                    if hits:
                        errors.append(f"[drills] {did}: spoiler label in blocks[{bidx}]: {hits}")

                n_blocks = len(blocks)
                ans_order = drill.get("answer_order")
                if not is_valid_permutation(ans_order, n_blocks):
                    errors.append(
                        f"[drills] {did}: answer_order {ans_order!r} must be a valid permutation of 0..{n_blocks - 1}"
                    )
                alt_orders = drill.get("alt_orders", [])
                if not isinstance(alt_orders, list):
                    errors.append(f"[drills] {did}: alt_orders must be a list")
                else:
                    for aidx, alt in enumerate(alt_orders):
                        if not is_valid_permutation(alt, n_blocks):
                            errors.append(
                                f"[drills] {did}: alt_orders[{aidx}] {alt!r} must be a valid permutation of 0..{n_blocks - 1}"
                            )

    if unit1:
        missing_mechs = [m for m in VALID_MECHANICS if mechanic_counts[m] == 0]
        if missing_mechs:
            errors.append(f"[drills] Unit 1 missing mechanics: {', '.join(missing_mechs)}")
        missing_arcs = [arc for arc in U1_ARC_IDS if arc not in drill_sets]
        if missing_arcs:
            errors.append(f"[drills] Unit 1 missing drill sets for arcs: {', '.join(missing_arcs)}")
        if u1_drill_count != U1_EXPECTED_DRILLS:
            errors.append(
                f"[drills] Unit 1 expects {U1_EXPECTED_DRILLS} drills across {U1_ARC_IDS}, found {u1_drill_count}"
            )

    return errors, drill_sets, mechanic_counts, len(drills), audio_count


def ans_val_repr(val: Any) -> str:
    return repr(val)


def validate_study_path(
    path_file: Path,
    lang: str,
    grammar_ids: set[str],
    passage_ids: set[str],
    drill_sets: set[str],
    unit1: bool,
) -> tuple[list[str], int]:
    errors: list[str] = []
    data = _load_json(path_file, "study-path", errors)
    if data is None:
        return errors, 0
    if not isinstance(data, dict):
        return ["[study-path] Top-level value must be an object."], 0
    if data.get("language") != lang:
        errors.append(f"[study-path] Expected language={lang!r}, got {data.get('language')!r}")

    units = data.get("units")
    if not isinstance(units, list) or not units:
        errors.append("[study-path] 'units' must be a non-empty list.")
        return errors, 0

    seen_units: set[str] = set()
    seen_arcs: set[str] = set()
    seen_steps: set[str] = set()
    total_steps = 0
    u1_unit_found: dict[str, Any] | None = None

    for uidx, unit in enumerate(units):
        if not isinstance(unit, dict):
            errors.append(f"[study-path] units[{uidx}] must be an object")
            continue
        uid = str(unit.get("id") or "").strip()
        if not uid:
            errors.append(f"[study-path] units[{uidx}] missing 'id'")
        elif uid in seen_units:
            errors.append(f"[study-path] Duplicate unit id {uid!r}")
        else:
            seen_units.add(uid)
        if uid == U1_UNIT_ID:
            u1_unit_found = unit

        arcs = unit.get("arcs")
        if not isinstance(arcs, list) or not arcs:
            errors.append(f"[study-path] unit {uid or uidx}: 'arcs' must be a non-empty list")
            continue

        for aidx, arc in enumerate(arcs):
            if not isinstance(arc, dict):
                errors.append(f"[study-path] unit {uid}: arcs[{aidx}] must be an object")
                continue
            aid = str(arc.get("id") or "").strip()
            if not aid:
                errors.append(f"[study-path] unit {uid}: arcs[{aidx}] missing 'id'")
            elif aid in seen_arcs:
                errors.append(f"[study-path] Duplicate arc id {aid!r}")
            else:
                seen_arcs.add(aid)

            steps = arc.get("steps")
            if not isinstance(steps, list) or not steps:
                errors.append(f"[study-path] arc {aid or aidx}: 'steps' must be a non-empty list")
                continue

            for sidx, step in enumerate(steps):
                total_steps += 1
                if not isinstance(step, dict):
                    errors.append(f"[study-path] arc {aid}: steps[{sidx}] must be an object")
                    continue
                sid = str(step.get("id") or "").strip()
                if not sid:
                    errors.append(f"[study-path] arc {aid}: steps[{sidx}] missing 'id'")
                elif sid in seen_steps:
                    errors.append(f"[study-path] Duplicate step id {sid!r}")
                else:
                    seen_steps.add(sid)

                stype = step.get("type")
                if not isinstance(stype, str) or stype not in VALID_STEP_TYPES:
                    errors.append(f"[study-path] step {sid or sidx}: invalid type {stype!r}")
                if not isinstance(step.get("title"), str) or not step["title"].strip():
                    errors.append(f"[study-path] step {sid or sidx}: missing or empty 'title'")

                gid = step.get("grammar_id")
                if gid is not None:
                    if not isinstance(gid, str) or (grammar_ids and gid not in grammar_ids):
                        errors.append(f"[study-path] step {sid}: unknown grammar_id {gid!r}")
                elif stype == "lab":
                    errors.append(f"[study-path] step {sid}: lab step requires 'grammar_id'")

                tgram = step.get("target_grammar")
                if isinstance(tgram, str) and grammar_ids and tgram not in grammar_ids:
                    errors.append(f"[study-path] step {sid}: unknown target_grammar {tgram!r}")
                elif isinstance(tgram, list):
                    for tg in tgram:
                        if not isinstance(tg, str) or (grammar_ids and tg not in grammar_ids):
                            errors.append(f"[study-path] step {sid}: unknown target_grammar item {tg!r}")

                pid = step.get("passage_id")
                if pid is not None:
                    if not isinstance(pid, str) or (passage_ids and pid not in passage_ids):
                        errors.append(f"[study-path] step {sid}: unknown passage_id {pid!r}")
                elif stype == "passage":
                    errors.append(f"[study-path] step {sid}: passage step requires 'passage_id'")

                dset = step.get("drill_set")
                if dset is not None:
                    if not isinstance(dset, str) or (drill_sets and dset not in drill_sets):
                        errors.append(f"[study-path] step {sid}: unknown drill_set {dset!r}")
                elif stype == "drill":
                    errors.append(f"[study-path] step {sid}: drill step requires 'drill_set'")

    if unit1:
        if u1_unit_found is None:
            errors.append(f"[study-path] Unit 1 missing unit id {U1_UNIT_ID!r}")
        else:
            raw_u1_arcs = u1_unit_found.get("arcs")
            u1_arcs = raw_u1_arcs if isinstance(raw_u1_arcs, list) else []
            u1_arc_ids = {
                a.get("id")
                for a in u1_arcs
                if isinstance(a, dict) and isinstance(a.get("id"), str)
            }
            missing_arcs = [a for a in U1_ARC_IDS if a not in u1_arc_ids]
            if missing_arcs:
                errors.append(f"[study-path] Unit 1 missing arcs: {', '.join(missing_arcs)}")
            u1_steps = sum(
                len(a.get("steps", []))
                for a in u1_arcs
                if isinstance(a, dict) and isinstance(a.get("steps"), list)
            )
            if u1_steps != U1_EXPECTED_STEPS:
                errors.append(
                    f"[study-path] Unit 1 expects {U1_EXPECTED_STEPS} steps, found {u1_steps}"
                )

    return errors, total_steps


def validate_language(
    lang: str,
    *,
    lang_root: Path | None = None,
    manifest_path: Path | None = None,
    unit1: bool | None = None,
) -> ValidationReport:
    root = lang_root if lang_root is not None else LANG_ROOT
    if manifest_path is not None:
        resolved_manifest = manifest_path
    elif DEFAULT_MANIFEST_PATH != _DEFAULT_MANIFEST:
        resolved_manifest = DEFAULT_MANIFEST_PATH
    else:
        resolved_manifest = root / "media" / "concepts" / "manifest.json"

    unit1_mode = (lang == "japanese") if unit1 is None else unit1
    report = ValidationReport(language=lang, unit1_mode=unit1_mode)
    lang_dir = root / lang
    data_dir = lang_dir / "data"

    manifest_concepts = load_manifest_concepts(resolved_manifest, report.errors)

    g_errors, grammar_ids, concept_count = validate_grammar(data_dir / "grammar-map.json", lang, unit1_mode)
    report.errors.extend(g_errors)

    v_errors, word_count = validate_vocab(data_dir / "vocab-bank.json", lang, manifest_concepts)
    report.errors.extend(v_errors)

    report.errors.extend(validate_daily_log(data_dir / "daily-log.json", lang))

    p_errors, passage_ids, sentence_count, passage_audio_count = validate_passages(
        lang_dir / "passages", lang_dir, lang, grammar_ids, manifest_concepts
    )
    report.errors.extend(p_errors)

    l_errors, lab_count, lab_audio_count = validate_concept_labs(
        data_dir / "concept-labs.json", lang_dir, lang, grammar_ids, unit1_mode
    )
    report.errors.extend(l_errors)

    d_errors, drill_sets, mechanic_counts, drill_count, drill_audio_count = validate_drills(
        data_dir / "drills.json", lang_dir, lang, grammar_ids, unit1_mode
    )
    report.errors.extend(d_errors)

    sp_errors, step_count = validate_study_path(
        data_dir / "study-path.json", lang, grammar_ids, passage_ids, drill_sets, unit1_mode
    )
    report.errors.extend(sp_errors)

    report.stats = {
        "concepts": concept_count,
        "vocab_words": word_count,
        "passages": len(passage_ids),
        "sentences": sentence_count,
        "passage_audio": passage_audio_count,
        "deep_labs": lab_count,
        "lab_audio": lab_audio_count,
        "drills": drill_count,
        "drill_audio": drill_audio_count,
        "mechanic_counts": mechanic_counts,
        "study_path_steps": step_count,
    }
    return report


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Validate Language Studio content, audio, and spoiler hygiene.")
    parser.add_argument("--lang", default="japanese", help="Target language folder under language-study/")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--unit1", action="store_true", help="Enforce Japanese Unit 1 counts and IDs.")
    group.add_argument("--no-unit1", action="store_true", help="Skip Unit 1 count/ID assertions.")
    args = parser.parse_args(argv)

    unit1_override: bool | None = None
    if args.unit1:
        unit1_override = True
    elif args.no_unit1:
        unit1_override = False

    report = validate_language(args.lang, unit1=unit1_override)
    s = report.stats
    print(f"Validation summary for '{report.language}' (unit1_mode={report.unit1_mode}):")
    print(
        f"  grammar={s['concepts']}, vocab={s['vocab_words']}, "
        f"passages={s['passages']} ({s['sentences']} sentences, {s['passage_audio']} MP3s)"
    )
    print(
        f"  labs={s['deep_labs']} ({s['lab_audio']} MP3s), "
        f"drills={s['drills']} ({s['drill_audio']} MP3s), "
        f"study_path_steps={s['study_path_steps']}"
    )
    print(f"  mechanics={s['mechanic_counts']}")

    if report.ok:
        print("PASS: 0 errors, 0 spoiler violations.")
        return 0

    print(f"FAIL: {len(report.errors)} error(s):")
    for idx, err in enumerate(report.errors, start=1):
        print(f"  {idx}. {err}")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
