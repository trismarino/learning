/**
 * Tier 4 — Real-World End-to-End Scenarios & Full Dark/Light Visual QA Sweep (T4-01..T4-05)
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  ALL_MECHANICS,
  BASELINE_ZERO_HITS_ID,
  apiJson,
  contrastRatio,
  getAllDrills,
  getAllSteps,
  launchStudioPage,
  setTheme,
  switchView,
} from "../lib/helpers.mjs";
import {
  clickGrammarTokenInPassage,
  clickPracticeOption,
  openConceptLabFromGrammar,
  openPassageInReader,
  placeParsonsBlocksByOrder,
  startPracticeViaApiParams,
  submitPracticeAnswer,
  waitForConceptLabOpen,
  waitForNextBriefLoaded,
  waitForStudyPathReady,
} from "../lib/ui_helpers.mjs";
import { startStudio } from "../lib/studio_harness.mjs";

export function registerTier4Scenarios(register) {
  register("T4-01", "tier4", "T4-01 Unit 1 Fresh Learner Onboarding, TK-3.8 Lab, Practice & Reload Persistence", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const { steps } = await getAllSteps(iso.url);
      assert.equal(steps.length, 13);
      const page = await launchStudioPage(browser, iso.url);
      try {
        await waitForStudyPathReady(page);
        // Open Arc 1A lab
        const labStep = steps.find((s) => s.type === "lab" && s.grammar_id === "TK-3.8-verb-particles");
        assert.ok(labStep);
        await page.eval((gid) => window.LanguageStudio.openLab(gid), labStep.grammar_id);
        await waitForConceptLabOpen(page);
        const svgBox = await page.getBox("#conceptLabModal svg");
        assert.ok(svgBox && svgBox.width > 0);
        // Practice This Concept
        await page.eval(() => {
          [...document.querySelectorAll("#conceptLabModal button")].find((b) => /practice this concept/i.test(b.textContent || ""))?.click();
        });
        await page.waitForSelector("#viewPractice:not(.hidden)");
        // Complete first step and verify reload resume
        await apiJson(iso.url, "/api/japanese/progress/step", {
          method: "POST",
          body: { step_id: steps[0].id, completed: true, next_cursor: { step_id: steps[1].id } },
        });
        await page.reload();
        await waitForStudyPathReady(page);
        const sp = await apiJson(iso.url, "/api/japanese/study-path");
        assert.ok(sp.data.study_state.completed_steps.includes(steps[0].id));
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T4-02", "tier4", "T4-02 Listening-First Reader, All 5 Silent Telemetry, #popOpenLabBtn & Mid-Passage Reload Resume", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await openPassageInReader(page, "01-rainy-bakery-cat", "listening");
        await page.select("#speedSelect", "0.85");
        await page.click('#passageCanvas .sentence-row[data-idx="0"] .sent-play-btn');
        await page.click("#replayBtn");
        await page.eval(() => {
          const clickRowBtn = (idx, label) => {
            const row = document.querySelector(`#passageCanvas .sentence-row[data-idx="${idx}"]`);
            [...(row?.querySelectorAll("button") || [])].find((b) => b.textContent.trim() === label)?.click();
          };
          clickRowBtn(0, "Reveal");
          clickRowBtn(0, "Gloss");
          clickRowBtn(2, "Reveal");
        });
        await clickGrammarTokenInPassage(page, "なのに");
        await page.click("#popOpenLabBtn");
        await waitForConceptLabOpen(page);
        await page.press("Escape");
        await page.click('#passageCanvas .sentence-row[data-idx="5"] .sent-play-btn');

        await page.waitFor(async () => {
          const [b, sp] = await Promise.all([
            fetch("/api/japanese/next-brief").then((r) => r.json()),
            fetch("/api/japanese/study-path").then((r) => r.json()),
          ]);
          const t = b.summary?.telemetry_totals;
          const c = sp?.study_state?.cursor;
          return (
            typeof t === "object" &&
            t !== null &&
            t.speed_slow >= 1 &&
            t.audio_replay >= 1 &&
            t.early_reveal >= 1 &&
            t.translation_peek >= 1 &&
            t.word_lookup >= 1 &&
            c?.passage_id === "01-rainy-bakery-cat" &&
            c?.sentence_idx === 5
          );
        }, { message: "All 5 telemetry categories or sentence_idx=5 cursor did not persist" });

        await page.reload();
        await switchView(page, "reader");
        await page.waitForSelector("#passageCanvas .sentence-row.active");
        const activeIdx = await page.eval(() => document.querySelector("#passageCanvas .sentence-row.active")?.dataset.idx);
        assert.equal(activeIdx, "5");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T4-03", "tier4", "T4-03 All 5 Drill Mechanics, Parsons alt_orders, Miss->Review Loop & Mid-Drill Reload Resume", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        for (const mech of ALL_MECHANICS) {
          const { drills } = await getAllDrills(iso.url, `mechanic=${mech}`);
          assert.ok(drills.length > 0);
          const d = drills[0];
          await startPracticeViaApiParams(page, { set: d.set, grammar: d.grammar_id, mechanic: mech });
          const inputs = await page.eval(() => document.querySelectorAll('#viewPractice input[type="text"], #viewPractice textarea').length);
          assert.equal(inputs, 0, `${mech} must have zero text inputs`);
        }

        // Verify Parsons alt_orders in UI + miss-to-review loop + mid-drill reload resume
        const allParsons = (await getAllDrills(iso.url, "mechanic=parsons")).drills;
        const parsons = allParsons.find((d) => (d.alt_orders || []).length > 0);
        assert.ok(parsons);
        const parsonsGroup = (
          await getAllDrills(
            iso.url,
            `set=${encodeURIComponent(parsons.set)}&grammar=${encodeURIComponent(parsons.grammar_id)}&mechanic=parsons`
          )
        ).drills;
        const parsonsIdx = parsonsGroup.findIndex((d) => d.id === parsons.id);
        assert.ok(parsonsIdx > -1);
        await startPracticeViaApiParams(page, { set: parsons.set, grammar: parsons.grammar_id, mechanic: "parsons" });
        for (let i = 0; i < parsonsIdx; i++) {
          await placeParsonsBlocksByOrder(page, parsonsGroup[i].blocks, parsonsGroup[i].answer_order);
          await submitPracticeAnswer(page, "button");
          await page.click("#drillNextBtn");
          await page.waitFor(() => !document.querySelector("#viewPractice #drillFeedback"));
        }
        await placeParsonsBlocksByOrder(page, parsons.blocks, parsons.alt_orders[0]);
        await submitPracticeAnswer(page, "button");
        assert.equal(await page.eval(() => Boolean(document.querySelector("#drillFeedback.is-correct"))), true);

        await apiJson(iso.url, "/api/japanese/progress/drill", { method: "POST", body: { drill_id: parsons.id, correct: false } });
        const rev = await getAllDrills(iso.url, "mode=review");
        assert.equal(rev.drills[0].id, parsons.id);

        const arcB = await getAllDrills(iso.url, "set=u1-arc-b");
        assert.ok(arcB.drills.length >= 4, "Expected >=4 drills in u1-arc-b for drill_idx=3 resume");
        await apiJson(iso.url, "/api/japanese/progress/cursor", { method: "POST", body: { drill_set: "u1-arc-b", drill_idx: 3 } });
        await page.reload();
        await switchView(page, "practice");
        await page.waitFor(() => {
          const v = document.getElementById("viewPractice");
          return Boolean(v && !/Loading/i.test(v.textContent || "") && v.querySelector(".drill-card"));
        }, { message: "Practice did not finish loading after reload" });
        const resumed = await page.eval(() => ({
          setVal: document.getElementById("practiceSetSelect")?.value || "",
          text: document.getElementById("viewPractice")?.textContent || "",
        }));
        assert.equal(resumed.setVal, "u1-arc-b");
        assert.ok(resumed.text.includes("Drill 4 / "), `Expected Drill 4 / in resumed practice, got: ${resumed.text.slice(0, 160)}`);
        assert.ok(resumed.text.includes(arcB.drills[3].prompt.slice(0, 15)), "Resumed drill prompt mismatch for drill_idx=3");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T4-04", "tier4", "T4-04 Grammar Map Deep vs Baseline, Vocab Bank & Next Content Brief Copy", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await switchView(page, "grammar");
        await page.select("#grammarStatusFilter", "friction");
        await openConceptLabFromGrammar(page, "TK-4.5.5-teiku-tekuru");
        await page.click("#labCloseBtn");
        await page.select("#grammarStatusFilter", "all");
        await openConceptLabFromGrammar(page, BASELINE_ZERO_HITS_ID);
        await page.click("#labCloseBtn");
        await switchView(page, "vocab");
        await page.waitFor(() => document.querySelectorAll("#vocabGrid .vocab-card").length > 0);
        await page.click("#openNextBriefBtn");
        await waitForNextBriefLoaded(page);
        const md = await page.eval(() => document.getElementById("nextBriefMarkdown").textContent);
        await page.click("#nextBriefCopyBtn");
        await page.waitFor(() => (window.__E2E_CLIPBOARD_WRITES__ || []).length > 0);
        assert.equal(await page.eval(() => window.__E2E_CLIPBOARD_WRITES__.at(-1)), md);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T4-05", "tier4", "T4-05 Full Dark & Light Theme PNG Visual QA Sweep + Korean Fallback Sanity", async ({ browser, screenshotsDir }) => {
    const iso = await startStudio({
      forceIsolated: true,
      seedMutator: ({ tmpRoot }) => {
        const koData = path.join(tmpRoot, "korean", "data");
        fs.mkdirSync(koData, { recursive: true });
        fs.writeFileSync(path.join(koData, "grammar-map.json"), JSON.stringify({ schema_version: "1.0", language: "korean", chapters: [], concepts: [] }));
      },
    });
    try {
      const page = await launchStudioPage(browser, iso.url, { viewport: { width: 1280, height: 800 } });
      try {
        const captured = [];
        for (const theme of ["light", "dark"]) {
          await setTheme(page, theme);
          const colors = await page.eval(() => ({
            fg: getComputedStyle(document.body).color,
            bg: getComputedStyle(document.body).backgroundColor,
          }));
          assert.ok(contrastRatio(colors.fg, colors.bg) >= 4.5, `${theme} contrast < 4.5`);

          await switchView(page, "study-path");
          await waitForStudyPathReady(page);
          captured.push((await page.screenshot(path.join(screenshotsDir, `t4-${theme}-study-path.png`), { fullPage: true })).path);

          await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
          await clickGrammarTokenInPassage(page, "なのに");
          captured.push((await page.screenshot(path.join(screenshotsDir, `t4-${theme}-reader-popover.png`))).path);

          await page.click("#popOpenLabBtn");
          await waitForConceptLabOpen(page);
          captured.push((await page.screenshot(path.join(screenshotsDir, `t4-${theme}-lab-deep.png`))).path);
          await page.press("Escape");

          await openConceptLabFromGrammar(page, BASELINE_ZERO_HITS_ID);
          captured.push((await page.screenshot(path.join(screenshotsDir, `t4-${theme}-lab-baseline.png`))).path);
          await page.press("Escape");

          await startPracticeViaApiParams(page, { mechanic: "parsons" });
          captured.push((await page.screenshot(path.join(screenshotsDir, `t4-${theme}-practice-parsons.png`))).path);

          await switchView(page, "grammar");
          captured.push((await page.screenshot(path.join(screenshotsDir, `t4-${theme}-grammar.png`))).path);

          await switchView(page, "vocab");
          captured.push((await page.screenshot(path.join(screenshotsDir, `t4-${theme}-vocab.png`))).path);

          await page.click("#openNextBriefBtn");
          await waitForNextBriefLoaded(page);
          captured.push((await page.screenshot(path.join(screenshotsDir, `t4-${theme}-next-brief.png`))).path);
          await page.press("Escape");
        }

        // Mobile 390x844 screenshot
        await page.setViewport(390, 844);
        await switchView(page, "study-path");
        assert.equal(await page.eval(() => document.documentElement.scrollWidth <= 390), true);
        captured.push((await page.screenshot(path.join(screenshotsDir, "t4-mobile-study-path.png"))).path);

        for (const p of captured) {
          assert.ok(fs.existsSync(p) && fs.statSync(p).size > 1000, `Missing/empty screenshot ${p}`);
        }

        // Korean fallback sanity
        await page.setViewport(1280, 800);
        await page.select("#langSelect", "korean");
        await page.sleep(150);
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
}
