#!/usr/bin/env node
/**
 * Single CLI entrypoint for the Language Studio opaque-box E2E test suite.
 *
 * Usage:
 *   node language-study/tests/e2e/run_e2e.mjs --self-test
 *   node language-study/tests/e2e/run_e2e.mjs --tier=1|2|3|4|all [--grep=<regex>] [--screenshots-dir=/tmp/ls-e2e-screenshots]
 *   node language-study/tests/e2e/run_e2e.mjs --list
 *   STUDIO_URL=http://127.0.0.1:8766 node language-study/tests/e2e/run_e2e.mjs --tier=all
 *
 * Note on concurrent M1/M2/M3 build:
 *   - `--self-test` proves 100% of the CDP browser driver, isolation harness,
 *     screenshot capture, and failure detection work end-to-end immediately.
 *   - Against a pre-M1/M2/M3 baseline, unbuilt endpoints/content/UI checks
 *     will genuinely fail (no fake passes). Against completed M1+M2+M3, all
 *     239 Tier 1-4 opaque-box cases exercise the full system.
 */

import fs from "node:fs";
import path from "node:path";

import { launchBrowser } from "./lib/cdp.mjs";
import { runSelfTest } from "./lib/selftest.mjs";
import { startStudio } from "./lib/studio_harness.mjs";
import { registerTier1CoreDataPath } from "./tests/tier1_core_data_path.mjs";
import { registerTier1DrillsLabs } from "./tests/tier1_drills_labs.mjs";
import { registerTier1ReaderApiUi } from "./tests/tier1_reader_api_ui.mjs";
import { registerTier2CoreDataPath } from "./tests/tier2_core_data_path.mjs";
import { registerTier2DrillsLabs } from "./tests/tier2_drills_labs.mjs";
import { registerTier2ReaderApiUi } from "./tests/tier2_reader_api_ui.mjs";
import { registerTier3Pairwise } from "./tests/tier3_pairwise.mjs";
import { registerTier4Scenarios } from "./tests/tier4_scenarios.mjs";

function parseArgs(argv) {
  const opts = {
    tier: "all",
    grep: null,
    screenshotsDir: "/tmp/ls-e2e-screenshots",
    selfTest: false,
    list: false,
  };
  for (const arg of argv) {
    if (arg === "--self-test") opts.selfTest = true;
    else if (arg === "--list") opts.list = true;
    else if (arg.startsWith("--tier=")) opts.tier = arg.slice("--tier=".length);
    else if (arg.startsWith("--grep=")) opts.grep = new RegExp(arg.slice("--grep=".length), "i");
    else if (arg.startsWith("--screenshots-dir=")) opts.screenshotsDir = arg.slice("--screenshots-dir=".length);
    else if (arg === "--help" || arg === "-h") {
      console.log(
        "Usage: node language-study/tests/e2e/run_e2e.mjs [--self-test] [--tier=1|2|3|4|all] [--grep=REGEX] [--screenshots-dir=DIR] [--list]"
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }
  return opts;
}

function collectTests() {
  const tests = [];
  const register = (id, tier, title, fn) => {
    tests.push({ id, tier, title, fn });
  };
  registerTier1CoreDataPath(register);
  registerTier1DrillsLabs(register);
  registerTier1ReaderApiUi(register);
  registerTier2CoreDataPath(register);
  registerTier2DrillsLabs(register);
  registerTier2ReaderApiUi(register);
  registerTier3Pairwise(register);
  registerTier4Scenarios(register);
  return tests;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  fs.mkdirSync(opts.screenshotsDir, { recursive: true });

  if (opts.selfTest) {
    console.log(`[e2e] Running --self-test (screenshots -> ${opts.screenshotsDir})...`);
    const results = await runSelfTest({ screenshotsDir: opts.screenshotsDir });
    console.log(`[e2e] SELF-TEST PASSED (${results.length}/${results.length} checks).`);
    return;
  }

  const allTests = collectTests();
  const tierNorm = opts.tier === "all" ? null : `tier${opts.tier.replace(/^tier/i, "")}`;
  const selected = allTests.filter((t) => {
    if (tierNorm && t.tier !== tierNorm) return false;
    if (opts.grep && !opts.grep.test(`${t.id} ${t.title}`)) return false;
    return true;
  });

  if (opts.list) {
    const counts = { tier1: 0, tier2: 0, tier3: 0, tier4: 0 };
    for (const t of selected) {
      counts[t.tier] = (counts[t.tier] || 0) + 1;
      console.log(`${t.id}\t[${t.tier}]\t${t.title}`);
    }
    console.log(`Total listed: ${selected.length} (${JSON.stringify(counts)})`);
    return;
  }

  if (selected.length === 0) {
    console.error(`[e2e] No tests matched (--tier=${opts.tier}, --grep=${opts.grep}).`);
    process.exitCode = 1;
    return;
  }

  console.log(
    `[e2e] Running ${selected.length} test(s) [tier=${opts.tier}, screenshots=${opts.screenshotsDir}, mode=${
      process.env.STUDIO_URL ? `STUDIO_URL=${process.env.STUDIO_URL}` : "isolated temp-dir studio.py --port 0"
    }]`
  );

  let studio = null;
  let browser = null;
  let cleanupStarted = false;

  const cleanup = async () => {
    if (cleanupStarted) return;
    cleanupStarted = true;
    if (browser) await browser.close().catch(() => {});
    if (studio) await studio.close().catch(() => {});
  };

  const onSig = async (sig) => {
    console.error(`\n[e2e] Received ${sig}, cleaning up...`);
    await cleanup();
    process.exit(130);
  };
  process.once("SIGINT", () => void onSig("SIGINT"));
  process.once("SIGTERM", () => void onSig("SIGTERM"));

  let passed = 0;
  let failed = 0;
  const failures = [];

  try {
    studio = await startStudio({ lang: "japanese" });
    browser = await launchBrowser();

    for (const t of selected) {
      const start = Date.now();
      try {
        await t.fn({ studio, browser, screenshotsDir: opts.screenshotsDir });
        passed++;
        console.log(`  PASS  ${t.id} (${Date.now() - start}ms) — ${t.title}`);
      } catch (err) {
        failed++;
        failures.push({ id: t.id, title: t.title, error: err?.stack || String(err) });
        console.log(`  FAIL  ${t.id} (${Date.now() - start}ms) — ${t.title}`);
        console.log(`        ${err?.message || err}`);
      }
    }
  } finally {
    await cleanup();
  }

  console.log(`\n[e2e] Summary: ${passed} passed, ${failed} failed, ${selected.length} total.`);
  if (failures.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("[e2e] Fatal error:", err);
  process.exit(1);
});
