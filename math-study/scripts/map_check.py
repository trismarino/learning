#!/usr/bin/env python3
"""Knowledge-map validator, Markdown dashboard syncer, spaced-review reporter, and concept splitter."""

from __future__ import annotations

import argparse
import copy
import datetime as dt
import json
import sys
from collections import defaultdict, deque
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
CONCEPTS_PATH = REPO_ROOT / "knowledge-map" / "concepts.json"
DASHBOARD_PATH = REPO_ROOT / "knowledge-map" / "KNOWLEDGE_MAP.md"

VALID_STATUSES = {"unknown", "gap", "rusty", "surveyed", "learning", "solid", "mastered"}
READY_PREREQ_STATUSES = {"solid", "mastered"}
BLOCKING_STATUSES = {"gap", "rusty"}
VALID_CONNECTION_TYPES = {
    "generalizes",
    "special_case_of",
    "analogous_to",
    "dual_to",
    "reframes",
    "foreshadows",
}
VALID_DOMAINS = {"prereq", "schroder-analysis"}


def load_data(path: Path = CONCEPTS_PATH) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def save_data(data: dict[str, Any], path: Path = CONCEPTS_PATH) -> None:
    data["updated_at"] = dt.date.today().isoformat()
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def validate_graph(data: dict[str, Any]) -> tuple[list[str], dict[str, dict[str, Any]], list[str]]:
    """Validate schema, references, enums, and acyclicity. Returns (errors, by_id, topo_order)."""
    errors: list[str] = []
    threads = data.get("plot_threads", {})
    concepts = data.get("concepts", [])

    if not isinstance(threads, dict):
        errors.append("Top-level 'plot_threads' must be an object.")
        threads = {}
    if not isinstance(concepts, list):
        errors.append("Top-level 'concepts' must be a list.")
        return errors, {}, []

    by_id: dict[str, dict[str, Any]] = {}
    for idx, node in enumerate(concepts):
        cid = node.get("id")
        if not cid or not isinstance(cid, str):
            errors.append(f"Concept at index {idx} is missing a string 'id'.")
            continue
        if cid in by_id:
            errors.append(f"Duplicate concept id: '{cid}'.")
            continue
        by_id[cid] = node

    required_fields = {
        "id",
        "title",
        "domain",
        "phase",
        "parent_id",
        "prerequisites",
        "connections",
        "plot_threads",
        "branch_portals",
        "status",
        "confidence",
        "last_reviewed",
        "review_interval_days",
        "next_review",
        "notes",
        "materials",
    }

    for cid, node in by_id.items():
        missing = required_fields - set(node.keys())
        if missing:
            errors.append(f"{cid}: missing fields {sorted(missing)}.")

        if node.get("domain") not in VALID_DOMAINS:
            errors.append(f"{cid}: invalid domain '{node.get('domain')}'.")
        if node.get("status") not in VALID_STATUSES:
            errors.append(f"{cid}: invalid status '{node.get('status')}'.")

        conf = node.get("confidence")
        if not isinstance(conf, int) or not (0 <= conf <= 5):
            errors.append(f"{cid}: confidence must be integer 0..5, got {conf!r}.")

        parent_id = node.get("parent_id")
        if parent_id is not None and parent_id not in by_id:
            errors.append(f"{cid}: parent_id '{parent_id}' does not exist.")

        for prereq in node.get("prerequisites", []):
            if prereq not in by_id:
                errors.append(f"{cid}: unknown prerequisite '{prereq}'.")
            if prereq == cid:
                errors.append(f"{cid}: cannot depend on itself.")

        for conn in node.get("connections", []):
            target = conn.get("target")
            ctype = conn.get("type")
            if target not in by_id:
                errors.append(f"{cid}: unknown connection target '{target}'.")
            if ctype not in VALID_CONNECTION_TYPES:
                errors.append(f"{cid}: invalid connection type '{ctype}'.")

        for tid in node.get("plot_threads", []):
            if tid not in threads:
                errors.append(f"{cid}: unknown plot_thread '{tid}'.")

    # Kahn's topological sort on prerequisites (prereq -> dependent)
    in_degree: dict[str, int] = {cid: 0 for cid in by_id}
    dependents: dict[str, list[str]] = defaultdict(list)
    for cid, node in by_id.items():
        for prereq in node.get("prerequisites", []):
            if prereq in by_id and prereq != cid:
                dependents[prereq].append(cid)
                in_degree[cid] += 1

    queue = deque(sorted(cid for cid, deg in in_degree.items() if deg == 0))
    topo_order: list[str] = []
    while queue:
        curr = queue.popleft()
        topo_order.append(curr)
        for nxt in sorted(dependents[curr]):
            in_degree[nxt] -= 1
            if in_degree[nxt] == 0:
                queue.append(nxt)

    if len(topo_order) != len(by_id):
        cycled = sorted(set(by_id.keys()) - set(topo_order))
        errors.append(f"Cycle detected in prerequisites involving: {', '.join(cycled)}.")

    return errors, by_id, topo_order


def compute_summary(
    by_id: dict[str, dict[str, Any]], today: dt.date
) -> dict[str, Any]:
    counts = {s: 0 for s in ["mastered", "solid", "learning", "surveyed", "rusty", "gap", "unknown"]}
    dependents: dict[str, list[str]] = defaultdict(list)
    for cid, node in by_id.items():
        counts[node["status"]] += 1
        for prereq in node["prerequisites"]:
            dependents[prereq].append(cid)

    analysis_nodes = [n for n in by_id.values() if n["domain"] == "schroder-analysis"]
    pass1_covered = sum(1 for n in analysis_nodes if n["status"] in {"surveyed", "learning", "solid", "mastered"})
    pass2_solid = sum(1 for n in analysis_nodes if n["status"] in {"solid", "mastered"})

    active_gaps = [
        node
        for node in by_id.values()
        if node["status"] in BLOCKING_STATUSES
    ]
    ready_next = [
        node
        for node in by_id.values()
        if node["status"] in {"unknown", "rusty", "gap", "learning", "surveyed"}
        and all(by_id[p]["status"] in READY_PREREQ_STATUSES for p in node["prerequisites"])
    ]
    due_reviews = []
    for node in by_id.values():
        nr = node.get("next_review")
        if nr:
            try:
                nr_date = dt.date.fromisoformat(nr)
                if nr_date <= today:
                    implicit_pulses = [
                        dep for dep in dependents.get(node["id"], [])
                        if by_id[dep]["status"] in READY_PREREQ_STATUSES
                    ]
                    due_reviews.append((node, nr_date, implicit_pulses))
            except ValueError:
                pass

    return {
        "total": len(by_id),
        "counts": counts,
        "analysis_total": len(analysis_nodes),
        "pass1_covered": pass1_covered,
        "pass2_solid": pass2_solid,
        "active_gaps": active_gaps,
        "ready_next": ready_next,
        "due_reviews": due_reviews,
        "dependents": dependents,
    }


def render_markdown(data: dict[str, Any], by_id: dict[str, dict[str, Any]], today: dt.date) -> str:
    summary = compute_summary(by_id, today)
    counts = summary["counts"]
    threads = data.get("plot_threads", {})

    lines: list[str] = [
        "# Knowledge Map Dashboard",
        "",
        f"> Auto-generated from `knowledge-map/concepts.json` (last updated: `{data.get('updated_at', today.isoformat())}`). Do not hand-edit tables; run `python3 scripts/map_check.py --sync-md` after updating `concepts.json`.",
        "",
        "## Two-Pass Spiral Progress",
        "",
        f"- **Pass 1 — Reading-Arc Coverage (`surveyed+`)**: **{summary['pass1_covered']} / {summary['analysis_total']}** Schröder concepts",
        f"- **Pass 2 — Active Proof Mastery (`solid+`)**: **{summary['pass2_solid']} / {summary['analysis_total']}** Schröder concepts",
        "",
        "## Phase Architecture Overview",
        "",
        "```mermaid",
        "flowchart LR",
        '    P0["0. Prerequisites"] --> P1["1. Foundations & Completeness"]',
        '    P1 --> P2["2. Sequences & Series"]',
        '    P2 --> P3["3. Continuity & 1D Calculus"]',
        '    P3 --> P4["4. Riemann, Function Series & Fourier"]',
        '    P4 --> P5["5. Metric & Topological Spaces"]',
        '    P5 --> P6["6. Multivariable R^n Calculus"]',
        '    P6 --> P7["7. Multivariable Integrals & Forms"]',
        '    P5 --> P8["8. Measure, Lebesgue & Functional Analysis"]',
        '    P7 --> P8',
        "```",
        "",
        "## Status Overview",
        "",
        f"Total concepts tracked: **{summary['total']}**",
        "",
        "| Status | Count | Meaning |",
        "| :--- | ---: | :--- |",
        f"| `mastered` | {counts['mastered']} | Independent Tier 4+ proof mastery & cross-thread synthesis |",
        f"| `solid` | {counts['solid']} | Clean definition recall & Tier 3 execution; unlocks Pass 2 dependents |",
        f"| `learning` | {counts['learning']} | Currently active in Pass 2 lessons / scaffolded proof practice |",
        f"| `surveyed` | {counts['surveyed']} | Pass 1 reading briefing & quick-check complete (follows arguments) |",
        f"| `rusty` | {counts['rusty']} | Previously seen, needs quick bridge/warm-up |",
        f"| `gap` | {counts['gap']} | Active prerequisite gap blocking Pass 2 downstream concepts |",
        f"| `unknown` | {counts['unknown']} | Not yet diagnosed or started |",
        "",
        "## Active Gaps & Blockers",
        "",
    ]

    if summary["active_gaps"]:
        lines.append("| ID | Concept | Status | Downstream Concepts Blocked |")
        lines.append("| :--- | :--- | :--- | :--- |")
        for node in summary["active_gaps"]:
            blocked = ", ".join(sorted(summary["dependents"].get(node["id"], []))) or "—"
            lines.append(f"| `{node['id']}` | {node['title']} | `{node['status']}` | {blocked} |")
    else:
        lines.append("No active `gap` or `rusty` blockers recorded yet. Run Baseline Diagnostic 0 (`diagnostics/00-baseline-diagnostic.md`) to seed your initial state.")

    lines.extend(["", "## Ready to Learn Next (Prerequisites Solid)", ""])
    if summary["ready_next"]:
        lines.append("| ID | Concept | Phase | Current Status | Prerequisites |")
        lines.append("| :--- | :--- | :--- | :--- | :--- |")
        for node in summary["ready_next"]:
            prereqs = ", ".join(f"`{p}`" for p in node["prerequisites"]) or "None (Root)"
            lines.append(f"| `{node['id']}` | {node['title']} | {node['phase']} | `{node['status']}` | {prereqs} |")
    else:
        lines.append("No concepts unlocked yet (all root prerequisites are currently `unknown` or completed).")

    lines.extend(["", "## Spaced Deep Review Due", ""])
    if summary["due_reviews"]:
        lines.append("| ID | Concept | Due Date | Implicit Pulses (Solid/Mastered Dependents) |")
        lines.append("| :--- | :--- | :--- | :--- |")
        for node, nr_date, pulses in summary["due_reviews"]:
            pulse_str = ", ".join(f"`{p}`" for p in pulses) if pulses else "None"
            lines.append(f"| `{node['id']}` | {node['title']} | `{nr_date.isoformat()}` | {pulse_str} |")
    else:
        lines.append("No spaced deep reviews are currently due.")

    lines.extend(["", "## Master Plot Threads", ""])
    lines.append("| Thread ID | Arc | Summary |")
    lines.append("| :--- | :--- | :--- |")
    for tid, tinfo in threads.items():
        lines.append(f"| `{tid}` | **{tinfo['title']}** | {tinfo['summary']} |")

    # Group concepts by phase preserving insertion order of phases
    phases: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for node in data["concepts"]:
        phases[node["phase"]].append(node)

    lines.extend(["", "## Full Concept Map by Phase", ""])
    for phase_name, nodes in phases.items():
        lines.extend([
            f"### {phase_name}",
            "",
            "| ID | Concept | Status | Conf | Prerequisites | Plot Threads | Portals Beyond Analysis |",
            "| :--- | :--- | :--- | :---: | :--- | :--- | :--- |",
        ])
        for node in nodes:
            prereqs = ", ".join(f"`{p}`" for p in node["prerequisites"]) or "—"
            pthreads = ", ".join(f"`{t.replace('thread-', '')}`" for t in node["plot_threads"]) or "—"
            portals = ", ".join(node["branch_portals"]) or "—"
            parent_tag = f" *(child of `{node['parent_id']}`)*" if node.get("parent_id") else ""
            lines.append(
                f"| `{node['id']}` | {node['title']}{parent_tag} | `{node['status']}` | {node['confidence']}/5 | {prereqs} | {pthreads} | {portals} |"
            )
        lines.append("")

    return "\n".join(lines)


def split_concept(
    data: dict[str, Any],
    by_id: dict[str, dict[str, Any]],
    parent_id: str,
    subspecs: list[str],
    rewire_downstream: bool,
    dry_run: bool,
) -> int:
    if parent_id not in by_id:
        print(f"ERROR: Parent concept '{parent_id}' not found.", file=sys.stderr)
        return 1
    if len(subspecs) < 2:
        print("ERROR: --split requires at least 2 SUB_ID:Title specs.", file=sys.stderr)
        return 1

    parsed_subs: list[tuple[str, str]] = []
    for spec in subspecs:
        if ":" not in spec:
            print(f"ERROR: Invalid split spec '{spec}'. Expected SUB_ID:Title.", file=sys.stderr)
            return 1
        sid, title = spec.split(":", 1)
        sid = sid.strip()
        title = title.strip()
        if not sid or not title:
            print(f"ERROR: Empty sub-ID or title in '{spec}'.", file=sys.stderr)
            return 1
        if sid in by_id:
            print(f"ERROR: Sub-concept ID '{sid}' already exists.", file=sys.stderr)
            return 1
        parsed_subs.append((sid, title))

    new_data = copy.deepcopy(data)
    concepts = new_data["concepts"]
    parent_idx = next(i for i, c in enumerate(concepts) if c["id"] == parent_id)
    parent = concepts[parent_idx]

    sub_ids = [sid for sid, _ in parsed_subs]
    new_nodes = []
    for sid, title in parsed_subs:
        child = {
            "id": sid,
            "title": title,
            "domain": parent["domain"],
            "phase": parent["phase"],
            "parent_id": parent_id,
            "prerequisites": list(parent["prerequisites"]),
            "connections": [],
            "plot_threads": list(parent["plot_threads"]),
            "branch_portals": list(parent["branch_portals"]),
            "status": parent["status"],
            "confidence": parent["confidence"],
            "last_reviewed": parent["last_reviewed"],
            "review_interval_days": parent["review_interval_days"],
            "next_review": parent["next_review"],
            "notes": f"Split from {parent_id}: {parent['title']}",
            "materials": [],
        }
        new_nodes.append(child)

    # Insert children immediately after parent
    concepts[parent_idx + 1 : parent_idx + 1] = new_nodes

    rewired_count = 0
    if rewire_downstream:
        for node in concepts:
            if node["id"] in sub_ids or node["id"] == parent_id:
                continue
            if parent_id in node["prerequisites"]:
                updated_prereqs: list[str] = []
                for p in node["prerequisites"]:
                    if p == parent_id:
                        updated_prereqs.extend(sub_ids)
                    else:
                        updated_prereqs.append(p)
                node["prerequisites"] = updated_prereqs
                rewired_count += 1

    errors, _, _ = validate_graph(new_data)
    if errors:
        print("ERROR: Split produced invalid graph:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    mode_tag = "[DRY RUN] " if dry_run else ""
    print(f"{mode_tag}Split '{parent_id}' ({parent['title']}) into {len(new_nodes)} sub-concepts:")
    for sid, title in parsed_subs:
        print(f"  + {sid}: {title}")
    if rewire_downstream:
        print(f"{mode_tag}Rewired prerequisites on {rewired_count} downstream concept(s).")

    if not dry_run:
        save_data(new_data)
        print(f"Updated {CONCEPTS_PATH}. Run --sync-md to refresh KNOWLEDGE_MAP.md.")
    return 0


def survey_phase(
    data: dict[str, Any],
    phase_num: int,
    today: dt.date,
    dry_run: bool,
) -> int:
    """Promote 'unknown' concepts in a Schröder phase (1..8) to 'surveyed' without downgrading existing progress."""
    new_data = copy.deepcopy(data)
    prefix = f"{phase_num}."
    matched = [
        n
        for n in new_data["concepts"]
        if n.get("domain") == "schroder-analysis" and str(n.get("phase", "")).startswith(prefix)
    ]
    if not matched:
        print(f"ERROR: No schroder-analysis concepts found for phase {phase_num}.", file=sys.stderr)
        return 1

    promoted: list[str] = []
    skipped: list[str] = []
    next_rev = (today + dt.timedelta(days=14)).isoformat()
    for node in matched:
        if node["status"] == "unknown":
            node["status"] = "surveyed"
            node["confidence"] = max(int(node.get("confidence", 0)), 2)
            node["last_reviewed"] = today.isoformat()
            node["review_interval_days"] = 14
            node["next_review"] = next_rev
            if not str(node.get("notes", "")).strip():
                node["notes"] = "Pass 1 Fast-Pass briefing & quick-check completed."
            promoted.append(node["id"])
        else:
            skipped.append(f"{node['id']} ({node['status']})")

    errors, _, _ = validate_graph(new_data)
    if errors:
        print("ERROR: survey_phase produced invalid graph:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    mode_tag = "[DRY RUN] " if dry_run else ""
    print(f"{mode_tag}Phase {phase_num} survey promotion: {len(promoted)} promoted to 'surveyed', {len(skipped)} preserved.")
    if promoted:
        print(f"  + Promoted: {', '.join(promoted)}")
    if skipped:
        print(f"  = Preserved: {', '.join(skipped)}")

    if not dry_run:
        save_data(new_data)
        print(f"Updated {CONCEPTS_PATH}. Run --sync-md to refresh KNOWLEDGE_MAP.md.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Validate, sync, review, survey, and split the math-study knowledge graph."
    )
    parser.add_argument("--check", action="store_true", help="Validate DAG and print status summary.")
    parser.add_argument("--sync-md", action="store_true", help="Regenerate KNOWLEDGE_MAP.md from concepts.json.")
    parser.add_argument("--review-due", action="store_true", help="List concepts due for spaced deep review.")
    parser.add_argument(
        "--survey-phase",
        type=int,
        choices=range(1, 9),
        metavar="PHASE",
        help="Promote 'unknown' concepts in Schröder Phase N (1..8) to 'surveyed'.",
    )
    parser.add_argument(
        "--split",
        nargs="+",
        metavar=("PARENT_ID", "SUB_ID:Title"),
        help="Split PARENT_ID into fine-grained child nodes: --split PARENT_ID ID1:Title1 ID2:Title2",
    )
    parser.add_argument(
        "--rewire-downstream",
        action="store_true",
        help="When splitting, replace PARENT_ID in downstream prerequisites with the new sub-IDs.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview --split or --survey-phase without modifying concepts.json.",
    )
    args = parser.parse_args()

    if not any([args.check, args.sync_md, args.review_due, args.split, args.survey_phase is not None]):
        args.check = True

    data = load_data()
    errors, by_id, topo_order = validate_graph(data)
    today = dt.date.today()

    if errors:
        print("VALIDATION FAILED:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    if args.split:
        parent_id, *subspecs = args.split
        return split_concept(
            data,
            by_id,
            parent_id,
            subspecs,
            rewire_downstream=args.rewire_downstream,
            dry_run=args.dry_run,
        )

    if args.survey_phase is not None:
        return survey_phase(data, args.survey_phase, today, dry_run=args.dry_run)

    summary = compute_summary(by_id, today)

    if args.check:
        prereq_count = sum(1 for c in by_id.values() if c["domain"] == "prereq")
        track_count = sum(1 for c in by_id.values() if c["domain"] == "schroder-analysis")
        print(
            f"OK: {summary['total']} concepts ({prereq_count} prerequisites, {track_count} Schroder analysis), "
            f"0 broken references, 0 cycles (topological sort length={len(topo_order)})."
        )
        print(
            f"Pass 1 arc (surveyed+): {summary['pass1_covered']}/{summary['analysis_total']} | "
            f"Pass 2 mastery (solid+): {summary['pass2_solid']}/{summary['analysis_total']}"
        )
        print("Status counts:", ", ".join(f"{k}={v}" for k, v in summary["counts"].items()))
        if summary["active_gaps"]:
            print("Active gaps/rusty:", ", ".join(c["id"] for c in summary["active_gaps"]))
        else:
            print("Active gaps/rusty: none")
        if summary["ready_next"]:
            print("Ready next (first 8):", ", ".join(c["id"] for c in summary["ready_next"][:8]))
        else:
            print("Ready next: root prerequisites need assessment (run Baseline Diagnostic 0)")
        print(f"Reviews due: {len(summary['due_reviews'])}")

    if args.review_due:
        if summary["due_reviews"]:
            print(f"Concepts due for deep review as of {today.isoformat()}:")
            for node, nr_date, pulses in summary["due_reviews"]:
                pulse_note = f" | implicit pulses from: {', '.join(pulses)}" if pulses else ""
                print(f"  - {node['id']}: {node['title']} (due {nr_date.isoformat()}{pulse_note})")
        else:
            print(f"No concepts due for deep review as of {today.isoformat()}.")

    if args.sync_md:
        md = render_markdown(data, by_id, today)
        DASHBOARD_PATH.write_text(md + "\n", encoding="utf-8")
        print(f"Synced {DASHBOARD_PATH} ({summary['total']} concepts).")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
