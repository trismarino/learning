/**
 * Self-test suite (`node run_e2e.mjs --self-test`):
 * Proves the zero-dep Node 26 CDP driver, chrome-headless-shell launcher,
 * isolated temp-dir studio.py --port 0 harness, PNG screenshot capture,
 * localStorage reload persistence, modal/keyboard isolation, contrast/bounds
 * checks, and real failure detection all work end-to-end.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

import { launchBrowser } from "./cdp.mjs";
import { REPO_LANG_ROOT, startStudio } from "./studio_harness.mjs";
import { apiJson, contrastRatio } from "./helpers.mjs";

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function assertValidPng(filePath) {
  assert.ok(fs.existsSync(filePath), `Expected PNG screenshot to exist: ${filePath}`);
  const buf = fs.readFileSync(filePath);
  assert.ok(buf.length > 1000, `Screenshot ${filePath} unexpectedly small (${buf.length} bytes)`);
  assert.ok(buf.subarray(0, 8).equals(PNG_MAGIC), `Screenshot ${filePath} lacks valid PNG magic bytes`);
  return buf.length;
}

function startContractTestServer() {
  const html = `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>CDP Self-Test Contract Page</title>
<style>
  :root {
    --bg: rgb(250, 248, 244);
    --surface: rgb(255, 255, 255);
    --text: rgb(31, 36, 48);
    --accent: rgb(37, 99, 235);
    --border: rgb(226, 220, 208);
  }
  html[data-theme="dark"] {
    --bg: rgb(17, 21, 31);
    --surface: rgb(24, 30, 44);
    --text: rgb(232, 236, 245);
    --accent: rgb(108, 155, 255);
    --border: rgb(46, 56, 80);
  }
  body { margin: 0; font-family: sans-serif; background: var(--bg); color: var(--text); }
  .wrap { max-width: 960px; margin: 0 auto; padding: 20px; }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 16px; margin-bottom: 16px; }
  button.primary { background: var(--accent); color: #ffffff; border: 0; border-radius: 8px; padding: 10px 16px; cursor: pointer; font-weight: 600; }
  .stat-pill { display: inline-block; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--border); cursor: default; font-size: 13px; }
  .modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.55); display: flex; align-items: center; justify-content: center; z-index: 75; }
  .modal-backdrop.hidden { display: none; }
  .modal-dialog { background: var(--surface); color: var(--text); padding: 20px; border-radius: 12px; width: 90%; max-width: 480px; }
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    <h1 id="title">Self-Test Contract Harness</h1>
    <span id="chip" class="stat-pill">Info Chip</span>
    <button id="themeToggle" type="button" class="primary">Toggle Theme</button>
    <button id="openModalBtn" type="button" class="primary">Open Modal</button>
    <button id="copyBtn" type="button" class="primary">Copy Brief</button>
    <button id="playBtn" type="button" class="primary">Play Audio</button>
    <button id="triggerErrBtn" type="button" class="primary">Trigger Error</button>
  </div>
  <div class="card" id="drillBox">
    <div id="drillStatus">idle</div>
    <button type="button" class="drill-opt primary" data-idx="0">Option 1</button>
    <button type="button" class="drill-opt primary" data-idx="1">Option 2</button>
  </div>
  <div id="tallSpacer" style="height: 1100px;"></div>
  <div class="card">
    <span id="belowFoldStatus">unclicked</span>
    <button id="belowFoldBtn" type="button" class="primary">Below Fold Target</button>
  </div>
</div>
<div id="testModal" class="modal-backdrop hidden">
  <div class="modal-dialog">
    <h2>Contract Modal</h2>
    <button id="closeModalBtn" type="button" class="primary">Close</button>
  </div>
</div>
<script>
  const saved = localStorage.getItem("selftest-theme") || "light";
  document.documentElement.setAttribute("data-theme", saved);
  document.getElementById("themeToggle").onclick = () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("selftest-theme", next);
  };
  const modal = document.getElementById("testModal");
  document.getElementById("openModalBtn").onclick = () => modal.classList.remove("hidden");
  document.getElementById("closeModalBtn").onclick = () => modal.classList.add("hidden");
  document.getElementById("copyBtn").onclick = () => navigator.clipboard.writeText("# Self-Test Brief\\n- OK");
  const audio = new Audio("/silence.mp3");
  document.getElementById("playBtn").onclick = () => { audio.playbackRate = 0.85; audio.play(); };
  document.getElementById("triggerErrBtn").onclick = () => { console.error("deliberate selftest error"); };
  let belowFoldClicks = 0;
  document.getElementById("belowFoldBtn").onclick = () => {
    belowFoldClicks += 1;
    document.getElementById("belowFoldStatus").textContent = "clicked:" + belowFoldClicks;
  };

  let selectedOpt = null;
  document.querySelectorAll(".drill-opt").forEach((btn) => {
    btn.onclick = () => {
      selectedOpt = btn.dataset.idx;
      document.getElementById("drillStatus").textContent = "selected:" + selectedOpt;
    };
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.classList.contains("hidden")) {
      modal.classList.add("hidden");
      return;
    }
    if (!modal.classList.contains("hidden")) return;
    if (e.key === "1" || e.key === "2") {
      e.preventDefault();
      document.querySelector('.drill-opt[data-idx="' + (Number(e.key) - 1) + '"]')?.click();
    } else if (e.key === "Enter" && selectedOpt !== null) {
      e.preventDefault();
      document.getElementById("drillStatus").textContent = "submitted:" + selectedOpt;
    }
  });
</script>
</body>
</html>`;

  const server = http.createServer((req, res) => {
    if (req.url === "/" || req.url === "/index.html") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }
    if (req.url === "/api/sample") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, source: "real" }));
      return;
    }
    if (req.url === "/silence.mp3") {
      res.writeHead(200, { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes" });
      res.end(Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]));
      return;
    }
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: false }));
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({
        url: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

export async function runSelfTest({ screenshotsDir }) {
  const results = [];
  const record = async (name, fn) => {
    const start = Date.now();
    await fn();
    results.push({ name, ms: Date.now() - start });
    console.log(`  PASS  ${name} (${Date.now() - start}ms)`);
  };

  const browser = await launchBrowser();
  const realVocabPath = path.join(REPO_LANG_ROOT, "japanese", "data", "vocab-bank.json");
  const realVocabBefore = fs.readFileSync(realVocabPath);

  try {
    // 1. Isolated studio.py --port 0 smoke & zero workspace mutation proof
    await record("SELFTEST-01 Isolated studio.py --port 0 + zero repo mutation + PNG capture", async () => {
      const studio = await startStudio({ lang: "japanese", forceIsolated: true });
      try {
        const health = await apiJson(studio.url, "/api/health");
        assert.equal(health.status, 200);
        assert.equal(health.data.ok, true);

        const mut = await apiJson(studio.url, "/api/japanese/progress/word", {
          method: "POST",
          body: { lemma: "__selftest_isolated_word__", status: "familiar" },
        });
        assert.equal(mut.status, 200);
        const tmpVocab = fs.readFileSync(path.join(studio.dataDir, "vocab-bank.json"), "utf8");
        assert.ok(tmpVocab.includes("__selftest_isolated_word__"), "Isolated vocab-bank should record mutation");
        assert.ok(fs.readFileSync(realVocabPath).equals(realVocabBefore), "Real vocab-bank.json MUST NOT be modified");

        const page = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        try {
          await page.goto(studio.url);
          await page.waitForSelector("#themeBtn");
          await page.click("#themeBtn");
          await page.waitFor(() => document.documentElement.getAttribute("data-theme") === "dark");
          await page.reload();
          const themeAfterReload = await page.eval(() => document.documentElement.getAttribute("data-theme"));
          assert.equal(themeAfterReload, "dark");

          const shotPath = path.join(screenshotsDir, "selftest-studio.png");
          await page.screenshot(shotPath);
          assertValidPng(shotPath);
          page.assertClean();
        } finally {
          await page.dispose();
        }
      } finally {
        await studio.close();
      }
      assert.ok(!fs.existsSync(studio.tmpRoot), "Isolated temp dir must be removed on close()");
    });

    // 2. Korean seedMutator isolation proof
    await record("SELFTEST-02 Isolated seedMutator (synthetic korean dir) leaves repo korean/ untouched", async () => {
      const studio = await startStudio({
        lang: "japanese",
        forceIsolated: true,
        seedMutator: ({ tmpRoot }) => {
          const koData = path.join(tmpRoot, "korean", "data");
          fs.mkdirSync(koData, { recursive: true });
          fs.writeFileSync(
            path.join(koData, "grammar-map.json"),
            JSON.stringify({ schema_version: "1.0", language: "korean", chapters: [], concepts: [] })
          );
        },
      });
      try {
        const langs = await apiJson(studio.url, "/api/languages");
        assert.equal(langs.status, 200);
        const ids = (langs.data.languages || []).map((l) => l.language);
        assert.ok(ids.includes("japanese"));
        assert.ok(ids.includes("korean"), "Isolated seedMutator should expose korean in /api/languages");
        assert.ok(!fs.existsSync(path.join(REPO_LANG_ROOT, "korean", "data")), "Real korean/data must remain absent");
      } finally {
        await studio.close();
      }
    });

    // 3. Full CDP capability check on contract server (context isolation, keyboard/modal, contrast, screenshots, failure check)
    const contract = await startContractTestServer();
    try {
      await record("SELFTEST-03 CDP context isolation, keyboard/modal isolation, spies, contrast & fullPage PNG", async () => {
        const p1 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const p2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
        try {
          await p1.goto(contract.url);
          await p1.click("#themeToggle");
          await p1.waitFor(() => document.documentElement.getAttribute("data-theme") === "dark");
          await p1.reload();
          assert.equal(await p1.eval(() => document.documentElement.getAttribute("data-theme")), "dark");

          // Verify separate browserContext has clean localStorage ("light")
          await p2.goto(contract.url);
          assert.equal(await p2.eval(() => document.documentElement.getAttribute("data-theme")), "light");

          // Verify mobile overflow <= 390
          const mobileOverflow = await p2.eval(() => document.documentElement.scrollWidth <= window.innerWidth);
          assert.equal(mobileOverflow, true, "Mobile contract page must not overflow 390px");

          // Verify button vs chip cursors & contrast in Dark + Light
          const btnStyle = await p1.getStyle("button.primary", ["cursor", "backgroundColor"]);
          const chipStyle = await p1.getStyle("#chip", ["cursor", "color", "backgroundColor"]);
          assert.equal(btnStyle.cursor, "pointer");
          assert.equal(chipStyle.cursor, "default");

          const bodyDarkColors = await p1.eval(() => {
            const cs = getComputedStyle(document.body);
            return { fg: cs.color, bg: cs.backgroundColor };
          });
          const darkRatio = contrastRatio(bodyDarkColors.fg, bodyDarkColors.bg);
          assert.ok(darkRatio >= 4.5, `Dark contrast ratio ${darkRatio} < 4.5`);

          const bodyLightColors = await p2.eval(() => {
            const cs = getComputedStyle(document.body);
            return { fg: cs.color, bg: cs.backgroundColor };
          });
          const lightRatio = contrastRatio(bodyLightColors.fg, bodyLightColors.bg);
          assert.ok(lightRatio >= 4.5, `Light contrast ratio ${lightRatio} < 4.5`);

          // Keyboard + Modal isolation
          await p1.click("#openModalBtn");
          await p1.waitForSelector("#testModal");
          await p1.press("1");
          await p1.press("Enter");
          assert.equal(
            await p1.eval(() => document.getElementById("drillStatus").textContent),
            "idle",
            "Keys 1 and Enter must NOT affect drill while modal is open"
          );
          await p1.press("Escape");
          await p1.waitFor(() => document.getElementById("testModal").classList.contains("hidden"));
          await p1.press("2");
          await p1.press("Enter");
          assert.equal(
            await p1.eval(() => document.getElementById("drillStatus").textContent),
            "submitted:1"
          );

          // Audio & Clipboard spies
          await p1.click("#playBtn");
          await p1.click("#copyBtn");
          const spies = await p1.eval(() => ({
            audioPlays: window.__E2E_AUDIO_PLAYS__,
            clipboard: window.__E2E_CLIPBOARD_WRITES__,
          }));
          assert.equal(spies.audioPlays.length, 1);
          assert.equal(spies.audioPlays[0].playbackRate, 0.85);
          assert.ok(spies.clipboard[0].includes("Self-Test Brief"));

          // Route mock check
          await p1.mockRoute("/api/sample", () => ({ status: 200, body: { ok: true, source: "mocked" } }));
          const mocked = await p1.eval(async () => (await fetch("/api/sample")).json());
          assert.equal(mocked.source, "mocked");
          await p1.clearMocks();

          // Space smooth-scroll + immediate click() stabilization check (Challenger 2 regression)
          await p1.press("Space");
          await p1.click("#belowFoldBtn");
          assert.equal(
            await p1.eval(() => document.getElementById("belowFoldStatus").textContent),
            "clicked:1",
            "click() immediately after Space smooth-scroll must hit below-fold target"
          );

          // Viewport + FullPage screenshots
          const lightShot = path.join(screenshotsDir, "selftest-contract-light.png");
          const darkShot = path.join(screenshotsDir, "selftest-contract-dark.png");
          await p2.screenshot(lightShot, { fullPage: false });
          await p1.screenshot(darkShot, { fullPage: true });
          assertValidPng(lightShot);
          assertValidPng(darkShot);

          p1.assertClean();
          p2.assertClean();
        } finally {
          await p1.dispose();
          await p2.dispose();
        }
      });

      await record("SELFTEST-04 Negative check: real failure detection catches console.error & HTTP 404", async () => {
        const p = await browser.newContext();
        try {
          await p.goto(contract.url);
          await p.click("#triggerErrBtn");
          await p.eval(() => fetch("/nonexistent-404"));
          await p.waitFor(() => true);
          let caught = false;
          try {
            p.assertClean();
          } catch (err) {
            caught = /console\.error.*HTTP >=400/s.test(err.message);
          }
          assert.equal(caught, true, "assertClean() MUST fail when console.error and HTTP 404 occur");
        } finally {
          await p.dispose();
        }
      });
    } finally {
      await contract.close();
    }
  } finally {
    await browser.close();
    assert.ok(fs.readFileSync(realVocabPath).equals(realVocabBefore), "Real vocab-bank.json untouched after self-test");
  }

  return results;
}
