/* Progressive-enrichment Concept Lab modal (#conceptLabModal) */
(function () {
  const LS = window.LanguageStudio;
  if (!LS) return;

  const CONCEPT_DIAGRAM_MAP = {
    "TK-3.3-wa-mo-ga": ["wa", "ga", "mo"],
    "TK-3.8-verb-particles": ["wo", "ni", "e", "de"],
    "TK-3.10-relative-clauses": ["relative_clause"],
    "TK-3.11.4-no-particle": ["no"],
    "TK-3.11.5-explanatory-no": ["noda"],
    "TK-3.12.2-sentence-ending-ne-yo": ["sfp_yo"],
    "TK-4.1-polite-stems": ["desu_pol"],
    "TK-4.3-question-marker": ["question_ka"],
    "TK-4.4.2-te-form": ["te_chain"],
    "TK-4.4.3-kara-node": ["kara", "node", "dakara"],
    "TK-4.4.4-noni": ["noni"],
    "TK-4.4.5-ga-kedo": ["kedo"],
    "TK-4.4.7-tari-suru": ["tari_list"],
    "TK-4.5.1-teiru": ["teiru_ongoing", "teiru_result"],
    "TK-4.5.3-tearu": ["te_aru"],
    "TK-4.5.4-teoku": ["teoku"],
    "TK-4.5.5-teiku-tekuru": ["teiku_tekuru"],
    "TK-4.7-suru-naru": ["tame_youni"],
    "TK-4.8-conditionals": ["nara_cond"],
    "TK-4.13-trying": ["temiru"],
    "TK-5.6-amounts": ["dake", "made"],
    "TK-5.7-similarity-hearsay": ["mitai_you"],
    "TK-5.12-time-actions": ["nagara"],
    "TK-3.2-state-of-being": ["desu_pol"],
    "TK-3.11.2-noun-listing": ["to_list"],
  };

  let previouslyFocusedEl = null;
  let bound = false;
  let openLabSeq = 0;

  function getEls() {
    return {
      modal: document.getElementById("conceptLabModal"),
      title: document.getElementById("labModalTitle"),
      badges: document.getElementById("labModalBadges"),
      closeBtn: document.getElementById("labCloseBtn"),
      body: document.getElementById("labModalBody"),
      footer: document.getElementById("labModalFooter"),
    };
  }

  function ensureBound() {
    if (bound) return;
    bound = true;
    const { modal, closeBtn } = getEls();
    closeBtn?.addEventListener("click", () => close());
    modal?.addEventListener("click", (e) => {
      if (e.target === modal) close();
    });
  }

  function isOpen() {
    const { modal } = getEls();
    return Boolean(modal && !modal.classList.contains("hidden"));
  }

  function close() {
    const { modal } = getEls();
    if (!modal) return;
    openLabSeq += 1;
    LS.stopAudio();
    modal.classList.add("hidden");
    const briefModal = document.getElementById("nextBriefModal");
    if (!briefModal || briefModal.classList.contains("hidden")) {
      document.body.classList.remove("modal-open");
    }
    let target = previouslyFocusedEl;
    if (target && !target.isConnected && target.dataset?.sentIdx && target.dataset?.tokIdx) {
      const reanchored = document.querySelector(
        `#passageCanvas .tok[data-sent-idx="${target.dataset.sentIdx}"][data-tok-idx="${target.dataset.tokIdx}"]`
      );
      if (reanchored) {
        if (!reanchored.hasAttribute("tabindex")) reanchored.setAttribute("tabindex", "-1");
        target = reanchored;
      }
    }
    if (target && target.isConnected && typeof target.focus === "function") {
      target.focus();
    }
    previouslyFocusedEl = null;
  }

  function splitSentencesClean(block) {
    const protectedText = block
      .replace(/\b(e\.g|i\.e|vs|cf|approx|Mr|Ms|Dr)\./gi, "$1\u0001")
      .replace(/(\d)\.(\d)/g, "$1\u0001$2");
    return protectedText
      .split(/(?<=[.!?。])\s+/)
      .map((s) => s.replaceAll("\u0001", ".").trim())
      .filter(Boolean);
  }

  function renderAiryParagraphs(rawText) {
    const clean = String(rawText || "").trim();
    if (!clean) return "";
    const blocks = clean.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
    const paras = [];
    for (const block of blocks) {
      const sentences = splitSentencesClean(block);
      if (block.length > 220 && sentences.length >= 3) {
        for (let i = 0; i < sentences.length; i += 2) {
          paras.push(sentences.slice(i, i + 2).join(" "));
        }
      } else {
        paras.push(block);
      }
    }
    return paras.map((p) => `<p>${LS.escapeHtml(p)}</p>`).join("");
  }

  function collectDiagramKeys(grammarId, lab) {
    const raw = [];
    if (lab?.diagram_key) raw.push(lab.diagram_key);
    if (Array.isArray(lab?.extra_diagrams)) raw.push(...lab.extra_diagrams);
    if (Array.isArray(CONCEPT_DIAGRAM_MAP[grammarId])) raw.push(...CONCEPT_DIAGRAM_MAP[grammarId]);
    const unique = [];
    for (const k of raw) {
      if (k && !unique.includes(k) && window.GrammarDiagrams?.has(k)) {
        unique.push(k);
      }
    }
    return unique;
  }

  function renderMatrix(matrix) {
    if (!matrix || !Array.isArray(matrix.columns) || !Array.isArray(matrix.rows)) return "";
    const captionBits = [];
    if (matrix.x_label) captionBits.push(`Columns: ${matrix.x_label}`);
    if (matrix.y_label) captionBits.push(`Rows: ${matrix.y_label}`);
    return `
      <section class="lab-section">
        <h4>${LS.escapeHtml(matrix.title || "Variation Axis Matrix")}</h4>
        ${captionBits.length ? `<p class="lab-matrix-caption">${LS.escapeHtml(captionBits.join(" · "))}</p>` : ""}
        <div class="lab-matrix-wrap">
          <table class="lab-matrix">
            <thead>
              <tr>
                <th></th>
                ${matrix.columns.map((col) => `<th>${LS.escapeHtml(col)}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${matrix.rows
                .map(
                  (row) => `
                <tr>
                  <th>${LS.escapeHtml(row.label || "")}</th>
                  ${(row.cells || []).map((cell) => `<td>${LS.escapeHtml(cell)}</td>`).join("")}
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  async function open(grammarId, opts = {}) {
    ensureBound();
    const { modal, title, badges, body, footer, closeBtn } = getEls();
    if (!modal || typeof grammarId !== "string" || !grammarId.trim()) return;

    if (!isOpen()) {
      previouslyFocusedEl = opts.returnFocusEl || document.activeElement;
    }
    const mySeq = ++openLabSeq;
    modal.classList.remove("hidden");
    document.body.classList.add("modal-open");
    title.textContent = grammarId;
    badges.innerHTML = `<span class="meta-badge accent">Loading...</span>`;
    body.classList.remove("is-all-tabs");
    body.innerHTML = `<div class="empty-state">Loading concept lab...</div>`;
    if (footer) {
      footer.innerHTML = "";
      footer.classList.add("hidden");
    }
    closeBtn?.focus();

    const state = LS.getState();
    const lang = state.lang || "japanese";

    let data;
    try {
      data = await LS.api(`/api/${lang}/labs/${encodeURIComponent(grammarId)}`);
    } catch (err) {
      if (mySeq !== openLabSeq || lang !== (LS.getState().lang || "japanese") || !isOpen()) {
        return;
      }
      badges.innerHTML = `<span class="meta-badge bad">Error</span>`;
      body.innerHTML = `<div class="empty-state">Could not load Concept Lab for ${LS.escapeHtml(grammarId)}: ${LS.escapeHtml(err.message)}</div>`;
      return;
    }
    if (mySeq !== openLabSeq || lang !== (LS.getState().lang || "japanese") || !isOpen()) {
      return;
    }

    const concept = data.concept || {};
    const lab = data.lab || {};
    const hasDeep = Boolean(data.has_deep_lab);
    const drillCount = Number(data.drill_count || 0);
    const passageExamples = Array.isArray(data.passage_examples) ? data.passage_examples : [];

    title.textContent = concept.title || grammarId;

    const badgeList = [
      `<span class="meta-badge ${hasDeep ? "accent" : ""}">${hasDeep ? "Deep Concept Lab" : "Baseline Lab"}</span>`,
    ];
    if (concept.section) {
      badgeList.push(`<span class="meta-badge">§${LS.escapeHtml(concept.section)}</span>`);
    }
    if (concept.jlpt_band) {
      badgeList.push(`<span class="meta-badge">${LS.escapeHtml(concept.jlpt_band)}</span>`);
    }
    if (concept.anki_friction === "high") {
      badgeList.push(`<span class="meta-badge warn">High Friction</span>`);
    }
    badgeList.push(`<span class="meta-badge">${Number(concept.exposure_count || 0)}× exposures</span>`);
    if (Number(concept.anki_cards_reviewed || 0) > 0) {
      badgeList.push(
        `<span class="info-chip">Jlab: ${Number(concept.anki_cards_reviewed)} cards · ${Number(concept.anki_lapses || 0)} lapses</span>`
      );
    }
    badges.innerHTML = badgeList.join("");

    const coreSections = [];
    const formsSections = [];
    const boundarySections = [];
    const exampleSections = [];

    // Tab 1: Core Idea (Conflict, Mental Model, Diagrams)
    if (lab.hook_conflict) {
      coreSections.push(`
        <section class="lab-section">
          <h4>The Friction / Conflict</h4>
          <div class="lab-narrative-card lab-conflict">${renderAiryParagraphs(lab.hook_conflict)}</div>
        </section>
      `);
    }

    if (lab.mental_model_deep) {
      coreSections.push(`
        <section class="lab-section">
          <h4>Forward-Compatible Mental Model</h4>
          <div class="lab-narrative-card">${renderAiryParagraphs(lab.mental_model_deep)}</div>
        </section>
      `);
    }

    if (concept.mental_model && concept.mental_model !== lab.mental_model_deep) {
      coreSections.push(`
        <section class="lab-section">
          <h4>${hasDeep ? "Grammar Map Summary" : "Mental Model"}</h4>
          <div class="lab-narrative-card">${renderAiryParagraphs(concept.mental_model)}</div>
        </section>
      `);
    }

    const diagramKeys = collectDiagramKeys(grammarId, lab);
    if (diagramKeys.length > 0) {
      coreSections.push(`
        <section class="lab-section">
          <h4>Visual Mental Model</h4>
          <div class="lab-diagrams">
            ${diagramKeys
              .map((k) => `<div class="lab-diagram-card">${window.GrammarDiagrams.render(k)}</div>`)
              .join("")}
          </div>
        </section>
      `);
    }

    // Tab 2: Forms, Variation Axes, Matrix & Where This Leads
    const patterns = Array.isArray(concept.patterns) ? concept.patterns : [];
    const axes = Array.isArray(concept.variation_axes) ? concept.variation_axes : [];
    const seenSet = new Set(concept.variations_seen || []);
    const prereqs = Array.isArray(concept.prerequisites) ? concept.prerequisites : [];

    if (concept.core_forms || patterns.length || axes.length || prereqs.length) {
      formsSections.push(`
        <section class="lab-section">
          <h4>Forms &amp; Variation Axes</h4>
          ${patterns.length ? `<div class="grammar-patterns">${patterns.map((p) => `<span class="pat-chip">${LS.escapeHtml(p)}</span>`).join("")}</div>` : ""}
          ${concept.core_forms ? `<p class="grammar-forms"><strong>Core Forms:</strong> ${LS.escapeHtml(concept.core_forms)}</p>` : ""}
          ${axes.length ? `<ul class="axis-list">${axes.map((ax) => `<li class="${seenSet.has(ax) ? "seen" : ""}">${seenSet.has(ax) ? "✓ " : ""}${LS.escapeHtml(ax)}</li>`).join("")}</ul>` : ""}
          ${prereqs.length ? `
            <div class="lab-chip-row" style="margin-top:6px">
              <span class="tool-label" style="align-self:center">Prerequisites:</span>
              ${prereqs.map((pid) => `<button type="button" class="mini-btn lab-prereq-btn" data-prereq-id="${LS.escapeHtml(pid)}">${LS.escapeHtml(pid)} →</button>`).join("")}
            </div>` : ""}
        </section>
      `);
    }

    if (lab.axis_matrix) {
      formsSections.push(renderMatrix(lab.axis_matrix));
    }

    if (lab.foreshadowing) {
      formsSections.push(`
        <section class="lab-section">
          <h4>Where This Leads</h4>
          <div class="lab-narrative-card lab-foreshadow">${renderAiryParagraphs(lab.foreshadowing)}</div>
        </section>
      `);
    }

    // Tab 3: Boundary Contrast Pairs
    const pairs = Array.isArray(lab.contrast_pairs) ? lab.contrast_pairs : [];
    if (pairs.length > 0) {
      boundarySections.push(`
        <section class="lab-section">
          <h4>Boundary Contrast Pairs (Inside / Edge / Outside)</h4>
          <div class="contrast-list">
            ${pairs
              .map((pair, i) => {
                const boundary = String(pair.boundary || "inside").toLowerCase();
                const bCls = boundary === "outside" ? "bad" : boundary === "edge" ? "warn" : "ok";
                const bLabel = boundary.toUpperCase();
                const jpPrefix = pair.unacceptable ? "✕ " : "";
                return `
                  <div class="contrast-card boundary-${LS.escapeHtml(boundary)}">
                    <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-start">
                      <span class="meta-badge ${bCls}">${LS.escapeHtml(bLabel)}</span>
                      <button type="button" class="mini-btn lab-pair-play" data-pair-idx="${i}">▶ Play</button>
                    </div>
                    <div>
                      ${pair.label ? `<div class="step-subtitle" style="font-weight:700">${LS.escapeHtml(pair.label)}</div>` : ""}
                      <div class="contrast-jp">${LS.escapeHtml(jpPrefix + (pair.jp || ""))}</div>
                      ${pair.reading ? `<div class="contrast-reading">${LS.escapeHtml(pair.reading)}</div>` : ""}
                      ${pair.en ? `<div class="contrast-en">${LS.escapeHtml(pair.en)}</div>` : ""}
                      ${pair.note ? `<div class="contrast-note">${LS.escapeHtml(pair.note)}</div>` : ""}
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>
        </section>
      `);
    }

    // Tab 4: Examples & Vocabulary
    const jlabExamples = Array.isArray(lab.jlab_examples) ? lab.jlab_examples : [];
    if (jlabExamples.length > 0) {
      exampleSections.push(`
        <section class="lab-section">
          <h4>Immersion / Jlab Examples</h4>
          <div class="lab-example-list">
            ${jlabExamples
              .map(
                (ex, i) => `
              <div class="lab-example-card">
                <div>
                  <div class="contrast-jp">${LS.escapeHtml(ex.jp || "")}</div>
                  ${ex.reading ? `<div class="contrast-reading">${LS.escapeHtml(ex.reading)}</div>` : ""}
                  ${ex.en ? `<div class="contrast-en">${LS.escapeHtml(ex.en)}</div>` : ""}
                  ${ex.note ? `<div class="contrast-note">${LS.escapeHtml(ex.note)}</div>` : ""}
                </div>
                <div class="lab-example-actions">
                  ${typeof ex.lapses === "number" ? `<span class="meta-badge warn">${ex.lapses} lapses</span>` : ""}
                  <button type="button" class="mini-btn lab-jlab-play" data-jlab-idx="${i}">▶ Play</button>
                </div>
              </div>`
              )
              .join("")}
          </div>
        </section>
      `);
    }

    if (passageExamples.length > 0 || !hasDeep) {
      exampleSections.push(`
        <section class="lab-section">
          <h4>Passage Examples in Your Library</h4>
          ${
            passageExamples.length > 0
              ? `<div class="lab-example-list">
                  ${passageExamples
                    .map(
                      (ex, i) => `
                    <div class="lab-example-card">
                      <div>
                        <div class="step-subtitle" style="font-weight:700">
                          ${LS.escapeHtml(ex.passage_title || ex.passage_id)} · ${LS.escapeHtml(ex.sentence_id || `Sentence ${(ex.sentence_idx ?? 0) + 1}`)}
                        </div>
                        <div class="contrast-jp">${LS.escapeHtml(ex.text || "")}</div>
                        ${ex.translation ? `<div class="contrast-en">${LS.escapeHtml(ex.translation)}</div>` : ""}
                      </div>
                      <div class="lab-example-actions">
                        <button type="button" class="mini-btn lab-passage-play" data-pex-idx="${i}">▶ Play</button>
                        <button type="button" class="ghost mini-btn lab-passage-jump" data-pex-idx="${i}">Jump to Passage →</button>
                      </div>
                    </div>`
                    )
                    .join("")}
                </div>`
              : `<p class="contrast-note">No passages currently spotlight this concept yet.</p>`
          }
        </section>
      `);
    }

    const recycled = Array.isArray(lab.recycled_vocab) ? lab.recycled_vocab : [];
    if (recycled.length > 0) {
      const wordStates = state.wordStates || {};
      exampleSections.push(`
        <section class="lab-section">
          <h4>Recycled Vocabulary</h4>
          <div class="lab-chip-row">
            ${recycled
              .map((w) => {
                const ws = wordStates[w];
                const st = ws?.status ? ` (${ws.status})` : "";
                return `<span class="info-chip">${LS.escapeHtml(w + st)}</span>`;
              })
              .join("")}
          </div>
        </section>
      `);
    }

    const tabs = [
      { id: "core", label: "Core Idea", sections: coreSections },
      { id: "forms", label: "Forms & Map", sections: formsSections },
      { id: "boundaries", label: "Boundaries", sections: boundarySections },
      { id: "examples", label: "Examples", sections: exampleSections },
    ]
      .filter((t) => t.sections.length > 0)
      .map((t, idx) => ({ ...t, stepLabel: `${idx + 1}. ${t.label}` }));

    if (tabs.length <= 1) {
      body.innerHTML = tabs.map((t) => t.sections.join("")).join("");
    } else {
      const tabBarHtml = `
        <div class="lab-tabs" role="tablist" aria-label="Concept Lab Steps">
          ${tabs
            .map(
              (t, idx) =>
                `<button type="button" class="lab-tab-btn${idx === 0 ? " is-active" : ""}" data-lab-tab="${LS.escapeHtml(t.id)}" role="tab" aria-selected="${idx === 0 ? "true" : "false"}">${LS.escapeHtml(t.stepLabel)}</button>`
            )
            .join("")}
          <button type="button" class="lab-tab-btn lab-tab-all-btn" data-lab-tab="all" role="tab" aria-selected="false">All</button>
        </div>
      `;

      const panelsHtml = tabs
        .map((t, idx) => {
          const prevTab = idx > 0 ? tabs[idx - 1] : null;
          const nextTab = idx + 1 < tabs.length ? tabs[idx + 1] : null;
          return `
            <div class="lab-tab-panel${idx === 0 ? "" : " hidden"}" data-lab-panel="${LS.escapeHtml(t.id)}">
              ${t.sections.join("")}
              <div class="lab-tab-pager">
                ${
                  prevTab
                    ? `<button type="button" class="ghost mini-btn lab-pager-btn" data-go-tab="${LS.escapeHtml(prevTab.id)}">← ${LS.escapeHtml(prevTab.stepLabel)}</button>`
                    : `<span></span>`
                }
                ${
                  nextTab
                    ? `<button type="button" class="primary mini-btn lab-pager-btn" data-go-tab="${LS.escapeHtml(nextTab.id)}">Next: ${LS.escapeHtml(nextTab.stepLabel)} →</button>`
                    : `<span class="step-subtitle">End of Concept Lab</span>`
                }
              </div>
            </div>
          `;
        })
        .join("");

      body.innerHTML = tabBarHtml + panelsHtml;

      const setLabTab = (tabId) => {
        const isAll = tabId === "all";
        body.classList.toggle("is-all-tabs", isAll);
        for (const btn of body.querySelectorAll(".lab-tab-btn")) {
          const active = btn.dataset.labTab === tabId;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-selected", String(active));
        }
        for (const panel of body.querySelectorAll(".lab-tab-panel")) {
          const show = isAll || panel.dataset.labPanel === tabId;
          panel.classList.toggle("hidden", !show);
        }
        body.scrollTop = 0;
      };

      for (const btn of body.querySelectorAll(".lab-tab-btn")) {
        btn.addEventListener("click", () => setLabTab(btn.dataset.labTab));
      }
      for (const btn of body.querySelectorAll(".lab-pager-btn")) {
        btn.addEventListener("click", () => setLabTab(btn.dataset.goTab));
      }
    }

    // Bind body interactive events
    for (const btn of body.querySelectorAll(".lab-prereq-btn")) {
      btn.addEventListener("click", () => {
        const pid = btn.dataset.prereqId;
        if (pid) open(pid);
      });
    }

    for (const btn of body.querySelectorAll(".lab-pair-play")) {
      btn.addEventListener("click", () => {
        const pair = pairs[Number(btn.dataset.pairIdx)];
        if (!pair) return;
        const url = pair.audio ? `/audio/${lang}/labs/${encodeURIComponent(pair.audio)}` : null;
        LS.playAudioUrl(url, pair.tts_text || pair.jp || "");
      });
    }

    for (const btn of body.querySelectorAll(".lab-jlab-play")) {
      btn.addEventListener("click", () => {
        const ex = jlabExamples[Number(btn.dataset.jlabIdx)];
        if (!ex) return;
        const url = ex.audio ? `/audio/${lang}/labs/${encodeURIComponent(ex.audio)}` : null;
        LS.playAudioUrl(url, ex.tts_text || ex.jp || "");
      });
    }

    for (const btn of body.querySelectorAll(".lab-passage-play")) {
      btn.addEventListener("click", () => {
        const ex = passageExamples[Number(btn.dataset.pexIdx)];
        if (!ex) return;
        LS.playAudioUrl(ex.audio_url || null, ex.text || "");
      });
    }

    for (const btn of body.querySelectorAll(".lab-passage-jump")) {
      btn.addEventListener("click", async () => {
        const ex = passageExamples[Number(btn.dataset.pexIdx)];
        if (!ex) return;
        close();
        if (typeof ex.sentence_idx === "number") {
          await LS.saveCursor({ passage_id: ex.passage_id, sentence_idx: ex.sentence_idx }).catch(() => {});
        }
        await LS.openPassageStep(ex.passage_id, "reading", null);
      });
    }

    // Footer actions
    if (footer) {
      footer.classList.remove("hidden");
      footer.innerHTML = `
        <div class="lab-chip-row">
          ${
            drillCount > 0
              ? `<button type="button" class="primary" id="labPracticeConceptBtn">Practice This Concept (${drillCount} drills) →</button>`
              : `<button type="button" class="ghost" id="labNoDrillsBtn" disabled title="No targeted drills authored for this concept yet">No Targeted Drills Yet (0)</button>
                 <button type="button" class="primary" id="labPracticeReviewBtn">Open Practice Review →</button>`
          }
        </div>
        <div class="lab-chip-row">
          ${opts.stepId ? `<button type="button" class="ghost" id="labCompleteStepBtn">Complete Step ✓</button>` : ""}
          <button type="button" class="ghost" id="labFooterCloseBtn">Close</button>
        </div>
      `;

      footer.querySelector("#labPracticeConceptBtn")?.addEventListener("click", () => {
        close();
        LS.startPractice({ grammar: grammarId });
      });
      footer.querySelector("#labPracticeReviewBtn")?.addEventListener("click", () => {
        close();
        LS.startPractice({ mode: "review" });
      });
      footer.querySelector("#labCompleteStepBtn")?.addEventListener("click", async () => {
        if (!opts.stepId) return;
        try {
          await LS.completeStep(opts.stepId);
          LS.showToast("Study step marked complete!");
          close();
        } catch (err) {
          LS.showToast(`Could not complete step: ${err.message}`);
        }
      });
      footer.querySelector("#labFooterCloseBtn")?.addEventListener("click", () => close());
    }
  }

  LS.registerModule("labs", { open, close, isOpen });
})();
