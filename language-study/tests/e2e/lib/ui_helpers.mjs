/**
 * Semantic / contractual UI interaction helpers for opaque-box browser tests.
 * Uses only PROJECT.md §3 contractual DOM IDs, semantic text/ARIA roles, and data-* attributes.
 */

import assert from "node:assert/strict";

export async function waitForStudyPathReady(page) {
  await page.waitForSelector("#viewStudyPath");
  await page.waitFor(() => {
    const view = document.querySelector("#viewStudyPath");
    if (!view || view.classList.contains("hidden")) return false;
    return !/Loading study path/i.test(view.textContent || "");
  }, { message: "#viewStudyPath did not finish loading" });
}

export async function openConceptLabFromGrammar(page, grammarId) {
  await page.click('.nav-tab[data-view="grammar"]');
  await page.waitForSelector("#viewGrammar:not(.hidden)");
  await page.waitFor(() => document.querySelectorAll("#grammarList > *").length > 0, {
    message: "Grammar Map cards did not render",
  });
  await page.fill("#grammarSearch", grammarId);
  await page.waitFor(
    (gid) => {
      const cards = [...document.querySelectorAll("#grammarList > *")];
      return cards.some((el) => (el.textContent || "").includes(gid) || el.dataset.grammarId === gid);
    },
    { message: `Grammar card for ${grammarId} not found after search` },
    grammarId
  );
  const clicked = await page.eval((gid) => {
    const cards = [...document.querySelectorAll("#grammarList > *")];
    const card = cards.find((el) => el.dataset.grammarId === gid || (el.textContent || "").includes(gid));
    if (!card) return false;
    const btn =
      card.querySelector(`[data-open-lab="${gid}"]`) ||
      [...card.querySelectorAll("button")].find((b) => /concept lab|open lab|lab/i.test(b.textContent || ""));
    if (!btn) return false;
    btn.click();
    return true;
  }, grammarId);
  assert.equal(clicked, true, `Could not find Concept Lab button on Grammar card for ${grammarId}`);
  await waitForConceptLabOpen(page);
}

export async function waitForConceptLabOpen(page) {
  await page.waitFor(() => {
    const modal = document.querySelector("#conceptLabModal");
    if (!modal || modal.classList.contains("hidden")) return false;
    const body = document.querySelector("#labModalBody");
    return Boolean(body && body.textContent.trim().length > 0 && !/Loading/i.test(body.textContent));
  }, { message: "#conceptLabModal did not open with loaded content" });
}

export async function closeConceptLab(page, method = "button") {
  if (method === "esc") {
    await page.press("Escape");
  } else if (method === "backdrop") {
    await page.clickPoint(5, 5);
  } else {
    await page.click("#labCloseBtn");
  }
  await page.waitFor(() => document.querySelector("#conceptLabModal")?.classList.contains("hidden"), {
    message: "#conceptLabModal did not close",
  });
}

export async function openPassageInReader(page, passageId, mode = "reading") {
  await page.click('.nav-tab[data-view="reader"]');
  await page.waitForSelector("#viewReader:not(.hidden)");
  await page.waitFor(() => document.querySelectorAll("#passageSelect option").length > 0, {
    message: "#passageSelect options did not load",
  });
  const curVal = await page.eval(() => document.getElementById("passageSelect")?.value);
  if (curVal !== passageId) {
    await page.select("#passageSelect", passageId);
    await page.waitFor(
      (pid) => {
        const sel = document.getElementById("passageSelect");
        return sel?.value === pid && document.querySelectorAll("#passageCanvas .sentence-row").length > 0;
      },
      { message: `Passage ${passageId} did not load` },
      passageId
    );
  } else {
    await page.waitForSelector("#passageCanvas .sentence-row");
  }
  const modeBtnSel = `.seg-btn[data-mode="${mode}"]`;
  const isAlready = await page.eval(
    (s) => document.querySelector(s)?.classList.contains("active"),
    modeBtnSel
  );
  if (!isAlready) {
    await page.click(modeBtnSel);
  }
}

export async function clickGrammarTokenInPassage(page, surfaceOrGrammarId) {
  const found = await page.eval((needle) => {
    const tokens = [...document.querySelectorAll("#passageCanvas .tok")];
    const tok = tokens.find(
      (el) =>
        (el.textContent || "").includes(needle) ||
        el.dataset.grammarId === needle
    );
    if (!tok) return null;
    tok.scrollIntoView({ behavior: "instant", block: "center" });
    const r = tok.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, text: tok.textContent };
  }, surfaceOrGrammarId);
  assert.ok(found, `Token "${surfaceOrGrammarId}" not found in passage`);
  await page.clickPoint(found.x, found.y);
  await page.waitFor(() => !document.querySelector("#wordPopover")?.classList.contains("hidden"), {
    message: `#wordPopover did not open after clicking "${surfaceOrGrammarId}"`,
  });
}

export async function getPracticeOptions(page) {
  return page.eval(() => {
    const view = document.querySelector("#viewPractice");
    if (!view) return [];
    // Support contractual option selectors or generic drill choice buttons inside the active card
    let btns = [...view.querySelectorAll("[data-option-idx], .drill-option, .choice-btn, .option-btn")];
    if (btns.length === 0) {
      // Fallback: exclude toolbar/filter/navigation/audio/next/submit buttons
      btns = [...view.querySelectorAll("button")].filter((b) => {
        if (b.closest(".filter-bar, .practice-controls, .drill-header, .drill-feedback, .parsons-bank, .parsons-tray")) {
          return false;
        }
        const txt = (b.textContent || "").trim();
        return txt.length > 0 && !/^(next|submit|check|clear|reset|play|replay|concept lab|open concept lab|back|review)/i.test(txt);
      });
    }
    return btns.map((b, idx) => ({
      idx,
      text: (b.textContent || "").trim(),
      disabled: Boolean(b.disabled),
      dataset: { ...b.dataset },
      className: b.className,
    }));
  });
}

export async function clickPracticeOption(page, optionIdx) {
  const clicked = await page.eval((idx) => {
    const view = document.querySelector("#viewPractice");
    if (!view) return false;
    let btns = [...view.querySelectorAll("[data-option-idx], .drill-option, .choice-btn, .option-btn")];
    if (btns.length === 0) {
      btns = [...view.querySelectorAll("button")].filter((b) => {
        if (b.closest(".filter-bar, .practice-controls, .drill-header, .drill-feedback, .parsons-bank, .parsons-tray")) {
          return false;
        }
        const txt = (b.textContent || "").trim();
        return txt.length > 0 && !/^(next|submit|check|clear|reset|play|replay|concept lab|open concept lab|back|review)/i.test(txt);
      });
    }
    const target = btns[idx];
    if (!target) return false;
    target.scrollIntoView({ behavior: "instant", block: "center" });
    target.click();
    return true;
  }, optionIdx);
  assert.equal(clicked, true, `Practice option ${optionIdx} not found`);
  await page.sleep(80);
}

export async function startPracticeViaApiParams(page, { set = "", grammar = "", mechanic = "", mode = "" } = {}) {
  const ok = await page.eval((opts) => {
    if (typeof window.LanguageStudio?.startPractice !== "function") return false;
    window.LanguageStudio.startPractice(opts);
    return true;
  }, { set, grammar, mechanic, mode });
  assert.equal(ok, true, "window.LanguageStudio.startPractice must exist");
  await page.waitForSelector("#viewPractice:not(.hidden)");
  await page.waitFor(() => {
    const v = document.querySelector("#viewPractice");
    return v && !/Loading/i.test(v.textContent || "");
  }, { message: "#viewPractice did not finish loading" });
}
