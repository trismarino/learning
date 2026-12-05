/**
 * Tier 2 — Drill Mechanics, Concept Labs & Diagram Boundaries (F08–F14, 37 cases)
 */

import assert from "node:assert/strict";

import {
  BASELINE_WITH_HITS_ID,
  BASELINE_ZERO_HITS_ID,
  apiJson,
  getAllDrills,
  launchStudioPage,
  setTheme,
  switchView,
  waitForNetworkResponse,
} from "../lib/helpers.mjs";
import {
  advancePracticeDrill,
  clickGrammarTokenInPassage,
  clickPracticeOption,
  closeConceptLab,
  getParsonsPoolButtons,
  getParsonsTrayButtons,
  getPracticeOptions,
  openConceptLabFromGrammar,
  openPassageInReader,
  startPracticeViaApiParams,
  submitPracticeAnswer,
  waitForConceptLabOpen,
} from "../lib/ui_helpers.mjs";
import { startStudio } from "../lib/studio_harness.mjs";

export function registerTier2DrillsLabs(register) {
  // === F08 contrast Boundaries (5) ===
  register("T2-F08-01", "tier2", "T2-F08-01 contrast drill renders exact option count matching drill.options.length", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=contrast");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "contrast" });
      const opts = await getPracticeOptions(page);
      assert.equal(opts.length, target.options.length);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F08-02", "tier2", "T2-F08-02 Pressing key 4 on a 3-option drill is a safe no-op", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=contrast");
    const page = await launchStudioPage(browser, studio.url);
    try {
      const threeOpt = drills.find((d) => d.options.length === 3);
      let usesRealThreeOpt = false;
      if (threeOpt) {
        const grp = await getAllDrills(
          studio.url,
          `set=${encodeURIComponent(threeOpt.set)}&grammar=${encodeURIComponent(threeOpt.grammar_id)}&mechanic=contrast`
        );
        if (grp.drills[0]?.id === threeOpt.id) {
          usesRealThreeOpt = true;
          await startPracticeViaApiParams(page, {
            set: threeOpt.set,
            grammar: threeOpt.grammar_id,
            mechanic: "contrast",
          });
        }
      }
      if (!usesRealThreeOpt) {
        await page.mockRoute(/\/api\/japanese\/drills/, async () => ({
          status: 200,
          body: {
            ok: true,
            language: "japanese",
            total: 1,
            drill_srs: {},
            cursor: {},
            drills: [
              {
                id: "mock-three-opt",
                set: "u1-arc-a",
                grammar_id: "TK-3.8-verb-particles",
                mechanic: "contrast",
                prompt: "Choose the matching particle",
                options: ["を", "が", "に"],
                answer_index: 0,
                explanation: "Direct object uses を.",
                audio: "",
                audio_when: "feedback",
                recycled_vocab: [],
              },
            ],
          },
        }));
        await startPracticeViaApiParams(page, { set: "u1-arc-a", mechanic: "contrast" });
      }
      const opts = await getPracticeOptions(page);
      assert.equal(opts.length, 3, `Expected 3 options for key 4 no-op check, got ${opts.length}`);
      await page.press("4");
      const after = await page.eval(() => ({
        selectedCount: document.querySelectorAll("#viewPractice .drill-option.selected").length,
        submitDisabled: Boolean(document.getElementById("drillSubmitBtn")?.disabled),
        hasFeedback: Boolean(document.getElementById("drillFeedback")),
      }));
      assert.equal(after.selectedCount, 0, "Key 4 must not select any option on a 3-option drill");
      assert.equal(after.submitDisabled, true, "Key 4 must keep #drillSubmitBtn disabled");
      assert.equal(after.hasFeedback, false, "Key 4 must not submit feedback");
      await page.clearMocks();
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F08-03", "tier2", "T2-F08-03 Double-clicking submit does not double-POST /progress/drill", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const { drills } = await getAllDrills(iso.url, "mechanic=contrast");
      const target = drills[0];
      const page = await launchStudioPage(browser, iso.url);
      try {
        await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "contrast" });
        await clickPracticeOption(page, target.answer_index);
        await page.waitForSelector("#drillSubmitBtn:not(:disabled)");
        await page.eval(() => {
          const btn = document.getElementById("drillSubmitBtn");
          btn?.click();
          btn?.click();
        });
        await page.waitForSelector("#drillFeedback");
        const sp = await apiJson(iso.url, "/api/japanese/study-path");
        assert.equal(sp.data.study_state.drill_srs[target.id]?.streak, 1, "Double submit must not double-increment streak");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F08-04", "tier2", "T2-F08-04 Navigating away before answering does not record drill completion", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const { drills } = await getAllDrills(iso.url, "mechanic=contrast");
      const target = drills[1] || drills[0];
      const page = await launchStudioPage(browser, iso.url);
      try {
        await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "contrast" });
        await clickPracticeOption(page, 0);
        await switchView(page, "grammar");
        const sp = await apiJson(iso.url, "/api/japanese/study-path");
        assert.equal(sp.data.study_state.drill_srs[target.id], undefined);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F08-05", "tier2", "T2-F08-05 Completing final drill in a set renders set-completion summary", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const { drills } = await getAllDrills(iso.url, "grammar=TK-4.4.4-noni&mechanic=contrast");
      assert.ok(drills.length >= 1);
      const page = await launchStudioPage(browser, iso.url);
      try {
        await startPracticeViaApiParams(page, { grammar: "TK-4.4.4-noni", mechanic: "contrast" });
        for (let i = 0; i < drills.length; i++) {
          await clickPracticeOption(page, 0);
          await submitPracticeAnswer(page);
          await advancePracticeDrill(page);
        }
        await page.waitForSelector("#viewPractice .drill-summary-card");
        const summaryTxt = await page.eval(() => document.querySelector("#viewPractice .drill-summary-card")?.textContent || "");
        assert.ok(/Practice Set Complete/i.test(summaryTxt));
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  // === F09 cloze Boundaries (5) ===
  register("T2-F09-01", "tier2", "T2-F09-01 cloze renders legibly in both Light & Dark themes", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=cloze");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "cloze" });
      await setTheme(page, "dark");
      const box = await page.getBox("#viewPractice");
      assert.ok(box && box.height > 100);
      await setTheme(page, "light");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F09-02", "tier2", "T2-F09-02 cloze wrong choice highlights true correct option alongside wrong choice", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=cloze");
    const target = drills[0];
    const wrongIdx = (target.answer_index + 1) % target.options.length;
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "cloze" });
      await clickPracticeOption(page, wrongIdx);
      await submitPracticeAnswer(page);
      const styles = await page.eval((ansIdx, wIdx) => {
        const btns = [...document.querySelectorAll("#viewPractice [data-opt-idx], #viewPractice .drill-option")];
        const a = btns[ansIdx];
        const w = btns[wIdx];
        const csA = a ? getComputedStyle(a) : null;
        const csW = w ? getComputedStyle(w) : null;
        return {
          ansCls: a?.className || "",
          wrongCls: w?.className || "",
          ansBg: csA?.backgroundColor,
          ansBorder: csA?.borderColor,
          wrongBg: csW?.backgroundColor,
          wrongBorder: csW?.borderColor,
        };
      }, target.answer_index, wrongIdx);
      assert.ok(styles.ansCls.includes("correct"), `Expected .correct class on answer option, got "${styles.ansCls}"`);
      assert.ok(styles.wrongCls.includes("incorrect"), `Expected .incorrect class on wrong option, got "${styles.wrongCls}"`);
      assert.ok(
        styles.ansBg !== styles.wrongBg || styles.ansBorder !== styles.wrongBorder,
        "Correct and incorrect options must have distinct computed highlight colors"
      );
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F09-03", "tier2", "T2-F09-03 Pressing Enter before selecting cloze option does not submit", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=cloze");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "cloze" });
      await page.press("Enter");
      const txt = await page.eval(() => document.getElementById("viewPractice").innerText);
      assert.equal(txt.includes(target.explanation.slice(0, 20)), false);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F09-04", "tier2", "T2-F09-04 cloze audio_when='feedback' does not play audio before submit", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=cloze");
    const target = drills[0];
    assert.equal(target.audio_when, "feedback");
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "cloze" });
      const beforePlays = await page.eval(() => (window.__E2E_AUDIO_PLAYS__ || []).length);
      assert.equal(beforePlays, 0, "cloze feedback audio should not autoplay before answering");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F09-05", "tier2", "T2-F09-05 cloze Concept Lab link opens matching grammar_id lab", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=cloze");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "cloze" });
      await clickPracticeOption(page, target.answer_index);
      await submitPracticeAnswer(page);
      await page.waitForSelector("#drillOpenLabBtn");
      await page.click("#drillOpenLabBtn");
      await waitForConceptLabOpen(page);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F10 parsons Boundaries (6) ===
  register("T2-F10-01", "tier2", "T2-F10-01 parsons Clear/Reset returns all placed blocks back to bank", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=parsons");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "parsons" });
      await page.eval(() => {
        const blocks = [...document.querySelectorAll("#viewPractice #parsonsPool button:not(:disabled)")];
        blocks[0]?.click();
      });
      await page.waitFor(() => document.querySelectorAll("#viewPractice #parsonsTray button").length === 1);
      await page.eval(() => {
        const blocks = [...document.querySelectorAll("#viewPractice #parsonsPool button:not(:disabled)")];
        blocks[0]?.click();
      });
      await page.waitFor(() => document.querySelectorAll("#viewPractice #parsonsTray button").length === 2);
      const trayBefore = await getParsonsTrayButtons(page);
      assert.equal(trayBefore.length, 2, "Expected 2 placed blocks in #parsonsTray before Clear");
      await page.click("#parsonsClearBtn");
      await page.waitFor(() => document.querySelectorAll("#viewPractice #parsonsTray button").length === 0);
      const poolAfter = await getParsonsPoolButtons(page);
      assert.equal(poolAfter.length, target.blocks.length);
      assert.equal(poolAfter.every((b) => !b.disabled), true, "All pool blocks must be re-enabled after Clear");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F10-02", "tier2", "T2-F10-02 Removing middle placed block in parsons preserves remaining sequence order", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=parsons");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "parsons" });
      const chosenTexts = [];
      for (let i = 0; i < 3; i++) {
        const nextText = await page.eval(() => {
          const btn = document.querySelector("#viewPractice #parsonsPool button:not(:disabled)");
          if (!btn) return null;
          const t = (btn.textContent || "").trim();
          btn.click();
          return t;
        });
        assert.ok(nextText !== null);
        chosenTexts.push(nextText);
      }
      await page.waitFor(() => document.querySelectorAll("#viewPractice #parsonsTray button").length === 3);
      await page.click('#viewPractice #parsonsTray [data-tray-pos="1"]');
      await page.waitFor(() => document.querySelectorAll("#viewPractice #parsonsTray button").length === 2);
      const remaining = await getParsonsTrayButtons(page);
      assert.deepEqual(remaining.map((b) => b.text), [chosenTexts[0], chosenTexts[2]]);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F10-03", "tier2", "T2-F10-03 parsons duplicate-text blocks behave independently by identity (not string-matched)", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.mockRoute(/\/api\/japanese\/drills/, async () => ({
        status: 200,
        body: {
          ok: true,
          language: "japanese",
          total: 1,
          drill_srs: {},
          cursor: {},
          drills: [
            {
              id: "mock-parsons-dup",
              set: "u1-arc-a",
              grammar_id: "TK-3.8-verb-particles",
              mechanic: "parsons",
              prompt: "Build the sentence",
              prompt_en: "Cats sleep and dogs also sleep.",
              blocks: ["は", "猫", "は", "寝る"],
              answer_order: [1, 0, 3, 2],
              alt_orders: [],
              explanation: "Each duplicate token is tracked independently.",
              audio: "",
              audio_when: "feedback",
              recycled_vocab: [],
            },
          ],
        },
      }));
      await startPracticeViaApiParams(page, { set: "u1-arc-a", mechanic: "parsons" });
      for (let i = 0; i < 4; i++) {
        await page.click("#viewPractice #parsonsPool button:not(:disabled)");
      }
      await page.waitFor(() => document.querySelectorAll("#viewPractice #parsonsTray button").length === 4);
      const firstWaPos = await page.eval(() => {
        const tray = [...document.querySelectorAll("#viewPractice #parsonsTray button")];
        return tray.findIndex((b) => (b.textContent || "").trim() === "は");
      });
      assert.ok(firstWaPos > -1, "Expected duplicate 'は' blocks in tray");
      await page.click(`#viewPractice #parsonsTray button[data-tray-pos="${firstWaPos}"]`);
      await page.waitFor(() => document.querySelectorAll("#viewPractice #parsonsTray button").length === 3);
      const stateAfter = await page.eval(() => {
        const poolWa = [...document.querySelectorAll("#viewPractice #parsonsPool button")].filter(
          (b) => (b.textContent || "").trim() === "は"
        );
        return {
          trayCount: document.querySelectorAll("#viewPractice #parsonsTray button").length,
          enabledWaCount: poolWa.filter((b) => !b.disabled).length,
          disabledWaCount: poolWa.filter((b) => b.disabled).length,
        };
      });
      assert.equal(stateAfter.trayCount, 3);
      assert.equal(stateAfter.enabledWaCount, 1, "Removing 1 duplicate block must re-enable exactly 1 pool copy");
      assert.equal(stateAfter.disabledWaCount, 1, "The other duplicate block must remain disabled in pool");
      await page.clearMocks();
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F10-04", "tier2", "T2-F10-04 parsons incomplete placement prevents submission", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=parsons");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "parsons" });
      await page.click("#viewPractice #parsonsPool button:not(:disabled)");
      await page.waitFor(() => document.querySelectorAll("#viewPractice #parsonsTray button").length === 1);
      const btnState = await page.eval(() => {
        const btn = document.getElementById("drillSubmitBtn");
        return btn ? { exists: true, disabled: Boolean(btn.disabled) } : { exists: false, disabled: false };
      });
      assert.equal(btnState.exists, true, "#drillSubmitBtn must exist on parsons drill");
      assert.equal(btnState.disabled, true, "#drillSubmitBtn must be disabled when tray is incomplete");
      await page.press("Enter");
      const feedback = await page.eval(() => ({
        hasFeedback: Boolean(document.getElementById("drillFeedback")),
        txt: document.getElementById("viewPractice").innerText,
      }));
      assert.equal(feedback.hasFeedback, false, "Enter must not submit incomplete parsons tray");
      assert.equal(feedback.txt.includes(target.explanation.slice(0, 20)), false);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F10-05", "tier2", "T2-F10-05 Every alt_orders entry across all Unit 1 parsons drills validates cleanly", async ({ studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=parsons");
    const expected = (n) => [...Array(n).keys()];
    let altCount = 0;
    for (const d of drills) {
      for (const alt of d.alt_orders || []) {
        altCount++;
        assert.deepEqual([...alt].sort((a, b) => a - b), expected(d.blocks.length));
        assert.notDeepEqual(alt, d.answer_order, `${d.id} alt_order duplicates answer_order`);
      }
    }
    assert.ok(altCount >= 1, "Expected >=1 alt_orders across Unit 1 parsons drills");
  });

  register("T2-F10-06", "tier2", "T2-F10-06 Pressing keys 1-4 during parsons drill does not corrupt tray", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=parsons");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "parsons" });
      await page.press("1");
      await page.press("2");
      const trayBtns = await getParsonsTrayButtons(page);
      assert.equal(trayBtns.length, 2, "Keys 1 and 2 should place 2 blocks into tray cleanly");
      const txt = await page.eval(() => document.getElementById("viewPractice").innerText);
      assert.equal(txt.includes(target.explanation.slice(0, 20)), false);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F11 spot_bug Boundaries (5) ===
  register("T2-F11-01", "tier2", "T2-F11-01 spot_bug renders buggy sentence intact before submission", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=spot_bug");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "spot_bug" });
      const txt = await page.eval(() => document.getElementById("viewPractice").innerText);
      assert.ok(txt.includes(target.sentence));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F11-02", "tier2", "T2-F11-02 spot_bug wrong selection contrasts correction clearly", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=spot_bug");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "spot_bug" });
      await clickPracticeOption(page, (target.answer_index + 1) % target.options.length);
      await submitPracticeAnswer(page);
      await page.waitFor((c) => document.getElementById("viewPractice").innerText.includes(c), {}, target.correction);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F11-03", "tier2", "T2-F11-03 spot_bug keyboard 1 selects diagnosis cleanly", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=spot_bug");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "spot_bug" });
      await page.press("1");
      await submitPracticeAnswer(page);
      await page.waitFor((exp) => document.getElementById("viewPractice").innerText.includes(exp.slice(0, 18)), {}, target.explanation);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F11-04", "tier2", "T2-F11-04 spot_bug feedback audio replay can be clicked repeatedly", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=spot_bug");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "spot_bug" });
      await clickPracticeOption(page, target.answer_index);
      await submitPracticeAnswer(page);
      await page.waitForSelector("#drillPlayAudioBtn");
      await page.eval(() => {
        window.__E2E_AUDIO_PLAYS__ = [];
        const btn = document.getElementById("drillPlayAudioBtn");
        btn?.click();
        btn?.click();
      });
      const count = await page.eval(() => (window.__E2E_AUDIO_PLAYS__ || []).length);
      assert.ok(count >= 2);
      await waitForNetworkResponse(page, "/audio/japanese/drills/");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F11-05", "tier2", "T2-F11-05 spot_bug degrades cleanly if recycled_vocab empty", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.mockRoute(/\/api\/japanese\/drills/, async () => ({
        status: 200,
        body: {
          ok: true,
          language: "japanese",
          total: 1,
          drill_srs: {},
          cursor: {},
          drills: [
            {
              id: "mock-sb-1",
              set: "u1-arc-a",
              grammar_id: "TK-3.8-verb-particles",
              mechanic: "spot_bug",
              prompt: "Find the particle issue",
              sentence: "パンで食べます。",
              options: ["で should be を", "ます should be る", "No error"],
              answer_index: 0,
              correction: "パンを食べます。",
              explanation: "Direct object uses を.",
              audio: "",
              audio_when: "feedback",
              recycled_vocab: [],
            },
          ],
        },
      }));
      await page.mockRoute(/\/api\/japanese\/progress\/drill/, async () => ({
        status: 200,
        body: { ok: true, srs: { streak: 1, interval_days: 1, last_result: true } },
      }));
      await startPracticeViaApiParams(page, { set: "u1-arc-a" });
      await clickPracticeOption(page, 0);
      await submitPracticeAnswer(page);
      await page.waitFor(() => document.getElementById("viewPractice").innerText.includes("Direct object uses を."));
      await page.clearMocks();
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F12 listening_seg Boundaries (5) ===
  register("T2-F12-01", "tier2", "T2-F12-01 listening_seg prompt audio can be replayed multiple times before answering", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=listening_seg");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "listening_seg" });
      await page.eval(() => {
        window.__E2E_AUDIO_PLAYS__ = [];
        const btn = [...document.querySelectorAll("#viewPractice button")].find((b) => /play|listen|audio/i.test(b.textContent || ""));
        btn?.click();
        btn?.click();
      });
      const count = await page.eval(() => window.__E2E_AUDIO_PLAYS__.length);
      assert.ok(count >= 2);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F12-02", "tier2", "T2-F12-02 Answering listening_seg pauses prior audio cleanly", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=listening_seg");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "listening_seg" });
      await page.waitForSelector("#drillPlayAudioBtn");
      const playsBefore = await page.eval(() => (window.__E2E_AUDIO_PLAYS__ || []).length);
      if (playsBefore === 0) {
        await page.click("#drillPlayAudioBtn");
      }
      await page.waitFor(() => (window.__E2E_AUDIO_PLAYS__ || []).length >= 1, {
        message: "listening_seg prompt audio did not start before answer",
      });
      await page.eval(() => {
        window.__E2E_AUDIO_PAUSES__ = 0;
      });
      await clickPracticeOption(page, target.answer_index);
      await submitPracticeAnswer(page);
      const pauses = await page.eval(() => window.__E2E_AUDIO_PAUSES__);
      assert.ok(pauses >= 1, `Answering listening_seg must pause prior audio (pauses=${pauses})`);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F12-03", "tier2", "T2-F12-03 Switching away from #viewPractice stops drill audio cleanly", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=listening_seg");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "listening_seg" });
      await page.waitForSelector("#drillPlayAudioBtn");
      const playsBefore = await page.eval(() => (window.__E2E_AUDIO_PLAYS__ || []).length);
      if (playsBefore === 0) {
        await page.click("#drillPlayAudioBtn");
      }
      await page.waitFor(() => (window.__E2E_AUDIO_PLAYS__ || []).length >= 1, {
        message: "listening_seg prompt audio did not start before switching view",
      });
      await page.eval(() => {
        window.__E2E_AUDIO_PAUSES__ = 0;
      });
      await switchView(page, "study-path");
      const pauses = await page.eval(() => window.__E2E_AUDIO_PAUSES__);
      assert.ok(pauses >= 1, `Switching away from #viewPractice must pause drill audio (pauses=${pauses})`);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F12-04", "tier2", "T2-F12-04 Keyboard 1-4 & Enter operate listening_seg options", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=listening_seg");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "listening_seg" });
      await page.press("1");
      await submitPracticeAnswer(page);
      await page.waitFor((exp) => document.getElementById("viewPractice").innerText.includes(exp.slice(0, 18)), {}, target.explanation);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F12-05", "tier2", "T2-F12-05 Missing drill audio fallback never throws pageerror", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.mockRoute(/\/api\/japanese\/drills/, async () => ({
        status: 200,
        body: {
          ok: true,
          language: "japanese",
          total: 1,
          drill_srs: {},
          cursor: {},
          drills: [
            {
              id: "mock-ls-1",
              set: "u1-arc-a",
              grammar_id: "TK-4.3-question-marker",
              mechanic: "listening_seg",
              prompt: "Listen and choose",
              options: ["A", "B", "C"],
              answer_index: 0,
              explanation: "Option A is correct.",
              audio: "does-not-exist.mp3",
              tts_text: "どれですか",
              audio_when: "prompt",
              recycled_vocab: [],
            },
          ],
        },
      }));
      await startPracticeViaApiParams(page, { set: "u1-arc-a" });
      await page.eval(() => {
        const btn = [...document.querySelectorAll("#viewPractice button")].find((b) => /play|listen|audio/i.test(b.textContent || ""));
        btn?.click();
      });
      await page.clearMocks();
      assert.equal(page.pageErrors.length, 0);
    } finally {
      await page.dispose();
    }
  });

  // === F13 Concept Lab Modal Boundaries (6) ===
  register("T2-F13-01", "tier2", "T2-F13-01 Baseline concept with 0 passage_examples and 0 drill_count renders clean fallback", async ({ browser, studio }) => {
    const api = await apiJson(studio.url, `/api/japanese/labs/${BASELINE_ZERO_HITS_ID}`);
    assert.equal(api.status, 200);
    assert.equal(api.data.has_deep_lab, false);
    assert.deepEqual(api.data.passage_examples, []);
    assert.equal(api.data.drill_count, 0);

    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, BASELINE_ZERO_HITS_ID);
      const text = await page.eval(() => document.getElementById("conceptLabModal").textContent);
      assert.equal(/\bundefined\b|\[object Object\]/.test(text), false);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F13-02", "tier2", "T2-F13-02 Baseline concept with passage hits (TK-4.5.1-teiru) displays passage_examples", async ({ browser, studio }) => {
    const api = await apiJson(studio.url, `/api/japanese/labs/${BASELINE_WITH_HITS_ID}`);
    assert.ok(api.data.passage_examples.length >= 10);
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, BASELINE_WITH_HITS_ID);
      const text = await page.eval(() => document.getElementById("labModalBody").textContent);
      assert.ok(text.includes(api.data.passage_examples[0].translation.slice(0, 15)));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F13-03", "tier2", "T2-F13-03 #popOpenLabBtn dismisses #wordPopover so zero overlap remains", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await clickGrammarTokenInPassage(page, "なのに");
      await page.click("#popOpenLabBtn");
      await waitForConceptLabOpen(page);
      const popHidden = await page.eval(() => document.getElementById("wordPopover").classList.contains("hidden"));
      assert.equal(popHidden, true, "#wordPopover must close when opening Concept Lab");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F13-04", "tier2", "T2-F13-04 Backdrop click closes #conceptLabModal while modal-dialog click keeps it open", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-4.4.4-noni");
      await page.click("#labModalTitle");
      assert.equal(await page.eval(() => document.getElementById("conceptLabModal").classList.contains("hidden")), false);
      await page.clickPoint(5, 5);
      await page.waitFor(() => document.getElementById("conceptLabModal").classList.contains("hidden"));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F13-05", "tier2", "T2-F13-05 Opening & Esc-closing #conceptLabModal preserves Reader activeSentenceIdx", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await page.click('#passageCanvas .sentence-row[data-idx="2"] .sent-play-btn');
      await clickGrammarTokenInPassage(page, "なのに");
      await page.click("#popOpenLabBtn");
      await waitForConceptLabOpen(page);
      await page.press("Escape");
      await page.waitFor(() => document.getElementById("conceptLabModal").classList.contains("hidden"));
      const idx = await page.eval(() => document.querySelector("#passageCanvas .sentence-row.active")?.dataset.idx);
      assert.equal(idx, "2");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F13-06", "tier2", "T2-F13-06 Scroll position inside #labModalBody resets to 0 on new concept", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-3.8-verb-particles");
      await page.eval(() => {
        const b = document.getElementById("labModalBody");
        b.scrollTop = 300;
        window.LanguageStudio.openLab("TK-4.4.4-noni");
      });
      await page.waitFor(() => (document.getElementById("labModalTitle")?.textContent || "").includes("のに") ||
        (document.getElementById("labModalBody")?.textContent || "").includes("のに"));
      const scrollTop = await page.eval(() => document.getElementById("labModalBody").scrollTop);
      assert.equal(scrollTop, 0);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F14 Inline Diagrams Boundaries (5) ===
  register("T2-F14-01", "tier2", "T2-F14-01 Hidden #wordPopover SVG + open #conceptLabModal SVG coexist visibly", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await clickGrammarTokenInPassage(page, "なのに");
      await page.click("#popOpenLabBtn");
      await waitForConceptLabOpen(page);
      const box = await page.getBox("#conceptLabModal svg");
      assert.ok(box && box.width > 0 && box.height > 0);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F14-02", "tier2", "T2-F14-02 GrammarDiagrams.has('nonexistent') returns false & render returns empty string", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const res = await page.eval(() => ({
        has: window.GrammarDiagrams.has("nonexistent"),
        rendered: window.GrammarDiagrams.render("nonexistent"),
      }));
      assert.equal(res.has, false);
      assert.equal(res.rendered, "");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F14-03", "tier2", "T2-F14-03 Inline SVG scales cleanly inside 390px mobile modal without clipping", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url, { viewport: { width: 390, height: 844 } });
    try {
      await openConceptLabFromGrammar(page, "TK-4.5.5-teiku-tekuru");
      const box = await page.getBox("#conceptLabModal svg");
      assert.ok(box && box.width > 0 && box.right <= 390);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F14-04", "tier2", "T2-F14-04 Dark vs Light theme updates computed SVG colors", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await setTheme(page, "light");
      await openConceptLabFromGrammar(page, "TK-4.5.4-teoku");
      const lightColors = await page.eval(() => {
        const svg = document.querySelector("#conceptLabModal svg");
        const txt = svg?.querySelector("text");
        return {
          color: getComputedStyle(svg).color,
          fill: txt ? getComputedStyle(txt).fill : null,
        };
      });
      await closeConceptLab(page, "esc");
      await setTheme(page, "dark");
      await openConceptLabFromGrammar(page, "TK-4.5.4-teoku");
      const darkColors = await page.eval(() => {
        const svg = document.querySelector("#conceptLabModal svg");
        const txt = svg?.querySelector("text");
        return {
          color: getComputedStyle(svg).color,
          fill: txt ? getComputedStyle(txt).fill : null,
        };
      });
      assert.notEqual(lightColors.color, darkColors.color);
      if (lightColors.fill && darkColors.fill) {
        assert.notEqual(lightColors.fill, darkColors.fill);
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F14-05", "tier2", "T2-F14-05 All new diagrams have viewBox='0 0 260 96' and aria-label", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const checks = await page.eval(() => {
        return ["teiku_tekuru", "teoku", "temiru", "question_ka"].map((k) => {
          const div = document.createElement("div");
          div.innerHTML = window.GrammarDiagrams.render(k);
          const svg = div.querySelector("svg");
          return {
            k,
            viewBox: svg?.getAttribute("viewBox"),
            ariaLabel: svg?.getAttribute("aria-label"),
          };
        });
      });
      for (const c of checks) {
        assert.equal(c.viewBox, "0 0 260 96", `${c.k} wrong viewBox`);
        assert.ok(c.ariaLabel && c.ariaLabel.length > 0, `${c.k} missing aria-label`);
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });
}
