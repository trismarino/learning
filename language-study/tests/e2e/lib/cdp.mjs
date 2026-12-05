/**
 * Zero-dependency Node 26 Chrome DevTools Protocol (CDP) driver for cached
 * chrome-headless-shell (159.0.8154.6) using native global WebSocket & fetch.
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const DEFAULT_CHROME_BIN =
  process.env.CHROME_BIN ||
  "/home/fuzzypumpking/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell";

const KEY_DEFS = {
  Enter: { key: "Enter", code: "Enter", keyCode: 13, text: "\r" },
  Escape: { key: "Escape", code: "Escape", keyCode: 27 },
  Esc: { key: "Escape", code: "Escape", keyCode: 27 },
  Space: { key: " ", code: "Space", keyCode: 32, text: " " },
  " ": { key: " ", code: "Space", keyCode: 32, text: " " },
  Tab: { key: "Tab", code: "Tab", keyCode: 9 },
  Backspace: { key: "Backspace", code: "Backspace", keyCode: 8 },
  ArrowLeft: { key: "ArrowLeft", code: "ArrowLeft", keyCode: 37 },
  ArrowUp: { key: "ArrowUp", code: "ArrowUp", keyCode: 38 },
  ArrowRight: { key: "ArrowRight", code: "ArrowRight", keyCode: 39 },
  ArrowDown: { key: "ArrowDown", code: "ArrowDown", keyCode: 40 },
};

function resolveKeyDef(key) {
  if (KEY_DEFS[key]) return KEY_DEFS[key];
  if (key.length === 1) {
    const codePoint = key.toUpperCase().charCodeAt(0);
    const isDigit = key >= "0" && key <= "9";
    const isLetter = (key >= "a" && key <= "z") || (key >= "A" && key <= "Z");
    const code = isDigit ? `Digit${key}` : isLetter ? `Key${key.toUpperCase()}` : key;
    return { key, code, keyCode: codePoint, text: key };
  }
  return { key, code: key, keyCode: 0 };
}

const E2E_INIT_SCRIPT = `
(() => {
  if (window.__E2E_SPIES_INSTALLED__) return;
  window.__E2E_SPIES_INSTALLED__ = true;
  window.__E2E_AUDIO_PLAYS__ = [];
  window.__E2E_AUDIO_PAUSES__ = 0;
  window.__E2E_LAST_AUDIO__ = null;
  window.__E2E_CLIPBOARD_WRITES__ = [];

  const origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) {
    window.__E2E_LAST_AUDIO__ = this;
    window.__E2E_AUDIO_PLAYS__.push({
      src: this.currentSrc || this.src || "",
      playbackRate: this.playbackRate,
      ts: Date.now(),
    });
    try {
      const res = origPlay.apply(this, args);
      if (res && typeof res.catch === "function") {
        return res.catch(() => undefined);
      }
      return Promise.resolve();
    } catch {
      return Promise.resolve();
    }
  };

  const origPause = HTMLMediaElement.prototype.pause;
  HTMLMediaElement.prototype.pause = function (...args) {
    window.__E2E_AUDIO_PAUSES__ += 1;
    try {
      return origPause.apply(this, args);
    } catch {
      return undefined;
    }
  };

  window.__e2eTriggerAudioEnded = () => {
    const el = window.__E2E_LAST_AUDIO__;
    if (!el) return false;
    el.dispatchEvent(new Event("ended"));
    return true;
  };

  const installClipboardSpy = () => {
    const recordWrite = (txt) => {
      window.__E2E_CLIPBOARD_WRITES__.push(String(txt));
    };
    const mockClipboard = {
      writeText: async (txt) => { recordWrite(txt); },
      readText: async () => window.__E2E_CLIPBOARD_WRITES__.at(-1) || "",
    };
    try {
      if (typeof Clipboard !== "undefined" && Clipboard.prototype) {
        const origProtoWrite = Clipboard.prototype.writeText;
        Clipboard.prototype.writeText = async function (txt) {
          recordWrite(txt);
          if (typeof origProtoWrite === "function") {
            try {
              return await origProtoWrite.call(this, String(txt));
            } catch {
              return undefined;
            }
          }
          return undefined;
        };
      }
      if (!navigator.clipboard) {
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          get: () => mockClipboard,
        });
      }
    } catch {
      try {
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          get: () => mockClipboard,
        });
      } catch {
        // Ignore if navigator is sealed
      }
    }
  };
  installClipboardSpy();
})();
`;

export class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.sessionHandlers = new Map();
    this.globalHandlers = new Set();
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", () => resolve(), { once: true });
      this.ws.addEventListener("error", (err) => reject(err.error || new Error("WebSocket error")), {
        once: true,
      });
    });

    this.ws.addEventListener("message", (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      if (msg.id !== undefined) {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          if (msg.error) {
            entry.reject(new Error(`CDP ${entry.method}: ${msg.error.message} (${msg.error.code})`));
          } else {
            entry.resolve(msg.result || {});
          }
        }
      } else if (msg.method) {
        if (msg.sessionId) {
          const handlers = this.sessionHandlers.get(msg.sessionId);
          if (handlers) {
            for (const fn of handlers) fn(msg.method, msg.params || {});
          }
        }
        for (const fn of this.globalHandlers) fn(msg.method, msg.params || {}, msg.sessionId);
      }
    });

    this.ws.addEventListener("close", () => {
      for (const [, entry] of this.pending) {
        entry.reject(new Error(`CDP WebSocket closed before response to ${entry.method}`));
      }
      this.pending.clear();
    });
  }

  send(method, params = {}, sessionId = undefined) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error(`CDP WebSocket not open for ${method}`));
    }
    const id = this.nextId++;
    const payload = sessionId ? { id, method, params, sessionId } : { id, method, params };
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify(payload));
    });
  }

  onSessionEvent(sessionId, fn) {
    if (!this.sessionHandlers.has(sessionId)) {
      this.sessionHandlers.set(sessionId, new Set());
    }
    this.sessionHandlers.get(sessionId).add(fn);
    return () => this.sessionHandlers.get(sessionId)?.delete(fn);
  }

  close() {
    if (this.ws && this.ws.readyState <= WebSocket.OPEN) {
      this.ws.close();
    }
  }
}

export class PageContext {
  constructor(browser, { browserContextId, targetId, sessionId, viewport }) {
    this.browser = browser;
    this.client = browser.client;
    this.browserContextId = browserContextId;
    this.targetId = targetId;
    this.sessionId = sessionId;
    this.viewport = viewport;

    this.consoleErrors = [];
    this.pageErrors = [];
    this.failedRequests = [];
    this.httpErrors = [];
    this.responses = [];
    this._requestUrls = new Map();
    this._fetchHandlers = [];
    this._loadResolvers = [];
    this._disposed = false;

    this._unsub = this.client.onSessionEvent(sessionId, (method, params) => {
      this._handleEvent(method, params);
    });
  }

  _handleEvent(method, params) {
    if (method === "Runtime.consoleAPICalled") {
      if (params.type === "error") {
        const text = (params.args || [])
          .map((a) => a.value ?? a.description ?? JSON.stringify(a))
          .join(" ");
        this.consoleErrors.push(text);
      }
    } else if (method === "Runtime.exceptionThrown") {
      const details = params.exceptionDetails || {};
      const text =
        details.exception?.description ||
        details.text ||
        JSON.stringify(details);
      this.pageErrors.push(text);
    } else if (method === "Network.requestWillBeSent") {
      this._requestUrls.set(params.requestId, params.request?.url || "");
    } else if (method === "Network.loadingFailed") {
      if (!params.canceled) {
        const url = this._requestUrls.get(params.requestId) || params.requestId;
        this.failedRequests.push({ url, errorText: params.errorText || "loadingFailed" });
      }
    } else if (method === "Network.responseReceived") {
      const resp = params.response || {};
      const entry = {
        requestId: params.requestId,
        url: resp.url || "",
        status: resp.status,
        statusText: resp.statusText || "",
        mimeType: resp.mimeType || "",
        type: params.type || "",
      };
      this.responses.push(entry);
      if (resp.status >= 400) {
        this.httpErrors.push(entry);
      }
    } else if (method === "Page.loadEventFired") {
      const resolvers = this._loadResolvers.splice(0);
      for (const r of resolvers) r();
    } else if (method === "Fetch.requestPaused") {
      this._onFetchPaused(params).catch(() => {});
    }
  }

  async _onFetchPaused(params) {
    const reqUrl = params.request?.url || "";
    for (const h of this._fetchHandlers) {
      if (h.match(reqUrl, params.request)) {
        const res = await h.handler(params.request);
        const bodyB64 = Buffer.from(
          typeof res.body === "string" ? res.body : JSON.stringify(res.body ?? {}),
          "utf8"
        ).toString("base64");
        const headers = Object.entries(
          res.headers || { "Content-Type": "application/json; charset=utf-8" }
        ).map(([name, value]) => ({ name, value: String(value) }));
        await this.send("Fetch.fulfillRequest", {
          requestId: params.requestId,
          responseCode: res.status ?? 200,
          responseHeaders: headers,
          body: bodyB64,
        });
        return;
      }
    }
    await this.send("Fetch.continueRequest", { requestId: params.requestId });
  }

  send(method, params = {}) {
    return this.client.send(method, params, this.sessionId);
  }

  async init({ installSpies = true } = {}) {
    await this.send("Page.enable");
    await this.send("Runtime.enable");
    await this.send("Network.enable");
    await this.send("DOM.enable");
    await this.setViewport(this.viewport.width, this.viewport.height);
    if (installSpies) {
      await this.send("Page.addScriptToEvaluateOnNewDocument", { source: E2E_INIT_SCRIPT });
    }
  }

  async setViewport(width, height) {
    this.viewport = { width, height };
    await this.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width <= 480,
    });
  }

  clearLogs() {
    this.consoleErrors.length = 0;
    this.pageErrors.length = 0;
    this.failedRequests.length = 0;
    this.httpErrors.length = 0;
    this.responses.length = 0;
  }

  assertClean({ allowHttpStatuses = [], allowUrls = [] } = {}) {
    const unexpectedHttp = this.httpErrors.filter(
      (e) =>
        !allowHttpStatuses.includes(e.status) &&
        !allowUrls.some((pat) => (typeof pat === "string" ? e.url.includes(pat) : pat.test(e.url)))
    );
    const problems = [];
    if (this.consoleErrors.length) problems.push(`console.error: ${this.consoleErrors.join(" | ")}`);
    if (this.pageErrors.length) problems.push(`pageerror: ${this.pageErrors.join(" | ")}`);
    if (this.failedRequests.length) {
      problems.push(`failedRequests: ${this.failedRequests.map((f) => `${f.url} (${f.errorText})`).join(" | ")}`);
    }
    if (unexpectedHttp.length) {
      problems.push(`HTTP >=400: ${unexpectedHttp.map((h) => `${h.status} ${h.url}`).join(" | ")}`);
    }
    if (problems.length) {
      throw new Error(`Browser runtime/network hygiene failure:\n  - ${problems.join("\n  - ")}`);
    }
  }

  async goto(url, { timeoutMs = 15000 } = {}) {
    const loadPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timed out loading ${url}`)), timeoutMs);
      this._loadResolvers.push(() => {
        clearTimeout(timer);
        resolve();
      });
    });
    const nav = await this.send("Page.navigate", { url });
    if (nav.errorText) {
      throw new Error(`Navigation error for ${url}: ${nav.errorText}`);
    }
    await loadPromise;
    await this.sleep(150);
  }

  async reload({ timeoutMs = 15000 } = {}) {
    const loadPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timed out on Page.reload")), timeoutMs);
      this._loadResolvers.push(() => {
        clearTimeout(timer);
        resolve();
      });
    });
    await this.send("Page.reload", { ignoreCache: true });
    await loadPromise;
    await this.sleep(150);
  }

  sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  async eval(fnOrExpr, ...args) {
    let expression;
    if (typeof fnOrExpr === "function") {
      const serializedArgs = args.map((a) => JSON.stringify(a)).join(", ");
      expression = `(${fnOrExpr.toString()})(${serializedArgs})`;
    } else {
      expression = fnOrExpr;
    }
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      const msg =
        res.exceptionDetails.exception?.description ||
        res.exceptionDetails.text ||
        "Runtime.evaluate exception";
      throw new Error(msg);
    }
    return res.result ? res.result.value : undefined;
  }

  async waitFor(fnOrExpr, { timeout = 8000, interval = 50, message = "waitFor timeout" } = {}, ...args) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      const val = await this.eval(fnOrExpr, ...args);
      if (val) return val;
      await this.sleep(interval);
    }
    throw new Error(`${message} (after ${timeout}ms)`);
  }

  async waitForSelector(selector, { visible = true, timeout = 8000 } = {}) {
    return this.waitFor(
      (sel, reqVisible) => {
        const el = document.querySelector(sel);
        if (!el) return false;
        if (!reqVisible) return true;
        const st = getComputedStyle(el);
        if (st.display === "none" || st.visibility === "hidden" || Number(st.opacity) === 0) {
          return false;
        }
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      },
      { timeout, message: `waitForSelector(${selector}, visible=${visible})` },
      selector,
      visible
    );
  }

  async getBox(selector) {
    return this.eval((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, left: r.left, right: r.right, bottom: r.bottom };
    }, selector);
  }

  async getStyle(selector, props = ["color", "backgroundColor", "cursor", "display", "visibility", "zIndex"]) {
    return this.eval(
      (sel, propList) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const cs = getComputedStyle(el);
        const out = {};
        for (const p of propList) out[p] = cs[p];
        return out;
      },
      selector,
      props
    );
  }

  async _scrollCenter(selector) {
    const box = await this.eval((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      el.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height };
    }, selector);
    if (!box || box.width <= 0 || box.height <= 0) {
      throw new Error(`Element not clickable/visible: ${selector} (${JSON.stringify(box)})`);
    }
    return box;
  }

  async click(selector) {
    await this.waitForSelector(selector, { visible: true });
    const pt = await this._scrollCenter(selector);
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y });
    await this.send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x: pt.x,
      y: pt.y,
      button: "left",
      clickCount: 1,
    });
    await this.send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x: pt.x,
      y: pt.y,
      button: "left",
      clickCount: 1,
    });
    await this.sleep(60);
  }

  async clickPoint(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await this.send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x,
      y,
      button: "left",
      clickCount: 1,
    });
    await this.send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x,
      y,
      button: "left",
      clickCount: 1,
    });
    await this.sleep(60);
  }

  async hover(selector) {
    await this.waitForSelector(selector, { visible: true });
    const pt = await this._scrollCenter(selector);
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y });
    await this.sleep(60);
  }

  async press(key) {
    const def = resolveKeyDef(key);
    await this.send("Input.dispatchKeyEvent", {
      type: def.text ? "keyDown" : "rawKeyDown",
      key: def.key,
      code: def.code,
      windowsVirtualKeyCode: def.keyCode,
      nativeVirtualKeyCode: def.keyCode,
      text: def.text || undefined,
      unmodifiedText: def.text || undefined,
    });
    await this.send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: def.key,
      code: def.code,
      windowsVirtualKeyCode: def.keyCode,
      nativeVirtualKeyCode: def.keyCode,
    });
    await this.sleep(60);
  }

  async fill(selector, value) {
    await this.click(selector);
    await this.eval(
      (sel, val) => {
        const el = document.querySelector(sel);
        if (!el) throw new Error("Missing input " + sel);
        el.focus();
        el.value = val;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      },
      selector,
      value
    );
    await this.sleep(60);
  }

  async select(selector, value) {
    await this.waitForSelector(selector, { visible: true });
    await this.eval(
      (sel, val) => {
        const el = document.querySelector(sel);
        if (!el) throw new Error("Missing select " + sel);
        el.value = val;
        el.dispatchEvent(new Event("change", { bubbles: true }));
      },
      selector,
      value
    );
    await this.sleep(80);
  }

  async mockRoute(urlMatcher, handler) {
    if (this._fetchHandlers.length === 0) {
      await this.send("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
    }
    const match =
      typeof urlMatcher === "function"
        ? urlMatcher
        : typeof urlMatcher === "string"
        ? (u) => u.includes(urlMatcher)
        : (u) => urlMatcher.test(u);
    this._fetchHandlers.push({ match, handler });
  }

  async clearMocks() {
    this._fetchHandlers = [];
    await this.send("Fetch.disable").catch(() => {});
  }

  async screenshot(outPath, { fullPage = false } = {}) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const params = { format: "png" };
    if (fullPage) {
      const metrics = await this.send("Page.getLayoutMetrics");
      const content = metrics.cssContentSize || metrics.contentSize;
      params.clip = {
        x: 0,
        y: 0,
        width: Math.max(this.viewport.width, Math.ceil(content.width)),
        height: Math.max(this.viewport.height, Math.ceil(content.height)),
        scale: 1,
      };
      params.captureBeyondViewport = true;
    }
    const { data } = await this.send("Page.captureScreenshot", params);
    const buf = Buffer.from(data, "base64");
    fs.writeFileSync(outPath, buf);
    return { path: outPath, bytes: buf.length };
  }

  async dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this._unsub();
    await this.client
      .send("Target.disposeBrowserContext", { browserContextId: this.browserContextId })
      .catch(() => {});
  }
}

export class HeadlessBrowser {
  constructor({ proc, userDataDir, client }) {
    this.proc = proc;
    this.userDataDir = userDataDir;
    this.client = client;
    this._closed = false;
  }

  async newContext(opts = {}) {
    const viewport = opts.viewport || { width: 1280, height: 800 };
    const { browserContextId } = await this.client.send("Target.createBrowserContext");
    const { targetId } = await this.client.send("Target.createTarget", {
      url: "about:blank",
      browserContextId,
    });
    const { sessionId } = await this.client.send("Target.attachToTarget", {
      targetId,
      flatten: true,
    });
    const page = new PageContext(this, { browserContextId, targetId, sessionId, viewport });
    await page.init({ installSpies: opts.installSpies !== false });
    return page;
  }

  async close() {
    if (this._closed) return;
    this._closed = true;
    try {
      await Promise.race([
        this.client.send("Browser.close").catch(() => {}),
        new Promise((r) => setTimeout(r, 600)),
      ]);
    } finally {
      this.client.close();
      if (this.proc.exitCode === null) {
        this.proc.kill("SIGTERM");
        await new Promise((r) => {
          const timer = setTimeout(() => {
            if (this.proc.exitCode === null) this.proc.kill("SIGKILL");
            r();
          }, 1500);
          this.proc.once("exit", () => {
            clearTimeout(timer);
            r();
          });
        });
      }
      fs.rmSync(this.userDataDir, { recursive: true, force: true });
    }
  }
}

export async function launchBrowser({ binary = DEFAULT_CHROME_BIN, timeoutMs = 15000 } = {}) {
  if (!fs.existsSync(binary)) {
    throw new Error(`Headless Chromium binary not found at: ${binary}`);
  }
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "ls-e2e-chrome-"));
  const args = [
    "--headless",
    "--remote-debugging-port=0",
    `--user-data-dir=${userDataDir}`,
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--disable-background-networking",
    "--disable-default-apps",
    "--mute-audio",
    "--window-size=1280,800",
    "about:blank",
  ];
  const proc = spawn(binary, args, {
    env: {
      ...process.env,
      XDG_CONFIG_HOME: userDataDir,
      XDG_CACHE_HOME: userDataDir,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stderrBuf = "";
  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for DevTools WS URL. stderr:\n${stderrBuf}`));
    }, timeoutMs);

    const onData = (chunk) => {
      stderrBuf += chunk.toString("utf8");
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        proc.stderr.off("data", onData);
        resolve(m[1]);
      }
    };
    proc.stderr.on("data", onData);
    proc.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chromium exited early (${code}). stderr:\n${stderrBuf}`));
    });
  }).catch((err) => {
    if (proc.exitCode === null) proc.kill("SIGKILL");
    fs.rmSync(userDataDir, { recursive: true, force: true });
    throw err;
  });

  const client = new CdpClient(wsUrl);
  await client.connect();
  return new HeadlessBrowser({ proc, userDataDir, client });
}
