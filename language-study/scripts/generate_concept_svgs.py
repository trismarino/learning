#!/usr/bin/env python3
"""Generate cohesive 256x256 warm-stationery SVG concept art and rebuild manifest.json."""

from __future__ import annotations

import argparse
import json
import xml.etree.ElementTree as ET
from pathlib import Path

LANG_ROOT = Path(__file__).resolve().parent.parent
CONCEPTS_DIR = LANG_ROOT / "media" / "concepts"
MANIFEST_PATH = CONCEPTS_DIR / "manifest.json"

# Palette constants
CARD = "#F8F5EC"
INK = "#24303C"
TEAL = "#2A7B7B"
TERRA = "#C85A32"
AMBER = "#E09F3E"
SAGE = "#6B8E6E"
SLATE = "#4A6FA5"
CREAM = "#FFFFFF"
SOFT_WARM = "#EFE9DA"
SOFT_TEAL = "#EBF3F2"
SOFT_GOLD = "#F6ECD5"
SOFT_SAGE = "#EBF3EC"
SOFT_BLUE = "#E8EFF7"
SOFT_NIGHT = "#DCE3EE"

IMAGE_EXT_PRIORITY = {".png": 1, ".webp": 2, ".jpg": 3, ".jpeg": 4, ".svg": 5}


def wrap_svg(body: str, circle_fill: str = SOFT_WARM) -> str:
    """Wrap clean SVG shapes in the standard 256x256 stationery card frame (zero text)."""
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">\n'
        f'  <rect width="256" height="256" rx="36" fill="{CARD}"/>\n'
        f'  <circle cx="128" cy="128" r="88" fill="{circle_fill}"/>\n'
        f"  {body.strip()}\n"
        "</svg>\n"
    )


def swatch_icon(fill: str, accent: str = CREAM, dark_rim: bool = False) -> str:
    """Clean paint-drop & palette swatch icon for color concepts."""
    rim = INK if not dark_rim else "#566370"
    return (
        f'<path d="M128 52 C156 96 176 122 176 150 A48 48 0 1 1 80 150 '
        f'C80 122 100 96 128 52 Z" fill="{fill}" stroke="{rim}" stroke-width="6" stroke-linejoin="round"/>'
        f'<path d="M108 144 A22 22 0 0 0 126 172" fill="none" stroke="{accent}" stroke-width="6" stroke-linecap="round" opacity="0.75"/>'
    )


def arrow_icon(d_path: str, color: str = TEAL, extra: str = "") -> str:
    """Clean directional arrow / trajectory icon."""
    return (
        f'{extra}'
        f'<path d="{d_path}" fill="none" stroke="{color}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'
    )


def face_icon(bg_skin: str, mouth_d: str, eye_style: str = "dot", extra: str = "") -> str:
    """Clean expressive portrait face icon."""
    eyes = (
        f'<circle cx="106" cy="120" r="6" fill="{INK}"/><circle cx="150" cy="120" r="6" fill="{INK}"/>'
        if eye_style == "dot"
        else f'<path d="M96 122 Q106 112 116 122 M140 122 Q150 112 160 122" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
    )
    return (
        f'<circle cx="128" cy="128" r="56" fill="{bg_skin}" stroke="{INK}" stroke-width="6"/>'
        f"{eyes}"
        f'<path d="{mouth_d}" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>'
        f"{extra}"
    )


# slug -> (circle_bg, inner_svg)
CONCEPT_SPECS: dict[str, tuple[str, str]] = {
    # --- Times, seasons, sky, weather ---
    "morning": (
        SOFT_GOLD,
        f'<path d="M52 164 H204" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>'
        f'<path d="M78 164 A50 50 0 0 1 178 164 Z" fill="{AMBER}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M128 74 V94 M84 94 L98 108 M172 94 L158 108 M60 132 H78 M178 132 H196" stroke="{TERRA}" stroke-width="6" stroke-linecap="round"/>'
    ),
    "today": (
        SOFT_TEAL,
        f'<rect x="64" y="62" width="128" height="132" rx="14" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="64" y="62" width="128" height="36" rx="12" fill="{TERRA}" stroke="{INK}" stroke-width="6"/>'
        f'<circle cx="128" cy="144" r="24" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M118 144 L126 152 L140 136" fill="none" stroke="{CREAM}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
    ),
    "daytime": (
        SOFT_GOLD,
        f'<circle cx="128" cy="128" r="38" fill="{AMBER}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M128 56 V76 M128 180 V200 M56 128 H76 M180 128 H200 M78 78 L92 92 M164 164 L178 178 M178 78 L164 92 M92 164 L78 178" stroke="{AMBER}" stroke-width="7" stroke-linecap="round"/>'
    ),
    "day": (
        SOFT_GOLD,
        f'<rect x="66" y="68" width="124" height="124" rx="14" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="66" y="68" width="124" height="32" rx="10" fill="{TEAL}" stroke="{INK}" stroke-width="6"/>'
        f'<circle cx="96" cy="130" r="8" fill="{INK}"/><circle cx="128" cy="130" r="8" fill="{AMBER}"/><circle cx="160" cy="130" r="8" fill="{INK}"/>'
        f'<circle cx="96" cy="162" r="8" fill="{INK}"/><circle cx="128" cy="162" r="8" fill="{INK}"/>'
    ),
    "time": (
        SOFT_WARM,
        f'<path d="M84 56 H172 M84 200 H172" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>'
        f'<path d="M92 62 C92 104 124 114 124 128 C124 142 92 152 92 194 H164 C164 152 132 142 132 128 C132 114 164 104 164 62 Z" fill="{CREAM}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<path d="M106 184 H150 L128 152 Z" fill="{AMBER}"/>'
    ),
    "summer": (
        SOFT_GOLD,
        f'<circle cx="128" cy="112" r="34" fill="{TERRA}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M52 174 Q82 156 112 174 T172 174 T204 174" fill="none" stroke="{TEAL}" stroke-width="8" stroke-linecap="round"/>'
        f'<path d="M68 194 Q98 178 128 194 T188 194" fill="none" stroke="{TEAL}" stroke-width="6" stroke-linecap="round"/>'
    ),
    "winter": (
        SOFT_BLUE,
        f'<path d="M128 54 V202 M64 91 L192 165 M192 91 L64 165" stroke="{SLATE}" stroke-width="7" stroke-linecap="round"/>'
        f'<path d="M114 70 L128 84 L142 70 M114 186 L128 172 L142 186 M76 112 L94 108 L88 90 M180 144 L162 148 L168 166" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
    ),
    "season": (
        SOFT_SAGE,
        f'<path d="M128 52 L176 116 H146 L186 168 H70 L110 116 H80 Z" fill="{SAGE}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<rect x="118" y="168" width="20" height="34" rx="4" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
        f'<circle cx="176" cy="78" r="14" fill="{AMBER}" stroke="{INK}" stroke-width="4"/>'
    ),
    "forest": (
        SOFT_SAGE,
        f'<polygon points="94,76 62,158 126,158" fill="{TEAL}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<polygon points="158,62 118,162 198,162" fill="{SAGE}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<rect x="86" y="158" width="16" height="32" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="150" y="162" width="16" height="30" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
    ),
    "mountain": (
        SOFT_SAGE,
        f'<polygon points="46,188 112,76 178,188" fill="{SAGE}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<polygon points="122,188 164,114 210,188" fill="{TEAL}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<polygon points="94,107 112,76 130,107 118,116 106,110" fill="{CREAM}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'
    ),
    "river": (
        SOFT_BLUE,
        f'<path d="M84 58 C124 88 76 122 128 148 C172 170 118 192 158 206" fill="none" stroke="{TEAL}" stroke-width="22" stroke-linecap="round"/>'
        f'<path d="M94 70 C122 92 92 118 128 140" fill="none" stroke="{CREAM}" stroke-width="5" stroke-linecap="round" opacity="0.7"/>'
    ),
    "tree": (
        SOFT_SAGE,
        f'<rect x="116" y="140" width="24" height="58" rx="6" fill="#9E6240" stroke="{INK}" stroke-width="6"/>'
        f'<circle cx="128" cy="104" r="48" fill="{SAGE}" stroke="{INK}" stroke-width="6"/>'
        f'<circle cx="98" cy="116" r="24" fill="{TEAL}" opacity="0.5"/>'
    ),
    "breeze": (
        SOFT_TEAL,
        f'<path d="M52 104 H168 C186 104 186 78 166 78 C154 78 148 86 148 94" fill="none" stroke="{TEAL}" stroke-width="8" stroke-linecap="round"/>'
        f'<path d="M44 134 H192 C210 134 210 162 188 162 C176 162 170 152 170 144" fill="none" stroke="{SLATE}" stroke-width="8" stroke-linecap="round"/>'
        f'<path d="M68 166 H144" fill="none" stroke="{SAGE}" stroke-width="7" stroke-linecap="round"/>'
    ),
    "ground": (
        SOFT_WARM,
        f'<path d="M48 166 H208" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>'
        f'<rect x="64" y="166" width="128" height="24" rx="6" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
        f'<circle cx="128" cy="100" r="28" fill="{SLATE}" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M128 134 V156 M116 146 L128 158 L140 146" fill="none" stroke="{TEAL}" stroke-width="6" stroke-linecap="round"/>'
    ),
    "ceiling": (
        SOFT_WARM,
        f'<path d="M48 86 H208" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>'
        f'<line x1="128" y1="86" x2="128" y2="124" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M98 148 A30 24 0 0 1 158 148 Z" fill="{AMBER}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M108 164 L100 184 M128 166 V188 M148 164 L156 184" stroke="{AMBER}" stroke-width="5" stroke-linecap="round"/>'
    ),

    # --- Places & architecture ---
    "shop": (
        SOFT_WARM,
        f'<rect x="64" y="96" width="128" height="102" rx="8" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<polygon points="54,96 70,64 186,64 202,96" fill="{TEAL}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<rect x="82" y="122" width="44" height="76" rx="4" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="138" y="122" width="40" height="44" rx="4" fill="{SOFT_GOLD}" stroke="{INK}" stroke-width="5"/>'
    ),
    "house": (
        SOFT_WARM,
        f'<polygon points="128,54 50,116 206,116" fill="{TERRA}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<rect x="68" y="116" width="120" height="82" rx="6" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="110" y="144" width="36" height="54" rx="4" fill="#9E6240" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="78" y="132" width="22" height="22" rx="3" fill="{SOFT_GOLD}" stroke="{INK}" stroke-width="4"/>'
    ),
    "wooden_house": (
        SOFT_WARM,
        f'<polygon points="128,56 54,114 202,114" fill="{SAGE}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<rect x="68" y="114" width="120" height="82" rx="6" fill="#D59B68" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M98 114 V196 M158 114 V196 M68 152 H188" stroke="{INK}" stroke-width="4" opacity="0.5"/>'
        f'<rect x="110" y="144" width="36" height="52" rx="4" fill="#8C5230" stroke="{INK}" stroke-width="5"/>'
    ),
    "city": (
        SOFT_BLUE,
        f'<rect x="56" y="106" width="44" height="90" rx="4" fill="{SLATE}" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="106" y="64" width="48" height="132" rx="4" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="160" y="92" width="40" height="104" rx="4" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="118" y="80" width="10" height="12" fill="{AMBER}"/><rect x="134" y="80" width="10" height="12" fill="{AMBER}"/>'
        f'<rect x="118" y="104" width="10" height="12" fill="{AMBER}"/><rect x="134" y="104" width="10" height="12" fill="{AMBER}"/>'
    ),
    "alley": (
        SOFT_WARM,
        f'<polygon points="56,64 108,96 108,186 56,198" fill="{TERRA}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
        f'<polygon points="200,64 148,96 148,186 200,198" fill="{SLATE}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
        f'<polygon points="108,186 148,186 184,206 72,206" fill="{SOFT_GOLD}" stroke="{INK}" stroke-width="4"/>'
        f'<circle cx="128" cy="116" r="10" fill="{AMBER}" stroke="{INK}" stroke-width="4"/>'
    ),
    "road": (
        SOFT_WARM,
        f'<polygon points="102,68 154,68 202,196 54,196" fill="#5A6673" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<line x1="128" y1="84" x2="128" y2="104" stroke="{CREAM}" stroke-width="6" stroke-linecap="round"/>'
        f'<line x1="128" y1="122" x2="128" y2="146" stroke="{CREAM}" stroke-width="6" stroke-linecap="round"/>'
        f'<line x1="128" y1="164" x2="128" y2="188" stroke="{CREAM}" stroke-width="6" stroke-linecap="round"/>'
    ),
    "kyoto": (
        SOFT_WARM,
        f'<path d="M58 84 Q128 102 198 84 L190 98 Q128 112 66 98 Z" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="76" y="116" width="104" height="12" rx="4" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="88" y="96" width="14" height="102" rx="4" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="154" y="96" width="14" height="102" rx="4" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
    ),
    "plaza": (
        SOFT_SAGE,
        f'<ellipse cx="128" cy="146" rx="78" ry="38" fill="#D5CEC0" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="116" y="92" width="24" height="46" rx="6" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M128 92 C110 74 92 84 96 98 M128 92 C146 74 164 84 160 98" fill="none" stroke="{SLATE}" stroke-width="5" stroke-linecap="round"/>'
    ),
    "neighborhood": (
        SOFT_SAGE,
        f'<polygon points="84,88 52,118 116,118" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="60" y="118" width="48" height="46" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
        f'<polygon points="168,94 138,122 198,122" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="146" y="122" width="44" height="42" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M46 182 H210" stroke="{SAGE}" stroke-width="8" stroke-linecap="round"/>'
    ),
    "corner": (
        SOFT_WARM,
        f'<path d="M68 188 V92 Q68 72 88 72 H188" fill="none" stroke="{INK}" stroke-width="14" stroke-linecap="round"/>'
        f'<path d="M68 188 V92 Q68 72 88 72 H188" fill="none" stroke="{AMBER}" stroke-width="6" stroke-linecap="round"/>'
        f'<circle cx="76" cy="80" r="12" fill="{TERRA}" stroke="{INK}" stroke-width="4"/>'
    ),
    "eaves": (
        SOFT_WARM,
        f'<polygon points="54,104 128,64 202,104" fill="{TERRA}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<rect x="68" y="104" width="120" height="90" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M48 118 Q128 134 208 118" fill="none" stroke="{TEAL}" stroke-width="8" stroke-linecap="round"/>'
    ),
    "platform": (
        SOFT_TEAL,
        f'<rect x="46" y="152" width="164" height="32" rx="6" fill="#C9CDD2" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="58" y="156" width="140" height="8" rx="3" fill="{AMBER}"/>'
        f'<rect x="116" y="82" width="60" height="36" rx="6" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
        f'<line x1="146" y1="118" x2="146" y2="152" stroke="{INK}" stroke-width="6"/>'
    ),
    "tracks": (
        SOFT_WARM,
        f'<path d="M62 184 H194 M72 152 H184 M82 122 H174 M90 96 H166" stroke="#9E6240" stroke-width="7" stroke-linecap="round"/>'
        f'<line x1="88" y1="74" x2="62" y2="196" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>'
        f'<line x1="168" y1="74" x2="194" y2="196" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>'
    ),
    "tunnel": (
        SOFT_NIGHT,
        f'<rect x="52" y="74" width="152" height="122" rx="14" fill="{SAGE}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M84 196 V126 A44 44 0 0 1 172 126 V196 Z" fill="{INK}"/>'
        f'<path d="M110 196 L124 146 M146 196 L132 146" stroke="{AMBER}" stroke-width="4" stroke-linecap="round"/>'
    ),
    "train_car": (
        SOFT_TEAL,
        f'<rect x="48" y="90" width="160" height="80" rx="16" fill="{TEAL}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="48" y="138" width="160" height="14" fill="{AMBER}"/>'
        f'<rect x="66" y="106" width="32" height="26" rx="4" fill="{CREAM}" stroke="{INK}" stroke-width="4"/>'
        f'<rect x="112" y="106" width="32" height="26" rx="4" fill="{CREAM}" stroke="{INK}" stroke-width="4"/>'
        f'<rect x="158" y="106" width="32" height="26" rx="4" fill="{CREAM}" stroke="{INK}" stroke-width="4"/>'
        f'<circle cx="84" cy="176" r="10" fill="{INK}"/><circle cx="172" cy="176" r="10" fill="{INK}"/>'
    ),
    "train_interior": (
        SOFT_WARM,
        f'<rect x="52" y="68" width="152" height="120" rx="14" fill="{SOFT_TEAL}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="74" y="84" width="108" height="44" rx="6" fill="{SOFT_BLUE}" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="64" y="148" width="128" height="24" rx="6" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
        f'<circle cx="102" cy="84" r="6" fill="{AMBER}"/><circle cx="154" cy="84" r="6" fill="{AMBER}"/>'
    ),
    "seat": (
        SOFT_WARM,
        f'<rect x="80" y="64" width="96" height="72" rx="12" fill="{SLATE}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="72" y="132" width="112" height="26" rx="8" fill="{TEAL}" stroke="{INK}" stroke-width="6"/>'
        f'<line x1="90" y1="158" x2="90" y2="196" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>'
        f'<line x1="166" y1="158" x2="166" y2="196" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>'
    ),
    "counter": (
        SOFT_WARM,
        f'<rect x="44" y="128" width="168" height="22" rx="6" fill="#C97A4B" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="56" y="150" width="144" height="46" rx="4" fill="#9E6240" stroke="{INK}" stroke-width="5"/>'
        f'<circle cx="104" cy="180" r="16" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'
        f'<circle cx="156" cy="180" r="16" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'
    ),
    "shelf": (
        SOFT_WARM,
        f'<line x1="56" y1="106" x2="200" y2="106" stroke="#9E6240" stroke-width="10" stroke-linecap="round"/>'
        f'<line x1="56" y1="164" x2="200" y2="164" stroke="#9E6240" stroke-width="10" stroke-linecap="round"/>'
        f'<rect x="76" y="72" width="32" height="30" rx="6" fill="{AMBER}" stroke="{INK}" stroke-width="4"/>'
        f'<rect x="132" y="76" width="38" height="26" rx="10" fill="{TERRA}" stroke="{INK}" stroke-width="4"/>'
        f'<rect x="94" y="132" width="42" height="28" rx="6" fill="{TEAL}" stroke="{INK}" stroke-width="4"/>'
    ),
    "menu": (
        SOFT_GOLD,
        f'<rect x="68" y="58" width="120" height="142" rx="10" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="68" y="58" width="22" height="142" rx="6" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M108 94 H168 M108 122 H168 M108 150 H150 M108 176 H162" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>'
    ),

    # --- People & animals ---
    "person": (
        SOFT_TEAL,
        f'<circle cx="128" cy="88" r="28" fill="#F2D7B6" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M74 190 C74 146 182 146 182 190 Z" fill="{TEAL}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
    ),
    "we": (
        SOFT_TEAL,
        f'<circle cx="98" cy="96" r="22" fill="#F2D7B6" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M60 184 C60 148 136 148 136 184 Z" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'
        f'<circle cx="158" cy="96" r="22" fill="#F2D7B6" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M120 184 C120 148 196 148 196 184 Z" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
    ),
    "friend": (
        SOFT_GOLD,
        f'<circle cx="96" cy="92" r="22" fill="#F2D7B6" stroke="{INK}" stroke-width="5"/>'
        f'<circle cx="160" cy="92" r="22" fill="#F2D7B6" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M64 182 C64 146 128 146 128 182" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M128 182 C128 146 192 146 192 182" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'
    ),
    "shopkeeper": (
        SOFT_WARM,
        f'<circle cx="128" cy="94" r="26" fill="#F2D7B6" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M98 78 C98 54 158 54 158 78 Z" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M76 190 C76 148 180 148 180 190 Z" fill="{TERRA}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="104" y="148" width="48" height="42" rx="6" fill="{CREAM}" stroke="{INK}" stroke-width="4"/>'
    ),
    "student": (
        SOFT_BLUE,
        f'<circle cx="128" cy="98" r="24" fill="#F2D7B6" stroke="{INK}" stroke-width="6"/>'
        f'<polygon points="74,76 128,54 182,76 128,94" fill="{INK}"/>'
        f'<path d="M78 190 C78 148 178 148 178 190 Z" fill="{SLATE}" stroke="{INK}" stroke-width="6"/>'
    ),
    "passenger": (
        SOFT_TEAL,
        f'<circle cx="128" cy="86" r="24" fill="#F2D7B6" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M76 186 C76 146 180 146 180 186 Z" fill="{TEAL}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="150" y="138" width="38" height="48" rx="6" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'
    ),
    "station_staff": (
        SOFT_BLUE,
        f'<circle cx="128" cy="98" r="24" fill="#F2D7B6" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M96 76 H160 L154 60 H102 Z" fill="{SLATE}" stroke="{INK}" stroke-width="5"/>'
        f'<rect x="92" y="76" width="72" height="10" rx="4" fill="{INK}"/>'
        f'<path d="M78 190 C78 148 178 148 178 190 Z" fill="{SLATE}" stroke="{INK}" stroke-width="6"/>'
    ),
    "brother_younger": (
        SOFT_SAGE,
        f'<circle cx="128" cy="96" r="24" fill="#F2D7B6" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M100 84 Q128 62 156 84" fill="{INK}"/>'
        f'<path d="M84 188 C84 150 172 150 172 188 Z" fill="{SAGE}" stroke="{INK}" stroke-width="6"/>'
        f'<circle cx="128" cy="70" r="10" fill="{TERRA}" stroke="{INK}" stroke-width="4"/>'
    ),
    "cat_count": (
        SOFT_GOLD,
        f'<circle cx="128" cy="136" r="40" fill="{INK}"/>'
        f'<polygon points="94,112 96,72 120,100" fill="{INK}"/>'
        f'<polygon points="162,112 160,72 136,100" fill="{INK}"/>'
        f'<circle cx="114" cy="132" r="7" fill="{AMBER}"/><circle cx="142" cy="132" r="7" fill="{AMBER}"/>'
    ),

    # --- Food, drink, culinary ---
    "milk": (
        SOFT_BLUE,
        f'<polygon points="88,78 168,78 160,194 96,194" fill="{CREAM}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<polygon points="92,116 164,116 159,190 97,190" fill="#FDFBF7"/>'
        f'<ellipse cx="128" cy="78" rx="40" ry="9" fill="{SOFT_BLUE}" stroke="{INK}" stroke-width="5"/>'
    ),
    "butter": (
        SOFT_GOLD,
        f'<ellipse cx="128" cy="164" rx="76" ry="22" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<polygon points="86,120 156,110 170,150 100,162" fill="{AMBER}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
        f'<polygon points="74,132 100,124 114,158 88,166" fill="#F4C97A" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
    ),
    "apple": (
        SOFT_WARM,
        f'<path d="M128 96 C96 86 68 112 74 150 C80 186 112 198 128 190 C144 198 176 186 182 150 C188 112 160 86 128 96 Z" fill="{TERRA}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M128 96 C128 74 142 64 148 58" fill="none" stroke="#6E4730" stroke-width="6" stroke-linecap="round"/>'
        f'<path d="M132 76 C150 64 166 76 154 90 C142 94 132 86 132 76 Z" fill="{SAGE}" stroke="{INK}" stroke-width="4"/>'
    ),
    "onion": (
        SOFT_GOLD,
        f'<path d="M128 60 C138 88 180 108 180 148 C180 180 156 196 128 196 C100 196 76 180 76 148 C76 108 118 88 128 60 Z" fill="#D98B48" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M128 84 C146 114 146 172 128 194 M128 84 C110 114 110 172 128 194" fill="none" stroke="{INK}" stroke-width="3" opacity="0.45"/>'
    ),
    "vegetables": (
        SOFT_SAGE,
        f'<path d="M90 100 L122 184 L150 100 Z" fill="{TERRA}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<path d="M106 96 C98 70 116 64 120 92 C126 64 144 70 134 96" fill="{SAGE}" stroke="{INK}" stroke-width="4"/>'
        f'<circle cx="164" cy="148" r="24" fill="{SAGE}" stroke="{INK}" stroke-width="5"/>'
    ),
    "pot": (
        SOFT_WARM,
        f'<rect x="64" y="106" width="128" height="76" rx="14" fill="{SLATE}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M44 122 H64 M192 122 H212" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>'
        f'<path d="M102 82 C96 68 110 60 104 48 M142 82 C136 68 150 60 144 48" fill="none" stroke="#9BB5B3" stroke-width="5" stroke-linecap="round"/>'
    ),
    "dish": (
        SOFT_WARM,
        f'<ellipse cx="128" cy="154" rx="78" ry="26" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M76 148 C88 112 168 112 180 148 Z" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M108 94 C102 82 114 74 108 64 M144 94 C138 82 150 74 144 64" fill="none" stroke="#9BB5B3" stroke-width="5" stroke-linecap="round"/>'
    ),
    "flavor": (
        SOFT_GOLD,
        f'<path d="M128 192 C88 180 80 136 106 106 C128 82 154 78 164 62 C176 92 178 148 128 192 Z" fill="{AMBER}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<circle cx="92" cy="86" r="8" fill="{TERRA}"/><circle cx="174" cy="156" r="8" fill="{TEAL}"/>'
    ),
    "aroma": (
        SOFT_TEAL,
        f'<path d="M88 186 C70 156 108 134 90 104 C78 82 104 66 104 66" fill="none" stroke="{TEAL}" stroke-width="7" stroke-linecap="round"/>'
        f'<path d="M128 190 C110 154 148 130 130 98 C118 76 144 58 144 58" fill="none" stroke="{AMBER}" stroke-width="7" stroke-linecap="round"/>'
        f'<path d="M168 184 C150 154 186 132 168 104 C158 84 180 68 180 68" fill="none" stroke="{SAGE}" stroke-width="7" stroke-linecap="round"/>'
    ),
    "second_helping": (
        SOFT_GOLD,
        f'<path d="M72 134 H184 L172 174 H84 Z" fill="{TEAL}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<path d="M84 134 A44 26 0 0 1 172 134 Z" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M128 66 V98 M114 80 L128 66 L142 80" fill="none" stroke="{TERRA}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
    ),
    "bite": (
        SOFT_GOLD,
        f'<path d="M128 62 L144 108 C126 112 118 126 124 140 C130 152 146 154 156 144 L182 168 C154 196 102 194 76 164 C54 136 62 84 128 62 Z" fill="{AMBER}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
    ),
    "recipe": (
        SOFT_WARM,
        f'<rect x="74" y="58" width="108" height="140" rx="10" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="100" y="48" width="56" height="20" rx="6" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'
        f'<circle cx="94" cy="100" r="5" fill="{TERRA}"/><path d="M108 100 H164" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
        f'<circle cx="94" cy="132" r="5" fill="{TEAL}"/><path d="M108 132 H164" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
        f'<circle cx="94" cy="164" r="5" fill="{AMBER}"/><path d="M108 164 H154" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
    ),

    # --- Objects, body, senses ---
    "eye": (
        SOFT_TEAL,
        f'<path d="M52 128 Q128 68 204 128 Q128 188 52 128 Z" fill="{CREAM}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<circle cx="128" cy="128" r="28" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'
        f'<circle cx="128" cy="128" r="12" fill="{INK}"/>'
        f'<circle cx="136" cy="118" r="5" fill="{CREAM}"/>'
    ),
    "face": (SOFT_GOLD, face_icon("#F4D6B8", "M108 152 Q128 168 148 152")),
    "body": (
        SOFT_TEAL,
        f'<circle cx="128" cy="70" r="18" fill="#F2D7B6" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M104 96 H152 L162 144 L144 148 L144 198 H112 L112 148 L94 144 Z" fill="{TEAL}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
    ),
    "voice": (
        SOFT_TEAL,
        f'<circle cx="90" cy="128" r="24" fill="#F2D7B6" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M134 106 Q154 128 134 150 M154 90 Q184 128 154 166 M174 74 Q212 128 174 182" fill="none" stroke="{TEAL}" stroke-width="7" stroke-linecap="round"/>'
    ),
    "sound": (
        SOFT_BLUE,
        f'<circle cx="102" cy="158" r="20" fill="{SLATE}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M122 158 V74 L180 62 V142" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
        f'<circle cx="160" cy="144" r="20" fill="{SLATE}" stroke="{INK}" stroke-width="6"/>'
    ),
    "bell": (
        SOFT_GOLD,
        f'<path d="M128 62 C92 62 78 92 78 136 L64 164 H192 L178 136 C178 92 164 62 128 62 Z" fill="{AMBER}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<circle cx="128" cy="176" r="14" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
    ),
    "glass": (
        SOFT_BLUE,
        f'<rect x="74" y="64" width="108" height="128" rx="10" fill="#D9ECED" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M92 146 L146 84 M118 164 L164 110" stroke="{CREAM}" stroke-width="7" stroke-linecap="round"/>'
    ),
    "pocket": (
        SOFT_BLUE,
        f'<path d="M74 76 H182 V146 C182 178 128 198 128 198 C128 198 74 178 74 146 Z" fill="{SLATE}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<path d="M88 94 H168" stroke="{AMBER}" stroke-width="5" stroke-dasharray="8 6"/>'
    ),
    "collar": (
        SOFT_BLUE,
        f'<path d="M74 80 H182 L194 184 H62 Z" fill="{SLATE}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<polygon points="90,80 128,136 108,150 76,108" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'
        f'<polygon points="166,80 128,136 148,150 180,108" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'
    ),
    "uniform": (
        SOFT_BLUE,
        f'<path d="M84 68 L128 84 L172 68 L194 112 L170 122 L172 192 H84 L86 122 L62 112 Z" fill="{SLATE}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<line x1="128" y1="84" x2="128" y2="192" stroke="{INK}" stroke-width="5"/>'
        f'<circle cx="118" cy="122" r="4" fill="{AMBER}"/><circle cx="118" cy="150" r="4" fill="{AMBER}"/>'
    ),
    "clock_hand": (
        SOFT_GOLD,
        f'<circle cx="128" cy="128" r="68" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M128 128 V76 M128 128 L168 148" stroke="{TERRA}" stroke-width="8" stroke-linecap="round"/>'
        f'<circle cx="128" cy="128" r="9" fill="{INK}"/>'
    ),
    "light_glow": (
        SOFT_GOLD,
        f'<path d="M96 108 A36 36 0 1 1 160 108 C160 128 146 138 146 156 H110 C110 138 96 128 96 108 Z" fill="{AMBER}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="112" y="156" width="32" height="22" rx="6" fill="#C9CDD2" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M128 44 V60 M68 74 L82 86 M188 74 L174 86" stroke="{AMBER}" stroke-width="6" stroke-linecap="round"/>'
    ),
    "name_tag": (
        SOFT_WARM,
        f'<rect x="56" y="84" width="144" height="88" rx="12" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<circle cx="94" cy="128" r="18" fill="{TEAL}" stroke="{INK}" stroke-width="4"/>'
        f'<path d="M124 114 H180 M124 138 H168" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>'
    ),
    "fatigue": (
        SOFT_NIGHT,
        f'<circle cx="128" cy="136" r="52" fill="{SLATE}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M104 128 Q112 136 120 128 M136 128 Q144 136 152 128" fill="none" stroke="{CREAM}" stroke-width="5" stroke-linecap="round"/>'
        f'<path d="M112 158 Q128 148 144 158" fill="none" stroke="{CREAM}" stroke-width="5" stroke-linecap="round"/>'
        f'<path d="M164 68 H186 L166 90 H188" fill="none" stroke="{AMBER}" stroke-width="5" stroke-linecap="round"/>'
    ),
    "sleepy": (
        SOFT_NIGHT,
        face_icon("#F2D7B6", "M118 156 Q128 148 138 156", "closed")
        + f'<path d="M162 66 H184 L164 88 H186" fill="none" stroke="{SLATE}" stroke-width="6" stroke-linecap="round"/>'
    ),

    # --- Colors ---
    "color_white": (SOFT_TEAL, swatch_icon("#FFFFFF", "#D5CEC0")),
    "color_black": (SOFT_WARM, swatch_icon("#262B33", "#7F8A96", dark_rim=True)),
    "color_blue": (SOFT_BLUE, swatch_icon(SLATE)),
    "color_yellow": (SOFT_GOLD, swatch_icon("#F4C44E")),
    "color_brown": (SOFT_WARM, swatch_icon("#8C5230")),
    "color_gold": (SOFT_GOLD, f'<polygon points="128,56 146,104 198,104 156,134 172,184 128,154 84,184 100,134 58,104 110,104" fill="{AMBER}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'),
    "color_silver": (SOFT_NIGHT, f'<polygon points="128,58 176,128 128,198 80,128" fill="#C9CDD2" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/><line x1="128" y1="58" x2="128" y2="198" stroke="{CREAM}" stroke-width="4"/>'),

    # --- Size, quality, temperature, temperature/sensation adjectives ---
    "small": (
        SOFT_WARM,
        f'<rect x="100" y="100" width="56" height="56" rx="12" fill="{TEAL}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M62 62 L88 88 M194 194 L168 168 M78 88 H88 V78 M178 168 H168 V178" fill="none" stroke="{TERRA}" stroke-width="6" stroke-linecap="round"/>'
    ),
    "big": (
        SOFT_GOLD,
        f'<rect x="64" y="64" width="128" height="128" rx="16" fill="{AMBER}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M96 96 L78 78 M160 160 L178 178" stroke="{CREAM}" stroke-width="6" stroke-linecap="round"/>'
    ),
    "cold_touch": (
        SOFT_BLUE,
        f'<rect x="86" y="76" width="84" height="104" rx="16" fill="#CBE6F5" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M104 110 L148 148 M148 110 L104 148" stroke="{SLATE}" stroke-width="6" stroke-linecap="round"/>'
    ),
    "cold_weather": (
        SOFT_BLUE,
        f'<rect x="112" y="54" width="32" height="114" rx="16" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<circle cx="128" cy="176" r="24" fill="{SLATE}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="122" y="114" width="12" height="62" fill="{SLATE}"/>'
    ),
    "cool": (
        SOFT_TEAL,
        f'<path d="M64 110 Q96 86 128 110 T192 110" fill="none" stroke="{TEAL}" stroke-width="7" stroke-linecap="round"/>'
        f'<path d="M64 148 Q96 124 128 148 T192 148" fill="none" stroke="{SLATE}" stroke-width="7" stroke-linecap="round"/>'
    ),
    "hot_touch": (
        SOFT_WARM,
        f'<path d="M128 56 C158 96 176 124 176 154 A48 48 0 1 1 80 154 C80 124 104 100 128 56 Z" fill="{TERRA}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M128 106 C142 128 150 144 150 160 A22 22 0 1 1 106 160 C106 144 114 128 128 106 Z" fill="{AMBER}"/>'
    ),
    "warm": (
        SOFT_GOLD,
        f'<circle cx="128" cy="128" r="46" fill="{AMBER}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M98 118 Q128 90 158 118" fill="none" stroke="{CREAM}" stroke-width="6" stroke-linecap="round"/>'
    ),
    "lukewarm": (
        SOFT_GOLD,
        f'<path d="M74 114 H182 L170 182 H86 Z" fill="{AMBER}" opacity="0.65" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<path d="M116 90 Q128 74 140 90" fill="none" stroke="{TEAL}" stroke-width="5" stroke-linecap="round"/>'
    ),
    "sweet": (
        SOFT_WARM,
        f'<path d="M78 148 H178 L168 188 H88 Z" fill="{AMBER}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<path d="M74 148 C74 110 182 110 182 148 Z" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<circle cx="128" cy="96" r="16" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'
    ),
    "spicy": (
        SOFT_WARM,
        f'<path d="M158 76 C158 134 118 184 74 188 C94 156 108 114 128 84 Z" fill="{TERRA}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<path d="M150 78 C154 62 170 58 176 66" fill="none" stroke="{SAGE}" stroke-width="6" stroke-linecap="round"/>'
    ),
    "bright": (
        SOFT_GOLD,
        f'<circle cx="128" cy="128" r="34" fill="#F4C44E" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M128 52 V76 M128 180 V204 M52 128 H76 M180 128 H204 M74 74 L92 92 M164 164 L182 182 M182 74 L164 92 M92 164 L74 182" stroke="{AMBER}" stroke-width="7" stroke-linecap="round"/>'
    ),
    "dark": (
        SOFT_NIGHT,
        f'<circle cx="128" cy="128" r="56" fill="#222D3D" stroke="{INK}" stroke-width="6"/>'
        f'<circle cx="144" cy="112" r="10" fill="{AMBER}"/>'
    ),
    "faint": (
        SOFT_GOLD,
        f'<circle cx="128" cy="128" r="54" fill="{AMBER}" opacity="0.28"/>'
        f'<circle cx="128" cy="128" r="34" fill="{AMBER}" opacity="0.55"/>'
        f'<circle cx="128" cy="128" r="16" fill="{CREAM}" stroke="{INK}" stroke-width="4"/>'
    ),
    "old": (
        SOFT_WARM,
        f'<rect x="78" y="64" width="100" height="128" rx="10" fill="#DFD1B5" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M98 98 H158 M98 128 H148 M98 158 H140" stroke="#8C5230" stroke-width="6" stroke-linecap="round"/>'
    ),
    "thick": (
        SOFT_WARM,
        f'<rect x="64" y="88" width="128" height="80" rx="10" fill="{TERRA}" stroke="{INK}" stroke-width="6"/>'
        f'<line x1="76" y1="114" x2="180" y2="114" stroke="{CREAM}" stroke-width="5"/>'
        f'<line x1="76" y1="142" x2="180" y2="142" stroke="{CREAM}" stroke-width="5"/>'
    ),
    "narrow": (
        SOFT_TEAL,
        f'<rect x="114" y="62" width="28" height="132" rx="10" fill="{TEAL}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M62 128 H94 M194 128 H162" stroke="{TERRA}" stroke-width="6" stroke-linecap="round"/>'
    ),
    "heavy": (
        SOFT_NIGHT,
        f'<path d="M74 184 L88 106 H168 L182 184 Z" fill="{SLATE}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<path d="M108 106 A20 20 0 0 1 148 106" fill="none" stroke="{INK}" stroke-width="7"/>'
    ),
    "lightweight": (
        SOFT_TEAL,
        f'<path d="M74 174 C86 116 124 76 184 74 C168 128 134 164 74 174 Z" fill="{TEAL}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
        f'<line x1="70" y1="178" x2="158" y2="96" stroke="{CREAM}" stroke-width="4" stroke-linecap="round"/>'
    ),
    "deep_flavor": (
        SOFT_WARM,
        f'<circle cx="128" cy="128" r="56" fill="{TERRA}" stroke="{INK}" stroke-width="6"/>'
        f'<circle cx="128" cy="128" r="36" fill="#9E4222"/>'
        f'<circle cx="128" cy="128" r="16" fill="{AMBER}"/>'
    ),
    "rich_thick": (
        SOFT_GOLD,
        f'<path d="M68 138 H188 C184 176 160 192 128 192 C96 192 72 176 68 138 Z" fill="#6E4730" stroke="{INK}" stroke-width="6"/>'
        f'<ellipse cx="128" cy="138" rx="60" ry="16" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'
    ),
    "mellow": (
        SOFT_GOLD,
        f'<path d="M60 132 C84 96 112 96 128 132 C144 168 172 168 196 132" fill="none" stroke="{AMBER}" stroke-width="14" stroke-linecap="round"/>'
    ),
    "good": (
        SOFT_SAGE,
        f'<path d="M78 134 H102 V186 H78 Z" fill="{SLATE}" stroke="{INK}" stroke-width="5"/>'
        f'<path d="M102 122 L124 72 C136 72 138 90 132 108 H172 C182 108 184 126 176 136 L168 176 C166 184 156 186 144 186 H102 Z" fill="{AMBER}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
    ),
    "round": (SOFT_TEAL, f'<circle cx="128" cy="128" r="54" fill="{TEAL}" stroke="{INK}" stroke-width="6"/>'),
    "short": (
        SOFT_WARM,
        f'<line x1="88" y1="128" x2="168" y2="128" stroke="{TERRA}" stroke-width="12" stroke-linecap="round"/>'
        f'<line x1="88" y1="104" x2="88" y2="152" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>'
        f'<line x1="168" y1="104" x2="168" y2="152" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>'
    ),
    "quiet": (
        SOFT_TEAL,
        f'<circle cx="128" cy="128" r="52" fill="{SOFT_BLUE}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="120" y="96" width="16" height="64" rx="8" fill="{TERRA}" stroke="{INK}" stroke-width="4"/>'
        f'<path d="M98 148 Q128 158 158 148" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
    ),
    "gentle": (
        SOFT_SAGE,
        f'<path d="M128 184 C128 184 70 144 70 104 C70 82 90 68 108 74 C120 78 128 92 128 92 C128 92 136 78 148 74 C166 68 186 82 186 104 C186 144 128 184 128 184 Z" fill="{TERRA}" stroke="{INK}" stroke-width="6"/>'
    ),
    "neat": (
        SOFT_TEAL,
        f'<path d="M128 58 L142 110 L194 124 L142 138 L128 190 L114 138 L62 124 L114 110 Z" fill="{AMBER}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
    ),
    "polite": (
        SOFT_TEAL,
        face_icon("#F2D7B6", "M112 150 Q128 162 144 150")
        + f'<path d="M92 186 C92 168 164 168 164 186" fill="none" stroke="{TEAL}" stroke-width="8" stroke-linecap="round"/>'
    ),
    "early": (
        SOFT_GOLD,
        f'<circle cx="128" cy="128" r="56" fill="{CREAM}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M128 128 V86 M128 128 L104 104" stroke="{TEAL}" stroke-width="7" stroke-linecap="round"/>'
        f'<circle cx="128" cy="128" r="6" fill="{INK}"/>'
    ),
    "ordinary": (
        SOFT_WARM,
        f'<rect x="78" y="78" width="100" height="100" rx="14" fill="#D5CEC0" stroke="{INK}" stroke-width="6"/>'
        f'<circle cx="128" cy="128" r="18" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
    ),
    "important": (
        SOFT_GOLD,
        f'<circle cx="128" cy="128" r="56" fill="{TERRA}" stroke="{INK}" stroke-width="6"/>'
        f'<rect x="120" y="88" width="16" height="48" rx="8" fill="{CREAM}"/>'
        f'<circle cx="128" cy="158" r="9" fill="{CREAM}"/>'
    ),
    "safe_ok": (
        SOFT_SAGE,
        f'<circle cx="128" cy="128" r="56" fill="{SAGE}" stroke="{INK}" stroke-width="6"/>'
        f'<path d="M98 128 L120 150 L162 104" fill="none" stroke="{CREAM}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'
    ),
    "weak_at": (
        SOFT_WARM,
        face_icon("#F2D7B6", "M108 158 Q128 144 148 158")
        + f'<path d="M168 78 C176 92 176 106 168 108 C160 106 160 92 168 78 Z" fill="{SLATE}" stroke="{INK}" stroke-width="4"/>'
    ),

    # --- Spatial & directional nouns / prepositions ---
    "top": (SOFT_TEAL, arrow_icon("M128 164 V86 M98 114 L128 84 L158 114", TEAL, f'<rect x="76" y="168" width="104" height="16" rx="6" fill="{INK}"/>')),
    "inside": (SOFT_WARM, f'<rect x="66" y="72" width="124" height="112" rx="14" fill="none" stroke="{INK}" stroke-width="6"/><circle cx="128" cy="128" r="24" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'),
    "outside": (SOFT_TEAL, f'<rect x="64" y="82" width="84" height="92" rx="10" fill="#D5CEC0" stroke="{INK}" stroke-width="6"/><circle cx="178" cy="128" r="20" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'),
    "front": (SOFT_TEAL, f'<circle cx="152" cy="128" r="26" fill="{AMBER}" stroke="{INK}" stroke-width="6"/><circle cx="102" cy="128" r="22" fill="{INK}" opacity="0.28"/>'),
    "back_behind": (SOFT_WARM, f'<circle cx="104" cy="128" r="24" fill="{SLATE}" stroke="{INK}" stroke-width="6"/><circle cx="152" cy="128" r="26" fill="{INK}" opacity="0.25"/>'),
    "deep_inside": (SOFT_WARM, f'<path d="M64 72 H192 V184 H64" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/><circle cx="164" cy="128" r="20" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'),
    "beside": (SOFT_TEAL, f'<rect x="70" y="96" width="52" height="64" rx="8" fill="{SLATE}" stroke="{INK}" stroke-width="5"/><rect x="134" y="96" width="52" height="64" rx="8" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'),
    "other_side": (SOFT_WARM, f'<line x1="128" y1="62" x2="128" y2="194" stroke="{INK}" stroke-width="6" stroke-dasharray="10 8"/><circle cx="174" cy="128" r="24" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'),
    "far": (SOFT_BLUE, f'<circle cx="80" cy="158" r="14" fill="{TEAL}" stroke="{INK}" stroke-width="4"/><path d="M104 146 Q138 124 166 102" stroke="{INK}" stroke-width="5" stroke-dasharray="6 6"/><circle cx="182" cy="90" r="10" fill="{TERRA}" stroke="{INK}" stroke-width="4"/>'),
    "nearby": (SOFT_TEAL, f'<circle cx="106" cy="128" r="22" fill="{TEAL}" stroke="{INK}" stroke-width="5"/><circle cx="154" cy="128" r="22" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'),
    "underfoot": (SOFT_WARM, f'<path d="M64 180 H192" stroke="{INK}" stroke-width="7" stroke-linecap="round"/><rect x="92" y="132" width="44" height="22" rx="8" fill="{SLATE}" stroke="{INK}" stroke-width="5"/><circle cx="128" cy="180" r="10" fill="{AMBER}"/>'),
    "after": (SOFT_WARM, arrow_icon("M72 128 H178 M148 98 L178 128 L148 158", SLATE)),
    "next": (SOFT_TEAL, f'<circle cx="82" cy="128" r="20" fill="#D5CEC0" stroke="{INK}" stroke-width="5"/><path d="M114 128 H144" stroke="{TEAL}" stroke-width="6"/><circle cx="176" cy="128" r="22" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'),
    "interval": (SOFT_WARM, f'<line x1="68" y1="88" x2="68" y2="168" stroke="{INK}" stroke-width="7" stroke-linecap="round"/><line x1="188" y1="88" x2="188" y2="168" stroke="{INK}" stroke-width="7" stroke-linecap="round"/><path d="M78 128 H178" stroke="{AMBER}" stroke-width="10"/>'),
    "terminus": (SOFT_GOLD, f'<rect x="78" y="64" width="12" height="132" rx="4" fill="{INK}"/><path d="M90 68 H184 L164 98 L184 126 H90 Z" fill="{TERRA}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'),

    # --- Verbs & actions (story + core) ---
    "walk": (SOFT_SAGE, f'<ellipse cx="102" cy="112" rx="16" ry="28" transform="rotate(-15 102 112)" fill="{TEAL}" stroke="{INK}" stroke-width="5"/><ellipse cx="156" cy="148" rx="16" ry="28" transform="rotate(-15 156 148)" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'),
    "run": (SOFT_GOLD, arrow_icon("M62 128 H186 M156 96 L188 128 L156 160", TERRA, f'<path d="M62 96 H112 M52 160 H102" stroke="{AMBER}" stroke-width="6" stroke-linecap="round"/>')),
    "sit": (SOFT_WARM, f'<path d="M96 76 V142 H164 V186" fill="none" stroke="{TEAL}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><circle cx="96" cy="64" r="14" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'),
    "stand": (SOFT_TEAL, arrow_icon("M128 184 V78 M98 106 L128 74 L158 106", TEAL)),
    "arrive": (SOFT_SAGE, f'<path d="M64 128 H152 M126 102 L154 128 L126 154" fill="none" stroke="{TEAL}" stroke-width="8" stroke-linecap="round"/><circle cx="182" cy="128" r="18" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'),
    "go": (SOFT_TEAL, arrow_icon("M64 128 H190 M154 92 L190 128 L154 164", TEAL)),
    "come": (SOFT_SAGE, arrow_icon("M192 128 H66 M102 92 L66 128 L102 164", SAGE)),
    "return": (SOFT_TEAL, arrow_icon("M84 96 H162 A34 34 0 0 1 162 164 H80 M106 138 L78 164 L106 190", TEAL)),
    "bring": (SOFT_GOLD, f'<rect x="92" y="102" width="72" height="62" rx="10" fill="{AMBER}" stroke="{INK}" stroke-width="6"/><path d="M180 76 L138 118 M138 96 V118 H160" fill="none" stroke="{TEAL}" stroke-width="7" stroke-linecap="round"/>'),
    "ride": (SOFT_TEAL, f'<rect x="64" y="96" width="128" height="66" rx="12" fill="{TEAL}" stroke="{INK}" stroke-width="6"/><path d="M128 56 V88 M112 72 L128 88 L144 72" fill="none" stroke="{AMBER}" stroke-width="7" stroke-linecap="round"/>'),
    "disembark": (SOFT_WARM, f'<rect x="64" y="84" width="66" height="82" rx="10" fill="{SLATE}" stroke="{INK}" stroke-width="6"/><path d="M136 128 H196 M172 104 L196 128 L172 152" fill="none" stroke="{TERRA}" stroke-width="8" stroke-linecap="round"/>'),
    "climb": (SOFT_GOLD, arrow_icon("M72 178 L184 74 M142 74 H184 V116", TERRA)),
    "pass_through": (SOFT_TEAL, f'<rect x="116" y="70" width="24" height="116" rx="6" fill="#D5CEC0" stroke="{INK}" stroke-width="5"/><path d="M56 128 H200 M170 100 L200 128 L170 156" fill="none" stroke="{TEAL}" stroke-width="8" stroke-linecap="round"/>'),
    "eat": (SOFT_GOLD, f'<ellipse cx="128" cy="144" rx="58" ry="38" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><path d="M90 70 L114 148 M166 70 L142 148" stroke="{TERRA}" stroke-width="7" stroke-linecap="round"/>'),
    "bake": (SOFT_WARM, f'<rect x="68" y="78" width="120" height="104" rx="12" fill="{TERRA}" stroke="{INK}" stroke-width="6"/><rect x="86" y="102" width="84" height="58" rx="6" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'),
    "steam_rice": (SOFT_TEAL, f'<path d="M72 138 H184 C180 176 154 190 128 190 C102 190 76 176 72 138 Z" fill="{TEAL}" stroke="{INK}" stroke-width="6"/><path d="M104 82 C98 70 110 62 104 52 M148 82 C142 70 154 62 148 52" fill="none" stroke="#9BB5B3" stroke-width="5" stroke-linecap="round"/>'),
    "stir": (SOFT_WARM, f'<ellipse cx="128" cy="148" rx="60" ry="30" fill="{SLATE}" stroke="{INK}" stroke-width="6"/><path d="M100 144 C100 126 156 126 156 144" fill="none" stroke="{AMBER}" stroke-width="6"/><line x1="158" y1="68" x2="122" y2="146" stroke="#9E6240" stroke-width="9" stroke-linecap="round"/>'),
    "add_spice": (SOFT_GOLD, f'<circle cx="128" cy="128" r="46" fill="{TEAL}" stroke="{INK}" stroke-width="6"/><path d="M128 102 V154 M102 128 H154" stroke="{CREAM}" stroke-width="10" stroke-linecap="round"/>'),
    "put_in": (SOFT_TEAL, f'<path d="M74 114 V184 H182 V114" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/><path d="M128 60 V142 M104 118 L128 144 L152 118" fill="none" stroke="{TERRA}" stroke-width="8" stroke-linecap="round"/>'),
    "take_out": (SOFT_WARM, f'<path d="M74 114 V184 H182 V114" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/><path d="M128 148 V64 M104 88 L128 62 L152 88" fill="none" stroke="{TEAL}" stroke-width="8" stroke-linecap="round"/>'),
    "put_away": (SOFT_WARM, f'<rect x="72" y="88" width="112" height="92" rx="10" fill="{AMBER}" stroke="{INK}" stroke-width="6"/><path d="M128 62 V136 M106 114 L128 138 L150 114" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>'),
    "look_up": (SOFT_BLUE, f'<circle cx="128" cy="148" r="24" fill="#F2D7B6" stroke="{INK}" stroke-width="6"/><path d="M128 106 V62 M106 84 L128 60 L150 84" fill="none" stroke="{SLATE}" stroke-width="7" stroke-linecap="round"/>'),
    "hear": (SOFT_TEAL, f'<path d="M116 82 C142 82 158 100 158 122 C158 140 138 148 138 164 C138 178 124 186 112 180" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/><path d="M74 108 Q60 128 74 148" fill="none" stroke="{TEAL}" stroke-width="6" stroke-linecap="round"/>'),
    "speak": (SOFT_TEAL, f'<path d="M68 82 H188 V152 H122 L92 178 V152 H68 Z" fill="{CREAM}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/><circle cx="104" cy="118" r="6" fill="{TEAL}"/><circle cx="128" cy="118" r="6" fill="{TEAL}"/><circle cx="152" cy="118" r="6" fill="{TEAL}"/>'),
    "teach": (SOFT_GOLD, f'<rect x="64" y="72" width="128" height="92" rx="8" fill="{SAGE}" stroke="{INK}" stroke-width="6"/><path d="M88 106 H156 M88 132 H138" stroke="{CREAM}" stroke-width="6" stroke-linecap="round"/>'),
    "read": (SOFT_BLUE, f'<path d="M62 82 H124 V182 H62 Z M132 82 H194 V182 H132 Z" fill="{CREAM}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/><path d="M78 108 H110 M78 132 H110 M148 108 H178" stroke="{SLATE}" stroke-width="5" stroke-linecap="round"/>'),
    "write": (SOFT_GOLD, f'<polygon points="78,178 164,92 182,110 96,196 70,198" fill="{AMBER}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'),
    "know": (SOFT_GOLD, f'<circle cx="128" cy="116" r="40" fill="#F6D56B" stroke="{INK}" stroke-width="6"/><rect x="114" y="156" width="28" height="22" rx="5" fill="#C9CDD2" stroke="{INK}" stroke-width="5"/>'),
    "exist": (SOFT_TEAL, f'<rect x="86" y="86" width="84" height="84" rx="16" fill="{TEAL}" stroke="{INK}" stroke-width="6"/><circle cx="128" cy="128" r="16" fill="{CREAM}"/>'),
    "shine": (SOFT_GOLD, f'<path d="M128 54 L144 108 L198 124 L144 140 L128 194 L112 140 L58 124 L112 108 Z" fill="#F4C44E" stroke="{INK}" stroke-width="6"/>'),
    "vanish": (SOFT_NIGHT, f'<circle cx="128" cy="128" r="46" fill="none" stroke="{SLATE}" stroke-width="6" stroke-dasharray="10 10"/><path d="M96 96 L160 160" stroke="{TERRA}" stroke-width="6" stroke-linecap="round"/>'),
    "spread": (SOFT_TEAL, f'<circle cx="128" cy="128" r="16" fill="{TEAL}"/><circle cx="128" cy="128" r="38" fill="none" stroke="{TEAL}" stroke-width="5" stroke-dasharray="8 6"/><circle cx="128" cy="128" r="62" fill="none" stroke="{SLATE}" stroke-width="4" stroke-dasharray="8 8"/>'),
    "flow": (SOFT_BLUE, f'<path d="M54 104 Q92 84 128 104 T202 104" fill="none" stroke="{SLATE}" stroke-width="7" stroke-linecap="round"/><path d="M54 144 Q92 124 128 144 T202 144" fill="none" stroke="{TEAL}" stroke-width="7" stroke-linecap="round"/>'),
    "smile": (SOFT_GOLD, face_icon("#F4D6B8", "M102 146 Q128 172 154 146", "happy")),
    "squint": (SOFT_WARM, f'<path d="M84 122 Q104 114 118 124 M138 124 Q152 114 172 122" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/><path d="M110 156 Q128 168 146 156" fill="none" stroke="{TERRA}" stroke-width="6" stroke-linecap="round"/>'),
    "meow": (SOFT_GOLD, f'<circle cx="114" cy="136" r="32" fill="{INK}"/><path d="M160 108 Q182 126 160 144 M178 96 Q204 126 178 156" fill="none" stroke="{TERRA}" stroke-width="6" stroke-linecap="round"/>'),
    "shake": (SOFT_TEAL, f'<rect x="98" y="84" width="60" height="88" rx="12" fill="{TEAL}" stroke="{INK}" stroke-width="6"/><path d="M68 108 Q58 128 68 148 M188 108 Q198 128 188 148" fill="none" stroke="{AMBER}" stroke-width="6" stroke-linecap="round"/>'),
    "hold_carry": (SOFT_WARM, f'<rect x="92" y="84" width="72" height="62" rx="10" fill="{AMBER}" stroke="{INK}" stroke-width="6"/><path d="M74 148 H182 C182 172 158 184 128 184 C98 184 74 172 74 148 Z" fill="#F2D7B6" stroke="{INK}" stroke-width="6"/>'),
    "shelter_rain": (SOFT_BLUE, f'<polygon points="56,118 128,74 200,118" fill="{TERRA}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/><line x1="74" y1="62" x2="64" y2="88" stroke="{SLATE}" stroke-width="5" stroke-linecap="round"/><line x1="184" y1="62" x2="174" y2="88" stroke="{SLATE}" stroke-width="5" stroke-linecap="round"/><circle cx="128" cy="154" r="24" fill="{INK}"/>'),
    "forget": (SOFT_NIGHT, f'<rect x="76" y="76" width="104" height="104" rx="16" fill="{SOFT_WARM}" stroke="{INK}" stroke-width="6" stroke-dasharray="10 8"/><path d="M116 112 C116 96 144 96 144 114 C144 126 128 130 128 142" fill="none" stroke="{SLATE}" stroke-width="7" stroke-linecap="round"/><circle cx="128" cy="160" r="5" fill="{SLATE}"/>'),
    "warm_up": (SOFT_GOLD, f'<circle cx="128" cy="140" r="36" fill="{TERRA}" stroke="{INK}" stroke-width="6"/><path d="M104 94 C98 80 112 72 106 60 M150 94 C144 80 158 72 152 60" fill="none" stroke="{AMBER}" stroke-width="6" stroke-linecap="round"/>'),
    "order_food": (SOFT_WARM, f'<rect x="74" y="68" width="108" height="122" rx="10" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><path d="M98 104 H158 M98 130 H158 M98 156 H138" stroke="{TEAL}" stroke-width="6" stroke-linecap="round"/>'),
    "change": (SOFT_TEAL, f'<path d="M78 112 A54 54 0 0 1 174 102 M162 82 L176 106 L150 108" fill="none" stroke="{TEAL}" stroke-width="7" stroke-linecap="round"/><path d="M178 144 A54 54 0 0 1 82 154 M94 174 L80 150 L106 148" fill="none" stroke="{TERRA}" stroke-width="7" stroke-linecap="round"/>'),
    "adjust": (SOFT_TEAL, f'<rect x="66" y="94" width="60" height="68" rx="10" fill="{TEAL}" stroke="{INK}" stroke-width="5"/><rect x="130" y="94" width="60" height="68" rx="10" fill="{AMBER}" stroke="{INK}" stroke-width="5"/><circle cx="128" cy="128" r="14" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'),
    "open_door": (SOFT_TEAL, f'<rect x="76" y="58" width="94" height="140" rx="6" fill="{INK}"/><polygon points="76,58 144,74 144,182 76,198" fill="{AMBER}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'),
    "turn_on": (SOFT_GOLD, f'<rect x="84" y="84" width="88" height="88" rx="16" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><rect x="108" y="106" width="40" height="44" rx="6" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'),
    "stop": (SOFT_WARM, f'<polygon points="96,64 160,64 196,100 196,156 160,192 96,192 60,156 60,100" fill="{TERRA}" stroke="{INK}" stroke-width="6"/>'),
    "hang": (SOFT_WARM, f'<path d="M128 56 V96" stroke="{INK}" stroke-width="6"/><circle cx="128" cy="136" r="38" fill="{AMBER}" stroke="{INK}" stroke-width="6"/>'),
    "gaze": (SOFT_BLUE, f'<circle cx="96" cy="128" r="24" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><circle cx="160" cy="128" r="24" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><circle cx="102" cy="128" r="9" fill="{SLATE}"/><circle cx="166" cy="128" r="9" fill="{SLATE}"/>'),
    "use": (SOFT_TEAL, f'<rect x="88" y="88" width="80" height="80" rx="14" fill="{TEAL}" stroke="{INK}" stroke-width="6"/><circle cx="128" cy="128" r="18" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'),
    "place": (SOFT_WARM, f'<path d="M62 174 H194" stroke="{INK}" stroke-width="7" stroke-linecap="round"/><rect x="96" y="114" width="64" height="54" rx="10" fill="{TERRA}" stroke="{INK}" stroke-width="6"/>'),

    # --- Top Struggled Kaishi Words + Abstract/Grammar-Bridge Concepts ---
    "resolve": (SOFT_GOLD, f'<polygon points="128,58 184,96 172,172 128,198 84,172 72,96" fill="{SLATE}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/><path d="M104 130 L122 148 L158 106" fill="none" stroke="{AMBER}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>'),
    "patience": (SOFT_TEAL, f'<circle cx="128" cy="128" r="56" fill="{TEAL}" stroke="{INK}" stroke-width="6"/><path d="M98 112 H158 M108 148 H148" stroke="{CREAM}" stroke-width="7" stroke-linecap="round"/>'),
    "surprise": (SOFT_GOLD, f'<polygon points="128,54 146,98 194,86 162,126 198,162 148,160 128,202 108,160 58,162 94,126 62,86 110,98" fill="{AMBER}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'),
    "gift_effort": (SOFT_WARM, f'<rect x="74" y="106" width="108" height="82" rx="10" fill="{TERRA}" stroke="{INK}" stroke-width="6"/><line x1="128" y1="106" x2="128" y2="188" stroke="{AMBER}" stroke-width="10"/><path d="M128 106 C100 72 80 96 128 106 C176 96 156 72 128 106 Z" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'),
    "anyway": (SOFT_NIGHT, f'<path d="M74 128 C98 92 158 92 182 128" fill="none" stroke="{SLATE}" stroke-width="7" stroke-linecap="round"/><path d="M64 160 H192" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>'),
    "effect": (SOFT_TEAL, f'<circle cx="90" cy="128" r="18" fill="{AMBER}" stroke="{INK}" stroke-width="5"/><path d="M116 128 H156 M142 110 L160 128 L142 146" fill="none" stroke="{TEAL}" stroke-width="7" stroke-linecap="round"/><polygon points="184,96 196,120 218,128 196,136 184,160 172,136 150,128 172,120" fill="{TERRA}" stroke="{INK}" stroke-width="4"/>'),
    "probably": (SOFT_BLUE, f'<rect x="84" y="84" width="88" height="88" rx="18" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><circle cx="108" cy="108" r="7" fill="{INK}"/><circle cx="148" cy="108" r="7" fill="{INK}"/><circle cx="128" cy="128" r="7" fill="{TERRA}"/><circle cx="108" cy="148" r="7" fill="{INK}"/><circle cx="148" cy="148" r="7" fill="{INK}"/>'),
    "gratitude": (SOFT_WARM, f'<path d="M128 186 C128 186 70 144 70 104 C70 82 90 68 108 74 C120 78 128 92 128 92 C128 92 136 78 148 74 C166 68 186 82 186 104 C186 144 128 186 128 186 Z" fill="{TERRA}" stroke="{INK}" stroke-width="6"/><circle cx="128" cy="126" r="16" fill="{AMBER}"/>'),
    "satisfaction": (SOFT_SAGE, face_icon("#F4D6B8", "M102 144 Q128 170 154 144", "happy")),
    "direct": (SOFT_TEAL, arrow_icon("M60 128 H196 M162 96 L196 128 L162 160", TEAL)),
    "avoid": (SOFT_GOLD, arrow_icon("M64 166 Q128 72 192 166", AMBER, f'<circle cx="128" cy="138" r="18" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>')),
    "consent": (SOFT_SAGE, f'<circle cx="128" cy="128" r="54" fill="{SAGE}" stroke="{INK}" stroke-width="6"/><path d="M100 128 L120 148 L158 106" fill="none" stroke="{CREAM}" stroke-width="9" stroke-linecap="round"/>'),
    "ignore": (SOFT_NIGHT, f'<path d="M68 164 L188 92" stroke="{TERRA}" stroke-width="9" stroke-linecap="round"/><rect x="92" y="96" width="72" height="64" rx="14" fill="none" stroke="{SLATE}" stroke-width="6"/>'),
    "ability": (SOFT_GOLD, f'<circle cx="128" cy="128" r="46" fill="{TEAL}" stroke="{INK}" stroke-width="6"/><polygon points="128,88 142,120 124,126 140,168 110,130 128,124" fill="{AMBER}"/>'),
    "need": (SOFT_WARM, f'<polygon points="128,62 144,106 190,106 154,134 168,180 128,152 88,180 102,134 66,106 112,106" fill="{TERRA}" stroke="{INK}" stroke-width="6"/>'),
    "attack": (SOFT_WARM, arrow_icon("M72 172 L176 80 M138 78 H178 V118", TERRA)),
    "mutual": (SOFT_TEAL, f'<path d="M74 106 H178 M154 84 L178 106 L154 128" fill="none" stroke="{TEAL}" stroke-width="7" stroke-linecap="round"/><path d="M182 154 H78 M102 132 L78 154 L102 176" fill="none" stroke="{AMBER}" stroke-width="7" stroke-linecap="round"/>'),
    "worry": (SOFT_NIGHT, f'<path d="M74 134 C74 110 98 94 114 102 C122 80 156 80 166 104 C184 104 192 128 176 142 H88 Z" fill="{SLATE}" stroke="{INK}" stroke-width="6"/><path d="M128 152 L116 174 H136 L124 194" fill="none" stroke="{AMBER}" stroke-width="5" stroke-linecap="round"/>'),
    "release": (SOFT_TEAL, f'<rect x="74" y="88" width="108" height="92" rx="10" fill="none" stroke="{INK}" stroke-width="6"/><path d="M104 128 C120 96 154 96 184 74" fill="none" stroke="{TEAL}" stroke-width="7" stroke-linecap="round"/>'),
    "memory": (SOFT_BLUE, f'<rect x="74" y="68" width="108" height="120" rx="10" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><rect x="90" y="84" width="76" height="62" rx="6" fill="{SOFT_TEAL}" stroke="{INK}" stroke-width="4"/><circle cx="112" cy="108" r="10" fill="{AMBER}"/>'),
    "expression": (SOFT_GOLD, face_icon("#F4D6B8", "M108 152 Q128 164 148 152")),
    "hide": (SOFT_NIGHT, f'<rect x="66" y="74" width="124" height="108" rx="10" fill="{SLATE}" stroke="{INK}" stroke-width="6"/><circle cx="152" cy="128" r="18" fill="{AMBER}" stroke="{INK}" stroke-width="5"/><rect x="66" y="74" width="84" height="108" rx="8" fill="{TEAL}" stroke="{INK}" stroke-width="6"/>'),
    "reaction": (SOFT_GOLD, f'<circle cx="94" cy="128" r="20" fill="{TEAL}" stroke="{INK}" stroke-width="5"/><path d="M138 98 L178 78 M142 128 H190 M138 158 L178 178" stroke="{TERRA}" stroke-width="7" stroke-linecap="round"/>'),
    "result_end": (SOFT_TEAL, f'<rect x="64" y="102" width="80" height="52" rx="10" fill="#D5CEC0" stroke="{INK}" stroke-width="5"/><circle cx="176" cy="128" r="28" fill="{TEAL}" stroke="{INK}" stroke-width="6"/>'),
    "incident": (SOFT_WARM, f'<polygon points="128,58 196,178 60,178" fill="{AMBER}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/><rect x="122" y="102" width="12" height="40" rx="5" fill="{INK}"/><circle cx="128" cy="158" r="7" fill="{INK}"/>'),
    "give_up": (SOFT_NIGHT, f'<path d="M84 168 L172 168" stroke="{INK}" stroke-width="6" stroke-linecap="round"/><path d="M102 168 V84 H158 V118 H102" fill="{CREAM}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'),
    "momentum": (SOFT_GOLD, f'<polygon points="140,56 84,136 124,136 112,200 174,116 132,116" fill="{AMBER}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'),
    "obstacle": (SOFT_WARM, f'<rect x="88" y="88" width="80" height="80" rx="10" fill="{TERRA}" stroke="{INK}" stroke-width="6"/><line x1="100" y1="100" x2="156" y2="156" stroke="{CREAM}" stroke-width="6"/><line x1="156" y1="100" x2="100" y2="156" stroke="{CREAM}" stroke-width="6"/>'),
    "discover": (SOFT_TEAL, f'<circle cx="116" cy="116" r="42" fill="{SOFT_GOLD}" stroke="{INK}" stroke-width="6"/><line x1="146" y1="146" x2="188" y2="188" stroke="{INK}" stroke-width="11" stroke-linecap="round"/>'),
    "sign_aura": (SOFT_BLUE, f'<circle cx="128" cy="128" r="22" fill="{AMBER}" stroke="{INK}" stroke-width="5"/><circle cx="128" cy="128" r="48" fill="none" stroke="{SLATE}" stroke-width="5" stroke-dasharray="8 8"/>'),
    "excitement": (SOFT_WARM, f'<circle cx="128" cy="128" r="46" fill="{TERRA}" stroke="{INK}" stroke-width="6"/><path d="M104 134 L120 112 L132 134 L148 106 L158 134" fill="none" stroke="{AMBER}" stroke-width="6" stroke-linecap="round"/>'),
    "recovery": (SOFT_SAGE, f'<rect x="76" y="76" width="104" height="104" rx="18" fill="{SAGE}" stroke="{INK}" stroke-width="6"/><path d="M128 96 V160 M96 128 H160" stroke="{CREAM}" stroke-width="12" stroke-linecap="round"/>'),
    "forecast": (SOFT_BLUE, f'<rect x="64" y="74" width="128" height="108" rx="10" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><path d="M84 156 L112 126 L136 140 L172 96" fill="none" stroke="{TEAL}" stroke-width="7" stroke-linecap="round"/>'),
    "scenery": (SOFT_SAGE, f'<rect x="62" y="74" width="132" height="108" rx="10" fill="{SOFT_BLUE}" stroke="{INK}" stroke-width="6"/><polygon points="74,174 114,116 154,174" fill="{SAGE}"/><polygon points="122,174 156,128 186,174" fill="{TEAL}"/><circle cx="164" cy="98" r="12" fill="{AMBER}"/>'),
    "order_cmd": (SOFT_GOLD, f'<path d="M74 106 H148 L184 80 V176 L148 150 H74 Z" fill="{TERRA}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'),
    "report": (SOFT_BLUE, f'<rect x="74" y="62" width="108" height="132" rx="10" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><path d="M96 96 H160 M96 126 H160 M96 156 H140" stroke="{SLATE}" stroke-width="6" stroke-linecap="round"/>'),
    "repeat": (SOFT_TEAL, f'<path d="M82 114 A48 48 0 0 1 174 114 M174 142 A48 48 0 0 1 82 142" fill="none" stroke="{TEAL}" stroke-width="8" stroke-linecap="round"/>'),
    "experience": (SOFT_GOLD, f'<circle cx="128" cy="112" r="38" fill="{AMBER}" stroke="{INK}" stroke-width="6"/><path d="M108 144 L98 194 L128 176 L158 194 L148 144" fill="{TERRA}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'),
    "anger": (SOFT_WARM, f'<circle cx="128" cy="128" r="54" fill="{TERRA}" stroke="{INK}" stroke-width="6"/><path d="M96 106 L118 118 M160 106 L138 118 M104 158 Q128 142 152 158" fill="none" stroke="{CREAM}" stroke-width="6" stroke-linecap="round"/>'),
    "confirm": (SOFT_SAGE, f'<rect x="74" y="74" width="108" height="108" rx="16" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><path d="M96 128 L120 152 L164 104" fill="none" stroke="{TEAL}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'),
    "condition_state": (SOFT_TEAL, f'<rect x="64" y="92" width="128" height="72" rx="12" fill="{SOFT_BLUE}" stroke="{INK}" stroke-width="6"/><line x1="88" y1="128" x2="168" y2="128" stroke="{TEAL}" stroke-width="8" stroke-linecap="round"/>'),
    "relationship": (SOFT_WARM, f'<circle cx="102" cy="128" r="32" fill="none" stroke="{TERRA}" stroke-width="10"/><circle cx="154" cy="128" r="32" fill="none" stroke="{TEAL}" stroke-width="10"/>'),
    "lose": (SOFT_NIGHT, f'<rect x="82" y="82" width="92" height="92" rx="14" fill="none" stroke="{SLATE}" stroke-width="6" stroke-dasharray="10 8"/><path d="M102 102 L154 154 M154 102 L102 154" stroke="{TERRA}" stroke-width="7" stroke-linecap="round"/>'),
    "forgive": (SOFT_SAGE, f'<circle cx="128" cy="128" r="52" fill="{SOFT_SAGE}" stroke="{SAGE}" stroke-width="6"/><path d="M102 128 L122 148 L158 108" fill="none" stroke="{TEAL}" stroke-width="8" stroke-linecap="round"/>'),
    "partner": (SOFT_TEAL, f'<circle cx="94" cy="116" r="24" fill="{SLATE}" stroke="{INK}" stroke-width="5"/><circle cx="162" cy="116" r="24" fill="{AMBER}" stroke="{INK}" stroke-width="5"/><path d="M64 180 C64 152 124 152 124 180 M132 180 C132 152 192 152 192 180" fill="none" stroke="{INK}" stroke-width="5"/>'),
    "receive": (SOFT_GOLD, f'<rect x="88" y="122" width="80" height="58" rx="10" fill="{AMBER}" stroke="{INK}" stroke-width="6"/><path d="M128 62 V112 M108 92 L128 114 L148 92" fill="none" stroke="{TEAL}" stroke-width="7" stroke-linecap="round"/>'),
    "midway": (SOFT_TEAL, f'<path d="M60 128 H196" stroke="{INK}" stroke-width="6" stroke-linecap="round"/><circle cx="66" cy="128" r="10" fill="{TEAL}"/><circle cx="128" cy="128" r="14" fill="{AMBER}" stroke="{INK}" stroke-width="4"/><circle cx="190" cy="128" r="10" fill="#D5CEC0" stroke="{INK}" stroke-width="4"/>'),
    "think": (SOFT_BLUE, f'<circle cx="128" cy="116" r="42" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><circle cx="94" cy="166" r="10" fill="{CREAM}" stroke="{INK}" stroke-width="4"/><circle cx="78" cy="184" r="6" fill="{CREAM}" stroke="{INK}" stroke-width="3"/>'),
    "deny": (SOFT_WARM, f'<circle cx="128" cy="128" r="52" fill="{SOFT_WARM}" stroke="{TERRA}" stroke-width="8"/><path d="M94 94 L162 162 M162 94 L94 162" stroke="{TERRA}" stroke-width="9" stroke-linecap="round"/>'),
    "low": (SOFT_BLUE, f'<line x1="64" y1="176" x2="192" y2="176" stroke="{INK}" stroke-width="7" stroke-linecap="round"/><path d="M128 74 V154 M104 130 L128 156 L152 130" fill="none" stroke="{SLATE}" stroke-width="8" stroke-linecap="round"/>'),
    "desperate": (SOFT_WARM, f'<polygon points="128,58 148,108 200,108 158,138 174,188 128,158 82,188 98,138 56,108 108,108" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'),
    "excess": (SOFT_GOLD, f'<rect x="74" y="102" width="108" height="76" rx="10" fill="{TEAL}" stroke="{INK}" stroke-width="6"/><circle cx="106" cy="84" r="16" fill="{AMBER}" stroke="{INK}" stroke-width="4"/><circle cx="146" cy="80" r="18" fill="{TERRA}" stroke="{INK}" stroke-width="4"/>'),
    "occasion": (SOFT_TEAL, f'<rect x="64" y="76" width="128" height="104" rx="14" fill="{SOFT_TEAL}" stroke="{INK}" stroke-width="6"/><circle cx="128" cy="128" r="22" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'),
    "run_away": (SOFT_GOLD, f'<circle cx="148" cy="88" r="14" fill="{TERRA}" stroke="{INK}" stroke-width="5"/><path d="M64 136 H132 M132 136 L170 166 M146 112 L182 124" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>'),

    # --- Concrete high-frequency Kaishi nouns ---
    "water": (SOFT_BLUE, f'<path d="M128 56 C158 98 176 124 176 154 A48 48 0 1 1 80 154 C80 124 98 98 128 56 Z" fill="{SLATE}" stroke="{INK}" stroke-width="6"/>'),
    "fire": (SOFT_WARM, f'<path d="M128 56 C154 92 178 118 172 156 C168 182 148 196 128 196 C108 196 86 182 84 154 C80 122 106 96 128 56 Z" fill="{TERRA}" stroke="{INK}" stroke-width="6"/>'),
    "dog": (SOFT_GOLD, f'<circle cx="128" cy="134" r="42" fill="#D59B68" stroke="{INK}" stroke-width="6"/><ellipse cx="86" cy="126" rx="14" ry="28" fill="#8C5230" stroke="{INK}" stroke-width="5"/><ellipse cx="170" cy="126" rx="14" ry="28" fill="#8C5230" stroke="{INK}" stroke-width="5"/><circle cx="114" cy="126" r="5" fill="{INK}"/><circle cx="142" cy="126" r="5" fill="{INK}"/><circle cx="128" cy="142" r="7" fill="{INK}"/>'),
    "bird": (SOFT_BLUE, f'<circle cx="128" cy="132" r="38" fill="{SLATE}" stroke="{INK}" stroke-width="6"/><polygon points="164,126 194,132 164,142" fill="{AMBER}" stroke="{INK}" stroke-width="4"/><circle cx="142" cy="122" r="5" fill="{CREAM}"/>'),
    "fish": (SOFT_TEAL, f'<ellipse cx="120" cy="128" rx="52" ry="30" fill="{TEAL}" stroke="{INK}" stroke-width="6"/><polygon points="168,128 202,102 202,154" fill="{AMBER}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="94" cy="122" r="5" fill="{CREAM}"/>'),
    "flower": (SOFT_WARM, f'<circle cx="128" cy="92" r="20" fill="{TERRA}"/><circle cx="162" cy="118" r="20" fill="{TERRA}"/><circle cx="148" cy="156" r="20" fill="{TERRA}"/><circle cx="108" cy="156" r="20" fill="{TERRA}"/><circle cx="94" cy="118" r="20" fill="{TERRA}"/><circle cx="128" cy="126" r="18" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'),
    "money": (SOFT_GOLD, f'<circle cx="128" cy="128" r="52" fill="{AMBER}" stroke="{INK}" stroke-width="6"/><circle cx="128" cy="128" r="16" fill="{SOFT_GOLD}" stroke="{INK}" stroke-width="5"/>'),
    "school": (SOFT_WARM, f'<rect x="64" y="102" width="128" height="90" rx="8" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><polygon points="94,102 128,62 162,102" fill="{TERRA}" stroke="{INK}" stroke-width="6"/><circle cx="128" cy="86" r="9" fill="{CREAM}" stroke="{INK}" stroke-width="3"/>'),
    "work": (SOFT_WARM, f'<rect x="64" y="96" width="128" height="86" rx="12" fill="#8C5230" stroke="{INK}" stroke-width="6"/><path d="M104 96 V76 H152 V96" fill="none" stroke="{INK}" stroke-width="6"/><rect x="118" y="128" width="20" height="18" rx="4" fill="{AMBER}"/>'),
    "phone": (SOFT_BLUE, f'<rect x="92" y="56" width="72" height="144" rx="14" fill="{SLATE}" stroke="{INK}" stroke-width="6"/><rect x="102" y="74" width="52" height="96" rx="6" fill="{CREAM}"/>'),
    "music": (SOFT_GOLD, f'<circle cx="102" cy="160" r="18" fill="{TERRA}" stroke="{INK}" stroke-width="5"/><path d="M120 160 V76 L176 64 V144" fill="none" stroke="{INK}" stroke-width="7"/><circle cx="158" cy="144" r="18" fill="{TERRA}" stroke="{INK}" stroke-width="5"/>'),
    "car": (SOFT_WARM, f'<path d="M62 140 L84 96 H172 L194 140 V168 H62 Z" fill="{TERRA}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/><circle cx="92" cy="170" r="16" fill="{INK}"/><circle cx="164" cy="170" r="16" fill="{INK}"/>'),
    "hand": (SOFT_GOLD, f'<rect x="92" y="108" width="72" height="72" rx="22" fill="#F2D7B6" stroke="{INK}" stroke-width="6"/><path d="M104 108 V72 M122 106 V64 M140 106 V68 M156 112 V82" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>'),
    "head": (SOFT_TEAL, f'<circle cx="128" cy="124" r="48" fill="#F2D7B6" stroke="{INK}" stroke-width="6"/><path d="M84 114 C86 68 170 68 172 114" fill="{INK}"/>'),
    "medicine": (SOFT_SAGE, f'<rect x="92" y="88" width="72" height="104" rx="14" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><rect x="104" y="64" width="48" height="24" rx="6" fill="{TERRA}" stroke="{INK}" stroke-width="5"/><path d="M128 118 V158 M108 138 H148" stroke="{SAGE}" stroke-width="10" stroke-linecap="round"/>'),
    "letter": (SOFT_WARM, f'<rect x="64" y="86" width="128" height="84" rx="10" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><path d="M68 90 L128 136 L188 90" fill="none" stroke="{TERRA}" stroke-width="6"/>'),
    "camera": (SOFT_BLUE, f'<rect x="64" y="92" width="128" height="88" rx="14" fill="{SLATE}" stroke="{INK}" stroke-width="6"/><circle cx="128" cy="136" r="24" fill="{CREAM}" stroke="{INK}" stroke-width="5"/><circle cx="128" cy="136" r="12" fill="{TEAL}"/>'),
    "clothes": (SOFT_TEAL, f'<path d="M88 76 L128 96 L168 76 L194 110 L170 132 L162 124 V186 H94 V124 L86 132 L62 110 Z" fill="{TEAL}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'),
    "shoes": (SOFT_WARM, f'<path d="M74 102 H120 L132 138 H186 C194 138 196 168 178 168 H74 Z" fill="{TERRA}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'),
    "glasses": (SOFT_BLUE, f'<circle cx="94" cy="128" r="26" fill="{SOFT_BLUE}" stroke="{INK}" stroke-width="6"/><circle cx="162" cy="128" r="26" fill="{SOFT_BLUE}" stroke="{INK}" stroke-width="6"/><path d="M120 128 H136" stroke="{INK}" stroke-width="6"/>'),
    "room": (SOFT_WARM, f'<rect x="64" y="74" width="128" height="108" rx="8" fill="{SOFT_GOLD}" stroke="{INK}" stroke-width="6"/><rect x="86" y="130" width="84" height="32" rx="6" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'),
    "park": (SOFT_SAGE, f'<circle cx="96" cy="108" r="32" fill="{SAGE}" stroke="{INK}" stroke-width="5"/><rect x="88" y="140" width="16" height="44" fill="#8C5230"/><rect x="132" y="148" width="60" height="16" rx="4" fill="#C97A4B" stroke="{INK}" stroke-width="4"/>'),
    "language_word": (SOFT_TEAL, f'<path d="M68 78 H168 V142 H112 L84 166 V142 H68 Z" fill="{TEAL}" stroke="{INK}" stroke-width="6"/><path d="M108 112 H188 V166 H156 L172 186 V166 H108 Z" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'),
    "concept_number": (SOFT_GOLD, f'<circle cx="96" cy="96" r="22" fill="{TEAL}" stroke="{INK}" stroke-width="5"/><circle cx="160" cy="96" r="22" fill="{AMBER}" stroke="{INK}" stroke-width="5"/><circle cx="96" cy="160" r="22" fill="{TERRA}" stroke="{INK}" stroke-width="5"/><circle cx="160" cy="160" r="22" fill="{SLATE}" stroke="{INK}" stroke-width="5"/>'),
    "sparkle_manner": (SOFT_GOLD, f'<path d="M128 66 L140 108 L182 120 L140 132 L128 174 L116 132 L74 120 L116 108 Z" fill="{TEAL}" stroke="{INK}" stroke-width="5"/><circle cx="176" cy="76" r="10" fill="{AMBER}"/><circle cx="80" cy="168" r="8" fill="{TERRA}"/>'),
    "quantity_bar": (SOFT_BLUE, f'<rect x="64" y="114" width="128" height="28" rx="14" fill="{CREAM}" stroke="{INK}" stroke-width="6"/><rect x="64" y="114" width="76" height="28" rx="14" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>'),
    "counter_unit": (SOFT_WARM, f'<rect x="92" y="88" width="72" height="80" rx="14" fill="{AMBER}" stroke="{INK}" stroke-width="6"/><circle cx="128" cy="128" r="16" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'),
    "greeting_wave": (SOFT_GOLD, f'<circle cx="128" cy="128" r="52" fill="{SOFT_GOLD}" stroke="{AMBER}" stroke-width="6"/><path d="M98 118 Q128 84 158 118 Q128 168 98 118 Z" fill="{AMBER}" stroke="{INK}" stroke-width="5"/>'),
    "arrow_fast": (SOFT_TEAL, arrow_icon("M64 128 H184 M144 92 L184 128 L144 164", TEAL, f'<path d="M52 96 H94 M52 160 H94" stroke="{AMBER}" stroke-width="6" stroke-linecap="round"/>')),
    "arrow_slow": (SOFT_SAGE, f'<circle cx="128" cy="136" r="40" fill="{SAGE}" stroke="{INK}" stroke-width="6"/><circle cx="128" cy="136" r="20" fill="{AMBER}" stroke="{INK}" stroke-width="4"/><path d="M74 176 H184" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>'),
}


def generate_svgs(force: bool = False) -> int:
    CONCEPTS_DIR.mkdir(parents=True, exist_ok=True)
    written = 0
    for slug, (bg, inner) in CONCEPT_SPECS.items():
        out_path = CONCEPTS_DIR / f"{slug}.svg"
        if out_path.exists() and not force:
            continue
        svg_text = wrap_svg(inner, bg)
        ET.fromstring(svg_text)  # Ensure strict XML validity
        out_path.write_text(svg_text, encoding="utf-8")
        written += 1
    return written


def rebuild_manifest() -> dict[str, str]:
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


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate 256x256 concept SVGs and rebuild manifest.json.")
    parser.add_argument("--force", action="store_true", help="Overwrite existing generated SVG files.")
    parser.add_argument("--rebuild-manifest", action="store_true", help="Only rebuild manifest.json without creating SVGs.")
    args = parser.parse_args()

    created = 0 if args.rebuild_manifest else generate_svgs(force=args.force)
    manifest = rebuild_manifest()
    print(f"Generated {created} SVG concept files; manifest.json now indexes {len(manifest)} concepts.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
