/**
 * Tier 2 — Boundary Values, State Transitions & Error Modes (F01–F07, 35 cases)
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  SPOILER_LABEL_RE,
  apiJson,
  getAllDrills,
  getAllSteps,
  launchStudioPage,
  switchView,
} from "../lib/helpers.mjs";
import {
  openConceptLabFromGrammar,
  waitForConceptLabOpen,
  waitForStudyPathReady,
} from "../lib/ui_helpers.mjs";
import { startStudio } from "../lib/studio_harness.mjs";

export function registerTier2CoreDataPath(register) {
  // === F01 Core Data Boundaries (5) ===
  register("T2-F01-01", "tier2", "T2-F01-01 POST /progress/word invalid status returns 400", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/progress/word", {
      method: "POST",
      body: { lemma: "覚悟", status: "mastered" },
    });
    assert.equal(res.status, 400);
    assert.equal(res.data.ok, false);
  });

  register("T2-F01-02", "tier2", "T2-F01-02 POST /progress/word empty lemma returns 400", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/progress/word", {
      method: "POST",
      body: { lemma: "   ", status: "known" },
    });
    assert.equal(res.status, 400);
    assert.equal(res.data.ok, false);
  });

  register("T2-F01-03", "tier2", "T2-F01-03 POST /progress/passage unknown passage_id returns 400/404", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/progress/passage", {
      method: "POST",
      body: { passage_id: "99-nonexistent-passage" },
    });
    assert.ok(res.status === 400 || res.status === 404, `Expected 400/404, got ${res.status}`);
  });

  register("T2-F01-04", "tier2", "T2-F01-04 Vocab Bank pagination Show More loads beyond initial 120 words", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await switchView(page, "vocab");
      await page.waitFor(() => document.querySelectorAll("#vocabGrid .vocab-card").length === 120);
      const clicked = await page.eval(() => {
        const btn = [...document.querySelectorAll("#vocabGrid button")].find((b) => /show more/i.test(b.textContent || ""));
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(clicked, true);
      await page.waitFor(() => document.querySelectorAll("#vocabGrid .vocab-card").length > 120);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F01-05", "tier2", "T2-F01-05 Grammar Map zero-match filter combination renders clean empty state", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await switchView(page, "grammar");
      await page.waitForSelector("#grammarSearch");
      await page.fill("#grammarSearch", "zzznomatch999xyz");
      await page.waitFor(() => /No concepts match/i.test(document.getElementById("grammarList")?.textContent || ""));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F02 Study Path Boundaries (5) ===
  register("T2-F02-01", "tier2", "T2-F02-01 Completing step 1 does NOT cap or lock steps 2..13", async ({ browser, studio }) => {
    const { steps } = await getAllSteps(studio.url);
    await apiJson(studio.url, "/api/japanese/progress/step", {
      method: "POST",
      body: { step_id: steps[0].id, completed: true },
    });
    const page = await launchStudioPage(browser, studio.url);
    try {
      await waitForStudyPathReady(page);
      const lockedButtons = await page.eval(() =>
        [...document.querySelectorAll("#viewStudyPath button:disabled")].filter((b) =>
          /cap|lock|tomorrow/i.test(b.textContent || "")
        ).length
      );
      assert.equal(lockedButtons, 0);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F02-02", "tier2", "T2-F02-02 Completing all 13 steps in one session succeeds with 100% completion", async ({ studio }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const { steps } = await getAllSteps(iso.url);
      assert.equal(steps.length, 13);
      for (const s of steps) {
        const res = await apiJson(iso.url, "/api/japanese/progress/step", {
          method: "POST",
          body: { step_id: s.id, completed: true },
        });
        assert.equal(res.status, 200);
      }
      const finalSp = await apiJson(iso.url, "/api/japanese/study-path");
      assert.equal(finalSp.data.study_state.completed_steps.length, 13);
    } finally {
      await iso.close();
    }
  });

  register("T2-F02-03", "tier2", "T2-F02-03 Missing study-path.json returns 200 graceful empty units fallback", async () => {
    const iso = await startStudio({
      forceIsolated: true,
      seedMutator: ({ dataDir }) => {
        fs.rmSync(path.join(dataDir, "study-path.json"), { force: true });
      },
    });
    try {
      const res = await apiJson(iso.url, "/api/japanese/study-path");
      assert.equal(res.status, 200);
      assert.deepEqual(res.data.study_path.units, []);
    } finally {
      await iso.close();
    }
  });

  register("T2-F02-04", "tier2", "T2-F02-04 Launching listening-mode passage step masks Reader tokens (.listening-masked)", async ({ browser, studio }) => {
    const { steps } = await getAllSteps(studio.url);
    const listenStep = steps.find((s) => s.type === "passage" && s.mode === "listening");
    assert.ok(listenStep, "Expected at least one listening-mode passage step in Unit 1");

    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.eval((st) => window.LanguageStudio.openPassageStep(st.passage_id, st.mode, st.id), listenStep);
      await page.waitForSelector("#viewReader:not(.hidden)");
      await page.waitForSelector("#passageCanvas .sent-tokens.listening-masked");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F02-05", "tier2", "T2-F02-05 Re-completing same step_id deduplicates completed_steps", async ({ studio }) => {
    const { steps } = await getAllSteps(studio.url);
    const sid = steps[0].id;
    await apiJson(studio.url, "/api/japanese/progress/step", { method: "POST", body: { step_id: sid, completed: true } });
    const res = await apiJson(studio.url, "/api/japanese/progress/step", { method: "POST", body: { step_id: sid, completed: true } });
    const occurrences = res.data.study_state.completed_steps.filter((x) => x === sid).length;
    assert.equal(occurrences, 1, "completed_steps must not duplicate step_id");
  });

  // === F03 Deep Labs Boundaries (5) ===
  register("T2-F03-01", "tier2", "T2-F03-01 GET /api/japanese/labs/TK-999-missing returns 404", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/labs/TK-999-missing");
    assert.equal(res.status, 404);
    assert.equal(res.data.ok, false);
  });

  register("T2-F03-02", "tier2", "T2-F03-02 Opening another lab while #conceptLabModal is open replaces cleanly without duplicates", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-3.8-verb-particles");
      await page.eval(() => window.LanguageStudio.openLab("TK-4.4.4-noni"));
      await page.waitFor(() => (document.getElementById("labModalTitle")?.textContent || "").includes("のに") ||
        (document.getElementById("labModalBody")?.textContent || "").includes("のに"));
      const modalCount = await page.eval(() => document.querySelectorAll("#conceptLabModal").length);
      assert.equal(modalCount, 1);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F03-03", "tier2", "T2-F03-03 Deep lab with extra_diagrams renders all SVG containers with non-zero bounding boxes", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-3.8-verb-particles");
      const boxes = await page.eval(() =>
        [...document.querySelectorAll("#conceptLabModal svg")].map((s) => {
          const r = s.getBoundingClientRect();
          return { w: r.width, h: r.height };
        })
      );
      assert.ok(boxes.length >= 1);
      assert.ok(boxes.every((b) => b.w > 0 && b.h > 0));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F03-04", "tier2", "T2-F03-04 Rapidly switching between 3 deep labs leaves zero stale DOM nodes", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-3.8-verb-particles");
      await page.eval(() => {
        window.LanguageStudio.openLab("TK-4.4.4-noni");
        window.LanguageStudio.openLab("TK-4.5.4-teoku");
      });
      await page.waitFor(() => {
        const t = document.getElementById("conceptLabModal").textContent || "";
        return t.includes("ておく") || t.includes("TK-4.5.4-teoku");
      });
      const tableCount = await page.eval(() => document.querySelectorAll("#labModalBody table").length);
      assert.ok(tableCount <= 2, "Stale axis_matrix tables accumulated across switches");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F03-05", "tier2", "T2-F03-05 Closing #conceptLabModal pauses active lab audio cleanly", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-4.4.4-noni");
      const clicked = await page.eval(() => {
        window.__E2E_AUDIO_PLAYS__ = [];
        const btn =
          document.querySelector("#labModalBody .lab-pair-play") ||
          [...document.querySelectorAll("#labModalBody button")].find((b) => /play|▶|🔊/i.test(b.textContent || ""));
        if (!btn) return false;
        btn.click();
        return true;
      });
      assert.equal(clicked, true, "Lab audio play button missing");
      await page.waitFor(() => (window.__E2E_AUDIO_PLAYS__ || []).length >= 1, {
        message: "Lab audio did not start playing before modal close",
      });
      await page.eval(() => {
        window.__E2E_AUDIO_PAUSES__ = 0;
      });
      await page.click("#labCloseBtn");
      await page.waitFor(() => document.getElementById("conceptLabModal").classList.contains("hidden"));
      const pauses = await page.eval(() => window.__E2E_AUDIO_PAUSES__);
      assert.ok(pauses >= 1, `Closing #conceptLabModal must pause lab audio (pauses=${pauses})`);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F04 Drills Filtering Boundaries (5) ===
  register("T2-F04-01", "tier2", "T2-F04-01 GET /drills?set=nonexistent returns 200 empty drills list", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/drills?set=nonexistent");
    assert.equal(res.status, 200);
    assert.deepEqual(res.data.drills, []);
    assert.equal(res.data.total, 0);
  });

  register("T2-F04-02", "tier2", "T2-F04-02 GET /drills?mechanic=invalid returns 200 empty or 400 cleanly", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/drills?mechanic=invalid_mech");
    assert.ok(res.status === 200 || res.status === 400);
    if (res.status === 200) assert.deepEqual(res.data.drills, []);
  });

  register("T2-F04-03", "tier2", "T2-F04-03 Combined set+grammar+mechanic filters return exact intersection", async ({ studio }) => {
    const all = await getAllDrills(studio.url);
    const sample = all.drills[0];
    const filtered = await getAllDrills(
      studio.url,
      `set=${sample.set}&grammar=${encodeURIComponent(sample.grammar_id)}&mechanic=${sample.mechanic}`
    );
    assert.ok(filtered.drills.length >= 1);
    assert.ok(
      filtered.drills.every(
        (d) => d.set === sample.set && d.grammar_id === sample.grammar_id && d.mechanic === sample.mechanic
      )
    );
  });

  register("T2-F04-04", "tier2", "T2-F04-04 mode=review when all drills have future due_at still returns actionable drills", async () => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const all = await getAllDrills(iso.url);
      for (const d of all.drills) {
        await apiJson(iso.url, "/api/japanese/progress/drill", {
          method: "POST",
          body: { drill_id: d.id, correct: true },
        });
      }
      const review = await getAllDrills(iso.url, "mode=review");
      assert.ok(review.drills.length > 0, "mode=review must still provide fallback actionable drills");
    } finally {
      await iso.close();
    }
  });

  register("T2-F04-05", "tier2", "T2-F04-05 mode=review prioritizes missed drill ahead of non-due drills", async () => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const all = await getAllDrills(iso.url);
      const hitDrill = all.drills[0];
      const missDrill = all.drills[5];
      await apiJson(iso.url, "/api/japanese/progress/drill", { method: "POST", body: { drill_id: hitDrill.id, correct: true } });
      await apiJson(iso.url, "/api/japanese/progress/drill", { method: "POST", body: { drill_id: missDrill.id, correct: false } });
      const review = await getAllDrills(iso.url, "mode=review");
      const missIdx = review.drills.findIndex((d) => d.id === missDrill.id);
      const hitIdx = review.drills.findIndex((d) => d.id === hitDrill.id);
      assert.ok(missIdx !== -1 && (hitIdx === -1 || missIdx < hitIdx), "Missed drill must be prioritized ahead of future-due hit drill");
    } finally {
      await iso.close();
    }
  });

  // === F05 State & SRS Boundaries (5) ===
  register("T2-F05-01", "tier2", "T2-F05-01 Consecutive hits step SRS interval_days [1,3,7,14,30] and cap at 30", async () => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const { drills } = await getAllDrills(iso.url);
      const id = drills[0].id;
      const expected = [1, 3, 7, 14, 30, 30];
      for (let i = 0; i < expected.length; i++) {
        const res = await apiJson(iso.url, "/api/japanese/progress/drill", {
          method: "POST",
          body: { drill_id: id, correct: true },
        });
        assert.equal(res.data.srs.streak, i + 1);
        assert.equal(res.data.srs.interval_days, expected[i]);
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F05-02", "tier2", "T2-F05-02 Miss after streak resets streak=0 and interval_days=0", async () => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const { drills } = await getAllDrills(iso.url);
      const id = drills[0].id;
      await apiJson(iso.url, "/api/japanese/progress/drill", { method: "POST", body: { drill_id: id, correct: true } });
      await apiJson(iso.url, "/api/japanese/progress/drill", { method: "POST", body: { drill_id: id, correct: true } });
      const miss = await apiJson(iso.url, "/api/japanese/progress/drill", { method: "POST", body: { drill_id: id, correct: false } });
      assert.equal(miss.data.srs.streak, 0);
      assert.equal(miss.data.srs.interval_days, 0);
      assert.equal(miss.data.srs.last_result, false);
    } finally {
      await iso.close();
    }
  });

  register("T2-F05-03", "tier2", "T2-F05-03 POST /progress/cursor rejects negative sentence_idx or drill_idx with 400", async ({ studio }) => {
    const r1 = await apiJson(studio.url, "/api/japanese/progress/cursor", { method: "POST", body: { sentence_idx: -1 } });
    assert.equal(r1.status, 400);
    const r2 = await apiJson(studio.url, "/api/japanese/progress/cursor", { method: "POST", body: { drill_idx: -5 } });
    assert.equal(r2.status, 400);
  });

  register("T2-F05-04", "tier2", "T2-F05-04 POST /progress/cursor partial patch preserves untouched cursor keys", async () => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      await apiJson(iso.url, "/api/japanese/progress/cursor", {
        method: "POST",
        body: { drill_set: "u1-arc-c", drill_idx: 4, step_id: "u1-s07" },
      });
      const r2 = await apiJson(iso.url, "/api/japanese/progress/cursor", {
        method: "POST",
        body: { sentence_idx: 7 },
      });
      assert.equal(r2.status, 200);
      assert.equal(r2.data.study_state.cursor.sentence_idx, 7);
      assert.equal(r2.data.study_state.cursor.drill_set, "u1-arc-c");
      assert.equal(r2.data.study_state.cursor.drill_idx, 4);
      assert.equal(r2.data.study_state.cursor.step_id, "u1-s07");
    } finally {
      await iso.close();
    }
  });

  register("T2-F05-05", "tier2", "T2-F05-05 POST /progress/telemetry rejects invalid category with 400", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/progress/telemetry", {
      method: "POST",
      body: { category: "manual_tag" },
    });
    assert.equal(res.status, 400);
    assert.equal(res.data.ok, false);
  });

  // === F06 Zero-Spoiler Boundaries (5) ===
  register("T2-F06-01", "tier2", "T2-F06-01 Regex scan across all 48 drills finds zero leaked Distractor:/Wrong:/Answer: labels", async ({ studio }) => {
    const { drills } = await getAllDrills(studio.url);
    for (const d of drills) {
      const fields = [d.prompt, d.sentence_with_blank, d.sentence, ...(d.options || []), ...(d.blocks || [])].filter(Boolean);
      for (const f of fields) {
        assert.equal(SPOILER_LABEL_RE.test(f), false, `Spoiler pattern in ${d.id}: ${f}`);
      }
    }
  });

  register("T2-F06-02", "tier2", "T2-F06-02 Cloze sentence_with_blank omits answer inside blank placeholder", async ({ studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=cloze");
    for (const d of drills) {
      assert.ok(d.sentence_with_blank && /＿|___|\[.*\]|（\s*）/.test(d.sentence_with_blank), `${d.id} missing blank marker`);
      assert.equal(
        /＿[^＿]*[一-龯ぁ-んァ-ヶ]/.test(d.sentence_with_blank) && /\(answer:/i.test(d.sentence_with_blank),
        false
      );
    }
  });

  register("T2-F06-03", "tier2", "T2-F06-03 Parsons UI does not leak answer_order in visible text before submit", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=parsons");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.eval((opts) => window.LanguageStudio.startPractice(opts), {
        set: target.set,
        grammar: target.grammar_id,
        mechanic: "parsons",
      });
      await page.waitForSelector("#viewPractice:not(.hidden)");
      const txt = await page.eval(() => document.getElementById("viewPractice").innerText);
      assert.equal(txt.includes(JSON.stringify(target.answer_order)), false);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F06-04", "tier2", "T2-F06-04 listening_seg does not reveal explanation/transcript before submission", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=listening_seg");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.eval((opts) => window.LanguageStudio.startPractice(opts), {
        set: target.set,
        grammar: target.grammar_id,
        mechanic: "listening_seg",
      });
      await page.waitForSelector("#viewPractice:not(.hidden)");
      const txt = await page.eval(() => document.getElementById("viewPractice").innerText);
      assert.equal(txt.includes(target.explanation.slice(0, 20)), false);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F06-05", "tier2", "T2-F06-05 spot_bug hides correction before submission", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=spot_bug");
    const target = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.eval((opts) => window.LanguageStudio.startPractice(opts), {
        set: target.set,
        grammar: target.grammar_id,
        mechanic: "spot_bug",
      });
      await page.waitForSelector("#viewPractice:not(.hidden)");
      const txt = await page.eval(() => document.getElementById("viewPractice").innerText);
      assert.equal(txt.includes(target.correction), false, "spot_bug correction must stay hidden before answering");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F07 Narrative Framing Boundaries (5) ===
  register("T2-F07-01", "tier2", "T2-F07-01 Long narrative prose wraps cleanly inside #conceptLabModal at 390px without overflow", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url, { viewport: { width: 390, height: 844 } });
    try {
      await openConceptLabFromGrammar(page, "TK-3.8-verb-particles");
      const overflow = await page.eval(() => document.documentElement.scrollWidth > window.innerWidth);
      assert.equal(overflow, false, "Mobile #conceptLabModal caused horizontal overflow");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F07-02", "tier2", "T2-F07-02 2D axis_matrix fits or scrolls within modal container at 390px", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url, { viewport: { width: 390, height: 844 } });
    try {
      await openConceptLabFromGrammar(page, "TK-4.5.5-teiku-tekuru");
      const fits = await page.eval(() => {
        const dlg = document.querySelector("#conceptLabModal .modal-dialog");
        return dlg.getBoundingClientRect().right <= window.innerWidth + 1;
      });
      assert.equal(fits, true);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F07-03", "tier2", "T2-F07-03 contrast_pairs include unacceptable/outside entries distinct from inside/edge", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/labs/TK-4.4.4-noni");
    const boundaries = new Set((res.data.lab.contrast_pairs || []).map((p) => p.boundary));
    assert.ok(boundaries.has("inside") && boundaries.has("outside"));
  });

  register("T2-F07-04", "tier2", "T2-F07-04 jlab_examples without audio field render cleanly without broken buttons", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-4.5.4-teoku");
      const text = await page.eval(() => document.getElementById("labModalBody").textContent);
      assert.equal(/\bundefined\b/.test(text), false);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F07-05", "tier2", "T2-F07-05 HTML special characters in lab/passage strings are escaped cleanly (no XSS)", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.mockRoute(/\/api\/japanese\/labs\/TK-3\.2-state-of-being/, async () => ({
        status: 200,
        body: {
          ok: true,
          language: "japanese",
          grammar_id: "TK-3.2-state-of-being",
          has_deep_lab: false,
          concept: {
            id: "TK-3.2-state-of-being",
            title: "<img src=x onerror=window.__XSS_HIT__=1> State of Being",
            mental_model: "A < B & C > D",
          },
          lab: { mental_model: "A < B & C > D", core_forms: "<script>window.__XSS_HIT__=1</script>" },
          passage_examples: [],
          drill_count: 0,
        },
      }));
      await page.eval(() => window.LanguageStudio.openLab("TK-3.2-state-of-being"));
      await waitForConceptLabOpen(page);
      const xssCheck = await page.eval(() => ({
        hit: Boolean(window.__XSS_HIT__),
        modalText:
          (document.getElementById("labModalTitle")?.textContent || "") +
          "\n" +
          (document.getElementById("labModalBody")?.textContent || ""),
      }));
      assert.equal(xssCheck.hit, false, "HTML special characters must be escaped!");
      assert.ok(
        xssCheck.modalText.includes("<img src=x onerror=window.__XSS_HIT__=1> State of Being"),
        "Escaped title payload must be rendered in #conceptLabModal"
      );
      assert.ok(
        xssCheck.modalText.includes("A < B & C > D"),
        "Escaped mental_model payload must be rendered in #conceptLabModal"
      );
      await page.clearMocks();
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });
}
