/* Unified Persistence, JSON Backup, and Optional Secret GitHub Gist Sync */
(function (rootScope) {
  const STORAGE_KEY = "learning_hub_state_v1";
  const AUTH_KEY = "learning_hub_gist_auth_v1";
  const GIST_FILENAME = "learning-hub-progress.json";
  const GIST_API_BASE = "https://api.github.com";

  function nowIso() {
    return new Date().toISOString();
  }

  function hasWindow() {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  }

  function getMemoryStore() {
    if (!getMemoryStore._map) getMemoryStore._map = new Map();
    return getMemoryStore._map;
  }

  function readStorage(key) {
    if (hasWindow()) {
      try {
        return window.localStorage.getItem(key);
      } catch (_) {
        return null;
      }
    }
    return getMemoryStore().get(key) || null;
  }

  function writeStorage(key, val) {
    if (hasWindow()) {
      try {
        window.localStorage.setItem(key, val);
      } catch (_) {
        // Ignore storage quota errors cleanly
      }
      return;
    }
    getMemoryStore().set(key, val);
  }

  function removeStorage(key) {
    if (hasWindow()) {
      try {
        window.localStorage.removeItem(key);
      } catch (_) {}
      return;
    }
    getMemoryStore().delete(key);
  }

  function genDeviceId() {
    return "dev_" + Math.random().toString(36).slice(2, 10);
  }

  function emptyLangState() {
    return {
      feed_state: {
        schema_version: "1.0",
        updated_at: "",
        totals: { views: 0, reviews: 0, by_action: {} },
        by_date: {},
        cards: {},
      },
      study_state: {
        schema_version: "1.0",
        updated_at: "",
        cursor: {},
        completed_steps: [],
        drill_srs: {},
      },
      vocab_overrides: {},
      grammar_overrides: {},
      daily_log: {
        schema_version: "1.0",
        totals: { sentences: 0, passages_completed: 0 },
        by_date: {},
      },
      friction_log: {
        schema_version: "1.0",
        updated_at: "",
        totals: { total_events: 0, by_category: {} },
        by_grammar: {},
        by_word: {},
        recent_events: [],
      },
    };
  }

  function emptyState() {
    return {
      schema_version: 1,
      updated_at: nowIso(),
      device_id: genDeviceId(),
      language: {},
      math: {
        drafts: {},
        submissions: [],
      },
      prefs: {
        theme: "",
        language_view: "",
        furigana: "",
        speed: 1.0,
      },
    };
  }

  function clone(obj) {
    return obj == null ? obj : JSON.parse(JSON.stringify(obj));
  }

  function normalizeLangEntry(raw) {
    const base = emptyLangState();
    if (!raw || typeof raw !== "object") return base;
    if (raw.feed_state && typeof raw.feed_state === "object") {
      base.feed_state = {
        ...base.feed_state,
        ...raw.feed_state,
        totals: {
          ...base.feed_state.totals,
          ...(raw.feed_state.totals || {}),
          by_action: { ...(raw.feed_state.totals?.by_action || {}) },
        },
        by_date: { ...(raw.feed_state.by_date || {}) },
        cards: { ...(raw.feed_state.cards || {}) },
      };
    }
    if (raw.study_state && typeof raw.study_state === "object") {
      base.study_state = {
        ...base.study_state,
        ...raw.study_state,
        cursor: { ...(raw.study_state.cursor || {}) },
        completed_steps: Array.isArray(raw.study_state.completed_steps)
          ? [...raw.study_state.completed_steps]
          : [],
        drill_srs: { ...(raw.study_state.drill_srs || {}) },
      };
    }
    if (raw.vocab_overrides && typeof raw.vocab_overrides === "object") {
      base.vocab_overrides = { ...raw.vocab_overrides };
    }
    if (raw.grammar_overrides && typeof raw.grammar_overrides === "object") {
      base.grammar_overrides = { ...raw.grammar_overrides };
    }
    if (raw.daily_log && typeof raw.daily_log === "object") {
      base.daily_log = {
        ...base.daily_log,
        ...raw.daily_log,
        totals: { ...base.daily_log.totals, ...(raw.daily_log.totals || {}) },
        by_date: { ...(raw.daily_log.by_date || {}) },
      };
    }
    if (raw.friction_log && typeof raw.friction_log === "object") {
      base.friction_log = {
        ...base.friction_log,
        ...raw.friction_log,
        totals: {
          ...base.friction_log.totals,
          ...(raw.friction_log.totals || {}),
          by_category: { ...(raw.friction_log.totals?.by_category || {}) },
        },
        by_grammar: { ...(raw.friction_log.by_grammar || {}) },
        by_word: { ...(raw.friction_log.by_word || {}) },
        recent_events: Array.isArray(raw.friction_log.recent_events)
          ? raw.friction_log.recent_events.slice(0, 60)
          : [],
      };
    }
    return base;
  }

  function normalizeState(raw) {
    const base = emptyState();
    if (!raw || typeof raw !== "object") return base;
    if (typeof raw.updated_at === "string") base.updated_at = raw.updated_at;
    if (typeof raw.device_id === "string" && raw.device_id) base.device_id = raw.device_id;
    if (raw.language && typeof raw.language === "object") {
      for (const [lang, lval] of Object.entries(raw.language)) {
        base.language[lang] = normalizeLangEntry(lval);
      }
    }
    if (raw.math && typeof raw.math === "object") {
      base.math = {
        drafts: raw.math.drafts && typeof raw.math.drafts === "object" ? { ...raw.math.drafts } : {},
        submissions: Array.isArray(raw.math.submissions) ? raw.math.submissions.slice(0, 50) : [],
      };
    }
    if (raw.prefs && typeof raw.prefs === "object") {
      base.prefs = { ...base.prefs, ...raw.prefs };
    }
    return base;
  }

  function getState() {
    const rawStr = readStorage(STORAGE_KEY);
    if (!rawStr) {
      const fresh = emptyState();
      writeStorage(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    try {
      return normalizeState(JSON.parse(rawStr));
    } catch (_) {
      return emptyState();
    }
  }

  const listeners = new Set();
  let syncTimer = null;
  let syncStatus = { state: "idle", message: "", last_sync_at: "" };

  function notify(source = "local") {
    const snapshot = getState();
    for (const fn of listeners) {
      try {
        fn(snapshot, source);
      } catch (_) {}
    }
    if (hasWindow()) {
      window.dispatchEvent(new CustomEvent("learning-sync:updated", { detail: { source, state: snapshot } }));
    }
  }

  function saveState(nextState, opts = {}) {
    const normalized = normalizeState(nextState);
    if (!opts.preserveUpdatedAt) {
      normalized.updated_at = nowIso();
    }
    writeStorage(STORAGE_KEY, JSON.stringify(normalized));
    notify(opts.source || "local");
    if (!opts.skipAutoPush) scheduleAutoPush();
    return normalized;
  }

  function update(mutatorFn, opts = {}) {
    const current = getState();
    const res = mutatorFn(current);
    const next = res && typeof res === "object" ? res : current;
    return saveState(next, opts);
  }

  function getLangState(lang) {
    const st = getState();
    return normalizeLangEntry(st.language[lang]);
  }

  function updateLangState(lang, mutatorFn, opts = {}) {
    return update((st) => {
      const entry = normalizeLangEntry(st.language[lang]);
      const ret = mutatorFn(entry, st);
      st.language[lang] = ret && typeof ret === "object" ? ret : entry;
      return st;
    }, opts);
  }

  function getMathState() {
    return getState().math;
  }

  function updateMathState(mutatorFn, opts = {}) {
    return update((st) => {
      const ret = mutatorFn(st.math, st);
      if (ret && typeof ret === "object") st.math = ret;
      return st;
    }, opts);
  }

  function parseTs(iso) {
    if (!iso || typeof iso !== "string") return 0;
    const t = Date.parse(iso);
    return Number.isFinite(t) ? t : 0;
  }

  function uniqueStrings(a, b) {
    const out = [];
    const seen = new Set();
    for (const arr of [a, b]) {
      if (!Array.isArray(arr)) continue;
      for (const item of arr) {
        if (typeof item === "string" && item && !seen.has(item)) {
          seen.add(item);
          out.push(item);
        }
      }
    }
    return out;
  }

  function mergeFeedCards(localCards = {}, remoteCards = {}) {
    const merged = {};
    const keys = new Set([...Object.keys(localCards), ...Object.keys(remoteCards)]);
    for (const cid of keys) {
      const a = localCards[cid];
      const b = remoteCards[cid];
      if (!a) {
        merged[cid] = clone(b);
        continue;
      }
      if (!b) {
        merged[cid] = clone(a);
        continue;
      }
      const aSeen = Number(a.seen_count || 0);
      const bSeen = Number(b.seen_count || 0);
      const aTs = parseTs(a.last_seen);
      const bTs = parseTs(b.last_seen);
      let primary = a;
      let secondary = b;
      if (bSeen > aSeen || (bSeen === aSeen && bTs > aTs)) {
        primary = b;
        secondary = a;
      }
      const out = clone(primary);
      out.seen_count = Math.max(aSeen, bSeen);
      out.pass_views = Math.max(Number(a.pass_views || 0), Number(b.pass_views || 0));
      out.review_count = Math.max(Number(a.review_count || 0), Number(b.review_count || 0));
      out.lapses = Math.max(Number(a.lapses || 0), Number(b.lapses || 0));
      out.context_cursor = Math.max(Number(a.context_cursor || 0), Number(b.context_cursor || 0));
      // For save flag, trust whichever record was saved/updated more recently
      const aSaveTs = parseTs(a.saved_updated_at || a.last_seen);
      const bSaveTs = parseTs(b.saved_updated_at || b.last_seen);
      out.saved = bSaveTs > aSaveTs ? Boolean(b.saved) : Boolean(aSaveTs >= bSaveTs ? a.saved : secondary.saved);
      if (a.saved_updated_at || b.saved_updated_at) {
        out.saved_updated_at = bSaveTs > aSaveTs ? b.saved_updated_at : a.saved_updated_at;
      }
      merged[cid] = out;
    }
    return merged;
  }

  function mergeDrillSrs(localMap = {}, remoteMap = {}) {
    const out = {};
    const keys = new Set([...Object.keys(localMap), ...Object.keys(remoteMap)]);
    for (const k of keys) {
      const a = localMap[k];
      const b = remoteMap[k];
      if (!a) out[k] = clone(b);
      else if (!b) out[k] = clone(a);
      else {
        const aAtt = Number(a.attempts || 0);
        const bAtt = Number(b.attempts || 0);
        const aTs = parseTs(a.last_reviewed_at);
        const bTs = parseTs(b.last_reviewed_at);
        out[k] = clone(bAtt > aAtt || (bAtt === aAtt && bTs > aTs) ? b : a);
      }
    }
    return out;
  }

  function mergeVocabOverrides(localV = {}, remoteV = {}) {
    const out = {};
    const statusRank = { new: 0, learning: 1, familiar: 2, known: 3 };
    const keys = new Set([...Object.keys(localV), ...Object.keys(remoteV)]);
    for (const k of keys) {
      const a = localV[k];
      const b = remoteV[k];
      if (!a) out[k] = clone(b);
      else if (!b) out[k] = clone(a);
      else {
        const newer = parseTs(b.updated_at || b.last_seen) > parseTs(a.updated_at || a.last_seen) ? b : a;
        const m = clone(newer);
        m.exposure_count = Math.max(Number(a.exposure_count || 0), Number(b.exposure_count || 0));
        m.passages_seen = uniqueStrings(a.passages_seen, b.passages_seen);
        m.meanings = uniqueStrings(a.meanings, b.meanings);
        const aRank = statusRank[a.status] ?? 0;
        const bRank = statusRank[b.status] ?? 0;
        if (parseTs(b.updated_at) === 0 && parseTs(a.updated_at) === 0) {
          m.status = bRank > aRank ? b.status : a.status;
        }
        out[k] = m;
      }
    }
    return out;
  }

  function mergeGrammarOverrides(localG = {}, remoteG = {}) {
    const out = {};
    const keys = new Set([...Object.keys(localG), ...Object.keys(remoteG)]);
    for (const k of keys) {
      const a = localG[k];
      const b = remoteG[k];
      if (!a) out[k] = clone(b);
      else if (!b) out[k] = clone(a);
      else {
        const newer = parseTs(b.last_seen) > parseTs(a.last_seen) ? b : a;
        const m = clone(newer);
        m.exposure_count = Math.max(Number(a.exposure_count || 0), Number(b.exposure_count || 0));
        m.variations_seen = uniqueStrings(a.variations_seen, b.variations_seen);
        m.passages_seen = uniqueStrings(a.passages_seen, b.passages_seen);
        out[k] = m;
      }
    }
    return out;
  }

  function mergeDailyLog(localD = {}, remoteD = {}) {
    const byDate = {};
    const days = new Set([...Object.keys(localD.by_date || {}), ...Object.keys(remoteD.by_date || {})]);
    let totalSent = 0;
    let totalPassages = 0;
    for (const d of [...days].sort()) {
      const a = localD.by_date?.[d] || {};
      const b = remoteD.by_date?.[d] || {};
      const evKeys = new Set();
      const events = [];
      for (const ev of [...(a.events || []), ...(b.events || [])]) {
        if (!ev || typeof ev !== "object") continue;
        const sig = `${ev.at || ""}|${ev.passage_id || ""}|${ev.mode || ""}`;
        if (!evKeys.has(sig)) {
          evKeys.add(sig);
          events.push(clone(ev));
        }
      }
      const sCount = Math.max(Number(a.sentences || 0), Number(b.sentences || 0));
      const pCount = Math.max(Number(a.passages_completed || 0), Number(b.passages_completed || 0), events.length);
      byDate[d] = {
        sentences: sCount,
        passages_completed: pCount,
        events,
      };
      totalSent += sCount;
      totalPassages += pCount;
    }
    return {
      schema_version: "1.0",
      totals: {
        sentences: Math.max(totalSent, Number(localD.totals?.sentences || 0), Number(remoteD.totals?.sentences || 0)),
        passages_completed: Math.max(
          totalPassages,
          Number(localD.totals?.passages_completed || 0),
          Number(remoteD.totals?.passages_completed || 0)
        ),
      },
      by_date: byDate,
    };
  }

  function mergeStates(localRaw, remoteRaw) {
    const local = normalizeState(localRaw);
    const remote = normalizeState(remoteRaw);
    const out = emptyState();
    out.device_id = local.device_id;
    out.updated_at =
      parseTs(remote.updated_at) > parseTs(local.updated_at) ? remote.updated_at : local.updated_at;

    const langs = new Set([...Object.keys(local.language), ...Object.keys(remote.language)]);
    for (const lang of langs) {
      const a = normalizeLangEntry(local.language[lang]);
      const b = normalizeLangEntry(remote.language[lang]);

      const mergedCards = mergeFeedCards(a.feed_state.cards, b.feed_state.cards);
      let viewsSum = 0;
      let reviewsSum = 0;
      for (const c of Object.values(mergedCards)) {
        viewsSum += Number(c.seen_count || 0);
        reviewsSum += Number(c.review_count || 0);
      }

      const byDateFeed = {};
      const feedDays = new Set([
        ...Object.keys(a.feed_state.by_date || {}),
        ...Object.keys(b.feed_state.by_date || {}),
      ]);
      for (const d of feedDays) {
        const fa = a.feed_state.by_date?.[d] || {};
        const fb = b.feed_state.by_date?.[d] || {};
        byDateFeed[d] = {
          views: Math.max(Number(fa.views || 0), Number(fb.views || 0)),
          reviews: Math.max(Number(fa.reviews || 0), Number(fb.reviews || 0)),
        };
      }

      const aStudyTs = parseTs(a.study_state.updated_at);
      const bStudyTs = parseTs(b.study_state.updated_at);
      const newerStudy = bStudyTs > aStudyTs ? b.study_state : a.study_state;

      out.language[lang] = {
        feed_state: {
          schema_version: "1.0",
          updated_at:
            parseTs(b.feed_state.updated_at) > parseTs(a.feed_state.updated_at)
              ? b.feed_state.updated_at
              : a.feed_state.updated_at,
          totals: {
            views: Math.max(viewsSum, Number(a.feed_state.totals?.views || 0), Number(b.feed_state.totals?.views || 0)),
            reviews: Math.max(
              reviewsSum,
              Number(a.feed_state.totals?.reviews || 0),
              Number(b.feed_state.totals?.reviews || 0)
            ),
            by_action: { ...(a.feed_state.totals?.by_action || {}), ...(b.feed_state.totals?.by_action || {}) },
          },
          by_date: byDateFeed,
          cards: mergedCards,
        },
        study_state: {
          schema_version: "1.0",
          updated_at: newerStudy.updated_at || "",
          cursor: clone(newerStudy.cursor || {}),
          completed_steps: uniqueStrings(a.study_state.completed_steps, b.study_state.completed_steps),
          drill_srs: mergeDrillSrs(a.study_state.drill_srs, b.study_state.drill_srs),
        },
        vocab_overrides: mergeVocabOverrides(a.vocab_overrides, b.vocab_overrides),
        grammar_overrides: mergeGrammarOverrides(a.grammar_overrides, b.grammar_overrides),
        daily_log: mergeDailyLog(a.daily_log, b.daily_log),
        friction_log:
          parseTs(b.friction_log.updated_at) > parseTs(a.friction_log.updated_at)
            ? clone(b.friction_log)
            : clone(a.friction_log),
      };
    }

    // Math merge
    const draftKeys = new Set([
      ...Object.keys(local.math.drafts || {}),
      ...Object.keys(remote.math.drafts || {}),
    ]);
    for (const sid of draftKeys) {
      const da = local.math.drafts?.[sid];
      const db = remote.math.drafts?.[sid];
      if (!da) out.math.drafts[sid] = clone(db);
      else if (!db) out.math.drafts[sid] = clone(da);
      else out.math.drafts[sid] = clone(parseTs(db.updated_at) > parseTs(da.updated_at) ? db : da);
    }

    const subByStamp = new Map();
    for (const sub of [...(local.math.submissions || []), ...(remote.math.submissions || [])]) {
      if (sub && sub.stamp && !subByStamp.has(sub.stamp)) {
        subByStamp.set(sub.stamp, clone(sub));
      }
    }
    out.math.submissions = [...subByStamp.values()]
      .sort((x, y) => String(y.submitted_at || "").localeCompare(String(x.submitted_at || "")))
      .slice(0, 50);

    out.prefs =
      parseTs(remote.updated_at) > parseTs(local.updated_at)
        ? { ...local.prefs, ...remote.prefs }
        : { ...remote.prefs, ...local.prefs };

    return out;
  }

  function stripLargeBlobsForRemote(stateObj) {
    const copy = clone(stateObj);
    if (copy?.math?.drafts && typeof copy.math.drafts === "object") {
      for (const draftEntry of Object.values(copy.math.drafts)) {
        const data = draftEntry?.data;
        if (!data || typeof data !== "object") continue;
        for (const itemState of Object.values(data)) {
          if (itemState && Array.isArray(itemState.photos)) {
            itemState.photos = itemState.photos.map((p) => {
              if (p && typeof p === "object" && typeof p.data_url === "string" && p.data_url.startsWith("data:")) {
                return { name: p.name || "photo", omitted_remote: true };
              }
              return p;
            });
          }
        }
      }
    }
    return copy;
  }

  function exportBackupJson() {
    const payload = {
      exported_at: nowIso(),
      app: "Learning Hub",
      state: getState(),
    };
    return JSON.stringify(payload, null, 2);
  }

  function downloadBackup() {
    if (!hasWindow()) return;
    const text = exportBackupJson();
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const day = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `learning-hub-progress-${day}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importBackupJson(input, mode = "merge") {
    const parsed = typeof input === "string" ? JSON.parse(input) : input;
    const incomingState =
      parsed && typeof parsed === "object" && parsed.state && typeof parsed.state === "object"
        ? parsed.state
        : parsed;
    if (!incomingState || typeof incomingState !== "object") {
      throw new Error("Invalid backup file format.");
    }
    if (mode === "replace") {
      return saveState(normalizeState(incomingState), { source: "import" });
    }
    const merged = mergeStates(getState(), incomingState);
    return saveState(merged, { source: "import" });
  }

  /* ---- Optional Private GitHub Gist Sync ---- */
  function getGistConfig() {
    const raw = readStorage(AUTH_KEY);
    if (!raw) return { token: "", gist_id: "", auto_sync: true, last_sync_at: "" };
    try {
      const cfg = JSON.parse(raw);
      return {
        token: String(cfg.token || ""),
        gist_id: String(cfg.gist_id || ""),
        auto_sync: cfg.auto_sync !== false,
        last_sync_at: String(cfg.last_sync_at || ""),
      };
    } catch (_) {
      return { token: "", gist_id: "", auto_sync: true, last_sync_at: "" };
    }
  }

  function saveGistConfig(patch) {
    const next = { ...getGistConfig(), ...(patch || {}) };
    writeStorage(AUTH_KEY, JSON.stringify(next));
    emitSyncStatus();
    return next;
  }

  function disconnectGist() {
    removeStorage(AUTH_KEY);
    syncStatus = { state: "idle", message: "", last_sync_at: "" };
    emitSyncStatus();
  }

  function getSyncStatus() {
    const cfg = getGistConfig();
    return {
      configured: Boolean(cfg.token && cfg.gist_id),
      gist_id: cfg.gist_id,
      auto_sync: cfg.auto_sync,
      last_sync_at: syncStatus.last_sync_at || cfg.last_sync_at || "",
      state: cfg.token && cfg.gist_id ? syncStatus.state : "local",
      message: syncStatus.message || "",
    };
  }

  function emitSyncStatus() {
    if (hasWindow()) {
      window.dispatchEvent(new CustomEvent("learning-sync:status", { detail: getSyncStatus() }));
    }
  }

  async function githubFetch(path, token, opts = {}) {
    const res = await fetch(`${GIST_API_BASE}${path}`, {
      method: opts.method || "GET",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        ...(opts.body ? { "Content-Type": "application/json" } : {}),
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || `GitHub API HTTP ${res.status}`);
    }
    return data;
  }

  async function connectGist(token, optionalGistId = "") {
    const cleanToken = String(token || "").trim();
    if (!cleanToken) throw new Error("Enter a GitHub Personal Access Token (gist scope).");

    syncStatus = { state: "syncing", message: "Connecting Gist...", last_sync_at: "" };
    emitSyncStatus();

    try {
      let gistId = String(optionalGistId || "").trim();
      if (!gistId) {
        const gists = await githubFetch("/gists?per_page=100", cleanToken);
        const match = Array.isArray(gists)
          ? gists.find((g) => g?.files && Object.prototype.hasOwnProperty.call(g.files, GIST_FILENAME))
          : null;
        if (match) {
          gistId = match.id;
        } else {
          const initialPayload = stripLargeBlobsForRemote(getState());
          const created = await githubFetch("/gists", cleanToken, {
            method: "POST",
            body: {
              description: "Learning Hub cross-device progress sync (private)",
              public: false,
              files: {
                [GIST_FILENAME]: {
                  content: JSON.stringify(initialPayload, null, 2),
                },
              },
            },
          });
          gistId = created.id;
        }
      }
      saveGistConfig({ token: cleanToken, gist_id: gistId, auto_sync: true });
      return await syncNow();
    } catch (err) {
      syncStatus = { state: "error", message: err.message, last_sync_at: "" };
      emitSyncStatus();
      throw err;
    }
  }

  async function syncNow() {
    const cfg = getGistConfig();
    if (!cfg.token || !cfg.gist_id) {
      throw new Error("GitHub Gist sync is not connected.");
    }
    syncStatus = { state: "syncing", message: "Syncing...", last_sync_at: cfg.last_sync_at };
    emitSyncStatus();

    try {
      const gist = await githubFetch(`/gists/${encodeURIComponent(cfg.gist_id)}`, cfg.token);
      const fileObj = gist?.files?.[GIST_FILENAME];
      let merged = getState();

      if (fileObj && typeof fileObj.content === "string" && fileObj.content.trim()) {
        try {
          const remoteState = JSON.parse(fileObj.content);
          merged = mergeStates(merged, remoteState);
        } catch (_) {
          // Keep local state if remote file was empty or malformed
        }
      }

      saveState(merged, { source: "gist", skipAutoPush: true, preserveUpdatedAt: true });

      const cleanRemote = stripLargeBlobsForRemote(merged);
      await githubFetch(`/gists/${encodeURIComponent(cfg.gist_id)}`, cfg.token, {
        method: "PATCH",
        body: {
          files: {
            [GIST_FILENAME]: {
              content: JSON.stringify(cleanRemote, null, 2),
            },
          },
        },
      });

      const syncedAt = nowIso();
      saveGistConfig({ last_sync_at: syncedAt });
      syncStatus = { state: "synced", message: "Synced cleanly", last_sync_at: syncedAt };
      emitSyncStatus();
      return { ok: true, synced_at: syncedAt, gist_id: cfg.gist_id };
    } catch (err) {
      syncStatus = { state: "error", message: err.message, last_sync_at: cfg.last_sync_at };
      emitSyncStatus();
      throw err;
    }
  }

  function scheduleAutoPush() {
    const cfg = getGistConfig();
    if (!cfg.token || !cfg.gist_id || !cfg.auto_sync || !hasWindow()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      syncNow().catch(() => {});
    }, 8000);
  }

  function resetAllLocalProgress() {
    const fresh = emptyState();
    saveState(fresh, { source: "reset", skipAutoPush: true });
    return fresh;
  }

  const apiObj = {
    STORAGE_KEY,
    GIST_FILENAME,
    emptyState,
    emptyLangState,
    normalizeState,
    getState,
    saveState,
    update,
    getLangState,
    updateLangState,
    getMathState,
    updateMathState,
    mergeStates,
    stripLargeBlobsForRemote,
    exportBackupJson,
    downloadBackup,
    importBackupJson,
    getGistConfig,
    saveGistConfig,
    disconnectGist,
    getSyncStatus,
    connectGist,
    syncNow,
    resetAllLocalProgress,
    subscribe(fn) {
      if (typeof fn === "function") listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = apiObj;
  }
  if (rootScope) {
    rootScope.LearningSync = apiObj;
  }
})(typeof window !== "undefined" ? window : globalThis);
