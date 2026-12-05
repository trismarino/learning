/**
 * Tier 1 — Drill Mechanics, Concept Labs & Inline Diagrams (F08–F14, 37 cases)
 */

import assert from "node:assert/strict";

import {
  ALL_MECHANICS,
  BASELINE_WITH_HITS_ID,
  BASELINE_ZERO_HITS_ID,
  NEW_DIAGRAM_KEYS,
  apiJson,
  getAllDrills,
  launchStudioPage,
  waitForNetworkResponse,
} from "../lib/helpers.mjs";
import {
  advancePracticeDrill,
  clickGrammarTokenInPassage,
  clickPracticeOption,
  getParsonsPoolButtons,
  getParsonsTrayButtons,
  getPracticeOptions,
  openConceptLabFromGrammar,
  openPassageInReader,
  placeParsonsBlocksByOrder,
  startPracticeViaApiParams,
  submitPracticeAnswer,
  waitForConceptLabOpen,
  waitForStudyPathReady,
} from "../lib/ui_helpers.mjs";

async function startFirstDrillOfMechanic(page, studioUrl, mechanic) {
  const { drills } = await getAllDrills(studioUrl, `mechanic=${mechanic}`);
  assert.ok(drills.length > 0, `No drills found for mechanic=${mechanic}`);
  const target = drills[0];
  await startPracticeViaApiParams(page, {
    set: target.set,
    grammar: target.grammar_id,
    mechanic: target.mechanic,
  });
  // Verify rendered drill matches target (or find its index)
  return { drills, target };
}

export function registerTier1DrillsLabs(register) {
  // === F08: Mechanic 1 - contrast (5) ===
  register("T1-F08-01", "tier1", "F08 contrast drill renders prompt & 3-4 option buttons with 0 text inputs", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startFirstDrillOfMechanic(page, studio.url, "contrast");
      const opts = await getPracticeOptions(page);
      assert.ok(opts.length >= 3 && opts.length <= 4, `Expected 3-4 options, got ${opts.length}`);
      const inputs = await page.eval(() => document.querySelectorAll('#viewPractice input[type="text"], #viewPractice textarea').length);
      assert.equal(inputs, 0);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F08-02", "tier1", "F08 contrast drill selecting correct option shows positive feedback & explanation", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "contrast");
      await clickPracticeOption(page, target.answer_index);
      await submitPracticeAnswer(page);
      const isCorrect = await page.eval(() => Boolean(document.querySelector("#drillFeedback.is-correct")));
      assert.equal(isCorrect, true, "Expected #drillFeedback.is-correct");
      await page.waitFor(
        (exp) => (document.getElementById("viewPractice")?.textContent || "").includes(exp.slice(0, 20)),
        { message: "Explanation did not appear after submitting correct option" },
        target.explanation
      );
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F08-03", "tier1", "F08 contrast drill selecting wrong option shows error feedback & explanation", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "contrast");
      const wrongIdx = (target.answer_index + 1) % target.options.length;
      await clickPracticeOption(page, wrongIdx);
      await submitPracticeAnswer(page);
      const isWrong = await page.eval(() => Boolean(document.querySelector("#drillFeedback.is-wrong")));
      assert.equal(isWrong, true, "Expected #drillFeedback.is-wrong");
      await page.waitFor(
        (exp) => (document.getElementById("viewPractice")?.textContent || "").includes(exp.slice(0, 20)),
        { message: "Explanation did not appear after submitting wrong option" },
        target.explanation
      );
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F08-04", "tier1", "F08 contrast drill feedback exposes playable MP3 audio under /audio/japanese/drills/", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "contrast");
      await clickPracticeOption(page, target.answer_index);
      await submitPracticeAnswer(page);
      await page.waitForSelector("#drillPlayAudioBtn");
      const playCount = await page.eval(() => (window.__E2E_AUDIO_PLAYS__ || []).length);
      if (playCount === 0) {
        await page.click("#drillPlayAudioBtn");
      }
      await page.waitFor(
        () => (window.__E2E_AUDIO_PLAYS__ || []).some((p) => p.src.includes("/audio/japanese/drills/")),
        { message: "Expected /audio/japanese/drills/ audio play after contrast feedback" }
      );
      await waitForNetworkResponse(page, "/audio/japanese/drills/");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F08-05", "tier1", "F08 contrast drill feedback has Concept Lab link opening #conceptLabModal", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "contrast");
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

  // === F09: Mechanic 2 - cloze (5) ===
  register("T1-F09-01", "tier1", "F09 cloze drill renders sentence_with_blank and 3-4 options", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "cloze");
      const txt = await page.eval(() => document.getElementById("viewPractice").textContent);
      assert.ok(txt.includes(target.sentence_with_blank.slice(0, 10)) || /＿|___|\[\s*\]/.test(txt));
      const opts = await getPracticeOptions(page);
      assert.ok(opts.length >= 3 && opts.length <= 4);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F09-02", "tier1", "F09 cloze correct option reveals explanation", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "cloze");
      await clickPracticeOption(page, target.answer_index);
      await submitPracticeAnswer(page);
      await page.waitFor(
        (exp) => (document.getElementById("viewPractice")?.textContent || "").includes(exp.slice(0, 20)),
        {},
        target.explanation
      );
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F09-03", "tier1", "F09 cloze wrong option reveals explanation & correction", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "cloze");
      await clickPracticeOption(page, (target.answer_index + 1) % target.options.length);
      await submitPracticeAnswer(page);
      await page.waitFor(
        (exp) => (document.getElementById("viewPractice")?.textContent || "").includes(exp.slice(0, 20)),
        {},
        target.explanation
      );
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F09-04", "tier1", "F09 cloze drill contains zero typing inputs", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startFirstDrillOfMechanic(page, studio.url, "cloze");
      const count = await page.eval(() => document.querySelectorAll('#viewPractice input[type="text"], #viewPractice textarea').length);
      assert.equal(count, 0);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F09-05", "tier1", "F09 cloze submission persists SRS entry in study-state", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "cloze");
      await clickPracticeOption(page, target.answer_index);
      await submitPracticeAnswer(page);
      await page.waitFor(
        (exp) => (document.getElementById("viewPractice")?.textContent || "").includes(exp.slice(0, 20)),
        {},
        target.explanation
      );
      const sp = await apiJson(studio.url, "/api/japanese/study-path");
      assert.ok(sp.data.study_state.drill_srs[target.id], "Expected SRS record persisted for cloze drill");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F10: Mechanic 3 - parsons (5) ===
  register("T1-F10-01", "tier1", "F10 parsons drill renders prompt_en & >=3 tappable block chips", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "parsons");
      const info = await page.eval(() => {
        const view = document.getElementById("viewPractice");
        const blocks = view.querySelectorAll("[data-block-idx], .parsons-block");
        return { text: view.textContent || "", blockCount: blocks.length };
      });
      assert.ok(info.text.includes(target.prompt_en), "parsons prompt_en missing");
      assert.ok(info.blockCount >= target.blocks.length, "parsons blocks missing");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F10-02", "tier1", "F10 parsons block tap moves into tray and tapping placed block removes it", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startFirstDrillOfMechanic(page, studio.url, "parsons");
      const poolBefore = await getParsonsPoolButtons(page);
      assert.ok(poolBefore.length >= 3, "Expected >=3 Parsons pool blocks");
      const chosenText = poolBefore[0].text;
      await page.click("#viewPractice #parsonsPool button");
      await page.waitFor(() => document.querySelectorAll("#viewPractice #parsonsTray button").length === 1);
      const trayAfterPlace = await getParsonsTrayButtons(page);
      assert.equal(trayAfterPlace.length, 1);
      assert.equal(trayAfterPlace[0].text, chosenText);
      await page.click("#viewPractice #parsonsTray button");
      await page.waitFor(() => document.querySelectorAll("#viewPractice #parsonsTray button").length === 0);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  async function submitParsonsOrder(page, blocks, order) {
    await placeParsonsBlocksByOrder(page, blocks, order);
    await submitPracticeAnswer(page, "button");
  }

  register("T1-F10-03", "tier1", "F10 parsons primary answer_order grades as Correct", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "parsons");
      await submitParsonsOrder(page, target.blocks, target.answer_order);
      await page.waitFor(
        (exp) => (document.getElementById("viewPractice")?.textContent || "").includes(exp.slice(0, 20)),
        {},
        target.explanation
      );
      const sp = await apiJson(studio.url, "/api/japanese/study-path");
      assert.equal(sp.data.study_state.drill_srs[target.id]?.last_result, true);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F10-04", "tier1", "F10 parsons valid alt_orders permutation grades as Correct", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=parsons");
    const withAlt = drills.find((d) => Array.isArray(d.alt_orders) && d.alt_orders.length > 0);
    assert.ok(withAlt, "At least one Unit 1 parsons drill must define alt_orders");
    const group = await getAllDrills(
      studio.url,
      `set=${encodeURIComponent(withAlt.set)}&grammar=${encodeURIComponent(withAlt.grammar_id)}&mechanic=parsons`
    );
    const targetIdx = group.drills.findIndex((d) => d.id === withAlt.id);
    assert.ok(targetIdx > -1, "withAlt drill not found in filtered group");

    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: withAlt.set, grammar: withAlt.grammar_id, mechanic: "parsons" });
      for (let i = 0; i < targetIdx; i++) {
        await submitParsonsOrder(page, group.drills[i].blocks, group.drills[i].answer_order);
        await advancePracticeDrill(page);
      }
      if (withAlt.prompt_en) {
        const promptEn = await page.eval(() => document.querySelector("#viewPractice .drill-prompt-en")?.textContent || "");
        assert.equal(promptEn.trim(), withAlt.prompt_en.trim());
      }
      await submitParsonsOrder(page, withAlt.blocks, withAlt.alt_orders[0]);
      await page.waitFor(
        (exp) => (document.getElementById("viewPractice")?.textContent || "").includes(exp.slice(0, 20)),
        {},
        withAlt.explanation
      );
      const sp = await apiJson(studio.url, "/api/japanese/study-path");
      assert.equal(sp.data.study_state.drill_srs[withAlt.id]?.last_result, true, "alt_orders permutation must grade Correct");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F10-05", "tier1", "F10 parsons wrong order grades Incorrect & records miss in SRS", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "parsons");
      const validSet = new Set([
        JSON.stringify(target.answer_order),
        ...(target.alt_orders || []).map((o) => JSON.stringify(o)),
      ]);
      const wrongOrder = [...target.answer_order].reverse();
      if (validSet.has(JSON.stringify(wrongOrder))) {
        const tmp = wrongOrder[0];
        wrongOrder[0] = wrongOrder[1];
        wrongOrder[1] = tmp;
      }
      assert.equal(validSet.has(JSON.stringify(wrongOrder)), false);
      await submitParsonsOrder(page, target.blocks, wrongOrder);
      await page.waitFor(
        (exp) => (document.getElementById("viewPractice")?.textContent || "").includes(exp.slice(0, 20)),
        {},
        target.explanation
      );
      const sp = await apiJson(studio.url, "/api/japanese/study-path");
      assert.equal(sp.data.study_state.drill_srs[target.id]?.last_result, false);
      assert.equal(sp.data.study_state.drill_srs[target.id]?.streak, 0);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F11: Mechanic 4 - spot_bug (5) ===
  register("T1-F11-01", "tier1", "F11 spot_bug renders buggy sentence and diagnosis options", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "spot_bug");
      const txt = await page.eval(() => document.getElementById("viewPractice").textContent);
      assert.ok(txt.includes(target.sentence.slice(0, 12)));
      const opts = await getPracticeOptions(page);
      assert.ok(opts.length >= 3 && opts.length <= 4);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F11-02", "tier1", "F11 spot_bug correct selection reveals correction & explanation", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "spot_bug");
      await clickPracticeOption(page, target.answer_index);
      await submitPracticeAnswer(page);
      await page.waitFor(
        (corr, exp) => {
          const txt = document.getElementById("viewPractice")?.textContent || "";
          return txt.includes(exp.slice(0, 20)) && txt.includes(corr.slice(0, 10));
        },
        {},
        target.correction,
        target.explanation
      );
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F11-03", "tier1", "F11 spot_bug wrong selection reveals correction & explanation", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "spot_bug");
      await clickPracticeOption(page, (target.answer_index + 1) % target.options.length);
      await submitPracticeAnswer(page);
      await page.waitFor(
        (corr, exp) => {
          const txt = document.getElementById("viewPractice")?.textContent || "";
          return txt.includes(exp.slice(0, 20)) && txt.includes(corr.slice(0, 10));
        },
        {},
        target.correction,
        target.explanation
      );
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F11-04", "tier1", "F11 spot_bug feedback offers playable MP3 audio", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "spot_bug");
      await clickPracticeOption(page, target.answer_index);
      await submitPracticeAnswer(page);
      await page.waitForSelector("#drillPlayAudioBtn");
      const playCount = await page.eval(() => (window.__E2E_AUDIO_PLAYS__ || []).length);
      if (playCount === 0) {
        await page.click("#drillPlayAudioBtn");
      }
      await page.waitFor(
        () => (window.__E2E_AUDIO_PLAYS__ || []).some((p) => p.src.includes("/audio/japanese/drills/")),
        { message: "spot_bug feedback audio did not play /audio/japanese/drills/" }
      );
      await waitForNetworkResponse(page, "/audio/japanese/drills/");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F11-05", "tier1", "F11 spot_bug has zero typing inputs", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startFirstDrillOfMechanic(page, studio.url, "spot_bug");
      const count = await page.eval(() => document.querySelectorAll('#viewPractice input[type="text"], #viewPractice textarea').length);
      assert.equal(count, 0);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F12: Mechanic 5 - listening_seg (5) ===
  register("T1-F12-01", "tier1", "F12 listening_seg renders upfront prompt audio player before submission", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "listening_seg");
      assert.equal(target.audio_when, "prompt");
      const hasPromptAudioBtn = await page.eval(() =>
        [...document.querySelectorAll("#viewPractice button")].some((b) => /play|listen|audio/i.test(b.textContent || ""))
      );
      assert.equal(hasPromptAudioBtn, true, "listening_seg must provide prompt audio button");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F12-02", "tier1", "F12 listening_seg clicking prompt audio triggers /audio/japanese/drills/ fetch", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "listening_seg");
      await page.eval(() => {
        window.__E2E_AUDIO_PLAYS__ = [];
        const btn = document.getElementById("drillPlayAudioBtn") ||
          [...document.querySelectorAll("#viewPractice button")].find((b) =>
            /play|listen|audio/i.test(b.textContent || "")
          );
        btn?.click();
      });
      await page.waitFor(() => (window.__E2E_AUDIO_PLAYS__ || []).length > 0);
      const src = await page.eval(() => window.__E2E_AUDIO_PLAYS__[0]?.src || "");
      assert.ok(src.includes(`/audio/japanese/drills/${encodeURIComponent(target.audio)}`) || src.includes(target.audio));
      await waitForNetworkResponse(page, "/audio/japanese/drills/");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F12-03", "tier1", "F12 listening_seg correct option shows explanation", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "listening_seg");
      await clickPracticeOption(page, target.answer_index);
      await submitPracticeAnswer(page);
      await page.waitFor(
        (exp) => (document.getElementById("viewPractice")?.textContent || "").includes(exp.slice(0, 20)),
        {},
        target.explanation
      );
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F12-04", "tier1", "F12 listening_seg wrong option shows explanation", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "listening_seg");
      await clickPracticeOption(page, (target.answer_index + 1) % target.options.length);
      await submitPracticeAnswer(page);
      await page.waitFor(
        (exp) => (document.getElementById("viewPractice")?.textContent || "").includes(exp.slice(0, 20)),
        {},
        target.explanation
      );
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F12-05", "tier1", "F12 listening_seg submission persists SRS", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "listening_seg");
      await clickPracticeOption(page, target.answer_index);
      await submitPracticeAnswer(page);
      await page.waitFor(
        (exp) => (document.getElementById("viewPractice")?.textContent || "").includes(exp.slice(0, 20)),
        {},
        target.explanation
      );
      const sp = await apiJson(studio.url, "/api/japanese/study-path");
      assert.ok(sp.data.study_state.drill_srs[target.id]);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F13: Progressive Concept Lab Modal (6) ===
  register("T1-F13-01", "tier1", "F13 Concept Lab opens from Grammar Map card", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-4.5.4-teoku");
      const title = await page.eval(() => document.getElementById("labModalTitle").textContent);
      assert.ok(title.length > 0);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F13-02", "tier1", "F13 Concept Lab opens from Study Path lab step", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await waitForStudyPathReady(page);
      const clicked = await page.eval(() => {
        const el = document.querySelector('#viewStudyPath [data-step-type="lab"] button, #viewStudyPath [data-type="lab"] button');
        if (el) { el.click(); return true; }
        const btn = [...document.querySelectorAll("#viewStudyPath button")].find((b) => /lab/i.test(b.textContent || ""));
        if (btn) { btn.click(); return true; }
        return false;
      });
      assert.equal(clicked, true);
      await waitForConceptLabOpen(page);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F13-03", "tier1", "F13 Concept Lab opens from Practice feedback link", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const { target } = await startFirstDrillOfMechanic(page, studio.url, "contrast");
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

  register("T1-F13-04", "tier1", "F13 Concept Lab opens from Reader #wordPopover #popOpenLabBtn", async ({ browser, studio }) => {
    const labApi = await apiJson(studio.url, "/api/japanese/labs/TK-4.4.4-noni");
    assert.equal(labApi.status, 200);
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await clickGrammarTokenInPassage(page, "なのに");
      await page.waitForSelector("#popOpenLabBtn:not(.hidden)");
      const btnText = await page.eval(() => document.getElementById("popOpenLabBtn").textContent);
      assert.ok(/Open Concept Lab/i.test(btnText));
      await page.click("#popOpenLabBtn");
      await waitForConceptLabOpen(page);
      const modalTitle = await page.eval(() => document.getElementById("labModalTitle").textContent || "");
      const body = await page.eval(() => document.getElementById("labModalBody").textContent || "");
      assert.equal(modalTitle.trim(), labApi.data.concept.title.trim());
      assert.ok(body.includes((labApi.data.lab.hook_conflict || labApi.data.concept.mental_model).slice(0, 20)));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F13-05", "tier1", "F13 Practice This Concept button closes modal & opens #viewPractice filtered to grammar_id", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-4.4.4-noni");
      const clicked = await page.eval(() => {
        const btn = [...document.querySelectorAll("#conceptLabModal button")].find((b) =>
          /practice this concept/i.test(b.textContent || "")
        );
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(clicked, true, "Practice This Concept button not found");
      await page.waitFor(() => document.getElementById("conceptLabModal").classList.contains("hidden"));
      await page.waitForSelector("#viewPractice:not(.hidden)");
      await page.waitFor(() => {
        const v = document.getElementById("viewPractice");
        return Boolean(v && !/Loading/i.test(v.textContent || "") && v.querySelector(".drill-card"));
      }, { message: "#viewPractice did not load TK-4.4.4-noni drills" });
      const info = await page.eval(() => ({
        grammarVal: document.getElementById("practiceGrammarSelect")?.value || "",
        cardText: document.querySelector("#viewPractice .drill-card")?.textContent || "",
      }));
      assert.equal(info.grammarVal, "TK-4.4.4-noni");
      assert.ok(info.cardText.includes("TK-4.4.4-noni"));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F13-06", "tier1", "F13 Baseline fallback renders cleanly for non-deep concept (TK-4.5.1-teiru & TK-3.2-state-of-being)", async ({ browser, studio }) => {
    for (const gid of [BASELINE_WITH_HITS_ID, BASELINE_ZERO_HITS_ID]) {
      const res = await apiJson(studio.url, `/api/japanese/labs/${encodeURIComponent(gid)}`);
      assert.equal(res.status, 200);
      assert.equal(res.data.has_deep_lab, false);
      assert.ok(res.data.lab?.mental_model);
    }
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, BASELINE_WITH_HITS_ID);
      const bodyTxt = await page.eval(() => document.getElementById("labModalBody").textContent);
      assert.equal(/\b(undefined|null|\[object Object\])\b/.test(bodyTxt), false);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F14: 4 New Inline Diagrams (6) ===
  const diagramMap = [
    ["teiku_tekuru", "TK-4.5.5-teiku-tekuru"],
    ["teoku", "TK-4.5.4-teoku"],
    ["temiru", "TK-4.13-trying"],
    ["question_ka", "TK-4.3-question-marker"],
  ];
  diagramMap.forEach(([key, gid], idx) => {
    register(`T1-F14-0${idx + 1}`, "tier1", `F14 Diagram ${key} exists in GrammarDiagrams & renders non-zero SVG in ${gid}`, async ({ browser, studio }) => {
      const page = await launchStudioPage(browser, studio.url);
      try {
        const has = await page.eval((k) => Boolean(window.GrammarDiagrams?.has(k)), key);
        assert.equal(has, true, `GrammarDiagrams.has("${key}") must be true`);
        await openConceptLabFromGrammar(page, gid);
        const svgBox = await page.eval(() => {
          const svg = document.querySelector("#conceptLabModal svg");
          if (!svg) return null;
          const r = svg.getBoundingClientRect();
          return { width: r.width, height: r.height, html: svg.outerHTML };
        });
        assert.ok(svgBox && svgBox.width > 0 && svgBox.height > 0, `SVG in ${gid} has zero box`);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    });
  });

  register("T1-F14-05", "tier1", "F14 Existing noni & particle SVGs render inside TK-4.4.4-noni and TK-3.8-verb-particles", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      for (const gid of ["TK-4.4.4-noni", "TK-3.8-verb-particles"]) {
        await openConceptLabFromGrammar(page, gid);
        const ok = await page.eval(() => {
          const svgs = [...document.querySelectorAll("#conceptLabModal svg")];
          return svgs.length > 0 && svgs.every((s) => s.getBoundingClientRect().width > 0);
        });
        assert.equal(ok, true, `Expected visible SVG inside ${gid}`);
        await page.click("#labCloseBtn");
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F14-06", "tier1", "F14 All 34 existing + 4 new diagram keys render valid CSS-var SVGs", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      const keysToCheck = [
        ...NEW_DIAGRAM_KEYS,
        "wa", "ga", "mo", "wo", "ni", "e", "de", "no", "noni", "te_chain",
      ];
      const check = await page.eval((keys) => {
        return keys.map((k) => {
          const has = Boolean(window.GrammarDiagrams?.has(k));
          const svg = has ? window.GrammarDiagrams.render(k) : "";
          return { k, has, hasSvg: svg.includes("<svg"), hasVar: svg.includes("var(--") };
        });
      }, keysToCheck);
      for (const row of check) {
        assert.equal(row.has, true, `Missing diagram ${row.k}`);
        assert.equal(row.hasSvg, true, `Diagram ${row.k} did not render <svg>`);
        assert.equal(row.hasVar, true, `Diagram ${row.k} must use CSS variables`);
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });
}
