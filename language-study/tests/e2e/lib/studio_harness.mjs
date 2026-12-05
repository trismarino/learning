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
    const snapshots = snapshotMutableState(lang);
    const health = await fetch(`${externalUrl}/api/health`).then((r) => r.json());
    if (!health?.ok) {
      throw new Error(`STUDIO_URL ${externalUrl} did not respond ok on /api/health`);
    }
    return {
      url: externalUrl,
      isolated: false,
      tmpRoot: null,
      langDir: path.join(REPO_LANG_ROOT, lang),
      dataDir: path.join(REPO_LANG_ROOT, lang, "data"),
      async close() {
        restoreMutableState(snapshots);
      },
    };
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ls-e2e-studio-"));
  try {
    // 1. Copy scripts/*.py (MUST copy so Path(__file__).resolve() resolves to tmpRoot)
    const tmpScripts = path.join(tmpRoot, "scripts");
    fs.mkdirSync(tmpScripts, { recursive: true });
    for (const entry of fs.readdirSync(path.join(REPO_LANG_ROOT, "scripts"), { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith(".py")) {
        fs.copyFileSync(
          path.join(REPO_LANG_ROOT, "scripts", entry.name),
          path.join(tmpScripts, entry.name)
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

    let outBuf = "";
    let errBuf = "";
    const url = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Timed out waiting for isolated studio.py.\nstdout:\n${outBuf}\nstderr:\n${errBuf}`));
      }, 10000);

      const onStdout = (chunk) => {
        outBuf += chunk.toString("utf8");
        const m = outBuf.match(/listening at (http:\/\/127\.0\.0\.1:\d+)/);
        if (m) {
          clearTimeout(timer);
          proc.stdout.off("data", onStdout);
          resolve(m[1]);
        }
      };
      proc.stdout.on("data", onStdout);
      proc.stderr.on("data", (chunk) => {
        errBuf += chunk.toString("utf8");
      });
      proc.once("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`Isolated studio.py exited early (${code}).\nstdout:\n${outBuf}\nstderr:\n${errBuf}`));
      });
    });

    return {
      url,
      isolated: true,
      tmpRoot,
      langDir: tmpLangDir,
      dataDir: tmpDataDir,
      proc,
      async close() {
        if (proc.exitCode === null) {
          proc.kill("SIGTERM");
          await new Promise((r) => {
            const t = setTimeout(() => {
              if (proc.exitCode === null) proc.kill("SIGKILL");
              r();
            }, 1500);
            proc.once("exit", () => {
              clearTimeout(t);
              r();
            });
          });
        }
        fs.rmSync(tmpRoot, { recursive: true, force: true });
      },
    };
  } catch (err) {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
    throw err;
  }
}
