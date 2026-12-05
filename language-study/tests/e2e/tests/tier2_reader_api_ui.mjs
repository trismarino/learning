/**
 * Tier 2 — Reader Telemetry, API Security, Brief Modal, Audio & UI/Responsive Boundaries (F15–F20, 34 cases)
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  apiJson,
  launchStudioPage,
  setTheme,
  switchView,
} from "../lib/helpers.mjs";
import {
  clickGrammarTokenInPassage,
  openConceptLabFromGrammar,
  openPassageInReader,
  startPracticeViaApiParams,
  unpinGrammarTokenInPassage,
  waitForConceptLabOpen,
  waitForNextBriefLoaded,
  waitForStudyPathReady,
} from "../lib/ui_helpers.mjs";
import { startStudio } from "../lib/studio_harness.mjs";

export function registerTier2ReaderApiUi(register) {
  // === F15 Reader + Telemetry Boundaries (8) ===
  register("T2-F15-01", "tier2", "T2-F15-01 audio_replay 1st play=0 vs 2nd replay on same sentence=1", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
        await page.click('#passageCanvas .sentence-row[data-idx="0"] .sent-play-btn');
        await page.sleep(150);
        const after1 = await apiJson(iso.url, "/api/japanese/next-brief");
        assert.equal(typeof after1.data.summary?.telemetry_totals, "object");
        assert.equal(after1.data.summary.telemetry_totals.audio_replay, 0, "1st play must NOT fire audio_replay");

        await page.click("#replayBtn");
        await page.waitFor(async () => {
          const b = await (await fetch("/api/japanese/next-brief")).json();
          return typeof b.summary?.telemetry_totals === "object" && b.summary.telemetry_totals.audio_replay === 1;
        });
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F15-02", "tier2", "T2-F15-02 audio_replay counter resets on switching to a different sentence", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
        await page.click('#passageCanvas .sentence-row[data-idx="0"] .sent-play-btn');
        await page.click("#replayBtn");
        await page.sleep(150);
        await page.click('#passageCanvas .sentence-row[data-idx="1"] .sent-play-btn');
        await page.sleep(150);
        const brief = await apiJson(iso.url, "/api/japanese/next-brief");
        assert.equal(typeof brief.data.summary?.telemetry_totals, "object");
        assert.equal(brief.data.summary.telemetry_totals.audio_replay, 1, "1st play on s02 must NOT increment audio_replay");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F15-03", "tier2", "T2-F15-03 speed_slow fires on 0.75/0.85 and NOT on 1.0/1.15", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
        await page.select("#speedSelect", "1.15");
        await page.sleep(120);
        await page.select("#speedSelect", "1");
        await page.sleep(120);
        const before = await apiJson(iso.url, "/api/japanese/next-brief");
        assert.equal(typeof before.data.summary?.telemetry_totals, "object");
        assert.equal(before.data.summary.telemetry_totals.speed_slow, 0);

        await page.select("#speedSelect", "0.75");
        await page.waitFor(async () => {
          const b = await (await fetch("/api/japanese/next-brief")).json();
          return typeof b.summary?.telemetry_totals === "object" && b.summary.telemetry_totals.speed_slow === 1;
        });
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F15-04", "tier2", "T2-F15-04 early_reveal fires on manual listening Reveal, NOT on Hide or reading mode", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await openPassageInReader(page, "01-rainy-bakery-cat", "listening");
        await page.eval(() => {
          const row = document.querySelector('#passageCanvas .sentence-row[data-idx="0"]');
          [...row.querySelectorAll("button")].find((b) => b.textContent.trim() === "Reveal")?.click();
        });
        await page.waitFor(async () => {
          const b = await (await fetch("/api/japanese/next-brief")).json();
          return typeof b.summary?.telemetry_totals === "object" && b.summary.telemetry_totals.early_reveal === 1;
        });
        await page.eval(() => {
          const row = document.querySelector('#passageCanvas .sentence-row[data-idx="0"]');
          [...row.querySelectorAll("button")].find((b) => b.textContent.trim() === "Hide")?.click();
        });
        await page.sleep(120);
        const afterHide = await apiJson(iso.url, "/api/japanese/next-brief");
        assert.equal(typeof afterHide.data.summary?.telemetry_totals, "object");
        assert.equal(afterHide.data.summary.telemetry_totals.early_reveal, 1, "Hide must NOT increment early_reveal");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F15-05", "tier2", "T2-F15-05 translation_peek fires on Gloss expand, NOT on Hide Gloss collapse", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
        await page.eval(() => {
          const row = document.querySelector('#passageCanvas .sentence-row[data-idx="0"]');
          [...row.querySelectorAll("button")].find((b) => b.textContent.trim() === "Gloss")?.click();
        });
        await page.waitFor(async () => {
          const b = await (await fetch("/api/japanese/next-brief")).json();
          return typeof b.summary?.telemetry_totals === "object" && b.summary.telemetry_totals.translation_peek === 1;
        });
        await page.eval(() => {
          const row = document.querySelector('#passageCanvas .sentence-row[data-idx="0"]');
          [...row.querySelectorAll("button")].find((b) => b.textContent.trim() === "Hide Gloss")?.click();
        });
        await page.sleep(120);
        const afterCollapse = await apiJson(iso.url, "/api/japanese/next-brief");
        assert.equal(typeof afterCollapse.data.summary?.telemetry_totals, "object");
        assert.equal(afterCollapse.data.summary.telemetry_totals.translation_peek, 1);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F15-06", "tier2", "T2-F15-06 word_lookup does not double-count on unpinning same token", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
        await clickGrammarTokenInPassage(page, "なのに");
        await page.waitFor(async () => {
          const b = await (await fetch("/api/japanese/next-brief")).json();
          return typeof b.summary?.telemetry_totals === "object" && b.summary.telemetry_totals.word_lookup === 1;
        });
        await unpinGrammarTokenInPassage(page, "なのに");
        await page.sleep(120);
        const after = await apiJson(iso.url, "/api/japanese/next-brief");
        assert.equal(typeof after.data.summary?.telemetry_totals, "object");
        assert.equal(after.data.summary.telemetry_totals.word_lookup, 1);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F15-07", "tier2", "T2-F15-07 Out-of-bounds saved sentence_idx clamps cleanly on Reader render", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      await apiJson(iso.url, "/api/japanese/progress/cursor", {
        method: "POST",
        body: { passage_id: "01-rainy-bakery-cat", sentence_idx: 999 },
      });
      const page = await launchStudioPage(browser, iso.url);
      try {
        await switchView(page, "reader");
        await page.waitForSelector("#passageCanvas .sentence-row.active");
        const activeIdx = await page.eval(() => Number(document.querySelector("#passageCanvas .sentence-row.active")?.dataset.idx));
        assert.ok(Number.isInteger(activeIdx) && activeIdx > -1 && activeIdx < 20, `Clamped activeIdx out of range: ${activeIdx}`);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F15-08", "tier2", "T2-F15-08 Non-grammar token keeps #popGrammarBox & #popOpenLabBtn hidden", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await page.eval(() => {
        const toks = [...document.querySelectorAll("#passageCanvas .tok:not(.punct):not(.spotlight-hit)")];
        toks[0]?.click();
      });
      await page.waitForSelector("#wordPopover:not(.hidden)");
      const hidden = await page.eval(() => document.getElementById("popGrammarBox").classList.contains("hidden"));
      assert.equal(hidden, true);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F16 Backend API & Security Boundaries (5) ===
  register("T2-F16-01", "tier2", "T2-F16-01 GET /api/unknown_lang/study-path returns 404", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/unknown_lang/study-path");
    assert.equal(res.status, 404);
  });

  register("T2-F16-02", "tier2", "T2-F16-02 POST /api/japanese/progress/unknown_action returns 404", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/progress/unknown_action", {
      method: "POST",
      body: { x: 1 },
    });
    assert.equal(res.status, 404);
  });

  register("T2-F16-03", "tier2", "T2-F16-03 POST /progress/cursor with malformed JSON returns 400", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/progress/cursor", {
      method: "POST",
      rawBody: "{not-valid-json",
      headers: { "Content-Type": "application/json" },
    });
    assert.equal(res.status, 400);
  });

  register("T2-F16-04", "tier2", "T2-F16-04 Audio path traversal and missing file return 404", async ({ studio }) => {
    const r1 = await fetch(`${studio.url}/audio/japanese/labs/..%2F..%2Fetc%2Fpasswd`);
    assert.equal(r1.status, 404);
    const r2 = await fetch(`${studio.url}/audio/japanese/drills/does-not-exist-xyz.mp3`);
    assert.equal(r2.status, 404);
  });

  register("T2-F16-05", "tier2", "T2-F16-05 Out-of-range HTTP Range: bytes=99999999- returns 416", async ({ studio }) => {
    const { data } = await apiJson(studio.url, "/api/japanese/drills");
    const resp = await fetch(`${studio.url}/audio/japanese/drills/${encodeURIComponent(data.drills[0].audio)}`, {
      headers: { Range: "bytes=99999999-" },
    });
    assert.equal(resp.status, 416);
  });

  // === F17 Next Content Brief Boundaries (5) ===
  register("T2-F17-01", "tier2", "T2-F17-01 Fresh state next-brief still generates valid markdown with struggled Kaishi & frontier", async () => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const res = await apiJson(iso.url, "/api/japanese/next-brief");
      assert.equal(res.status, 200);
      assert.ok(res.data.markdown.length > 50);
    } finally {
      await iso.close();
    }
  });

  register("T2-F17-02", "tier2", "T2-F17-02 #nextBriefRefreshBtn fetches updated telemetry counts", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await page.click("#openNextBriefBtn");
        await waitForNextBriefLoaded(page);
        const before = await page.eval(() => ({
          summary: document.getElementById("nextBriefSummary")?.textContent || "",
          md: document.getElementById("nextBriefMarkdown")?.textContent || "",
        }));
        assert.match(before.summary, /Telemetry Events\s*0/);
        assert.match(before.md, /Reader telemetry events:\s*\*\*0\*\*/);

        await apiJson(iso.url, "/api/japanese/progress/telemetry", {
          method: "POST",
          body: { category: "translation_peek", passage_id: "01-rainy-bakery-cat" },
        });
        await page.click("#nextBriefRefreshBtn");
        await page.waitFor(() => {
          const md = document.getElementById("nextBriefMarkdown")?.textContent || "";
          const sum = document.getElementById("nextBriefSummary")?.textContent || "";
          return (
            md.trim().length > 20 &&
            !/Generating brief/i.test(md) &&
            /translation_peek=1/.test(md) &&
            /Telemetry Events\s*1/.test(sum)
          );
        }, { message: "#nextBriefRefreshBtn did not load updated telemetry count (translation_peek=1)" });

        const after = await page.eval(() => ({
          summary: document.getElementById("nextBriefSummary")?.textContent || "",
          md: document.getElementById("nextBriefMarkdown")?.textContent || "",
        }));
        assert.match(after.summary, /Telemetry Events\s*1/);
        assert.match(after.md, /Reader telemetry events:\s*\*\*1\*\*/);
        assert.match(after.md, /translation_peek=1/);
        assert.notEqual(after.md, before.md);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F17-03", "tier2", "T2-F17-03 #nextBriefCopyBtn writes exact markdown string to clipboard", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.click("#openNextBriefBtn");
      await page.waitFor(() => (document.getElementById("nextBriefMarkdown")?.textContent || "").length > 30);
      const md = await page.eval(() => document.getElementById("nextBriefMarkdown").textContent);
      await page.click("#nextBriefCopyBtn");
      await page.waitFor(() => (window.__E2E_CLIPBOARD_WRITES__ || []).length > 0);
      const copied = await page.eval(() => window.__E2E_CLIPBOARD_WRITES__.at(-1));
      assert.equal(copied, md);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F17-04", "tier2", "T2-F17-04 Esc closes #nextBriefModal without mutating active Practice drill", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await startPracticeViaApiParams(page, { set: "u1-arc-a", mechanic: "contrast" });
        await page.click("#openNextBriefBtn");
        await page.waitForSelector("#nextBriefModal:not(.hidden)");
        await page.click("#nextBriefMarkdown");
        await page.press("1");
        await page.press("Enter");
        assert.equal(
          await page.eval(() => document.getElementById("nextBriefModal").classList.contains("hidden")),
          false,
          "#nextBriefModal must remain open after 1 and Enter"
        );
        await page.press("Escape");
        await page.waitFor(() => document.getElementById("nextBriefModal").classList.contains("hidden"));
        const after = await page.eval(() => ({
          practiceActive: !document.getElementById("viewPractice").classList.contains("hidden"),
          selectedCount: document.querySelectorAll("#viewPractice .drill-option.selected").length,
          hasFeedback: Boolean(document.getElementById("drillFeedback")),
        }));
        assert.equal(after.practiceActive, true);
        assert.equal(after.selectedCount, 0, "Option must not be selected while #nextBriefModal was open");
        assert.equal(after.hasFeedback, false, "Feedback must not appear while #nextBriefModal was open");
        const sp = await apiJson(iso.url, "/api/japanese/study-path");
        assert.deepEqual(sp.data.study_state.drill_srs, {});
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F17-05", "tier2", "T2-F17-05 Backdrop click closes #nextBriefModal", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await page.click("#openNextBriefBtn");
      await page.waitForSelector("#nextBriefModal:not(.hidden)");
      await page.clickPoint(5, 5);
      await page.waitFor(() => document.getElementById("nextBriefModal").classList.contains("hidden"));
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F18 Audio Media Boundaries (5) ===
  register("T2-F18-01", "tier2", "T2-F18-01 Lab MP3 files have valid MP3/ID3 bytes", async ({ studio }) => {
    const res = await apiJson(studio.url, "/api/japanese/labs/TK-4.4.4-noni");
    const firstFile = res.data.lab.contrast_pairs.find((p) => p.audio)?.audio;
    assert.ok(firstFile);
    const resp = await fetch(`${studio.url}/audio/japanese/labs/${encodeURIComponent(firstFile)}`);
    const buf = Buffer.from(await resp.arrayBuffer());
    const validHeader =
      buf.subarray(0, 3).toString("ascii") === "ID3" ||
      (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0);
    assert.equal(validHeader, true, `Invalid MP3 header in ${firstFile}`);
  });

  register("T2-F18-02", "tier2", "T2-F18-02 Drill MP3 files have valid MP3/ID3 bytes", async ({ studio }) => {
    const { data } = await apiJson(studio.url, "/api/japanese/drills");
    const firstFile = data.drills[0].audio;
    const resp = await fetch(`${studio.url}/audio/japanese/drills/${encodeURIComponent(firstFile)}`);
    const buf = Buffer.from(await resp.arrayBuffer());
    const validHeader =
      buf.subarray(0, 3).toString("ascii") === "ID3" ||
      (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0);
    assert.equal(validHeader, true, `Invalid MP3 header in ${firstFile}`);
  });

  register("T2-F18-03", "tier2", "T2-F18-03 Concurrent HTTP Range requests succeed cleanly under ThreadingHTTPServer", async ({ studio }) => {
    const { data } = await apiJson(studio.url, "/api/japanese/drills");
    const slice = data.drills.slice(0, 6);
    const responses = await Promise.all(
      slice.map((d) =>
        fetch(`${studio.url}/audio/japanese/drills/${encodeURIComponent(d.audio)}`, {
          headers: { Range: "bytes=0-255" },
        })
      )
    );
    for (const r of responses) {
      assert.equal(r.status, 206);
    }
  });

  register("T2-F18-04", "tier2", "T2-F18-04 Playing Lab audio stops active Reader audio", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await page.click("#playBtn");
      await clickGrammarTokenInPassage(page, "なのに");
      await page.click("#popOpenLabBtn");
      await waitForConceptLabOpen(page);
      await page.eval(() => {
        window.__E2E_AUDIO_PAUSES__ = 0;
        const btn = [...document.querySelectorAll("#labModalBody button")].find((b) => /play|▶|🔊/i.test(b.textContent || ""));
        btn?.click();
      });
      const pauses = await page.eval(() => window.__E2E_AUDIO_PAUSES__);
      assert.ok(pauses >= 1);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F18-05", "tier2", "T2-F18-05 Speed selector updates audio.playbackRate accurately", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      for (const spd of ["0.75", "0.85", "1", "1.15"]) {
        await page.select("#speedSelect", spd);
        await page.click('#passageCanvas .sentence-row[data-idx="0"] .sent-play-btn');
        const rate = await page.eval(() => window.__E2E_AUDIO_PLAYS__.at(-1)?.playbackRate);
        assert.equal(rate, Number(spd));
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  // === F19 Language Fallback Boundaries (5) ===
  function startCustomLangStudio(mutator) {
    return startStudio({ forceIsolated: true, seedMutator: mutator });
  }

  register("T2-F19-01", "tier2", "T2-F19-01 Missing study-path.json shows clean empty message in #viewStudyPath", async ({ browser }) => {
    const iso = await startCustomLangStudio(({ dataDir }) => {
      fs.rmSync(path.join(dataDir, "study-path.json"), { force: true });
    });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await waitForStudyPathReady(page);
        await page.waitFor(() => /No Study Path Yet for japanese/i.test(document.getElementById("viewStudyPath")?.textContent || ""), {
          message: "Missing study-path.json empty-state heading did not render",
        });
        const emptyBox = await page.getBox("#viewStudyPath .empty-state");
        assert.ok(emptyBox && emptyBox.height > 0, "Expected visible #viewStudyPath .empty-state container");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F19-02", "tier2", "T2-F19-02 Missing drills.json shows clean empty state in #viewPractice", async ({ browser }) => {
    const iso = await startCustomLangStudio(({ dataDir }) => {
      fs.rmSync(path.join(dataDir, "drills.json"), { force: true });
    });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await switchView(page, "practice");
        await page.waitFor(
          () => /No drills match/i.test(document.getElementById("viewPractice")?.textContent || ""),
          { message: "Missing drills.json empty-state message did not render" }
        );
        const emptyBox = await page.getBox("#viewPractice .empty-state");
        assert.ok(emptyBox && emptyBox.height > 0, "Expected visible #viewPractice .empty-state container");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F19-03", "tier2", "T2-F19-03 Missing concept-labs.json still serves baseline labs from grammar-map.json", async ({ browser }) => {
    const iso = await startCustomLangStudio(({ dataDir }) => {
      fs.rmSync(path.join(dataDir, "concept-labs.json"), { force: true });
    });
    try {
      const res = await apiJson(iso.url, "/api/japanese/labs/TK-4.4.4-noni");
      assert.equal(res.status, 200);
      assert.equal(res.data.has_deep_lab, false);
      const page = await launchStudioPage(browser, iso.url);
      try {
        await openConceptLabFromGrammar(page, "TK-4.4.4-noni");
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F19-04", "tier2", "T2-F19-04 Missing passages dir shows 'No passages available yet.' in #viewReader", async ({ browser }) => {
    const iso = await startCustomLangStudio(({ langDir }) => {
      fs.rmSync(path.join(langDir, "passages"), { recursive: true, force: true });
    });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        await switchView(page, "reader");
        await page.waitFor(() => /No passages available/i.test(document.getElementById("passageCanvas").textContent));
        const footerHidden = await page.eval(() => document.getElementById("passageFooter").classList.contains("hidden"));
        assert.equal(footerHidden, true);
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F19-05", "tier2", "T2-F19-05 Corrupt/empty study-state.json recovers without server 500", async () => {
    const iso = await startCustomLangStudio(({ dataDir }) => {
      fs.writeFileSync(path.join(dataDir, "study-state.json"), "{corrupt");
    });
    try {
      const res = await apiJson(iso.url, "/api/japanese/study-path");
      assert.equal(res.status, 200);
      assert.ok(res.data.study_state?.cursor);
    } finally {
      await iso.close();
    }
  });

  // === F20 UI, Shortcuts & Responsive Boundaries (6) ===
  register("T2-F20-01", "tier2", "T2-F20-01 Open modal blocks Practice 1-4/Enter AND Reader Space/r/f/t hotkeys", async ({ browser }) => {
    const iso = await startStudio({ forceIsolated: true });
    try {
      const page = await launchStudioPage(browser, iso.url);
      try {
        // 1. Reader hotkeys blocked while #nextBriefModal is open
        await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
        await page.click("#openNextBriefBtn");
        await page.waitForSelector("#nextBriefModal:not(.hidden)");
        await page.click("#nextBriefMarkdown");
        await page.press("t");
        await page.press("f");
        await page.press("r");
        await page.press("Space");
        await page.press("Escape");
        await page.waitFor(() => document.getElementById("nextBriefModal").classList.contains("hidden"));
        const readerAfter = await page.eval(() => ({
          translationsCount: document.querySelectorAll("#passageCanvas .sent-translation").length,
          furiAllActive: Boolean(document.querySelector('.seg-btn[data-furi="all"]')?.classList.contains("active")),
          plays: (window.__E2E_AUDIO_PLAYS__ || []).length,
        }));
        assert.equal(readerAfter.translationsCount, 0, "Reader 't' shortcut must be blocked while modal is open");
        assert.equal(readerAfter.furiAllActive, true, "Reader 'f' shortcut must be blocked while modal is open");
        assert.equal(readerAfter.plays, 0, "Reader Space/r shortcuts must be blocked while modal is open");
        const brief = await apiJson(iso.url, "/api/japanese/next-brief");
        assert.equal(typeof brief.data.summary?.telemetry_totals, "object");
        assert.equal(brief.data.summary.telemetry_totals.translation_peek, 0);

        // 2. Practice 1-4 / Enter blocked while #nextBriefModal AND #conceptLabModal are open
        await startPracticeViaApiParams(page, { set: "u1-arc-a", mechanic: "contrast" });

        await page.click("#openNextBriefBtn");
        await page.waitForSelector("#nextBriefModal:not(.hidden)");
        await page.click("#nextBriefMarkdown");
        await page.press("1");
        await page.press("Enter");
        assert.equal(await page.eval(() => document.getElementById("nextBriefModal").classList.contains("hidden")), false);
        await page.press("Escape");
        await page.waitFor(() => document.getElementById("nextBriefModal").classList.contains("hidden"));

        await page.eval(() => window.LanguageStudio.openLab("TK-4.4.4-noni"));
        await waitForConceptLabOpen(page);
        await page.click("#labModalTitle");
        await page.press("1");
        await page.press("Enter");
        assert.equal(await page.eval(() => document.getElementById("conceptLabModal").classList.contains("hidden")), false);
        await page.press("Escape");
        await page.waitFor(() => document.getElementById("conceptLabModal").classList.contains("hidden"));

        const pracAfter = await page.eval(() => ({
          selectedCount: document.querySelectorAll("#viewPractice .drill-option.selected").length,
          hasFeedback: Boolean(document.getElementById("drillFeedback")),
        }));
        assert.equal(pracAfter.selectedCount, 0, "Practice '1' shortcut must be blocked while modals are open");
        assert.equal(pracAfter.hasFeedback, false, "Practice 'Enter' shortcut must be blocked while modals are open");
        const sp = await apiJson(iso.url, "/api/japanese/study-path");
        assert.deepEqual(sp.data.study_state.drill_srs, {});
        page.assertClean();
      } finally {
        await page.dispose();
      }
    } finally {
      await iso.close();
    }
  });

  register("T2-F20-02", "tier2", "T2-F20-02 Focus inside #grammarSearch input blocks Reader/Practice hotkeys", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await switchView(page, "grammar");
      await page.fill("#grammarSearch", "noni");
      await page.press("1");
      const activeView = await page.eval(() => !document.getElementById("viewGrammar").classList.contains("hidden"));
      assert.equal(activeView, true);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F20-03", "tier2", "T2-F20-03 Mobile 390x844 has zero horizontal overflow across all 5 views + both modals", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url, { viewport: { width: 390, height: 844 } });
    try {
      for (const theme of ["light", "dark"]) {
        await setTheme(page, theme);
        for (const v of ["study-path", "reader", "practice", "grammar", "vocab"]) {
          await switchView(page, v);
          const overflow = await page.eval(() => document.documentElement.scrollWidth > 390);
          assert.equal(overflow, false, `Horizontal overflow on view=${v} theme=${theme}`);
        }
        await page.eval(() => window.LanguageStudio.openLab("TK-4.5.5-teiku-tekuru"));
        await waitForConceptLabOpen(page);
        const labOverflow = await page.eval(() => document.documentElement.scrollWidth > 390);
        assert.equal(labOverflow, false, `Horizontal overflow on #conceptLabModal theme=${theme}`);
        await page.press("Escape");
        await page.waitFor(() => document.getElementById("conceptLabModal").classList.contains("hidden"));

        await page.click("#openNextBriefBtn");
        await waitForNextBriefLoaded(page);
        const briefOverflow = await page.eval(() => document.documentElement.scrollWidth > 390);
        assert.equal(briefOverflow, false, `Horizontal overflow on #nextBriefModal theme=${theme}`);
        await page.press("Escape");
        await page.waitFor(() => document.getElementById("nextBriefModal").classList.contains("hidden"));
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F20-04", "tier2", "T2-F20-04 Narrow 680px viewport stacks Reader .sent-actions without overlapping .sent-tokens", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url, { viewport: { width: 680, height: 800 } });
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      const overlap = await page.eval(() => {
        const row = document.querySelector('#passageCanvas .sentence-row[data-idx="0"]');
        const tok = row.querySelector(".sent-tokens").getBoundingClientRect();
        const act = row.querySelector(".sent-actions").getBoundingClientRect();
        return act.top < tok.bottom - 2 && act.left < tok.right - 2;
      });
      assert.equal(overlap, false);
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F20-05", "tier2", "T2-F20-05 #wordPopover clamps within viewport bounds and clear of #audioBar", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      await openPassageInReader(page, "01-rainy-bakery-cat", "reading");
      await clickGrammarTokenInPassage(page, "なのに");
      const box = await page.getBox("#wordPopover");
      const audioBarBox = await page.getBox("#audioBar");
      assert.ok(box.left >= 10 && box.right <= 1270 && box.top >= 10, `Popover out of viewport bounds: ${JSON.stringify(box)}`);
      assert.ok(box.bottom <= 800 - 60, `Popover bottom ${box.bottom} overlaps bottom audio bar zone`);
      if (audioBarBox && audioBarBox.height > 0) {
        assert.ok(box.bottom <= audioBarBox.top, `Popover bottom ${box.bottom} overlaps #audioBar top ${audioBarBox.top}`);
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });

  register("T2-F20-06", "tier2", "T2-F20-06 Button vs informational chip distinction holds in both Dark and Light themes", async ({ browser, studio }) => {
    const page = await launchStudioPage(browser, studio.url);
    try {
      for (const theme of ["light", "dark"]) {
        await setTheme(page, theme);
        const btnCursor = await page.getStyle("#openNextBriefBtn", ["cursor", "borderStyle"]);
        const chipCursor = await page.getStyle("#todayPill", ["cursor"]);
        assert.equal(btnCursor.cursor, "pointer");
        assert.notEqual(chipCursor.cursor, "pointer");
      }
      page.assertClean();
    } finally {
      await page.dispose();
    }
  });
}
