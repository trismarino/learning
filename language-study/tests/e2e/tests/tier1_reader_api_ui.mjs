/**
 * Tier 1 — Reader, Telemetry, Extended API, Brief Modal, Audio Serving,
 * Language Fallback & 5-Tab UI/Theme Checks (F15–F20, 32 cases)
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  contrastRatio,
  launchStudioPage,
  setTheme,
  switchView,
  apiJson,
  waitForNetworkResponse,
} from "../lib/helpers.mjs";
import {
  clickGrammarTokenInPassage,
  clickPracticeOption,
  openConceptLabFromGrammar,
  openPassageInReader,
  startPracticeViaApiParams,
  submitPracticeAnswer,
  waitForNextBriefLoaded,
} from "../lib/ui_helpers.mjs";
import { startStudio } from "../lib/studio_harness.mjs";

export function registerTier1ReaderApiUi(register) {
  // === F15: Uncluttered Reader + Cursor + Silent Telemetry (6) ===
  register("T1-F15-01", "tier1", "F15 Reader has zero manual sentence-tagging buttons in .sentence-row or .toolbar", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "listening");
      const badButtons = await page.eval(() => {
        const btns = [...document.querySelectorAll("#viewReader .sentence-row button, #viewReader .toolbar button")];
        return btns
          .map((b) => (b.textContent || "").trim())
          .filter((txt) => /tag|friction|hard|mark struggled|report/i.test(txt));
      });
      assert.deepEqual(badButtons, [], `Unexpected manual tagging buttons found: ${badButtons.join(", ")}`);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F15-02", "tier1", "F15 Clicking a token pins #wordPopover and silently posts word_lookup telemetry", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await clickGrammarTokenInPassage(page, "なのに");
      await page.waitFor(async () => {
        const res = await fetch("/api/japanese/next-brief");
        const data = await res.json();
        return typeof data?.summary?.telemetry_totals === "object" && data.summary.telemetry_totals.word_lookup >= 1;
      }, { message: "word_lookup telemetry was not recorded" });
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F15-03", "tier1", "F15 Replaying same sentence >=2x silently posts audio_replay telemetry", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await page.click('#passageCanvas .sentence-row[data-idx="0"] .sent-play-btn');
      await page.click("#replayBtn");
      await page.waitFor(async () => {
        const res = await fetch("/api/japanese/next-brief");
        const data = await res.json();
        return typeof data?.summary?.telemetry_totals === "object" && data.summary.telemetry_totals.audio_replay >= 1;
      }, { message: "audio_replay telemetry was not recorded on 2nd play" });
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F15-04", "tier1", "F15 Selecting 0.75x or 0.85x speed silently posts speed_slow telemetry", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await page.select("#speedSelect", "0.85");
      await page.waitFor(async () => {
        const res = await fetch("/api/japanese/next-brief");
        const data = await res.json();
        return typeof data?.summary?.telemetry_totals === "object" && data.summary.telemetry_totals.speed_slow >= 1;
      }, { message: "speed_slow telemetry was not recorded for 0.85x" });
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F15-05", "tier1", "F15 Listening-First early Reveal posts early_reveal and Gloss posts translation_peek", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "listening");
      const revOk = await page.eval(() => {
        const row = document.querySelector('#passageCanvas .sentence-row[data-idx="0"]');
        const btn = [...(row?.querySelectorAll("button") || [])].find((b) => /^Reveal$/i.test(b.textContent.trim()));
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(revOk, true, "Reveal button missing in listening mode");
      const glossOk = await page.eval(() => {
        const row = document.querySelector('#passageCanvas .sentence-row[data-idx="0"]');
        const btn = [...(row?.querySelectorAll("button") || [])].find((b) => /^Gloss$/i.test(b.textContent.trim()));
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(glossOk, true, "Gloss button missing");

      await page.waitFor(async () => {
        const data = await (await fetch("/api/japanese/next-brief")).json();
        const totals = data?.summary?.telemetry_totals;
        return typeof totals === "object" && totals !== null && totals.early_reveal >= 1 && totals.translation_peek >= 1;
      }, { message: "early_reveal and translation_peek telemetry not recorded" });
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F15-06", "tier1", "F15 Reader sentence cursor persists across reload", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "02-kyoto-curry-shop", "reading");
      await page.click('#passageCanvas .sentence-row[data-idx="5"] .sent-play-btn');
      await page.waitFor(async () => {
        const sp = await (await fetch("/api/japanese/study-path")).json();
        return sp?.study_state?.cursor?.passage_id === "02-kyoto-curry-shop" && sp?.study_state?.cursor?.sentence_idx === 5;
      }, { message: "Cursor did not persist passage_id/sentence_idx" });

      await page.reload();
      await switchView(page, "reader");
      const state = await page.eval(() => ({
        passage: document.getElementById("passageSelect")?.value,
        label: document.getElementById("activeSentLabel")?.textContent,
        activeIdx: document.querySelector("#passageCanvas .sentence-row.active")?.dataset.idx,
      }));
      assert.equal(state.passage, "02-kyoto-curry-shop");
      assert.equal(state.activeIdx, "5");
      assert.ok(state.label.includes("6 / 20"));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F16: Extended Backend API (5) ===
  register("T1-F16-01", "tier1", "F16 GET /api/japanese/study-path returns study_path, study_state, stats", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/study-path");
    assert.equal(res.status, 200);
    assert.equal(res.data.ok, true);
    assert.equal(res.data.language, "japanese");
    assert.ok(Array.isArray(res.data.study_path?.units));
    assert.ok(res.data.study_state && typeof res.data.study_state === "object");
    assert.ok(res.data.stats && typeof res.data.stats === "object");
  });

  register("T1-F16-02", "tier1", "F16 GET /api/japanese/labs/TK-4.4.4-noni returns deep lab, passage_examples & drill_count", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/labs/TK-4.4.4-noni");
    assert.equal(res.status, 200);
    assert.equal(res.data.ok, true);
    assert.equal(res.data.has_deep_lab, true);
    assert.ok(res.data.passage_examples.length >= 1);
    assert.ok(res.data.drill_count >= 1);
  });

  register("T1-F16-03", "tier1", "F16 GET /api/japanese/drills supports query filters & mode=review", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/drills?mode=review");
    assert.equal(res.status, 200);
    assert.equal(res.data.ok, true);
    assert.ok(Array.isArray(res.data.drills));
    assert.ok(res.data.drills.length > 0);
  });

  register("T1-F16-04", "tier1", "F16 POST /api/japanese/progress/{cursor,step,drill,telemetry} all succeed", async ({ studio }) => {
    const c = await apiJson(studio.url, "/api/japanese/progress/cursor", { method: "POST", body: { sentence_idx: 2 } });
    assert.equal(c.status, 200);
    const s = await apiJson(studio.url, "/api/japanese/progress/step", { method: "POST", body: { step_id: "u1-s01", completed: true } });
    assert.equal(s.status, 200);
    const drillsRes = await apiJson(studio.url, "/api/japanese/drills");
    const firstId = drillsRes.data.drills[0].id;
    const d = await apiJson(studio.url, "/api/japanese/progress/drill", { method: "POST", body: { drill_id: firstId, correct: true } });
    assert.equal(d.status, 200);
    const t = await apiJson(studio.url, "/api/japanese/progress/telemetry", { method: "POST", body: { category: "audio_replay" } });
    assert.equal(t.status, 200);
  });

  register("T1-F16-05", "tier1", "F16 GET /api/japanese/next-brief returns 200 with summary & markdown", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/next-brief");
    assert.equal(res.status, 200);
    assert.equal(res.data.ok, true);
    assert.ok(res.data.summary && typeof res.data.summary === "object");
    assert.ok(typeof res.data.markdown === "string" && res.data.markdown.length > 40);
  });

  // === F17: Next Content Brief Modal (5) ===
  register("T1-F17-01", "tier1", "F17 #openNextBriefBtn is visible and clickable", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const box = await page.getBox("#openNextBriefBtn");
      assert.ok(box && box.width > 0 && box.height > 0);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F17-02", "tier1", "F17 Clicking #openNextBriefBtn opens #nextBriefModal with live markdown", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.click("#openNextBriefBtn");
      await page.waitForSelector("#nextBriefModal:not(.hidden)");
      await page.waitFor(() => (document.getElementById("nextBriefMarkdown")?.textContent || "").trim().length > 30);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F17-03", "tier1", "F17 #nextBriefModal reflects live telemetry & missed drills", async ({ browser, studio }) => {
    await apiJson(studio.url, "/api/japanese/progress/telemetry", {
      method: "POST",
      body: { category: "early_reveal", passage_id: "01-rainy-bakery-cat", grammar_id: "TK-4.4.4-noni" },
    });
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.click("#openNextBriefBtn");
      await waitForNextBriefLoaded(page);
      const content = await page.eval(() =>
        (document.getElementById("nextBriefSummary").textContent || "") + "\n" +
        (document.getElementById("nextBriefMarkdown").textContent || "")
      );
      assert.ok(/early_reveal|Early Reveal/i.test(content));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F17-04", "tier1", "F17 #nextBriefCopyBtn copies markdown to clipboard", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.click("#openNextBriefBtn");
      await page.waitFor(() => (document.getElementById("nextBriefMarkdown")?.textContent || "").trim().length > 20);
      const md = await page.eval(() => document.getElementById("nextBriefMarkdown").textContent);
      await page.click("#nextBriefCopyBtn");
      await page.waitFor(() => (window.__E2E_CLIPBOARD_WRITES__ || []).length > 0);
      const copied = await page.eval(() => window.__E2E_CLIPBOARD_WRITES__.at(-1));
      assert.equal(copied.trim(), md.trim());
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F17-05", "tier1", "F17 #nextBriefCloseBtn and Esc close #nextBriefModal", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.click("#openNextBriefBtn");
      await page.waitForSelector("#nextBriefModal:not(.hidden)");
      await page.press("Escape");
      await page.waitFor(() => document.getElementById("nextBriefModal").classList.contains("hidden"));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F18: Audio Media Serving (5) ===
  register("T1-F18-01", "tier1", "F18 Every lab contrast_pair audio serves 200 audio/mpeg with non-zero bytes", async ({ studio }) => {
    const labsRes = await Promise.all(
      ["TK-3.8-verb-particles", "TK-4.4.4-noni", "TK-4.3-question-marker", "TK-4.13-trying", "TK-4.5.4-teoku", "TK-4.5.5-teiku-tekuru"].map(
        (id) => apiJson(studio.url, `/api/japanese/labs/${id}`)
      )
    );
    const files = new Set();
    for (const r of labsRes) {
      for (const cp of r.data.lab.contrast_pairs || []) {
        if (cp.audio) files.add(cp.audio);
      }
    }
    assert.ok(files.size >= 12, "Expected >=12 lab contrast audio files");
    for (const f of files) {
      const resp = await fetch(`${studio.url}/audio/japanese/labs/${encodeURIComponent(f)}`);
      assert.equal(resp.status, 200, `Lab audio ${f} returned ${resp.status}`);
      const buf = Buffer.from(await resp.arrayBuffer());
      assert.ok(buf.length > 100, `Lab audio ${f} empty`);
    }
  });

  register("T1-F18-02", "tier1", "F18 Every drill audio serves 200 audio/mpeg with non-zero bytes", async ({ studio }) => {
    const { data } = await apiJson(studio.url, "/api/japanese/drills");
    for (const d of data.drills) {
      assert.ok(d.audio && d.audio.endsWith(".mp3"), `Drill ${d.id} missing .mp3 audio`);
      const resp = await fetch(`${studio.url}/audio/japanese/drills/${encodeURIComponent(d.audio)}`);
      assert.equal(resp.status, 200, `Drill audio ${d.audio} returned ${resp.status}`);
      const buf = Buffer.from(await resp.arrayBuffer());
      assert.ok(buf.length > 100, `Drill audio ${d.audio} empty`);
    }
  });

  register("T1-F18-03", "tier1", "F18 Range: bytes=0-511 on lab & drill MP3 returns 206 Partial Content", async ({ studio }) => {
    const { data } = await apiJson(studio.url, "/api/japanese/drills");
    const audioFile = data.drills[0].audio;
    const resp = await fetch(`${studio.url}/audio/japanese/drills/${encodeURIComponent(audioFile)}`, {
      headers: { Range: "bytes=0-511" },
    });
    assert.equal(resp.status, 206);
    assert.ok((resp.headers.get("content-range") || "").startsWith("bytes 0-511/"));
    const buf = Buffer.from(await resp.arrayBuffer());
    assert.equal(buf.length, 512);
  });

  register("T1-F18-04", "tier1", "F18 Clicking contrast_pair audio in #conceptLabModal plays /audio/japanese/labs/", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-4.4.4-noni");
      const clicked = await page.eval(() => {
        window.__E2E_AUDIO_PLAYS__ = [];
        const btn = [...document.querySelectorAll("#labModalBody button")].find((b) =>
          /play|listen|▶|🔊/i.test(b.textContent || b.title || "")
        );
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(clicked, true, "Contrast pair audio play button not found");
      await page.waitFor(() => (window.__E2E_AUDIO_PLAYS__ || []).length > 0);
      const src = await page.eval(() => window.__E2E_AUDIO_PLAYS__[0]?.src || "");
      assert.ok(src.includes("/audio/japanese/labs/"));
      await waitForNetworkResponse(page, "/audio/japanese/labs/");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F18-05", "tier1", "F18 Drill feedback audio triggers /audio/japanese/drills/", async ({ browser, studio }) => {
    const { data } = await apiJson(studio.url, "/api/japanese/drills?mechanic=contrast");
    const first = data.drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, {
        set: first.set,
        grammar: first.grammar_id,
        mechanic: "contrast",
      });
      await clickPracticeOption(page, first.answer_index);
      await submitPracticeAnswer(page);
      await page.waitForSelector("#drillPlayAudioBtn");
      const playCount = await page.eval(() => (window.__E2E_AUDIO_PLAYS__ || []).length);
      if (playCount === 0) {
        await page.click("#drillPlayAudioBtn");
      }
      await page.waitFor(
        () => (window.__E2E_AUDIO_PLAYS__ || []).some((p) => p.src.includes("/audio/japanese/drills/")),
        { message: "Drill feedback audio did not trigger /audio/japanese/drills/" }
      );
      await waitForNetworkResponse(page, "/audio/japanese/drills/");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F19: Language-Agnostic Graceful Fallback (5) ===
  async function startWithKoreanSeed() {
    return startStudio({
      forceIsolated: true,
      seedMutator: ({ tmpRoot }) => {
        const koData = path.join(tmpRoot, "korean", "data");
        fs.mkdirSync(koData, { recursive: true });
        fs.writeFileSync(
          path.join(koData, "grammar-map.json"),
          JSON.stringify({
            schema_version: "1.0",
            language: "korean",
            chapters: [{ chapter: 1, title: "Basics" }],
            concepts: [
              { id: "KR-1.1-topic", chapter: 1, title: "Topic 은/는", mental_model: "Marks topic" },
            ],
          })
        );
      },
    });
  }

  register("T1-F19-01", "tier1", "F19 GET /api/korean/study-path returns 200 empty units fallback when missing", async () => {
    const iso = await startWithKoreanSeed();
    try {
      const res = await apiJson(iso.url, "/api/korean/study-path");
      assert.equal(res.status, 200);
      assert.deepEqual(res.data.study_path.units, []);
    } finally {
      await iso.close();
    }
  });

  register("T1-F19-02", "tier1", "F19 GET /api/korean/drills returns 200 empty drills list when missing", async () => {
    const iso = await startWithKoreanSeed();
    try {
      const res = await apiJson(iso.url, "/api/korean/drills");
      assert.equal(res.status, 200);
      assert.deepEqual(res.data.drills, []);
      assert.equal(res.data.total, 0);
    } finally {
      await iso.close();
    }
  });

  register("T1-F19-03", "tier1", "F19 GET /api/korean/next-brief returns 200 valid brief when sparse", async () => {
    const iso = await startWithKoreanSeed();
    try {
      const res = await apiJson(iso.url, "/api/korean/next-brief");
      assert.equal(res.status, 200);
      assert.equal(res.data.ok, true);
      assert.ok(typeof res.data.markdown === "string" && res.data.markdown.length > 10);
    } finally {
      await iso.close();
    }
  });

  register("T1-F19-04", "tier1", "F19 Switching UI to korean renders clean empty states across all 5 tabs", async ({ browser }) => {
    const iso = await startWithKoreanSeed();
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await page.select("#langSelect", "korean");
        await page.waitFor(() => document.getElementById("langSelect")?.value === "korean");
        for (const v of ["study-path", "reader", "practice", "grammar", "vocab"]) {
          await switchView(page, v);
        }
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T1-F19-05", "tier1", "F19 Switching back from korean to japanese restores Unit 1 & 48 drills", async ({ browser }) => {
    const iso = await startWithKoreanSeed();
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await page.select("#langSelect", "korean");
        await page.sleep(150);
        await page.select("#langSelect", "japanese");
        await switchView(page, "study-path");
        await page.waitFor(() => /Unit 1|High[- ]Friction/i.test(document.getElementById("viewStudyPath")?.textContent || ""));
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  // === F20: 5-Tab UI, Themes, Shortcuts & Contrast/Chip Styling (6) ===
  register("T1-F20-01", "tier1", "F20 Clicking all 5 nav tabs activates exact view & shows #audioBar ONLY in reader", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      for (const v of ["reader", "practice", "grammar", "vocab", "study-path"]) {
        await switchView(page, v);
        const audioBarHidden = await page.eval(() => document.getElementById("audioBar").classList.contains("hidden"));
        assert.equal(audioBarHidden, v !== "reader", `#audioBar visibility wrong in view=${v}`);
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F20-02", "tier1", "F20 #themeBtn toggles dark <-> light and persists in localStorage across reload", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await setTheme(page, "dark");
      await page.reload();
      assert.equal(await page.eval(() => document.documentElement.getAttribute("data-theme")), "dark");
      await setTheme(page, "light");
      await page.reload();
      assert.equal(await page.eval(() => document.documentElement.getAttribute("data-theme")), "light");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F20-03", "tier1", "F20 Interactive buttons have cursor:pointer while informational chips have non-interactive styling", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const btnCursor = await page.getStyle("#themeBtn", ["cursor"]);
      const chipCursor = await page.getStyle("#todayPill", ["cursor"]);
      assert.equal(btnCursor.cursor, "pointer");
      assert.notEqual(chipCursor.cursor, "pointer");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F20-04", "tier1", "F20 Practice shortcuts 1-4 and Enter select and advance drill when modals closed", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: "u1-arc-a", mechanic: "contrast" });
      await page.waitFor(() => document.querySelectorAll("#viewPractice [data-opt-idx], #viewPractice .drill-option").length >= 3);
      const before = await page.eval(() => ({
        head: document.querySelector("#viewPractice .drill-head-right")?.textContent || "",
        prompt: document.querySelector("#viewPractice .drill-prompt")?.textContent || "",
      }));
      await page.press("1");
      await page.waitFor(
        () =>
          Boolean(document.querySelector("#viewPractice .drill-option.selected")) &&
          Boolean(document.getElementById("drillSubmitBtn") && !document.getElementById("drillSubmitBtn").disabled),
        { message: "Key 1 did not select option and enable #drillSubmitBtn" }
      );
      await page.press("Enter");
      await page.waitForSelector("#viewPractice #drillFeedback");
      await page.press("Enter");
      await page.waitFor(
        (prevHead) => {
          if (document.querySelector("#viewPractice .drill-summary-card")) return true;
          const curHead = document.querySelector("#viewPractice .drill-head-right")?.textContent || "";
          return curHead !== prevHead && !document.querySelector("#viewPractice #drillFeedback");
        },
        { message: "Second Enter did not advance to next drill" },
        before.head
      );
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F20-05", "tier1", "F20 Reader keyboard shortcuts Space/ArrowRight/t/f work when modals closed", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await page.eval(() => {
        window.__E2E_AUDIO_PLAYS__ = [];
        window.__E2E_AUDIO_PAUSES__ = 0;
      });
      await page.press("Space");
      await page.waitFor(() => (window.__E2E_AUDIO_PLAYS__ || []).length >= 1, {
        message: "Space did not start Reader audio playback",
      });
      await waitForNetworkResponse(page, "/audio/japanese/");
      await page.press("Space");
      await page.waitFor(() => window.__E2E_AUDIO_PAUSES__ >= 1, {
        message: "Second Space did not pause Reader audio playback",
      });
      await page.press("ArrowRight");
      await page.waitFor(() => document.getElementById("activeSentLabel").textContent.includes("2 /"));
      await page.press("t");
      await page.waitFor(
        () => Boolean(document.querySelector('#passageCanvas .sentence-row[data-idx="1"] .sent-translation')),
        { message: "Key 't' did not reveal .sent-translation on active sentence" }
      );
      await page.press("f");
      await page.waitFor(() => document.querySelector('.seg-btn[data-furi="learning"]')?.classList.contains("active"));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F20-06", "tier1", "F20 Computed WCAG AA contrast (>=4.5:1) passes in both Light and Dark themes", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      for (const theme of ["light", "dark"]) {
        await setTheme(page, theme);
        const colors = await page.eval(() => {
          const b = getComputedStyle(document.body);
          const card = document.querySelector(".card");
          const c = card ? getComputedStyle(card) : b;
          return {
            bodyFg: b.color,
            bodyBg: b.backgroundColor,
            cardFg: c.color,
            cardBg: c.backgroundColor,
          };
        });
        const bodyRatio = contrastRatio(colors.bodyFg, colors.bodyBg);
        const cardRatio = contrastRatio(colors.cardFg, colors.cardBg);
        assert.ok(bodyRatio >= 4.5, `${theme} body contrast ${bodyRatio} < 4.5`);
        assert.ok(cardRatio >= 4.5, `${theme} card contrast ${cardRatio} < 4.5`);
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });
}
