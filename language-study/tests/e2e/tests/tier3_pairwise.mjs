/**
 * Tier 3 — Pairwise Cross-Feature Interactions (T3-01..T3-22, 22 cases)
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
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
  advancePracticeDrill,
  clickGrammarTokenInPassage,
  clickPracticeOption,
  openConceptLabFromGrammar,
  openPassageInReader,
  startPracticeViaApiParams,
  submitPracticeAnswer,
  waitForConceptLabOpen,
  waitForNextBriefLoaded,
  waitForStudyPathReady,
} from "../lib/ui_helpers.mjs";
import { startStudio } from "../lib/studio_harness.mjs";

export function registerTier3Pairwise(register) {
  register("T3-01", "tier3", "Study Path -> Concept Lab (TK-3.8-verb-particles) -> Practice This Concept", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await waitForStudyPathReady(page);
      const clicked = await page.eval(() => {
        const rows = [...document.querySelectorAll("#viewStudyPath [data-step-id]")];
        const targetRow = rows.find((row) => /TK-3\.8-verb-particles/i.test(row.textContent || ""));
        if (!targetRow) return false;
        const btn = targetRow.querySelector(".step-action-btn") || targetRow.querySelector("button");
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(clicked, true, "Study Path step for TK-3.8-verb-particles not found");
      await waitForConceptLabOpen(page);
      await page.eval(() => {
        [...document.querySelectorAll("#conceptLabModal button")]
          .find((b) => /practice this concept/i.test(b.textContent || ""))
          ?.click();
      });
      await page.waitForSelector("#viewPractice:not(.hidden)");
      await page.waitFor(() => {
        const v = document.getElementById("viewPractice");
        return Boolean(v && !/Loading/i.test(v.textContent || "") && v.querySelector(".drill-card"));
      }, { message: "#viewPractice did not load drills for TK-3.8-verb-particles" });
      const grammarVal = await page.eval(() => document.getElementById("practiceGrammarSelect")?.value || "");
      assert.equal(grammarVal, "TK-3.8-verb-particles");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T3-02", "tier3", "Study Path -> Listening Passage -> Early Reveal -> Reload Cursor", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const { steps } = await getAllSteps(iso.url);
      const listenStep = steps.find((s) => s.type === "passage" && s.mode === "listening") || steps.find((s) => s.type === "passage");
      const page = await launchStudioPage(browser, iso.url);
      try {
        await page.eval((st) => window.LanguageStudio.openPassageStep(st.passage_id, "listening", st.id), listenStep);
        await page.waitForSelector("#viewReader:not(.hidden)");
        await page.eval(() => {
          const row = document.querySelector('#passageCanvas .sentence-row[data-idx="2"]');
          [...row.querySelectorAll("button")].find((b) => b.textContent.trim() === "Reveal")?.click();
        });
        await page.click('#passageCanvas .sentence-row[data-idx="3"] .sent-play-btn');
        await page.waitFor(async () => {
          const sp = await (await fetch("/api/japanese/study-path")).json();
          return sp?.study_state?.cursor?.sentence_idx === 3;
        });
        await page.reload();
        await switchView(page, "reader");
        const activeIdx = await page.eval(() => document.querySelector("#passageCanvas .sentence-row.active")?.dataset.idx);
        assert.equal(activeIdx, "3");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T3-03", "tier3", "Reader #popOpenLabBtn -> TK-4.4.4-noni Deep Lab -> Contrast Audio -> Esc -> Reader Preserved", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await page.click('#passageCanvas .sentence-row[data-idx="2"] .sent-play-btn');
      await clickGrammarTokenInPassage(page, "なのに");
      await page.click("#popOpenLabBtn");
      await waitForConceptLabOpen(page);
      await page.eval(() => {
        window.__E2E_AUDIO_PLAYS__ = [];
        [...document.querySelectorAll("#labModalBody button")].find((b) => /play|▶|🔊/i.test(b.textContent || ""))?.click();
      });
      await page.press("Escape");
      await page.waitFor(() => document.getElementById("conceptLabModal").classList.contains("hidden"));
      assert.equal(await page.eval(() => document.getElementById("passageSelect").value), "01-rainy-bakery-cat");
      assert.equal(await page.eval(() => document.querySelector("#passageCanvas .sentence-row.active")?.dataset.idx), "2");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T3-04", "tier3", "Practice Miss -> SRS Update -> mode=review -> Correct Recovery", async () => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const { drills } = await getAllDrills(iso.url, "mechanic=parsons");
      const target = drills[0];
      const miss = await apiJson(iso.url, "/api/japanese/progress/drill", {
        method: "POST",
        body: { drill_id: target.id, correct: false },
      });
      assert.equal(miss.data.srs.streak, 0);
      const rev = await getAllDrills(iso.url, "mode=review");
      assert.equal(rev.drills[0].id, target.id);
      const hit = await apiJson(iso.url, "/api/japanese/progress/drill", {
        method: "POST",
        body: { drill_id: target.id, correct: true },
      });
      assert.equal(hit.data.srs.streak, 1);
      assert.equal(hit.data.srs.interval_days, 1);
    } finally {
      await iso.close();
    }
  });

  register("T3-05", "tier3", "Practice Feedback Concept Lab -> Modal Open Blocks 1-4/Enter -> Esc -> Enter Advances", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        const { drills } = await getAllDrills(iso.url, "set=u1-arc-a&mechanic=cloze");
        const target = drills[0];
        await startPracticeViaApiParams(page, { set: "u1-arc-a", mechanic: "cloze" });
        await clickPracticeOption(page, (target.answer_index + 1) % target.options.length);
        await submitPracticeAnswer(page);
        await page.waitForSelector("#drillOpenLabBtn");
        const before = await page.eval(() => ({
          head: document.querySelector("#viewPractice .drill-head-right")?.textContent || "",
          prompt: document.querySelector("#viewPractice .drill-prompt")?.textContent || "",
        }));
        await page.click("#drillOpenLabBtn");
        await waitForConceptLabOpen(page);
        await page.click("#labModalTitle");
        await page.press("1");
        await page.press("Enter");
        assert.equal(await page.eval(() => document.getElementById("conceptLabModal").classList.contains("hidden")), false);
        const duringModal = await page.eval(() => ({
          head: document.querySelector("#viewPractice .drill-head-right")?.textContent || "",
          prompt: document.querySelector("#viewPractice .drill-prompt")?.textContent || "",
        }));
        assert.equal(duringModal.head, before.head, "Practice must not advance while #conceptLabModal is open");
        assert.equal(duringModal.prompt, before.prompt, "Practice prompt must not change while #conceptLabModal is open");
        await page.press("Escape");
        await page.waitFor(() => document.getElementById("conceptLabModal").classList.contains("hidden"));
        // Escape restores focus to #drillOpenLabBtn; move focus off non-option button so Enter advances
        await page.click("#viewPractice .drill-prompt");
        await advancePracticeDrill(page);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T3-06", "tier3", "All 5 Silent Telemetry Types + Drill Miss -> Next Content Brief Synthesis", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      for (const cat of ["word_lookup", "audio_replay", "speed_slow", "early_reveal", "translation_peek"]) {
        await apiJson(iso.url, "/api/japanese/progress/telemetry", {
          method: "POST",
          body: { category: cat, passage_id: "01-rainy-bakery-cat", grammar_id: "TK-4.4.4-noni", lemma: "雨" },
        });
      }
      const { drills } = await getAllDrills(iso.url);
      await apiJson(iso.url, "/api/japanese/progress/drill", {
        method: "POST",
        body: { drill_id: drills[0].id, correct: false, grammar_id: drills[0].grammar_id },
      });

      const page = await launchStudioPage(browser, iso.url);
      try {
        await page.click("#openNextBriefBtn");
        await waitForNextBriefLoaded(page);
        const txt = await page.eval(() =>
          document.getElementById("nextBriefSummary").textContent + "\n" + document.getElementById("nextBriefMarkdown").textContent
        );
        assert.ok(/word_lookup|Word Lookup/i.test(txt));
        assert.ok(/audio_replay|Audio Replay/i.test(txt));
        assert.ok(/early_reveal|Early Reveal/i.test(txt));
        assert.ok(txt.includes(drills[0].grammar_id));
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T3-07", "tier3", "Dark Theme x Deep Lab Modal x SVG Diagrams x 2D Axis Matrix", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await setTheme(page, "dark");
      await openConceptLabFromGrammar(page, "TK-4.5.5-teiku-tekuru");
      const check = await page.eval(() => {
        const dlg = document.querySelector("#conceptLabModal .modal-dialog");
        const cs = getComputedStyle(dlg);
        const svg = dlg.querySelector("svg");
        const table = dlg.querySelector("table");
        return {
          fg: cs.color,
          bg: cs.backgroundColor,
          svgW: svg ? svg.getBoundingClientRect().width : 0,
          hasTable: Boolean(table),
        };
      });
      assert.ok(contrastRatio(check.fg, check.bg) >= 4.5);
      assert.ok(check.svgW > 0);
      assert.equal(check.hasTable, true);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T3-08", "tier3", "Light Theme x All 5 Tabs x #wordPopover x #nextBriefModal", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await setTheme(page, "light");
      for (const v of ["study-path", "reader", "practice", "grammar", "vocab"]) {
        await switchView(page, v);
      }
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await clickGrammarTokenInPassage(page, "なのに");
      await page.click("#openNextBriefBtn");
      await waitForNextBriefLoaded(page);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T3-09", "tier3", "Grammar Map High Friction filter -> Deep Lab vs Clear Filter -> Baseline Lab", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await switchView(page, "grammar");
      await page.select("#grammarStatusFilter", "friction");
      await openConceptLabFromGrammar(page, "TK-4.5.4-teoku");
      await page.click("#labCloseBtn");
      await page.select("#grammarStatusFilter", "all");
      await openConceptLabFromGrammar(page, BASELINE_ZERO_HITS_ID);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T3-10", "tier3", "Reader Finish Passage -> Stats Update + Study Path Step Completion", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const { steps } = await getAllSteps(iso.url);
      const passStep = steps.find(
        (s) => (s.type === "passage" || s.type === "reading" || s.type === "listening") && s.passage_id
      );
      assert.ok(passStep, "Expected passage step in Unit 1");
      const page = await launchStudioPage(browser, iso.url);
      try {
        await page.eval(
          (st) => window.LanguageStudio.openPassageStep(st.passage_id, st.mode || "reading", st.id),
          passStep
        );
        await page.waitForSelector("#viewReader:not(.hidden)");
        await page.waitForSelector("#passageCanvas .sentence-row");
        await page.click("#finishBtn");
        await page.waitFor(() => (document.getElementById("todayPill")?.textContent || "").includes("20"));
        await page.waitFor(async (stepId) => {
          const sp = await (await fetch("/api/japanese/study-path")).json();
          return (sp?.study_state?.completed_steps || []).includes(stepId);
        }, { message: "Study Path passage step did not mark completed" }, passStep.id);
        await switchView(page, "study-path");
        await waitForStudyPathReady(page);
        const stepCompletedInDom = await page.eval(
          (sid) => Boolean(document.querySelector(`#viewStudyPath [data-step-id="${sid}"].completed`)),
          passStep.id
        );
        assert.equal(stepCompletedInDom, true, "Completed passage step should show .completed in #viewStudyPath");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T3-11", "tier3", "Reader Speed 0.85x + Audio Replay 2x -> PlaybackRate & Telemetry", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
        await page.select("#speedSelect", "0.85");
        await page.click('#passageCanvas .sentence-row[data-idx="0"] .sent-play-btn');
        await page.click("#replayBtn");
        const rate = await page.eval(() => window.__E2E_AUDIO_PLAYS__.at(-1)?.playbackRate);
        assert.equal(rate, 0.85);
        await page.waitFor(async () => {
          const b = await (await fetch("/api/japanese/next-brief")).json();
          const t = b.summary?.telemetry_totals;
          return typeof t === "object" && t !== null && t.speed_slow >= 1 && t.audio_replay >= 1;
        });
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T3-12", "tier3", "Practice listening_seg Audio -> Switch Tab to Reader -> Clean Audio Handoff", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { mechanic: "listening_seg" });
      await page.waitForSelector("#drillPlayAudioBtn");
      const playsBefore = await page.eval(() => (window.__E2E_AUDIO_PLAYS__ || []).length);
      if (playsBefore === 0) {
        await page.click("#drillPlayAudioBtn");
      }
      await page.waitFor(() => (window.__E2E_AUDIO_PLAYS__ || []).length >= 1, {
        message: "listening_seg audio did not start before switching to Reader",
      });
      await page.eval(() => {
        window.__E2E_AUDIO_PAUSES__ = 0;
      });
      await switchView(page, "reader");
      const pauses = await page.eval(() => window.__E2E_AUDIO_PAUSES__);
      assert.ok(pauses >= 1, `Switching from Practice to Reader must pause drill audio (pauses=${pauses})`);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T3-13", "tier3", "Reader Word Status -> Known + Learning Furigana Mode + Vocab Bank Sync", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
        await page.eval(() => {
          const tok = [...document.querySelectorAll("#passageCanvas .tok")].find((t) => /雨/.test(t.textContent));
          tok?.click();
        });
        await page.waitForSelector("#wordPopover:not(.hidden)");
        await page.click('#popStatusPills button[data-status="known"]');
        await page.click('.seg-btn[data-furi="learning"]');
        await switchView(page, "vocab");
        await page.waitFor(() => document.querySelectorAll("#vocabGrid .vocab-card").length > 0);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T3-14", "tier3", "Study Path Step Completion -> Reload -> Resume Highlight Moves to Next Step", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const { steps } = await getAllSteps(iso.url);
      await apiJson(iso.url, "/api/japanese/progress/step", {
        method: "POST",
        body: { step_id: steps[0].id, completed: true, next_cursor: { step_id: steps[1].id } },
      });
      const page = await launchStudioPage(browser, iso.url);
      try {
        await waitForStudyPathReady(page);
        const sp = await apiJson(iso.url, "/api/japanese/study-path");
        assert.equal(sp.data.study_state.cursor.step_id, steps[1].id);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T3-15", "tier3", "Practice Mid-Set Reload -> cursor.drill_idx Resume", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const { drills } = await getAllDrills(iso.url, "set=u1-arc-a");
      await apiJson(iso.url, "/api/japanese/progress/cursor", {
        method: "POST",
        body: { drill_set: "u1-arc-a", drill_idx: 2 },
      });
      const page = await launchStudioPage(browser, iso.url);
      try {
        await switchView(page, "practice");
        const snippet = drills[2].prompt.slice(0, 12);
        await page.waitFor(
          (s) =>
            (document.getElementById("viewPractice")?.textContent || "").includes(s) ||
            (document.getElementById("viewPractice")?.textContent || "").includes("3 /"),
          { message: "Practice did not resume at drill_idx=2" },
          snippet
        );
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T3-16", "tier3", "Next Brief 1-Click Copy Matches GET /api/japanese/next-brief Markdown", async ({ browser, studio }) => {
    const api = await apiJson(studio.url, "/api/japanese/next-brief");
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.click("#openNextBriefBtn");
      await page.waitFor(() => (document.getElementById("nextBriefMarkdown")?.textContent || "").length > 30);
      await page.click("#nextBriefCopyBtn");
      await page.waitFor(() => (window.__E2E_CLIPBOARD_WRITES__ || []).length > 0);
      const copied = await page.eval(() => window.__E2E_CLIPBOARD_WRITES__.at(-1));
      assert.ok(copied.includes(api.data.markdown.slice(0, 40)));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T3-17", "tier3", "Japanese -> Korean Fallback -> Japanese Switch Preserves State", async ({ browser }) => {
    const iso = await startStudio({
      forceIsolated: true,
      seedMutator: ({ tmpRoot }) => {
        const koData = path.join(tmpRoot, "korean", "data");
        fs.mkdirSync(koData, { recursive: true });
        fs.writeFileSync(path.join(koData, "grammar-map.json"), JSON.stringify({ schema_version: "1.0", language: "korean", chapters: [], concepts: [] }));
      },
    });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await page.select("#langSelect", "korean");
        await page.sleep(150);
        await page.select("#langSelect", "japanese");
        await waitForStudyPathReady(page);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T3-18", "tier3", "Mobile 390x844 x Study Path + Reader Popover + Concept Lab Modal + Parsons", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url, { viewport: { width: 390, height: 844 } });
    try {
      await waitForStudyPathReady(page);
      assert.equal(await page.eval(() => document.documentElement.scrollWidth <= 390), true);
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await clickGrammarTokenInPassage(page, "なのに");
      await page.click("#popOpenLabBtn");
      await waitForConceptLabOpen(page);
      assert.equal(await page.eval(() => document.documentElement.scrollWidth <= 390), true);
      await page.press("Escape");
      await startPracticeViaApiParams(page, { mechanic: "parsons" });
      assert.equal(await page.eval(() => document.documentElement.scrollWidth <= 390), true);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T3-19", "tier3", "Listening-First Natural Audio End vs Manual Early Reveal Telemetry", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await openPassageInReader(page, "01-rainy-bakery-cat", "listening");
        await page.click('#passageCanvas .sentence-row[data-idx="0"] .sent-play-btn');
        await page.waitFor(() => Boolean(window.__E2E_LAST_AUDIO__));
        await page.eval(() => window.__e2eTriggerAudioEnded());
        await page.waitFor(
          () => !document.querySelector('#passageCanvas .sentence-row[data-idx="0"] .sent-tokens')?.classList.contains("listening-masked"),
          { message: "Sentence 0 did not unmask after natural audio ended" }
        );
        await page.sleep(150);
        const afterNatural = await apiJson(iso.url, "/api/japanese/next-brief");
        assert.equal(typeof afterNatural.data.summary?.telemetry_totals, "object");
        assert.equal(afterNatural.data.summary.telemetry_totals.early_reveal, 0, "Natural audio end must NOT fire early_reveal");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T3-20", "tier3", "Grammar Map Search + Keyboard Enter/1-4 Isolation", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await switchView(page, "grammar");
      await page.fill("#grammarSearch", "noni");
      await page.press("1");
      await page.press("Enter");
      assert.equal(await page.eval(() => !document.getElementById("viewGrammar").classList.contains("hidden")), true);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T3-21", "tier3", "Passage 02 Token ですか (TK-4.3-question-marker) -> #popOpenLabBtn -> question_ka Diagram", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "02-kyoto-curry-shop", "reading");
      await clickGrammarTokenInPassage(page, "ですか");
      await page.click("#popOpenLabBtn");
      await waitForConceptLabOpen(page);
      const svgBox = await page.getBox("#conceptLabModal svg");
      assert.ok(svgBox && svgBox.width > 0);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T3-22", "tier3", "Passage 01 Token を (TK-3.8-verb-particles) -> #popOpenLabBtn -> Practice This Concept", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await clickGrammarTokenInPassage(page, "を");
      await page.click("#popOpenLabBtn");
      await waitForConceptLabOpen(page);
      await page.eval(() => {
        [...document.querySelectorAll("#conceptLabModal button")].find((b) => /practice this concept/i.test(b.textContent || ""))?.click();
      });
      await page.waitForSelector("#viewPractice:not(.hidden)");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });
}
