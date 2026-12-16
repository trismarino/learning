/* Static Transport & Client-Side Feed / SRS Engine for Language Studio */
(function (rootScope) {
  const jsonCache = new Map();
  const SRS_INTERVAL_DAYS = [1, 3, 7, 14, 30];

  function syncBridge() {
    return rootScope.LearningSync || null;
  }

  function resolveAssetUrl(url) {
    if (!url || typeof url !== "string") return url;
    if (/^(https?:|data:|blob:)/.test(url)) return url;
    if (url.startsWith("/")) return url.replace(/^\/+/, "");
    return url;
  }

  function todayIso(now = new Date()) {
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function isoSeconds(dt = new Date()) {
    return dt.toISOString().slice(0, 19);
  }

  async function loadJson(relUrl) {
    if (jsonCache.has(relUrl)) return jsonCache.get(relUrl);
    const res = await fetch(relUrl);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} loading ${relUrl}`);
    }
    const data = await res.json();
    jsonCache.set(relUrl, data);
    return data;
  }

  function formatInterval(hours) {
    const h = Number(hours || 0);
    if (h <= 0) return "Now";
    if (h < 1.0) return `${Math.max(1, Math.round(h * 60))}m`;
    if (h < 24.0) return `${Math.max(1, Math.round(h))}h`;
    const days = h / 24.0;
    if (days < 30.0) return `${Math.max(1, Math.round(days))}d`;
    return `${Math.max(1, Math.round(days / 30.0))}mo`;
  }

  function isCardDue(entry, nowMs) {
    if (!entry || Number(entry.seen_count || 0) <= 0) return false;
    if (!entry.due_at) return false;
    const dueMs = Date.parse(entry.due_at);
    return Number.isFinite(dueMs) && dueMs <= nowMs;
  }

  function defaultCardEntry(cardId, kind) {
    return {
      card_id: cardId,
      kind,
      seen_count: 0,
      pass_views: 0,
      review_count: 0,
      lapses: 0,
      streak: 0,
      ease: 2.5,
      interval_hours: 0.0,
      due_at: "",
      last_seen: "",
      last_action: "",
      saved: false,
      context_cursor: 0,
    };
  }

  function getMergedVocabWords(baseVocab, langState) {
    const baseWords = baseVocab?.words || {};
    const overrides = langState?.vocab_overrides || {};
    const merged = { ...baseWords };
    for (const [k, v] of Object.entries(overrides)) {
      merged[k] = { ...(baseWords[k] || {}), ...v };
    }
    return merged;
  }

  function getMergedGrammar(baseGrammar, langState) {
    const baseConcepts = Array.isArray(baseGrammar?.concepts) ? baseGrammar.concepts : [];
    const overrides = langState?.grammar_overrides || {};
    return {
      ...(baseGrammar || {}),
      concepts: baseConcepts.map((c) => (c?.id && overrides[c.id] ? { ...c, ...overrides[c.id] } : c)),
    };
  }

  function getMergedDaily(baseDaily, langState) {
    const localDaily = langState?.daily_log;
    if (syncBridge()?.getState) {
      // Combine baseDaily (snapshot at build time) + localDaily (browser additions)
      const byDate = {};
      const allDays = new Set([
        ...Object.keys(baseDaily?.by_date || {}),
        ...Object.keys(localDaily?.by_date || {}),
      ]);
      let totalSent = 0;
      let totalPass = 0;
      for (const d of [...allDays].sort()) {
        const a = baseDaily?.by_date?.[d] || {};
        const b = localDaily?.by_date?.[d] || {};
        const evKeys = new Set();
        const events = [];
        for (const ev of [...(a.events || []), ...(b.events || [])]) {
          if (!ev || typeof ev !== "object") continue;
          const sig = `${ev.timestamp || ev.at || ""}|${ev.passage_id || ""}|${ev.mode || ""}`;
          if (!evKeys.has(sig)) {
            evKeys.add(sig);
            events.push(ev);
          }
        }
        const s = Number(a.sentences || 0) + Number(b.sentences || 0);
        const p = Number(a.passages_completed || 0) + Number(b.passages_completed || 0);
        byDate[d] = { sentences: s, passages_completed: p, events };
        totalSent += s;
        totalPass += p;
      }
      return {
        totals: { sentences: totalSent, passages_completed: totalPass },
        by_date: byDate,
      };
    }
    return baseDaily || { totals: { sentences: 0, passages_completed: 0 }, by_date: {} };
  }

  function computeStats(lang, baseData, langState, now = new Date()) {
    const today = todayIso(now);
    const mergedDaily = getMergedDaily(baseData.dailyLog, langState);
    const byDate = mergedDaily.by_date || {};
    const todayEntry = byDate[today] || {};
    const totals = mergedDaily.totals || {};

    const words = getMergedVocabWords(baseData.vocab, langState);
    const wordCounts = { new: 0, learning: 0, familiar: 0, known: 0 };
    let trackedWords = 0;
    let struggledWords = 0;
    for (const w of Object.values(words)) {
      if (!w || typeof w !== "object") continue;
      trackedWords += 1;
      const st = w.status || "new";
      wordCounts[st] = (wordCounts[st] || 0) + 1;
      if (w.struggled) struggledWords += 1;
    }

    const grammar = getMergedGrammar(baseData.grammar, langState);
    const concepts = grammar.concepts || [];
    const grammarPracticed = concepts.filter(
      (c) => Number(c.exposure_count || 0) > 0 || (c.status && c.status !== "unseen")
    ).length;

    const history = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const dt = new Date(now.getTime() - offset * 86400000);
      const iso = todayIso(dt);
      history.push({ date: iso, sentences: Number(byDate[iso]?.sentences || 0) });
    }

    const feedCards = langState?.feed_state?.cards || {};
    const nowMs = now.getTime();
    let feedDue = 0;
    for (const entry of Object.values(feedCards)) {
      if (isCardDue(entry, nowMs)) feedDue += 1;
    }
    const feedViewsToday = Number(langState?.feed_state?.by_date?.[today]?.views || 0);
    const feedViewsTotal = Number(langState?.feed_state?.totals?.views || 0);

    return {
      language: lang,
      today,
      today_sentences: Number(todayEntry.sentences || 0),
      today_passages: Number(todayEntry.passages_completed || 0),
      total_sentences: Number(totals.sentences || 0),
      total_passages: Number(totals.passages_completed || 0),
      tracked_words: trackedWords,
      known_words: Number(wordCounts.known || 0),
      struggled_words: struggledWords,
      word_counts: wordCounts,
      grammar_total: concepts.length,
      grammar_practiced: grammarPracticed,
      completed_steps: Array.isArray(langState?.study_state?.completed_steps)
        ? langState.study_state.completed_steps.length
        : 0,
      drills_practiced: Object.keys(langState?.study_state?.drill_srs || {}).length,
      feed_due: feedDue,
      feed_views_today: feedViewsToday,
      feed_views_total: feedViewsTotal,
      history_7d: history,
    };
  }

  function matchesSidebar(card, { level, chapter, grammar_id, passage_id }) {
    if (level && level !== "all") {
      if (!Array.isArray(card.levels) || !card.levels.includes(level)) return false;
    }
    if (chapter && chapter !== "all") {
      const chNum = Number(chapter);
      if (!Number.isFinite(chNum) || !Array.isArray(card.chapters) || !card.chapters.includes(chNum)) {
        return false;
      }
    }
    if (grammar_id && grammar_id !== "all") {
      if (!Array.isArray(card.grammar_ids) || !card.grammar_ids.includes(grammar_id)) return false;
    }
    if (passage_id && passage_id !== "all") {
      if (!Array.isArray(card.passage_ids) || !card.passage_ids.includes(passage_id)) return false;
    }
    return true;
  }

  function freshPriorityScore(card, vocabWords) {
    let score = 0;
    if (card.kind === "word") {
      if (card.examples && card.examples.length > 0) score += 4;
      if (card.image_url || card.concept_slug) score += 3;
      const wState = vocabWords?.[card.lemma];
      const isStruggled = Boolean(wState?.struggled ?? card.struggled);
      const status = wState?.status || card.vocab_status || "new";
      if (isStruggled) score += 2;
      if ((card.examples || []).length >= 2) score += 1;
      if (card.grammar_ids && card.grammar_ids.length > 0) score += 1;
      if (status === "known") score -= 4;
    } else if (card.kind === "sentence") {
      if (card.spotlights && card.spotlights.length > 0) score += 3;
      if (card.diagrams && card.diagrams.length > 0) score += 1;
    } else if (card.kind === "contrast") {
      if (card.diagrams && card.diagrams.length > 0) score += 3;
    }
    return score;
  }

  function interleaveForYou(byKind, limit) {
    const pattern = [
      "sentence",
      "word",
      "sentence",
      "word",
      "contrast",
      "sentence",
      "word",
      "sentence",
      "word",
      "contrast",
      "sentence",
      "word",
    ];
    const cursors = { sentence: 0, word: 0, contrast: 0 };
    const picked = [];
    const lastTwo = [];

    const hasRemaining = () =>
      ["sentence", "word", "contrast"].some((k) => cursors[k] < (byKind[k]?.length || 0));

    let step = 0;
    while (picked.length < limit && hasRemaining()) {
      const pref = pattern[step % pattern.length];
      step += 1;
      let chosenKind = null;
      const avoid = lastTwo.length === 2 && lastTwo[0] === lastTwo[1] ? lastTwo[0] : null;

      if (cursors[pref] < (byKind[pref]?.length || 0) && pref !== avoid) {
        chosenKind = pref;
      } else {
        for (const cand of ["sentence", "word", "contrast"]) {
          if (cursors[cand] < (byKind[cand]?.length || 0) && cand !== avoid) {
            chosenKind = cand;
            break;
          }
        }
        if (!chosenKind) {
          for (const cand of ["sentence", "word", "contrast"]) {
            if (cursors[cand] < (byKind[cand]?.length || 0)) {
              chosenKind = cand;
              break;
            }
          }
        }
      }
      if (!chosenKind) break;
      picked.push(byKind[chosenKind][cursors[chosenKind]]);
      cursors[chosenKind] += 1;
      lastTwo.push(chosenKind);
      if (lastTwo.length > 2) lastTwo.shift();
    }
    return picked;
  }

  function decorateCard(card, entryRaw, vocabWords, scheduleBucket, nowMs) {
    const out = { ...card };
    const entry = entryRaw || defaultCardEntry(card.card_id, card.kind);
    const seen = Number(entry.seen_count || 0);
    const intervalH = Number(entry.interval_hours || 0);
    out.srs = {
      seen_count: seen,
      pass_views: Number(entry.pass_views || 0),
      review_count: Number(entry.review_count || 0),
      lapses: Number(entry.lapses || 0),
      streak: Number(entry.streak || 0),
      ease: Number(entry.ease || 2.5),
      interval_hours: intervalH,
      due_at: entry.due_at || "",
      last_seen: entry.last_seen || "",
      last_action: entry.last_action || "",
      saved: Boolean(entry.saved),
      is_due: isCardDue(entry, nowMs),
      schedule_bucket: scheduleBucket,
      next_interval_label: seen > 0 ? formatInterval(intervalH) : "New",
      context_cursor: Number(entry.context_cursor || 0),
    };
    if (card.kind === "word") {
      const exList = card.examples || [];
      const cur = Number(entry.context_cursor || 0);
      out.active_example_idx = exList.length > 0 ? cur % exList.length : 0;
      const wState = vocabWords[card.lemma] || {};
      out.word_status = wState.status || card.vocab_status || "new";
      out.vocab_status = out.word_status;
      out.vocab_exposure_count = Number(wState.exposure_count || 0);
    }
    return out;
  }

  function computeFeedBatch(catalogData, baseVocab, langState, params = {}, now = new Date(), rngFn = Math.random) {
    const filterMode = params.filter || "for_you";
    const level = params.level || "all";
    const chapter = params.chapter || "all";
    const grammar_id = params.grammar_id || "all";
    const passage_id = params.passage_id || "all";
    const limit = Math.max(1, Math.min(Number(params.limit || 12) || 12, 40));
    const excludeList = Array.isArray(params.exclude)
      ? params.exclude
      : String(params.exclude || "")
          .split(",")
          .filter(Boolean);
    const excludeSet = new Set(excludeList);

    const catalog = catalogData.cards || [];
    const cardsState = langState?.feed_state?.cards || {};
    const vocabWords = getMergedVocabWords(baseVocab, langState);
    const nowMs = now.getTime();

    const scoped = catalog.filter((c) => matchesSidebar(c, { level, chapter, grammar_id, passage_id }));
    const dueCount = scoped.filter((c) => isCardDue(cardsState[c.card_id], nowMs)).length;
    const savedCount = scoped.filter((c) => Boolean(cardsState[c.card_id]?.saved)).length;
    const unseenCount = scoped.filter((c) => Number(cardsState[c.card_id]?.seen_count || 0) === 0).length;

    let candidates;
    if (filterMode === "sentence" || filterMode === "word" || filterMode === "contrast") {
      candidates = scoped.filter((c) => c.kind === filterMode);
    } else if (filterMode === "due") {
      candidates = scoped.filter(
        (c) => isCardDue(cardsState[c.card_id], nowMs) || cardsState[c.card_id]?.last_action === "again"
      );
    } else if (filterMode === "saved") {
      candidates = scoped.filter((c) => Boolean(cardsState[c.card_id]?.saved));
    } else {
      candidates = scoped;
    }

    if ((filterMode === "due" || filterMode === "saved") && candidates.length === 0) {
      return {
        cards: [],
        word_states: {},
        concept_manifest: catalogData.concept_manifest || {},
        facets: catalogData.facets || {},
        meta: {
          filter: filterMode,
          scoped_total: scoped.length,
          due_count: dueCount,
          saved_count: savedCount,
          unseen_count: unseenCount,
          has_more: false,
        },
      };
    }

    const available = candidates.filter((c) => !excludeSet.has(c.card_id));
    if (available.length < Math.min(limit, candidates.length)) {
      const availIds = new Set(available.map((c) => c.card_id));
      const byCid = new Map(candidates.map((c) => [c.card_id, c]));
      for (const cid of excludeList) {
        if (byCid.has(cid) && !availIds.has(cid)) {
          available.push(byCid.get(cid));
          availIds.add(cid);
        }
      }
      if (available.length < Math.min(limit, candidates.length)) {
        for (const c of candidates) {
          if (!availIds.has(c.card_id)) {
            available.push(c);
            availIds.add(c.card_id);
          }
        }
      }
    }

    const dueBucket = [];
    const freshBucket = [];
    const earlyBucket = [];
    const jitter = new Map();
    for (const c of available) {
      jitter.set(c.card_id, rngFn());
      const st = cardsState[c.card_id];
      const seen = Number(st?.seen_count || 0);
      if (isCardDue(st, nowMs)) dueBucket.push([c, "due"]);
      else if (seen <= 0) freshBucket.push([c, "new"]);
      else earlyBucket.push([c, "early_review"]);
    }

    dueBucket.sort((a, b) => {
      const sa = cardsState[a[0].card_id] || {};
      const sb = cardsState[b[0].card_id] || {};
      if (Number(sb.lapses || 0) !== Number(sa.lapses || 0)) {
        return Number(sb.lapses || 0) - Number(sa.lapses || 0);
      }
      if (Boolean(sb.saved) !== Boolean(sa.saved)) {
        return Boolean(sb.saved) ? 1 : -1;
      }
      return String(sa.due_at || "").localeCompare(String(sb.due_at || ""));
    });

    freshBucket.sort((a, b) => {
      const pa = freshPriorityScore(a[0], vocabWords);
      const pb = freshPriorityScore(b[0], vocabWords);
      if (pb !== pa) return pb - pa;
      return (jitter.get(a[0].card_id) || 0) - (jitter.get(b[0].card_id) || 0);
    });

    earlyBucket.sort((a, b) => {
      const sa = cardsState[a[0].card_id] || {};
      const sb = cardsState[b[0].card_id] || {};
      const ia = Number(sa.interval_hours || 0);
      const ib = Number(sb.interval_hours || 0);
      if (ia !== ib) return ia - ib;
      return String(sa.last_seen || "").localeCompare(String(sb.last_seen || ""));
    });

    const combined = [...dueBucket, ...freshBucket, ...earlyBucket];
    let selectedPairs;
    if (filterMode === "for_you") {
      const byKind = { sentence: [], word: [], contrast: [] };
      for (const pair of combined) {
        if (!byKind[pair[0].kind]) byKind[pair[0].kind] = [];
        byKind[pair[0].kind].push(pair);
      }
      selectedPairs = interleaveForYou(byKind, limit);
    } else {
      selectedPairs = combined.slice(0, limit);
    }

    const decorated = selectedPairs.map(([card, bucket]) =>
      decorateCard(card, cardsState[card.card_id], vocabWords, bucket, nowMs)
    );

    const batchWordStates = {};
    const collectTokens = (toks) => {
      for (const tok of toks || []) {
        const lem = String(tok.lemma || tok.surface || "").trim();
        if (lem && !batchWordStates[lem]) {
          batchWordStates[lem] = vocabWords[lem] || { status: "new", exposure_count: 0 };
        }
      }
    };
    for (const card of decorated) {
      if (card.kind === "sentence") collectTokens(card.tokens);
      else if (card.kind === "word") {
        if (card.lemma) batchWordStates[card.lemma] = vocabWords[card.lemma] || { status: "new", exposure_count: 0 };
        for (const ex of card.examples || []) collectTokens(ex.tokens);
      } else if (card.kind === "contrast") {
        collectTokens(card.item_a?.tokens);
        collectTokens(card.item_b?.tokens);
      }
    }

    let hasMore = candidates.length > 0 && filterMode !== "due" && filterMode !== "saved";
    if (filterMode === "due" || filterMode === "saved") {
      hasMore = candidates.length > decorated.length && available.length > decorated.length;
    }

    return {
      cards: decorated,
      word_states: batchWordStates,
      concept_manifest: catalogData.concept_manifest || {},
      facets: catalogData.facets || {},
      meta: {
        filter: filterMode,
        scoped_total: scoped.length,
        due_count: dueCount,
        saved_count: savedCount,
        unseen_count: unseenCount,
        has_more: hasMore,
      },
    };
  }

  function applyFeedEvent(catalogData, baseData, langState, body, now = new Date()) {
    const VALID_ACTIONS = new Set(["view", "again", "good", "easy", "save"]);
    const cardId = String(body.card_id || "").trim();
    const action = String(body.action || "").trim().toLowerCase();
    const alreadyViewed = Boolean(body.already_viewed);

    if (!VALID_ACTIONS.has(action)) {
      throw new Error(`Invalid feed action '${action}'.`);
    }
    const card = (catalogData.cards || []).find((c) => c.card_id === cardId);
    if (!card) {
      throw new Error(`Feed card '${cardId}' not found.`);
    }

    const today = todayIso(now);
    const nowMs = now.getTime();
    const nowIsoStr = isoSeconds(now);

    const feedState = langState.feed_state;
    feedState.cards = feedState.cards || {};
    feedState.totals = feedState.totals || { views: 0, reviews: 0, by_action: {} };
    feedState.by_date = feedState.by_date || {};

    const entry = { ...(feedState.cards[cardId] || defaultCardEntry(cardId, card.kind)) };
    const dayFeed = feedState.by_date[today] || { views: 0, ratings: 0 };
    const countEncounter = action !== "save" && (action === "view" || !alreadyViewed);
    let requeueAfter = null;

    if (action === "save") {
      entry.saved = !Boolean(entry.saved);
      entry.saved_updated_at = nowIsoStr;
    } else if (action === "view") {
      entry.seen_count = Number(entry.seen_count || 0) + 1;
      entry.pass_views = Number(entry.pass_views || 0) + 1;
      entry.last_seen = nowIsoStr;
      entry.last_action = "view";
      const curIv = Number(entry.interval_hours || 0);
      const newIv = curIv <= 0 ? 4.0 : Math.min(Math.max(Math.round(curIv * 1.15 * 100) / 100, 4.0), 168.0);
      entry.interval_hours = newIv;
      entry.due_at = isoSeconds(new Date(nowMs + newIv * 3600000));
      if (card.kind === "word") entry.context_cursor = Number(entry.context_cursor || 0) + 1;
      feedState.totals.views = Number(feedState.totals.views || 0) + 1;
      dayFeed.views = Number(dayFeed.views || 0) + 1;
    } else {
      if (!alreadyViewed) {
        entry.seen_count = Number(entry.seen_count || 0) + 1;
        feedState.totals.views = Number(feedState.totals.views || 0) + 1;
        dayFeed.views = Number(dayFeed.views || 0) + 1;
        if (card.kind === "word") entry.context_cursor = Number(entry.context_cursor || 0) + 1;
      }
      entry.review_count = Number(entry.review_count || 0) + 1;
      entry.last_seen = nowIsoStr;
      entry.last_action = action;
      feedState.totals.reviews = Number(feedState.totals.reviews || 0) + 1;
      dayFeed.ratings = Number(dayFeed.ratings || 0) + 1;

      const ease = Number(entry.ease || 2.5);
      let streak = Number(entry.streak || 0);
      const curIv = Number(entry.interval_hours || 0);

      if (action === "again") {
        entry.lapses = Number(entry.lapses || 0) + 1;
        entry.streak = 0;
        entry.ease = Math.max(1.3, Math.round((ease - 0.2) * 100) / 100);
        entry.interval_hours = 0.05;
        entry.due_at = isoSeconds(new Date(nowMs + 3 * 60000));
        requeueAfter = 4;
      } else if (action === "good") {
        streak += 1;
        entry.streak = streak;
        entry.ease = Math.min(2.8, Math.round((ease + 0.05) * 100) / 100);
        let newIv;
        if (streak === 1) newIv = 24.0;
        else if (streak === 2) newIv = 72.0;
        else newIv = Math.min(Math.round(Math.max(72.0, curIv) * entry.ease * 10) / 10, 2160.0);
        entry.interval_hours = newIv;
        entry.due_at = isoSeconds(new Date(nowMs + newIv * 3600000));
      } else if (action === "easy") {
        streak += 1;
        entry.streak = streak;
        entry.ease = Math.min(3.0, Math.round((ease + 0.15) * 100) / 100);
        const newIv = Math.min(
          Math.max(336.0, Math.round(Math.max(curIv, 24.0) * entry.ease * 1.3 * 10) / 10),
          4320.0
        );
        entry.interval_hours = newIv;
        entry.due_at = isoSeconds(new Date(nowMs + newIv * 3600000));
      }
    }

    feedState.by_date[today] = dayFeed;
    feedState.cards[cardId] = entry;
    feedState.updated_at = nowIsoStr;

    // Cross-store sync: daily_log, vocab_overrides, grammar_overrides
    const baseWords = baseData.vocab?.words || {};
    langState.vocab_overrides = langState.vocab_overrides || {};
    langState.grammar_overrides = langState.grammar_overrides || {};
    langState.daily_log = langState.daily_log || { totals: { sentences: 0, passages_completed: 0 }, by_date: {} };
    langState.daily_log.totals = langState.daily_log.totals || { sentences: 0, passages_completed: 0 };
    langState.daily_log.by_date = langState.daily_log.by_date || {};

    let updatedWordEntry = null;
    const getWord = (lem, initDefaults = {}) => ({
      lemma: lem,
      reading: "",
      meanings: [],
      pos: "",
      concept_slug: "",
      status: "new",
      exposure_count: 0,
      passages_seen: [],
      last_seen: today,
      ...initDefaults,
      ...(baseWords[lem] || {}),
      ...(langState.vocab_overrides[lem] || {}),
    });

    if (card.kind === "sentence" && countEncounter) {
      langState.daily_log.totals.sentences = Number(langState.daily_log.totals.sentences || 0) + 1;
      const dEntry = langState.daily_log.by_date[today] || { sentences: 0, passages_completed: 0, events: [] };
      dEntry.sentences = Number(dEntry.sentences || 0) + 1;
      langState.daily_log.by_date[today] = dEntry;

      const seenToks = new Set();
      for (const tok of card.tokens || []) {
        const pos = String(tok.pos || "").toLowerCase();
        const lem = String(tok.lemma || tok.surface || "").trim();
        if (!lem || pos === "punct" || pos === "punctuation" || pos === "symbol" || seenToks.has(lem)) continue;
        seenToks.add(lem);
        const w = getWord(lem, {
          reading: String(tok.reading || ""),
          pos: String(tok.pos || ""),
          concept_slug: String(tok.concept_slug || ""),
        });
        w.exposure_count = Number(w.exposure_count || 0) + 1;
        const m = String(tok.core_meaning || tok.gloss || "").trim();
        w.meanings = Array.isArray(w.meanings) ? [...w.meanings] : [];
        if (m && !w.meanings.includes(m)) w.meanings.push(m);
        if (tok.concept_slug && !w.concept_slug) w.concept_slug = String(tok.concept_slug);
        if (tok.reading && !w.reading) w.reading = String(tok.reading);
        w.last_seen = today;
        w.updated_at = nowIsoStr;
        langState.vocab_overrides[lem] = w;
      }
    }

    if (card.kind === "word" && action !== "save") {
      const w = getWord(card.lemma, {
        reading: card.reading || "",
        meanings: Array.isArray(card.meanings) ? [...card.meanings] : [],
        pos: card.pos || "",
        concept_slug: card.concept_slug || "",
      });
      if (countEncounter) w.exposure_count = Number(w.exposure_count || 0) + 1;
      w.last_seen = today;
      w.updated_at = nowIsoStr;
      const curSt = w.status || "new";
      if (action === "again") w.status = "learning";
      else if (action === "good") {
        if (curSt === "new") w.status = "learning";
        else if (curSt === "learning" && Number(entry.streak || 0) >= 2) w.status = "familiar";
      } else if (action === "easy") {
        w.status = "known";
      }
      langState.vocab_overrides[card.lemma] = w;
      updatedWordEntry = w;
    }

    if ((action === "good" || action === "easy") && (card.kind === "sentence" || card.kind === "contrast")) {
      const baseConcepts = new Map((baseData.grammar?.concepts || []).map((c) => [c.id, c]));
      const touched = new Map();
      const addTouch = (gid, v) => {
        if (!gid || !baseConcepts.has(gid)) return;
        if (!touched.has(gid)) touched.set(gid, []);
        if (v) touched.get(gid).push(v);
      };
      if (card.kind === "sentence") {
        if (Array.isArray(card.spotlights) && card.spotlights.length > 0) {
          for (const sp of card.spotlights) addTouch(sp.grammar_id, sp.variation || "");
        } else {
          for (const gid of card.grammar_ids || []) addTouch(gid, "");
        }
      } else {
        addTouch(card.item_a?.grammar_id, card.item_a?.variation || "");
        addTouch(card.item_b?.grammar_id, card.item_b?.variation || "");
      }
      for (const [gid, varsList] of touched.entries()) {
        const curG = { ...(baseConcepts.get(gid) || {}), ...(langState.grammar_overrides[gid] || {}) };
        curG.exposure_count = Number(curG.exposure_count || 0) + 1;
        curG.last_practiced = today;
        curG.last_seen = nowIsoStr;
        const sv = Array.isArray(curG.variations_seen) ? [...curG.variations_seen] : [];
        for (const v of varsList) {
          if (v && !sv.includes(v)) sv.push(v);
        }
        curG.variations_seen = sv;
        if (!curG.status || curG.status === "unseen") curG.status = "learning";
        else if (curG.status === "learning" && curG.exposure_count >= 5) curG.status = "practicing";
        langState.grammar_overrides[gid] = curG;
      }
    }

    let dueTotal = 0;
    let savedTotal = 0;
    for (const c of Object.values(feedState.cards)) {
      if (isCardDue(c, nowMs)) dueTotal += 1;
      if (c.saved) savedTotal += 1;
    }

    return {
      ok: true,
      card_id: cardId,
      action,
      card_state: {
        ...entry,
        is_due: isCardDue(entry, nowMs),
        next_interval_label: formatInterval(entry.interval_hours),
      },
      word_state: updatedWordEntry,
      next_interval_label: formatInterval(entry.interval_hours),
      requeue_after: requeueAfter,
      feed_meta: {
        due_count: dueTotal,
        saved_count: savedTotal,
        total_views: Number(feedState.totals.views || 0),
        today_views: Number(dayFeed.views || 0),
      },
    };
  }

  async function loadLangBundle(lang) {
    const [passages, grammar, vocab, studyPath, labs, drills, dailyLog, feedCatalog] = await Promise.all([
      loadJson(`api/${lang}/passages.json`),
      loadJson(`api/${lang}/grammar.json`),
      loadJson(`api/${lang}/vocab.json`),
      loadJson(`api/${lang}/study-path.json`).catch(() => null),
      loadJson(`api/${lang}/labs.json`).catch(() => ({})),
      loadJson(`api/${lang}/drills.json`).catch(() => ({ drills: [] })),
      loadJson(`api/${lang}/daily-log.json`).catch(() => ({ totals: { sentences: 0, passages_completed: 0 }, by_date: {} })),
      loadJson(`api/${lang}/feed-catalog.json`).catch(() => ({ cards: [], facets: {}, concept_manifest: {} })),
    ]);
    return { passages, grammar, vocab, studyPath, labs, drills, dailyLog, feedCatalog };
  }

  async function handleRequest(url, opts = {}) {
    const parsed = new URL(url, typeof window !== "undefined" ? window.location.href : "http://localhost/");
    const reqPath = parsed.pathname.replace(/^.*?\/api\//, "/api/");
    const method = String(opts.method || "GET").toUpperCase();
    const parts = reqPath.replace(/^\/+/, "").split("/").map(decodeURIComponent);

    if (parts[0] !== "api") throw new Error(`Invalid API path: ${reqPath}`);

    if (method === "GET" && parts.length === 2 && parts[1] === "languages") {
      return loadJson("api/languages.json");
    }

    if (parts.length < 3) {
      throw new Error(`Unknown endpoint: ${reqPath}`);
    }

    const lang = parts[1];
    const resource = parts[2];
    const bundle = await loadLangBundle(lang);
    const baseData = {
      vocab: bundle.vocab,
      grammar: bundle.grammar,
      dailyLog: bundle.dailyLog,
    };

    if (method === "GET") {
      const langState = syncBridge().getLangState(lang);

      if (resource === "passages" && parts.length === 3) {
        const mergedDaily = getMergedDaily(bundle.dailyLog, langState);
        const compMap = {};
        for (const dData of Object.values(mergedDaily.by_date || {})) {
          for (const ev of dData.events || []) {
            if (ev?.passage_id) compMap[ev.passage_id] = (compMap[ev.passage_id] || 0) + 1;
          }
        }
        return {
          language: lang,
          passages: (bundle.passages.passages || []).map((p) => ({
            ...p,
            completions: Number(compMap[p.id] || 0),
          })),
        };
      }

      if (resource === "passages" && parts.length === 4) {
        const pid = parts[3];
        const pData = await loadJson(`api/${lang}/passages/${encodeURIComponent(pid)}.json`);
        const mergedWords = getMergedVocabWords(bundle.vocab, langState);
        const wordStates = {};
        for (const sent of pData.passage?.sentences || []) {
          for (const tok of sent.tokens || []) {
            const lem = String(tok.lemma || tok.surface || "").trim();
            if (lem && !wordStates[lem]) {
              wordStates[lem] = mergedWords[lem] || { status: "new", exposure_count: 0 };
            }
          }
        }
        return {
          ...pData,
          word_states: wordStates,
          concept_manifest: bundle.vocab.concept_manifest || {},
        };
      }

      if (resource === "grammar" && parts.length === 3) {
        return getMergedGrammar(bundle.grammar, langState);
      }

      if (resource === "vocab" && parts.length === 3) {
        return {
          ...bundle.vocab,
          words: getMergedVocabWords(bundle.vocab, langState),
          concept_manifest: bundle.vocab.concept_manifest || {},
        };
      }

      if (resource === "stats" && parts.length === 3) {
        return computeStats(lang, baseData, langState);
      }

      if (resource === "study-path" && parts.length === 3) {
        const baseSp = bundle.studyPath || { study_path: { units: [] } };
        return {
          ok: true,
          language: lang,
          study_path: baseSp.study_path || baseSp,
          study_state: langState.study_state,
          stats: computeStats(lang, baseData, langState),
        };
      }

      if (resource === "labs" && parts.length === 4) {
        const gid = parts[3];
        const payload = bundle.labs?.[gid];
        if (!payload) throw new Error(`Grammar concept '${gid}' not found.`);
        return payload;
      }

      if (resource === "drills" && parts.length === 3) {
        const setF = (parsed.searchParams.get("set") || "").trim();
        const gramF = (parsed.searchParams.get("grammar") || "").trim();
        const mechF = (parsed.searchParams.get("mechanic") || "").trim();
        const mode = (parsed.searchParams.get("mode") || "").trim().toLowerCase();
        const allDrills = bundle.drills?.drills || [];
        const drillSrs = langState.study_state?.drill_srs || {};
        const cursor = langState.study_state?.cursor || {};
        let filtered = allDrills.filter((d) => {
          if (setF && d.set !== setF) return false;
          if (gramF && d.grammar_id !== gramF) return false;
          if (mechF && d.mechanic !== mechF) return false;
          return true;
        });
        if (mode === "review" && filtered.length > 0) {
          const nowMs = Date.now();
          const due = [];
          const other = [];
          filtered.forEach((d, idx) => {
            const srs = drillSrs[d.id];
            if (srs) {
              const dueMs = srs.due_at ? Date.parse(srs.due_at) : 0;
              const isDue = srs.last_result === false || Number(srs.streak || 0) === 0 || (dueMs && dueMs <= nowMs);
              if (isDue) due.push({ d, idx, srs, dueMs });
              else other.push({ d, idx, dueMs });
            } else {
              other.push({ d, idx, dueMs: 0 });
            }
          });
          if (due.length > 0) {
            due.sort((a, b) => (a.srs.last_result === false ? 0 : 1) - (b.srs.last_result === false ? 0 : 1) || a.dueMs - b.dueMs || a.idx - b.idx);
            filtered = due.map((x) => x.d);
          } else {
            other.sort((a, b) => a.dueMs - b.dueMs || a.idx - b.idx);
            filtered = other.map((x) => x.d);
          }
        }
        return {
          ok: true,
          language: lang,
          drills: filtered,
          total: filtered.length,
          drill_srs: drillSrs,
          cursor,
        };
      }

      if (resource === "next-brief" && parts.length === 3) {
        const stats = computeStats(lang, baseData, langState);
        const drillSrs = langState.study_state?.drill_srs || {};
        const weakDrills = Object.values(drillSrs).filter((s) => s && (s.last_result === false || Number(s.lapses || 0) > 0));
        const words = Object.values(getMergedVocabWords(bundle.vocab, langState));
        const struggledTop = words.filter((w) => w?.struggled).slice(0, 8).map((w) => `\`${w.lemma}\``).join(", ") || "None";
        const md = [
          `# Session Practice Brief — ${lang}`,
          "",
          `- **Completed Study Path Steps**: ${stats.completed_steps}`,
          `- **Feed Views Total / Due**: ${stats.feed_views_total} views · ${stats.feed_due} due`,
          `- **Known / Tracked Words**: ${stats.known_words} / ${stats.tracked_words} (${stats.struggled_words} struggled)`,
          `- **Weak / Missed Drills**: ${weakDrills.length}`,
          `- **Top Struggled Items**: ${struggledTop}`,
          "",
          "_Tip: Export JSON or connect GitHub Gist in the Hub bar to sync this progress across devices._",
        ].join("\n");
        return {
          ok: true,
          markdown: md,
          summary: {
            completed_steps: stats.completed_steps,
            telemetry_event_count: Number(langState.friction_log?.totals?.total_events || 0),
            weak_drills: weakDrills,
          },
        };
      }

      if (resource === "feed" && parts[3] === "batch") {
        const sp = parsed.searchParams;
        return computeFeedBatch(bundle.feedCatalog, bundle.vocab, langState, {
          filter: sp.get("filter") || "for_you",
          level: sp.get("level") || "all",
          chapter: sp.get("chapter") || "all",
          grammar_id: sp.get("grammar_id") || "all",
          passage_id: sp.get("passage_id") || "all",
          limit: sp.get("limit") || "12",
          exclude: sp.get("exclude") || "",
        });
      }
    }

    if (method === "POST") {
      const body = typeof opts.body === "string" ? JSON.parse(opts.body) : opts.body || {};

      if (resource === "feed" && parts[3] === "event") {
        let outResp = null;
        let latestStats = null;
        syncBridge().updateLangState(lang, (langState) => {
          outResp = applyFeedEvent(bundle.feedCatalog, baseData, langState, body);
          latestStats = computeStats(lang, baseData, langState);
        });
        return { ...outResp, stats: latestStats };
      }

      if (resource === "progress" && parts[3] === "word") {
        const lemma = String(body.lemma || "").trim();
        const status = String(body.status || "").trim();
        const VALID = new Set(["new", "learning", "familiar", "known"]);
        if (!lemma || !VALID.has(status)) throw new Error("Invalid word update payload.");
        const today = todayIso();
        let wordOut = null;
        let statsOut = null;
        syncBridge().updateLangState(lang, (langState) => {
          const cur = {
            lemma,
            reading: body.reading || "",
            meanings: [],
            pos: body.pos || "",
            concept_slug: body.concept_slug || "",
            exposure_count: 0,
            passages_seen: [],
            ...(bundle.vocab?.words?.[lemma] || {}),
            ...(langState.vocab_overrides?.[lemma] || {}),
          };
          cur.status = status;
          if (body.reading) cur.reading = body.reading;
          if (body.pos) cur.pos = body.pos;
          if (body.concept_slug) cur.concept_slug = body.concept_slug;
          cur.meanings = Array.isArray(cur.meanings) ? [...cur.meanings] : [];
          if (body.meaning && !cur.meanings.includes(body.meaning)) cur.meanings.push(body.meaning);
          cur.last_seen = today;
          cur.updated_at = isoSeconds();
          langState.vocab_overrides[lemma] = cur;
          wordOut = cur;
          statsOut = computeStats(lang, baseData, langState);
        });
        return { ok: true, word: wordOut, stats: statsOut };
      }

      if (resource === "progress" && parts[3] === "passage") {
        const pid = String(body.passage_id || "").trim();
        const mode = String(body.mode || "reading").trim().toLowerCase();
        const pData = await loadJson(`api/${lang}/passages/${encodeURIComponent(pid)}.json`);
        const sentences = pData.passage?.sentences || [];
        const sentCount = Number(body.sentences_count || sentences.length || 1);
        const today = todayIso();
        const nowIsoStr = isoSeconds();
        let wordsUpdated = 0;
        let statsOut = null;

        syncBridge().updateLangState(lang, (langState) => {
          langState.daily_log.totals.sentences = Number(langState.daily_log.totals.sentences || 0) + sentCount;
          langState.daily_log.totals.passages_completed = Number(langState.daily_log.totals.passages_completed || 0) + 1;
          const dEntry = langState.daily_log.by_date[today] || { sentences: 0, passages_completed: 0, events: [] };
          dEntry.sentences = Number(dEntry.sentences || 0) + sentCount;
          dEntry.passages_completed = Number(dEntry.passages_completed || 0) + 1;
          dEntry.events = Array.isArray(dEntry.events) ? dEntry.events : [];
          dEntry.events.push({ timestamp: nowIsoStr, passage_id: pid, mode, sentences: sentCount });
          langState.daily_log.by_date[today] = dEntry;

          const seenToks = new Set();
          for (const sent of sentences) {
            for (const tok of sent.tokens || []) {
              const pos = String(tok.pos || "").toLowerCase();
              const lem = String(tok.lemma || tok.surface || "").trim();
              if (!lem || pos === "punct" || pos === "punctuation" || pos === "symbol") continue;
              seenToks.add(lem);
              const w = {
                lemma: lem,
                reading: String(tok.reading || ""),
                meanings: [],
                pos: String(tok.pos || ""),
                concept_slug: String(tok.concept_slug || ""),
                status: "new",
                exposure_count: 0,
                passages_seen: [],
                ...(bundle.vocab?.words?.[lem] || {}),
                ...(langState.vocab_overrides?.[lem] || {}),
              };
              w.exposure_count = Number(w.exposure_count || 0) + 1;
              w.passages_seen = Array.isArray(w.passages_seen) ? [...w.passages_seen] : [];
              if (!w.passages_seen.includes(pid)) w.passages_seen.push(pid);
              w.meanings = Array.isArray(w.meanings) ? [...w.meanings] : [];
              const m = String(tok.core_meaning || tok.gloss || "").trim();
              if (m && !w.meanings.includes(m)) w.meanings.push(m);
              w.last_seen = today;
              w.updated_at = nowIsoStr;
              langState.vocab_overrides[lem] = w;
            }
          }
          wordsUpdated = seenToks.size;
          statsOut = computeStats(lang, baseData, langState);
        });
        return { ok: true, passage_id: pid, sentences_logged: sentCount, words_updated: wordsUpdated, stats: statsOut };
      }

      if (resource === "progress" && parts[3] === "step") {
        const stepId = String(body.step_id || "").trim();
        const completed = body.completed !== false;
        let outStudy = null;
        syncBridge().updateLangState(lang, (langState) => {
          const steps = new Set(langState.study_state.completed_steps || []);
          if (completed) steps.add(stepId);
          else steps.delete(stepId);
          langState.study_state.completed_steps = [...steps];
          if (body.next_cursor && typeof body.next_cursor === "object") {
            langState.study_state.cursor = { ...langState.study_state.cursor, ...body.next_cursor };
          }
          langState.study_state.updated_at = isoSeconds();
          outStudy = langState.study_state;
        });
        return { ok: true, study_state: outStudy };
      }

      if (resource === "progress" && parts[3] === "cursor") {
        let outStudy = null;
        syncBridge().updateLangState(lang, (langState) => {
          langState.study_state.cursor = { ...(langState.study_state.cursor || {}), ...(body || {}) };
          langState.study_state.updated_at = isoSeconds();
          outStudy = langState.study_state;
        });
        return { ok: true, study_state: outStudy };
      }

      if (resource === "progress" && parts[3] === "drill") {
        const drillId = String(body.drill_id || "").trim();
        const correct = Boolean(body.correct);
        let outSrs = null;
        let outStudy = null;
        syncBridge().updateLangState(lang, (langState) => {
          const map = langState.study_state.drill_srs || {};
          const prev = map[drillId] || {};
          const now = new Date();
          const nowIsoStr = isoSeconds(now);
          const attempts = Number(prev.attempts || 0) + 1;
          let lapses = Number(prev.lapses || 0);
          let streak;
          let intervalDays;
          let dueAt;
          if (correct) {
            streak = Number(prev.streak || 0) + 1;
            intervalDays = SRS_INTERVAL_DAYS[Math.min(streak - 1, SRS_INTERVAL_DAYS.length - 1)];
            dueAt = isoSeconds(new Date(now.getTime() + intervalDays * 86400000));
          } else {
            streak = 0;
            lapses += 1;
            intervalDays = 0;
            dueAt = nowIsoStr;
          }
          outSrs = {
            drill_id: drillId,
            streak,
            interval_days: intervalDays,
            due_at: dueAt,
            last_result: correct,
            last_reviewed_at: nowIsoStr,
            attempts,
            lapses,
          };
          if (body.grammar_id || prev.grammar_id) outSrs.grammar_id = body.grammar_id || prev.grammar_id;
          if (body.mechanic || prev.mechanic) outSrs.mechanic = body.mechanic || prev.mechanic;
          map[drillId] = outSrs;
          langState.study_state.drill_srs = map;
          if (typeof body.drill_idx === "number") {
            langState.study_state.cursor = { ...(langState.study_state.cursor || {}), drill_idx: body.drill_idx };
          }
          langState.study_state.updated_at = nowIsoStr;
          outStudy = langState.study_state;
        });
        return { ok: true, srs: outSrs, study_state: outStudy };
      }

      if (resource === "progress" && parts[3] === "telemetry") {
        const cat = String(body.category || "").trim();
        if (cat) {
          syncBridge().updateLangState(lang, (langState) => {
            const fl = langState.friction_log;
            fl.totals.total_events = Number(fl.totals.total_events || 0) + 1;
            fl.totals.by_category[cat] = Number(fl.totals.by_category[cat] || 0) + 1;
            fl.recent_events.unshift({ timestamp: isoSeconds(), category: cat, lemma: body.lemma, grammar_id: body.grammar_id });
            fl.recent_events = fl.recent_events.slice(0, 60);
            fl.updated_at = isoSeconds();
          });
        }
        return { ok: true };
      }
    }

    throw new Error(`Unknown static Studio route: ${method} ${reqPath}`);
  }

  const exported = {
    request: handleRequest,
    resolveAssetUrl,
    computeFeedBatch,
    applyFeedEvent,
    computeStats,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (rootScope) {
    rootScope.StaticStudioTransport = exported;
  }
})(typeof window !== "undefined" ? window : globalThis);
