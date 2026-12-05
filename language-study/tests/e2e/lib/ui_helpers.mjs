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
    (gid) =>
      Boolean(
        [...document.querySelectorAll("#grammarList button[data-grammar-id]")].find(
          (b) => b.dataset.grammarId === gid
        )
      ) ||
      [...document.querySelectorAll("#grammarList > *")].some(
        (el) => (el.textContent || "").includes(gid) || el.dataset.grammarId === gid
      ),
    { message: `Grammar card Lab button for ${grammarId} not found after search` },
    grammarId
  );
  const clicked = await page.eval((gid) => {
    const directBtn = [...document.querySelectorAll("#grammarList button[data-grammar-id]")].find(
      (b) => b.dataset.grammarId === gid
    );
    if (directBtn) {
      directBtn.scrollIntoView({ behavior: "instant", block: "center" });
      directBtn.click();
      return true;
    }
    const cards = [...document.querySelectorAll("#grammarList > *")];
    const card = cards.find((el) => el.dataset.grammarId === gid || (el.textContent || "").includes(gid));
    if (!card) return false;
    const btn =
      card.querySelector(`[data-open-lab="${gid}"]`) ||
      [...card.querySelectorAll("button")].find((b) => /concept lab|open lab|lab/i.test(b.textContent || ""));
    if (!btn) return false;
    btn.scrollIntoView({ behavior: "instant", block: "center" });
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
    const footer = document.querySelector("#labModalFooter");
    const bodyText = (body?.textContent || "").trim();
    return Boolean(
      bodyText.length > 20 &&
      !/^Loading concept lab/i.test(bodyText) &&
      (!footer || !footer.classList.contains("hidden"))
    );
  }, { message: "#conceptLabModal did not open with loaded content" });
}

export async function waitForNextBriefLoaded(page) {
  await page.waitFor(() => {
    const modal = document.querySelector("#nextBriefModal");
    if (!modal || modal.classList.contains("hidden")) return false;
    const md = document.querySelector("#nextBriefMarkdown")?.textContent || "";
    return md.trim().length > 20 && !/Generating brief/i.test(md);
  }, { message: "#nextBriefModal did not finish generating brief" });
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

async function clickGrammarTokenPoint(page, surfaceOrGrammarId) {
  const found = await page.eval(async (needle) => {
    const tokens = [...document.querySelectorAll("#passageCanvas .tok")];
    const tok = tokens.find(
      (el) =>
        (el.textContent || "").includes(needle) ||
        el.dataset.grammarId === needle
    );
    if (!tok) return null;
    const topbarH = document.querySelector(".topbar")?.getBoundingClientRect().height || 72;
    const offset = Math.max(140, Math.ceil(topbarH + 40));
    tok.scrollIntoView({ behavior: "instant", block: "start" });
    window.scrollBy(0, -offset);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const r = tok.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const hit = document.elementFromPoint(cx, cy);
    const hitOk = Boolean(hit && (tok === hit || tok.contains(hit)));
    return {
      x: cx,
      y: cy,
      text: tok.textContent,
      hitOk,
      hitTag: hit?.tagName || null,
      hitId: hit?.id || null,
    };
  }, surfaceOrGrammarId);
  assert.ok(found, `Token "${surfaceOrGrammarId}" not found in passage`);
  assert.equal(
    found.hitOk,
    true,
    `Token "${surfaceOrGrammarId}" obscured at (${found.x}, ${found.y}) by <${found.hitTag}#${found.hitId}>`
  );
  await page.clickPoint(found.x, found.y);
}

export async function clickGrammarTokenInPassage(page, surfaceOrGrammarId) {
  await clickGrammarTokenPoint(page, surfaceOrGrammarId);
  await page.waitFor(() => !document.querySelector("#wordPopover")?.classList.contains("hidden"), {
    message: `#wordPopover did not open after clicking "${surfaceOrGrammarId}"`,
  });
}

export async function unpinGrammarTokenInPassage(page, surfaceOrGrammarId) {
  await clickGrammarTokenPoint(page, surfaceOrGrammarId);
  await page.waitFor(() => Boolean(document.querySelector("#wordPopover")?.classList.contains("hidden")), {
    message: `#wordPopover did not close after unpinning "${surfaceOrGrammarId}"`,
  });
}

export async function getPracticeOptions(page) {
  return page.eval(() => {
    const view = document.querySelector("#viewPractice");
    if (!view) return [];
    let btns = [...view.querySelectorAll("[data-opt-idx], [data-option-idx], .drill-option, .choice-btn, .option-btn")];
    if (btns.length === 0) {
      btns = [...view.querySelectorAll("button")].filter((b) => {
        if (b.closest(".filter-bar, .practice-bar, .practice-controls, .drill-header, .drill-feedback, .parsons-bank, .parsons-pool, .parsons-tray")) {
          return false;
        }
        const txt = (b.textContent || "").trim();
        return txt.length > 0 && !/^(next|submit|check|clear|reset|undo|play|replay|concept lab|open concept lab|back|review)/i.test(txt);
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
    let btns = [...view.querySelectorAll("[data-opt-idx], [data-option-idx], .drill-option, .choice-btn, .option-btn")];
    if (btns.length === 0) {
      btns = [...view.querySelectorAll("button")].filter((b) => {
        if (b.closest(".filter-bar, .practice-bar, .practice-controls, .drill-header, .drill-feedback, .parsons-bank, .parsons-pool, .parsons-tray")) {
          return false;
        }
        const txt = (b.textContent || "").trim();
        return txt.length > 0 && !/^(next|submit|check|clear|reset|undo|play|replay|concept lab|open concept lab|back|review)/i.test(txt);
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

export async function submitPracticeAnswer(page, method = "enter") {
  await page.waitFor(
    () => {
      const btn = document.getElementById("drillSubmitBtn");
      return Boolean(btn && !btn.disabled);
    },
    { message: "#drillSubmitBtn not enabled before submit" }
  );
  if (method === "button") {
    await page.click("#drillSubmitBtn");
  } else {
    await page.press("Enter");
  }
  await page.waitFor(
    () => Boolean(document.querySelector("#viewPractice #drillFeedback, #viewPractice .drill-summary-card")),
    { message: "#drillFeedback did not appear after submitting answer" }
  );
}

export async function advancePracticeDrill(page, method = "enter") {
  await page.waitFor(
    () => Boolean(document.querySelector("#viewPractice #drillNextBtn")),
    { message: "#drillNextBtn not found before advancing drill" }
  );
  if (method === "button") {
    await page.click("#drillNextBtn");
  } else {
    await page.press("Enter");
  }
  await page.waitFor(
    () =>
      !document.querySelector("#viewPractice #drillFeedback") ||
      Boolean(document.querySelector("#viewPractice .drill-summary-card")),
    { message: "Practice did not advance to next drill or completion summary" }
  );
}

export async function getParsonsPoolButtons(page) {
  return page.eval(() =>
    [...document.querySelectorAll("#viewPractice #parsonsPool button")].map((b, pos) => ({
      pos,
      text: (b.textContent || "").trim(),
      disabled: Boolean(b.disabled),
      used: b.classList.contains("used"),
      blockIdx: b.dataset.blockIdx !== undefined ? Number(b.dataset.blockIdx) : null,
    }))
  );
}

export async function getParsonsTrayButtons(page) {
  return page.eval(() =>
    [...document.querySelectorAll("#viewPractice #parsonsTray button")].map((b, pos) => ({
      pos,
      text: (b.textContent || "").trim(),
      disabled: Boolean(b.disabled),
      trayPos: b.dataset.trayPos !== undefined ? Number(b.dataset.trayPos) : pos,
    }))
  );
}

export async function placeParsonsBlocksByOrder(page, blocks, order) {
  for (const bIdx of order) {
    const expectedText = String(blocks[bIdx] || "").trim();
    const ok = await page.eval(
      (idx, text) => {
        const poolBtns = [...document.querySelectorAll("#viewPractice #parsonsPool button")].filter(
          (b) => !b.disabled
        );
        const exactIdx = poolBtns.find((b) => b.dataset.blockIdx === String(idx));
        const byText = poolBtns.find((b) => (b.textContent || "").trim() === text);
        const target = exactIdx || byText;
        if (!target) return false;
        target.scrollIntoView({ behavior: "instant", block: "center" });
        target.click();
        return true;
      },
      bIdx,
      expectedText
    );
    assert.equal(ok, true, `Failed placing Parsons block ${bIdx} ("${expectedText}")`);
  }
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
