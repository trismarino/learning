/**
 * Tier 5: White-Box Adversarial Coverage Hardening (T5-01..T5-16).
 * Covers DOM XSS sinks, Cloze '$' replacement, async sequence/lock races,
 * popover geometry on short viewports, focus traps, Escape/modifier/Space a11y,
 * detached pin recovery, Parsons duplicate-text grading, empty filter reset,
 * and responsive/contrast edge cases.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  apiJson,
  contrastRatio,
  getAllDrills,
  launchStudioPage,
  setTheme,
  switchView,
} from "../lib/helpers.mjs";
import { startStudio } from "../lib/studio_harness.mjs";

function seedKoreanTrack({ tmpRoot }) {
  const koData = path.join(tmpRoot, "korean", "data");
  fs.mkdirSync(koData, { recursive: true });
  fs.writeFileSync(
    path.join(koData, "grammar-map.json"),
    JSON.stringify({ schema_version: "1.0", language: "korean", chapters: [], concepts: [] })
  );
}
import {
  clickGrammarTokenInPassage,
  clickPracticeOption,
  openPassageInReader,
  startPracticeViaApiParams,
  submitPracticeAnswer,
  waitForConceptLabOpen,
  waitForNextBriefLoaded,
  waitForStudyPathReady,
} from "../lib/ui_helpers.mjs";

const XSS_PAYLOAD = "<img src=x onerror=window.__XSS_HIT__=1>";

async function dispatchKeyWithModifiers(page, key, modifiers = 0) {
  const isSpecial = key === "Tab" || key === "Enter" || key === "Escape";
  const keyCodes = { Tab: 9, Enter: 13, Escape: 27 };
  const codePoint = key.length === 1 ? key.toUpperCase().charCodeAt(0) : keyCodes[key] || 0;
  const code =
    key.length === 1
      ? key >= "0" && key <= "9"
        ? `Digit${key}`
        : `Key${key.toUpperCase()}`
      : key;
  await page.send("Input.dispatchKeyEvent", {
    type: isSpecial ? "rawKeyDown" : "keyDown",
    key,
    code,
    modifiers,
    windowsVirtualKeyCode: codePoint,
    nativeVirtualKeyCode: codePoint,
  });
  await page.send("Input.dispatchKeyEvent", {
    type: "keyUp",
    key,
    code,
    modifiers,
    windowsVirtualKeyCode: codePoint,
    nativeVirtualKeyCode: codePoint,
  });
  await page.sleep(60);
}

export function registerTier5Adversarial(register) {
  register("T5-01", "tier5", "DOM XSS Neutralization Across All Views & Modals", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.mockRoute((u, req) => u.includes("/api/japanese/") && req.method === "GET", async (req) => {
        const res = await fetch(req.url);
        const data = await res.json();
        if (req.url.endsWith("/study-path") && data.study_path?.units?.[0]) {
          data.study_path.units[0].title = `${XSS_PAYLOAD} Unit`;
          data.study_path.units[0].description = `${XSS_PAYLOAD} Desc`;
          const step = data.study_path.units[0].arcs?.[0]?.steps?.[0];
          if (step) {
            step.title = `${XSS_PAYLOAD} Step`;
            step.subtitle = `${XSS_PAYLOAD} Sub`;
          }
        } else if (req.url.includes("/api/japanese/grammar") && Array.isArray(data.concepts)) {
          const c = data.concepts[0];
          if (c) {
            c.title = `${XSS_PAYLOAD} Grammar`;
            c.section = `${XSS_PAYLOAD}`;
            c.jlpt_band = `${XSS_PAYLOAD}`;
            c.exposure_count = XSS_PAYLOAD;
            c.mental_model = `${XSS_PAYLOAD} Model`;
            c.core_forms = `${XSS_PAYLOAD} Forms`;
            c.patterns = [XSS_PAYLOAD];
            c.variation_axes = [XSS_PAYLOAD];
          }
        } else if (req.url.includes("/api/japanese/vocab") && data.words) {
          const firstKey = Object.keys(data.words)[0];
          if (firstKey) {
            data.words[firstKey].reading = XSS_PAYLOAD;
            data.words[firstKey].meanings = [XSS_PAYLOAD];
            data.words[firstKey].exposure_count = XSS_PAYLOAD;
          }
        } else if (req.url.includes("/api/japanese/drills") && Array.isArray(data.drills)) {
          const d = data.drills.find((x) => x.mechanic === "contrast") || data.drills[0];
          if (d) {
            d.prompt = `${XSS_PAYLOAD} Prompt`;
            d.explanation = `${XSS_PAYLOAD} Explain`;
            d.options = [`${XSS_PAYLOAD} A`, `${XSS_PAYLOAD} B`, `${XSS_PAYLOAD} C`];
          }
        } else if (req.url.includes("/api/japanese/passages/")) {
          if (data.passage) {
            data.passage.title = `${XSS_PAYLOAD} Title`;
            data.passage.title_en = `${XSS_PAYLOAD} EN`;
            data.passage.summary = `${XSS_PAYLOAD} Sum`;
            const s = data.passage.sentences?.[0];
            if (s) {
              s.translation = `${XSS_PAYLOAD} Trans`;
              s.literal = `${XSS_PAYLOAD} Lit`;
              const t = s.tokens?.[0];
              if (t) {
                t.gloss = XSS_PAYLOAD;
                t.core_meaning = XSS_PAYLOAD;
                t.grammar_note = XSS_PAYLOAD;
              }
            }
          }
        } else if (req.url.endsWith("/next-brief")) {
          data.markdown = `# Brief\n${XSS_PAYLOAD}`;
          data.summary = { completed_steps: 0, custom_field: XSS_PAYLOAD };
        }
        return { status: res.status, body: data };
      });

      await page.reload();
      await waitForStudyPathReady(page);

      await switchView(page, "reader");
      await page.waitForSelector("#passageCanvas .sentence-row");
      await page.click("#translationsBtn");
      await page.click("#passageCanvas .tok:not(.punct)");
      await page.sleep(80);

      await startPracticeViaApiParams(page, { set: "u1-arc-a", mechanic: "contrast" });
      await clickPracticeOption(page, 0);
      await submitPracticeAnswer(page, "button");

      await switchView(page, "grammar");
      await page.waitForSelector("#grammarList .grammar-card");

      await switchView(page, "vocab");
      await page.waitForSelector("#vocabGrid .vocab-card");

      await page.click("#openNextBriefBtn");
      await waitForNextBriefLoaded(page);
      await page.sleep(100);

      const xssHit = await page.eval(() => window.__XSS_HIT__);
      assert.equal(xssHit, undefined, "XSS payload must never execute");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T5-02", "tier5", "Cloze Option Containing '$&$&' Renders Literally Without Replacement Expansion", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.mockRoute("/api/japanese/drills", async (req) => {
        if (req.method !== "GET") return { status: 200, body: { ok: true } };
        return {
          status: 200,
          body: {
            ok: true,
            language: "japanese",
            drills: [
              {
                id: "t5-cloze-dollar",
                set: "u1-arc-a",
                grammar_id: "TK-3.8-verb-particles",
                mechanic: "cloze",
                prompt: "Choose the literal token.",
                sentence_with_blank: "Price is ____ today.",
                options: ["$&$&", "foo", "bar"],
                answer_index: 0,
                explanation: "Literal dollar signs must not expand.",
                audio_when: "feedback",
              },
            ],
            total: 1,
            drill_srs: {},
            cursor: {},
          },
        };
      });
      await startPracticeViaApiParams(page, { set: "u1-arc-a" });
      await clickPracticeOption(page, 0);
      const rendered = await page.eval(() => ({
        blank: document.querySelector(".cloze-blank")?.textContent || "",
        stem: document.querySelector(".drill-jp-stem")?.textContent || "",
      }));
      assert.equal(rendered.blank, "$&$&");
      assert.equal(rendered.stem, "Price is $&$& today.");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T5-03", "tier5", "Next Brief Sequence Token Discards Delayed Stale Response", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      let callNum = 0;
      await page.mockRoute("/api/japanese/next-brief", async () => {
        callNum += 1;
        const myCall = callNum;
        if (myCall === 1) {
          await page.sleep(350);
          return { status: 200, body: { ok: true, summary: { completed_steps: 1 }, markdown: "STALE_BRIEF_1" } };
        }
        return { status: 200, body: { ok: true, summary: { completed_steps: 2 }, markdown: "FRESH_BRIEF_2" } };
      });
      await page.click("#openNextBriefBtn");
      await page.sleep(40);
      await page.click("#nextBriefRefreshBtn");
      await page.waitFor(() => (document.getElementById("nextBriefMarkdown")?.textContent || "").includes("FRESH_BRIEF_2"));
      await page.sleep(420);
      const md = await page.eval(() => document.getElementById("nextBriefMarkdown")?.textContent || "");
      assert.equal(md.includes("FRESH_BRIEF_2"), true);
      assert.equal(md.includes("STALE_BRIEF_1"), false);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T5-04", "tier5", "Rapid Language Switch Discards Delayed Japanese Passages Response", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true, seedMutator: seedKoreanTrack });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await waitForStudyPathReady(page);
        // Switch to korean first cleanly, then switch japanese (delayed) -> korean (fast)
        await page.select("#langSelect", "korean");
        await page.waitFor(() => /No Study Path Yet for korean/i.test(document.getElementById("viewStudyPath")?.textContent || ""));

        await page.mockRoute("/api/japanese/passages", async (req) => {
          if (req.url.endsWith("/api/japanese/passages")) {
            await page.sleep(350);
          }
          const res = await fetch(req.url);
          return { status: res.status, body: await res.text() };
        });

        await page.select("#langSelect", "japanese");
        await page.sleep(40);
        await page.select("#langSelect", "korean");
        await page.sleep(450);

        const stateAfter = await page.eval(() => ({
          lang: window.LanguageStudio.getState().lang,
          selectVal: document.getElementById("langSelect")?.value,
          hasCurrentPassage: Boolean(window.LanguageStudio.getState().currentPassage),
          spText: document.getElementById("viewStudyPath")?.textContent || "",
        }));
        assert.equal(stateAfter.lang, "korean");
        assert.equal(stateAfter.selectVal, "korean");
        assert.equal(stateAfter.hasCurrentPassage, false);
        assert.ok(/No Study Path Yet for korean/i.test(stateAfter.spText));
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T5-05", "tier5", "Concept Lab Out-of-Order Fetch & Escape-While-Loading Guards", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.mockRoute("/api/japanese/labs/TK-3.8-verb-particles", async (req) => {
        await page.sleep(350);
        const res = await fetch(req.url);
        return { status: res.status, body: await res.text() };
      });

      await page.eval(() => {
        window.LanguageStudio.openLab("TK-3.8-verb-particles");
      });
      await page.sleep(40);
      await page.eval(() => {
        window.LanguageStudio.openLab("TK-4.4.4-noni");
      });
      await waitForConceptLabOpen(page);
      await page.sleep(420);

      const titleAfterRace = await page.eval(() => document.getElementById("labModalTitle")?.textContent || "");
      assert.ok(/のに|Contrast/i.test(titleAfterRace), `Expected TK-4.4.4 title, got ${titleAfterRace}`);

      await page.press("Escape");
      await page.waitFor(() => document.getElementById("conceptLabModal")?.classList.contains("hidden"));

      // Part 2: Open delayed TK-3.8, press Escape immediately while loading -> stays closed & unpopulated
      await page.eval(() => {
        window.LanguageStudio.openLab("TK-3.8-verb-particles");
      });
      await page.sleep(40);
      await page.press("Escape");
      await page.waitFor(() => document.getElementById("conceptLabModal")?.classList.contains("hidden"));
      await page.sleep(420);

      const afterCloseRace = await page.eval(() => ({
        hidden: document.getElementById("conceptLabModal")?.classList.contains("hidden"),
        bodyText: document.getElementById("labModalBody")?.textContent || "",
      }));
      assert.equal(afterCloseRace.hidden, true);
      assert.equal(afterCloseRace.bodyText.includes("The Friction / Conflict"), false);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T5-06", "tier5", "Practice Double-Enter In-Flight Lock & Filter-Change Audio Race Guard", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const arcA = await getAllDrills(iso.url, "set=u1-arc-a");
      const firstAudio = arcA.drills[0].audio;
      const page = await launchStudioPage(browser, iso.url);
      try {
        await page.mockRoute("/api/japanese/progress/drill", async (req) => {
          await page.sleep(300);
          const res = await fetch(req.url, {
            method: req.method,
            headers: { "Content-Type": "application/json" },
            body: req.postData || "{}",
          });
          return { status: res.status, body: await res.text() };
        });

        await startPracticeViaApiParams(page, { set: "u1-arc-a" });
        await page.eval(() => {
          window.__E2E_AUDIO_PLAYS__ = [];
        });
        await clickPracticeOption(page, 0);
        await page.press("Enter");
        await page.press("Enter");

        await page.waitFor(() => Boolean(document.querySelector("#viewPractice #drillFeedback")));
        await page.sleep(100);
        const afterDoubleEnter = await page.eval(() => ({
          head: document.querySelector("#viewPractice .drill-head-right")?.textContent || "",
          hasFeedback: Boolean(document.querySelector("#viewPractice #drillFeedback")),
          plays: window.__E2E_AUDIO_PLAYS__.length,
        }));
        assert.ok(afterDoubleEnter.head.includes("Drill 1 /"), `Double-Enter skipped drill: ${afterDoubleEnter.head}`);
        assert.equal(afterDoubleEnter.hasFeedback, true);
        assert.equal(afterDoubleEnter.plays, 1);

        // Part 2: Reset to u1-arc-a, submit drill 1, immediately switch #practiceSetSelect to u1-arc-b
        await startPracticeViaApiParams(page, { set: "u1-arc-a" });
        await page.eval(() => {
          window.__E2E_AUDIO_PLAYS__ = [];
        });
        await clickPracticeOption(page, 0);
        await page.press("Enter");
        await page.select("#practiceSetSelect", "u1-arc-b");
        await page.sleep(420);

        const afterFilterSwitch = await page.eval((staleAudio) => ({
          setVal: document.getElementById("practiceSetSelect")?.value || "",
          cardText: document.querySelector("#viewPractice .drill-head-left")?.textContent || "",
          stalePlayed: window.__E2E_AUDIO_PLAYS__.some((p) => (p.src || "").includes(staleAudio)),
        }), firstAudio);
        assert.equal(afterFilterSwitch.setVal, "u1-arc-b");
        assert.ok(afterFilterSwitch.cardText.includes("u1-arc-b"));
        assert.equal(afterFilterSwitch.stalePlayed, false, "Stale set audio must not play after filter change");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T5-07", "tier5", "Finish Passage Button Double-Click Lock Prevents Double Logging", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        let postCount = 0;
        await page.mockRoute("/api/japanese/progress/passage", async (req) => {
          postCount += 1;
          await page.sleep(250);
          const res = await fetch(req.url, {
            method: req.method,
            headers: { "Content-Type": "application/json" },
            body: req.postData || "{}",
          });
          return { status: res.status, body: await res.text() };
        });

        await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
        await page.waitForSelector("#finishBtn");
        await page.eval(() => {
          const btn = document.getElementById("finishBtn");
          btn.click();
          btn.click();
        });
        await page.waitFor(() => {
          const btn = document.getElementById("finishBtn");
          const toast = document.getElementById("toast");
          return Boolean(btn && !btn.disabled && toast && !toast.classList.contains("hidden"));
        });
        await page.sleep(150);

        const statsRes = await apiJson(iso.url, "/api/japanese/stats");
        assert.equal(postCount, 1, `Expected 1 POST /progress/passage, got ${postCount}`);
        assert.equal(statsRes.data.today_sentences, 20, `Expected 20 today_sentences, got ${statsRes.data.today_sentences}`);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T5-08", "tier5", "selectPassage & loadGrammarView Sequence/Language Race Guards", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true, seedMutator: seedKoreanTrack });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await openPassageInReader(page, "02-kyoto-curry-shop", "reading");

        await page.mockRoute("/api/japanese/passages/01-rainy-bakery-cat", async (req) => {
          await page.sleep(350);
          const res = await fetch(req.url);
          return { status: res.status, body: await res.text() };
        });
        await page.mockRoute("/api/japanese/grammar", async (req) => {
          await page.sleep(350);
          const res = await fetch(req.url);
          return { status: res.status, body: await res.text() };
        });

        await page.select("#passageSelect", "01-rainy-bakery-cat");
        await page.sleep(40);
        await page.select("#passageSelect", "03-star-carrying-train");
        await page.waitFor(() => /03-star-carrying-train/.test(document.getElementById("passageSelect")?.value || "") &&
          /星を乗せる|Star/i.test(document.getElementById("passageCanvas")?.textContent || ""));
        await page.sleep(420);

        const passageState = await page.eval(() => ({
          selVal: document.getElementById("passageSelect")?.value || "",
          titleEn: document.querySelector(".passage-title-en")?.textContent || "",
        }));
        assert.equal(passageState.selVal, "03-star-carrying-train");
        assert.ok(/Star/i.test(passageState.titleEn));

        // Part 2: Switch to Grammar Map (starts delayed japanese /grammar), immediately switch language to korean
        await page.click('.nav-tab[data-view="grammar"]');
        await page.sleep(40);
        await page.select("#langSelect", "korean");
        await page.sleep(480);

        const gramState = await page.eval(() => ({
          lang: window.LanguageStudio.getState().lang,
          cardsText: document.getElementById("grammarList")?.textContent || "",
        }));
        assert.equal(gramState.lang, "korean");
        assert.equal(gramState.cardsText.includes("TK-"), false, "Japanese grammar cards leaked into Korean view");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T5-09", "tier5", "Word Popover Geometry Across Desktop, Mobile, and Short 390x340 Viewports", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      for (const vp of [
        { width: 1280, height: 800 },
        { width: 390, height: 844 },
        { width: 390, height: 340 },
      ]) {
        await page.setViewport(vp.width, vp.height);
        await page.sleep(80);
        // Test first (top), middle, and last (bottom) content tokens with tall SVG/image
        const tokenIndices = await page.eval(() => {
          const all = [...document.querySelectorAll("#passageCanvas .tok:not(.punct)")];
          if (all.length === 0) return [];
          return [...new Set([0, Math.floor(all.length / 2), Math.max(0, all.length - 1)])];
        });
        assert.ok(tokenIndices.length >= 2);

        for (const tIdx of tokenIndices) {
          const anchorBox = await page.eval(async (idx) => {
            const toks = [...document.querySelectorAll("#passageCanvas .tok:not(.punct)")];
            const el = toks[idx];
            if (!el) return null;
            el.scrollIntoView({ behavior: "instant", block: "center" });
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            el.click();
            const r = el.getBoundingClientRect();
            return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
          }, tIdx);
          await page.waitFor(() => !document.getElementById("wordPopover")?.classList.contains("hidden"));

          const geom = await page.eval((vw, vh, aBox) => {
            const pop = document.getElementById("wordPopover").getBoundingClientRect();
            const audioEl = document.getElementById("audioBar");
            const audio = audioEl && !audioEl.classList.contains("hidden") ? audioEl.getBoundingClientRect() : null;
            const overlaps = (r1, r2) =>
              !(r1.right <= r2.left + 0.5 || r1.left >= r2.right - 0.5 || r1.bottom <= r2.top + 0.5 || r1.top >= r2.bottom - 0.5);
            return {
              pop: { left: pop.left, top: pop.top, right: pop.right, bottom: pop.bottom },
              inBounds: pop.left >= -0.5 && pop.top >= -0.5 && pop.right <= vw + 0.5 && pop.bottom <= vh + 0.5,
              overlapsAnchor: overlaps(pop, aBox),
              overlapsAudio: audio ? overlaps(pop, audio) : false,
            };
          }, vp.width, vp.height, anchorBox);

          assert.equal(geom.inBounds, true, `Popover out of bounds at ${vp.width}x${vp.height} tok=${tIdx}: ${JSON.stringify(geom)}`);
          assert.equal(geom.overlapsAnchor, false, `Popover overlapped anchor at ${vp.width}x${vp.height} tok=${tIdx}: ${JSON.stringify(geom)}`);
          assert.equal(geom.overlapsAudio, false, `Popover overlapped audioBar at ${vp.width}x${vp.height} tok=${tIdx}: ${JSON.stringify(geom)}`);
          await page.press("Escape");
        }
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T5-10", "tier5", "Tab / Shift+Tab Focus Trap Inside #conceptLabModal and #nextBriefModal", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await waitForStudyPathReady(page);
      // 1. Concept Lab modal focus trap
      await page.eval(() => window.LanguageStudio.openLab("TK-3.8-verb-particles"));
      await waitForConceptLabOpen(page);

      await page.eval(() => {
        const modal = document.getElementById("conceptLabModal");
        const focusables = [...modal.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
          .filter((el) => getComputedStyle(el).display !== "none" && el.getBoundingClientRect().width > 0);
        focusables[focusables.length - 1].focus();
      });
      await dispatchKeyWithModifiers(page, "Tab", 0);
      const labAfterTab = await page.eval(() => {
        const modal = document.getElementById("conceptLabModal");
        return {
          inside: modal.contains(document.activeElement),
          id: document.activeElement?.id || "",
        };
      });
      assert.equal(labAfterTab.inside, true, "Tab escaped #conceptLabModal");
      assert.equal(labAfterTab.id, "labCloseBtn");

      await dispatchKeyWithModifiers(page, "Tab", 8); // Shift+Tab wraps back to last
      const labAfterShiftTab = await page.eval(() => document.getElementById("conceptLabModal").contains(document.activeElement));
      assert.equal(labAfterShiftTab, true, "Shift+Tab escaped #conceptLabModal");
      await page.press("Escape");

      // 2. Next Brief modal focus trap
      await page.click("#openNextBriefBtn");
      await waitForNextBriefLoaded(page);
      await page.eval(() => {
        const modal = document.getElementById("nextBriefModal");
        const focusables = [...modal.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
          .filter((el) => getComputedStyle(el).display !== "none" && el.getBoundingClientRect().width > 0);
        focusables[focusables.length - 1].focus();
      });
      await dispatchKeyWithModifiers(page, "Tab", 0);
      const briefAfterTab = await page.eval(() => ({
        inside: document.getElementById("nextBriefModal").contains(document.activeElement),
        id: document.activeElement?.id || "",
      }));
      assert.equal(briefAfterTab.inside, true, "Tab escaped #nextBriefModal");
      assert.equal(briefAfterTab.id, "nextBriefCloseBtn");
      await dispatchKeyWithModifiers(page, "Tab", 8);
      const briefAfterShiftTab = await page.eval(() => document.getElementById("nextBriefModal").contains(document.activeElement));
      assert.equal(briefAfterShiftTab, true, "Shift+Tab escaped #nextBriefModal");
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T5-11", "tier5", "Escape Closes Modals/Popover When Input/Select Focused & Restores Visible Focus From Popover Lab", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      // 1. #conceptLabModal + focused #grammarSearch
      await switchView(page, "grammar");
      await page.eval(() => window.LanguageStudio.openLab("TK-3.8-verb-particles"));
      await waitForConceptLabOpen(page);
      await page.eval(() => document.getElementById("grammarSearch").focus());
      await page.press("Escape");
      assert.equal(await page.eval(() => document.getElementById("conceptLabModal").classList.contains("hidden")), true);

      // 2. #nextBriefModal + focused #grammarSearch
      await page.click("#openNextBriefBtn");
      await waitForNextBriefLoaded(page);
      await page.eval(() => document.getElementById("grammarSearch").focus());
      await page.press("Escape");
      assert.equal(await page.eval(() => document.getElementById("nextBriefModal").classList.contains("hidden")), true);

      // 3. #wordPopover + focused #speedSelect
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await clickGrammarTokenInPassage(page, "なのに");
      await page.eval(() => document.getElementById("speedSelect").focus());
      await page.press("Escape");
      assert.equal(await page.eval(() => document.getElementById("wordPopover").classList.contains("hidden")), true);

      // 4. #popOpenLabBtn -> Esc restores focus to visible connected element (not BODY / hidden button)
      await clickGrammarTokenInPassage(page, "なのに");
      await page.click("#popOpenLabBtn");
      await waitForConceptLabOpen(page);
      await page.press("Escape");
      await page.waitFor(() => document.getElementById("conceptLabModal").classList.contains("hidden"));
      const focusAfter = await page.eval(() => {
        const el = document.activeElement;
        const r = el ? el.getBoundingClientRect() : { width: 0, height: 0 };
        return {
          tag: el?.tagName || "",
          connected: Boolean(el?.isConnected),
          visible: r.width > 0 && r.height > 0,
        };
      });
      assert.notEqual(focusAfter.tag, "BODY", "Focus must not drop to BODY");
      assert.equal(focusAfter.connected, true);
      assert.equal(focusAfter.visible, true);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T5-12", "tier5", "Modifier Shortcuts (Ctrl+R/F/T/1) Ignored & Reader Space Does Not Hijack Focused Buttons", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await page.eval(() => {
        window.__E2E_AUDIO_PLAYS__ = [];
      });
      await dispatchKeyWithModifiers(page, "r", 2);
      await dispatchKeyWithModifiers(page, "f", 2);
      await dispatchKeyWithModifiers(page, "t", 2);
      const afterCtrlReader = await page.eval(() => ({
        plays: window.__E2E_AUDIO_PLAYS__.length,
        furi: window.LanguageStudio.getState().furigana,
        expanded: window.LanguageStudio.getState().expandedTranslations.size,
      }));
      assert.equal(afterCtrlReader.plays, 0);
      assert.equal(afterCtrlReader.furi, "all");
      assert.equal(afterCtrlReader.expanded, 0);

      // Space on focused #spotlightBtn toggles spotlight instead of playing audio
      await page.eval(() => document.getElementById("spotlightBtn").focus());
      await page.press("Space");
      const afterSpaceBtn = await page.eval(() => ({
        spotlightActive: document.getElementById("spotlightBtn").classList.contains("active"),
        plays: window.__E2E_AUDIO_PLAYS__.length,
      }));
      assert.equal(afterSpaceBtn.spotlightActive, false);
      assert.equal(afterSpaceBtn.plays, 0);

      // Ctrl+1 in Practice does not select option
      await startPracticeViaApiParams(page, { set: "u1-arc-a", mechanic: "contrast" });
      await dispatchKeyWithModifiers(page, "1", 2);
      const submitDisabled = await page.eval(() => document.getElementById("drillSubmitBtn")?.disabled);
      assert.equal(submitDisabled, true);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T5-13", "tier5", "Reader Pinned Popover Handles 'f' / 't' Re-Renders Without Detached Anchor", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await clickGrammarTokenInPassage(page, "なのに");

      for (const key of ["f", "t"]) {
        await page.press(key);
        const check = await page.eval(() => {
          const popHidden = document.getElementById("wordPopover").classList.contains("hidden");
          const pinned = document.querySelector("#passageCanvas .tok.pinned");
          return {
            popHidden,
            pinnedConnected: Boolean(pinned && pinned.isConnected),
          };
        });
        assert.ok(
          check.popHidden || check.pinnedConnected,
          `After '${key}', popover must either close or stay attached to a connected .tok.pinned`
        );
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T5-14", "tier5", "Parsons Grading Treats Identical Text From Duplicate Blocks as Correct", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.mockRoute("/api/japanese/drills", async (req) => {
        if (req.method !== "GET") return { status: 200, body: { ok: true } };
        return {
          status: 200,
          body: {
            ok: true,
            language: "japanese",
            drills: [
              {
                id: "t5-parsons-dup",
                set: "u1-arc-a",
                grammar_id: "TK-3.11.4-no-particle",
                mechanic: "parsons",
                prompt: "Assemble the sentence.",
                prompt_en: "Inside my book",
                blocks: ["私", "の", "本", "の", "中"],
                answer_order: [0, 1, 2, 3, 4],
                alt_orders: [],
                explanation: "Duplicate particles should be interchangeable.",
                audio_when: "feedback",
              },
            ],
            total: 1,
            drill_srs: {},
            cursor: {},
          },
        };
      });
      await startPracticeViaApiParams(page, { set: "u1-arc-a" });
      for (const idx of [0, 3, 2, 1, 4]) {
        await page.click(`#parsonsPool .parsons-block[data-block-idx="${idx}"]`);
      }
      await submitPracticeAnswer(page, "button");
      const fb = await page.eval(() => ({
        isCorrect: document.getElementById("drillFeedback")?.classList.contains("is-correct"),
        text: document.getElementById("drillFeedback")?.textContent || "",
      }));
      assert.equal(fb.isCorrect, true, `Expected duplicate-block order to grade correct, got: ${fb.text}`);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T5-15", "tier5", "Practice Empty-State 'Show All Drills' Clears All Filters & Restores Drills", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await startPracticeViaApiParams(page, { set: "u1-arc-a" });
      await page.select("#practiceGrammarSelect", "TK-4.5.5-teiku-tekuru");
      await page.select("#practiceMechanicSelect", "listening_seg");
      await page.waitForSelector("#drillResetFiltersBtn");
      await page.click("#drillResetFiltersBtn");
      await page.waitForSelector("#viewPractice .drill-card");
      const restored = await page.eval(() => ({
        setVal: document.getElementById("practiceSetSelect")?.value,
        gramVal: document.getElementById("practiceGrammarSelect")?.value,
        mechVal: document.getElementById("practiceMechanicSelect")?.value,
        reviewActive: document.getElementById("practiceReviewToggle")?.classList.contains("active"),
      }));
      assert.equal(restored.setVal, "all");
      assert.equal(restored.gramVal, "all");
      assert.equal(restored.mechVal, "all");
      assert.equal(restored.reviewActive, false);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T5-16", "tier5", "Responsive Wrapping (390px, 680px, 681px) & Active Step Badge Contrast in Both Themes", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      // 1. 390x844 unbroken 140-char token inside #nextBriefMarkdown
      await page.setViewport(390, 844);
      await page.mockRoute("/api/japanese/next-brief", async () => ({
        status: 200,
        body: { ok: true, summary: { completed_steps: 0 }, markdown: `# Brief\n${"A".repeat(140)}\n` },
      }));
      await page.click("#openNextBriefBtn");
      await waitForNextBriefLoaded(page);
      const wrapCheck = await page.eval(() => {
        const pre = document.getElementById("nextBriefMarkdown");
        return { scrollW: pre.scrollWidth, clientW: pre.clientWidth };
      });
      assert.ok(
        wrapCheck.scrollW <= wrapCheck.clientW + 1,
        `#nextBriefMarkdown overflowed at 390px: scrollW=${wrapCheck.scrollW} > clientW=${wrapCheck.clientW}`
      );
      await page.press("Escape");

      // 2. 680px & 681px zero horizontal overflow across all 5 views
      for (const w of [680, 681]) {
        await page.setViewport(w, 800);
        for (const v of ["study-path", "reader", "practice", "grammar", "vocab"]) {
          await switchView(page, v);
          await page.sleep(80);
          const ov = await page.eval(() => ({
            scrollW: document.documentElement.scrollWidth,
            innerW: window.innerWidth,
          }));
          assert.ok(ov.scrollW <= ov.innerW + 1, `Horizontal overflow at ${w}px in view=${v}: ${ov.scrollW} > ${ov.innerW}`);
        }
      }

      // 3. .step-row.current .meta-badge.accent distinct from row background + WCAG contrast in Light & Dark
      await page.setViewport(1280, 800);
      await switchView(page, "study-path");
      for (const theme of ["light", "dark"]) {
        await setTheme(page, theme);
        const badgeCheck = await page.eval(() => {
          const row = document.querySelector(".step-row.current");
          const badge = row?.querySelector(".meta-badge.accent");
          if (!row || !badge) return null;
          const rcs = getComputedStyle(row);
          const bcs = getComputedStyle(badge);
          return {
            rowBg: rcs.backgroundColor,
            badgeBg: bcs.backgroundColor,
            badgeFg: bcs.color,
            borderW: parseFloat(bcs.borderTopWidth) || 0,
          };
        });
        assert.ok(badgeCheck, `Missing .step-row.current .meta-badge.accent in ${theme}`);
        assert.notEqual(badgeCheck.badgeBg, badgeCheck.rowBg, `Badge bg collided with row bg in ${theme}`);
        assert.ok(badgeCheck.borderW >= 1, `Expected border >= 1px on active step badge in ${theme}`);
        const ratio = contrastRatio(badgeCheck.badgeFg, badgeCheck.badgeBg);
        assert.ok(ratio >= 4.5, `Badge contrast ${ratio} < 4.5 in ${theme}`);
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T5-17", "tier5", "Finish Passage Button vs Intra-Language selectPassage Async Race Guard", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await waitForStudyPathReady(page);
        await page.mockRoute("/api/japanese/progress/passage", async (req) => {
          await page.sleep(320);
          const res = await fetch(req.url, {
            method: req.method,
            headers: { "Content-Type": "application/json" },
            body: req.postData || "{}",
          });
          return { status: res.status, body: await res.text() };
        });

        await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
        await page.waitForSelector("#finishBtn");
        await page.click("#finishBtn");
        await page.sleep(40);
        await page.select("#passageSelect", "02-kyoto-curry-shop");

        await page.waitFor(() => {
          const btn = document.getElementById("finishBtn");
          const cur = window.LanguageStudio.getState().currentPassage;
          return Boolean(btn && !btn.disabled && cur && cur.id === "02-kyoto-curry-shop");
        });
        await page.sleep(150);

        const afterFinishSwitch = await page.eval(() => {
          const st = window.LanguageStudio.getState();
          const ws = st.wordStates || {};
          return {
            curId: st.currentPassage?.id || "",
            selVal: document.getElementById("passageSelect")?.value || "",
            hasBakeryCatWord: Boolean(ws["冷たい"] || ws["焼きたて"]),
            hasCurryWord: Boolean(ws["カレー"] || ws["京都"]),
            canvasText: document.getElementById("passageCanvas")?.textContent || "",
          };
        });
        assert.equal(afterFinishSwitch.curId, "02-kyoto-curry-shop");
        assert.equal(afterFinishSwitch.selVal, "02-kyoto-curry-shop");
        assert.equal(afterFinishSwitch.hasBakeryCatWord, false, "Stale Passage 01 wordStates leaked into Passage 02");
        assert.equal(afterFinishSwitch.hasCurryWord, true, "Passage 02 wordStates missing after race");
        assert.ok(/カレー|京都|Curry/i.test(afterFinishSwitch.canvasText));
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T5-18", "tier5", "Practice fetchDrills vs Language Switch Async Race Guard", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true, seedMutator: seedKoreanTrack });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await startPracticeViaApiParams(page, { set: "u1-arc-a" });

        await page.mockRoute((u) => u.includes("/api/japanese/drills") && u.includes("set=u1-arc-b"), async (req) => {
          await page.sleep(300);
          const res = await fetch(req.url);
          return { status: res.status, body: await res.text() };
        });
        await page.mockRoute("/api/korean/passages", async (req) => {
          await page.sleep(550);
          const res = await fetch(req.url);
          return { status: res.status, body: await res.text() };
        });

        await page.select("#practiceSetSelect", "u1-arc-b");
        await page.sleep(40);
        await page.select("#langSelect", "korean");

        // At ~380ms, Japanese u1-arc-b response has arrived while Korean loadLanguage is still awaiting /passages.
        await page.sleep(360);
        const midState = await page.eval(() => ({
          lang: window.LanguageStudio.getState().lang,
          headLeft: document.querySelector("#viewPractice .drill-head-left")?.textContent || "",
          cardText: document.querySelector("#viewPractice .drill-card")?.textContent || "",
        }));
        assert.equal(midState.lang, "korean");
        assert.equal(
          midState.headLeft.includes("u1-arc-b") || midState.headLeft.includes("TK-4.3") || midState.cardText.includes("TK-4.3"),
          false,
          `Stale Japanese u1-arc-b drills rendered into Korean session: headLeft=${midState.headLeft}`
        );

        await page.sleep(320);
        const finalState = await page.eval(() => ({
          lang: window.LanguageStudio.getState().lang,
          headLeft: document.querySelector("#viewPractice .drill-head-left")?.textContent || "",
          practiceText: document.getElementById("viewPractice")?.textContent || "",
        }));
        assert.equal(finalState.lang, "korean");
        assert.equal(finalState.headLeft.includes("TK-"), false, `Japanese drill card present after Korean switch: ${finalState.headLeft}`);
        assert.equal(finalState.practiceText.includes("No drills match"), true, "Expected empty Korean drills state");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });
}
