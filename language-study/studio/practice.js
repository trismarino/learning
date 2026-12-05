/* Practice view: 5 zero-typing drill mechanics with zero-spoiler audio gating & SRS */
(function () {
  const LS = window.LanguageStudio;
  if (!LS) return;

  const DEFAULT_SETS = ["u1-arc-a", "u1-arc-b", "u1-arc-c", "u1-arc-d"];
  const MECHANICS = [
    { value: "all", label: "All Mechanics" },
    { value: "contrast", label: "Contrast" },
    { value: "cloze", label: "Cloze" },
    { value: "parsons", label: "Parsons Order" },
    { value: "spot_bug", label: "Spot the Bug" },
    { value: "listening_seg", label: "Listening Seg" },
  ];

  const pState = {
    lang: null,
    drills: [],
    allSets: [...DEFAULT_SETS],
    allGrammars: [],
    drillSrs: {},
    idx: 0,
    setFilter: "all",
    grammarFilter: "all",
    mechanicFilter: "all",
    reviewMode: false,
    stepId: null,
    selectedOption: null,
    parsonsOrder: [],
    submitted: false,
    lastCorrect: null,
    lastSrs: null,
    sessionCorrect: 0,
    sessionTotal: 0,
    finished: false,
    speed: 1.0,
    autoPlayedKey: "",
    isLoading: false,
    isSubmitting: false,
    requestToken: 0,
  };

  function getContainer() {
    return document.getElementById("viewPractice");
  }

  function mechanicLabel(m) {
    const found = MECHANICS.find((x) => x.value === m);
    return found ? found.label : m || "Drill";
  }

  function getPoolDisplayOrder(drill) {
    const n = (drill.blocks || []).length;
    const indices = Array.from({ length: n }, (_, i) => i);
    if (n < 2) return indices;
    // Deterministic permutation seeded by drill.id so pool isn't trivially in answer_order
    const seed = String(drill.id || "drill")
      .split("")
      .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7);
    const out = [...indices];
    for (let i = out.length - 1; i > 0; i--) {
      const j = (seed + i * 17) % (i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    const ans = drill.answer_order || [];
    if (out.every((v, i) => v === ans[i])) {
      [out[0], out[out.length - 1]] = [out[out.length - 1], out[0]];
    }
    return out;
  }

  function collectDynamicMetadata(drills) {
    const sets = new Set(DEFAULT_SETS);
    const grammars = new Set();
    for (const d of drills || []) {
      if (d.set) sets.add(d.set);
      if (d.grammar_id) grammars.add(d.grammar_id);
    }
    const state = LS.getState();
    for (const unit of state.studyPathData?.study_path?.units || []) {
      for (const arc of unit.arcs || []) {
        if (arc.id) sets.add(arc.id);
        for (const step of arc.steps || []) {
          if (step.drill_set) sets.add(step.drill_set);
          if (typeof step.target_grammar === "string") grammars.add(step.target_grammar);
          else if (Array.isArray(step.target_grammar)) {
            for (const tg of step.target_grammar) if (tg) grammars.add(tg);
          }
          if (step.grammar_id) grammars.add(step.grammar_id);
        }
      }
    }
    pState.allSets = [...sets];
    pState.allGrammars = [...grammars].sort();
  }

  function findNextCursorForStep(stepId) {
    const state = LS.getState();
    const flat = [];
    for (const unit of state.studyPathData?.study_path?.units || []) {
      for (const arc of unit.arcs || []) {
        for (const step of arc.steps || []) {
          flat.push({ unit, arc, step });
        }
      }
    }
    const idx = flat.findIndex((x) => x.step.id === stepId);
    if (idx >= 0 && idx + 1 < flat.length) {
      const nxt = flat[idx + 1];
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
      } else {
        patch.drill_idx = 0;
      }
      return patch;
    }
    return null;
  }

  function isTrackingSetCursor() {
    return (
      !pState.reviewMode &&
      pState.grammarFilter === "all" &&
      pState.mechanicFilter === "all" &&
      Boolean(pState.setFilter && pState.setFilter !== "all")
    );
  }

  async function fetchDrills(opts = {}) {
    const state = LS.getState();
    const lang = state.lang || "japanese";
    const langChanged = pState.lang !== lang;
    if (langChanged) {
      pState.lang = lang;
      pState.allSets = [...DEFAULT_SETS];
      pState.allGrammars = [];
      pState.drillSrs = {};
      pState.drills = [];
    }

    const token = opts.token ?? ++pState.requestToken;
    LS.stopAudio();
    pState.isLoading = true;

    try {
      // Fetch unfiltered list once if needed to populate set/grammar dropdown options cleanly
      if (pState.allGrammars.length === 0) {
        try {
          const metaResp = await LS.api(`/api/${lang}/drills`);
          if (token !== pState.requestToken || lang !== (LS.getState().lang || "japanese")) return;
          collectDynamicMetadata(metaResp.drills || []);
        } catch (_) {
          if (token !== pState.requestToken || lang !== (LS.getState().lang || "japanese")) return;
          collectDynamicMetadata([]);
        }
      }

      const params = new URLSearchParams();
      if (pState.setFilter && pState.setFilter !== "all") params.set("set", pState.setFilter);
      if (pState.grammarFilter && pState.grammarFilter !== "all") params.set("grammar", pState.grammarFilter);
      if (pState.mechanicFilter && pState.mechanicFilter !== "all") params.set("mechanic", pState.mechanicFilter);
      if (pState.reviewMode) params.set("mode", "review");

      const qs = params.toString();
      const resp = await LS.api(`/api/${lang}/drills${qs ? `?${qs}` : ""}`);
      if (token !== pState.requestToken || lang !== (LS.getState().lang || "japanese")) return;

      pState.drills = resp.drills || [];
      pState.drillSrs = resp.drill_srs || {};
      if (resp.drills?.length) collectDynamicMetadata(resp.drills);

      const cursor = resp.cursor || state.studyState?.cursor || {};
      let startIdx = 0;
      const canRestoreCursor =
        !opts.forceZero &&
        pState.grammarFilter === "all" &&
        pState.mechanicFilter === "all" &&
        !pState.reviewMode &&
        pState.setFilter !== "all" &&
        cursor.drill_set === pState.setFilter &&
        typeof cursor.drill_idx === "number";

      if (canRestoreCursor && pState.drills.length > 0) {
        startIdx = Math.max(0, Math.min(pState.drills.length - 1, cursor.drill_idx));
      }

      if (opts.restart && isTrackingSetCursor()) {
        LS.saveCursor({ drill_set: pState.setFilter, drill_idx: 0 }).catch(() => {});
      }

      pState.idx = startIdx;
      pState.selectedOption = null;
      pState.parsonsOrder = [];
      pState.submitted = false;
      pState.isSubmitting = false;
      pState.lastCorrect = null;
      pState.lastSrs = null;
      pState.finished = false;
      pState.autoPlayedKey = "";

      render();
    } finally {
      if (token === pState.requestToken) {
        pState.isLoading = false;
      }
    }
  }

  async function start(opts = {}) {
    const container = getContainer();
    if (container) container.innerHTML = `<div class="card empty-state">Loading drills...</div>`;

    const state = LS.getState();
    const lang = state.lang || "japanese";
    if (pState.lang !== lang) {
      pState.allSets = [...DEFAULT_SETS];
      pState.allGrammars = [];
      pState.drillSrs = {};
      pState.drills = [];
    }
    pState.lang = lang;
    const myToken = ++pState.requestToken;
    pState.isLoading = true;

    pState.setFilter = opts.set || "all";
    pState.grammarFilter = opts.grammar || "all";
    pState.mechanicFilter = opts.mechanic || "all";
    pState.reviewMode = opts.mode === "review";
    pState.stepId = opts.stepId || null;
    pState.sessionCorrect = 0;
    pState.sessionTotal = 0;

    const forceZero = Boolean(
      opts.restart ||
        (opts.grammar && opts.grammar !== "all") ||
        (opts.mechanic && opts.mechanic !== "all") ||
        opts.mode === "review"
    );

    try {
      await fetchDrills({ forceZero, restart: Boolean(opts.restart), token: myToken });
    } catch (err) {
      if (myToken === pState.requestToken && lang === (LS.getState().lang || "japanese") && container) {
        container.innerHTML = `<div class="card empty-state">Could not load drills: ${LS.escapeHtml(err.message)}</div>`;
      }
    } finally {
      if (myToken === pState.requestToken) {
        pState.isLoading = false;
      }
    }
  }

  function reset() {
    pState.requestToken += 1;
    pState.isLoading = false;
    pState.isSubmitting = false;
    pState.lang = null;
    pState.drills = [];
    pState.allSets = [...DEFAULT_SETS];
    pState.allGrammars = [];
    pState.drillSrs = {};
  }

  async function show() {
    const state = LS.getState();
    const lang = state.lang || "japanese";
    if (pState.lang === lang && (pState.isLoading || pState.drills.length > 0)) {
      if (!pState.isLoading) render();
      return;
    }
    const tokenBefore = pState.requestToken;
    let cursor = state.studyState?.cursor;
    if (!cursor) {
      try {
        const spResp = await LS.api(`/api/${lang}/study-path`);
        if (pState.requestToken !== tokenBefore || pState.isLoading || lang !== (LS.getState().lang || "japanese")) return;
        state.studyPathData = spResp;
        state.studyState = spResp?.study_state || null;
        cursor = state.studyState?.cursor;
      } catch (_) {
        if (pState.requestToken !== tokenBefore || pState.isLoading || lang !== (LS.getState().lang || "japanese")) return;
        cursor = null;
      }
    }
    if (pState.requestToken !== tokenBefore || pState.isLoading || lang !== (LS.getState().lang || "japanese")) return;
    const defaultSet = cursor?.drill_set || "all";
    await start({ set: defaultSet });
  }

  function currentDrill() {
    return pState.drills[pState.idx] || null;
  }

  function playDrillAudio(drill) {
    if (!drill) return;
    const lang = LS.getState().lang || "japanese";
    const ttsText = drill.tts_text || drill.tts || "";
    const url = drill.audio ? `/audio/${lang}/drills/${encodeURIComponent(drill.audio)}` : null;
    return LS.playAudioUrl(url, ttsText, pState.speed).catch(() => {});
  }

  function isReadyToSubmit(drill) {
    if (!drill || pState.submitted || pState.isSubmitting) return false;
    if (drill.mechanic === "parsons") {
      return pState.parsonsOrder.length === (drill.blocks || []).length && (drill.blocks || []).length > 0;
    }
    return pState.selectedOption !== null;
  }

  async function submitCurrent() {
    const drill = currentDrill();
    if (!isReadyToSubmit(drill)) return;
    LS.stopAudio();

    let isCorrect = false;
    if (drill.mechanic === "parsons") {
      const blocks = drill.blocks || [];
      const validOrders = [
        drill.answer_order,
        ...(Array.isArray(drill.alt_orders) ? drill.alt_orders : []),
      ];
      const userTextOrder = pState.parsonsOrder.map((i) => blocks[i] ?? "");
      isCorrect = validOrders.some(
        (ord) =>
          Array.isArray(ord) &&
          ord.length === pState.parsonsOrder.length &&
          (ord.every((v, i) => v === pState.parsonsOrder[i]) ||
            ord.every((v, i) => (blocks[v] ?? "") === userTextOrder[i]))
      );
    } else {
      isCorrect = pState.selectedOption === drill.answer_index;
    }

    const submitToken = pState.requestToken;
    const state = LS.getState();
    const lang = state.lang || "japanese";
    pState.isSubmitting = true;
    const submitBtn = document.getElementById("drillSubmitBtn");
    if (submitBtn) submitBtn.disabled = true;

    try {
      let resp = null;
      try {
        resp = await LS.api(`/api/${lang}/progress/drill`, {
          method: "POST",
          body: {
            drill_id: drill.id,
            correct: isCorrect,
            mechanic: typeof drill.mechanic === "string" ? drill.mechanic : undefined,
            grammar_id: typeof drill.grammar_id === "string" ? drill.grammar_id : undefined,
            ...(isTrackingSetCursor() ? { drill_idx: pState.idx } : {}),
          },
        });
      } catch (err) {
        if (submitToken === pState.requestToken && lang === (LS.getState().lang || "japanese")) {
          LS.showToast(`Could not save drill progress: ${err.message}`);
        }
      }

      if (submitToken !== pState.requestToken || lang !== (LS.getState().lang || "japanese")) {
        return;
      }

      pState.submitted = true;
      pState.lastCorrect = isCorrect;
      pState.sessionTotal += 1;
      if (isCorrect) pState.sessionCorrect += 1;

      if (resp?.srs) {
        pState.drillSrs[drill.id] = resp.srs;
        pState.lastSrs = resp.srs;
      }
      if (resp?.study_state) {
        state.studyState = resp.study_state;
        if (state.studyPathData) state.studyPathData.study_state = resp.study_state;
      }

      render();

      // Audio reinforcement ONLY after submission for non-prompt-audio drills
      if (drill.audio_when !== "prompt") {
        playDrillAudio(drill);
      }
    } finally {
      if (submitToken === pState.requestToken) {
        pState.isSubmitting = false;
      }
    }
  }

  async function advanceNext() {
    if (!pState.submitted || pState.finished || pState.isSubmitting) return;
    LS.stopAudio();

    if (pState.idx + 1 >= pState.drills.length) {
      pState.finished = true;
      if (pState.stepId) {
        const nextCursor = findNextCursorForStep(pState.stepId);
        await LS.completeStep(pState.stepId, nextCursor).catch(() => {});
        if (!nextCursor && isTrackingSetCursor()) {
          LS.saveCursor({ drill_set: pState.setFilter, drill_idx: 0 }).catch(() => {});
        }
      } else if (isTrackingSetCursor()) {
        LS.saveCursor({ drill_set: pState.setFilter, drill_idx: 0 }).catch(() => {});
      }
      render();
      return;
    }

    pState.idx += 1;
    pState.selectedOption = null;
    pState.parsonsOrder = [];
    pState.submitted = false;
    pState.lastCorrect = null;
    pState.lastSrs = null;
    pState.autoPlayedKey = "";

    if (isTrackingSetCursor()) {
      LS.saveCursor({ drill_set: pState.setFilter, drill_idx: pState.idx }).catch(() => {});
    }

    render();
  }

  function renderFilterBar() {
    const srsCount = Object.keys(pState.drillSrs || {}).length;
    return `
      <div class="card practice-bar">
        <div class="practice-filters">
          <label for="practiceSetSelect" class="sr-only">Drill Set</label>
          <select id="practiceSetSelect" title="Drill set">
            <option value="all"${pState.setFilter === "all" ? " selected" : ""}>All Sets</option>
            ${pState.allSets
              .map(
                (s) =>
                  `<option value="${LS.escapeHtml(s)}"${pState.setFilter === s ? " selected" : ""}>${LS.escapeHtml(s)}</option>`
              )
              .join("")}
          </select>

          <label for="practiceGrammarSelect" class="sr-only">Grammar</label>
          <select id="practiceGrammarSelect" title="Filter by grammar concept">
            <option value="all"${pState.grammarFilter === "all" ? " selected" : ""}>All Grammar</option>
            ${pState.allGrammars
              .map(
                (g) =>
                  `<option value="${LS.escapeHtml(g)}"${pState.grammarFilter === g ? " selected" : ""}>${LS.escapeHtml(g)}</option>`
              )
              .join("")}
          </select>

          <label for="practiceMechanicSelect" class="sr-only">Mechanic</label>
          <select id="practiceMechanicSelect" title="Filter by mechanic">
            ${MECHANICS.map(
              (m) =>
                `<option value="${LS.escapeHtml(m.value)}"${pState.mechanicFilter === m.value ? " selected" : ""}>${LS.escapeHtml(m.label)}</option>`
            ).join("")}
          </select>

          <button type="button" id="practiceReviewToggle" class="toggle-chip${pState.reviewMode ? " active" : ""}">
            Review Due
          </button>
        </div>
        <div class="practice-stats">
          <span class="stat-pill"><span class="stat-label">Drills</span><strong class="stat-val">${pState.drills.length}</strong></span>
          <span class="stat-pill"><span class="stat-label">Session</span><strong class="stat-val">${pState.sessionCorrect} / ${pState.sessionTotal}</strong></span>
          ${srsCount > 0 ? `<span class="stat-pill"><span class="stat-label">Tracked</span><strong class="stat-val">${srsCount}</strong></span>` : ""}
        </div>
      </div>
    `;
  }

  function renderClozeStem(drill) {
    const raw = drill.sentence_with_blank || "";
    const chosenText =
      pState.selectedOption !== null && drill.options?.[pState.selectedOption]
        ? drill.options[pState.selectedOption]
        : "____";
    const escaped = LS.escapeHtml(raw);
    const blankHtml = `<span class="cloze-blank">${LS.escapeHtml(chosenText)}</span>`;
    if (/(____|___|＿＿|\[\s*\])/.test(escaped)) {
      return escaped.replace(/(____|___|＿＿|\[\s*\])/, () => blankHtml);
    }
    return `${escaped} ${blankHtml}`;
  }

  function renderAudioBox(drill, isPromptPhase) {
    return `
      <div class="drill-audio-box" id="drillAudioBox">
        <div class="drill-audio-controls">
          <button type="button" class="primary" id="drillPlayAudioBtn">
            ${isPromptPhase ? "▶ Listen &amp; Replay" : "▶ Play Drill Audio"}
          </button>
          <span class="meta-badge accent">${isPromptPhase ? "Audio-First Prompt" : "Audio Reinforcement"}</span>
        </div>
        <div class="speed-wrap">
          <label for="drillSpeedSelect" class="sr-only">Drill audio speed</label>
          <select id="drillSpeedSelect" title="Drill playback speed">
            ${[0.75, 0.85, 1, 1.15]
              .map((sp) => `<option value="${sp}"${Number(pState.speed) === sp ? " selected" : ""}>${sp === 1 ? "1.0" : sp}×</option>`)
              .join("")}
          </select>
        </div>
      </div>
    `;
  }

  function renderFeedback(drill) {
    if (!pState.submitted) return "";
    const cls = pState.lastCorrect ? "is-correct" : "is-wrong";
    const statusText = pState.lastCorrect ? "✓ Correct!" : "✕ Not quite";
    const srs = pState.lastSrs || pState.drillSrs?.[drill.id];
    const srsText = srs ? `Streak ${srs.streak || 0} · Next ${srs.interval_days || 0}d` : "";
    const ttsText = drill.tts_text || drill.tts || "";

    let extraHtml = "";
    if (drill.mechanic === "parsons") {
      const canonical = (drill.answer_order || []).map((i) => drill.blocks?.[i] || "").join("");
      const userStr = pState.parsonsOrder.map((i) => drill.blocks?.[i] || "").join("");
      const hasAlts = Array.isArray(drill.alt_orders) && drill.alt_orders.length > 0;
      extraHtml += `
        <div class="spot-bug-repair">
          <div><strong>Canonical order:</strong> ${LS.escapeHtml(canonical)}</div>
          ${!pState.lastCorrect ? `<div><strong>Your order:</strong> ${LS.escapeHtml(userStr)}</div>` : ""}
          ${pState.lastCorrect && hasAlts ? `<div class="contrast-note">Multiple valid word orders are accepted for this sentence.</div>` : ""}
        </div>
      `;
    } else if (drill.mechanic === "spot_bug" && drill.correction) {
      extraHtml += `
        <div class="spot-bug-repair">
          <strong>Fix:</strong> ${LS.escapeHtml(drill.correction)}
        </div>
      `;
    } else if (drill.mechanic === "listening_seg" && ttsText) {
      extraHtml += `
        <div class="drill-transcript">
          <strong>Transcript:</strong> ${LS.escapeHtml(ttsText)}
        </div>
      `;
    }

    // Strict Zero-Spoiler Audio Gating: non-prompt-audio drills show audio box ONLY after submission
    const feedbackAudio = drill.audio_when !== "prompt" ? renderAudioBox(drill, false) : "";
    const isLast = pState.idx + 1 >= pState.drills.length;

    return `
      <div class="drill-feedback ${cls}" id="drillFeedback">
        <div class="drill-feedback-head">
          <span>${statusText}</span>
          ${srsText ? `<span class="meta-badge ${pState.lastCorrect ? "ok" : "warn"}">${LS.escapeHtml(srsText)}</span>` : ""}
        </div>
        ${feedbackAudio}
        ${extraHtml}
        ${drill.explanation ? `<p class="drill-explanation">${LS.escapeHtml(drill.explanation)}</p>` : ""}
        <div class="drill-feedback-actions">
          <div>
            ${drill.grammar_id ? `<button type="button" class="ghost" id="drillOpenLabBtn">Open Concept Lab →</button>` : ""}
          </div>
          <button type="button" class="primary" id="drillNextBtn">
            ${isLast ? "Finish Set (Enter) →" : "Next Drill (Enter) →"}
          </button>
        </div>
      </div>
    `;
  }

  function render() {
    const container = getContainer();
    if (!container) return;

    const filterHtml = renderFilterBar();

    if (pState.finished) {
      const pct = pState.sessionTotal > 0 ? Math.round((pState.sessionCorrect / pState.sessionTotal) * 100) : 0;
      container.innerHTML = `
        ${filterHtml}
        <div class="card drill-summary-card">
          <h2 style="margin-top:0">Practice Set Complete!</h2>
          <p class="drill-prompt">Score: ${pState.sessionCorrect} / ${pState.sessionTotal} (${pct}%)</p>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px">
            <button type="button" class="primary" id="drillBackToPathBtn">Back to Study Path</button>
            <button type="button" class="ghost" id="drillRestartSetBtn">Restart Set</button>
          </div>
        </div>
      `;
      bindFilterEvents(container);
      container.querySelector("#drillBackToPathBtn")?.addEventListener("click", () => LS.switchView("study-path"));
      container.querySelector("#drillRestartSetBtn")?.addEventListener("click", () =>
        start({
          set: pState.setFilter,
          grammar: pState.grammarFilter,
          mechanic: pState.mechanicFilter,
          mode: pState.reviewMode ? "review" : undefined,
          stepId: pState.stepId,
          restart: true,
        })
      );
      return;
    }

    const drill = currentDrill();
    if (!drill) {
      container.innerHTML = `
        ${filterHtml}
        <div class="card empty-state">
          <p>No drills match the current filters.</p>
          <button type="button" class="ghost" id="drillResetFiltersBtn">Show All Drills</button>
        </div>
      `;
      bindFilterEvents(container);
      container.querySelector("#drillResetFiltersBtn")?.addEventListener("click", () => start({ set: "all" }));
      return;
    }

    const isPromptAudio = drill.audio_when === "prompt";
    const poolOrder = drill.mechanic === "parsons" ? getPoolDisplayOrder(drill) : [];

    let bodyHtml = "";
    if (isPromptAudio) {
      bodyHtml += renderAudioBox(drill, true);
    }

    if (drill.mechanic === "parsons") {
      const blocks = drill.blocks || [];
      const usedSet = new Set(pState.parsonsOrder);
      bodyHtml += `
        ${drill.prompt_en ? `<p class="drill-prompt-en">${LS.escapeHtml(drill.prompt_en)}</p>` : ""}
        <div class="parsons-tray${pState.parsonsOrder.length ? " has-items" : ""}" id="parsonsTray">
          ${
            pState.parsonsOrder.length
              ? pState.parsonsOrder
                  .map(
                    (bIdx, pos) =>
                      `<button type="button" class="parsons-block in-tray" data-tray-pos="${pos}"${pState.submitted ? " disabled" : ""}>${LS.escapeHtml(blocks[bIdx] || "")}</button>`
                  )
                  .join("")
              : `<span class="parsons-tray-placeholder">Tap blocks below in order to assemble the sentence...</span>`
          }
        </div>
        <div class="parsons-controls">
          <button type="button" class="ghost mini-btn" id="parsonsUndoBtn"${pState.submitted || !pState.parsonsOrder.length ? " disabled" : ""}>Undo</button>
          <button type="button" class="ghost mini-btn" id="parsonsClearBtn"${pState.submitted || !pState.parsonsOrder.length ? " disabled" : ""}>Clear</button>
        </div>
        <div class="parsons-pool" id="parsonsPool">
          ${poolOrder
            .map((origIdx) => {
              const isUsed = usedSet.has(origIdx);
              return `<button type="button" class="parsons-block${isUsed ? " used" : ""}" data-block-idx="${origIdx}"${isUsed || pState.submitted ? " disabled" : ""}>${LS.escapeHtml(blocks[origIdx] || "")}</button>`;
            })
            .join("")}
        </div>
      `;
    } else {
      if (drill.mechanic === "cloze" && drill.sentence_with_blank) {
        bodyHtml += `<div class="drill-jp-stem">${renderClozeStem(drill)}</div>`;
      } else if (drill.mechanic === "spot_bug" && drill.sentence) {
        bodyHtml += `<div class="drill-jp-stem spot-bug-sentence">${LS.escapeHtml(drill.sentence)}</div>`;
      }

      const options = drill.options || [];
      bodyHtml += `
        <div class="drill-options" id="drillOptions">
          ${options
            .map((opt, idx) => {
              let cls = "drill-option";
              if (!pState.submitted && pState.selectedOption === idx) cls += " selected";
              if (pState.submitted) {
                if (idx === drill.answer_index) cls += " correct";
                else if (idx === pState.selectedOption && idx !== drill.answer_index) cls += " incorrect";
              }
              return `
                <button type="button" class="${cls}" data-opt-idx="${idx}"${pState.submitted ? " disabled" : ""}>
                  <span class="key-cap">${idx + 1}</span>
                  <span>${LS.escapeHtml(opt)}</span>
                </button>
              `;
            })
            .join("")}
        </div>
      `;
    }

    const ready = isReadyToSubmit(drill);
    const submitRowHtml = !pState.submitted
      ? `
        <div class="drill-submit-row">
          <span class="shortcut-hint">Shortcuts: ${drill.mechanic === "parsons" ? "1–4 pick next block · " : "1–4 select · "}Enter submit / advance</span>
          <button type="button" class="primary" id="drillSubmitBtn"${ready ? "" : " disabled"}>Check Answer (Enter)</button>
        </div>
      `
      : "";

    container.innerHTML = `
      ${filterHtml}
      <article class="card drill-card">
        <div class="drill-head">
          <div class="drill-head-left">
            <span class="meta-badge accent">${LS.escapeHtml(mechanicLabel(drill.mechanic))}</span>
            ${drill.set ? `<span class="info-chip">${LS.escapeHtml(drill.set)}</span>` : ""}
            ${drill.grammar_id ? `<span class="info-chip">${LS.escapeHtml(drill.grammar_id)}</span>` : ""}
          </div>
          <div class="drill-head-right">
            <span class="meta-badge">Drill ${pState.idx + 1} / ${pState.drills.length}</span>
          </div>
        </div>
        <p class="drill-prompt">${LS.escapeHtml(drill.prompt || "")}</p>
        ${bodyHtml}
        ${submitRowHtml}
        ${renderFeedback(drill)}
      </article>
    `;

    bindFilterEvents(container);
    bindDrillEvents(container, drill);

    // Auto-play prompt audio once per drill when audio_when === "prompt" (listening_seg)
    if (isPromptAudio && !pState.submitted) {
      const autoKey = `${drill.id}:${pState.idx}`;
      if (pState.autoPlayedKey !== autoKey) {
        pState.autoPlayedKey = autoKey;
        playDrillAudio(drill);
      }
    }
  }

  function bindFilterEvents(container) {
    container.querySelector("#practiceSetSelect")?.addEventListener("change", (e) => {
      pState.setFilter = e.target.value;
      pState.stepId = null;
      fetchDrills({ forceZero: false });
    });
    container.querySelector("#practiceGrammarSelect")?.addEventListener("change", (e) => {
      pState.grammarFilter = e.target.value;
      pState.stepId = null;
      fetchDrills({ forceZero: true });
    });
    container.querySelector("#practiceMechanicSelect")?.addEventListener("change", (e) => {
      pState.mechanicFilter = e.target.value;
      pState.stepId = null;
      fetchDrills({ forceZero: true });
    });
    container.querySelector("#practiceReviewToggle")?.addEventListener("click", () => {
      pState.reviewMode = !pState.reviewMode;
      pState.stepId = null;
      fetchDrills({ forceZero: true });
    });
  }

  function bindDrillEvents(container, drill) {
    container.querySelector("#drillPlayAudioBtn")?.addEventListener("click", () => playDrillAudio(drill));
    container.querySelector("#drillSpeedSelect")?.addEventListener("change", (e) => {
      pState.speed = Number(e.target.value) || 1.0;
    });

    for (const btn of container.querySelectorAll(".drill-option[data-opt-idx]")) {
      btn.addEventListener("click", () => {
        if (pState.submitted || pState.isSubmitting) return;
        pState.selectedOption = Number(btn.dataset.optIdx);
        render();
      });
    }

    for (const btn of container.querySelectorAll("#parsonsPool .parsons-block[data-block-idx]")) {
      btn.addEventListener("click", () => {
        if (pState.submitted || pState.isSubmitting) return;
        const bIdx = Number(btn.dataset.blockIdx);
        if (!pState.parsonsOrder.includes(bIdx)) {
          pState.parsonsOrder.push(bIdx);
          render();
        }
      });
    }

    for (const btn of container.querySelectorAll("#parsonsTray .parsons-block[data-tray-pos]")) {
      btn.addEventListener("click", () => {
        if (pState.submitted || pState.isSubmitting) return;
        const pos = Number(btn.dataset.trayPos);
        if (pos >= 0 && pos < pState.parsonsOrder.length) {
          pState.parsonsOrder.splice(pos, 1);
          render();
        }
      });
    }

    container.querySelector("#parsonsUndoBtn")?.addEventListener("click", () => {
      if (pState.submitted || pState.isSubmitting || !pState.parsonsOrder.length) return;
      pState.parsonsOrder.pop();
      render();
    });

    container.querySelector("#parsonsClearBtn")?.addEventListener("click", () => {
      if (pState.submitted || pState.isSubmitting || !pState.parsonsOrder.length) return;
      pState.parsonsOrder = [];
      render();
    });

    container.querySelector("#drillSubmitBtn")?.addEventListener("click", () => submitCurrent());
    container.querySelector("#drillNextBtn")?.addEventListener("click", () => advanceNext());
    container.querySelector("#drillOpenLabBtn")?.addEventListener("click", () => {
      if (drill.grammar_id) LS.openLab(drill.grammar_id);
    });
  }

  function handleKey(e) {
    if (pState.finished || pState.isLoading) return false;
    if (pState.isSubmitting) {
      if (e.key === "Enter" || ["1", "2", "3", "4"].includes(e.key)) return true;
      return false;
    }
    const drill = currentDrill();
    if (!drill) return false;

    if (["1", "2", "3", "4"].includes(e.key)) {
      if (pState.submitted) return false;
      const n = Number(e.key) - 1;
      if (drill.mechanic === "parsons") {
        const container = getContainer();
        const unused = container ? [...container.querySelectorAll("#parsonsPool .parsons-block:not(.used)")] : [];
        if (n >= 0 && n < unused.length) {
          const bIdx = Number(unused[n].dataset.blockIdx);
          if (!Number.isNaN(bIdx) && !pState.parsonsOrder.includes(bIdx)) {
            pState.parsonsOrder.push(bIdx);
            render();
            return true;
          }
        }
        return false;
      }
      if (n >= 0 && n < (drill.options || []).length) {
        pState.selectedOption = n;
        render();
        return true;
      }
      return false;
    }

    if (e.key === "Enter") {
      if (!pState.submitted) {
        if (isReadyToSubmit(drill)) {
          submitCurrent();
          return true;
        }
        return false;
      }
      advanceNext();
      return true;
    }

    return false;
  }

  LS.registerModule("practice", { start, show, reset, handleKey });
})();
