/**
 * Tier 1 — Feature Contracts & Happy-Path Opaque-Box Checks (F01–F07, 37 cases)
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  DEEP_LAB_IDS,
  SPOILER_LABEL_RE,
  apiJson,
  getAllDrills,
  getAllSteps,
  launchStudioPage,
} from "../lib/helpers.mjs";
import {
  openConceptLabFromGrammar,
  waitForConceptLabOpen,
  waitForStudyPathReady,
} from "../lib/ui_helpers.mjs";
import { startStudio } from "../lib/studio_harness.mjs";

export function registerTier1CoreDataPath(register) {
  // === F01: Backward-compatible core data (5) ===
  register("T1-F01-01", "tier1", "F01 GET /api/japanese/vocab preserves 986 words, struggled flags, anki_lapses & concept_manifest", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/vocab");
    assert.equal(res.status, 200);
    const wordsList = Array.isArray(res.data.words) ? res.data.words : Object.values(res.data.words || {});
    assert.equal(wordsList.length, 986);
    assert.ok(wordsList.some((w) => w.struggled === true && (w.anki_lapses || 0) > 0));
    assert.ok(res.data.concept_manifest && typeof res.data.concept_manifest === "object");
  });

  register("T1-F01-02", "tier1", "F01 GET /api/japanese/grammar preserves 71 concepts, 5 chapters & anki_friction flags", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/grammar");
    assert.equal(res.status, 200);
    assert.equal(res.data.concepts.length, 71);
    assert.equal(res.data.chapters.length, 5);
    assert.ok(res.data.concepts.some((c) => c.anki_friction === "high"));
  });

  register("T1-F01-03", "tier1", "F01 GET /api/japanese/stats returns backward-compatible stats with grammar_total == 71", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/stats");
    assert.equal(res.status, 200);
    assert.equal(typeof res.data.today_sentences, "number");
    assert.equal(typeof res.data.tracked_words, "number");
    assert.equal(typeof res.data.known_words, "number");
    assert.equal(typeof res.data.struggled_words, "number");
    assert.equal(res.data.grammar_total, 71);
  });

  register("T1-F01-04", "tier1", "F01 POST /api/japanese/progress/word updates word status & reflects in #knownPill", async ({ browser, studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/progress/word", {
      method: "POST",
      body: { lemma: "覚悟", status: "known" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.ok, true);
    assert.equal(res.data.word.status, "known");

    const page = await launchStudioPage(browser, studio.url);
    try {
      const knownText = await page.eval(() => document.getElementById("knownPill")?.textContent || "");
      assert.ok(/\d+\s*\/\s*\d+/.test(knownText), `Expected known count pill, got "${knownText}"`);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F01-05", "tier1", "F01 POST /api/japanese/progress/passage logs daily sentences, exposures & variations_seen", async ({ studio }) => {
    const before = await apiJson(studio.url, "/api/japanese/stats");
    const res = await apiJson(studio.url, "/api/japanese/progress/passage", {
      method: "POST",
      body: { passage_id: "01-rainy-bakery-cat", mode: "reading" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.ok, true);
    assert.equal(res.data.sentences_logged, 20);
    assert.ok(res.data.stats.today_sentences >= before.data.today_sentences + 20);

    const gram = await apiJson(studio.url, "/api/japanese/grammar");
    const noni = gram.data.concepts.find((c) => c.id === "TK-4.4.4-noni");
    assert.ok((noni?.variations_seen?.length || 0) >= 1, "Expected TK-4.4.4-noni variations_seen updated");
  });

  // === F02: study-path.json Unit 1 continuous 13 steps (6) ===
  register("T1-F02-01", "tier1", "F02 Default landing view #viewStudyPath renders Unit 1 u1-high-friction-rescue", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await waitForStudyPathReady(page);
      const activeTab = await page.eval(() => document.querySelector(".nav-tab.active")?.dataset.view);
      assert.equal(activeTab, "study-path");
      const text = await page.eval(() => document.getElementById("viewStudyPath")?.textContent || "");
      assert.ok(/Unit 1|High[- ]Friction/i.test(text), "Study Path should display Unit 1 title");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F02-02", "tier1", "F02 Study Path renders all 4 Arcs u1-arc-a..u1-arc-d in order", async ({ browser, studio }) => {
    const { units } = await getAllSteps(studio.url);
    const u1 = units.find((u) => u.id === "u1-high-friction-rescue");
    assert.ok(u1, "Unit 1 u1-high-friction-rescue missing");
    assert.deepEqual(
      u1.arcs.map((a) => a.id),
      ["u1-arc-a", "u1-arc-b", "u1-arc-c", "u1-arc-d"]
    );

    const page = await launchStudioPage(browser, studio.url);
    try {
      await waitForStudyPathReady(page);
      const renderedArcs = await page.eval(() =>
        [...document.querySelectorAll("#viewStudyPath [data-arc-id]")].map((el) => el.dataset.arcId)
      );
      assert.deepEqual(renderedArcs, ["u1-arc-a", "u1-arc-b", "u1-arc-c", "u1-arc-d"]);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F02-03", "tier1", "F02 Study Path has exactly 13 continuous steps with zero daily-cap locks", async ({ browser, studio }) => {
    const { steps } = await getAllSteps(studio.url);
    assert.equal(steps.length, 13, `Expected 13 steps in Unit 1, got ${steps.length}`);

    const page = await launchStudioPage(browser, studio.url);
    try {
      await waitForStudyPathReady(page);
      const info = await page.eval((stepTitles) => {
        const root = document.getElementById("viewStudyPath");
        const stepEls = root.querySelectorAll("[data-step-id]");
        const locked = [...root.querySelectorAll("[disabled], .locked, [data-locked='true']")].filter((el) =>
          /daily cap|locked until tomorrow|come back tomorrow/i.test(el.textContent || "")
        );
        const text = root.textContent || "";
        const missingTitles = stepTitles.filter((t) => !text.includes(t));
        return { count: stepEls.length, lockedCount: locked.length, missingTitles };
      }, steps.map((s) => s.title));
      assert.equal(info.lockedCount, 0, "Unit 1 must have zero daily-cap locks");
      assert.deepEqual(info.missingTitles, [], "All 13 step titles must render in #viewStudyPath");
      assert.equal(info.count, 13);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F02-04", "tier1", "F02 Clicking a Study Path lab step opens #conceptLabModal for matching grammar_id", async ({ browser, studio }) => {
    const { steps } = await getAllSteps(studio.url);
    const labStep = steps.find((s) => s.type === "lab" && s.grammar_id);
    assert.ok(labStep, "No lab step found in Unit 1");
    const labApi = await apiJson(studio.url, `/api/japanese/labs/${encodeURIComponent(labStep.grammar_id)}`);
    assert.equal(labApi.status, 200);

    const page = await launchStudioPage(browser, studio.url);
    try {
      await waitForStudyPathReady(page);
      const clicked = await page.eval((step) => {
        const root = document.getElementById("viewStudyPath");
        const container = root.querySelector(`[data-step-id="${step.id}"]`);
        if (!container) return false;
        const btn =
          container.querySelector(".step-action-btn") ||
          container.querySelector(`[data-action="open-step"], button[data-step-id="${step.id}"]`) ||
          [...container.querySelectorAll("button")].find((b) =>
            /open|start|lab/i.test(b.textContent || "")
          );
        if (!btn) return false;
        btn.click();
        return true;
      }, labStep);
      assert.equal(clicked, true, `Failed to click lab step ${labStep.id}`);
      await waitForConceptLabOpen(page);
      const modalTitle = await page.eval(() => document.getElementById("labModalTitle")?.textContent || "");
      const modalTxt = await page.eval(() => document.getElementById("conceptLabModal").textContent || "");
      assert.equal(modalTitle.trim(), labApi.data.concept.title.trim(), "Opened lab title must match step grammar_id");
      assert.ok(
        modalTxt.includes((labApi.data.lab.hook_conflict || labApi.data.concept.mental_model).slice(0, 20)),
        "Opened lab body must match step grammar_id content"
      );
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F02-05", "tier1", "F02 Clicking a Study Path passage step loads target passage & mode in #viewReader", async ({ browser, studio }) => {
    const { steps } = await getAllSteps(studio.url);
    const passStep = steps.find(
      (s) => (s.type === "passage" || s.type === "reading" || s.type === "listening") && s.passage_id
    );
    assert.ok(passStep, "No passage step found in Unit 1");

    const page = await launchStudioPage(browser, studio.url);
    try {
      await waitForStudyPathReady(page);
      const clicked = await page.eval((step) => {
        const root = document.getElementById("viewStudyPath");
        const container = root.querySelector(`[data-step-id="${step.id}"]`);
        const btn = container
          ? container.querySelector(".step-action-btn") || container.querySelector("button")
          : null;
        if (!btn) return false;
        btn.click();
        return true;
      }, passStep);
      assert.equal(clicked, true, `Could not launch passage step ${passStep.id}`);
      await page.waitForSelector("#viewReader:not(.hidden)");
      await page.waitFor(
        (pid) => document.getElementById("passageSelect")?.value === pid,
        { message: "Reader did not switch to passage step passage_id" },
        passStep.passage_id
      );
      if (passStep.mode) {
        const modeActive = await page.eval(
          (m) => document.querySelector(`.seg-btn[data-mode="${m}"]`)?.classList.contains("active"),
          passStep.mode
        );
        assert.equal(modeActive, true, `Expected Reader mode ${passStep.mode}`);
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F02-06", "tier1", "F02 Clicking a Study Path practice step opens #viewPractice for target drill_set", async ({ browser, studio }) => {
    const { steps } = await getAllSteps(studio.url);
    const pracStep = steps.find(
      (s) =>
        (s.type === "practice" || s.type === "drill" || s.type === "drills" || s.type === "drill_set") &&
        s.drill_set
    );
    assert.ok(pracStep, "No practice step found in Unit 1");
    const setDrills = await getAllDrills(studio.url, `set=${encodeURIComponent(pracStep.drill_set)}`);
    assert.ok(setDrills.drills.length > 0, `No drills found for set ${pracStep.drill_set}`);

    const page = await launchStudioPage(browser, studio.url);
    try {
      await waitForStudyPathReady(page);
      const clicked = await page.eval((step) => {
        const root = document.getElementById("viewStudyPath");
        const container = root.querySelector(`[data-step-id="${step.id}"]`);
        const btn = container
          ? container.querySelector(".step-action-btn") || container.querySelector("button")
          : null;
        if (!btn) return false;
        btn.click();
        return true;
      }, pracStep);
      assert.equal(clicked, true, `Could not launch practice step ${pracStep.id}`);
      await page.waitForSelector("#viewPractice:not(.hidden)");
      await page.waitFor(() => {
        const v = document.getElementById("viewPractice");
        return Boolean(v && !/Loading/i.test(v.textContent || "") && v.querySelector(".drill-card"));
      }, { message: "#viewPractice did not finish loading target drill set" });
      const loaded = await page.eval(() => ({
        setVal: document.getElementById("practiceSetSelect")?.value || "",
        text: document.getElementById("viewPractice")?.textContent || "",
      }));
      assert.equal(loaded.setVal, pracStep.drill_set);
      assert.ok(loaded.text.includes(pracStep.drill_set));
      assert.ok(loaded.text.includes(setDrills.drills[0].prompt.slice(0, 15)));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F03: concept-labs.json 6 deep labs (6) ===
  DEEP_LAB_IDS.forEach((gid, idx) => {
    register(`T1-F03-0${idx + 1}`, "tier1", `F03 Deep Lab ${gid} returns has_deep_lab=true and renders in #conceptLabModal`, async ({ browser, studio }) => {
      const api = await apiJson(studio.url, `/api/japanese/labs/${encodeURIComponent(gid)}`);
      assert.equal(api.status, 200);
      assert.equal(api.data.ok, true);
      assert.equal(api.data.has_deep_lab, true, `${gid} must have has_deep_lab === true`);
      assert.ok(api.data.lab?.hook_conflict);
      assert.ok(api.data.lab?.mental_model_deep);
      assert.ok(api.data.lab?.axis_matrix?.rows?.length >= 1);
      assert.ok(api.data.lab?.contrast_pairs?.length >= 3);

      const page = await launchStudioPage(browser, studio.url);
      try {
        await openConceptLabFromGrammar(page, gid);
        const modalText = await page.eval(() => document.getElementById("labModalBody").textContent);
        assert.ok(modalText.length > 100, `${gid} modal body unexpectedly short`);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    });
  });

  // === F04: drills.json 48 Unit 1 drills (5) ===
  register("T1-F04-01", "tier1", "F04 GET /api/japanese/drills returns 48 drills across u1-arc-a..u1-arc-d", async ({ studio }) => {
    const data = await getAllDrills(studio.url);
    assert.equal(data.total, 48, `Expected 48 drills, got ${data.total}`);
    const sets = new Set(data.drills.map((d) => d.set));
    assert.deepEqual([...sets].sort(), ["u1-arc-a", "u1-arc-b", "u1-arc-c", "u1-arc-d"]);
  });

  register("T1-F04-02", "tier1", "F04 GET /api/japanese/drills?set=u1-arc-a..d filters accurately", async ({ studio }) => {
    for (const setId of ["u1-arc-a", "u1-arc-b", "u1-arc-c", "u1-arc-d"]) {
      const data = await getAllDrills(studio.url, `set=${setId}`);
      assert.ok(data.drills.length > 0, `Expected drills in ${setId}`);
      assert.ok(data.drills.every((d) => d.set === setId), `Non-matching set leaked into ${setId}`);
    }
  });

  register("T1-F04-03", "tier1", "F04 GET /api/japanese/drills?grammar=TK-4.4.4-noni returns only TK-4.4.4-noni drills", async ({ studio }) => {
    const data = await getAllDrills(studio.url, "grammar=TK-4.4.4-noni");
    assert.ok(data.drills.length > 0, "Expected TK-4.4.4-noni drills");
    assert.ok(data.drills.every((d) => d.grammar_id === "TK-4.4.4-noni"));
  });

  register("T1-F04-04", "tier1", "F04 GET /api/japanese/drills?mechanic=... covers all 5 mechanics", async ({ studio }) => {
    for (const mech of ["contrast", "cloze", "parsons", "spot_bug", "listening_seg"]) {
      const data = await getAllDrills(studio.url, `mechanic=${mech}`);
      assert.ok(data.drills.length > 0, `Expected drills for mechanic ${mech}`);
      assert.ok(data.drills.every((d) => d.mechanic === mech));
    }
  });

  register("T1-F04-05", "tier1", "F04 Unit 1 drills recycle struggled Kaishi vocabulary", async ({ studio }) => {
    const [drillsData, vocabRes] = await Promise.all([
      getAllDrills(studio.url),
      apiJson(studio.url, "/api/japanese/vocab"),
    ]);
    const wordsList = Array.isArray(vocabRes.data.words)
      ? vocabRes.data.words
      : Object.entries(vocabRes.data.words || {}).map(([lemma, w]) => ({ lemma, ...w }));
    const struggledSet = new Set(
      wordsList.filter((w) => w.struggled).map((w) => w.lemma)
    );
    const recycledAll = drillsData.drills.flatMap((d) => d.recycled_vocab || []);
    assert.ok(recycledAll.length >= 20, "Expected recycled_vocab populated across drills");
    const struggledHits = recycledAll.filter((v) => struggledSet.has(v));
    assert.ok(struggledHits.length >= 10, `Expected >=10 struggled Kaishi vocab hits in drills, got ${struggledHits.length}`);
  });

  // === F05: Auto-created study-state.json & friction-log.json (5) ===
  register("T1-F05-01", "tier1", "F05 Fresh workspace auto-creates study-state.json on GET /api/japanese/study-path", async () => {
    const iso = await startStudio({
      forceIsolated: true,
      seedMutator: ({ dataDir }) => {
        fs.rmSync(path.join(dataDir, "study-state.json"), { force: true });
      },
    });
    try {
      const statePath = path.join(iso.dataDir, "study-state.json");
      assert.equal(fs.existsSync(statePath), false);
      const res = await apiJson(iso.url, "/api/japanese/study-path");
      assert.equal(res.status, 200);
      assert.equal(fs.existsSync(statePath), true, "study-state.json should be auto-created");
      assert.ok(res.data.study_state?.cursor);
    } finally {
      await iso.close();
    }
  });

  register("T1-F05-02", "tier1", "F05 Fresh workspace auto-creates friction-log.json on POST /progress/telemetry", async () => {
    const iso = await startStudio({
      forceIsolated: true,
      seedMutator: ({ dataDir }) => {
        fs.rmSync(path.join(dataDir, "friction-log.json"), { force: true });
      },
    });
    try {
      const flPath = path.join(iso.dataDir, "friction-log.json");
      assert.equal(fs.existsSync(flPath), false);
      const res = await apiJson(iso.url, "/api/japanese/progress/telemetry", {
        method: "POST",
        body: { category: "word_lookup", passage_id: "01-rainy-bakery-cat", lemma: "雨" },
      });
      assert.equal(res.status, 200);
      assert.equal(fs.existsSync(flPath), true, "friction-log.json should be auto-created");
      assert.equal(res.data.totals.word_lookup, 1);
    } finally {
      await iso.close();
    }
  });

  register("T1-F05-03", "tier1", "F05 POST /progress/step records completed_steps and survives reload", async ({ browser, studio }) => {
    const { steps } = await getAllSteps(studio.url);
    const step1 = steps[0];
    const step2 = steps[1];
    const res = await apiJson(studio.url, "/api/japanese/progress/step", {
      method: "POST",
      body: { step_id: step1.id, completed: true, next_cursor: { step_id: step2.id } },
    });
    assert.equal(res.status, 200);
    assert.ok(res.data.study_state.completed_steps.includes(step1.id));

    const page = await launchStudioPage(browser, studio.url);
    try {
      await waitForStudyPathReady(page);
      const check = await apiJson(studio.url, "/api/japanese/study-path");
      assert.ok(check.data.study_state.completed_steps.includes(step1.id));
      assert.equal(check.data.study_state.cursor.step_id, step2.id);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F05-04", "tier1", "F05 POST /progress/cursor persists partial cursor across GET /study-path", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/progress/cursor", {
      method: "POST",
      body: { passage_id: "02-kyoto-curry-shop", sentence_idx: 4, drill_set: "u1-arc-b", drill_idx: 3 },
    });
    assert.equal(res.status, 200);
    const sp = await apiJson(studio.url, "/api/japanese/study-path");
    assert.equal(sp.data.study_state.cursor.passage_id, "02-kyoto-curry-shop");
    assert.equal(sp.data.study_state.cursor.sentence_idx, 4);
    assert.equal(sp.data.study_state.cursor.drill_set, "u1-arc-b");
    assert.equal(sp.data.study_state.cursor.drill_idx, 3);
  });

  register("T1-F05-05", "tier1", "F05 POST /progress/drill hit updates drill_srs streak, interval_days & due_at", async ({ studio }) => {
    const { drills } = await getAllDrills(studio.url);
    const d = drills[0];
    const res = await apiJson(studio.url, "/api/japanese/progress/drill", {
      method: "POST",
      body: { drill_id: d.id, correct: true, mechanic: d.mechanic, grammar_id: d.grammar_id },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.ok, true);
    assert.ok(res.data.srs.streak >= 1);
    assert.ok([1, 3, 7, 14, 30].includes(res.data.srs.interval_days));
    assert.ok(Date.parse(res.data.srs.due_at) > Date.now() - 60000);
  });

  // === F06: Zero-Spoiler Question Hygiene (5) ===
  register("T1-F06-01", "tier1", "F06 Zero-spoiler: no Distractor:/Wrong:/Incorrect:/Answer: prefixes in MCQ options", async ({ studio }) => {
    const { drills } = await getAllDrills(studio.url);
    for (const d of drills) {
      if (d.mechanic === "parsons") continue;
      for (const opt of d.options || []) {
        assert.equal(SPOILER_LABEL_RE.test(opt), false, `Spoiler leaked in ${d.id} option: "${opt}"`);
      }
    }
  });

  register("T1-F06-02", "tier1", "F06 Every MCQ drill has 3–4 unique non-empty options", async ({ studio }) => {
    const { drills } = await getAllDrills(studio.url);
    for (const d of drills) {
      if (d.mechanic === "parsons") continue;
      assert.ok(Array.isArray(d.options) && d.options.length >= 3 && d.options.length <= 4, `${d.id} option count invalid`);
      const trimmed = d.options.map((o) => String(o).trim());
      assert.ok(trimmed.every((o) => o.length > 0), `${d.id} has empty option`);
      assert.equal(new Set(trimmed).size, trimmed.length, `${d.id} has duplicate options`);
    }
  });

  register("T1-F06-03", "tier1", "F06 Every MCQ drill has valid answer_index and non-empty explanation", async ({ studio }) => {
    const { drills } = await getAllDrills(studio.url);
    for (const d of drills) {
      assert.ok(typeof d.explanation === "string" && d.explanation.trim().length > 0, `${d.id} missing explanation`);
      if (d.mechanic === "parsons") continue;
      assert.ok(
        Number.isInteger(d.answer_index) && d.answer_index > -1 && d.answer_index < d.options.length,
        `${d.id} invalid answer_index=${d.answer_index}`
      );
    }
  });

  register("T1-F06-04", "tier1", "F06 Practice DOM hides explanation & contains no spoiler attributes before answering", async ({ browser, studio }) => {
    const { drills } = await getAllDrills(studio.url, "set=u1-arc-a");
    const first = drills[0];
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.eval((setId) => window.LanguageStudio.startPractice({ set: setId }), "u1-arc-a");
      await page.waitForSelector("#viewPractice:not(.hidden)");
      await page.waitFor(() => document.querySelectorAll("#viewPractice button").length >= 3);
      const domCheck = await page.eval((exp, spoilerSrc) => {
        const view = document.getElementById("viewPractice");
        const visibleText = view.innerText || "";
        const spoilerAttr = view.querySelector('[data-correct="true"], [data-is-answer="true"]');
        const spoilerRe = new RegExp(spoilerSrc, "i");
        return {
          explanationVisible: visibleText.includes(exp),
          hasSpoilerAttr: Boolean(spoilerAttr),
          hasSpoilerText: spoilerRe.test(visibleText),
        };
      }, first.explanation, SPOILER_LABEL_RE.source);
      assert.equal(domCheck.explanationVisible, false, "Explanation must NOT be visible before answering");
      assert.equal(domCheck.hasSpoilerAttr, false, "DOM must not expose data-correct='true' spoiler");
      assert.equal(domCheck.hasSpoilerText, false, "DOM must not expose spoiler labels");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F06-05", "tier1", "F06 Every parsons drill has >=3 blocks and valid answer_order/alt_orders permutations", async ({ studio }) => {
    const { drills } = await getAllDrills(studio.url, "mechanic=parsons");
    assert.ok(drills.length >= 4, "Expected parsons drills in Unit 1");
    for (const d of drills) {
      assert.ok(Array.isArray(d.blocks) && d.blocks.length >= 3, `${d.id} needs >=3 blocks`);
      const expected = [...Array(d.blocks.length).keys()];
      assert.deepEqual([...d.answer_order].sort((a, b) => a - b), expected, `${d.id} answer_order not permutation`);
      for (const alt of d.alt_orders || []) {
        assert.deepEqual([...alt].sort((a, b) => a - b), expected, `${d.id} alt_order not permutation`);
      }
    }
  });

  // === F07: Forward-Compatible Narrative Framing (5) ===
  register("T1-F07-01", "tier1", "F07 #conceptLabModal renders hook_conflict narrative section on deep labs", async ({ browser, studio }) => {
    const api = await apiJson(studio.url, "/api/japanese/labs/TK-3.8-verb-particles");
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-3.8-verb-particles");
      const text = await page.eval(() => document.getElementById("labModalBody").textContent);
      assert.ok(text.includes(api.data.lab.hook_conflict.slice(0, 20)), "hook_conflict text not rendered");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F07-02", "tier1", "F07 #conceptLabModal renders mental_model_deep and foreshadowing sections", async ({ browser, studio }) => {
    const api = await apiJson(studio.url, "/api/japanese/labs/TK-4.4.4-noni");
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-4.4.4-noni");
      const text = await page.eval(() => document.getElementById("labModalBody").textContent);
      assert.ok(text.includes(api.data.lab.mental_model_deep.slice(0, 20)), "mental_model_deep not rendered");
      assert.ok(text.includes(api.data.lab.foreshadowing.slice(0, 20)), "foreshadowing not rendered");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F07-03", "tier1", "F07 #conceptLabModal renders 2D axis_matrix table with columns & rows", async ({ browser, studio }) => {
    const api = await apiJson(studio.url, "/api/japanese/labs/TK-4.5.5-teiku-tekuru");
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-4.5.5-teiku-tekuru");
      const matrixInfo = await page.eval(() => {
        const body = document.getElementById("labModalBody");
        const table = body.querySelector("table");
        return {
          hasTable: Boolean(table),
          rows: table ? table.querySelectorAll("tr").length : 0,
          text: body.textContent || "",
        };
      });
      assert.equal(matrixInfo.hasTable, true, "2D axis_matrix should render a <table>");
      assert.ok(matrixInfo.rows >= api.data.lab.axis_matrix.rows.length);
      assert.ok(matrixInfo.text.includes(api.data.lab.axis_matrix.title));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F07-04", "tier1", "F07 #conceptLabModal renders Inside / Edge / Outside contrast_pairs", async ({ browser, studio }) => {
    const api = await apiJson(studio.url, "/api/japanese/labs/TK-4.13-trying");
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-4.13-trying");
      const text = await page.eval(() => document.getElementById("labModalBody").textContent);
      for (const b of ["inside", "edge", "outside"]) {
        if (api.data.lab.contrast_pairs.some((p) => p.boundary === b)) {
          assert.ok(new RegExp(b, "i").test(text), `Boundary ${b} missing from modal DOM`);
        }
      }
      assert.ok(text.includes(api.data.lab.contrast_pairs[0].jp));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T1-F07-05", "tier1", "F07 #conceptLabModal renders jlab_examples and auto-collected passage_examples", async ({ browser, studio }) => {
    const api = await apiJson(studio.url, "/api/japanese/labs/TK-4.4.4-noni");
    assert.ok(api.data.passage_examples.length >= 1);
    assert.ok(api.data.lab.jlab_examples.length >= 1);

    const page = await launchStudioPage(browser, studio.url);
    try {
      await openConceptLabFromGrammar(page, "TK-4.4.4-noni");
      const text = await page.eval(() => document.getElementById("labModalBody").textContent);
      assert.ok(text.includes(api.data.lab.jlab_examples[0].jp), "jlab_examples missing");
      assert.ok(text.includes(api.data.passage_examples[0].translation.slice(0, 18)), "passage_examples missing");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });
}
