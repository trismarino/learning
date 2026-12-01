#!/usr/bin/env python3
"""Render agent-authored SVG concept art to PNG contact sheets for Vision QA, validate XML/SVG, and rebuild manifest.json."""

from __future__ import annotations

import argparse
import json
import math
import xml.etree.ElementTree as ET
from pathlib import Path

import cairo
import gi

gi.require_version("Rsvg", "2.0")
from gi.repository import Rsvg  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402

LANG_ROOT = Path(__file__).resolve().parent.parent
CONCEPTS_DIR = LANG_ROOT / "media" / "concepts"
MANIFEST_PATH = CONCEPTS_DIR / "manifest.json"
DEFAULT_VOCAB_PATH = LANG_ROOT / "japanese" / "data" / "vocab-bank.json"

IMAGE_EXT_PRIORITY = {".png": 1, ".webp": 2, ".jpg": 3, ".jpeg": 4, ".svg": 5}
CJK_FONT_CANDIDATES = (
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
    "/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc",
    "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
)


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for path in CJK_FONT_CANDIDATES:
        if Path(path).is_file():
            try:
                return ImageFont.truetype(path, size=size)
            except OSError:
                continue
    return ImageFont.load_default()


def render_svg_to_pil(svg_path: Path, size: int = 160) -> Image.Image:
    """Rasterize an SVG file cleanly into a PIL RGBA Image using librsvg + cairo."""
    handle = Rsvg.Handle.new_from_file(str(svg_path))
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size)
    ctx = cairo.Context(surface)
    viewport = Rsvg.Rectangle()
    viewport.x = 0.0
    viewport.y = 0.0
    viewport.width = float(size)
    viewport.height = float(size)
    handle.render_document(ctx, viewport)
    surface.flush()
    raw = bytes(surface.get_data())
    return Image.frombuffer("RGBA", (size, size), raw, "raw", "BGRA", 0, 1).copy()


def validate_all_svgs() -> list[str]:
    """Validate XML structure, viewBox, zero <text> tags, and Rsvg rendering on all SVGs."""
    errors: list[str] = []
    svg_files = sorted(CONCEPTS_DIR.glob("*.svg"))
    for fp in svg_files:
        try:
            root = ET.fromstring(fp.read_text(encoding="utf-8"))
        except ET.ParseError as exc:
            errors.append(f"{fp.name}: XML parse error: {exc}")
            continue
        vb = root.attrib.get("viewBox", "")
        if vb.strip() != "0 0 256 256":
            errors.append(f"{fp.name}: expected viewBox='0 0 256 256', got {vb!r}")
        for elem in root.iter():
            tag = elem.tag.split("}")[-1].lower()
            if tag == "text":
                errors.append(f"{fp.name}: forbidden <text> element inside illustration")
                break
        try:
            render_svg_to_pil(fp, size=64)
        except Exception as exc:  # noqa: BLE001
            errors.append(f"{fp.name}: Rsvg render error: {exc}")
    return errors


def rebuild_manifest() -> dict[str, str]:
    """Scan media/concepts/ and write manifest.json."""
    CONCEPTS_DIR.mkdir(parents=True, exist_ok=True)
    chosen: dict[str, Path] = {}
    for path in sorted(CONCEPTS_DIR.iterdir()):
        if not path.is_file() or path.name == "manifest.json":
            continue
        ext = path.suffix.lower()
        if ext not in IMAGE_EXT_PRIORITY:
            continue
        slug = path.stem
        prev = chosen.get(slug)
        if prev is None or IMAGE_EXT_PRIORITY[ext] < IMAGE_EXT_PRIORITY[prev.suffix.lower()]:
            chosen[slug] = path
    manifest = {slug: path.name for slug, path in sorted(chosen.items())}
    MANIFEST_PATH.write_text(json.dumps({"concepts": manifest}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return manifest


def load_slug_labels(lang: str = "japanese") -> dict[str, tuple[str, str]]:
    """Build slug -> (sample_lemmas, short_meaning) from vocab-bank and passages for contact sheet labels."""
    labels: dict[str, tuple[list[str], list[str]]] = {}
    vocab_path = LANG_ROOT / lang / "data" / "vocab-bank.json"
    if vocab_path.is_file():
        words = json.loads(vocab_path.read_text(encoding="utf-8")).get("words", {})
        for w in words.values():
            slug = w.get("concept_slug")
            if not slug:
                continue
            lemmas, meanings = labels.setdefault(slug, ([], []))
            if w.get("lemma") and w["lemma"] not in lemmas and len(lemmas) < 2:
                lemmas.append(w["lemma"])
            for m in w.get("meanings", []):
                clean_m = m.split(";")[0].split(",")[0].strip()
                if clean_m and clean_m not in meanings and len(meanings) < 2:
                    meanings.append(clean_m)

    passages_dir = LANG_ROOT / lang / "passages"
    if passages_dir.is_dir():
        for p in sorted(passages_dir.glob("*.json")):
            data = json.loads(p.read_text(encoding="utf-8"))
            for sent in data.get("sentences", []):
                for tok in sent.get("tokens", []):
                    slug = tok.get("concept_slug")
                    if not slug:
                        continue
                    lemmas, meanings = labels.setdefault(slug, ([], []))
                    lem = tok.get("lemma") or tok.get("surface") or ""
                    if lem and lem not in lemmas and len(lemmas) < 2:
                        lemmas.append(lem)
                    gl = (tok.get("gloss") or tok.get("core_meaning") or "").split("/")[0].strip()
                    if gl and gl not in meanings and len(meanings) < 2:
                        meanings.append(gl)

    return {slug: (" / ".join(lems), " · ".join(mns)) for slug, (lems, mns) in labels.items()}


def select_slugs(args: argparse.Namespace) -> list[str]:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8")).get("concepts", {}) if MANIFEST_PATH.is_file() else rebuild_manifest()
    if args.slugs:
        return [s.strip() for s in args.slugs.split(",") if s.strip()]
    if args.passage:
        p = Path(args.passage)
        if not p.is_file():
            p = LANG_ROOT / args.lang / "passages" / f"{args.passage}.json"
        data = json.loads(p.read_text(encoding="utf-8"))
        seen: list[str] = []
        for s in data.get("sentences", []):
            for t in s.get("tokens", []):
                cs = t.get("concept_slug")
                if cs and cs in manifest and cs not in seen:
                    seen.append(cs)
        return seen
    if args.struggled:
        words = list(json.loads(DEFAULT_VOCAB_PATH.read_text(encoding="utf-8")).get("words", {}).values())
        struggled = sorted(
            [w for w in words if w.get("struggled") and w.get("concept_slug") in manifest],
            key=lambda w: (-(int(w.get("anki_lapses") or 0)), -(float(w.get("anki_difficulty") or 0))),
        )
        seen: list[str] = []
        for w in struggled[: args.struggled]:
            cs = w["concept_slug"]
            if cs not in seen:
                seen.append(cs)
        return seen
    return sorted(manifest.keys())


def build_contact_sheet(slugs: list[str], out_path: Path, lang: str, cols: int = 6) -> Path:
    """Render a high-contrast labeled PNG contact sheet for multimodal Vision QA."""
    manifest = rebuild_manifest()
    meta_labels = load_slug_labels(lang)
    valid_slugs = [s for s in slugs if s in manifest]
    if not valid_slugs:
        raise ValueError("No matching concept slugs found to render.")

    tile_img = 160
    cell_w = 196
    cell_h = 224
    pad = 18
    rows = math.ceil(len(valid_slugs) / cols)
    width = pad * 2 + cols * cell_w
    height = pad * 2 + rows * cell_h

    sheet = Image.new("RGB", (width, height), (235, 238, 244))
    draw = ImageDraw.Draw(sheet)
    font_bold = load_font(13)
    font_small = load_font(11)

    for idx, slug in enumerate(valid_slugs):
        r, c = divmod(idx, cols)
        x0 = pad + c * cell_w
        y0 = pad + r * cell_h
        draw.rounded_rectangle([x0 + 4, y0 + 4, x0 + cell_w - 4, y0 + cell_h - 4], radius=12, fill=(255, 255, 255), outline=(210, 214, 222))

        asset_path = CONCEPTS_DIR / manifest[slug]
        if asset_path.suffix.lower() == ".svg":
            icon = render_svg_to_pil(asset_path, size=tile_img)
        else:
            icon = Image.open(asset_path).convert("RGBA").resize((tile_img, tile_img), Image.Resampling.LANCZOS)

        img_x = x0 + (cell_w - tile_img) // 2
        img_y = y0 + 10
        sheet.paste(icon, (img_x, img_y), icon)

        jp_text, en_text = meta_labels.get(slug, ("", ""))
        title_line = f"{slug}" if not jp_text else f"{slug}: {jp_text}"
        draw.text((x0 + 10, y0 + 174), title_line[:24], fill=(30, 38, 52), font=font_bold)
        if en_text:
            draw.text((x0 + 10, y0 + 194), en_text[:28], fill=(95, 105, 120), font=font_small)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, format="PNG")
    return out_path


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate, QA-render, and index agent-authored concept SVGs.")
    parser.add_argument("--lang", default="japanese")
    parser.add_argument("--validate", action="store_true", help="Validate XML, viewBox, and Rsvg rendering for all SVGs.")
    parser.add_argument("--rebuild-manifest", action="store_true", help="Rebuild media/concepts/manifest.json.")
    parser.add_argument("--sheet", type=Path, help="Output PNG contact sheet path for Vision QA.")
    parser.add_argument("--slugs", help="Comma-separated list of concept slugs to include on contact sheet.")
    parser.add_argument("--passage", help="Passage id/path whose concept_slugs should be rendered.")
    parser.add_argument("--struggled", type=int, help="Render top N struggled vocab concept icons.")
    parser.add_argument("--all", action="store_true", help="Render all concepts in manifest.json.")
    parser.add_argument("--cols", type=int, default=6)
    args = parser.parse_args()

    if args.validate:
        errors = validate_all_svgs()
        if errors:
            print("SVG VALIDATION FAILED:")
            for err in errors:
                print(f"  - {err}")
            return 1
        print(f"Validated {len(list(CONCEPTS_DIR.glob('*.svg')))} SVG files cleanly via Rsvg.")

    if args.rebuild_manifest:
        manifest = rebuild_manifest()
        print(f"Rebuilt manifest.json with {len(manifest)} concepts.")

    if args.sheet:
        slugs = select_slugs(args)
        out = build_contact_sheet(slugs, args.sheet, args.lang, cols=args.cols)
        print(f"Rendered {len(slugs)} concept icons -> {out}")

    if not (args.validate or args.rebuild_manifest or args.sheet):
        parser.print_help()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
