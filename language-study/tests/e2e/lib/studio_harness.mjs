/**
 * Server isolation harness for Language Studio E2E suite.
 *
 * Mode 1 (default): Copies scripts/*.py and <lang>/data/ + GRAMMAR_OUTLINE.md
 * into an ephemeral mkdtemp root, symlinks read-only studio/, media/, passages/,
 * audio/, and runs `python3 <tmp>/scripts/studio.py --port 0`.
 * NEVER symlinks scripts/ or <lang>/ so studio.py Path(__file__).resolve() and
 * get_lang_dir() remain 100% isolated from the real workspace.
 *
 * Mode 2 (STUDIO_URL env var): Connects to an already-running server and
 * snapshots/restores the 6 mutable paths in `finally`.
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_LANG_ROOT = path.resolve(HERE, "..", "..", "..");

const MUTABLE_DATA_FILES = [
  "vocab-bank.json",
  "daily-log.json",
  "grammar-map.json",
  "study-state.json",
  "friction-log.json",
];

const ACTIVE_STUDIOS = new Set();

function isProcAlive(proc) {
  return Boolean(proc && proc.exitCode === null && proc.signalCode === null);
}

async function terminateChild(proc, { graceMs = 1500 } = {}) {
  if (!isProcAlive(proc)) return;
  try {
    proc.kill("SIGTERM");
  } catch {
    return;
  }
  await new Promise((resolve) => {
    const onExit = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      proc.off("exit", onExit);
      if (isProcAlive(proc)) {
        try {
          proc.kill("SIGKILL");
        } catch {
          // already gone
        }
      }
      resolve();
    }, graceMs);
    proc.once("exit", onExit);
    if (!isProcAlive(proc)) {
      proc.off("exit", onExit);
      clearTimeout(timer);
      resolve();
    }
  });
}

function isLoopbackHost(hostname) {
  const h = (hostname || "").toLowerCase();
  return h === "127.0.0.1" || h === "localhost" || h === "::1" || h === "[::1]";
}

export async function closeAllStudios() {
  const entries = [...ACTIVE_STUDIOS];
  await Promise.allSettled(entries.map((entry) => entry.close()));
}

function copyDirRecursive(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const src = path.join(srcDir, entry.name);
    const dst = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__pycache__") continue;
      copyDirRecursive(src, dst);
    } else if (entry.isFile()) {
      fs.copyFileSync(src, dst);
    }
  }
}

export function snapshotMutableState(lang = "japanese") {
  const langDir = path.join(REPO_LANG_ROOT, lang);
  const dataDir = path.join(langDir, "data");
  const files = [
    ...MUTABLE_DATA_FILES.map((f) => path.join(dataDir, f)),
    path.join(langDir, "GRAMMAR_OUTLINE.md"),
  ];
  return files.map((filePath) => ({
    filePath,
    existed: fs.existsSync(filePath),
    bytes: fs.existsSync(filePath) ? fs.readFileSync(filePath) : null,
  }));
}

export function restoreMutableState(snapshots) {
  for (const snap of snapshots) {
    if (snap.existed) {
      fs.mkdirSync(path.dirname(snap.filePath), { recursive: true });
      fs.writeFileSync(snap.filePath, snap.bytes);
    } else if (fs.existsSync(snap.filePath)) {
      fs.rmSync(snap.filePath, { force: true });
    }
  }
}

/**
 * Starts an isolated temp-dir studio.py --port 0 instance (or attaches to
 * STUDIO_URL with backup/restore).
 */
export async function startStudio({ lang = "japanese", seedMutator = null, forceIsolated = false } = {}) {
  const externalUrl = !forceIsolated && process.env.STUDIO_URL ? process.env.STUDIO_URL.replace(/\/+$/, "") : null;

  if (externalUrl) {
    let parsedUrl;
    try {
      parsedUrl = new URL(externalUrl);
    } catch (err) {
      throw new Error(`Invalid STUDIO_URL "${externalUrl}": ${err.message}`);
    }
    const localSnapshot = isLoopbackHost(parsedUrl.hostname);
    if (!localSnapshot) {
      console.warn(
        `[e2e] STUDIO_URL (${externalUrl}) is non-loopback; skipping local REPO_LANG_ROOT snapshot/restore.`
      );
    }
    const snapshots = localSnapshot ? snapshotMutableState(lang) : null;
    const health = await fetch(`${externalUrl}/api/health`).then((r) => r.json());
    if (!health?.ok) {
      throw new Error(`STUDIO_URL ${externalUrl} did not respond ok on /api/health`);
    }
    let closePromise = null;
    const closeExternal = () => {
      if (!closePromise) {
        closePromise = (async () => {
          try {
            if (snapshots) {
              restoreMutableState(snapshots);
            }
          } finally {
            ACTIVE_STUDIOS.delete(entry);
          }
        })();
      }
      return closePromise;
    };
    const entry = { close: closeExternal };
    ACTIVE_STUDIOS.add(entry);
    return {
      url: externalUrl,
      isolated: false,
      tmpRoot: null,
      langDir: path.join(REPO_LANG_ROOT, lang),
      dataDir: path.join(REPO_LANG_ROOT, lang, "data"),
      close: closeExternal,
    };
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ls-e2e-studio-"));
  const state = { proc: null, closePromise: null };
  const closeStudio = ({ forceKill = false } = {}) => {
    if (!state.closePromise) {
      state.closePromise = (async () => {
        try {
          if (state.proc) {
            if (forceKill && isProcAlive(state.proc)) {
              try {
                state.proc.kill("SIGKILL");
              } catch {
                // already gone
              }
              await terminateChild(state.proc, { graceMs: 250 });
            } else {
              await terminateChild(state.proc, { graceMs: 1500 });
            }
          }
        } finally {
          try {
            fs.rmSync(tmpRoot, { recursive: true, force: true });
          } finally {
            ACTIVE_STUDIOS.delete(entry);
          }
        }
      })();
    }
    return state.closePromise;
  };
  const entry = { close: () => closeStudio() };
  ACTIVE_STUDIOS.add(entry);

  try {
    // 1. Copy scripts/*.py (MUST copy so Path(__file__).resolve() resolves to tmpRoot)
    const tmpScripts = path.join(tmpRoot, "scripts");
    fs.mkdirSync(tmpScripts, { recursive: true });
    for (const entryItem of fs.readdirSync(path.join(REPO_LANG_ROOT, "scripts"), { withFileTypes: true })) {
      if (entryItem.isFile() && entryItem.name.endsWith(".py")) {
        fs.copyFileSync(
          path.join(REPO_LANG_ROOT, "scripts", entryItem.name),
          path.join(tmpScripts, entryItem.name)
        );
      }
    }

    // 2. Symlink read-only frontend & media trees
    fs.symlinkSync(path.join(REPO_LANG_ROOT, "studio"), path.join(tmpRoot, "studio"), "dir");
    if (fs.existsSync(path.join(REPO_LANG_ROOT, "media"))) {
      fs.symlinkSync(path.join(REPO_LANG_ROOT, "media"), path.join(tmpRoot, "media"), "dir");
    }

    // 3. Create real <tmpRoot>/<lang>/ dir & copy mutable data + outline
    const realLangDir = path.join(REPO_LANG_ROOT, lang);
    const tmpLangDir = path.join(tmpRoot, lang);
    const tmpDataDir = path.join(tmpLangDir, "data");
    fs.mkdirSync(tmpLangDir, { recursive: true });

    if (fs.existsSync(path.join(realLangDir, "data"))) {
      copyDirRecursive(path.join(realLangDir, "data"), tmpDataDir);
    } else {
      fs.mkdirSync(tmpDataDir, { recursive: true });
    }

    const outlineSrc = path.join(realLangDir, "GRAMMAR_OUTLINE.md");
    if (fs.existsSync(outlineSrc)) {
      fs.copyFileSync(outlineSrc, path.join(tmpLangDir, "GRAMMAR_OUTLINE.md"));
    }

    for (const roSub of ["passages", "audio"]) {
      const roPath = path.join(realLangDir, roSub);
      if (fs.existsSync(roPath)) {
        fs.symlinkSync(roPath, path.join(tmpLangDir, roSub), "dir");
      }
    }

    // 4. Optional custom fixture mutation (e.g., Korean fallback, clean state)
    if (typeof seedMutator === "function") {
      await seedMutator({ tmpRoot, langDir: tmpLangDir, dataDir: tmpDataDir });
    }

    // 5. Spawn python3 <tmpRoot>/scripts/studio.py --port 0
    const proc = spawn("python3", [path.join(tmpScripts, "studio.py"), "--port", "0"], {
      cwd: tmpRoot,
      stdio: ["ignore", "pipe", "pipe"],
    });
    state.proc = proc;

    let outBuf = "";
    let errBuf = "";
    const url = await new Promise((resolve, reject) => {
      let settled = false;
      const cleanupListeners = () => {
        clearTimeout(timer);
        proc.stdout.off("data", onStdout);
        proc.stderr.off("data", onStderr);
        proc.off("exit", onExit);
        proc.off("error", onError);
      };
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanupListeners();
        reject(new Error(`Timed out waiting for isolated studio.py.\nstdout:\n${outBuf}\nstderr:\n${errBuf}`));
      }, 10000);

      const onStdout = (chunk) => {
        outBuf += chunk.toString("utf8");
        const m = outBuf.match(/listening at (http:\/\/127\.0\.0\.1:\d+)/);
        if (m && !settled) {
          settled = true;
          cleanupListeners();
          resolve(m[1]);
        }
      };
      const onStderr = (chunk) => {
        errBuf += chunk.toString("utf8");
      };
      const onExit = (code, signal) => {
        if (settled) return;
        settled = true;
        cleanupListeners();
        reject(
          new Error(
            `Isolated studio.py exited early (code=${code}, signal=${signal}).\nstdout:\n${outBuf}\nstderr:\n${errBuf}`
          )
        );
      };
      const onError = (err) => {
        if (settled) return;
        settled = true;
        cleanupListeners();
        reject(new Error(`Failed to spawn isolated studio.py: ${err.message}\nstderr:\n${errBuf}`));
      };

      proc.stdout.on("data", onStdout);
      proc.stderr.on("data", onStderr);
      proc.once("exit", onExit);
      proc.once("error", onError);
    });

    return {
      url,
      isolated: true,
      tmpRoot,
      langDir: tmpLangDir,
      dataDir: tmpDataDir,
      proc,
      close: () => closeStudio(),
    };
  } catch (err) {
    await closeStudio({ forceKill: true });
    throw err;
  }
}
