/* X / Timeline-style Infinite-Scroll Feed Controller with 3D Flip Cards & Hybrid SM-2 */
(function () {
  const fstate = {
    initialized: false,
    needsReload: false,
    filter: "for_you",
    level: "all",
    chapter: "all",
    grammarId: "all",
    passageId: "all",
    listeningFirst: false,
    loading: false,
    hasMore: true,
    sessionCount: 0,
    dueCount: 0,
    savedCount: 0,
    focusedIdx: 0,
    recentIds: [],
    pendingRequeue: [],
    instances: new Map(),
    instanceSeq: 0,
    facets: null,
    meta: null,
    expandedChapters: new Set(),
  };

  let els = null;
  let dwellObserver = null;
  let sentinelObserver = null;

  function LS() {
    return window.LanguageStudio;
  }

  function cacheEls() {
    els = {
      sidebar: document.getElementById("feedSidebar"),
      mobileFilterBtn: document.getElementById("feedMobileFilterBtn"),
      mobileFilterCount: document.getElementById("feedMobileFilterCount"),
      sidebarCloseBtn: document.getElementById("feedSidebarCloseBtn"),
      statSession: document.getElementById("feedStatSession"),
      statDue: document.getElementById("feedStatDue"),
      statSaved: document.getElementById("feedStatSaved"),
      levelFilters: document.getElementById("feedLevelFilters"),
      curriculumFilters: document.getElementById("feedCurriculumFilters"),
      passageFilters: document.getElementById("feedPassageFilters"),
      resetFiltersBtn: document.getElementById("feedResetFiltersBtn"),
      feedTabs: document.querySelectorAll(".feed-tab"),
      dueTabBadge: document.getElementById("feedDueTabBadge"),
      savedTabBadge: document.getElementById("feedSavedTabBadge"),
      listeningBtn: document.getElementById("feedListeningBtn"),
      speedSelect: document.getElementById("feedSpeedSelect"),
      activeFilterChips: document.getElementById("feedActiveFilterChips"),
      stream: document.getElementById("feedStream"),
      sentinel: document.getElementById("feedSentinel"),
      sentinelStatus: document.getElementById("feedSentinelStatus"),
      loadMoreBtn: document.getElementById("feedLoadMoreBtn"),
    };
  }

  function setupObservers() {
    if (dwellObserver) dwellObserver.disconnect();
    if (sentinelObserver) sentinelObserver.disconnect();

    dwellObserver = new IntersectionObserver(
      (entries) => {
        if (LS()?.getState().view !== "feed") return;
        for (const entry of entries) {
          const instId = entry.target.dataset.instanceId;
          const inst = fstate.instances.get(instId);
          if (!inst) continue;

          if (entry.isIntersecting && !inst.viewed) {
            if (!inst.dwellTimer) {
              inst.dwellTimer = setTimeout(() => {
                inst.dwellTimer = null;
                if (LS()?.getState().view === "feed" && !inst.viewed) {
                  sendCardEvent(inst, "view", { silent: true });
                }
              }, 1200);
            }
          } else if (!entry.isIntersecting && inst.dwellTimer) {
            clearTimeout(inst.dwellTimer);
            inst.dwellTimer = null;
          }
        }
      },
      { threshold: 0.6 }
    );

    sentinelObserver = new IntersectionObserver(
      (entries) => {
        if (LS()?.getState().view !== "feed") return;
        for (const entry of entries) {
          if (entry.isIntersecting && fstate.hasMore && !fstate.loading) {
            loadMoreBatch();
          }
        }
      },
      { rootMargin: "650px 0px" }
    );
    if (els.sentinel) sentinelObserver.observe(els.sentinel);
  }

  function updatePulseAndBadges() {
    if (!els) return;
    els.statSession.textContent = String(fstate.sessionCount);
    els.statDue.textContent = String(fstate.dueCount);
    els.statSaved.textContent = String(fstate.savedCount);

    els.dueTabBadge.textContent = String(fstate.dueCount);
    els.dueTabBadge.classList.toggle("hidden", fstate.dueCount <= 0);

    els.savedTabBadge.textContent = String(fstate.savedCount);
    els.savedTabBadge.classList.toggle("hidden", fstate.savedCount <= 0);
  }

  function renderActiveFilterChips() {
    if (!els) return;
    const chips = [];
    const facets = fstate.facets;

    if (fstate.level !== "all") {
      chips.push({ key: "level", label: `Level: ${fstate.level}` });
    }
    if (fstate.chapter !== "all") {
      const chObj = facets?.chapters?.find((c) => String(c.chapter) === String(fstate.chapter));
      chips.push({
        key: "chapter",
        label: chObj ? `Ch. ${chObj.chapter}: ${chObj.title}` : `Ch. ${fstate.chapter}`,
      });
    }
    if (fstate.grammarId !== "all") {
      let label = fstate.grammarId;
      for (const ch of facets?.chapters || []) {
        const hit = (ch.concepts || []).find((c) => c.id === fstate.grammarId);
        if (hit) {
          label = `§${hit.section} ${hit.title}`;
          break;
        }
      }
      chips.push({ key: "grammarId", label });
    }
    if (fstate.passageId !== "all") {
      const pObj = facets?.passages?.find((p) => p.id === fstate.passageId);
      chips.push({
        key: "passageId",
        label: pObj ? pObj.title : fstate.passageId,
      });
    }

    const cnt = chips.length;
    els.resetFiltersBtn.classList.toggle("hidden", cnt === 0);
    els.mobileFilterCount.textContent = String(cnt);
    els.mobileFilterCount.classList.toggle("hidden", cnt === 0);

    if (cnt === 0) {
      els.activeFilterChips.classList.add("hidden");
      els.activeFilterChips.innerHTML = "";
      return;
    }

    els.activeFilterChips.classList.remove("hidden");
    els.activeFilterChips.innerHTML = "";
    for (const ch of chips) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "active-chip";
      btn.innerHTML = `<span>${LS().escapeHtml(ch.label)}</span><span class="chip-x" aria-hidden="true">×</span>`;
      btn.title = "Remove filter";
      btn.addEventListener("click", () => {
        fstate[ch.key] = "all";
        renderSidebar();
        renderActiveFilterChips();
        resetAndLoad();
      });
      els.activeFilterChips.appendChild(btn);
    }
  }

  function renderSidebar() {
    const facets = fstate.facets;
    if (!facets || !els) return;

    // 1. Difficulty (JLPT)
    els.levelFilters.innerHTML = "";
    const allLvBtn = makeSidebarBtn("All Levels", facets.total_cards, fstate.level === "all", false, () => {
      fstate.level = "all";
      renderSidebar();
      renderActiveFilterChips();
      resetAndLoad();
    });
    els.levelFilters.appendChild(allLvBtn);

    for (const lv of facets.levels || []) {
      const disabled = lv.count <= 0 && fstate.level !== lv.id;
      const btn = makeSidebarBtn(lv.label, lv.count, fstate.level === lv.id, disabled, () => {
        fstate.level = fstate.level === lv.id ? "all" : lv.id;
        renderSidebar();
        renderActiveFilterChips();
        resetAndLoad();
      });
      els.levelFilters.appendChild(btn);
    }

    // 2. Curriculum (Tae Kim)
    els.curriculumFilters.innerHTML = "";
    const allCurBtn = makeSidebarBtn(
      "All Curriculum",
      facets.total_cards,
      fstate.chapter === "all" && fstate.grammarId === "all",
      false,
      () => {
        fstate.chapter = "all";
        fstate.grammarId = "all";
        renderSidebar();
        renderActiveFilterChips();
        resetAndLoad();
      }
    );
    els.curriculumFilters.appendChild(allCurBtn);

    for (const ch of facets.chapters || []) {
      const chStr = String(ch.chapter);
      const isChActive = fstate.chapter === chStr && fstate.grammarId === "all";
      const hasConcepts = (ch.concepts || []).length > 0;
      const disabled = ch.count <= 0 && !isChActive;

      // Auto-expand chapters that have cards on initial render
      if (hasConcepts && fstate.expandedChapters.size === 0) {
        for (const cItem of facets.chapters) {
          if ((cItem.concepts || []).length > 0) fstate.expandedChapters.add(String(cItem.chapter));
        }
      }
      if ((ch.concepts || []).some((c) => c.id === fstate.grammarId)) {
        fstate.expandedChapters.add(chStr);
      }

      const group = document.createElement("div");
      group.className = "sidebar-chapter-group";

      const row = document.createElement("div");
      row.className = "sidebar-chapter-row";

      const chBtn = makeSidebarBtn(`Ch. ${ch.chapter}: ${ch.title}`, ch.count, isChActive, disabled, () => {
        if (isChActive) {
          fstate.chapter = "all";
        } else {
          fstate.chapter = chStr;
          fstate.grammarId = "all";
          if (hasConcepts) fstate.expandedChapters.add(chStr);
        }
        renderSidebar();
        renderActiveFilterChips();
        resetAndLoad();
      });
      row.appendChild(chBtn);

      if (hasConcepts) {
        const expBtn = document.createElement("button");
        expBtn.type = "button";
        const isExp = fstate.expandedChapters.has(chStr);
        expBtn.className = "sidebar-expand-btn";
        expBtn.textContent = isExp ? "▾" : "▸";
        expBtn.title = isExp ? "Collapse topics" : "Expand topics";
        expBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (fstate.expandedChapters.has(chStr)) fstate.expandedChapters.delete(chStr);
          else fstate.expandedChapters.add(chStr);
          renderSidebar();
        });
        row.appendChild(expBtn);
      }

      group.appendChild(row);

      if (hasConcepts && fstate.expandedChapters.has(chStr)) {
        const sub = document.createElement("div");
        sub.className = "sidebar-sublist";
        for (const con of ch.concepts) {
          const isConActive = fstate.grammarId === con.id;
          const conBtn = makeSidebarBtn(`§${con.section} ${con.title}`, con.count, isConActive, false, () => {
            if (isConActive) {
              fstate.grammarId = "all";
            } else {
              fstate.grammarId = con.id;
              fstate.chapter = "all";
            }
            renderSidebar();
            renderActiveFilterChips();
            resetAndLoad();
          });
          conBtn.classList.add("sidebar-subitem");
          sub.appendChild(conBtn);
        }
        group.appendChild(sub);
      }

      els.curriculumFilters.appendChild(group);
    }

    // 3. Passages
    els.passageFilters.innerHTML = "";
    const allPassBtn = makeSidebarBtn("All Stories", facets.total_cards, fstate.passageId === "all", false, () => {
      fstate.passageId = "all";
      renderSidebar();
      renderActiveFilterChips();
      resetAndLoad();
    });
    els.passageFilters.appendChild(allPassBtn);

    for (const p of facets.passages || []) {
      const btn = makeSidebarBtn(p.title, p.count, fstate.passageId === p.id, p.count <= 0, () => {
        fstate.passageId = fstate.passageId === p.id ? "all" : p.id;
        renderSidebar();
        renderActiveFilterChips();
        resetAndLoad();
      });
      els.passageFilters.appendChild(btn);
    }
  }

  function makeSidebarBtn(label, count, active, disabled, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sidebar-item" + (active ? " active" : "");
    btn.disabled = Boolean(disabled);
    btn.innerHTML = `<span class="sidebar-item-label">${LS().escapeHtml(label)}</span><span class="sidebar-item-count">${Number(count) || 0}</span>`;
    btn.addEventListener("click", onClick);
    return btn;
  }

  function buildRepBadgeMarkup(srs, isRequeued) {
    const seen = Number(srs?.seen_count || 0);
    const pieces = [];
    if (isRequeued) {
      pieces.push({ text: "↺ Review again", cls: "requeued" });
    }
    if (seen === 0) {
      pieces.push({ text: "NEW", cls: "new" });
    } else {
      let schedText = "";
      let cls = "seen";
      if (srs?.is_due || srs?.last_action === "again") {
        schedText = " · Due";
        cls = "due";
      } else if (srs?.schedule_bucket === "early_review") {
        schedText = ` · ${srs.next_interval_label || ""}`;
      } else if (srs?.next_interval_label) {
        schedText = ` · Next ${srs.next_interval_label}`;
      }
      pieces.push({ text: `Seen ${seen}×${schedText}`, cls });
    }
    return pieces
      .map((p) => `<span class="rep-badge rep-${p.cls}">${LS().escapeHtml(p.text)}</span>`)
      .join("");
  }

  function updateCardBadges(inst, pulse) {
    const html = buildRepBadgeMarkup(inst.card.srs, inst.isRequeued);
    for (const box of inst.el.querySelectorAll(".rep-badge-slot")) {
      box.innerHTML = html;
      if (pulse) {
        box.classList.remove("seen-pulse");
        void box.offsetWidth;
        box.classList.add("seen-pulse");
      }
    }

    // Update rating button active states and interval tags on both faces
    const saved = Boolean(inst.card.srs?.saved);
    const nextLabel = inst.card.srs?.next_interval_label || "";

    for (const btn of inst.el.querySelectorAll("button[data-rate]")) {
      const act = btn.dataset.rate;
      if (act === "save") {
        btn.classList.toggle("active", saved);
        btn.textContent = saved ? "★ Saved" : "☆ Save";
      } else {
        const isActive = inst.rated === act;
        btn.classList.toggle("active", isActive);
        if (act === "again") {
          btn.textContent = isActive ? "↺ Again · ~4 cards" : "↺ Again";
        } else if (act === "good") {
          btn.textContent = isActive && nextLabel ? `✓ Got it · ${nextLabel}` : "✓ Got it";
        } else if (act === "easy") {
          btn.textContent = isActive && nextLabel ? `⚡ Known · ${nextLabel}` : "⚡ Known";
        }
      }
    }
  }

  function buildTokensFragment(tokens, inst, opts = {}) {
    const frag = document.createDocumentFragment();
    const showFuri = LS().getState().furigana;
    for (const tok of tokens || []) {
      const span = LS().renderRuby(tok, showFuri, -1, -1, {
        highlightLemma: opts.highlightLemma || "",
        skipListeningMaskCheck: true,
        onTokenClick: () => {
          if (fstate.listeningFirst && !inst.listeningRevealed) {
            revealListening(inst);
            return true;
          }
          return false;
        },
      });
      frag.appendChild(span);
    }
    return frag;
  }

  function revealListening(inst) {
    if (inst.listeningRevealed) return;
    inst.listeningRevealed = true;
    for (const el of inst.el.querySelectorAll(".listening-masked")) {
      el.classList.remove("listening-masked");
    }
    markViewedIfNeeded(inst);
  }

  function markViewedIfNeeded(inst) {
    if (!inst.viewed) {
      if (inst.dwellTimer) {
        clearTimeout(inst.dwellTimer);
        inst.dwellTimer = null;
      }
      sendCardEvent(inst, "view", { silent: true });
    }
  }

  function toggleFlip(inst, forceState) {
    const next = typeof forceState === "boolean" ? forceState : !inst.flipped;
    inst.flipped = next;
    const inner = inst.el.querySelector(".flip-inner");
    const front = inst.el.querySelector(".flip-front");
    const back = inst.el.querySelector(".flip-back");
    inner?.classList.toggle("is-flipped", next);
    front?.setAttribute("aria-hidden", String(next));
    back?.setAttribute("aria-hidden", String(!next));
    LS().closePopover();
    if (next) {
      if (fstate.listeningFirst && !inst.listeningRevealed) {
        revealListening(inst);
      } else {
        markViewedIfNeeded(inst);
      }
    }
  }

  function playCardAudio(inst, audioUrl, fallbackText, playBtnEl, startSec, endSec) {
    if (inst.activeAudioBtn === playBtnEl && inst.audioPlaying) {
      LS().stopAudio();
      return;
    }
    markViewedIfNeeded(inst);
    const resetBtn = () => {
      inst.audioPlaying = false;
      inst.activeAudioBtn = null;
      if (playBtnEl) playBtnEl.textContent = "▶";
    };
    inst.audioPlaying = true;
    inst.activeAudioBtn = playBtnEl;
    if (playBtnEl) playBtnEl.textContent = "❚❚";
    LS().playAudioUrl(audioUrl, fallbackText, LS().getState().speed, {
      startSec,
      endSec,
      onEnded: () => {
        resetBtn();
        if (fstate.listeningFirst && !inst.listeningRevealed) {
          revealListening(inst);
        }
      },
      onError: resetBtn,
      onStop: resetBtn,
    });
  }

  function createActionBar(card) {
    const bar = document.createElement("div");
    bar.className = "feed-action-bar";

    const rateBtns = [
      { action: "again", label: "↺ Again", cls: "act-again", title: "Shortcut: 1 — bring back in ~4 cards" },
      { action: "good", label: "✓ Got it", cls: "act-good", title: "Shortcut: 2 — schedule SM-2 review" },
      { action: "easy", label: "⚡ Known", cls: "act-easy", title: "Shortcut: 3 — mark well known (14d+)" },
      { action: "save", label: "☆ Save", cls: "act-save", title: "Shortcut: S — bookmark card" },
    ];
    for (const spec of rateBtns) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `feed-act-btn ${spec.cls}`;
      btn.dataset.rate = spec.action;
      btn.title = spec.title;
      btn.textContent = spec.label;
      bar.appendChild(btn);
    }

    if (card.kind === "sentence" || card.kind === "contrast") {
      const jump = document.createElement("button");
      jump.type = "button";
      jump.className = "feed-act-btn act-jump";
      jump.dataset.jump = "1";
      jump.title = "Open in full story Reader";
      jump.textContent = "↗ Story";
      bar.appendChild(jump);
    }
    return bar;
  }

  function wireActionBar(el, inst) {
    const card = inst.card;
    for (const btn of el.querySelectorAll("button[data-rate]")) {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        sendCardEvent(inst, btn.dataset.rate);
      });
    }
    for (const jumpBtn of el.querySelectorAll("button[data-jump]")) {
      jumpBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (card.kind === "sentence") {
          LS().openInReader(card.passage_id, card.sentence_idx);
        } else if (card.kind === "contrast" && card.item_a) {
          LS().openInReader(card.item_a.passage_id, card.item_a.sentence_idx);
        }
      });
    }
  }

  function makeFlipBtn(label, inst, toFlipped) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "feed-flip-btn" + (toFlipped ? " to-back" : " to-front");
    btn.textContent = label;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFlip(inst, toFlipped);
    });
    return btn;
  }

  function buildSentenceCardFaces(inst, front, back) {
    const card = inst.card;
    const lvlTags = (card.levels || []).map((l) => `<span class="meta-badge accent">${LS().escapeHtml(l)}</span>`).join("");

    // FRONT FACE
    const fHead = document.createElement("div");
    fHead.className = "feed-card-head";
    fHead.innerHTML = `
      <div class="card-author">
        <span class="card-avatar avatar-sent">文</span>
        <div>
          <div class="card-author-title">${LS().escapeHtml(card.passage_title || "Story")}</div>
          <div class="card-author-handle">@${LS().escapeHtml(card.passage_id)} · ${LS().escapeHtml(card.sentence_id)}</div>
        </div>
      </div>
      <div class="card-head-right">
        ${lvlTags}
        <div class="rep-badge-slot"></div>
      </div>
    `;
    front.appendChild(fHead);

    const promptRow = document.createElement("div");
    promptRow.className = "feed-sent-row";
    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "sent-play-btn";
    playBtn.title = "Play sentence (R)";
    playBtn.textContent = "▶";
    playBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      playCardAudio(inst, card.audio_url, card.text, playBtn, card.start_sec, card.end_sec);
    });

    const tokWrap = document.createElement("div");
    tokWrap.className = "feed-sent-tokens" + (fstate.listeningFirst && !inst.listeningRevealed ? " listening-masked" : "");
    if (card.speaker && card.speaker !== "narrator") {
      const sp = document.createElement("span");
      sp.className = "speaker-tag";
      sp.textContent = card.speaker_label || card.speaker;
      tokWrap.appendChild(sp);
    }
    const tokSpan = document.createElement("span");
    tokSpan.className = "token-stream";
    tokSpan.dataset.tokenRole = "sentence";
    tokSpan.appendChild(buildTokensFragment(card.tokens, inst));
    tokWrap.appendChild(tokSpan);
    tokWrap.addEventListener("click", () => {
      if (fstate.listeningFirst && !inst.listeningRevealed) {
        revealListening(inst);
      }
    });

    promptRow.appendChild(playBtn);
    promptRow.appendChild(tokWrap);
    front.appendChild(promptRow);

    front.appendChild(makeFlipBtn("↻ Flip for Translation", inst, true));
    front.appendChild(createActionBar(card));

    // BACK FACE
    const bHead = document.createElement("div");
    bHead.className = "feed-card-head";
    bHead.innerHTML = `
      <div class="card-author">
        <span class="card-avatar avatar-answer">訳</span>
        <div>
          <div class="card-author-title">Answer · ${LS().escapeHtml(card.passage_title || "")}</div>
          <div class="card-author-handle">@${LS().escapeHtml(card.passage_id)} · ${LS().escapeHtml(card.sentence_id)}</div>
        </div>
      </div>
      <div class="card-head-right">
        ${lvlTags}
        <div class="rep-badge-slot"></div>
      </div>
    `;
    back.appendChild(bHead);

    const bRecall = document.createElement("div");
    bRecall.className = "feed-back-recall";
    const bPlay = document.createElement("button");
    bPlay.type = "button";
    bPlay.className = "mini-play-btn";
    bPlay.textContent = "▶";
    bPlay.title = "Replay audio";
    bPlay.addEventListener("click", (e) => {
      e.stopPropagation();
      playCardAudio(inst, card.audio_url, card.text, bPlay, card.start_sec, card.end_sec);
    });
    const bText = document.createElement("span");
    bText.className = "feed-back-jp";
    bText.textContent = card.text || "";
    bRecall.appendChild(bPlay);
    bRecall.appendChild(bText);
    back.appendChild(bRecall);

    const ansBox = document.createElement("div");
    ansBox.className = "feed-answer-box";
    ansBox.innerHTML = `
      <div class="answer-natural">${LS().escapeHtml(card.translation || "")}</div>
      ${card.literal ? `<div class="answer-literal">Literal: ${LS().escapeHtml(card.literal)}</div>` : ""}
    `;
    back.appendChild(ansBox);

    if ((card.spotlights || []).length > 0 || (card.diagrams || []).length > 0) {
      const gramBox = document.createElement("div");
      gramBox.className = "feed-grammar-notes";
      for (const sp of card.spotlights || []) {
        const line = document.createElement("div");
        line.className = "feed-spot-line";
        line.innerHTML = `<span class="spot-badge">§${LS().escapeHtml(sp.section || sp.grammar_id)}</span> <strong>${LS().escapeHtml(sp.title)}</strong> — ${LS().escapeHtml(sp.variation || "")}`;
        if (sp.grammar_id) {
          const labBtn = document.createElement("button");
          labBtn.type = "button";
          labBtn.className = "mini-btn feed-lab-btn";
          labBtn.textContent = "Lab →";
          labBtn.title = `Open Concept Lab: ${sp.title || sp.grammar_id}`;
          labBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            LS().openLab(sp.grammar_id);
          });
          line.appendChild(labBtn);
        }
        gramBox.appendChild(line);
      }
      if ((card.diagrams || []).length > 0 && window.GrammarDiagrams) {
        const diagRow = document.createElement("div");
        diagRow.className = "feed-diagrams-row";
        for (const dKey of card.diagrams.slice(0, 2)) {
          if (window.GrammarDiagrams.has(dKey)) {
            const box = document.createElement("div");
            box.className = "feed-diagram-chip";
            box.innerHTML = window.GrammarDiagrams.render(dKey);
            diagRow.appendChild(box);
          }
        }
        if (diagRow.children.length > 0) gramBox.appendChild(diagRow);
      }
      back.appendChild(gramBox);
    }

    back.appendChild(makeFlipBtn("↻ Flip to Front", inst, false));
    back.appendChild(createActionBar(card));
  }

  function renderWordHeroMedia(card) {
    const rawFallback = card.image_url ? (LS().resolveAssetUrl?.(card.image_url) || card.image_url) : "";
    const iconUrl = (card.concept_slug && LS().conceptIconUrl?.(card.concept_slug)) || rawFallback;
    if (iconUrl) {
      return `<img src="${LS().escapeHtml(iconUrl)}" alt="${LS().escapeHtml(card.core_meaning || card.lemma)}" />`;
    }
    if (card.emoji) {
      return `<span class="word-hero-emoji">${LS().escapeHtml(card.emoji)}</span>`;
    }
    return `<span class="word-hero-glyph">${LS().escapeHtml((card.lemma || "語").slice(0, 2))}</span>`;
  }

  function buildWordCardFaces(inst, front, back) {
    const card = inst.card;
    const lvlTags = (card.levels || []).map((l) => `<span class="meta-badge accent">${LS().escapeHtml(l)}</span>`).join("");
    const struggledTag = card.struggled
      ? `<span class="meta-badge warn" title="High-lapse Kaishi item">Struggled</span>`
      : "";
    const wStatus = LS().getState().wordStates[card.lemma]?.status || card.vocab_status || card.word_status || "new";

    // FRONT FACE
    const fHead = document.createElement("div");
    fHead.className = "feed-card-head";
    fHead.innerHTML = `
      <div class="card-author">
        <span class="card-avatar avatar-word">語</span>
        <div>
          <div class="card-author-title">Word Spotlight</div>
          <div class="card-author-handle">
            <span class="pos-tag">${LS().escapeHtml(card.pos || "word")}</span>
            <span class="word-status-pill st-${LS().escapeHtml(wStatus)}" data-word-status-lemma="${LS().escapeHtml(card.lemma)}">${LS().escapeHtml(wStatus)}</span>
          </div>
        </div>
      </div>
      <div class="card-head-right">
        ${struggledTag}
        ${lvlTags}
        <div class="rep-badge-slot"></div>
      </div>
    `;
    front.appendChild(fHead);

    const hero = document.createElement("div");
    hero.className = "word-hero";

    const media = document.createElement("div");
    media.className = "word-hero-media";
    media.innerHTML = renderWordHeroMedia(card);

    const main = document.createElement("div");
    main.className = "word-hero-main";

    const wordLine = document.createElement("div");
    wordLine.className = "word-hero-line" + (fstate.listeningFirst && !inst.listeningRevealed ? " listening-masked" : "");

    const wordTok = {
      surface: card.lemma,
      reading: card.reading,
      ruby: card.ruby,
      lemma: card.lemma,
      pos: card.pos,
      gloss: card.core_meaning,
      core_meaning: card.core_meaning,
      concept_slug: card.concept_slug,
      emoji: card.emoji,
    };
    const tokSpan = document.createElement("span");
    tokSpan.className = "word-hero-tok";
    tokSpan.dataset.tokenRole = "word-hero";
    tokSpan.appendChild(buildTokensFragment([wordTok], inst));
    wordLine.appendChild(tokSpan);
    wordLine.addEventListener("click", () => {
      if (fstate.listeningFirst && !inst.listeningRevealed) revealListening(inst);
    });

    const speakBtn = document.createElement("button");
    speakBtn.type = "button";
    speakBtn.className = "sent-play-btn word-speak-btn";
    speakBtn.title = "Hear word";
    speakBtn.textContent = "▶";
    speakBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      playCardAudio(inst, "", card.reading || card.lemma, speakBtn);
    });

    main.appendChild(wordLine);
    if (card.reading && card.reading !== card.lemma) {
      const rd = document.createElement("div");
      rd.className = "word-hero-reading";
      rd.textContent = card.reading;
      main.appendChild(rd);
    }

    hero.appendChild(media);
    hero.appendChild(main);
    hero.appendChild(speakBtn);
    front.appendChild(hero);

    front.appendChild(makeFlipBtn("↻ Flip for Meaning & Context", inst, true));
    front.appendChild(createActionBar(card));

    // BACK FACE
    const bHead = document.createElement("div");
    bHead.className = "feed-card-head";
    bHead.innerHTML = `
      <div class="card-author">
        <span class="card-avatar avatar-answer">意</span>
        <div>
          <div class="card-author-title">${LS().escapeHtml(card.lemma)} ${card.reading && card.reading !== card.lemma ? `(${LS().escapeHtml(card.reading)})` : ""}</div>
          <div class="card-author-handle">
            <span class="pos-tag">${LS().escapeHtml(card.pos || "word")}</span>
            <span class="word-status-pill st-${LS().escapeHtml(wStatus)}" data-word-status-lemma="${LS().escapeHtml(card.lemma)}">${LS().escapeHtml(wStatus)}</span>
          </div>
        </div>
      </div>
      <div class="card-head-right">
        ${struggledTag}
        ${lvlTags}
        <div class="rep-badge-slot"></div>
      </div>
    `;
    back.appendChild(bHead);

    const meanBox = document.createElement("div");
    meanBox.className = "feed-answer-box";
    const extraMeanings = (card.meanings || []).filter((m) => m && m !== card.core_meaning);
    meanBox.innerHTML = `
      <div class="answer-natural">${LS().escapeHtml(card.core_meaning || extraMeanings[0] || "—")}</div>
      ${extraMeanings.length > 0 ? `<div class="answer-literal">Also: ${LS().escapeHtml(extraMeanings.join(" · "))}</div>` : ""}
    `;
    back.appendChild(meanBox);

    const exBox = document.createElement("div");
    exBox.className = "word-example-box";
    back.appendChild(exBox);
    renderWordExampleBox(inst, exBox);

    back.appendChild(makeFlipBtn("↻ Flip to Front", inst, false));
    back.appendChild(createActionBar(card));
  }

  function renderWordExampleBox(inst, container) {
    const card = inst.card;
    const examples = card.examples || [];
    container.innerHTML = "";
    if (examples.length === 0) {
      container.innerHTML = `<div class="word-ex-empty">Imported vocabulary word — no story context linked yet.</div>`;
      return;
    }

    const idx = ((inst.exampleIdx || 0) % examples.length + examples.length) % examples.length;
    const ex = examples[idx];

    const topRow = document.createElement("div");
    topRow.className = "word-ex-top";
    const metaLabel = document.createElement("span");
    metaLabel.className = "word-ex-source";
    metaLabel.textContent = `${ex.passage_title} (${ex.sentence_id})`;
    topRow.appendChild(metaLabel);

    if (examples.length > 1) {
      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "mini-btn word-ex-cycle";
      nextBtn.textContent = `Context ${idx + 1} / ${examples.length} · Next ↻`;
      nextBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        inst.exampleIdx = (idx + 1) % examples.length;
        renderWordExampleBox(inst, container);
      });
      topRow.appendChild(nextBtn);
    }
    container.appendChild(topRow);

    const sentRow = document.createElement("div");
    sentRow.className = "word-ex-sent-row";
    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "mini-play-btn";
    playBtn.textContent = "▶";
    playBtn.title = "Play example sentence";
    playBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      playCardAudio(inst, ex.audio_url, ex.text, playBtn, ex.start_sec, ex.end_sec);
    });

    const tokEl = document.createElement("div");
    tokEl.className = "word-ex-tokens";
    tokEl.dataset.tokenRole = "word-example";
    tokEl.appendChild(buildTokensFragment(ex.tokens, inst, { highlightLemma: card.lemma }));

    sentRow.appendChild(playBtn);
    sentRow.appendChild(tokEl);
    container.appendChild(sentRow);

    const trans = document.createElement("div");
    trans.className = "word-ex-trans";
    trans.textContent = ex.translation || "";
    container.appendChild(trans);
  }

  function buildContrastCardFaces(inst, front, back) {
    const card = inst.card;
    const lvlTags = (card.levels || []).map((l) => `<span class="meta-badge accent">${LS().escapeHtml(l)}</span>`).join("");

    // FRONT FACE (Zero-Spoiler!)
    const fHead = document.createElement("div");
    fHead.className = "feed-card-head";
    fHead.innerHTML = `
      <div class="card-author">
        <span class="card-avatar avatar-contrast">対</span>
        <div>
          <div class="card-author-title">Pattern Contrast</div>
          <div class="card-author-handle">Spot the difference between A &amp; B</div>
        </div>
      </div>
      <div class="card-head-right">
        ${lvlTags}
        <div class="rep-badge-slot"></div>
      </div>
    `;
    front.appendChild(fHead);

    const prompt = document.createElement("p");
    prompt.className = "contrast-prompt";
    prompt.textContent = card.prompt || "Compare how the pattern works in A vs. B.";
    front.appendChild(prompt);

    const quotesWrap = document.createElement("div");
    quotesWrap.className = "contrast-quotes";

    for (const [label, item] of [
      ["A", card.item_a],
      ["B", card.item_b],
    ]) {
      const qBox = document.createElement("div");
      qBox.className = "contrast-quote";

      const tag = document.createElement("span");
      tag.className = "contrast-tag";
      tag.textContent = label;

      const pBtn = document.createElement("button");
      pBtn.type = "button";
      pBtn.className = "mini-play-btn";
      pBtn.textContent = "▶";
      pBtn.title = `Play ${label}`;
      pBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        playCardAudio(inst, item.audio_url, item.text, pBtn, item.start_sec, item.end_sec);
      });

      const tokDiv = document.createElement("div");
      tokDiv.className = "contrast-quote-tokens" + (fstate.listeningFirst && !inst.listeningRevealed ? " listening-masked" : "");
      tokDiv.dataset.tokenRole = `contrast-${label.toLowerCase()}`;
      tokDiv.appendChild(buildTokensFragment(item.tokens, inst));
      tokDiv.addEventListener("click", () => {
        if (fstate.listeningFirst && !inst.listeningRevealed) revealListening(inst);
      });

      qBox.appendChild(tag);
      qBox.appendChild(pBtn);
      qBox.appendChild(tokDiv);
      quotesWrap.appendChild(qBox);
    }
    front.appendChild(quotesWrap);

    front.appendChild(makeFlipBtn("↻ Flip for Mental Model", inst, true));
    front.appendChild(createActionBar(card));

    // BACK FACE
    const bHead = document.createElement("div");
    bHead.className = "feed-card-head";
    bHead.innerHTML = `
      <div class="card-author">
        <span class="card-avatar avatar-answer">解</span>
        <div>
          <div class="card-author-title">${LS().escapeHtml(card.title || "Pattern Breakdown")}</div>
          <div class="card-author-handle">${card.section ? `Tae Kim §${LS().escapeHtml(card.section)}` : "Contrast Breakdown"}</div>
        </div>
      </div>
      <div class="card-head-right">
        ${lvlTags}
        <div class="rep-badge-slot"></div>
      </div>
    `;
    back.appendChild(bHead);

    const compareBox = document.createElement("div");
    compareBox.className = "contrast-answer-pair";
    for (const [label, item] of [
      ["A", card.item_a],
      ["B", card.item_b],
    ]) {
      const row = document.createElement("div");
      row.className = "contrast-ans-row";
      row.innerHTML = `
        <div class="contrast-ans-head">
          <span class="contrast-tag">${label}</span>
          <span class="contrast-var">${LS().escapeHtml(item.variation || "")}</span>
        </div>
        <div class="contrast-ans-jp">${LS().escapeHtml(item.text || "")}</div>
        <div class="contrast-ans-en">${LS().escapeHtml(item.translation || "")}</div>
      `;
      compareBox.appendChild(row);
    }
    back.appendChild(compareBox);

    if ((card.diagrams || []).length > 0 && window.GrammarDiagrams) {
      const diagRow = document.createElement("div");
      diagRow.className = "feed-diagrams-row";
      for (const dKey of card.diagrams.slice(0, 2)) {
        if (window.GrammarDiagrams.has(dKey)) {
          const dBox = document.createElement("div");
          dBox.className = "feed-diagram-chip";
          dBox.innerHTML = window.GrammarDiagrams.render(dKey);
          diagRow.appendChild(dBox);
        }
      }
      if (diagRow.children.length > 0) back.appendChild(diagRow);
    }

    const mmBox = document.createElement("div");
    mmBox.className = "feed-answer-box";
    mmBox.innerHTML = `
      <div class="contrast-mm-head">
        <div class="answer-natural">Mental Model</div>
        <div class="contrast-lab-links"></div>
      </div>
      <div class="answer-literal">${LS().escapeHtml(card.mental_model || "")}</div>
      ${card.core_forms ? `<div class="contrast-forms"><strong>Core Forms:</strong> ${LS().escapeHtml(card.core_forms)}</div>` : ""}
    `;
    const labLinksEl = mmBox.querySelector(".contrast-lab-links");
    const gids = (card.grammar_ids || []).filter(Boolean);
    for (let i = 0; i < gids.length; i += 1) {
      const gid = gids[i];
      const labBtn = document.createElement("button");
      labBtn.type = "button";
      labBtn.className = "mini-btn feed-lab-btn";
      labBtn.textContent = gids.length > 1 ? `Lab ${i === 0 ? "A" : "B"} →` : "Lab →";
      labBtn.title = `Open Concept Lab: ${gid}`;
      labBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        LS().openLab(gid);
      });
      labLinksEl?.appendChild(labBtn);
    }
    back.appendChild(mmBox);

    back.appendChild(makeFlipBtn("↻ Flip to Front", inst, false));
    back.appendChild(createActionBar(card));
  }

  function createCardElement(card, options = {}) {
    const instId = `inst_${++fstate.instanceSeq}`;
    const article = document.createElement("article");
    article.className = `feed-card kind-${card.kind}` + (options.requeued ? " is-requeued" : "");
    article.dataset.instanceId = instId;
    article.dataset.cardId = card.card_id;
    article.tabIndex = 0;

    const flipStage = document.createElement("div");
    flipStage.className = "flip-stage";
    const flipInner = document.createElement("div");
    flipInner.className = "flip-inner";

    const front = document.createElement("div");
    front.className = "card flip-face flip-front";
    front.setAttribute("aria-hidden", "false");

    const back = document.createElement("div");
    back.className = "card flip-face flip-back";
    back.setAttribute("aria-hidden", "true");

    const inst = {
      instanceId: instId,
      card,
      el: article,
      viewed: false,
      rated: null,
      flipped: false,
      listeningRevealed: false,
      audioPlaying: false,
      activeAudioBtn: null,
      exampleIdx: card.active_example_idx || 0,
      dwellTimer: null,
      isRequeued: Boolean(options.requeued),
    };
    fstate.instances.set(instId, inst);

    if (card.kind === "sentence") buildSentenceCardFaces(inst, front, back);
    else if (card.kind === "word") buildWordCardFaces(inst, front, back);
    else if (card.kind === "contrast") buildContrastCardFaces(inst, front, back);

    flipInner.appendChild(front);
    flipInner.appendChild(back);
    flipStage.appendChild(flipInner);
    article.appendChild(flipStage);

    wireActionBar(article, inst);
    updateCardBadges(inst, false);

    article.addEventListener("focus", () => {
      const cards = [...els.stream.querySelectorAll(".feed-card")];
      const idx = cards.indexOf(article);
      if (idx >= 0) setFocusedIndex(idx, false);
    });

    if (dwellObserver) dwellObserver.observe(article);
    return { article, inst };
  }

  async function sendCardEvent(inst, action, opts = {}) {
    const card = inst.card;
    const isView = action === "view";
    const alreadyViewed = inst.viewed;

    if (isView) {
      if (inst.viewed) return;
      inst.viewed = true;
      fstate.sessionCount += 1;
    } else if (action !== "save") {
      if (!inst.viewed) {
        inst.viewed = true;
        fstate.sessionCount += 1;
      }
      inst.rated = action;
    }

    if (inst.dwellTimer) {
      clearTimeout(inst.dwellTimer);
      inst.dwellTimer = null;
    }

    try {
      const resp = await LS().apiPost(`/api/${LS().getState().lang}/feed/event`, {
        card_id: card.card_id,
        action,
        already_viewed: alreadyViewed,
      });

      const prevSeen = Number(card.srs?.seen_count || 0);
      card.srs = { ...(card.srs || {}), ...resp.card_state };
      const pulse = Number(card.srs.seen_count || 0) > prevSeen;

      if (resp.word_state && card.lemma) {
        LS().mergeWordStates({ [card.lemma]: resp.word_state });
        updateWordStatusPills(card.lemma, resp.word_state.status);
      }

      if (resp.stats) LS().updateHeaderStats(resp.stats);
      if (resp.feed_meta) {
        fstate.dueCount = Number(resp.feed_meta.due_count) || 0;
        fstate.savedCount = Number(resp.feed_meta.saved_count) || 0;
      }

      updatePulseAndBadges();
      updateCardBadges(inst, pulse);

      if (action === "again" && resp.requeue_after) {
        scheduleLiveRequeue(inst, Number(resp.requeue_after));
        LS().showToast(`Re-queued — coming back in ~${resp.requeue_after} cards`);
      } else if (action === "good" && !opts.silent) {
        LS().showToast(`Scheduled in ${resp.next_interval_label}`);
      } else if (action === "easy" && !opts.silent) {
        LS().showToast(`Marked known (${resp.next_interval_label})`);
      } else if (action === "save" && !opts.silent) {
        LS().showToast(card.srs.saved ? "Saved to bookmarks ★" : "Removed from Saved");
      }
    } catch (err) {
      if (!opts.silent) {
        LS().showToast(`Could not update card: ${err.message}`);
      }
    }
  }

  function scheduleLiveRequeue(inst, afterCount) {
    const clonedCard = JSON.parse(JSON.stringify(inst.card));
    const siblings = [...els.stream.querySelectorAll(".feed-card")];
    const myIdx = siblings.indexOf(inst.el);
    const remainingBelow = myIdx >= 0 ? siblings.length - 1 - myIdx : 0;

    if (remainingBelow >= afterCount) {
      const targetAnchor = siblings[myIdx + afterCount];
      const { article } = createCardElement(clonedCard, { requeued: true });
      targetAnchor.insertAdjacentElement("afterend", article);
    } else {
      fstate.pendingRequeue.push({
        card: clonedCard,
        remaining: Math.max(1, afterCount - remainingBelow),
      });
    }
  }

  function appendCardsWithRequeue(cards) {
    for (const card of cards) {
      const { article } = createCardElement(card, { requeued: false });
      els.stream.appendChild(article);

      // Tick down pending Again requeues
      const ready = [];
      const stillWaiting = [];
      for (const item of fstate.pendingRequeue) {
        item.remaining -= 1;
        if (item.remaining <= 0) ready.push(item.card);
        else stillWaiting.push(item);
      }
      fstate.pendingRequeue = stillWaiting;
      for (const rCard of ready) {
        const { article: reqArt } = createCardElement(rCard, { requeued: true });
        els.stream.appendChild(reqArt);
      }
    }
  }

  function renderEmptyStreamState() {
    els.stream.innerHTML = "";
    const box = document.createElement("div");
    box.className = "card empty-state feed-empty";
    if (fstate.filter === "due") {
      box.innerHTML = `
        <div class="feed-empty-title">All caught up on due reviews!</div>
        <p>Scroll through <strong>For You</strong> or pick a topic on the left to encounter new sentences, words, and contrast patterns.</p>
        <button type="button" class="primary" id="feedJumpForYou">Switch to For You</button>
      `;
    } else if (fstate.filter === "saved") {
      box.innerHTML = `
        <div class="feed-empty-title">No saved cards yet</div>
        <p>Tap <strong>☆ Save</strong> on any card in the stream to keep it handy here.</p>
        <button type="button" class="primary" id="feedJumpForYou">Explore For You</button>
      `;
    } else {
      box.innerHTML = `
        <div class="feed-empty-title">No cards match this filter combination</div>
        <p>Try widening your JLPT difficulty or Curriculum selection on the left.</p>
        <button type="button" class="primary" id="feedClearScopeBtn">Reset filters</button>
      `;
    }
    els.stream.appendChild(box);
    box.querySelector("#feedJumpForYou")?.addEventListener("click", () => setTopFilter("for_you"));
    box.querySelector("#feedClearScopeBtn")?.addEventListener("click", resetAllFilters);
  }

  async function loadMoreBatch() {
    if (fstate.loading) return;
    fstate.loading = true;
    els.sentinelStatus.textContent = "Loading more cards...";
    els.loadMoreBtn.classList.add("hidden");

    const lang = LS().getState().lang;
    const params = new URLSearchParams({
      filter: fstate.filter,
      level: fstate.level,
      chapter: fstate.chapter,
      grammar_id: fstate.grammarId,
      passage_id: fstate.passageId,
      limit: "12",
      exclude: fstate.recentIds.slice(-24).join(","),
    });

    try {
      const payload = await LS().apiGet(`/api/${lang}/feed/batch?${params.toString()}`);
      LS().mergeWordStates(payload.word_states || {});
      if (payload.concept_manifest) {
        Object.assign(LS().getState().conceptManifest, payload.concept_manifest);
      }

      if (payload.facets) {
        fstate.facets = payload.facets;
        renderSidebar();
        renderActiveFilterChips();
      }

      const meta = payload.meta || {};
      fstate.dueCount = Number(meta.due_count) || 0;
      fstate.savedCount = Number(meta.saved_count) || 0;
      fstate.hasMore = Boolean(meta.has_more);
      updatePulseAndBadges();

      const cards = payload.cards || [];
      if (cards.length === 0 && els.stream.children.length === 0) {
        renderEmptyStreamState();
        els.sentinelStatus.textContent = "";
      } else {
        appendCardsWithRequeue(cards);
        for (const c of cards) {
          fstate.recentIds.push(c.card_id);
        }
        if (fstate.recentIds.length > 48) {
          fstate.recentIds = fstate.recentIds.slice(-36);
        }
        if (els.stream.children.length > 0 && fstate.focusedIdx === 0) {
          setFocusedIndex(0, false);
        }
        if (fstate.hasMore) {
          els.sentinelStatus.textContent = "Scroll for more cards";
          els.loadMoreBtn.classList.remove("hidden");
        } else {
          els.sentinelStatus.textContent = "End of current list";
        }
      }
    } catch (err) {
      els.sentinelStatus.textContent = `Failed to load feed: ${err.message}`;
      els.loadMoreBtn.classList.remove("hidden");
    } finally {
      fstate.loading = false;
    }
  }

  function clearStreamInstances() {
    for (const inst of fstate.instances.values()) {
      if (inst.dwellTimer) clearTimeout(inst.dwellTimer);
      dwellObserver?.unobserve(inst.el);
    }
    fstate.instances.clear();
    fstate.pendingRequeue = [];
    fstate.recentIds = [];
    fstate.focusedIdx = 0;
    if (els?.stream) els.stream.innerHTML = "";
  }

  async function resetAndLoad() {
    LS().stopAudio();
    LS().closePopover();
    clearStreamInstances();
    fstate.hasMore = true;
    await loadMoreBatch();
  }

  function setTopFilter(nextFilter) {
    fstate.filter = nextFilter;
    for (const tab of els.feedTabs) {
      tab.classList.toggle("active", tab.dataset.feedFilter === nextFilter);
    }
    resetAndLoad();
  }

  function resetAllFilters() {
    fstate.level = "all";
    fstate.chapter = "all";
    fstate.grammarId = "all";
    fstate.passageId = "all";
    renderSidebar();
    renderActiveFilterChips();
    resetAndLoad();
  }

  function setFocusedIndex(idx, shouldScroll) {
    const cards = [...els.stream.querySelectorAll(".feed-card")];
    if (cards.length === 0) return;
    const clamped = Math.max(0, Math.min(idx, cards.length - 1));
    fstate.focusedIdx = clamped;
    cards.forEach((c, i) => c.classList.toggle("is-focused", i === clamped));
    if (shouldScroll) {
      cards[clamped].scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function updateWordStatusPills(lemma, newStatus) {
    if (!els) return;
    for (const pill of els.stream.querySelectorAll(`[data-word-status-lemma]`)) {
      if (pill.dataset.wordStatusLemma === lemma) {
        pill.className = `word-status-pill st-${newStatus}`;
        pill.textContent = newStatus;
      }
    }
  }

  function rerenderTokenContainers() {
    for (const inst of fstate.instances.values()) {
      const card = inst.card;
      if (card.kind === "sentence") {
        const span = inst.el.querySelector('[data-token-role="sentence"]');
        if (span) {
          span.innerHTML = "";
          span.appendChild(buildTokensFragment(card.tokens, inst));
        }
      } else if (card.kind === "word") {
        const heroSpan = inst.el.querySelector('[data-token-role="word-hero"]');
        if (heroSpan) {
          heroSpan.innerHTML = "";
          heroSpan.appendChild(
            buildTokensFragment(
              [
                {
                  surface: card.lemma,
                  reading: card.reading,
                  ruby: card.ruby,
                  lemma: card.lemma,
                  pos: card.pos,
                  gloss: card.core_meaning,
                  core_meaning: card.core_meaning,
                  concept_slug: card.concept_slug,
                  emoji: card.emoji,
                },
              ],
              inst
            )
          );
        }
        const exEl = inst.el.querySelector('[data-token-role="word-example"]');
        const ex = (card.examples || [])[inst.exampleIdx || 0];
        if (exEl && ex) {
          exEl.innerHTML = "";
          exEl.appendChild(buildTokensFragment(ex.tokens, inst, { highlightLemma: card.lemma }));
        }
      } else if (card.kind === "contrast") {
        const aEl = inst.el.querySelector('[data-token-role="contrast-a"]');
        const bEl = inst.el.querySelector('[data-token-role="contrast-b"]');
        if (aEl && card.item_a) {
          aEl.innerHTML = "";
          aEl.appendChild(buildTokensFragment(card.item_a.tokens, inst));
        }
        if (bEl && card.item_b) {
          bEl.innerHTML = "";
          bEl.appendChild(buildTokensFragment(card.item_b.tokens, inst));
        }
      }
    }
  }

  function bindFeedEvents() {
    for (const tab of els.feedTabs) {
      tab.addEventListener("click", () => setTopFilter(tab.dataset.feedFilter));
    }

    els.listeningBtn.addEventListener("click", () => {
      fstate.listeningFirst = !fstate.listeningFirst;
      els.listeningBtn.classList.toggle("active", fstate.listeningFirst);
      for (const inst of fstate.instances.values()) {
        if (!fstate.listeningFirst) {
          for (const m of inst.el.querySelectorAll(".listening-masked")) {
            m.classList.remove("listening-masked");
          }
        } else if (!inst.listeningRevealed && !inst.flipped) {
          for (const target of inst.el.querySelectorAll(".feed-sent-tokens, .word-hero-line, .contrast-quote-tokens")) {
            target.classList.add("listening-masked");
          }
        }
      }
    });

    els.speedSelect.addEventListener("change", () => LS().setSpeed(els.speedSelect.value));
    els.resetFiltersBtn.addEventListener("click", resetAllFilters);
    els.loadMoreBtn.addEventListener("click", () => loadMoreBatch());

    els.mobileFilterBtn?.addEventListener("click", () => {
      els.sidebar.classList.toggle("sidebar-open");
    });
    els.sidebarCloseBtn?.addEventListener("click", () => {
      els.sidebar.classList.remove("sidebar-open");
    });
  }

  function handleKeydown(e) {
    if (!els || LS()?.getState().view !== "feed") return;
    if (document.body.classList.contains("modal-open")) return;
    const cards = [...els.stream.querySelectorAll(".feed-card")];
    if (cards.length === 0) return;
    const focusedCard = cards[fstate.focusedIdx] || cards[0];
    const inst = fstate.instances.get(focusedCard?.dataset.instanceId);

    if (e.key === "j" || e.key === "J" || e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIndex(fstate.focusedIdx + 1, true);
    } else if (e.key === "k" || e.key === "K" || e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIndex(fstate.focusedIdx - 1, true);
    } else if ((e.code === "Space" || e.key === "Enter") && inst) {
      e.preventDefault();
      if (fstate.listeningFirst && !inst.listeningRevealed && !inst.flipped) {
        const playBtn = inst.el.querySelector(".flip-front .sent-play-btn, .flip-front .mini-play-btn");
        playBtn?.click();
      } else {
        toggleFlip(inst);
      }
    } else if ((e.key === "r" || e.key === "R") && inst) {
      const faceSel = inst.flipped ? ".flip-back" : ".flip-front";
      const playBtn = inst.el.querySelector(`${faceSel} .sent-play-btn, ${faceSel} .mini-play-btn`);
      playBtn?.click();
    } else if (e.key === "1" && inst) {
      sendCardEvent(inst, "again");
    } else if (e.key === "2" && inst) {
      sendCardEvent(inst, "good");
    } else if (e.key === "3" && inst) {
      sendCardEvent(inst, "easy");
    } else if ((e.key === "s" || e.key === "S") && inst) {
      sendCardEvent(inst, "save");
    } else if (e.key === "f" || e.key === "F") {
      const order = ["all", "learning", "off"];
      const cur = LS().getState().furigana;
      LS().setFurigana(order[(order.indexOf(cur) + 1) % order.length]);
    }
  }

  function ensureInit() {
    if (fstate.initialized) return;
    cacheEls();
    setupObservers();
    bindFeedEvents();
    const st = LS()?.getState();
    if (els.speedSelect && st) els.speedSelect.value = String(st.speed);
    fstate.initialized = true;
  }

  async function onLanguageChanged(_lang, isFeedActive) {
    ensureInit();
    fstate.level = "all";
    fstate.chapter = "all";
    fstate.grammarId = "all";
    fstate.passageId = "all";
    fstate.expandedChapters.clear();
    if (isFeedActive) {
      fstate.needsReload = false;
      await resetAndLoad();
    } else {
      clearStreamInstances();
      fstate.needsReload = true;
    }
  }

  async function onViewActivated() {
    ensureInit();
    if (fstate.needsReload || (els?.stream && els.stream.children.length === 0 && !fstate.loading)) {
      fstate.needsReload = false;
      await resetAndLoad();
    }
  }

  function onPreferencesChanged() {
    if (!fstate.initialized) return;
    const st = LS().getState();
    if (els.speedSelect) els.speedSelect.value = String(st.speed);
    rerenderTokenContainers();
  }

  function onWordStatusChanged(lemma, wordObj) {
    if (!fstate.initialized) return;
    updateWordStatusPills(lemma, wordObj?.status || "new");
    rerenderTokenContainers();
  }

  window.LanguageStudio?.registerModule("feed", {
    show: onViewActivated,
    onLanguageChanged,
    onPreferencesChanged,
    onWordStatusChanged,
    handleKey: handleKeydown,
  });
})();
