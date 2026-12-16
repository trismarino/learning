/* Interactive Language Studio Frontend */
(function () {
  const KANJI_RE = /[\u4e00-\u9faf\u3005]/;
  const THEME_KEY = "language-studio-theme";
  const VIEW_KEY = "language-studio-view";

  const state = {
    languages: [],
    lang: "japanese",
    passages: [],
    currentPassage: null,
    wordStates: {},
    conceptManifest: {},
    grammarData: null,
    vocabData: null,
    stats: null,
    studyPathData: null,
    studyState: null,
    activeStepId: null,
    view: "study-path",
    mode: "reading", // reading | listening
    furigana: "all", // all | learning | off
    spotlight: true,
    showAllTranslations: false,
    revealedSentences: new Set(),
    expandedTranslations: new Set(),
    activeSentenceIdx: 0,
    isPlaying: false,
    loopSentence: false,
    speed: 1.0,
    pinnedToken: null,
    hoverHideTimer: null,
    hoverTelemetryTimer: null,
    sentencePlayCounts: Object.create(null),
    telemetrySent: new Set(),
    lastSavedCursorKey: "",
    cursorSaveTimer: null,
    lastBriefMarkdown: "",
    vocabLimit: 120,
    assetVersion: Date.now(),
    audio: new Audio(),
    audioToken: 0,
    activeClipStopper: null,
    loadLanguageSeq: 0,
    viewSwitchSeq: 0,
    nextBriefSeq: 0,
    passageSeq: 0,
    grammarSeq: 0,
    vocabSeq: 0,
  };

  const modules = {
    studyPath: null,
    feed: null,
    labs: null,
    practice: null,
  };

  const els = {
    langSelect: document.getElementById("langSelect"),
    todayPill: document.getElementById("todayPill"),
    knownPill: document.getElementById("knownPill"),
    openNextBriefBtn: document.getElementById("openNextBriefBtn"),
    themeBtn: document.getElementById("themeBtn"),
    navTabs: document.querySelectorAll(".nav-tab"),
    viewStudyPath: document.getElementById("viewStudyPath"),
    viewFeed: document.getElementById("viewFeed"),
    viewReader: document.getElementById("viewReader"),
    viewPractice: document.getElementById("viewPractice"),
    viewGrammar: document.getElementById("viewGrammar"),
    viewVocab: document.getElementById("viewVocab"),
    passageSelect: document.getElementById("passageSelect"),
    passageMeta: document.getElementById("passageMeta"),
    spotlightBtn: document.getElementById("spotlightBtn"),
    translationsBtn: document.getElementById("translationsBtn"),
    revealAllBtn: document.getElementById("revealAllBtn"),
    hideAllBtn: document.getElementById("hideAllBtn"),
    passageCanvas: document.getElementById("passageCanvas"),
    passageFooter: document.getElementById("passageFooter"),
    variationList: document.getElementById("variationList"),
    finishBtn: document.getElementById("finishBtn"),
    wordPopover: document.getElementById("wordPopover"),
    popMedia: document.getElementById("popMedia"),
    popSurface: document.getElementById("popSurface"),
    popReading: document.getElementById("popReading"),
    popLemma: document.getElementById("popLemma"),
    popPos: document.getElementById("popPos"),
    popCloseBtn: document.getElementById("popCloseBtn"),
    popGloss: document.getElementById("popGloss"),
    popCore: document.getElementById("popCore"),
    popGrammarBox: document.getElementById("popGrammarBox"),
    popGrammarTitle: document.getElementById("popGrammarTitle"),
    popGrammarNote: document.getElementById("popGrammarNote"),
    popOpenLabBtn: document.getElementById("popOpenLabBtn"),
    popExposure: document.getElementById("popExposure"),
    popStatusPills: document.getElementById("popStatusPills"),
    audioBar: document.getElementById("audioBar"),
    prevBtn: document.getElementById("prevBtn"),
    playBtn: document.getElementById("playBtn"),
    replayBtn: document.getElementById("replayBtn"),
    loopBtn: document.getElementById("loopBtn"),
    nextBtn: document.getElementById("nextBtn"),
    activeSentLabel: document.getElementById("activeSentLabel"),
    speedSelect: document.getElementById("speedSelect"),
    grammarChapterFilter: document.getElementById("grammarChapterFilter"),
    grammarBandFilter: document.getElementById("grammarBandFilter"),
    grammarStatusFilter: document.getElementById("grammarStatusFilter"),
    grammarSearch: document.getElementById("grammarSearch"),
    grammarSummary: document.getElementById("grammarSummary"),
    grammarList: document.getElementById("grammarList"),
    vocabStatusFilter: document.getElementById("vocabStatusFilter"),
    vocabSort: document.getElementById("vocabSort"),
    vocabSearch: document.getElementById("vocabSearch"),
    vocabSummary: document.getElementById("vocabSummary"),
    vocabGrid: document.getElementById("vocabGrid"),
    conceptLabModal: document.getElementById("conceptLabModal"),
    nextBriefModal: document.getElementById("nextBriefModal"),
    nextBriefCloseBtn: document.getElementById("nextBriefCloseBtn"),
    nextBriefSummary: document.getElementById("nextBriefSummary"),
    nextBriefCopyBtn: document.getElementById("nextBriefCopyBtn"),
    nextBriefRefreshBtn: document.getElementById("nextBriefRefreshBtn"),
    nextBriefMarkdown: document.getElementById("nextBriefMarkdown"),
    toast: document.getElementById("toast"),
  };

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => els.toast.classList.add("hidden"), 2800);
  }

  async function api(url, opts = {}) {
    if (window.StaticStudioTransport && typeof window.StaticStudioTransport.request === "function") {
      return window.StaticStudioTransport.request(url, opts);
    }
    const fetchOpts = { method: opts.method || "GET", headers: { ...(opts.headers || {}) } };
    if (opts.body !== undefined) {
      if (typeof opts.body === "string") {
        fetchOpts.body = opts.body;
      } else {
        fetchOpts.headers["Content-Type"] = "application/json";
        fetchOpts.body = JSON.stringify(opts.body);
      }
    }
    const res = await fetch(url, fetchOpts);
    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      data = null;
    }
    if (!res.ok) {
      throw new Error(data?.error || `HTTP ${res.status}`);
    }
    return data;
  }

  function resolveAssetUrl(url) {
    if (!url) return url;
    if (window.StaticStudioTransport && typeof window.StaticStudioTransport.resolveAssetUrl === "function") {
      return window.StaticStudioTransport.resolveAssetUrl(url);
    }
    return url;
  }

  async function apiGet(url) {
    return api(url, { method: "GET" });
  }

  async function apiPost(url, payload) {
    return api(url, { method: "POST", body: payload });
  }

  function recordTelemetry(category, data = {}, dedupeKey = null) {
    if (!category || !state.lang) return;
    if (dedupeKey) {
      if (state.telemetrySent.has(dedupeKey)) return;
      state.telemetrySent.add(dedupeKey);
    }
    const payload = { category };
    for (const field of ["passage_id", "sentence_id", "lemma", "grammar_id"]) {
      const val = data[field];
      if (val !== undefined && val !== null) {
        const str = String(val).trim();
        if (str) payload[field] = str;
      }
    }
    if (data.detail !== undefined && data.detail !== null) {
      const d = data.detail;
      if (typeof d === "string" || typeof d === "boolean") {
        payload.detail = d;
      } else if (typeof d === "number") {
        if (Number.isFinite(d)) payload.detail = d;
      } else {
        payload.detail = JSON.stringify(d);
      }
    }
    apiPost(`/api/${state.lang}/progress/telemetry`, payload).catch(() => {});
  }

  async function saveCursor(patch) {
    if (!patch || !state.lang) return null;
    if (!state.studyState) {
      state.studyState = { cursor: {}, completed_steps: [], drill_srs: {} };
    }
    const prevCursor = state.studyState.cursor || {};
    const nextPatch = { ...patch };
    if (
      nextPatch.passage_id !== undefined &&
      nextPatch.passage_id !== prevCursor.passage_id &&
      nextPatch.sentence_idx === undefined
    ) {
      nextPatch.sentence_idx = 0;
    }
    if (
      nextPatch.drill_set !== undefined &&
      nextPatch.drill_set !== prevCursor.drill_set &&
      nextPatch.drill_idx === undefined
    ) {
      nextPatch.drill_idx = 0;
    }
    state.studyState.cursor = { ...prevCursor, ...nextPatch };
    if (state.studyPathData) {
      state.studyPathData.study_state = state.studyState;
    }
    const resp = await apiPost(`/api/${state.lang}/progress/cursor`, nextPatch);
    if (resp?.study_state) {
      state.studyState = resp.study_state;
      if (state.studyPathData) state.studyPathData.study_state = resp.study_state;
    }
    return resp;
  }

  function scheduleCursorSave(passageId, idx) {
    if (!passageId) return;
    const key = `${passageId}:${idx}`;
    if (key === state.lastSavedCursorKey) return;
    state.lastSavedCursorKey = key;
    if (!state.studyState) {
      state.studyState = { cursor: {}, completed_steps: [], drill_srs: {} };
    }
    state.studyState.cursor = {
      ...(state.studyState.cursor || {}),
      passage_id: passageId,
      sentence_idx: idx,
    };
    clearTimeout(state.cursorSaveTimer);
    state.cursorSaveTimer = setTimeout(() => {
      saveCursor({ passage_id: passageId, sentence_idx: idx }).catch(() => {});
    }, 220);
  }

  async function completeStep(stepId, nextCursor) {
    if (!stepId || !state.lang) return null;
    const body = { step_id: stepId, completed: true };
    if (nextCursor && typeof nextCursor === "object") {
      body.next_cursor = nextCursor;
    }
    const resp = await apiPost(`/api/${state.lang}/progress/step`, body);
    if (resp?.study_state) {
      state.studyState = resp.study_state;
      if (state.studyPathData) {
        state.studyPathData.study_state = resp.study_state;
      }
    }
    modules.studyPath?.render?.();
    return resp;
  }

  function resolvePreferredTheme() {
    const synced = window.LearningSync?.getState?.()?.prefs?.theme;
    if (synced === "dark" || synced === "light") return synced;
    try {
      const saved = localStorage.getItem(THEME_KEY) || localStorage.getItem("math_studio_theme");
      if (saved === "dark" || saved === "light") return saved;
    } catch (_) {}
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function initTheme() {
    const theme = resolvePreferredTheme();
    document.documentElement.setAttribute("data-theme", theme);
    if (els.themeBtn) els.themeBtn.textContent = theme === "dark" ? "Light" : "Dark";
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") || "light";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_KEY, next);
      localStorage.setItem("math_studio_theme", next);
    } catch (_) {}
    window.LearningSync?.update?.((st) => {
      st.prefs = st.prefs || {};
      st.prefs.theme = next;
    });
    if (els.themeBtn) els.themeBtn.textContent = next === "dark" ? "Light" : "Dark";
  }

  function updateHeaderStats(stats) {
    if (!stats) return;
    state.stats = stats;
    els.todayPill.innerHTML = `<span class="stat-label">Today</span><strong class="stat-val">${Number(stats.today_sentences) || 0} sent</strong>`;
    els.knownPill.innerHTML = `<span class="stat-label">Known</span><strong class="stat-val">${Number(stats.known_words) || 0} / ${Number(stats.tracked_words) || 0}</strong>`;
  }

  function getWordState(lemma) {
    return state.wordStates[lemma] || { status: "new", exposure_count: 0 };
  }

  function mergeWordStates(map) {
    if (!map || typeof map !== "object") return;
    Object.assign(state.wordStates, map);
  }

  function conceptIconUrl(slug) {
    if (!slug || !state.conceptManifest[slug]) return "";
    return resolveAssetUrl(`/media/concepts/${encodeURIComponent(state.conceptManifest[slug])}?v=${state.assetVersion}`);
  }

  function renderRuby(tok, showFuri, sentIdx = -1, tokIdx = -1, opts = {}) {
    const surface = tok.surface || "";
    const reading = tok.reading || "";
    const span = document.createElement("span");
    const pos = (tok.pos || "").toLowerCase();
    if (pos === "punct" || pos === "punctuation") {
      span.className = "tok punct";
      span.textContent = surface;
      return span;
    }

    if (sentIdx >= 0 && tokIdx >= 0) {
      span.dataset.sentIdx = String(sentIdx);
      span.dataset.tokIdx = String(tokIdx);
    }

    const lemma = tok.lemma || surface;
    const wState = getWordState(lemma);
    const status = wState.status || "new";
    const furiAllowed =
      showFuri === "all" || (showFuri === "learning" && status !== "known");

    span.className = `tok status-${status}`;
    if (state.spotlight && tok.grammar_id) {
      span.classList.add("spotlight-hit");
    }
    if (opts.highlightLemma && lemma === opts.highlightLemma) {
      span.classList.add("tok-target-hit");
    }

    if (furiAllowed && Array.isArray(tok.ruby) && tok.ruby.length > 0) {
      for (const pair of tok.ruby) {
        const base = pair[0] || "";
        const rt = pair[1] || "";
        if (rt) {
          const ruby = document.createElement("ruby");
          ruby.appendChild(document.createTextNode(base));
          const rtEl = document.createElement("rt");
          rtEl.textContent = rt;
          ruby.appendChild(rtEl);
          span.appendChild(ruby);
        } else {
          span.appendChild(document.createTextNode(base));
        }
      }
    } else if (furiAllowed && reading && reading !== surface && KANJI_RE.test(surface)) {
      const ruby = document.createElement("ruby");
      ruby.appendChild(document.createTextNode(surface));
      const rtEl = document.createElement("rt");
      rtEl.textContent = reading;
      ruby.appendChild(rtEl);
      span.appendChild(ruby);
    } else {
      span.textContent = surface;
    }

    span.addEventListener("mouseenter", () => {
      if (!state.pinnedToken) openPopover(span, tok, false);
    });
    span.addEventListener("mouseleave", () => {
      if (!state.pinnedToken) schedulePopoverHide();
    });
    span.addEventListener("click", (e) => {
      e.stopPropagation();
      if (opts.onTokenClick && opts.onTokenClick(tok, span, e) === true) {
        return;
      }
      if (!opts.skipListeningMaskCheck && state.mode === "listening" && state.view === "reader") {
        const row = span.closest(".sentence-row");
        const idx = Number(row?.dataset.idx ?? -1);
        if (idx >= 0 && !state.revealedSentences.has(idx)) {
          revealSentenceManually(idx);
          return;
        }
      }
      if (state.pinnedToken && state.pinnedToken.el === span) {
        closePopover();
      } else {
        openPopover(span, tok, true);
      }
    });
    return span;
  }

  function revealSentenceManually(idx) {
    const p = state.currentPassage;
    if (!p || idx < 0 || idx >= (p.sentences || []).length) return;
    if (!state.revealedSentences.has(idx)) {
      state.revealedSentences.add(idx);
      const sent = p.sentences[idx];
      recordTelemetry(
        "early_reveal",
        { passage_id: p.id, sentence_id: sent?.id },
        `early_reveal:${p.id}:${sent?.id || idx}`
      );
    }
    renderPassage();
  }

  function toggleSentenceTranslation(idx) {
    const p = state.currentPassage;
    if (!p || idx < 0 || idx >= (p.sentences || []).length) return;
    if (state.expandedTranslations.has(idx)) {
      state.expandedTranslations.delete(idx);
    } else {
      state.expandedTranslations.add(idx);
      const sent = p.sentences[idx];
      recordTelemetry(
        "translation_peek",
        { passage_id: p.id, sentence_id: sent?.id },
        `translation_peek:${p.id}:${sent?.id || idx}`
      );
    }
    renderPassage();
  }

  function schedulePopoverHide() {
    clearTimeout(state.hoverTelemetryTimer);
    clearTimeout(state.hoverHideTimer);
    state.hoverHideTimer = setTimeout(() => {
      if (!state.pinnedToken) els.wordPopover.classList.add("hidden");
    }, 180);
  }

  function closePopover() {
    clearTimeout(state.hoverTelemetryTimer);
    if (state.pinnedToken?.el) {
      state.pinnedToken.el.classList.remove("pinned");
    }
    state.pinnedToken = null;
    els.wordPopover.classList.add("hidden");
  }

  function renderPopoverMedia(tok) {
    els.popMedia.innerHTML = "";
    const slug = tok.concept_slug;
    const diagramKey = tok.diagram;
    if (slug && state.conceptManifest[slug]) {
      const img = document.createElement("img");
      img.src = resolveAssetUrl(`/media/concepts/${encodeURIComponent(state.conceptManifest[slug])}?v=${state.assetVersion}`);
      img.alt = tok.core_meaning || tok.gloss || slug;
      els.popMedia.appendChild(img);
      return;
    }
    if (diagramKey && window.GrammarDiagrams?.has(diagramKey)) {
      els.popMedia.innerHTML = window.GrammarDiagrams.render(diagramKey);
      return;
    }
    const emoji = document.createElement("div");
    emoji.className = "popover-emoji";
    emoji.textContent = tok.emoji || (tok.grammar_id ? "🧩" : "💬");
    els.popMedia.appendChild(emoji);
  }

  function positionPopover(anchorEl) {
    const pop = els.wordPopover;
    const margin = 12;
    const gap = 8;
    pop.style.maxHeight = "";
    pop.style.overflowY = "";
    pop.classList.remove("hidden");

    const rect = anchorEl.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const audioVisible = els.audioBar && !els.audioBar.classList.contains("hidden");
    const audioRect = audioVisible ? els.audioBar.getBoundingClientRect() : null;
    const maxBottom =
      audioRect && audioRect.height > 0
        ? Math.min(window.innerHeight - 78, audioRect.top - gap)
        : window.innerHeight - margin;

    let left = rect.left + rect.width / 2 - popRect.width / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - popRect.width - margin));

    const spaceBelow = maxBottom - (rect.bottom + gap);
    const spaceAbove = rect.top - gap - margin;
    let top;

    if (popRect.height <= spaceBelow) {
      top = rect.bottom + gap;
    } else if (popRect.height <= spaceAbove) {
      top = rect.top - popRect.height - gap;
    } else {
      const canPlaceRight = rect.right + gap + popRect.width <= window.innerWidth - margin;
      const canPlaceLeft = rect.left - gap - popRect.width >= margin;
      if (Math.max(spaceBelow, spaceAbove) < 220 && (canPlaceRight || canPlaceLeft)) {
        left = canPlaceRight ? rect.right + gap : rect.left - popRect.width - gap;
        const maxH = Math.max(140, Math.floor(maxBottom - margin));
        if (popRect.height > maxH) {
          pop.style.maxHeight = `${maxH}px`;
          pop.style.overflowY = "auto";
        }
        const clampedH = Math.min(popRect.height, maxH);
        top = Math.max(margin, Math.min(rect.top, maxBottom - clampedH));
      } else if (spaceBelow >= spaceAbove) {
        const avail = Math.max(48, Math.floor(spaceBelow));
        pop.style.maxHeight = `${avail}px`;
        pop.style.overflowY = "auto";
        top = rect.bottom + gap;
      } else {
        const avail = Math.max(48, Math.floor(spaceAbove));
        pop.style.maxHeight = `${avail}px`;
        pop.style.overflowY = "auto";
        const clampedH = Math.min(popRect.height, avail);
        top = Math.max(margin, rect.top - clampedH - gap);
      }
    }

    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }

  function openPopover(anchorEl, tok, pin) {
    clearTimeout(state.hoverHideTimer);
    clearTimeout(state.hoverTelemetryTimer);
    if (state.pinnedToken?.el) {
      state.pinnedToken.el.classList.remove("pinned");
    }
    if (pin) {
      state.pinnedToken = { el: anchorEl, tok, passageId: state.currentPassage?.id || null };
      anchorEl.classList.add("pinned");
    }

    const lemma = tok.lemma || tok.surface;
    const wState = getWordState(lemma);
    renderPopoverMedia(tok);

    els.popSurface.textContent = tok.surface || "";
    els.popReading.textContent = tok.reading && tok.reading !== tok.surface ? tok.reading : "";
    els.popLemma.textContent = lemma !== tok.surface ? `Dict: ${lemma}` : "";
    els.popPos.textContent = tok.pos || "word";
    els.popGloss.textContent = tok.gloss || tok.core_meaning || "";
    els.popCore.textContent =
      tok.core_meaning && tok.core_meaning !== tok.gloss ? `Core: ${tok.core_meaning}` : "";

    if (tok.grammar_id || tok.grammar_note) {
      els.popGrammarBox.classList.remove("hidden");
      els.popGrammarTitle.textContent = tok.grammar_id || "Grammar Pattern";
      els.popGrammarNote.textContent = tok.grammar_note || "";
      if (els.popOpenLabBtn) {
        els.popOpenLabBtn.classList.toggle("hidden", !tok.grammar_id);
        els.popOpenLabBtn.dataset.grammarId = tok.grammar_id || "";
      }
    } else {
      els.popGrammarBox.classList.add("hidden");
      if (els.popOpenLabBtn) {
        els.popOpenLabBtn.classList.add("hidden");
        els.popOpenLabBtn.dataset.grammarId = "";
      }
    }

    const ankiSuffix =
      wState.anki_lapses > 0 || wState.struggled ? ` · Anki ${wState.anki_lapses || 0} lapses` : "";
    els.popExposure.textContent = `Seen ${wState.exposure_count || 0}×${ankiSuffix}`;
    const activeStatus = wState.status || "new";
    for (const btn of els.popStatusPills.querySelectorAll("button")) {
      btn.classList.toggle("active", btn.dataset.status === activeStatus);
      btn.onclick = async (e) => {
        e.stopPropagation();
        await setWordStatus(tok, btn.dataset.status);
      };
    }

    positionPopover(anchorEl);

    // Silent word_lookup telemetry
    const p = state.currentPassage;
    const row = anchorEl.closest(".sentence-row");
    const rowIdx = row ? Number(row.dataset.idx) : -1;
    const sent = rowIdx >= 0 ? p?.sentences?.[rowIdx] : null;
    const dedupeKey = `word_lookup:${p?.id || ""}:${sent?.id || ""}:${lemma}`;
    const payload = {
      passage_id: p?.id,
      sentence_id: sent?.id,
      lemma,
      grammar_id: tok.grammar_id || undefined,
    };
    if (pin) {
      recordTelemetry("word_lookup", payload, dedupeKey);
    } else {
      state.hoverTelemetryTimer = setTimeout(() => {
        recordTelemetry("word_lookup", payload, dedupeKey);
      }, 350);
    }
  }

  async function setWordStatus(tok, newStatus) {
    const lemma = tok.lemma || tok.surface;
    try {
      const resp = await apiPost(`/api/${state.lang}/progress/word`, {
        lemma,
        status: newStatus,
        reading: tok.reading || "",
        meaning: tok.core_meaning || tok.gloss || "",
        pos: tok.pos || "",
        concept_slug: tok.concept_slug || "",
      });
      state.wordStates[lemma] = resp.word;
      updateHeaderStats(resp.stats);
      for (const btn of els.popStatusPills.querySelectorAll("button")) {
        btn.classList.toggle("active", btn.dataset.status === newStatus);
      }
      renderPassage();
      if (state.view === "vocab") loadVocabView();
      modules.feed?.onWordStatusChanged?.(lemma, resp.word);
    } catch (err) {
      showToast(`Could not update word: ${err.message}`);
    }
  }

  function renderPassage() {
    const p = state.currentPassage;
    if (!p) {
      els.passageCanvas.innerHTML = `<div class="empty-state">No passages available yet.</div>`;
      els.passageFooter.classList.add("hidden");
      return;
    }

    const meta = state.passages.find((x) => x.id === p.id);
    els.passageMeta.innerHTML = "";
    const badges = [
      { text: p.level || "N5/N4", cls: "accent" },
      { text: p.genre || p.mode || "story", cls: "" },
      { text: `${(p.sentences || []).length} sentences`, cls: "" },
    ];
    if (meta?.completions) {
      badges.push({ text: `Completed ${meta.completions}×`, cls: "ok" });
    }
    for (const b of badges) {
      const span = document.createElement("span");
      span.className = `meta-badge ${b.cls}`;
      span.textContent = b.text;
      els.passageMeta.appendChild(span);
    }

    els.revealAllBtn.classList.toggle("hidden", state.mode !== "listening");
    els.hideAllBtn.classList.toggle("hidden", state.mode !== "listening");

    const prevPinned = state.pinnedToken
      ? {
          passageId: state.pinnedToken.passageId || p.id,
          sentIdx: state.pinnedToken.el?.dataset?.sentIdx ?? "",
          tokIdx: state.pinnedToken.el?.dataset?.tokIdx ?? "",
        }
      : null;

    els.passageCanvas.innerHTML = "";
    const head = document.createElement("div");
    head.className = "passage-title-block";
    head.innerHTML = `
      <h2 class="passage-title-jp">${escapeHtml(p.title || p.id)}</h2>
      <div class="passage-title-en">${escapeHtml(p.title_en || "")}</div>
      <p class="passage-summary">${escapeHtml(p.summary || "")}</p>
    `;
    els.passageCanvas.appendChild(head);

    const list = document.createElement("div");
    list.className = "sentence-list";
    const sentences = p.sentences || [];

    sentences.forEach((sent, idx) => {
      const row = document.createElement("div");
      row.className = "sentence-row" + (idx === state.activeSentenceIdx ? " active" : "");
      row.dataset.idx = String(idx);

      const playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "sent-play-btn";
      playBtn.title = "Play sentence";
      playBtn.textContent = idx === state.activeSentenceIdx && state.isPlaying ? "❚❚" : "▶";
      playBtn.addEventListener("click", () => playSentence(idx, true));

      const content = document.createElement("div");
      content.className = "sent-content";

      const tokenBox = document.createElement("div");
      const masked = state.mode === "listening" && !state.revealedSentences.has(idx);
      tokenBox.className = "sent-tokens" + (masked ? " listening-masked" : "");
      if (sent.speaker && sent.speaker !== "narrator") {
        const sp = document.createElement("span");
        sp.className = "speaker-tag";
        sp.textContent = sent.speaker_label || sent.speaker;
        tokenBox.appendChild(sp);
      }
      for (const [tokIdx, tok] of (sent.tokens || []).entries()) {
        tokenBox.appendChild(renderRuby(tok, state.furigana, idx, tokIdx));
      }
      if (masked) {
        tokenBox.addEventListener("click", () => {
          revealSentenceManually(idx);
        });
      }
      content.appendChild(tokenBox);

      const showTrans = state.showAllTranslations || state.expandedTranslations.has(idx);
      if (showTrans) {
        const tr = document.createElement("div");
        tr.className = "sent-translation";
        tr.innerHTML = `
          <div class="sent-trans-natural">${escapeHtml(sent.translation || "")}</div>
          ${sent.literal ? `<div class="sent-trans-literal">Literal: ${escapeHtml(sent.literal)}</div>` : ""}
        `;
        content.appendChild(tr);
      }

      const actions = document.createElement("div");
      actions.className = "sent-actions";
      if (state.mode === "listening") {
        const revBtn = document.createElement("button");
        revBtn.type = "button";
        revBtn.className = "mini-btn";
        revBtn.textContent = masked ? "Reveal" : "Hide";
        revBtn.addEventListener("click", () => {
          if (masked) {
            revealSentenceManually(idx);
          } else {
            state.revealedSentences.delete(idx);
            renderPassage();
          }
        });
        actions.appendChild(revBtn);
      }
      const trBtn = document.createElement("button");
      trBtn.type = "button";
      trBtn.className = "mini-btn";
      trBtn.textContent = showTrans ? "Hide Gloss" : "Gloss";
      trBtn.addEventListener("click", () => {
        toggleSentenceTranslation(idx);
      });
      actions.appendChild(trBtn);

      row.addEventListener("click", (e) => {
        if (e.target.closest("button, .tok, a")) return;
        if (state.activeSentenceIdx !== idx) {
          state.activeSentenceIdx = idx;
          scheduleCursorSave(p.id, idx);
          for (const r of list.querySelectorAll(".sentence-row")) {
            r.classList.toggle("active", Number(r.dataset.idx) === idx);
          }
          updateAudioBarLabel();
        }
      });

      row.appendChild(playBtn);
      row.appendChild(content);
      row.appendChild(actions);
      list.appendChild(row);
    });

    els.passageCanvas.appendChild(list);

    // Variation recap & finish button
    const spotlights = p.grammar_spotlights || [];
    els.variationList.innerHTML = "";
    const uniqueVars = [];
    for (const sp of spotlights) {
      const label = `${sp.grammar_id}: ${sp.variation}`;
      if (!uniqueVars.includes(label)) uniqueVars.push(label);
    }
    for (const label of uniqueVars) {
      const chip = document.createElement("span");
      chip.className = "var-chip";
      chip.textContent = label;
      els.variationList.appendChild(chip);
    }
    els.finishBtn.textContent = `Finish Passage (+${sentences.length} sentences)`;
    els.passageFooter.classList.remove("hidden");
    updateAudioBarLabel();

    if (prevPinned) {
      let reanchored = null;
      if (prevPinned.passageId === p.id && prevPinned.sentIdx !== "" && prevPinned.tokIdx !== "") {
        const cand = els.passageCanvas.querySelector(
          `.tok[data-sent-idx="${prevPinned.sentIdx}"][data-tok-idx="${prevPinned.tokIdx}"]`
        );
        if (cand && !cand.closest(".listening-masked")) {
          reanchored = cand;
        }
      }
      if (reanchored && state.pinnedToken) {
        state.pinnedToken.el = reanchored;
        reanchored.classList.add("pinned");
        positionPopover(reanchored);
      } else {
        closePopover();
      }
    }
  }

  function updateAudioBarLabel() {
    const total = (state.currentPassage?.sentences || []).length || 1;
    els.activeSentLabel.textContent = `Sentence ${state.activeSentenceIdx + 1} / ${total}`;
    els.playBtn.textContent = state.isPlaying ? "⏸ Pause" : "▶ Play";
  }

  function clearActiveClipStopper() {
    if (typeof state.activeClipStopper === "function") {
      const fn = state.activeClipStopper;
      state.activeClipStopper = null;
      fn();
    }
  }

  function stopAudio() {
    const wasPlaying = state.isPlaying;
    state.audioToken += 1;
    state.isPlaying = false;
    state.audio.ontimeupdate = null;
    state.audio.onended = null;
    state.audio.onerror = null;
    state.audio.pause();
    window.speechSynthesis?.cancel();
    clearActiveClipStopper();
    updateAudioBarLabel();
    if (wasPlaying && state.view === "reader" && state.currentPassage) {
      for (const btn of els.passageCanvas.querySelectorAll(".sent-play-btn")) {
        btn.textContent = "▶";
      }
    }
  }

  function playSentence(idx, continuous) {
    const p = state.currentPassage;
    if (!p || !p.sentences?.length) return;
    const sentences = p.sentences;
    if (idx < 0) idx = 0;
    if (idx >= sentences.length) {
      stopAudio();
      return;
    }

    clearActiveClipStopper();
    state.audioToken += 1;
    const token = state.audioToken;
    state.activeSentenceIdx = idx;
    state.isPlaying = true;
    const sent = sentences[idx];
    scheduleCursorSave(p.id, idx);

    // Silent audio_replay & speed_slow telemetry
    const sentKey = `${p.id}:${sent.id || idx}`;
    const playCount = (state.sentencePlayCounts[sentKey] || 0) + 1;
    state.sentencePlayCounts[sentKey] = playCount;
    if (playCount >= 2) {
      recordTelemetry(
        "audio_replay",
        { passage_id: p.id, sentence_id: sent.id, detail: `count=${playCount}` },
        `audio_replay:${sentKey}`
      );
    }
    if (state.speed <= 0.85) {
      recordTelemetry(
        "speed_slow",
        { passage_id: p.id, sentence_id: sent.id, detail: state.speed },
        `speed_slow:${p.id}:${state.speed}`
      );
    }

    const row = els.passageCanvas.querySelector(`.sentence-row[data-idx="${idx}"]`);
    row?.scrollIntoView({ behavior: "smooth", block: "center" });

    renderPassage();

    const onSentenceDone = () => {
      if (!state.isPlaying || token !== state.audioToken) return;
      if (state.mode === "listening") {
        // Auto-reveal after playback completes: do NOT emit early_reveal
        state.revealedSentences.add(idx);
      }
      if (state.loopSentence) {
        playSentence(idx, continuous);
      } else if (continuous && idx + 1 < sentences.length) {
        playSentence(idx + 1, true);
      } else {
        stopAudio();
      }
    };

    const onPlayFailure = (err) => {
      if (token !== state.audioToken || !state.isPlaying || err?.name === "AbortError") return;
      speakFallback(sent, onSentenceDone, state.speed);
    };

    if (p.mode === "song" && p.audio_track && typeof sent.start_sec === "number") {
      const src = resolveAssetUrl(`/audio/${state.lang}/tracks/${encodeURIComponent(p.audio_track)}`);
      if (!state.audio.src.endsWith(src)) {
        state.audio.src = src;
      }
      state.audio.currentTime = sent.start_sec;
      state.audio.playbackRate = state.speed;
      state.audio.onended = null;
      state.audio.onerror = () => onPlayFailure();
      state.audio.ontimeupdate = () => {
        if (token !== state.audioToken) return;
        if (typeof sent.end_sec === "number" && state.audio.currentTime >= sent.end_sec) {
          state.audio.ontimeupdate = null;
          onSentenceDone();
        }
      };
      state.audio.play().catch(onPlayFailure);
      return;
    }

    if (sent.audio) {
      state.audio.ontimeupdate = null;
      state.audio.onended = onSentenceDone;
      state.audio.onerror = () => onPlayFailure();
      state.audio.src = resolveAssetUrl(`/audio/${state.lang}/${encodeURIComponent(p.id)}/${encodeURIComponent(sent.audio)}`);
      state.audio.playbackRate = state.speed;
      state.audio.play().catch(onPlayFailure);
      return;
    }

    speakFallback(sent, onSentenceDone, state.speed);
  }

  function speakFallback(sent, onDone, rateOverride) {
    if (!window.speechSynthesis) {
      if (typeof onDone === "function") onDone();
      else stopAudio();
      return false;
    }
    window.speechSynthesis.cancel();
    const text = sent?.text || (sent?.tokens || []).map((t) => t.surface).join("");
    if (!text) {
      if (typeof onDone === "function") onDone();
      return false;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = state.lang === "korean" ? "ko-KR" : "ja-JP";
    utter.rate = Number(rateOverride || state.speed) || 1.0;
    utter.onend = () => {
      if (typeof onDone === "function") onDone();
    };
    utter.onerror = () => {
      if (typeof onDone === "function") onDone();
    };
    window.speechSynthesis.speak(utter);
    return true;
  }

  async function playAudioUrl(url, fallbackText, speed, callbacks = {}) {
    stopAudio();
    const token = state.audioToken;
    const isStale = () => token !== state.audioToken;
    const rate = Number(speed || state.speed) || 1.0;
    const resolvedUrl = resolveAssetUrl(url);
    state.activeClipStopper =
      typeof callbacks?.onStop === "function" ? () => callbacks.onStop() : null;

    const onEnded = () => {
      if (isStale()) return;
      state.activeClipStopper = null;
      callbacks?.onEnded?.();
    };
    const triggerFallback = () => {
      if (isStale()) return { playing: false, source: "aborted" };
      if (fallbackText) {
        const started = speakFallback({ text: fallbackText }, onEnded, rate);
        if (started) {
          callbacks?.onStart?.();
          return { playing: true, source: "tts" };
        }
      }
      state.activeClipStopper = null;
      callbacks?.onError?.();
      return { playing: false, source: "none" };
    };

    if (!resolvedUrl) {
      return triggerFallback();
    }

    return new Promise((resolve) => {
      let settled = false;
      const finishResolve = (val) => {
        if (!settled) {
          settled = true;
          resolve(val);
        }
      };
      state.audio.ontimeupdate = null;
      state.audio.onended = () => {
        state.audio.onended = null;
        onEnded();
      };
      state.audio.onerror = () => {
        state.audio.onerror = null;
        if (isStale()) {
          finishResolve({ playing: false, source: "aborted" });
          return;
        }
        finishResolve(triggerFallback());
      };
      if (typeof callbacks?.startSec === "number") {
        if (!state.audio.src.endsWith(resolvedUrl)) {
          state.audio.src = resolvedUrl;
        }
        state.audio.currentTime = callbacks.startSec;
        state.audio.ontimeupdate = () => {
          if (isStale()) return;
          if (typeof callbacks.endSec === "number" && state.audio.currentTime >= callbacks.endSec) {
            state.audio.ontimeupdate = null;
            state.audio.pause();
            onEnded();
          }
        };
      } else {
        state.audio.src = resolvedUrl;
      }
      state.audio.playbackRate = rate;
      const playPromise = state.audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            if (isStale()) {
              finishResolve({ playing: false, source: "aborted" });
              return;
            }
            callbacks?.onStart?.();
            finishResolve({ playing: true, source: "mp3" });
          })
          .catch((err) => {
            if (isStale() || err?.name === "AbortError") {
              finishResolve({ playing: false, source: "aborted" });
              return;
            }
            finishResolve(triggerFallback());
          });
      } else {
        callbacks?.onStart?.();
        finishResolve({ playing: true, source: "mp3" });
      }
    });
  }

  async function selectPassage(passageId, opts = {}) {
    const mySeq = ++state.passageSeq;
    const reqLang = state.lang;
    stopAudio();
    closePopover();
    const payload = await apiGet(`/api/${reqLang}/passages/${encodeURIComponent(passageId)}`);
    if (mySeq !== state.passageSeq || reqLang !== state.lang) return;
    state.currentPassage = payload.passage;
    mergeWordStates(payload.word_states || {});
    state.conceptManifest = payload.concept_manifest || {};
    state.sentencePlayCounts = Object.create(null);
    if (!opts.preserveStep) {
      state.activeStepId = null;
    }
    if (els.passageSelect && els.passageSelect.value !== passageId) {
      els.passageSelect.value = passageId;
    }

    const sentences = state.currentPassage?.sentences || [];
    const maxIdx = Math.max(0, sentences.length - 1);
    let initialIdx = 0;
    if (typeof opts.sentenceIdx === "number") {
      initialIdx = opts.sentenceIdx;
    } else if (
      state.studyState?.cursor?.passage_id === passageId &&
      typeof state.studyState?.cursor?.sentence_idx === "number"
    ) {
      initialIdx = state.studyState.cursor.sentence_idx;
    }
    state.activeSentenceIdx = Math.max(0, Math.min(maxIdx, initialIdx));
    state.revealedSentences.clear();
    state.expandedTranslations.clear();
    renderPassage();

    if (state.activeSentenceIdx > 0 && state.view === "reader") {
      const row = els.passageCanvas.querySelector(`.sentence-row[data-idx="${state.activeSentenceIdx}"]`);
      row?.scrollIntoView({ behavior: "auto", block: "nearest" });
    }
    if (!opts.skipCursorSave && state.currentPassage) {
      scheduleCursorSave(state.currentPassage.id, state.activeSentenceIdx);
    }
  }

  async function loadLanguage(lang) {
    const myLangSeq = ++state.loadLanguageSeq;
    const startViewSeq = state.viewSwitchSeq;
    state.passageSeq += 1;
    state.grammarSeq += 1;
    state.vocabSeq += 1;
    modules.practice?.reset?.();
    stopAudio();
    closePopover();
    state.lang = lang;
    state.wordStates = {};
    state.sentencePlayCounts = Object.create(null);
    state.telemetrySent.clear();
    state.lastSavedCursorKey = "";
    state.activeStepId = null;
    state.studyPathData = null;
    state.studyState = null;
    state.grammarData = null;
    state.vocabData = null;

    const [passagesResp, statsResp, spResp] = await Promise.all([
      apiGet(`/api/${lang}/passages`),
      apiGet(`/api/${lang}/stats`),
      apiGet(`/api/${lang}/study-path`).catch(() => null),
    ]);
    if (myLangSeq !== state.loadLanguageSeq) return;
    state.passages = passagesResp.passages || [];
    state.studyPathData = spResp;
    state.studyState = spResp?.study_state || null;
    updateHeaderStats(statsResp);

    els.passageSelect.innerHTML = "";
    for (const p of state.passages) {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = `${p.title} (${p.level || "N5/N4"} · ${p.sentence_count} sent)`;
      els.passageSelect.appendChild(opt);
    }

    const savedPid = state.studyState?.cursor?.passage_id;
    const hasSavedPid = savedPid && state.passages.some((p) => p.id === savedPid);
    const initialPid = hasSavedPid ? savedPid : state.passages[0]?.id;

    if (initialPid) {
      await selectPassage(initialPid, { skipCursorSave: true });
    } else {
      state.currentPassage = null;
      renderPassage();
    }
    if (myLangSeq !== state.loadLanguageSeq) return;

    if (state.view === "study-path") {
      if (modules.studyPath?.render && spResp) modules.studyPath.render();
      else if (state.viewSwitchSeq === startViewSeq) await modules.studyPath?.load?.();
    } else if (state.viewSwitchSeq === startViewSeq) {
      if (state.view === "practice") {
        await modules.practice?.show?.();
      } else if (state.view === "grammar") {
        await loadGrammarView();
      } else if (state.view === "vocab") {
        await loadVocabView();
      }
    }
    await modules.feed?.onLanguageChanged?.(lang, state.view === "feed");
  }

  async function loadGrammarView() {
    const mySeq = ++state.grammarSeq;
    const reqLang = state.lang;
    const data = await apiGet(`/api/${reqLang}/grammar`);
    if (mySeq !== state.grammarSeq || reqLang !== state.lang) return;
    state.grammarData = data;
    const prevCh = els.grammarChapterFilter.value;
    els.grammarChapterFilter.innerHTML = '<option value="all">All Chapters</option>';
    for (const ch of data.chapters || []) {
      const opt = document.createElement("option");
      opt.value = String(ch.chapter);
      opt.textContent = `Ch. ${ch.chapter}: ${ch.title}`;
      els.grammarChapterFilter.appendChild(opt);
    }
    if ([...els.grammarChapterFilter.options].some((o) => o.value === prevCh)) {
      els.grammarChapterFilter.value = prevCh;
    }
    renderGrammarView();
  }

  function renderGrammarView() {
    const data = state.grammarData;
    if (!data) return;
    const concepts = data.concepts || [];
    const chFilter = els.grammarChapterFilter.value;
    const bandFilter = els.grammarBandFilter.value;
    const statusFilter = els.grammarStatusFilter.value;
    const query = els.grammarSearch.value.trim().toLowerCase();

    const practiced = concepts.filter(
      (c) => (c.exposure_count || 0) > 0 || (c.status && c.status !== "unseen")
    ).length;
    const totalVars = concepts.reduce((acc, c) => acc + (c.variations_seen?.length || 0), 0);
    const highFriction = concepts.filter((c) => c.anki_friction === "high").length;
    els.grammarSummary.innerHTML = `
      <span class="stat-pill">${concepts.length} Tae Kim Concepts</span>
      <span class="stat-pill">${practiced} Reached / Practiced</span>
      <span class="stat-pill">${highFriction} High Friction (Anki)</span>
      <span class="stat-pill">${totalVars} Variation Axes Seen</span>
    `;

    const filtered = concepts.filter((c) => {
      if (chFilter !== "all" && String(c.chapter) !== chFilter) return false;
      if (bandFilter !== "all" && !(c.jlpt_band || "").includes(bandFilter)) return false;
      if (statusFilter === "friction") {
        if (c.anki_friction !== "high") return false;
      } else if (statusFilter !== "all" && (c.status || "unseen") !== statusFilter) {
        return false;
      }
      if (query) {
        const hay = [c.id, c.title, c.mental_model, c.core_forms, ...(c.patterns || [])]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    els.grammarList.innerHTML = "";
    if (filtered.length === 0) {
      els.grammarList.innerHTML = `<div class="card empty-state" style="grid-column:1/-1">No concepts match the current filters.</div>`;
      return;
    }
    for (const c of filtered) {
      const card = document.createElement("article");
      card.className = "card grammar-card";
      const seenSet = new Set(c.variations_seen || []);
      const statusCls = c.anki_friction === "high" ? "warn" : c.exposure_count > 0 || c.status === "practicing" ? "ok" : "";
      const ankiCards = Number(c.anki_cards_reviewed || 0);
      const ankiLapses = Number(c.anki_lapses || 0);
      const frictionBadge =
        c.anki_friction === "high" ? `<span class="meta-badge warn">High Friction</span>` : "";
      const ankiLine =
        ankiCards > 0
          ? `<div class="anki-meta">Jlab: ${ankiCards} cards · ${ankiLapses} lapses (${escapeHtml(c.status || "practicing")})</div>`
          : "";
      card.innerHTML = `
        <div class="grammar-card-head">
          <h3>${escapeHtml(c.title)}</h3>
          <div style="display:flex;gap:4px;align-items:center;flex-shrink:0">
            ${frictionBadge}
            <span class="meta-badge ${statusCls}">§${escapeHtml(c.section)} · ${escapeHtml(c.jlpt_band)} · ${escapeHtml(c.exposure_count || 0)}×</span>
          </div>
        </div>
        ${ankiLine}
        <div class="grammar-patterns">
          ${(c.patterns || []).map((pat) => `<span class="pat-chip">${escapeHtml(pat)}</span>`).join("")}
        </div>
        <p class="grammar-model">${escapeHtml(c.mental_model || "")}</p>
        <p class="grammar-forms"><strong>Forms:</strong> ${escapeHtml(c.core_forms || "")}</p>
        <ul class="axis-list">
          ${(c.variation_axes || [])
            .map(
              (ax) =>
                `<li class="${seenSet.has(ax) ? "seen" : ""}">${seenSet.has(ax) ? "✓ " : ""}${escapeHtml(ax)}</li>`
            )
            .join("")}
        </ul>
        <div class="grammar-card-actions">
          <button type="button" class="ghost mini-btn open-lab-btn" data-grammar-id="${escapeHtml(c.id)}">Open Concept Lab →</button>
        </div>
      `;
      els.grammarList.appendChild(card);
    }
  }

  async function loadVocabView() {
    const mySeq = ++state.vocabSeq;
    const reqLang = state.lang;
    const data = await apiGet(`/api/${reqLang}/vocab`);
    if (mySeq !== state.vocabSeq || reqLang !== state.lang) return;
    state.vocabData = data;
    state.conceptManifest = data.concept_manifest || state.conceptManifest;
    renderVocabView();
  }

  function renderVocabView() {
    const data = state.vocabData;
    if (!data) return;
    const words = Object.values(data.words || {});
    const statusFilter = els.vocabStatusFilter.value;
    const sortMode = els.vocabSort?.value || "struggled";
    const query = els.vocabSearch.value.trim().toLowerCase();
    const struggledTotal = words.filter((w) => w.struggled).length;

    const filtered = words
      .filter((w) => {
        if (statusFilter === "struggled") {
          if (!w.struggled) return false;
        } else if (statusFilter !== "all" && (w.status || "new") !== statusFilter) {
          return false;
        }
        if (query) {
          const hay = [w.lemma, w.reading, ...(w.meanings || [])].join(" ").toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortMode === "struggled") {
          return (
            (b.struggled ? 1 : 0) - (a.struggled ? 1 : 0) ||
            (b.anki_lapses || 0) - (a.anki_lapses || 0) ||
            (b.anki_difficulty || 0) - (a.anki_difficulty || 0) ||
            (b.exposure_count || 0) - (a.exposure_count || 0)
          );
        }
        if (sortMode === "ivl") {
          return (b.anki_ivl || 0) - (a.anki_ivl || 0) || (b.anki_reps || 0) - (a.anki_reps || 0);
        }
        if (sortMode === "alpha") {
          return String(a.reading || a.lemma || "").localeCompare(String(b.reading || b.lemma || ""), "ja");
        }
        return (b.exposure_count || 0) - (a.exposure_count || 0) || (b.anki_lapses || 0) - (a.anki_lapses || 0);
      });

    const visible = filtered.slice(0, state.vocabLimit);
    els.vocabSummary.textContent = `Showing ${visible.length} of ${filtered.length} matching (${words.length} total tracked · ${struggledTotal} struggled)`;
    els.vocabGrid.innerHTML = "";

    if (filtered.length === 0) {
      els.vocabGrid.innerHTML = `<div class="card empty-state" style="grid-column:1/-1">No tracked words match yet. Hover any word in a passage or finish a story to populate your bank.</div>`;
      return;
    }

    for (const w of visible) {
      const card = document.createElement("div");
      card.className = "card vocab-card";
      const slug = w.concept_slug;
      const thumbBlock =
        slug && state.conceptManifest[slug]
          ? `<div class="vocab-thumb"><img src="${escapeHtml(resolveAssetUrl(`/media/concepts/${encodeURIComponent(state.conceptManifest[slug])}?v=${state.assetVersion}`))}" alt="${escapeHtml(w.lemma)}" loading="lazy" /></div>`
          : "";
      const struggledBadge = w.struggled ? `<span class="meta-badge warn">Struggled</span>` : "";
      const ankiBits = [];
      if (w.anki_lapses > 0 || w.anki_ivl > 0 || w.anki_reps > 0) {
        ankiBits.push(`Anki: ${w.anki_lapses || 0} lapses · ${w.anki_ivl || 0}d`);
        if (typeof w.anki_difficulty === "number") ankiBits.push(`D ${w.anki_difficulty.toFixed(1)}`);
      }
      const ankiLine = ankiBits.length ? `<div class="anki-meta">${escapeHtml(ankiBits.join(" · "))}</div>` : "";
      card.innerHTML = `
        ${thumbBlock}
        <div class="vocab-info">
          <div class="vocab-head">
            <span class="vocab-lemma">${escapeHtml(w.lemma)}</span>
            <span class="vocab-reading">${escapeHtml(w.reading || "")}</span>
            ${struggledBadge}
            <span class="pop-exposure" style="margin-left:auto">${escapeHtml(w.exposure_count || 0)}×</span>
          </div>
          <div class="vocab-meaning">${escapeHtml((w.meanings || []).join("; ") || "—")}</div>
          ${ankiLine}
          <div class="status-pills">
            ${["new", "learning", "familiar", "known"]
              .map(
                (st) =>
                  `<button type="button" data-status="${st}" class="${(w.status || "new") === st ? "active" : ""}">${st[0].toUpperCase() + st.slice(1)}</button>`
              )
              .join("")}
          </div>
        </div>
      `;
      for (const btn of card.querySelectorAll("button[data-status]")) {
        btn.addEventListener("click", async () => {
          await setWordStatus({ surface: w.lemma, lemma: w.lemma, reading: w.reading }, btn.dataset.status);
        });
      }
      els.vocabGrid.appendChild(card);
    }

    if (visible.length < filtered.length) {
      const moreWrap = document.createElement("div");
      moreWrap.className = "load-more-wrap";
      const moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "ghost";
      moreBtn.textContent = `Show More (${filtered.length - visible.length} remaining)`;
      moreBtn.addEventListener("click", () => {
        state.vocabLimit += 120;
        renderVocabView();
      });
      moreWrap.appendChild(moreBtn);
      els.vocabGrid.appendChild(moreWrap);
    }
  }

  function setFurigana(next) {
    state.furigana = next;
    for (const b of document.querySelectorAll("[data-furi]")) {
      b.classList.toggle("active", b.dataset.furi === next);
    }
    if (state.currentPassage) renderPassage();
    modules.feed?.onPreferencesChanged?.();
  }

  function setSpeed(nextSpeed, opts = {}) {
    const val = Number(nextSpeed) || 1.0;
    state.speed = val;
    if (els.speedSelect) els.speedSelect.value = String(val);
    state.audio.playbackRate = val;
    if (opts.recordSlowTelemetry && state.speed <= 0.85) {
      const p = state.currentPassage;
      const sent = p?.sentences?.[state.activeSentenceIdx];
      recordTelemetry(
        "speed_slow",
        { passage_id: p?.id, sentence_id: sent?.id, detail: state.speed },
        `speed_slow:${p?.id || "none"}:${state.speed}`
      );
    }
    modules.feed?.onPreferencesChanged?.();
  }

  async function openInReader(passageId, sentenceIdx = 0) {
    switchView("reader");
    if (passageId) {
      await selectPassage(passageId, { sentenceIdx, preserveStep: true });
    }
  }

  function switchView(viewName, opts = {}) {
    state.viewSwitchSeq += 1;
    if (state.view !== viewName) {
      stopAudio();
    }
    state.view = viewName;
    if (!opts.skipViewSave) {
      localStorage.setItem(VIEW_KEY, viewName);
    }
    for (const tab of els.navTabs) {
      tab.classList.toggle("active", tab.dataset.view === viewName);
    }
    els.viewStudyPath?.classList.toggle("hidden", viewName !== "study-path");
    els.viewFeed?.classList.toggle("hidden", viewName !== "feed");
    els.viewReader?.classList.toggle("hidden", viewName !== "reader");
    els.viewPractice?.classList.toggle("hidden", viewName !== "practice");
    els.viewGrammar?.classList.toggle("hidden", viewName !== "grammar");
    els.viewVocab?.classList.toggle("hidden", viewName !== "vocab");
    els.audioBar?.classList.toggle("hidden", viewName !== "reader");
    closePopover();
    if (!opts.skipModuleShow) {
      if (viewName === "study-path") {
        if (state.studyPathData && modules.studyPath?.render) modules.studyPath.render();
        else modules.studyPath?.load?.();
      }
      if (viewName === "feed") modules.feed?.show?.();
      if (viewName === "practice") modules.practice?.show?.();
      if (viewName === "grammar") loadGrammarView();
      if (viewName === "vocab") loadVocabView();
    }
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderBriefSummary(summary) {
    if (!els.nextBriefSummary) return;
    if (!summary || typeof summary !== "object") {
      els.nextBriefSummary.innerHTML = "";
      return;
    }
    const items = [];
    if (typeof summary.completed_steps === "number") {
      items.push({ label: "Completed Steps", value: String(summary.completed_steps) });
    }
    const telemetry = summary.telemetry_totals || summary.friction_totals || summary.totals;
    if (typeof summary.telemetry_event_count === "number") {
      items.push({ label: "Telemetry Events", value: String(summary.telemetry_event_count) });
    } else if (telemetry && typeof telemetry === "object") {
      const totalEvents = Object.values(telemetry).reduce((a, b) => a + (Number(b) || 0), 0);
      items.push({ label: "Telemetry Events", value: String(totalEvents) });
    } else if (typeof summary.total_telemetry_events === "number") {
      items.push({ label: "Telemetry Events", value: String(summary.total_telemetry_events) });
    }
    if (Array.isArray(summary.weak_drills)) {
      items.push({ label: "Weak / Missed Drills", value: String(summary.weak_drills.length) });
    } else if (Array.isArray(summary.drill_misses)) {
      items.push({ label: "Drill Misses", value: String(summary.drill_misses.length) });
    } else if (typeof summary.drill_misses === "number") {
      items.push({ label: "Drill Misses", value: String(summary.drill_misses) });
    }
    if (typeof summary.struggled_vocab_total === "number") {
      items.push({ label: "Struggled Vocab", value: String(summary.struggled_vocab_total) });
    } else if (Array.isArray(summary.struggled_vocab)) {
      items.push({ label: "Struggled Vocab", value: String(summary.struggled_vocab.length) });
    } else if (typeof summary.struggled_vocab_count === "number") {
      items.push({ label: "Struggled Vocab", value: String(summary.struggled_vocab_count) });
    }
    if (Array.isArray(summary.passage_coverage_gaps)) {
      items.push({ label: "Coverage Gaps", value: String(summary.passage_coverage_gaps.length) });
    }
    if (Array.isArray(summary.frontier_unseen_grammar)) {
      items.push({ label: "Grammar Frontier", value: String(summary.frontier_unseen_grammar.length) });
    } else if (Array.isArray(summary.grammar_frontier)) {
      items.push({ label: "Grammar Frontier", value: String(summary.grammar_frontier.length) });
    } else if (Array.isArray(summary.high_friction_grammar)) {
      items.push({ label: "High-Friction Grammar", value: String(summary.high_friction_grammar.length) });
    }
    if (items.length === 0) {
      for (const [k, v] of Object.entries(summary)) {
        if (typeof v === "number" || typeof v === "string") {
          items.push({ label: k.replace(/_/g, " "), value: String(v) });
        } else if (Array.isArray(v)) {
          items.push({ label: k.replace(/_/g, " "), value: String(v.length) });
        }
      }
    }
    els.nextBriefSummary.innerHTML = `
      <div class="brief-summary-grid">
        ${items
          .slice(0, 6)
          .map(
            (it) => `
          <div class="brief-stat-box">
            <div class="brief-stat-label">${escapeHtml(it.label)}</div>
            <div class="brief-stat-val">${escapeHtml(it.value)}</div>
          </div>`
          )
          .join("")}
      </div>
    `;
  }

  let briefPreviouslyFocused = null;

  async function openNextBriefModal() {
    if (!els.nextBriefModal) return;
    const mySeq = ++state.nextBriefSeq;
    const reqLang = state.lang;
    const wasHidden = els.nextBriefModal.classList.contains("hidden");
    if (wasHidden) {
      briefPreviouslyFocused = document.activeElement;
    }
    closePopover();
    els.nextBriefModal.classList.remove("hidden");
    document.body.classList.add("modal-open");
    if (wasHidden) {
      els.nextBriefCloseBtn?.focus();
    }
    if (els.nextBriefSummary) els.nextBriefSummary.innerHTML = "";
    if (els.nextBriefMarkdown) els.nextBriefMarkdown.textContent = "Generating brief...";
    try {
      const data = await apiGet(`/api/${reqLang}/next-brief`);
      if (
        mySeq !== state.nextBriefSeq ||
        reqLang !== state.lang ||
        els.nextBriefModal.classList.contains("hidden")
      ) {
        return;
      }
      state.lastBriefMarkdown = data.markdown || "";
      renderBriefSummary(data.summary);
      if (els.nextBriefMarkdown) {
        els.nextBriefMarkdown.textContent = state.lastBriefMarkdown || "(Empty brief)";
      }
    } catch (err) {
      if (
        mySeq !== state.nextBriefSeq ||
        reqLang !== state.lang ||
        els.nextBriefModal.classList.contains("hidden")
      ) {
        return;
      }
      state.lastBriefMarkdown = "";
      if (els.nextBriefMarkdown) {
        els.nextBriefMarkdown.textContent = `Could not generate brief: ${err.message}`;
      }
    }
  }

  function closeNextBriefModal() {
    if (!els.nextBriefModal) return;
    state.nextBriefSeq += 1;
    els.nextBriefModal.classList.add("hidden");
    if (!modules.labs?.isOpen?.()) {
      document.body.classList.remove("modal-open");
    }
    if (briefPreviouslyFocused && typeof briefPreviouslyFocused.focus === "function") {
      briefPreviouslyFocused.focus();
    }
    briefPreviouslyFocused = null;
  }

  async function copyNextBriefMarkdown() {
    const text = state.lastBriefMarkdown || els.nextBriefMarkdown?.textContent || "";
    if (!text) {
      showToast("Nothing to copy yet");
      return;
    }
    let copied = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch (_) {
        copied = false;
      }
    }
    if (!copied) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        copied = document.execCommand("copy");
      } catch (_) {
        copied = false;
      }
      document.body.removeChild(ta);
    }
    showToast(copied ? "Brief copied to clipboard!" : "Copy failed — select text manually");
  }

  function openLab(grammarId, opts = {}) {
    if (!grammarId) return;
    let returnFocusEl = opts.returnFocusEl || null;
    if (!returnFocusEl && els.wordPopover?.contains(document.activeElement)) {
      const anchor = state.pinnedToken?.el;
      if (anchor && anchor.isConnected) {
        if (!anchor.hasAttribute("tabindex")) anchor.setAttribute("tabindex", "-1");
        returnFocusEl = anchor;
      } else {
        returnFocusEl = els.passageSelect || document.querySelector('.nav-tab[data-view="reader"]');
      }
    }
    closePopover();
    modules.labs?.open?.(grammarId, { ...opts, returnFocusEl });
  }

  function startPractice(opts = {}) {
    switchView("practice", { skipModuleShow: true });
    return modules.practice?.start?.(opts || {});
  }

  async function openPassageStep(passageId, mode = "reading", stepId = null) {
    state.activeStepId = stepId || null;
    state.mode = mode === "listening" ? "listening" : "reading";
    for (const b of document.querySelectorAll("[data-mode]")) {
      b.classList.toggle("active", b.dataset.mode === state.mode);
    }
    switchView("reader");
    if (passageId) {
      await selectPassage(passageId, { preserveStep: true });
    }
  }

  function bindEvents() {
    els.themeBtn.addEventListener("click", toggleTheme);

    for (const tab of els.navTabs) {
      tab.addEventListener("click", () => switchView(tab.dataset.view));
    }

    els.openNextBriefBtn?.addEventListener("click", () => openNextBriefModal());
    els.nextBriefCloseBtn?.addEventListener("click", () => closeNextBriefModal());
    els.nextBriefRefreshBtn?.addEventListener("click", () => openNextBriefModal());
    els.nextBriefCopyBtn?.addEventListener("click", () => copyNextBriefMarkdown());
    els.nextBriefModal?.addEventListener("click", (e) => {
      if (e.target === els.nextBriefModal) closeNextBriefModal();
    });

    els.langSelect.addEventListener("change", () => loadLanguage(els.langSelect.value));
    els.passageSelect.addEventListener("change", () => selectPassage(els.passageSelect.value));

    for (const btn of document.querySelectorAll("[data-mode]")) {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        for (const b of document.querySelectorAll("[data-mode]")) {
          b.classList.toggle("active", b === btn);
        }
        renderPassage();
      });
    }

    for (const btn of document.querySelectorAll("[data-furi]")) {
      btn.addEventListener("click", () => setFurigana(btn.dataset.furi));
    }

    els.spotlightBtn.addEventListener("click", () => {
      state.spotlight = !state.spotlight;
      els.spotlightBtn.classList.toggle("active", state.spotlight);
      renderPassage();
    });

    els.translationsBtn.addEventListener("click", () => {
      state.showAllTranslations = !state.showAllTranslations;
      els.translationsBtn.classList.toggle("active", state.showAllTranslations);
      if (state.showAllTranslations && state.currentPassage) {
        recordTelemetry(
          "translation_peek",
          { passage_id: state.currentPassage.id, detail: "bulk" },
          `translation_peek_all:${state.currentPassage.id}`
        );
      }
      renderPassage();
    });

    els.revealAllBtn.addEventListener("click", () => {
      const p = state.currentPassage;
      const total = p?.sentences?.length || 0;
      let newlyRevealed = 0;
      for (let i = 0; i < total; i++) {
        if (!state.revealedSentences.has(i)) newlyRevealed += 1;
        state.revealedSentences.add(i);
      }
      if (newlyRevealed > 0 && p) {
        recordTelemetry(
          "early_reveal",
          { passage_id: p.id, detail: `bulk:${newlyRevealed}` },
          `early_reveal_all:${p.id}`
        );
      }
      renderPassage();
    });

    els.hideAllBtn.addEventListener("click", () => {
      state.revealedSentences.clear();
      renderPassage();
    });

    els.finishBtn.addEventListener("click", async () => {
      const p = state.currentPassage;
      if (!p || els.finishBtn.disabled) return;
      const reqLang = state.lang;
      const myPassageSeq = state.passageSeq;
      const myStepId = state.activeStepId;
      els.finishBtn.disabled = true;
      try {
        const resp = await apiPost(`/api/${reqLang}/progress/passage`, {
          passage_id: p.id,
          mode: state.mode,
          sentences_count: (p.sentences || []).length,
        });
        if (reqLang !== state.lang) return;
        updateHeaderStats(resp.stats);
        const refreshed = await apiGet(`/api/${reqLang}/passages`);
        if (reqLang !== state.lang) return;
        state.passages = refreshed.passages || [];
        const pPayload = await apiGet(`/api/${reqLang}/passages/${encodeURIComponent(p.id)}`);
        if (reqLang !== state.lang) return;
        if (myPassageSeq === state.passageSeq && state.currentPassage?.id === p.id) {
          mergeWordStates(pPayload.word_states || {});
          if (myStepId) {
            await completeStep(myStepId).catch(() => {});
          }
          if (reqLang === state.lang && myPassageSeq === state.passageSeq && state.currentPassage?.id === p.id) {
            renderPassage();
          }
        }
        showToast(`Logged +${resp.sentences_logged} sentences (${resp.words_updated} words updated)!`);
      } catch (err) {
        showToast(`Failed to log passage: ${err.message}`);
      } finally {
        els.finishBtn.disabled = false;
      }
    });

    // Audio bar controls
    els.playBtn.addEventListener("click", () => {
      if (state.isPlaying) stopAudio();
      else playSentence(state.activeSentenceIdx, true);
    });
    els.replayBtn.addEventListener("click", () => playSentence(state.activeSentenceIdx, false));
    els.prevBtn.addEventListener("click", () => {
      const nextIdx = Math.max(0, state.activeSentenceIdx - 1);
      playSentence(nextIdx, state.isPlaying);
    });
    els.nextBtn.addEventListener("click", () => {
      const maxIdx = Math.max(0, (state.currentPassage?.sentences?.length || 1) - 1);
      const nextIdx = Math.min(maxIdx, state.activeSentenceIdx + 1);
      playSentence(nextIdx, state.isPlaying);
    });
    els.loopBtn.addEventListener("click", () => {
      state.loopSentence = !state.loopSentence;
      els.loopBtn.classList.toggle("active", state.loopSentence);
    });
    els.speedSelect.addEventListener("change", () =>
      setSpeed(els.speedSelect.value, { recordSlowTelemetry: true })
    );

    // Popover hover persistence & Concept Lab link
    els.wordPopover.addEventListener("mouseenter", () => clearTimeout(state.hoverHideTimer));
    els.wordPopover.addEventListener("mouseleave", () => {
      if (!state.pinnedToken) schedulePopoverHide();
    });
    els.popCloseBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      closePopover();
    });
    els.popOpenLabBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      const gid = els.popOpenLabBtn.dataset.grammarId;
      if (gid) openLab(gid);
      else closePopover();
    });
    document.addEventListener("click", (e) => {
      if (state.pinnedToken && !els.wordPopover.contains(e.target)) {
        closePopover();
      }
    });

    // Grammar & vocab filters + Concept Lab trigger
    els.grammarList.addEventListener("click", (e) => {
      const btn = e.target.closest(".open-lab-btn");
      if (btn?.dataset.grammarId) {
        openLab(btn.dataset.grammarId);
      }
    });
    for (const el of [
      els.grammarChapterFilter,
      els.grammarBandFilter,
      els.grammarStatusFilter,
    ]) {
      el.addEventListener("change", renderGrammarView);
    }
    els.grammarSearch.addEventListener("input", renderGrammarView);
    els.vocabStatusFilter.addEventListener("change", () => {
      state.vocabLimit = 120;
      renderVocabView();
    });
    els.vocabSort?.addEventListener("change", () => {
      state.vocabLimit = 120;
      renderVocabView();
    });
    els.vocabSearch.addEventListener("input", () => {
      state.vocabLimit = 120;
      renderVocabView();
    });

    function trapModalTab(modalEl, e) {
      if (e.key !== "Tab" || !modalEl || modalEl.classList.contains("hidden")) return false;
      const focusables = [
        ...modalEl.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ),
      ].filter((el) => {
        const st = getComputedStyle(el);
        return st.display !== "none" && st.visibility !== "hidden" && el.getBoundingClientRect().width > 0;
      });
      if (!focusables.length) {
        e.preventDefault();
        return true;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!modalEl.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
        return true;
      }
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
        return true;
      }
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
        return true;
      }
      return false;
    }

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const briefOpen = els.nextBriefModal && !els.nextBriefModal.classList.contains("hidden");
      const labOpen =
        modules.labs?.isOpen?.() ||
        (els.conceptLabModal && !els.conceptLabModal.classList.contains("hidden"));

      if (e.key === "Escape") {
        if (briefOpen) {
          closeNextBriefModal();
          return;
        }
        if (labOpen) {
          modules.labs?.close?.();
          return;
        }
        if (els.wordPopover && !els.wordPopover.classList.contains("hidden")) {
          closePopover();
          return;
        }
      }

      if (e.key === "Tab") {
        if (briefOpen) {
          trapModalTab(els.nextBriefModal, e);
          return;
        }
        if (labOpen) {
          trapModalTab(els.conceptLabModal, e);
          return;
        }
      }

      if (briefOpen || labOpen) return;

      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) || e.target.isContentEditable) return;

      if (state.view === "feed") {
        modules.feed?.handleKey?.(e);
        return;
      }

      if (state.view === "practice") {
        if (["1", "2", "3", "4"].includes(e.key) || e.key === "Enter") {
          if (e.key === "Enter" && e.target.tagName === "BUTTON") {
            const isOptionBtn =
              e.target.classList.contains("drill-option") ||
              e.target.classList.contains("parsons-block");
            if (!isOptionBtn) return;
          }
          if (modules.practice?.handleKey?.(e)) {
            e.preventDefault();
          }
        }
        return;
      }

      if (state.view !== "reader") return;
      if (e.code === "Space") {
        const isAlreadyActiveNavTab =
          e.target.classList?.contains("nav-tab") && e.target.classList?.contains("active");
        if (
          !isAlreadyActiveNavTab &&
          (e.target.tagName === "BUTTON" || e.target.closest?.("button, a, #wordPopover"))
        ) {
          return;
        }
        e.preventDefault();
        if (state.mode === "listening" && !state.revealedSentences.has(state.activeSentenceIdx)) {
          revealSentenceManually(state.activeSentenceIdx);
        } else if (state.isPlaying) {
          stopAudio();
        } else {
          playSentence(state.activeSentenceIdx, true);
        }
      } else if (e.key === "r" || e.key === "R") {
        playSentence(state.activeSentenceIdx, false);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        els.prevBtn.click();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        els.nextBtn.click();
      } else if (e.key === "t" || e.key === "T") {
        toggleSentenceTranslation(state.activeSentenceIdx);
      } else if (e.key === "f" || e.key === "F") {
        const order = ["all", "learning", "off"];
        setFurigana(order[(order.indexOf(state.furigana) + 1) % order.length]);
      } else if (e.key === "g" || e.key === "G") {
        els.spotlightBtn.click();
      }
    });
  }

  function syncTopbarHeight() {
    const topbar = document.querySelector(".topbar");
    if (!topbar) return;
    const h = Math.ceil(topbar.getBoundingClientRect().height || topbar.offsetHeight || 64);
    document.documentElement.style.setProperty("--topbar-h", `${h}px`);
  }

  async function init() {
    initTheme();
    syncTopbarHeight();
    window.addEventListener("resize", syncTopbarHeight);
    const topbarEl = document.querySelector(".topbar");
    if (topbarEl && typeof ResizeObserver === "function") {
      new ResizeObserver(syncTopbarHeight).observe(topbarEl);
    }

    const params = new URLSearchParams(window.location.search);
    const reqView = params.get("view");
    const reqLab = params.get("lab");
    const reqPassage = params.get("passage");
    const reqDrill = params.get("drill");
    const reqUnit = params.get("unit");

    const savedView = localStorage.getItem(VIEW_KEY);
    if (reqView && ["study-path", "feed", "reader", "practice", "grammar", "vocab"].includes(reqView)) {
      state.view = reqView;
    } else if (reqPassage) {
      state.view = "reader";
    } else if (reqDrill) {
      state.view = "practice";
    } else if (reqLab || reqUnit) {
      state.view = "study-path";
    } else if (["study-path", "feed", "reader", "practice", "grammar", "vocab"].includes(savedView)) {
      state.view = savedView;
    }

    bindEvents();
    switchView(state.view, { skipModuleShow: true, skipViewSave: true });
    const langsResp = await apiGet("/api/languages");
    state.languages = langsResp.languages || [];
    els.langSelect.innerHTML = "";
    for (const l of state.languages) {
      const opt = document.createElement("option");
      opt.value = l.language;
      opt.textContent = l.label || l.language;
      els.langSelect.appendChild(opt);
    }
    const defaultLang = state.languages[0]?.language || "japanese";
    els.langSelect.value = defaultLang;
    await loadLanguage(defaultLang);

    if (reqPassage) {
      await openPassageStep(reqPassage, "reading", null);
    } else if (reqDrill) {
      await startPractice({ set: reqDrill });
    } else if (reqLab) {
      openLab(reqLab);
    } else if (reqUnit) {
      switchView("study-path", { skipViewSave: true });
      modules.studyPath?.selectUnit?.(reqUnit);
    }
  }

  window.LanguageStudio = {
    getState: () => state,
    api,
    apiGet,
    apiPost,
    showToast,
    playAudioUrl,
    stopAudio,
    openLab,
    startPractice,
    openPassageStep,
    openInReader,
    switchView,
    completeStep,
    saveCursor,
    openNextBriefModal,
    recordTelemetry,
    updateHeaderStats,
    renderRuby,
    mergeWordStates,
    conceptIconUrl,
    resolveAssetUrl,
    setFurigana,
    setSpeed,
    closePopover,
    registerModule: (name, impl) => {
      if (name && impl) {
        modules[name] = impl;
        if (name === "feed" && state.view === "feed" && state.passages.length > 0) {
          impl.show?.();
        }
      }
    },
    escapeHtml,
  };

  function boot() {
    init().catch((err) => {
      const target = els.viewStudyPath || els.passageCanvas;
      if (target) {
        target.innerHTML = `<div class="card empty-state">Failed to load Language Studio: ${escapeHtml(err.message)}</div>`;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
