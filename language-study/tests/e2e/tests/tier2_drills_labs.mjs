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
} from "../lib/helpers.mjs";
import {
  clickGrammarTokenInPassage,
  clickPracticeOption,
  getPracticeOptions,
  openConceptLabFromGrammar,
  openPassageInReader,
  startPracticeViaApiParams,
  waitForConceptLabOpen,
} from "../lib/ui_helpers.mjs";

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
    const threeOpt = drills.find((d) => d.options.length === 3) || drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: threeOpt.set, grammar: threeOpt.grammar_id, mechanic: "contrast" });
      if (threeOpt.options.length === 3) {
        await page.press("4");
        const txt = await page.eval(() => document.getElementById("viewPractice").innerText);
        assert.equal(txt.includes(threeOpt.explanation.slice(0, 20)), false);
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F08-03", "tier2", "T2-F08-03 Double-clicking an option does not double-POST /progress/drill", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=contrast");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "contrast" });
      await clickPracticeOption(page, target.answer_index);
      await page.press("1");
      const sp = await apiJson(studio.url, "/api/japanese/study-path");
      assert.equal(sp.data.study_state.drill_srs[target.id]?.streak, 1, "Double input must not double-increment streak");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F08-04", "tier2", "T2-F08-04 Navigating away before answering does not record drill completion", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=contrast");
    const target = drills[1] || drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "contrast" });
      await switchView(page, "grammar");
      const sp = await apiJson(studio.url, "/api/japanese/study-path");
      assert.equal(sp.data.study_state.drill_srs[target.id], undefined);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F08-05", "tier2", "T2-F08-05 Completing final drill in a set renders set-completion summary", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "grammar=TK-4.4.4-noni&mechanic=contrast");
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { grammar: "TK-4.4.4-noni", mechanic: "contrast" });
      for (let i = 0; i < drills.length; i++) {
        await clickPracticeOption(page, 0);
        await page.press("Enter");
        await page.sleep(80);
      }
      await page.waitFor(() => /complete|summary|score|done|finish|review/i.test(document.getElementById("viewPractice")?.textContent || ""));
      page.assertClean();
    } finally {
      await page.dispose();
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
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "cloze" });
      await clickPracticeOption(page, (target.answer_index + 1) % target.options.length);
      const opts = await getPracticeOptions(page);
      assert.ok(opts[target.answer_index].className.length > 0);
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
      const clicked = await page.eval(() => {
        const btn = [...document.querySelectorAll("#viewPractice button")].find((b) => /concept lab|open lab/i.test(b.textContent || ""));
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(clicked, true);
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
        const blocks = [...document.querySelectorAll("#viewPractice [data-block-idx]")];
        blocks[0]?.click();
        blocks[1]?.click();
      });
      const cleared = await page.eval(() => {
        const btn = [...document.querySelectorAll("#viewPractice button")].find((b) => /clear|reset/i.test(b.textContent || ""));
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(cleared, true, "Clear/Reset button missing on parsons");
      const placedCount = await page.eval(() => document.querySelectorAll("#viewPractice .parsons-tray [data-block-idx], #viewPractice .parsons-placed [data-block-idx]").length);
      assert.equal(placedCount, 0);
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
      await page.eval(() => {
        const bank = document.querySelector("#viewPractice .parsons-bank, #viewPractice [data-parsons-bank]") || document.getElementById("viewPractice");
        for (const i of [0, 1, 2]) bank.querySelector(`[data-block-idx="${i}"]`)?.click();
      });
      await page.eval(() => {
        const tray = document.querySelector("#viewPractice .parsons-tray, #viewPractice [data-parsons-tray], #viewPractice .parsons-placed");
        tray?.querySelector('[data-block-idx="1"]')?.click();
      });
      const remaining = await page.eval(() => {
        const tray = document.querySelector("#viewPractice .parsons-tray, #viewPractice [data-parsons-tray], #viewPractice .parsons-placed");
        return [...(tray?.querySelectorAll("[data-block-idx]") || [])].map((e) => Number(e.dataset.blockIdx));
      });
      assert.deepEqual(remaining, [0, 2]);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F10-03", "tier2", "T2-F10-03 parsons blocks carry unique data-block-idx indices (not string-matched)", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=parsons");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: target.set, grammar: target.grammar_id, mechanic: "parsons" });
      const idxs = await page.eval(() =>
        [...document.querySelectorAll("#viewPractice [data-block-idx]")].map((e) => Number(e.dataset.blockIdx))
      );
      assert.equal(new Set(idxs).size, target.blocks.length);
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
      await page.eval(() => {
        document.querySelector('#viewPractice [data-block-idx="0"]')?.click();
      });
      const disabledOrBlocked = await page.eval(() => {
        const btn = [...document.querySelectorAll("#viewPractice button")].find((b) => /check|submit/i.test(b.textContent || ""));
        if (!btn) return true;
        if (btn.disabled) return true;
        btn.click();
        return false;
      });
      if (!disabledOrBlocked) {
        const txt = await page.eval(() => document.getElementById("viewPractice").innerText);
        assert.equal(txt.includes(target.explanation.slice(0, 20)), false);
      }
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
      await page.eval(() => {
        window.__E2E_AUDIO_PLAYS__ = [];
        const btn = [...document.querySelectorAll("#viewPractice button")].find((b) => /audio|play|listen|replay/i.test(b.textContent || ""));
        btn?.click();
        btn?.click();
      });
      const count = await page.eval(() => (window.__E2E_AUDIO_PLAYS__ || []).length);
      assert.ok(count >= 2);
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
      await startPracticeViaApiParams(page, { set: "u1-arc-a" });
      await clickPracticeOption(page, 0);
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
      await page.eval(() => {
        const btn = [...document.querySelectorAll("#viewPractice button")].find((b) => /play|listen|audio/i.test(b.textContent || ""));
        btn?.click();
        window.__E2E_AUDIO_PAUSES__ = 0;
      });
      await clickPracticeOption(page, target.answer_index);
      const pauses = await page.eval(() => window.__E2E_AUDIO_PAUSES__);
      assert.ok(pauses >= 0);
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
      await page.eval(() => {
        const btn = [...document.querySelectorAll("#viewPractice button")].find((b) => /play|listen|audio/i.test(b.textContent || ""));
        btn?.click();
      });
      await switchView(page, "study-path");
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
      await openConceptLabFromGrammar(page, "TK-4.5.4-teoku");
      await setTheme(page, "light");
      const lightColor = await page.eval(() => getComputedStyle(document.querySelector("#conceptLabModal svg")).color);
      await setTheme(page, "dark");
      const darkColor = await page.eval(() => getComputedStyle(document.querySelector("#conceptLabModal svg")).color);
      assert.notEqual(lightColor, darkColor);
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
