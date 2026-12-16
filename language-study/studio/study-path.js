/* Study Path view: continuous zero-daily-cap progression across Units -> Arcs -> Steps */
(function () {
  const LS = window.LanguageStudio;
  if (!LS) return;

  let studyPathSeq = 0;
  let selectedUnitId = null;
  let lastRenderedLang = null;

  function getContainer() {
    return document.getElementById("viewStudyPath");
  }

  function classifyStep(step) {
    const t = String(step.type || "").toLowerCase();
    if (t === "lab" || t === "concept_lab") return "lab";
    if (t === "review") {
      if (step.drill_set || step.mode === "review" || Array.isArray(step.target_grammar)) {
        return "drill";
      }
      if (step.passage_id) return "passage";
      if (typeof step.grammar_id === "string" && step.grammar_id.trim()) return "lab";
      return "drill";
    }
    if (t === "passage" || t === "reading" || t === "listening") return "passage";
    if (t === "drill" || t === "drills" || t === "drill_set" || t === "practice") return "drill";
    if (step.passage_id) return "passage";
    if (step.drill_set) return "drill";
    if (typeof step.grammar_id === "string" && step.grammar_id.trim()) return "lab";
    return "unknown";
  }

  function stepBadgeInfo(step) {
    const kind = classifyStep(step);
    if (kind === "lab") {
      return { label: "Concept Lab", cls: "accent", action: "Open Lab →" };
    }
    if (kind === "passage") {
      const mode = step.mode || (String(step.type || "").toLowerCase() === "listening" ? "listening" : "reading");
      return {
        label: mode === "listening" ? "Passage (Listening)" : "Passage (Reading)",
        cls: "ok",
        action: mode === "listening" ? "Listen Passage →" : "Read Passage →",
      };
    }
    if (kind === "drill") {
      return { label: "Practice Drills", cls: "warn", action: "Start Drills →" };
    }
    return { label: step.type || "Step", cls: "", action: "Open →" };
  }

  function flattenSteps(studyPath) {
    const out = [];
    for (const unit of studyPath?.units || []) {
      for (const arc of unit.arcs || []) {
        for (const step of arc.steps || []) {
          out.push({ unit, arc, step });
        }
      }
    }
    return out;
  }

  function resolveResumeEntry(flatSteps, studyState) {
    if (!flatSteps.length) return null;
    const completed = new Set(studyState?.completed_steps || []);
    const cursorStepId = studyState?.cursor?.step_id;
    if (cursorStepId) {
      const found = flatSteps.find((x) => x.step.id === cursorStepId);
      if (found && !completed.has(found.step.id)) return found;
    }
    const firstIncomplete = flatSteps.find((x) => !completed.has(x.step.id));
    return firstIncomplete || flatSteps[0];
  }

  function buildNextCursor(flatSteps, currentStepId) {
    const idx = flatSteps.findIndex((x) => x.step.id === currentStepId);
    if (idx >= 0 && idx + 1 < flatSteps.length) {
      const curStep = flatSteps[idx].step;
      const nxt = flatSteps[idx + 1];
      const patch = {
        unit_id: nxt.unit.id,
        arc_id: nxt.arc.id,
        step_id: nxt.step.id,
      };
      if (nxt.step.passage_id) {
        patch.passage_id = nxt.step.passage_id;
        patch.sentence_idx = 0;
      }
      if (nxt.step.drill_set) {
        patch.drill_set = nxt.step.drill_set;
        patch.drill_idx = 0;
      } else if (classifyStep(curStep) === "drill") {
        patch.drill_idx = 0;
      }
      return patch;
    }
    return null;
  }

  function selectUnit(unitId) {
    selectedUnitId = unitId || null;
    render();
  }

  function launchStep(entry) {
    const { unit, arc, step } = entry;
    if (unit?.id) selectedUnitId = unit.id;
    const kind = classifyStep(step);
    const cur = LS.getState().studyState?.cursor || {};
    const cursorPatch = {
      unit_id: unit.id,
      arc_id: arc.id,
      step_id: step.id,
    };

    if (kind === "lab") {
      const labGrammarId =
        typeof step.grammar_id === "string" && step.grammar_id.trim()
          ? step.grammar_id.trim()
          : typeof step.target_grammar === "string" && step.target_grammar.trim()
            ? step.target_grammar.trim()
            : null;
      if (!labGrammarId) {
        LS.saveCursor(cursorPatch).catch(() => {});
        LS.startPractice({ mode: "review", stepId: step.id });
        return;
      }
      LS.saveCursor(cursorPatch).catch(() => {});
      LS.openLab(labGrammarId, { stepId: step.id });
      return;
    }

    if (kind === "passage") {
      const mode =
        step.mode ||
        (String(step.type || "").toLowerCase() === "listening" ? "listening" : "reading");
      const passagePatch = { ...cursorPatch };
      if (step.passage_id) {
        passagePatch.passage_id = step.passage_id;
        if (step.passage_id !== cur.passage_id) {
          passagePatch.sentence_idx = 0;
        }
      }
      LS.saveCursor(passagePatch).catch(() => {});
      LS.openPassageStep(step.passage_id, mode, step.id);
      return;
    }

    if (kind === "drill") {
      const drillPatch = { ...cursorPatch };
      if (step.drill_set) {
        drillPatch.drill_set = step.drill_set;
        if (step.drill_set !== cur.drill_set) {
          drillPatch.drill_idx = 0;
        }
      }
      LS.saveCursor(drillPatch).catch(() => {});
      const singleGrammar =
        !step.drill_set && typeof (step.target_grammar || step.grammar_id) === "string"
          ? step.target_grammar || step.grammar_id
          : undefined;
      const mode =
        step.mode ||
        (String(step.type || "").toLowerCase() === "review" ? "review" : undefined);
      LS.startPractice({
        set: step.drill_set || undefined,
        grammar: singleGrammar,
        mode,
        stepId: step.id,
      });
      return;
    }

    LS.showToast("This step type does not have an interactive target yet.");
  }

  async function toggleStepDone(entry, isCurrentlyDone, flatSteps) {
    const state = LS.getState();
    const reqLang = state.lang;
    const nextCursor = !isCurrentlyDone ? buildNextCursor(flatSteps, entry.step.id) : null;
    try {
      const resp = await LS.api(`/api/${reqLang}/progress/step`, {
        method: "POST",
        body: {
          step_id: entry.step.id,
          completed: !isCurrentlyDone,
          next_cursor: nextCursor || undefined,
        },
      });
      if (reqLang !== LS.getState().lang) return;
      if (resp?.study_state) {
        state.studyState = resp.study_state;
        if (state.studyPathData) state.studyPathData.study_state = resp.study_state;
      }
      render();
      LS.showToast(!isCurrentlyDone ? `Completed "${entry.step.title}"` : `Marked "${entry.step.title}" incomplete`);
    } catch (err) {
      LS.showToast(`Could not update step: ${err.message}`);
    }
  }

  async function load() {
    const container = getContainer();
    if (!container) return;
    const state = LS.getState();
    const mySeq = ++studyPathSeq;
    const reqLang = state.lang;
    if (reqLang !== lastRenderedLang) {
      selectedUnitId = null;
      lastRenderedLang = reqLang;
    }
    try {
      const resp = await LS.api(`/api/${reqLang}/study-path`);
      if (mySeq !== studyPathSeq || reqLang !== LS.getState().lang) return;
      state.studyPathData = resp;
      state.studyState = resp?.study_state || null;
      if (resp?.stats) LS.updateHeaderStats(resp.stats);
      render();
    } catch (err) {
      if (mySeq !== studyPathSeq || reqLang !== LS.getState().lang) return;
      container.innerHTML = `<div class="card empty-state">Could not load study path: ${LS.escapeHtml(err.message)}</div>`;
    }
  }

  function render() {
    const container = getContainer();
    if (!container) return;
    const state = LS.getState();
    if (state.lang !== lastRenderedLang) {
      selectedUnitId = null;
      lastRenderedLang = state.lang;
    }
    const sp = state.studyPathData?.study_path;
    const studyState = state.studyState || state.studyPathData?.study_state || {
      cursor: {},
      completed_steps: [],
      drill_srs: {},
    };
    const units = sp?.units || [];

    if (!units.length) {
      selectedUnitId = null;
      container.innerHTML = `
        <div class="card empty-state">
          <h2 style="margin-top:0">No Study Path Yet for ${LS.escapeHtml(state.lang)}</h2>
          <p>You can still jump directly into Passages, Grammar Map, or generate a Next Content Brief.</p>
          <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:12px">
            <button type="button" class="primary" data-fallback-view="reader">Open Reader</button>
            <button type="button" class="ghost" data-fallback-view="grammar">Open Grammar Map</button>
            <button type="button" class="ghost open-next-brief-btn">Next Content Brief</button>
          </div>
        </div>
      `;
      for (const btn of container.querySelectorAll("[data-fallback-view]")) {
        btn.addEventListener("click", () => LS.switchView(btn.dataset.fallbackView));
      }
      container.querySelector(".open-next-brief-btn")?.addEventListener("click", () => LS.openNextBriefModal());
      return;
    }

    const flatSteps = flattenSteps(sp);
    const completedSet = new Set(studyState.completed_steps || []);
    const totalSteps = flatSteps.length;
    const doneSteps = flatSteps.filter((x) => completedSet.has(x.step.id)).length;
    const pct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;
    const resumeEntry = resolveResumeEntry(flatSteps, studyState);
    const allDone = totalSteps > 0 && doneSteps === totalSteps;

    const selectedUnit = selectedUnitId ? units.find((u) => u.id === selectedUnitId) || null : null;
    if (selectedUnitId && !selectedUnit) {
      selectedUnitId = null;
    }

    container.innerHTML = "";

    /* -------- Level 1: Units Overview -------- */
    if (!selectedUnit) {
      let ctaLabel = "Start Step 1 →";
      if (resumeEntry) {
        if (allDone) ctaLabel = `Review: ${resumeEntry.step.title} →`;
        else if (doneSteps > 0 || studyState?.cursor?.step_id) ctaLabel = `Continue: ${resumeEntry.step.title} →`;
        else ctaLabel = `Start Step 1: ${resumeEntry.step.title} →`;
      }

      const hero = document.createElement("section");
      hero.className = "card path-hero";
      hero.innerHTML = `
        <div class="path-hero-info">
          <div class="path-hero-title-row">
            <h2>Curriculum Units</h2>
            <span class="meta-badge accent">${units.length} ${units.length === 1 ? "Unit" : "Units"} · Zero Daily Cap</span>
          </div>
          <p class="path-hero-desc">Choose a unit to explore its Acts and individual lessons, or resume directly from your active step cursor.</p>
          <div class="path-progress-meta">
            <span>${doneSteps} / ${totalSteps} steps completed (${pct}%)</span>
            ${resumeEntry ? `<span>Cursor: ${LS.escapeHtml(resumeEntry.unit.title)} · ${LS.escapeHtml(resumeEntry.step.title)}</span>` : ""}
          </div>
          <div class="path-progress-track" aria-hidden="true">
            <div class="path-progress-fill" style="width:${pct}%"></div>
          </div>
        </div>
        <div class="path-hero-actions">
          ${resumeEntry ? `<button type="button" class="primary big-btn" id="spContinueBtn">${LS.escapeHtml(ctaLabel)}</button>` : ""}
          <button type="button" class="ghost open-next-brief-btn">Next Content Brief</button>
        </div>
      `;
      hero.querySelector("#spContinueBtn")?.addEventListener("click", () => {
        if (resumeEntry) launchStep(resumeEntry);
      });
      hero.querySelector(".open-next-brief-btn")?.addEventListener("click", () => LS.openNextBriefModal());
      container.appendChild(hero);

      const unitGrid = document.createElement("div");
      unitGrid.className = "unit-grid";
      unitGrid.setAttribute("aria-label", "Study Units");

      units.forEach((unit, uIdx) => {
        const unitArcs = unit.arcs || [];
        const unitSteps = unitArcs.flatMap((a) => a.steps || []);
        const unitDone = unitSteps.filter((s) => completedSet.has(s.id)).length;
        const unitTotal = unitSteps.length;
        const unitPct = unitTotal > 0 ? Math.round((unitDone / unitTotal) * 100) : 0;
        const unitAllDone = unitTotal > 0 && unitDone === unitTotal;
        const isCurrentUnit = resumeEntry?.unit?.id === unit.id;

        const arcChipsHtml = unitArcs
          .map((arc) => {
            const arcSteps = arc.steps || [];
            const arcDoneCount = arcSteps.filter((s) => completedSet.has(s.id)).length;
            const arcIsDone = arcSteps.length > 0 && arcDoneCount === arcSteps.length;
            const arcIsCurrent = !arcIsDone && arcSteps.some((s) => resumeEntry?.step?.id === s.id);
            const chipCls = arcIsDone ? "is-done" : arcIsCurrent ? "is-current" : "";
            return `<span class="unit-arc-chip ${chipCls}">${LS.escapeHtml(arc.title || arc.id)} (${arcDoneCount}/${arcSteps.length})</span>`;
          })
          .join("");

        const card = document.createElement("article");
        card.className = "unit-card" + (isCurrentUnit ? " is-current" : "");
        card.dataset.unitId = unit.id;
        card.innerHTML = `
          <div class="unit-card-head">
            <div>
              <div class="unit-card-eyebrow">Unit ${uIdx + 1} · ${unitArcs.length} ${unitArcs.length === 1 ? "Act" : "Acts"}</div>
              <h3>${LS.escapeHtml(unit.title || unit.id)}</h3>
            </div>
            <span class="meta-badge ${unitAllDone ? "ok" : isCurrentUnit ? "accent" : ""}">
              ${unitDone} / ${unitTotal} steps
            </span>
          </div>
          ${unit.description ? `<p class="unit-card-desc">${LS.escapeHtml(unit.description)}</p>` : ""}
          <div class="path-progress-track" aria-hidden="true">
            <div class="path-progress-fill" style="width:${unitPct}%"></div>
          </div>
          ${arcChipsHtml ? `<div class="unit-arc-preview">${arcChipsHtml}</div>` : ""}
          <div class="unit-card-footer">
            <span class="meta-badge ${unitAllDone ? "ok" : isCurrentUnit ? "accent" : ""}">
              ${unitAllDone ? "✓ Completed" : isCurrentUnit ? "Active Unit" : `${unitPct}% done`}
            </span>
            <button type="button" class="${isCurrentUnit ? "primary" : "ghost"} open-unit-btn">
              Open Unit &amp; Choose Act →
            </button>
          </div>
        `;
        card.addEventListener("click", (ev) => {
          if (window.getSelection?.()?.toString()) return;
          if (ev.target.closest("a")) return;
          selectUnit(unit.id);
        });
        unitGrid.appendChild(card);
      });

      container.appendChild(unitGrid);
      return;
    }

    /* -------- Level 2: Unit Detail -> Acts -> Steps -------- */
    const uIdx = units.findIndex((u) => u.id === selectedUnit.id);
    const unitArcs = selectedUnit.arcs || [];
    const unitFlat = [];
    for (const arc of unitArcs) {
      for (const step of arc.steps || []) {
        unitFlat.push({ unit: selectedUnit, arc, step });
      }
    }
    const unitDone = unitFlat.filter((x) => completedSet.has(x.step.id)).length;
    const unitTotal = unitFlat.length;
    const unitPct = unitTotal > 0 ? Math.round((unitDone / unitTotal) * 100) : 0;
    const unitAllDone = unitTotal > 0 && unitDone === unitTotal;
    const unitResume =
      resumeEntry && resumeEntry.unit.id === selectedUnit.id
        ? resumeEntry
        : unitFlat.find((x) => !completedSet.has(x.step.id)) || unitFlat[0] || null;

    let unitCtaLabel = "Start Act 1 →";
    if (unitResume) {
      if (unitAllDone) unitCtaLabel = `Review: ${unitResume.step.title} →`;
      else if (unitDone > 0 || studyState?.cursor?.unit_id === selectedUnit.id) {
        unitCtaLabel = `Continue: ${unitResume.step.title} →`;
      } else {
        unitCtaLabel = `Start Step 1: ${unitResume.step.title} →`;
      }
    }

    const navBar = document.createElement("div");
    navBar.className = "unit-nav-bar";
    navBar.innerHTML = `
      <button type="button" class="ghost" id="spBackToUnitsBtn">← All Units (${units.length})</button>
      <div class="unit-switcher-pills">
        ${units
          .map(
            (u, idx) =>
              `<button type="button" class="unit-switcher-pill ${u.id === selectedUnit.id ? "is-active" : ""}" data-switch-unit="${LS.escapeHtml(u.id)}">Unit ${idx + 1}</button>`
          )
          .join("")}
      </div>
    `;
    navBar.querySelector("#spBackToUnitsBtn")?.addEventListener("click", () => selectUnit(null));
    for (const pill of navBar.querySelectorAll("[data-switch-unit]")) {
      pill.addEventListener("click", () => selectUnit(pill.dataset.switchUnit));
    }
    container.appendChild(navBar);

    const hero = document.createElement("section");
    hero.className = "card path-hero";
    hero.innerHTML = `
      <div class="path-hero-info">
        <div class="path-hero-title-row">
          <h2>${LS.escapeHtml(selectedUnit.title || selectedUnit.id)}</h2>
          <span class="meta-badge accent">Unit ${uIdx + 1} · ${unitArcs.length} ${unitArcs.length === 1 ? "Act" : "Acts"}</span>
        </div>
        <p class="path-hero-desc">${LS.escapeHtml(selectedUnit.description || "")}</p>
        <div class="path-progress-meta">
          <span>${unitDone} / ${unitTotal} steps completed (${unitPct}%)</span>
          ${unitResume ? `<span>Cursor: ${LS.escapeHtml(unitResume.step.title)}</span>` : ""}
        </div>
        <div class="path-progress-track" aria-hidden="true">
          <div class="path-progress-fill" style="width:${unitPct}%"></div>
        </div>
      </div>
      <div class="path-hero-actions">
        ${unitResume ? `<button type="button" class="primary big-btn" id="spContinueBtn">${LS.escapeHtml(unitCtaLabel)}</button>` : ""}
        <button type="button" class="ghost open-next-brief-btn">Next Content Brief</button>
      </div>
    `;
    hero.querySelector("#spContinueBtn")?.addEventListener("click", () => {
      if (unitResume) launchStep(unitResume);
    });
    hero.querySelector(".open-next-brief-btn")?.addEventListener("click", () => LS.openNextBriefModal());
    container.appendChild(hero);

    const arcList = document.createElement("div");
    arcList.className = "arc-list";

    let unitStepNumber = 0;
    for (const arc of unitArcs) {
      const arcSteps = arc.steps || [];
      const arcDoneCount = arcSteps.filter((s) => completedSet.has(s.id)).length;
      const arcAllDone = arcSteps.length > 0 && arcDoneCount === arcSteps.length;
      const arcResumeStep =
        unitResume?.arc?.id === arc.id
          ? unitResume.step
          : arcSteps.find((s) => !completedSet.has(s.id)) || arcSteps[0] || null;
      const arcCtaLabel = arcAllDone ? "Review Act →" : arcDoneCount > 0 ? "Continue Act →" : "Start Act →";

      const arcCard = document.createElement("section");
      arcCard.className = "card arc-card";
      arcCard.dataset.arcId = arc.id;
      arcCard.innerHTML = `
        <div class="arc-header">
          <div>
            <h3>${LS.escapeHtml(arc.title || arc.id)}</h3>
            ${arc.description ? `<p class="arc-desc">${LS.escapeHtml(arc.description)}</p>` : ""}
          </div>
          <div class="arc-header-actions">
            <span class="meta-badge ${arcAllDone ? "ok" : "accent"}">
              ${arcDoneCount} / ${arcSteps.length} done
            </span>
            ${
              arcResumeStep
                ? `<button type="button" class="${unitResume?.arc?.id === arc.id && !arcAllDone ? "primary" : "ghost"} mini-btn arc-start-btn">${LS.escapeHtml(arcCtaLabel)}</button>`
                : ""
            }
          </div>
        </div>
        <div class="step-list"></div>
      `;

      arcCard.querySelector(".arc-start-btn")?.addEventListener("click", () => {
        if (arcResumeStep) launchStep({ unit: selectedUnit, arc, step: arcResumeStep });
      });

      const stepListEl = arcCard.querySelector(".step-list");
      for (const step of arcSteps) {
        unitStepNumber += 1;
        const entry = { unit: selectedUnit, arc, step };
        const isDone = completedSet.has(step.id);
        const isCurrent = unitResume?.step?.id === step.id;
        const badge = stepBadgeInfo(step);
        const rawGrammarTag = step.grammar_id || step.target_grammar;
        const grammarTag = Array.isArray(rawGrammarTag) ? rawGrammarTag.join(", ") : rawGrammarTag;

        const row = document.createElement("div");
        row.className = "step-row" + (isDone ? " completed" : "") + (isCurrent ? " current" : "");
        row.dataset.stepId = step.id;

        row.innerHTML = `
          <div class="step-index-dot" title="${isDone ? "Completed" : `Step ${unitStepNumber}`}">
            ${isDone ? "✓" : String(unitStepNumber)}
          </div>
          <div class="step-main">
            <div class="step-meta-row">
              <span class="meta-badge step-type-badge ${badge.cls}">${LS.escapeHtml(badge.label)}</span>
              ${step.estimated_minutes ? `<span class="info-chip">~${Number(step.estimated_minutes)} min</span>` : ""}
              ${grammarTag ? `<span class="info-chip">${LS.escapeHtml(grammarTag)}</span>` : ""}
              ${isCurrent && !isDone ? `<span class="meta-badge accent">Active Cursor</span>` : ""}
            </div>
            <div class="step-title">${LS.escapeHtml(step.title || step.id)}</div>
            ${step.subtitle ? `<div class="step-subtitle">${LS.escapeHtml(step.subtitle)}</div>` : ""}
          </div>
          <div class="step-actions">
            <button type="button" class="${isCurrent ? "primary" : "ghost"} step-action-btn">${LS.escapeHtml(badge.action)}</button>
            <button type="button" class="mini-btn step-done-toggle ${isDone ? "is-done" : ""}" title="Toggle step completion">
              ${isDone ? "✓ Done" : "Mark Done"}
            </button>
          </div>
        `;

        row.querySelector(".step-action-btn")?.addEventListener("click", () => launchStep(entry));
        row.querySelector(".step-done-toggle")?.addEventListener("click", () =>
          toggleStepDone(entry, isDone, flatSteps)
        );
        stepListEl.appendChild(row);
      }

      arcList.appendChild(arcCard);
    }

    container.appendChild(arcList);
  }

  LS.registerModule("studyPath", { load, render, selectUnit });
})();
