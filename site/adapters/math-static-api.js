/* Static Transport Adapter for Math Practice Studio (works offline & under subpaths) */
(function () {
  const jsonCache = new Map();

  function syncBridge() {
    return typeof window !== "undefined" ? window.LearningSync : null;
  }

  function resolveAssetUrl(url) {
    if (!url || typeof url !== "string") return url;
    if (/^(https?:|data:|blob:)/.test(url)) return url;
    if (url.startsWith("/")) return url.replace(/^\/+/, "");
    return url;
  }

  async function loadJson(relUrl) {
    if (jsonCache.has(relUrl)) return jsonCache.get(relUrl);
    const res = await fetch(relUrl);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} loading ${relUrl}`);
    }
    const data = await res.json();
    jsonCache.set(relUrl, data);
    return data;
  }

  function renderSubmissionMarkdown(payload, stamp) {
    const setTitle = payload.set_title || payload.set_id || "Untitled Set";
    const setId = payload.set_id || "unknown";
    const mode = payload.mode || "practice";
    const submittedAt = payload.submitted_at || new Date().toISOString();
    const answers = Array.isArray(payload.answers) ? payload.answers : [];

    const allConcepts = [];
    for (const ans of answers) {
      for (const cid of ans.concept_ids || []) {
        if (!allConcepts.includes(cid)) allConcepts.push(cid);
      }
    }

    const lines = [
      `# Studio Submission — ${setTitle}`,
      "",
      `- **Set ID**: \`${setId}\``,
      `- **Mode**: \`${mode}\``,
      `- **Submitted**: \`${submittedAt}\``,
      `- **Concepts**: ${allConcepts.map((c) => `\`${c}\``).join(", ") || "None listed"}`,
      `- **Submission Stamp**: \`${stamp}\``,
      "",
      "---",
      "",
    ];

    answers.forEach((ans, idx) => {
      const n = idx + 1;
      const title = ans.title || ans.item_id || `Item ${n}`;
      const qtype = ans.type || "unknown";
      const cids = (ans.concept_ids || []).map((c) => `\`${c}\``).join(", ") || "—";
      lines.push(`## ${n}. ${title}`);
      lines.push(`- **ID / Type**: \`${ans.item_id || n}\` (\`${qtype}\`) | **Concepts**: ${cids}`);

      if (ans.not_sure) lines.push("- **Flagged**: `Not sure / Blank`");
      if (Array.isArray(ans.fuzzy_reasons) && ans.fuzzy_reasons.length > 0) {
        lines.push(`- **What felt fuzzy**: ${ans.fuzzy_reasons.map((r) => `\`${r}\``).join(", ")}`);
      }

      const resp = ans.response || {};
      if (qtype === "parsons") {
        const ordered = resp.ordered_blocks || [];
        if (ordered.length > 0) {
          lines.push("- **Ordered Proof Steps**:");
          ordered.forEach((blk, stepIdx) => {
            const indent = "  ".repeat(Number(blk.indent || 0));
            lines.push(`  ${stepIdx + 1}. ${indent}${blk.text || blk.id || ""}`);
          });
        } else {
          lines.push("- **Ordered Proof Steps**: *(none placed)*");
        }
      } else if (qtype === "cloze") {
        const slots = resp.slots || {};
        const entries = Object.entries(slots);
        if (entries.length > 0) {
          lines.push("- **Filled Slots**:");
          for (const [sid, val] of entries) lines.push(`  - \`${sid}\`: \`${val}\``);
        }
        if (resp.why) lines.push(`- **Explanation / Notes**: ${resp.why}`);
      } else if (qtype === "bucket_sort") {
        const assignments = resp.buckets || {};
        const entries = Object.entries(assignments);
        if (entries.length > 0) {
          lines.push("- **Bucket Assignments**:");
          for (const [bname, itemsList] of entries) {
            const joined = Array.isArray(itemsList) && itemsList.length > 0 ? itemsList.join("; ") : "*(empty)*";
            lines.push(`  - **${bname}**: ${joined}`);
          }
        }
        if (resp.why) lines.push(`- **Explanation / Notes**: ${resp.why}`);
      } else if (qtype === "spot_bug") {
        const flagged = resp.selected_lines || [];
        lines.push(`- **Flagged Line(s)**: ${flagged.length ? flagged.join(", ") : "*(none)*"}`);
        if (resp.why) lines.push(`- **Diagnosis / Rules**: ${resp.why}`);
      } else if (qtype === "mcq_why") {
        lines.push(`- **Selected Option**: ${resp.selected_label || resp.selected_id || "*(none)*"}`);
        if (resp.why) lines.push(`- **Why / Intuition**: ${resp.why}`);
      } else if (qtype === "math_free") {
        const fields = resp.math_fields || {};
        for (const [fname, fval] of Object.entries(fields)) {
          lines.push(`- **Math Input (\`${fname}\`)**: \`${fval}\``);
        }
        if (resp.text) lines.push(`- **Words / Rough Notes**: ${resp.text}`);
      } else {
        lines.push(`- **Raw Response**: \`${JSON.stringify(resp)}\``);
      }

      const itemPhotos = ans.photos || [];
      for (const p of itemPhotos) {
        const pName = typeof p === "string" ? p : p?.name || "attached-photo";
        lines.push(`- **Attached Photo Note**: ${pName}`);
      }
      lines.push("");
    });

    return lines.join("\n");
  }

  function safeFilenamePart(s) {
    return String(s || "attempt")
      .replace(/[^A-Za-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "attempt";
  }

  function loadDraft(setId) {
    const sb = syncBridge();
    const entry = sb?.getMathState()?.drafts?.[setId];
    if (entry && entry.data && typeof entry.data === "object") {
      return entry.data;
    }
    return null;
  }

  function saveDraft(setId, draftData) {
    const sb = syncBridge();
    if (!sb || !setId) return;
    sb.updateMathState((math) => {
      math.drafts = math.drafts || {};
      if (!draftData || Object.keys(draftData).length === 0) {
        delete math.drafts[setId];
      } else {
        math.drafts[setId] = {
          updated_at: new Date().toISOString(),
          data: JSON.parse(JSON.stringify(draftData)),
        };
      }
    });
  }

  function fakeResponse(status, body) {
    return {
      ok: status >= 200 && status < 300,
      status,
      async json() {
        return body;
      },
    };
  }

  async function request(url, opts = {}) {
    const parsed = new URL(url, window.location.href);
    const reqPath = parsed.pathname.replace(/^.*?\/api\//, "/api/");
    const method = String(opts.method || "GET").toUpperCase();

    try {
      if (method === "GET" && reqPath === "/api/sets") {
        const data = await loadJson("api/sets.json");
        return fakeResponse(200, data);
      }
      if (method === "GET" && reqPath.startsWith("/api/sets/")) {
        const setId = decodeURIComponent(reqPath.slice("/api/sets/".length)).replace(/^\/+|\/+$/g, "");
        const data = await loadJson(`api/sets/${encodeURIComponent(setId)}.json`);
        return fakeResponse(200, data);
      }
      if (method === "POST" && reqPath === "/api/submit") {
        const rawBody = typeof opts.body === "string" ? JSON.parse(opts.body) : opts.body || {};
        const now = new Date();
        const pad = (n) => String(n).padStart(2, "0");
        const stampBase = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}-${safeFilenamePart(rawBody.set_id)}`;
        const payload = { ...rawBody, submitted_at: now.toISOString(), stamp: stampBase };
        const markdown = renderSubmissionMarkdown(payload, stampBase);
        const filename = `${stampBase}.md`;

        syncBridge()?.updateMathState((math) => {
          math.submissions = Array.isArray(math.submissions) ? math.submissions : [];
          math.submissions.unshift({
            stamp: stampBase,
            set_id: String(rawBody.set_id || ""),
            set_title: String(rawBody.set_title || rawBody.set_id || ""),
            submitted_at: payload.submitted_at,
            filename,
            markdown,
          });
          math.submissions = math.submissions.slice(0, 50);
        });

        return fakeResponse(200, {
          ok: true,
          stamp: stampBase,
          filename,
          rel_md_path: `math-study/submissions/${filename}`,
          markdown,
        });
      }
      return fakeResponse(404, { ok: false, error: `Unknown endpoint: ${reqPath}` });
    } catch (err) {
      return fakeResponse(500, { ok: false, error: err.message });
    }
  }

  window.StaticMathTransport = {
    request,
    resolveAssetUrl,
    loadDraft,
    saveDraft,
  };
})();
