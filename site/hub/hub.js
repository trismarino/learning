/* Unified Learning Hub Navigation, Theme Parity, Sync Modal & Library Search */
(function () {
  function getHubRoot() {
    const strip = document.querySelector("[data-hub-root]");
    if (strip) {
      const val = strip.getAttribute("data-hub-root") || ".";
      return val.replace(/\/+$/, "") || ".";
    }
    return ".";
  }

  function joinRel(root, sub) {
    if (!sub || sub === ".") return root === "." ? "./" : `${root}/`;
    const clean = sub.replace(/^\/+/, "");
    return root === "." ? clean : `${root}/${clean}`;
  }

  function applyStoredTheme() {
    const isMathPage = Boolean(document.querySelector('script[src*="mathlive"]')) && Boolean(document.getElementById("setSelect"));
    let saved = "";
    try {
      saved = isMathPage
        ? localStorage.getItem("math_studio_theme") || localStorage.getItem("language-studio-theme") || ""
        : localStorage.getItem("language-studio-theme") || localStorage.getItem("math_studio_theme") || "";
    } catch (_) {}
    const lsTheme = window.LearningSync?.getState?.()?.prefs?.theme || saved;
    const theme =
      lsTheme ||
      (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
  }

  function toggleHubTheme() {
    const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("language-studio-theme", next);
      localStorage.setItem("math_studio_theme", next);
    } catch (_) {}
    window.LearningSync?.update((st) => {
      st.prefs = st.prefs || {};
      st.prefs.theme = next;
    });
  }

  function registerServiceWorker(root) {
    if (!("serviceWorker" in navigator)) return;
    if (window.location.protocol !== "https:" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
      return;
    }
    const swUrl = joinRel(root, "sw.js");
    navigator.serviceWorker.register(swUrl).catch(() => {});
  }

  function formatRelativeTime(iso) {
    if (!iso) return "Never";
    const ts = Date.parse(iso);
    if (!Number.isFinite(ts)) return iso;
    const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (diffSec < 60) return `${diffSec}s ago`;
    if (diffSec < 3600) return `${Math.round(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.round(diffSec / 3600)}h ago`;
    return new Date(ts).toLocaleDateString();
  }

  function summarizeLocalProgress() {
    const st = window.LearningSync?.getState();
    if (!st) return { seen: 0, reviews: 0, steps: 0, drills: 0, drafts: 0, submissions: 0 };
    const ja = st.language?.japanese || {};
    const cards = ja.feed_state?.cards || {};
    let seenCards = 0;
    let totalViews = Number(ja.feed_state?.totals?.views || 0);
    for (const c of Object.values(cards)) {
      if (Number(c.seen_count || 0) > 0) seenCards += 1;
    }
    const steps = (ja.study_state?.completed_steps || []).length;
    const drills = Object.keys(ja.study_state?.drill_srs || {}).length;
    const drafts = Object.keys(st.math?.drafts || {}).length;
    const submissions = (st.math?.submissions || []).length;
    return { seenCards, totalViews, steps, drills, drafts, submissions };
  }

  function ensureSyncModal() {
    let backdrop = document.getElementById("hubSyncModal");
    if (backdrop) return backdrop;

    backdrop = document.createElement("div");
    backdrop.id = "hubSyncModal";
    backdrop.className = "hub-modal-backdrop hidden";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "hubSyncModalTitle");

    backdrop.innerHTML = `
      <div class="hub-modal-dialog">
        <div class="hub-modal-head">
          <div>
            <h2 id="hubSyncModalTitle">Progress Backup &amp; Cross-Device Sync</h2>
            <p class="hub-modal-sub">All practice progress is saved automatically on this device in localStorage.</p>
          </div>
          <button type="button" class="hub-mini-btn" id="hubSyncCloseBtn" aria-label="Close">✕</button>
        </div>

        <div id="hubSyncOverview" class="hub-pill-row" style="margin-bottom:8px;"></div>

        <div class="hub-sync-section">
          <h3>JSON Backup (Works Offline / No Account)</h3>
          <p>Download a portable snapshot of your Language Feed, Study Path, Drills, and Math drafts, or import one from another device (merges cleanly without overwriting newer reviews).</p>
          <div class="hub-btn-row">
            <button type="button" class="hub-btn primary" id="hubExportJsonBtn">⬇ Export JSON Backup</button>
            <label class="hub-btn" for="hubImportFileInput" style="cursor:pointer;">
              ⬆ Import &amp; Merge JSON
            </label>
            <input type="file" id="hubImportFileInput" accept="application/json,.json" style="display:none;" />
          </div>
        </div>

        <div class="hub-sync-section">
          <h3>Optional Private GitHub Gist Sync</h3>
          <p>Sync automatically across phone and computer using your own <strong>secret GitHub Gist</strong>. Create a Personal Access Token with only the <code>gist</code> permission — your token stays strictly inside this browser and is never exported.</p>
          <input type="password" id="hubGistTokenInput" class="hub-input" placeholder="ghp_... (GitHub PAT with gist scope only)" autocomplete="off" />
          <input type="text" id="hubGistIdInput" class="hub-input" placeholder="Optional existing Gist ID (leave blank to auto-find or create)" autocomplete="off" />
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.84rem;margin-bottom:10px;cursor:pointer;">
            <input type="checkbox" id="hubGistAutoToggle" checked />
            Auto-sync after changes (~8s debounce)
          </label>
          <div class="hub-btn-row">
            <button type="button" class="hub-btn primary" id="hubGistConnectBtn">Connect &amp; Sync</button>
            <button type="button" class="hub-btn" id="hubGistSyncNowBtn">↻ Sync Now</button>
            <button type="button" class="hub-btn danger" id="hubGistDisconnectBtn">Disconnect</button>
          </div>
          <div id="hubGistStatusMsg" class="hub-status-msg hidden"></div>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const close = () => backdrop.classList.add("hidden");
    backdrop.querySelector("#hubSyncCloseBtn").addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    const msgEl = backdrop.querySelector("#hubGistStatusMsg");
    const showMsg = (txt, kind = "") => {
      msgEl.textContent = txt;
      msgEl.className = "hub-status-msg" + (kind ? ` ${kind}` : "");
      msgEl.classList.remove("hidden");
    };

    backdrop.querySelector("#hubExportJsonBtn").addEventListener("click", () => {
      window.LearningSync?.downloadBackup();
      showMsg("Downloaded JSON backup file.", "ok");
    });

    backdrop.querySelector("#hubImportFileInput").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      try {
        const text = await file.text();
        window.LearningSync?.importBackupJson(text, "merge");
        refreshSyncModal();
        showMsg(`Merged progress from ${file.name}.`, "ok");
      } catch (err) {
        showMsg(`Import failed: ${err.message}`, "err");
      }
    });

    backdrop.querySelector("#hubGistConnectBtn").addEventListener("click", async () => {
      const tok = backdrop.querySelector("#hubGistTokenInput").value.trim();
      const gid = backdrop.querySelector("#hubGistIdInput").value.trim();
      const auto = backdrop.querySelector("#hubGistAutoToggle").checked;
      if (!window.LearningSync) return;
      showMsg("Connecting to GitHub Gist...");
      try {
        const res = await window.LearningSync.connectGist(tok, gid);
        window.LearningSync.saveGistConfig({ auto_sync: auto });
        refreshSyncModal();
        showMsg(`Connected & synced secret Gist (${res.gist_id}).`, "ok");
      } catch (err) {
        showMsg(`Gist sync failed: ${err.message}`, "err");
      }
    });

    backdrop.querySelector("#hubGistSyncNowBtn").addEventListener("click", async () => {
      if (!window.LearningSync) return;
      showMsg("Syncing with secret Gist...");
      try {
        const res = await window.LearningSync.syncNow();
        refreshSyncModal();
        showMsg(`Synced cleanly at ${new Date(res.synced_at).toLocaleTimeString()}.`, "ok");
      } catch (err) {
        showMsg(`Sync failed: ${err.message}`, "err");
      }
    });

    backdrop.querySelector("#hubGistDisconnectBtn").addEventListener("click", () => {
      window.LearningSync?.disconnectGist();
      backdrop.querySelector("#hubGistTokenInput").value = "";
      backdrop.querySelector("#hubGistIdInput").value = "";
      refreshSyncModal();
      showMsg("Disconnected Gist sync from this browser. Local progress kept.");
    });

    backdrop.querySelector("#hubGistAutoToggle").addEventListener("change", (e) => {
      window.LearningSync?.saveGistConfig({ auto_sync: e.target.checked });
    });

    return backdrop;
  }

  function refreshSyncModal() {
    const backdrop = ensureSyncModal();
    const overview = backdrop.querySelector("#hubSyncOverview");
    const s = summarizeLocalProgress();
    overview.innerHTML = `
      <span class="hub-pill accent">Feed views: ${s.totalViews}</span>
      <span class="hub-pill">Steps done: ${s.steps}</span>
      <span class="hub-pill">Drills practiced: ${s.drills}</span>
      <span class="hub-pill">Math drafts: ${s.drafts}</span>
      <span class="hub-pill">Math submissions: ${s.submissions}</span>
    `;

    const cfg = window.LearningSync?.getGistConfig();
    if (cfg) {
      backdrop.querySelector("#hubGistTokenInput").value = cfg.token || "";
      backdrop.querySelector("#hubGistIdInput").value = cfg.gist_id || "";
      backdrop.querySelector("#hubGistAutoToggle").checked = cfg.auto_sync !== false;
      const syncBtn = backdrop.querySelector("#hubGistSyncNowBtn");
      syncBtn.disabled = !(cfg.token && cfg.gist_id);
      if (cfg.last_sync_at) {
        const msgEl = backdrop.querySelector("#hubGistStatusMsg");
        msgEl.textContent = `Gist ${cfg.gist_id} · Last synced ${formatRelativeTime(cfg.last_sync_at)}`;
        msgEl.className = "hub-status-msg ok";
        msgEl.classList.remove("hidden");
      }
    }
  }

  function updateSyncPill() {
    const pill = document.getElementById("hubSyncPill");
    if (!pill || !window.LearningSync) return;
    const st = window.LearningSync.getSyncStatus();
    pill.setAttribute("data-sync-state", st.state);
    const labelEl = pill.querySelector(".hub-sync-label");
    if (labelEl) {
      if (!st.configured) labelEl.textContent = "Local Save";
      else if (st.state === "syncing") labelEl.textContent = "Syncing…";
      else if (st.state === "error") labelEl.textContent = "Sync Error";
      else labelEl.textContent = "Synced";
    }
  }

  function hydrateMathSetBadges() {
    const els = document.querySelectorAll("[data-math-set-id]");
    if (!els.length) return;
    const ms = window.LearningSync?.getMathState ? window.LearningSync.getMathState() : null;
    const drafts = ms?.drafts || {};
    const subs = Array.isArray(ms?.submissions) ? ms.submissions : [];

    for (const el of els) {
      const sid = el.getAttribute("data-math-set-id");
      if (!sid) continue;
      const draftData = drafts[sid]?.data;
      const hasDraft = Boolean(
        draftData &&
          typeof draftData === "object" &&
          Object.values(draftData).some((entry) => {
            if (!entry || typeof entry !== "object") return false;
            return Boolean(
              (entry.latex && String(entry.latex).trim()) ||
                (entry.notes && String(entry.notes).trim()) ||
                entry.confidence ||
                (Array.isArray(entry.fuzzy) && entry.fuzzy.length) ||
                (Array.isArray(entry.photos) && entry.photos.length)
            );
          })
      );
      const subCount = subs.filter((x) => x && x.set_id === sid).length;

      let pill = el.classList.contains("hub-pill") ? el : el.querySelector(".math-set-status");
      if (!pill) {
        pill = document.createElement("span");
        pill.className = "hub-pill math-set-status hidden";
        const host = el.querySelector(".module-actions") || el;
        host.appendChild(pill);
      }

      if (subCount > 0) {
        pill.textContent = subCount > 1 ? `Submitted (${subCount})` : "Submitted";
        pill.className = "hub-pill math-set-status ok";
      } else if (hasDraft) {
        pill.textContent = "Draft saved";
        pill.className = "hub-pill math-set-status accent";
      } else {
        pill.textContent = "";
        pill.className = "hub-pill math-set-status hidden";
      }
    }
  }

  function hydrateHubHome(root) {
    const s = summarizeLocalProgress();
    const langMeta = document.getElementById("hubCardLangProgress");
    if (langMeta) {
      langMeta.textContent =
        s.totalViews > 0 || s.steps > 0
          ? `${s.totalViews} Feed views · ${s.steps} Path steps`
          : "Local + Gist Sync ready";
    }
    const mathMeta = document.getElementById("hubCardMathProgress");
    if (mathMeta) {
      mathMeta.textContent =
        s.drafts > 0 || s.submissions > 0
          ? `${s.drafts} draft(s) · ${s.submissions} saved`
          : "Drafts auto-saved";
    }

    hydrateMathSetBadges();

    const searchInput = document.getElementById("hubLibrarySearch");
    const resultsBox = document.getElementById("hubLibrarySearchResults");
    if (searchInput && resultsBox) {
      let docsPromise = null;
      const loadDocs = () => {
        if (!docsPromise) {
          docsPromise = fetch(joinRel(root, "docs/index.json"))
            .then((r) => (r.ok ? r.json() : []))
            .catch(() => []);
        }
        return docsPromise;
      };

      const renderMatches = async () => {
        const q = searchInput.value.trim().toLowerCase();
        if (!q) {
          resultsBox.innerHTML = "";
          resultsBox.classList.add("hidden");
          return;
        }
        const docs = await loadDocs();
        const hits = docs
          .filter(
            (d) =>
              (d.title || "").toLowerCase().includes(q) ||
              (d.domain || "").toLowerCase().includes(q) ||
              (d.headings || "").toLowerCase().includes(q) ||
              (d.excerpt || "").toLowerCase().includes(q) ||
              (d.rel_path || "").toLowerCase().includes(q)
          )
          .slice(0, 12);
        resultsBox.classList.remove("hidden");
        if (hits.length === 0) {
          resultsBox.innerHTML = `<p style="color:var(--hub-muted);font-size:0.88rem;">No matching lessons or notes found.</p>`;
          return;
        }
        resultsBox.innerHTML = hits
          .map(
            (d) => `
          <a class="hub-doc-link-card" href="${joinRel(root, `docs/${d.html_rel}`)}">
            <span class="hub-doc-meta">${d.domain || "General"}</span>
            <span class="hub-doc-title">${escapeHtml(d.title || d.rel_path)}</span>
            <span class="hub-doc-excerpt">${escapeHtml(d.excerpt || "")}</span>
          </a>`
          )
          .join("");
      };
      searchInput.addEventListener("input", renderMatches);
    }
  }

  function initDocReader() {
    const bar = document.querySelector(".doc-reading-bar");
    const sections = Array.from(document.querySelectorAll(".doc-section"));
    if (!bar || !sections.length) return;

    const MODE_KEY = "learning_hub_doc_mode";
    const select = document.getElementById("docSectionSelect");
    const progressLabel = document.getElementById("docProgressLabel");
    const progressFill = document.getElementById("docProgressFill");
    const prevBtn = document.getElementById("docPrevBtn");
    const nextBtn = document.getElementById("docNextBtn");
    const pagerCount = document.getElementById("docPagerCount");
    const modeBtns = Array.from(bar.querySelectorAll("[data-doc-mode]"));

    let savedMode = "";
    try {
      savedMode = localStorage.getItem(MODE_KEY) || "";
    } catch (_) {}
    let mode = savedMode === "step" || savedMode === "full" ? savedMode : bar.dataset.defaultMode || "step";
    let activeIdx = 0;

    function shortTitle(raw) {
      const s = String(raw || "").trim();
      return s.length > 34 ? `${s.slice(0, 31).trim()}…` : s;
    }

    function showSection(idx, shouldScroll = false) {
      activeIdx = Math.max(0, Math.min(sections.length - 1, idx));
      sections.forEach((sec, i) => {
        sec.classList.toggle("is-active-section", i === activeIdx);
      });
      if (select) select.value = String(activeIdx);

      const mins = sections[activeIdx].dataset.readMin || "1";
      const pct = Math.round(((activeIdx + 1) / sections.length) * 100);
      if (progressLabel) {
        progressLabel.textContent = `Part ${activeIdx + 1} of ${sections.length} · ~${mins} min read`;
      }
      if (progressFill) {
        progressFill.style.width = `${pct}%`;
      }
      if (pagerCount) {
        pagerCount.textContent = `Part ${activeIdx + 1} of ${sections.length}`;
      }
      if (prevBtn) {
        prevBtn.disabled = activeIdx === 0;
        prevBtn.textContent =
          activeIdx > 0 ? `← ${shortTitle(sections[activeIdx - 1].dataset.sectionTitle || "Previous")}` : "← Start";
      }
      if (nextBtn) {
        if (activeIdx < sections.length - 1) {
          nextBtn.textContent = `Next: ${shortTitle(sections[activeIdx + 1].dataset.sectionTitle || `Part ${activeIdx + 2}`)} →`;
        } else {
          nextBtn.textContent = "✓ Done — Back to Top";
        }
      }

      if (shouldScroll) {
        const target = mode === "step" ? bar : sections[activeIdx];
        target?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    function setMode(nextMode, persist = false) {
      mode = nextMode === "full" ? "full" : "step";
      document.body.classList.toggle("doc-focus-mode", mode === "step");
      for (const btn of modeBtns) {
        const isActive = btn.dataset.docMode === mode;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      }
      if (persist) {
        try {
          localStorage.setItem(MODE_KEY, mode);
        } catch (_) {}
      }
    }

    function syncToHash(shouldScroll) {
      const rawHash = window.location.hash ? window.location.hash.slice(1) : "";
      if (!rawHash) return;
      let decoded = rawHash;
      try {
        decoded = decodeURIComponent(rawHash);
      } catch (_) {}
      const escId = typeof CSS !== "undefined" && typeof CSS.escape === "function" ? CSS.escape(decoded) : decoded;
      const matchIdx = sections.findIndex(
        (sec) => sec.dataset.sectionId === decoded || Boolean(sec.querySelector(`[id="${escId}"]`))
      );
      if (matchIdx >= 0) {
        showSection(matchIdx, false);
        if (shouldScroll) {
          const target = document.getElementById(decoded) || sections[matchIdx];
          target?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    }

    for (const btn of modeBtns) {
      btn.addEventListener("click", () => setMode(btn.dataset.docMode, true));
    }
    select?.addEventListener("change", () => showSection(Number(select.value), true));
    prevBtn?.addEventListener("click", () => {
      if (activeIdx > 0) showSection(activeIdx - 1, true);
    });
    nextBtn?.addEventListener("click", () => {
      if (activeIdx < sections.length - 1) showSection(activeIdx + 1, true);
      else window.scrollTo({ top: 0, behavior: "smooth" });
    });

    setMode(mode, false);
    showSection(0, false);
    syncToHash(true);
    window.addEventListener("hashchange", () => syncToHash(true));
  }

  function escapeHtml(s) {
    return String(s || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function bindUi() {
    const root = getHubRoot();
    registerServiceWorker(root);
    if (document.body.classList.contains("hub-page")) {
      applyStoredTheme();
    }

    const syncPill = document.getElementById("hubSyncPill");
    if (syncPill) {
      syncPill.addEventListener("click", () => {
        refreshSyncModal();
        ensureSyncModal().classList.remove("hidden");
      });
    }

    const themeBtn = document.getElementById("hubPageThemeBtn");
    if (themeBtn) {
      themeBtn.addEventListener("click", toggleHubTheme);
    }

    hydrateHubHome(root);
    initDocReader();
    initHubDiscover(root);
    updateSyncPill();

    window.addEventListener("learning-sync:status", updateSyncPill);
    window.addEventListener("learning-sync:updated", () => hydrateHubHome(root));
  }

  function initHubDiscover(root) {
    const subjectsPanel = document.getElementById("hubSubjectsPanel");
    const discoverPanel = document.getElementById("hubDiscoverPanel");
    const streamEl = document.getElementById("hubDiscoverStream");
    if (!subjectsPanel || !discoverPanel || !streamEl) return;

    const homeTabs = Array.from(document.querySelectorAll("[data-hub-home-tab]"));
    const filterBtns = Array.from(document.querySelectorAll("[data-discover-filter]"));
    const upcomingToggle = document.getElementById("hubDiscoverUpcomingToggle");
    const shuffleBtn = document.getElementById("hubDiscoverShuffleBtn");
    const surpriseBtns = [
      document.getElementById("hubHeroSurpriseBtn"),
      document.getElementById("hubDiscoverSurpriseBtn"),
    ].filter(Boolean);
    const navHub = document.querySelector('.hub-strip [data-hub-nav="hub"]');
    const navDiscover = document.querySelector('.hub-strip [data-hub-nav="discover"]');

    const DOMAIN_ORDER = ["language", "math", "music", "cooking", "cross"];
    let cardsDeck = null;
    let activeFilter = "all";
    let includeUpcoming = Boolean(upcomingToggle?.checked);
    let spotlightId = null;

    function interleaveByDomain(cards) {
      const buckets = new Map();
      for (const d of DOMAIN_ORDER) buckets.set(d, []);
      for (const c of cards) {
        const key = c.domain_key || "other";
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(c);
      }
      const out = [];
      let added = true;
      while (added) {
        added = false;
        for (const list of buckets.values()) {
          if (list.length) {
            out.push(list.shift());
            added = true;
          }
        }
      }
      return out;
    }

    function fisherYates(arr) {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    }

    async function ensureDeck() {
      if (cardsDeck) return cardsDeck;
      const res = await fetch(joinRel(root, "hub/discover.json"));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      const raw = Array.isArray(payload?.cards) ? payload.cards : [];
      cardsDeck = interleaveByDomain(raw);
      return cardsDeck;
    }

    function filteredCards() {
      if (!cardsDeck) return [];
      return cardsDeck.filter((card) => {
        if (!includeUpcoming && card.status === "planned") return false;
        if (activeFilter !== "all" && card.domain_key !== activeFilter) return false;
        return true;
      });
    }

    function renderDeck() {
      const cards = filteredCards();
      if (!cards.length) {
        streamEl.innerHTML =
          '<div class="hub-card"><p>No discovery cards match this filter yet. Try switching to All or enabling "Include upcoming".</p></div>';
        return;
      }

      streamEl.innerHTML = cards
        .map((card) => {
          const isPlanned = card.status === "planned";
          const isSpot = spotlightId && card.id === spotlightId;
          const tags = Array.isArray(card.tags) && card.tags.length
            ? `<div class="spark-card-tags">${card.tags.map((t) => `<span class="spark-tag">${escapeHtml(t)}</span>`).join("")}</div>`
            : "";
          const secondary = card.secondary_href
            ? `<a class="hub-btn" href="${escapeHtml(joinRel(root, card.secondary_href))}">${escapeHtml(card.secondary_cta || "Explore")}</a>`
            : "";
          return `
            <article class="spark-card${isPlanned ? " is-planned" : ""}${isSpot ? " is-spotlight" : ""}" data-domain="${escapeHtml(card.domain_key || "cross")}" data-card-id="${escapeHtml(card.id)}">
              <div class="spark-card-meta">
                <span class="hub-pill${isPlanned ? "" : " accent"}">${escapeHtml(card.domain || "Lesson")}</span>
                <span class="hub-pill">${escapeHtml(card.kind || "Spark")}</span>
                ${card.time_hint ? `<span class="spark-card-time">${escapeHtml(card.time_hint)}</span>` : ""}
              </div>
              <h3 class="spark-card-title">${escapeHtml(card.title)}</h3>
              <p class="spark-card-hook">${escapeHtml(card.hook)}</p>
              ${tags}
              <div class="spark-card-actions">
                <a class="hub-btn${isPlanned ? "" : " primary"}" href="${escapeHtml(joinRel(root, card.href))}">${escapeHtml(card.cta || "Jump In →")}</a>
                ${secondary}
              </div>
            </article>
          `;
        })
        .join("");
    }

    async function loadAndRender() {
      try {
        await ensureDeck();
        renderDeck();
      } catch (err) {
        streamEl.innerHTML = `<div class="hub-card"><p>Could not load Discover Feed (${escapeHtml(err.message)}).</p></div>`;
      }
    }

    function syncNavIndicators(view) {
      const isFeed = view === "feed";
      subjectsPanel.classList.toggle("hidden", isFeed);
      discoverPanel.classList.toggle("hidden", !isFeed);
      for (const tab of homeTabs) {
        const active = tab.dataset.hubHomeTab === view;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
      }
      if (navHub) navHub.classList.toggle("active", !isFeed);
      if (navDiscover) navDiscover.classList.toggle("active", isFeed);
    }

    async function setView(view, updateHistory = true) {
      const normalized = view === "feed" ? "feed" : "subjects";
      syncNavIndicators(normalized);
      if (updateHistory) {
        try {
          const url = new URL(window.location.href);
          if (normalized === "feed") {
            url.searchParams.set("view", "feed");
          } else {
            url.searchParams.delete("view");
          }
          if (url.hash === "#feed") url.hash = "";
          history.replaceState(null, "", url.toString());
        } catch {}
      }
      if (normalized === "feed") {
        await loadAndRender();
      }
    }

    function setFilter(nextFilter) {
      activeFilter = nextFilter || "all";
      spotlightId = null;
      for (const btn of filterBtns) {
        btn.classList.toggle("is-active", btn.dataset.discoverFilter === activeFilter);
      }
      if (cardsDeck) renderDeck();
    }

    for (const tab of homeTabs) {
      tab.addEventListener("click", () => setView(tab.dataset.hubHomeTab, true));
    }
    if (navHub) {
      navHub.addEventListener("click", (e) => {
        e.preventDefault();
        setView("subjects", true);
      });
    }
    if (navDiscover) {
      navDiscover.addEventListener("click", (e) => {
        e.preventDefault();
        setView("feed", true);
      });
    }

    for (const btn of filterBtns) {
      btn.addEventListener("click", () => setFilter(btn.dataset.discoverFilter));
    }

    if (upcomingToggle) {
      upcomingToggle.addEventListener("change", () => {
        includeUpcoming = upcomingToggle.checked;
        spotlightId = null;
        if (cardsDeck) renderDeck();
      });
    }

    if (shuffleBtn) {
      shuffleBtn.addEventListener("click", async () => {
        await ensureDeck();
        spotlightId = null;
        const beforeIds = filteredCards().map((c) => c.id).join(",");
        for (let attempt = 0; attempt < 4; attempt += 1) {
          const byDomain = new Map();
          for (const d of DOMAIN_ORDER) byDomain.set(d, []);
          for (const card of cardsDeck) {
            const key = card.domain_key || "other";
            if (!byDomain.has(key)) byDomain.set(key, []);
            byDomain.get(key).push(card);
          }
          const shuffledBuckets = [];
          for (const list of byDomain.values()) {
            shuffledBuckets.push(...fisherYates(list));
          }
          cardsDeck = interleaveByDomain(shuffledBuckets);
          if (filteredCards().map((c) => c.id).join(",") !== beforeIds) break;
        }
        renderDeck();
      });
    }

    for (const sBtn of surpriseBtns) {
      sBtn.addEventListener("click", async () => {
        await ensureDeck();
        if (discoverPanel.classList.contains("hidden")) {
          await setView("feed", true);
        }
        let candidates = filteredCards().filter((c) => c.status !== "planned");
        if (!candidates.length) {
          setFilter("all");
          candidates = filteredCards().filter((c) => c.status !== "planned");
        }
        if (!candidates.length) candidates = filteredCards();
        if (!candidates.length) return;
        const alt = candidates.length > 1 && spotlightId
          ? candidates.filter((c) => c.id !== spotlightId)
          : candidates;
        const pick = alt[Math.floor(Math.random() * alt.length)];
        spotlightId = pick.id;
        renderDeck();
        const cardEl = streamEl.querySelector(`[data-card-id="${CSS.escape(pick.id)}"]`);
        if (cardEl) {
          cardEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    }

    const params = new URLSearchParams(window.location.search);
    const initialView = params.get("view") === "feed" || window.location.hash === "#feed" ? "feed" : "subjects";
    setView(initialView, false);

    window.addEventListener("popstate", () => {
      const nextParams = new URLSearchParams(window.location.search);
      const v = nextParams.get("view") === "feed" || window.location.hash === "#feed" ? "feed" : "subjects";
      setView(v, false);
    });
  }

  window.LearningHub = {
    openSyncModal() {
      refreshSyncModal();
      ensureSyncModal().classList.remove("hidden");
    },
    toggleTheme: toggleHubTheme,
  };

  if (document.body?.classList?.contains("hub-page")) {
    applyStoredTheme();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindUi);
  } else {
    bindUi();
  }
})();
