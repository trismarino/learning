/**
 * Shared opaque-box E2E assertions, API helpers, WCAG contrast calculations,
 * and dynamic Unit 1 content discovery helpers.
 */

import assert from "node:assert/strict";

export const DEEP_LAB_IDS = [
  "TK-3.8-verb-particles",
  "TK-4.4.4-noni",
  "TK-4.3-question-marker",
  "TK-4.13-trying",
  "TK-4.5.4-teoku",
  "TK-4.5.5-teiku-tekuru",
];

export const BASELINE_WITH_HITS_ID = "TK-4.5.1-teiru";
export const BASELINE_ZERO_HITS_ID = "TK-3.2-state-of-being";

export const ALL_MECHANICS = ["contrast", "cloze", "parsons", "spot_bug", "listening_seg"];
export const ALL_TELEMETRY_CATEGORIES = [
  "word_lookup",
  "audio_replay",
  "speed_slow",
  "early_reveal",
  "translation_peek",
];
export const NEW_DIAGRAM_KEYS = ["teiku_tekuru", "teoku", "temiru", "question_ka"];
export const SPOILER_LABEL_RE = /(?:\b(?:distractor|wrong|incorrect|correct answer|trap|answer)\s*:|\(\s*(?:distractor|wrong|incorrect|correct(?:\s+answer)?|trap|answer)\s*\)|\[\s*(?:distractor|wrong|incorrect|correct(?:\s+answer)?|trap|answer)\s*\])/i;

export async function waitForNetworkResponse(page, urlPart, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const hit = page.responses.find((r) => r.url.includes(urlPart));
    if (hit) return hit;
    await page.sleep(25);
  }
  throw new Error(`Timed out waiting for network response matching "${urlPart}" (after ${timeoutMs}ms)`);
}

export async function apiJson(baseUrl, route, opts = {}) {
  const res = await fetch(`${baseUrl}${route}`, {
    method: opts.method || "GET",
    headers: opts.body !== undefined ? { "Content-Type": "application/json", ...(opts.headers || {}) } : opts.headers,
    body:
      opts.rawBody !== undefined
        ? opts.rawBody
        : opts.body !== undefined
        ? JSON.stringify(opts.body)
        : undefined,
  });
  let data = null;
  const text = await res.text();
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  return { status: res.status, headers: res.headers, data, text };
}

export function parseRgb(cssColor) {
  if (!cssColor) return null;
  const m = cssColor.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\s*\)/i);
  if (!m) return null;
  return {
    r: Number(m[1]),
    g: Number(m[2]),
    b: Number(m[3]),
    a: m[4] !== undefined ? Number(m[4]) : 1,
  };
}

function relLuminance({ r, g, b }) {
  const toLin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

export function contrastRatio(fgCss, bgCss) {
  const fg = parseRgb(fgCss);
  const bg = parseRgb(bgCss);
  if (!fg || !bg) return null;
  const l1 = relLuminance(fg);
  const l2 = relLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export async function switchView(page, viewName) {
  const sel = `.nav-tab[data-view="${viewName}"]`;
  await page.waitForSelector(sel);
  await page.click(sel);
  const viewIdMap = {
    "study-path": "#viewStudyPath",
    reader: "#viewReader",
    practice: "#viewPractice",
    grammar: "#viewGrammar",
    vocab: "#viewVocab",
  };
  const target = viewIdMap[viewName];
  if (target) {
    await page.waitFor(
      (id) => {
        const el = document.querySelector(id);
        return Boolean(el && !el.classList.contains("hidden"));
      },
      { message: `View ${target} did not become active` },
      target
    );
  }
}

export async function setTheme(page, theme) {
  await page.waitForSelector("#themeBtn");
  const cur = await page.eval(() => document.documentElement.getAttribute("data-theme") || "light");
  if (cur !== theme) {
    await page.click("#themeBtn");
    await page.waitFor(
      (expected) => document.documentElement.getAttribute("data-theme") === expected,
      { message: `Theme did not switch to ${theme}` },
      theme
    );
  }
}

export async function getAllSteps(baseUrl, lang = "japanese") {
  const res = await apiJson(baseUrl, `/api/${lang}/study-path`);
  assert.equal(res.status, 200, `GET /api/${lang}/study-path expected 200, got ${res.status}`);
  const units = res.data?.study_path?.units || [];
  const steps = [];
  for (const u of units) {
    for (const arc of u.arcs || []) {
      for (const st of arc.steps || []) {
        steps.push({ ...st, arc_id: arc.id, unit_id: u.id });
      }
    }
  }
  return { payload: res.data, units, steps };
}

export async function getAllDrills(baseUrl, query = "", lang = "japanese") {
  const suffix = query ? (query.startsWith("?") ? query : `?${query}`) : "";
  const res = await apiJson(baseUrl, `/api/${lang}/drills${suffix}`);
  assert.equal(res.status, 200, `GET /api/${lang}/drills${suffix} expected 200, got ${res.status}`);
  return res.data;
}

export async function launchStudioPage(browser, url, opts = {}) {
  const page = await browser.newContext(opts);
  await page.goto(url);
  await page.waitForSelector(".nav-tab[data-view]");
  return page;
}

export async function resetStudioProgress(baseUrl, lang = "japanese") {
  // Helper for shared live-server scenarios where isolated temp server isn't respawned per test
  // No-op when test spawns its own isolated studio; tests that mutate state should either
  // run in their own isolated studio or account for cumulative state.
  void baseUrl;
  void lang;
}
