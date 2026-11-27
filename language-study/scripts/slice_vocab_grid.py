#!/usr/bin/env python3
"""Quota-efficient concept grid slicer & media manifest builder."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Iterable

from PIL import Image, ImageChops, ImageDraw

LANG_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT_DIR = LANG_ROOT / "media" / "concepts"


def rebuild_manifest(out_dir: Path = DEFAULT_OUT_DIR, prefer: str = "png") -> dict[str, str]:
    """Scan out_dir for .png/.svg/.webp/.jpg concept assets and write manifest.json."""
    out_dir.mkdir(parents=True, exist_ok=True)
    order = ("png", "svg", "webp", "jpg") if prefer == "png" else ("svg", "png", "webp", "jpg")
    concepts: dict[str, str] = {}
    for ext in reversed(order):
        for path in sorted(out_dir.glob(f"*.{ext}")):
            if path.name.startswith("_"):
                continue
            concepts[path.stem] = path.name
    concepts = dict(sorted(concepts.items()))
    manifest_path = out_dir / "manifest.json"
    manifest_path.write_text(
        json.dumps({"concepts": concepts}, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    return concepts


def trim_uniform_bg(tile: Image.Image, tolerance: int = 18) -> Image.Image:
    """Trim uniform outer background from a tile based on its top-left pixel."""
    rgb = tile.convert("RGB")
    bg_color = rgb.getpixel((0, 0))
    bg = Image.new("RGB", rgb.size, bg_color)
    diff = ImageChops.difference(rgb, bg)
    gray = diff.convert("L").point(lambda p: 255 if p > tolerance else 0)
    bbox = gray.getbbox()
    if not bbox:
        return tile
    pad = 6
    left = max(0, bbox[0] - pad)
    top = max(0, bbox[1] - pad)
    right = min(tile.width, bbox[2] + pad)
    bottom = min(tile.height, bbox[3] + pad)
    return tile.crop((left, top, right, bottom))


def center_on_square(tile: Image.Image, size: int) -> Image.Image:
    """Fit trimmed tile inside a clean square canvas with breathing room."""
    rgba = tile.convert("RGBA")
    inner = int(size * 0.86)
    rgba.thumbnail((inner, inner), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (255, 255, 255, 255))
    x = (size - rgba.width) // 2
    y = (size - rgba.height) // 2
    canvas.paste(rgba, (x, y), rgba)
    return canvas


def make_preview_sheet(paths: Iterable[Path], preview_path: Path, cols: int = 3) -> None:
    """Render a labeled contact sheet for visual verification."""
    items = list(paths)
    if not items:
        return
    tile_w, label_h = 220, 28
    cell_h = tile_w + label_h
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tile_w, rows * cell_h), (245, 244, 240))
    draw = ImageDraw.Draw(sheet)
    for idx, p in enumerate(items):
        r, c = divmod(idx, cols)
        x0, y0 = c * tile_w, r * cell_h
        im = Image.open(p).convert("RGB")
        im.thumbnail((tile_w - 16, tile_w - 16), Image.Resampling.LANCZOS)
        sheet.paste(im, (x0 + (tile_w - im.width) // 2, y0 + (tile_w - im.height) // 2))
        draw.text((x0 + 10, y0 + tile_w + 4), p.stem, fill=(30, 35, 45))
    preview_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(preview_path)


def slice_grid(
    image_path: Path,
    rows: int,
    cols: int,
    slugs: list[str],
    out_dir: Path,
    inset: float = 0.04,
    size: int = 256,
    preview_path: Path | None = None,
) -> list[Path]:
    """Slice a raster contact sheet into individual concept PNGs."""
    if len(slugs) > rows * cols:
        raise ValueError(f"Got {len(slugs)} slugs for {rows}x{cols}={rows * cols} cells.")
    src = Image.open(image_path).convert("RGBA")
    cell_w = src.width / cols
    cell_h = src.height / rows
    out_dir.mkdir(parents=True, exist_ok=True)

    saved: list[Path] = []
    for idx, slug in enumerate(slugs):
        r, c = divmod(idx, cols)
        x0 = int(round((c + inset) * cell_w))
        y0 = int(round((r + inset) * cell_h))
        x1 = int(round((c + 1 - inset) * cell_w))
        y1 = int(round((r + 1 - inset) * cell_h))
        tile = trim_uniform_bg(src.crop((x0, y0, x1, y1)))
        square = center_on_square(tile, size)
        dest = out_dir / f"{slug}.png"
        square.save(dest)
        saved.append(dest)

    rebuild_manifest(out_dir, prefer="png")
    if preview_path is not None:
        make_preview_sheet(saved, preview_path, cols=cols)
    return saved


def main() -> int:
    parser = argparse.ArgumentParser(description="Slice a concept-art grid or rebuild manifest.json.")
    parser.add_argument("--image", type=Path, help="Input raster grid PNG/JPG.")
    parser.add_argument("--rows", type=int, default=3)
    parser.add_argument("--cols", type=int, default=3)
    parser.add_argument("--slugs", help="Comma-separated concept slugs in row-major order.")
    parser.add_argument("--inset", type=float, default=0.04, help="Fractional cell margin inset.")
    parser.add_argument("--size", type=int, default=256, help="Output square icon size in px.")
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR)
    parser.add_argument("--preview", type=Path, help="Optional labeled contact-sheet preview path.")
    parser.add_argument("--rebuild-manifest", action="store_true", help="Only rebuild manifest.json.")
    args = parser.parse_args()

    if args.rebuild_manifest:
        concepts = rebuild_manifest(args.out_dir)
        print(f"Rebuilt manifest with {len(concepts)} concepts in {args.out_dir / 'manifest.json'}")
        return 0

    if not args.image or not args.slugs:
        parser.error("Provide --image and --slugs, or use --rebuild-manifest.")

    slug_list = [s.strip() for s in args.slugs.split(",") if s.strip()]
    saved = slice_grid(
        image_path=args.image,
        rows=args.rows,
        cols=args.cols,
        slugs=slug_list,
        out_dir=args.out_dir,
        inset=args.inset,
        size=args.size,
        preview_path=args.preview,
    )
    print(f"Sliced {len(saved)} concept images into {args.out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
