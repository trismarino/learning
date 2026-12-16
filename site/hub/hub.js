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
    const lsTheme =
      window.LearningSync?.getState()?.prefs?.theme ||
      localStorage.getItem(isMathPage ? "math_studio_theme" : "language-studio-theme");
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
    updateSyncPill();

    window.addEventListener("learning-sync:status", updateSyncPill);
    window.addEventListener("learning-sync:updated", () => hydrateHubHome(root));
  }

  window.LearningHub = {
    openSyncModal() {
      refreshSyncModal();
      ensureSyncModal().classList.remove("hidden");
    },
    toggleTheme: toggleHubTheme,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindUi);
  } else {
    bindUi();
  }
})();
