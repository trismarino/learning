/* Interactive Language Studio Frontend */
(function () {
  const KANJI_RE = /[\u4e00-\u9faf\u3005]/;
  const THEME_KEY = "language-studio-theme";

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
    view: "reader",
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
    vocabLimit: 120,
    assetVersion: Date.now(),
    audio: new Audio(),
  };

  const els = {
    langSelect: document.getElementById("langSelect"),
    todayPill: document.getElementById("todayPill"),
    knownPill: document.getElementById("knownPill"),
    themeBtn: document.getElementById("themeBtn"),
    navTabs: document.querySelectorAll(".nav-tab"),
    viewReader: document.getElementById("viewReader"),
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
    toast: document.getElementById("toast"),
  };

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => els.toast.classList.add("hidden"), 2800);
  }

  async function apiGet(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function apiPost(url, payload) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || "light";
    document.documentElement.setAttribute("data-theme", saved);
    els.themeBtn.textContent = saved === "dark" ? "Light" : "Dark";
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") || "light";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
    els.themeBtn.textContent = next === "dark" ? "Light" : "Dark";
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

  function renderRuby(tok, showFuri) {
    const surface = tok.surface || "";
    const reading = tok.reading || "";
    const span = document.createElement("span");
    const pos = (tok.pos || "").toLowerCase();
    if (pos === "punct" || pos === "punctuation") {
      span.className = "tok punct";
      span.textContent = surface;
      return span;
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
      if (state.mode === "listening") {
        const row = span.closest(".sentence-row");
        const idx = Number(row?.dataset.idx ?? -1);
        if (idx >= 0 && !state.revealedSentences.has(idx)) {
          state.revealedSentences.add(idx);
          renderPassage();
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

  function schedulePopoverHide() {
    clearTimeout(state.hoverHideTimer);
    state.hoverHideTimer = setTimeout(() => {
      if (!state.pinnedToken) els.wordPopover.classList.add("hidden");
    }, 180);
  }

  function closePopover() {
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
      img.src = `/media/concepts/${encodeURIComponent(state.conceptManifest[slug])}?v=${state.assetVersion}`;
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
    pop.classList.remove("hidden");
    const rect = anchorEl.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    let left = rect.left + rect.width / 2 - popRect.width / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - popRect.width - 12));
    let top = rect.bottom + 8;
    if (top + popRect.height > window.innerHeight - 78) {
      top = Math.max(12, rect.top - popRect.height - 8);
    }
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }

  function openPopover(anchorEl, tok, pin) {
    clearTimeout(state.hoverHideTimer);
    if (state.pinnedToken?.el) {
      state.pinnedToken.el.classList.remove("pinned");
    }
    if (pin) {
      state.pinnedToken = { el: anchorEl, tok };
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
    } else {
      els.popGrammarBox.classList.add("hidden");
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
      for (const tok of sent.tokens || []) {
        tokenBox.appendChild(renderRuby(tok, state.furigana));
      }
      if (masked) {
        tokenBox.addEventListener("click", () => {
          state.revealedSentences.add(idx);
          renderPassage();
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
          if (masked) state.revealedSentences.add(idx);
          else state.revealedSentences.delete(idx);
          renderPassage();
        });
        actions.appendChild(revBtn);
      }
      const trBtn = document.createElement("button");
      trBtn.type = "button";
      trBtn.className = "mini-btn";
      trBtn.textContent = showTrans ? "Hide Gloss" : "Gloss";
      trBtn.addEventListener("click", () => {
        if (state.expandedTranslations.has(idx)) state.expandedTranslations.delete(idx);
        else state.expandedTranslations.add(idx);
        renderPassage();
      });
      actions.appendChild(trBtn);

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
  }

  function updateAudioBarLabel() {
    const total = (state.currentPassage?.sentences || []).length || 1;
    els.activeSentLabel.textContent = `Sentence ${state.activeSentenceIdx + 1} / ${total}`;
    els.playBtn.textContent = state.isPlaying ? "⏸ Pause" : "▶ Play";
  }

  function stopAudio() {
    state.isPlaying = false;
    state.audio.pause();
    window.speechSynthesis?.cancel();
    updateAudioBarLabel();
    renderPassage();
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

    state.activeSentenceIdx = idx;
    state.isPlaying = true;
    const sent = sentences[idx];
    const row = els.passageCanvas.querySelector(`.sentence-row[data-idx="${idx}"]`);
    row?.scrollIntoView({ behavior: "smooth", block: "center" });

    renderPassage();

    const onSentenceDone = () => {
      if (!state.isPlaying) return;
      if (state.mode === "listening") {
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

    if (p.mode === "song" && p.audio_track && typeof sent.start_sec === "number") {
      const src = `/audio/${state.lang}/tracks/${encodeURIComponent(p.audio_track)}`;
      if (!state.audio.src.endsWith(src)) {
        state.audio.src = src;
      }
      state.audio.currentTime = sent.start_sec;
      state.audio.playbackRate = state.speed;
      state.audio.ontimeupdate = () => {
        if (typeof sent.end_sec === "number" && state.audio.currentTime >= sent.end_sec) {
          state.audio.ontimeupdate = null;
          onSentenceDone();
        }
      };
      state.audio.play().catch(() => speakFallback(sent, onSentenceDone));
      return;
    }

    if (sent.audio) {
      state.audio.ontimeupdate = null;
      state.audio.onended = onSentenceDone;
      state.audio.onerror = () => speakFallback(sent, onSentenceDone);
      state.audio.src = `/audio/${state.lang}/${encodeURIComponent(p.id)}/${encodeURIComponent(sent.audio)}`;
      state.audio.playbackRate = state.speed;
      state.audio.play().catch(() => speakFallback(sent, onSentenceDone));
      return;
    }

    speakFallback(sent, onSentenceDone);
  }

  function speakFallback(sent, onDone) {
    if (!window.speechSynthesis) {
      stopAudio();
      return;
    }
    window.speechSynthesis.cancel();
    const text = sent.text || (sent.tokens || []).map((t) => t.surface).join("");
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = state.lang === "korean" ? "ko-KR" : "ja-JP";
    utter.rate = state.speed;
    utter.onend = onDone;
    utter.onerror = onDone;
    window.speechSynthesis.speak(utter);
  }

  async function selectPassage(passageId) {
    stopAudio();
    closePopover();
    const payload = await apiGet(`/api/${state.lang}/passages/${encodeURIComponent(passageId)}`);
    state.currentPassage = payload.passage;
    state.wordStates = payload.word_states || {};
    state.conceptManifest = payload.concept_manifest || {};
    state.activeSentenceIdx = 0;
    state.revealedSentences.clear();
    state.expandedTranslations.clear();
    renderPassage();
  }

  async function loadLanguage(lang) {
    state.lang = lang;
    const [passagesResp, statsResp] = await Promise.all([
      apiGet(`/api/${lang}/passages`),
      apiGet(`/api/${lang}/stats`),
    ]);
    state.passages = passagesResp.passages || [];
    updateHeaderStats(statsResp);

    els.passageSelect.innerHTML = "";
    for (const p of state.passages) {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = `${p.title} (${p.level || "N5/N4"} · ${p.sentence_count} sent)`;
      els.passageSelect.appendChild(opt);
    }

    if (state.passages.length > 0) {
      await selectPassage(state.passages[0].id);
    } else {
      state.currentPassage = null;
      renderPassage();
    }

    if (state.view === "grammar") await loadGrammarView();
    if (state.view === "vocab") await loadVocabView();
  }

  async function loadGrammarView() {
    const data = await apiGet(`/api/${state.lang}/grammar`);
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
            <span class="meta-badge ${statusCls}">§${escapeHtml(c.section)} · ${escapeHtml(c.jlpt_band)} · ${c.exposure_count || 0}×</span>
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
      `;
      els.grammarList.appendChild(card);
    }
  }

  async function loadVocabView() {
    const data = await apiGet(`/api/${state.lang}/vocab`);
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
          ? `<div class="vocab-thumb"><img src="/media/concepts/${encodeURIComponent(state.conceptManifest[slug])}?v=${state.assetVersion}" alt="${escapeHtml(w.lemma)}" loading="lazy" /></div>`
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
            <span class="pop-exposure" style="margin-left:auto">${w.exposure_count || 0}×</span>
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

  function switchView(viewName) {
    state.view = viewName;
    for (const tab of els.navTabs) {
      tab.classList.toggle("active", tab.dataset.view === viewName);
    }
    els.viewReader.classList.toggle("hidden", viewName !== "reader");
    els.viewGrammar.classList.toggle("hidden", viewName !== "grammar");
    els.viewVocab.classList.toggle("hidden", viewName !== "vocab");
    els.audioBar.classList.toggle("hidden", viewName !== "reader");
    closePopover();
    if (viewName === "grammar") loadGrammarView();
    if (viewName === "vocab") loadVocabView();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function bindEvents() {
    els.themeBtn.addEventListener("click", toggleTheme);

    for (const tab of els.navTabs) {
      tab.addEventListener("click", () => switchView(tab.dataset.view));
    }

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
      btn.addEventListener("click", () => {
        state.furigana = btn.dataset.furi;
        for (const b of document.querySelectorAll("[data-furi]")) {
          b.classList.toggle("active", b === btn);
        }
        renderPassage();
      });
    }

    els.spotlightBtn.addEventListener("click", () => {
      state.spotlight = !state.spotlight;
      els.spotlightBtn.classList.toggle("active", state.spotlight);
      renderPassage();
    });

    els.translationsBtn.addEventListener("click", () => {
      state.showAllTranslations = !state.showAllTranslations;
      els.translationsBtn.classList.toggle("active", state.showAllTranslations);
      renderPassage();
    });

    els.revealAllBtn.addEventListener("click", () => {
      const total = state.currentPassage?.sentences?.length || 0;
      for (let i = 0; i < total; i++) state.revealedSentences.add(i);
      renderPassage();
    });

    els.hideAllBtn.addEventListener("click", () => {
      state.revealedSentences.clear();
      renderPassage();
    });

    els.finishBtn.addEventListener("click", async () => {
      const p = state.currentPassage;
      if (!p) return;
      try {
        const resp = await apiPost(`/api/${state.lang}/progress/passage`, {
          passage_id: p.id,
          mode: state.mode,
          sentences_count: (p.sentences || []).length,
        });
        updateHeaderStats(resp.stats);
        const refreshed = await apiGet(`/api/${state.lang}/passages`);
        state.passages = refreshed.passages || [];
        const pPayload = await apiGet(`/api/${state.lang}/passages/${encodeURIComponent(p.id)}`);
        state.wordStates = pPayload.word_states || {};
        renderPassage();
        showToast(`Logged +${resp.sentences_logged} sentences (${resp.words_updated} words updated)!`);
      } catch (err) {
        showToast(`Failed to log passage: ${err.message}`);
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
    els.speedSelect.addEventListener("change", () => {
      state.speed = Number(els.speedSelect.value) || 1.0;
      state.audio.playbackRate = state.speed;
    });

    // Popover hover persistence
    els.wordPopover.addEventListener("mouseenter", () => clearTimeout(state.hoverHideTimer));
    els.wordPopover.addEventListener("mouseleave", () => {
      if (!state.pinnedToken) schedulePopoverHide();
    });
    els.popCloseBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      closePopover();
    });
    document.addEventListener("click", (e) => {
      if (state.pinnedToken && !els.wordPopover.contains(e.target)) {
        closePopover();
      }
    });

    // Grammar & vocab filters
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

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.key === "Escape") {
        closePopover();
        return;
      }
      if (state.view !== "reader") return;
      if (e.code === "Space") {
        e.preventDefault();
        if (state.mode === "listening" && !state.revealedSentences.has(state.activeSentenceIdx)) {
          state.revealedSentences.add(state.activeSentenceIdx);
          renderPassage();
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
        const idx = state.activeSentenceIdx;
        if (state.expandedTranslations.has(idx)) state.expandedTranslations.delete(idx);
        else state.expandedTranslations.add(idx);
        renderPassage();
      } else if (e.key === "f" || e.key === "F") {
        const order = ["all", "learning", "off"];
        const next = order[(order.indexOf(state.furigana) + 1) % order.length];
        state.furigana = next;
        for (const b of document.querySelectorAll("[data-furi]")) {
          b.classList.toggle("active", b.dataset.furi === next);
        }
        renderPassage();
      } else if (e.key === "g" || e.key === "G") {
        els.spotlightBtn.click();
      }
    });
  }

  async function init() {
    initTheme();
    bindEvents();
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
  }

  init().catch((err) => {
    els.passageCanvas.innerHTML = `<div class="empty-state">Failed to load Language Studio: ${escapeHtml(err.message)}</div>`;
  });
})();
