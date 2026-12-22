#!/usr/bin/env python3
"""Zero-dependency math-safe Markdown + GFM to HTML renderer for Learning Hub docs."""

from __future__ import annotations

import html
import re
from typing import Callable

HEADING_RE = re.compile(r"^(#{1,6})\s+(.*?)\s*#*\s*$")
HR_RE = re.compile(r"^\s{0,3}([-*_])(?:\s*\1){2,}\s*$")
FENCE_RE = re.compile(r"^\s{0,3}(`{3,}|~{3,})(.*)$")
UL_RE = re.compile(r"^(\s*)[-*+]\s+(.*)$")
OL_RE = re.compile(r"^(\s*)\d+[.)]\s+(.*)$")
TASK_RE = re.compile(r"^\[([ xX])\]\s+(.*)$")
ALERT_RE = re.compile(r"^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$", re.IGNORECASE)
TABLE_SEP_RE = re.compile(r"^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*(?:\s*:?-{3,}:?\s*)?\|?\s*$")
RUBY_RE = re.compile(r"<ruby>(.*?)</ruby>", re.DOTALL | re.IGNORECASE)
RUBY_PART_RE = re.compile(r"<(rt|rp)>(.*?)</\1>", re.DOTALL | re.IGNORECASE)

LinkRewriter = Callable[[str], str | None]


def slugify(text: str) -> str:
    plain = re.sub(r"`([^`]+)`", r"\1", text)
    plain = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", plain)
    plain = re.sub(r"[^\w\s-]", "", plain.lower()).strip()
    return re.sub(r"[-\s]+", "-", plain) or "section"


def _escape_math_html(raw_math: str) -> str:
    # Escape HTML special chars so browser DOM textContent restores exact '<', '>', '&' for KaTeX auto-render.
    return raw_math.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def _split_table_cells(row: str) -> list[str]:
    stripped = row.strip()
    if stripped.startswith("|"):
        stripped = stripped[1:]
    if stripped.endswith("|"):
        stripped = stripped[:-1]
    cells: list[str] = []
    cur: list[str] = []
    in_code = False
    in_math = False
    i = 0
    while i < len(stripped):
        ch = stripped[i]
        if ch == "\\" and i + 1 < len(stripped):
            cur.append(ch)
            cur.append(stripped[i + 1])
            i += 2
            continue
        if ch == "`":
            in_code = not in_code
        elif ch == "$" and not in_code:
            in_math = not in_math
        elif ch == "|" and not in_code and not in_math:
            cells.append("".join(cur).strip())
            cur = []
            i += 1
            continue
        cur.append(ch)
        i += 1
    cells.append("".join(cur).strip())
    return cells


def _parse_alignments(sep_row: str, col_count: int) -> list[str]:
    raw_cells = _split_table_cells(sep_row)
    aligns: list[str] = []
    for i in range(col_count):
        token = raw_cells[i].strip() if i < len(raw_cells) else "---"
        left = token.startswith(":")
        right = token.endswith(":")
        if left and right:
            aligns.append("center")
        elif right:
            aligns.append("right")
        else:
            aligns.append("left")
    return aligns


class _Renderer:
    def __init__(self, link_rewriter: LinkRewriter | None = None) -> None:
        self.link_rewriter = link_rewriter
        self.used_slugs: dict[str, int] = {}
        self.first_h1: str = ""

    def unique_slug(self, heading_text: str) -> str:
        base = slugify(heading_text)
        n = self.used_slugs.get(base, 0)
        self.used_slugs[base] = n + 1
        return base if n == 0 else f"{base}-{n}"

    def render_inline(self, text: str) -> str:
        tokens: list[str] = []

        def hold(replacement_html: str) -> str:
            idx = len(tokens)
            tokens.append(replacement_html)
            return f"\x00TOK{idx}\x00"

        # 1. Inline code spans (highest precedence)
        def repl_code(m: re.Match[str]) -> str:
            return hold(f"<code>{html.escape(m.group(1))}</code>")

        text = re.sub(r"`([^`\n]+?)`", repl_code, text)

        # 2. Inline display $$...$$ that might sit inside a single paragraph line
        def repl_inline_dd(m: re.Match[str]) -> str:
            return hold(f"$${_escape_math_html(m.group(1))}$$")

        text = re.sub(r"\$\$(.+?)\$\$", repl_inline_dd, text)

        # 3. Single-dollar inline math $...$ (skip \$ escapes and $ followed by space)
        out_chars: list[str] = []
        i = 0
        n = len(text)
        while i < n:
            ch = text[i]
            if ch == "\\" and i + 1 < n and text[i + 1] == "$":
                out_chars.append("$")
                i += 2
                continue
            if ch == "$" and i + 1 < n and text[i + 1] not in (" ", "\t", "\n", "$"):
                # Scan forward for matching unescaped $ on the same line
                j = i + 1
                found_close = -1
                while j < n:
                    if text[j] == "\\" and j + 1 < n:
                        j += 2
                        continue
                    if text[j] == "\n":
                        break
                    if text[j] == "$" and text[j - 1] not in (" ", "\t"):
                        found_close = j
                        break
                    j += 1
                if found_close != -1:
                    math_body = text[i + 1 : found_close]
                    # Reject accidental currency match like "$5 and $10" when body has spaces & starts with digit and next char isn't math
                    out_chars.append(hold(f"${_escape_math_html(math_body)}$"))
                    i = found_close + 1
                    continue
            out_chars.append(ch)
            i += 1
        text = "".join(out_chars)

        # 4. Markdown images ![alt](src) and links [label](href)
        def repl_image(m: re.Match[str]) -> str:
            alt = m.group(1)
            raw_src = m.group(2).strip()
            rewritten = self.link_rewriter(raw_src) if self.link_rewriter else raw_src
            if rewritten is None:
                return hold(f'<span class="hub-source-tag">{html.escape(alt or raw_src)}</span>')
            return hold(f'<img src="{html.escape(rewritten)}" alt="{html.escape(alt)}" loading="lazy" />')

        text = re.sub(r"!\[([^\]]*)\]\(([^)\s]+(?:\s+\"[^\"]*\")?)\)", repl_image, text)

        def repl_link(m: re.Match[str]) -> str:
            label = m.group(1)
            raw_href = m.group(2).strip()
            rewritten = self.link_rewriter(raw_href) if self.link_rewriter else raw_href
            rendered_label = self._format_text_styles(html.escape(label))
            if rewritten is None:
                return hold(f'<span class="hub-source-tag" title="Local workspace reference">{rendered_label}</span>')
            is_ext = rewritten.startswith("http://") or rewritten.startswith("https://")
            extra = ' target="_blank" rel="noopener"' if is_ext else ""
            return hold(f'<a href="{html.escape(rewritten)}"{extra}>{rendered_label}</a>')

        text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", repl_link, text)

        # 5. Safe <ruby>...</ruby> annotations (allowing only plain text and <rt>/<rp>)
        def repl_ruby(m: re.Match[str]) -> str:
            inner = m.group(1)
            parts: list[str] = []
            pos = 0
            for pm in RUBY_PART_RE.finditer(inner):
                if pm.start() > pos:
                    parts.append(html.escape(inner[pos : pm.start()]))
                tag = pm.group(1).lower()
                parts.append(f"<{tag}>{html.escape(pm.group(2))}</{tag}>")
                pos = pm.end()
            if pos < len(inner):
                parts.append(html.escape(inner[pos:]))
            return hold(f"<ruby>{''.join(parts)}</ruby>")

        text = RUBY_RE.sub(repl_ruby, text)

        escaped = html.escape(text)
        formatted = self._format_text_styles(escaped)

        # Restore placeholders (multiple passes in case nested)
        for _ in range(3):
            if "\x00TOK" not in formatted:
                break
            formatted = re.sub(
                r"\x00TOK(\d+)\x00",
                lambda m: tokens[int(m.group(1))],
                formatted,
            )
        return formatted

    def _format_text_styles(self, s: str) -> str:
        # Bold (**...** or __...__), Italic (*...* or _..._), Strikethrough (~~...~~)
        s = re.sub(r"\*\*([^\n*]+?)\*\*", r"<strong>\1</strong>", s)
        s = re.sub(r"__([^\n_]+?)__", r"<strong>\1</strong>", s)
        s = re.sub(r"~~([^\n~]+?)~~", r"<del>\1</del>", s)
        s = re.sub(r"(?<!\*)\*([^\n*]+?)\*(?!\*)", r"<em>\1</em>", s)
        return s

    def render_blocks(self, lines: list[str]) -> str:
        out: list[str] = []
        i = 0
        n = len(lines)

        while i < n:
            line = lines[i]
            if not line.strip():
                i += 1
                continue

            # Fenced code block
            fm = FENCE_RE.match(line)
            if fm:
                fence_char = fm.group(1)[0]
                fence_len = len(fm.group(1))
                lang = fm.group(2).strip().split()[0] if fm.group(2).strip() else ""
                i += 1
                code_lines: list[str] = []
                while i < n:
                    cur = lines[i]
                    cm = FENCE_RE.match(cur)
                    if cm and cm.group(1)[0] == fence_char and len(cm.group(1)) >= fence_len and not cm.group(2).strip():
                        i += 1
                        break
                    code_lines.append(cur)
                    i += 1
                cls = f' class="language-{html.escape(lang)}"' if lang else ""
                out.append(f"<pre><code{cls}>{html.escape(chr(10).join(code_lines))}</code></pre>")
                continue

            # Standalone inline <svg> diagram block
            if line.lstrip().startswith("<svg"):
                svg_lines = [line]
                if "</svg>" not in line.lower():
                    i += 1
                    while i < n:
                        cur = lines[i]
                        svg_lines.append(cur)
                        i += 1
                        if "</svg>" in cur.lower():
                            break
                else:
                    i += 1
                svg_html = "\n".join(svg_lines)
                out.append(f'<figure class="hub-svg-diagram">\n{svg_html}\n</figure>')
                continue

            # Multi-line or standalone $$ display math block
            stripped = line.strip()
            if stripped.startswith("$$"):
                if stripped.endswith("$$") and len(stripped) > 4:
                    math_inner = stripped
                    i += 1
                else:
                    math_buf = [stripped]
                    i += 1
                    while i < n:
                        nxt = lines[i]
                        math_buf.append(nxt)
                        i += 1
                        if nxt.strip().endswith("$$"):
                            break
                    math_inner = "\n".join(math_buf)
                out.append(f'<div class="math-display-block">{_escape_math_html(math_inner)}</div>')
                continue

            # Horizontal rule
            if HR_RE.match(line):
                out.append("<hr />")
                i += 1
                continue

            # ATX Heading
            hm = HEADING_RE.match(line)
            if hm:
                level = len(hm.group(1))
                raw_text = hm.group(2).strip()
                if level == 1 and not self.first_h1:
                    self.first_h1 = re.sub(r"[`*_]", "", raw_text)
                slug = self.unique_slug(raw_text)
                out.append(f'<h{level} id="{html.escape(slug)}">{self.render_inline(raw_text)}</h{level}>')
                i += 1
                continue

            # Blockquote (including GitHub alerts and nested $$ display math)
            if line.lstrip().startswith(">"):
                q_lines: list[str] = []
                while i < n and lines[i].lstrip().startswith(">"):
                    stripped_q = lines[i].lstrip()[1:]
                    if stripped_q.startswith(" "):
                        stripped_q = stripped_q[1:]
                    q_lines.append(stripped_q)
                    i += 1
                alert_cls = ""
                if q_lines:
                    am = ALERT_RE.match(q_lines[0].strip())
                    if am:
                        kind = am.group(1).lower()
                        alert_cls = f' class="alert-{kind}"'
                        q_lines[0] = f"**{kind.capitalize()}**"
                inner_html = self.render_blocks(q_lines)
                out.append(f"<blockquote{alert_cls}>{inner_html}</blockquote>")
                continue

            # GFM Table
            if "|" in line and i + 1 < n and TABLE_SEP_RE.match(lines[i + 1]):
                header_cells = _split_table_cells(line)
                aligns = _parse_alignments(lines[i + 1], len(header_cells))
                i += 2
                rows: list[list[str]] = []
                while i < n and lines[i].strip() and "|" in lines[i]:
                    rows.append(_split_table_cells(lines[i]))
                    i += 1
                thead = "".join(
                    f'<th style="text-align:{aligns[idx]}">{self.render_inline(cell)}</th>'
                    for idx, cell in enumerate(header_cells)
                )
                tbody_rows: list[str] = []
                for row in rows:
                    tds = []
                    for idx in range(len(header_cells)):
                        cval = row[idx] if idx < len(row) else ""
                        tds.append(f'<td style="text-align:{aligns[idx]}">{self.render_inline(cval)}</td>')
                    tbody_rows.append(f"<tr>{''.join(tds)}</tr>")
                out.append(
                    f'<div class="table-wrap"><table><thead><tr>{thead}</tr></thead>'
                    f'<tbody>{"".join(tbody_rows)}</tbody></table></div>'
                )
                continue

            # Unordered or Ordered List
            if UL_RE.match(line) or OL_RE.match(line):
                list_html, i = self._parse_list(lines, i)
                out.append(list_html)
                continue

            # Paragraph
            para_lines: list[str] = [line]
            i += 1
            while i < n:
                nxt = lines[i]
                if (
                    not nxt.strip()
                    or FENCE_RE.match(nxt)
                    or HEADING_RE.match(nxt)
                    or HR_RE.match(nxt)
                    or nxt.lstrip().startswith(">")
                    or nxt.lstrip().startswith("<svg")
                    or nxt.strip().startswith("$$")
                    or UL_RE.match(nxt)
                    or OL_RE.match(nxt)
                ):
                    break
                para_lines.append(nxt)
                i += 1
            para_text = "\n".join(para_lines)
            # Soft two-space linebreaks
            para_text = re.sub(r"  \n", "<br />\n", para_text)
            rendered_para = self.render_inline(para_text)
            out.append(f"<p>{rendered_para}</p>")

        return "\n".join(out)

    def _parse_list(self, lines: list[str], start: int) -> tuple[str, int]:
        first = lines[start]
        is_ol = bool(OL_RE.match(first))
        base_indent = len(first) - len(first.lstrip(" "))
        tag = "ol" if is_ol else "ul"
        items: list[str] = []
        i = start
        n = len(lines)

        while i < n:
            line = lines[i]
            if not line.strip():
                # Allow blank line between items if followed by another list item at same indent
                if i + 1 < n and (UL_RE.match(lines[i + 1]) or OL_RE.match(lines[i + 1])):
                    nxt_indent = len(lines[i + 1]) - len(lines[i + 1].lstrip(" "))
                    if nxt_indent == base_indent:
                        i += 1
                        continue
                break
            indent = len(line) - len(line.lstrip(" "))
            if indent < base_indent:
                break
            m = (OL_RE if is_ol else UL_RE).match(line)
            if not m or indent > base_indent:
                break
            item_text = m.group(2)
            i += 1
            sub_lines: list[str] = []
            while i < n:
                nxt = lines[i]
                if not nxt.strip():
                    break
                nxt_indent = len(nxt) - len(nxt.lstrip(" "))
                if nxt_indent > base_indent:
                    sub_lines.append(nxt)
                    i += 1
                elif not UL_RE.match(nxt) and not OL_RE.match(nxt) and not HEADING_RE.match(nxt) and not HR_RE.match(nxt) and not nxt.lstrip().startswith(">"):
                    item_text += "\n" + nxt.strip()
                    i += 1
                else:
                    break

            tm = TASK_RE.match(item_text)
            if tm:
                checked = " checked" if tm.group(1).lower() == "x" else ""
                item_body = f'<input type="checkbox" disabled{checked} /> ' + self.render_inline(tm.group(2))
            else:
                item_body = self.render_inline(item_text)

            if sub_lines:
                sub_blocks = self.render_blocks(sub_lines)
                items.append(f"<li>{item_body}\n{sub_blocks}</li>")
            else:
                items.append(f"<li>{item_body}</li>")

        return f"<{tag}>\n{''.join(items)}\n</{tag}>", i


def render_markdown(md_text: str, *, link_rewriter: LinkRewriter | None = None) -> tuple[str, str]:
    """Render Markdown to HTML while preserving KaTeX math expressions cleanly.

    Returns (inferred_title, html_fragment).
    """
    renderer = _Renderer(link_rewriter=link_rewriter)
    lines = md_text.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    body_html = renderer.render_blocks(lines)
    return renderer.first_h1, body_html


def extract_excerpt(md_text: str, max_len: int = 160) -> str:
    """Return clean plain-text excerpt ignoring frontmatter headings/blockquotes/SVG blocks."""
    in_svg = False
    for raw_line in md_text.splitlines():
        line = raw_line.strip()
        if in_svg:
            if "</svg>" in line.lower():
                in_svg = False
            continue
        if line.lower().startswith("<svg"):
            if "</svg>" not in line.lower():
                in_svg = True
            continue
        if not line or line.startswith("#") or line.startswith(">") or line.startswith("---") or line.startswith("|") or line.startswith("```") or line.startswith("<"):
            continue
        plain = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", line)
        plain = re.sub(r"[`*_~]", "", plain).strip()
        if plain:
            return plain[: max_len - 1] + "…" if len(plain) > max_len else plain
    return ""


def extract_headings(md_text: str) -> str:
    """Return all Markdown headings joined cleanly for full-topic client search."""
    found: list[str] = []
    for line in md_text.splitlines():
        hm = HEADING_RE.match(line)
        if not hm:
            continue
        plain = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", hm.group(2))
        plain = re.sub(r"[`*_~]", "", plain).strip()
        if plain:
            found.append(plain)
    return " · ".join(found)
