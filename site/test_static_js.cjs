#!/usr/bin/env node
/* Unit tests for unified LearningSync cross-device merging & StaticStudioTransport Feed SM-2 engine */
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const sync = require(path.join(__dirname, "hub", "sync.js"));
const langApi = require(path.join(__dirname, "adapters", "language-static-api.js"));

// 1. Test LearningSync.mergeStates non-destructive cross-device merge
{
  const phone = sync.emptyState();
  phone.language.japanese = sync.emptyLangState();
  phone.language.japanese.feed_state.cards["sent:01:s01"] = {
    card_id: "sent:01:s01",
    kind: "sentence",
    seen_count: 3,
    last_seen: "2026-12-15T10:00:00",
    saved: true,
    saved_updated_at: "2026-12-15T10:00:00",
  };
  phone.language.japanese.study_state.completed_steps = ["step-01", "step-02"];
  phone.math.drafts["00-diagnostic"] = {
    updated_at: "2026-12-15T09:00:00Z",
    data: { q1: { response: { why: "old draft" }, photos: [{ name: "pic.png", data_url: "data:image/png;base64,AAA" }] } },
  };

  const laptop = sync.emptyState();
  laptop.language.japanese = sync.emptyLangState();
  laptop.language.japanese.feed_state.cards["sent:01:s01"] = {
    card_id: "sent:01:s01",
    kind: "sentence",
    seen_count: 1,
    last_seen: "2026-12-15T08:00:00",
    saved: false,
    saved_updated_at: "2026-12-15T08:00:00",
  };
  laptop.language.japanese.feed_state.cards["word:置く"] = {
    card_id: "word:置く",
    kind: "word",
    seen_count: 2,
    last_seen: "2026-12-15T11:00:00",
    saved: true,
    saved_updated_at: "2026-12-15T11:00:00",
  };
  laptop.language.japanese.study_state.completed_steps = ["step-02", "step-03"];
  laptop.math.drafts["00-diagnostic"] = {
    updated_at: "2026-12-15T12:00:00Z",
    data: { q1: { response: { why: "newer laptop draft" } } },
  };

  const merged = sync.mergeStates(phone, laptop);
  assert.strictEqual(merged.language.japanese.feed_state.cards["sent:01:s01"].seen_count, 3);
  assert.strictEqual(merged.language.japanese.feed_state.cards["sent:01:s01"].saved, true);
  assert.strictEqual(merged.language.japanese.feed_state.cards["word:置く"].seen_count, 2);
  assert.deepStrictEqual(
    merged.language.japanese.study_state.completed_steps.sort(),
    ["step-01", "step-02", "step-03"]
  );
  assert.strictEqual(
    merged.math.drafts["00-diagnostic"].data.q1.response.why,
    "newer laptop draft"
  );

  // Verify stripLargeBlobsForRemote removes inline base64 photo payloads
  const stripped = sync.stripLargeBlobsForRemote(phone);
  assert.strictEqual(
    stripped.math.drafts["00-diagnostic"].data.q1.photos[0].omitted_remote,
    true
  );
  assert.strictEqual(
    stripped.math.drafts["00-diagnostic"].data.q1.photos[0].data_url,
    undefined
  );
}

// 2. Test StaticStudioTransport Feed SM-2 & Kaishi prioritization against built dist/ JSON if present, or synthetic catalog
{
  assert.strictEqual(langApi.resolveAssetUrl("/audio/japanese/01/s01.mp3"), "audio/japanese/01/s01.mp3");
  assert.strictEqual(langApi.resolveAssetUrl("/media/concepts/rain.svg?v=3"), "media/concepts/rain.svg?v=3");
  assert.strictEqual(langApi.resolveAssetUrl("https://example.com/a.mp3"), "https://example.com/a.mp3");

  const fakeCatalog = {
    cards: [
      {
        card_id: "word:置く",
        kind: "word",
        lemma: "置く",
        reading: "おく",
        pos: "u-verb",
        meanings: ["to put"],
        concept_slug: "place",
        image_url: "/media/concepts/place.svg",
        examples: [{ passage_id: "p1", sentence_id: "s1", text: "本を置く。", tokens: [] }],
        struggled: true,
        vocab_status: "learning",
        levels: ["N5"],
        chapters: [3],
        grammar_ids: ["TK-3.8-verb-particles"],
        passage_ids: ["p1"],
      },
      {
        card_id: "word:朝",
        kind: "word",
        lemma: "朝",
        reading: "あさ",
        pos: "noun",
        meanings: ["morning"],
        examples: [],
        struggled: false,
        vocab_status: "known",
        levels: ["N5"],
        chapters: [],
        grammar_ids: [],
        passage_ids: [],
      },
      {
        card_id: "sent:p1:s1",
        kind: "sentence",
        passage_id: "p1",
        sentence_id: "s1",
        text: "本を置く。",
        tokens: [{ surface: "置く", lemma: "置く", pos: "u-verb", gloss: "put" }],
        spotlights: [{ grammar_id: "TK-3.8-verb-particles", variation: "を object" }],
        diagrams: [],
        levels: ["N5"],
        chapters: [3],
        grammar_ids: ["TK-3.8-verb-particles"],
        passage_ids: ["p1"],
      },
    ],
    facets: {},
    concept_manifest: { place: "place.svg" },
  };
  const baseVocab = {
    words: {
      "置く": {
        lemma: "置く",
        status: "learning",
        struggled: true,
        anki_ivl: 289,
        anki_lapses: 0,
        source: "Kaishi 1.5k",
      },
      "朝": { lemma: "朝", status: "known", struggled: false },
    },
  };
  const baseGrammar = {
    concepts: [{ id: "TK-3.8-verb-particles", status: "learning", exposure_count: 0, variations_seen: [] }],
  };
  const baseData = { vocab: baseVocab, grammar: baseGrammar, dailyLog: { totals: { sentences: 0 }, by_date: {} } };

  const langState = sync.emptyLangState();
  const t0 = new Date("2026-12-16T10:00:00.000Z");

  // Word batch should put struggled+contextual '置く' before bare known '朝'
  const wBatch = langApi.computeFeedBatch(fakeCatalog, baseVocab, langState, { filter: "word", limit: 10 }, t0);
  assert.strictEqual(wBatch.cards[0].card_id, "word:置く");

  // Dwell view -> seen_count = 1, 4h interval, anti-double-count on subsequent 'good'
  const r1 = langApi.applyFeedEvent(fakeCatalog, baseData, langState, { card_id: "word:置く", action: "view" }, t0);
  assert.strictEqual(r1.card_state.seen_count, 1);
  assert.strictEqual(r1.card_state.interval_hours, 4.0);

  const r2 = langApi.applyFeedEvent(
    fakeCatalog,
    baseData,
    langState,
    { card_id: "word:置く", action: "good", already_viewed: true },
    new Date(t0.getTime() + 5000)
  );
  assert.strictEqual(r2.card_state.seen_count, 1);
  assert.strictEqual(r2.card_state.streak, 1);
  assert.strictEqual(r2.card_state.interval_hours, 24.0);
  // Preserves Kaishi metadata fields in vocab_overrides
  assert.strictEqual(langState.vocab_overrides["置く"].anki_ivl, 289);
  assert.strictEqual(langState.vocab_overrides["置く"].struggled, true);

  // 'again' -> requeue_after=4 and 0.05h interval
  const r3 = langApi.applyFeedEvent(
    fakeCatalog,
    baseData,
    langState,
    { card_id: "sent:p1:s1", action: "again", already_viewed: false },
    t0
  );
  assert.strictEqual(r3.requeue_after, 4);
  assert.strictEqual(r3.card_state.lapses, 1);
  assert.strictEqual(langState.daily_log.totals.sentences, 1);
}

console.log("ALL_STATIC_JS_TESTS_PASSED");
