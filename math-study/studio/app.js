(() => {
  const ANALYSIS_SYMBOLS = [
    { label: "∀", latex: "\\forall ", title: "For all" },
    { label: "∃", latex: "\\exists ", title: "There exists" },
    { label: "∈", latex: "\\in ", title: "Element of" },
    { label: "∉", latex: "\\notin ", title: "Not element of" },
    { label: "⊆", latex: "\\subseteq ", title: "Subset" },
    { label: "∩", latex: "\\cap ", title: "Intersection" },
    { label: "∪", latex: "\\cup ", title: "Union" },
    { label: "∅", latex: "\\emptyset", title: "Empty set" },
    { label: "≤", latex: "\\le ", title: "Less or equal" },
    { label: "≥", latex: "\\ge ", title: "Greater or equal" },
    { label: "≠", latex: "\\ne ", title: "Not equal" },
    { label: "ε", latex: "\\epsilon", title: "Epsilon" },
    { label: "δ", latex: "\\delta", title: "Delta" },
    { label: "∞", latex: "\\infty", title: "Infinity" },
    { label: "ℝ", latex: "\\mathbb{R}", title: "Real numbers" },
    { label: "ℕ", latex: "\\mathbb{N}", title: "Natural numbers" },
    { label: "ℤ", latex: "\\mathbb{Z}", title: "Integers" },
    { label: "ℚ", latex: "\\mathbb{Q}", title: "Rational numbers" },
    { label: "sup", latex: "\\sup ", title: "Supremum" },
    { label: "inf", latex: "\\inf ", title: "Infimum" },
    { label: "|·|", latex: "|#0|", title: "Absolute value" },
    { label: "a/b", latex: "\\frac{#0}{#?}", title: "Fraction" },
    { label: "√", latex: "\\sqrt{#0}", title: "Square root" },
    { label: "x²", latex: "^{2}", title: "Squared" },
    { label: "xⁿ", latex: "^{#0}", title: "Superscript" },
    { label: "xₙ", latex: "_{#0}", title: "Subscript" },
    { label: "→", latex: "\\to ", title: "Maps to / tends to" },
    { label: "⇒", latex: "\\implies ", title: "Implies" },
    { label: "⇔", latex: "\\iff ", title: "If and only if" },
    { label: "∑", latex: "\\sum_{n=1}^{\\infty}", title: "Infinite sum" },
    { label: "∫", latex: "\\int_{a}^{b}", title: "Integral" },
  ];

  const FUZZY_TAGS = ["Notation", "Concept", "Recall"];

  const state = {
    sets: [],
    currentSet: null,
    draft: {},
    startedAt: new Date().toISOString(),
    lastRelMdPath: "",
    lastMarkdown: "",
    lastFilename: "",
  };

  async function apiFetch(url, opts = {}) {
    if (window.StaticMathTransport && typeof window.StaticMathTransport.request === "function") {
      return window.StaticMathTransport.request(url, opts);
    }
    return fetch(url, opts);
  }

  function resolveAssetUrl(url) {
    if (!url) return url;
    if (window.StaticMathTransport && typeof window.StaticMathTransport.resolveAssetUrl === "function") {
      return window.StaticMathTransport.resolveAssetUrl(url);
    }
    return url;
  }

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") node.className = v;
      else if (k === "html") node.innerHTML = v;
      else if (k === "text") node.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else {
        node.setAttribute(k, v);
      }
    }
    for (const child of children) {
      if (child != null) node.append(child);
    }
    return node;
  }

  function renderMath(target) {
    if (!target || typeof window.renderMathInElement !== "function") return;
    window.renderMathInElement(target, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false },
        { left: "\\(", right: "\\)", display: false },
        { left: "\\[", right: "\\]", display: true },
      ],
      throwOnError: false,
    });
  }

  function storageKey(setId) {
    return `math_studio_draft_${setId}`;
  }

  function loadDraft(setId) {
    if (window.StaticMathTransport && typeof window.StaticMathTransport.loadDraft === "function") {
      const synced = window.StaticMathTransport.loadDraft(setId);
      if (synced && typeof synced === "object") return synced;
    }
    try {
      const raw = localStorage.getItem(storageKey(setId));
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveDraft() {
    if (!state.currentSet) return;
    try {
      localStorage.setItem(storageKey(state.currentSet.id), JSON.stringify(state.draft));
      if (window.StaticMathTransport && typeof window.StaticMathTransport.saveDraft === "function") {
        window.StaticMathTransport.saveDraft(state.currentSet.id, state.draft);
      }
      const status = document.getElementById("draftStatus");
      if (status) {
        status.textContent = `Draft auto-saved (${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})`;
      }
    } catch {
      // Ignore storage quota errors if large photos are attached
    }
    updateProgress();
  }

  function ensureItemState(item) {
    if (!state.draft[item.id]) {
      state.draft[item.id] = {
        not_sure: false,
        fuzzy_reasons: [],
        response: {},
        photos: [],
      };
    }
    return state.draft[item.id];
  }

  function allItems(setObj) {
    if (!setObj) return [];
    const list = [];
    for (const c of setObj.clusters || []) {
      for (const it of c.items || []) list.push(it);
    }
    return list;
  }

  function isItemAnswered(item, itemState) {
    if (!itemState) return false;
    if (itemState.not_sure) return true;
    const r = itemState.response || {};
    if (item.type === "parsons") return Array.isArray(r.ordered_ids) && r.ordered_ids.length > 0;
    if (item.type === "mcq_why") return Boolean(r.selected_id) || Boolean((r.why || "").trim());
    if (item.type === "bucket_sort") return r.assignments && Object.keys(r.assignments).length > 0;
    if (item.type === "spot_bug") return (Array.isArray(r.selected_lines) && r.selected_lines.length > 0) || Boolean((r.why || "").trim());
    if (item.type === "cloze") {
      const slots = r.slots || {};
      return Object.values(slots).some((v) => String(v || "").trim() !== "") || Boolean((r.why || "").trim());
    }
    if (item.type === "math_free") {
      const fields = r.math_fields || {};
      const hasMath = Object.values(fields).some((v) => String(v || "").trim() !== "");
      const hasPhotos = Array.isArray(itemState.photos) && itemState.photos.length > 0;
      return hasMath || Boolean((r.text || "").trim()) || hasPhotos;
    }
    return false;
  }

  function updateProgress() {
    const items = allItems(state.currentSet);
    const total = items.length;
    const done = items.filter((it) => isItemAnswered(it, state.draft[it.id])).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    document.getElementById("progressFill").style.width = `${pct}%`;
    document.getElementById("progressText").textContent = `${done} / ${total} answered`;
  }

  function buildSymbolBar(getTargetField) {
    const bar = el("div", { class: "symbol-bar" });
    for (const sym of ANALYSIS_SYMBOLS) {
      const btn = el("button", {
        type: "button",
        class: "sym-btn",
        title: `${sym.title} (${sym.latex.trim()})`,
        text: sym.label,
        onClick: () => {
          const mf = getTargetField();
          if (!mf) return;
          if (typeof mf.executeCommand === "function") {
            mf.executeCommand(["insert", sym.latex]);
            mf.focus();
          } else {
            mf.value = (mf.value || "") + sym.latex;
          }
        },
      });
      bar.append(btn);
    }
    return bar;
  }

  function createMathField(initialValue, placeholder, onChange, extraClass = "") {
    const mf = document.createElement("math-field");
    if (extraClass) mf.className = extraClass;
    if (placeholder) mf.setAttribute("placeholder", placeholder);
    mf.value = initialValue || "";
    mf.addEventListener("input", () => {
      onChange(mf.value || "");
      saveDraft();
    });
    return mf;
  }

  function renderParsons(item, itemState, body) {
    const resp = itemState.response;
    if (!Array.isArray(resp.ordered_ids)) resp.ordered_ids = [];
    if (!resp.indents) resp.indents = {};

    const blockMap = new Map(item.blocks.map((b) => [b.id, b]));
    // Stable deterministic shuffle once per item if bank_order not cached
    if (!Array.isArray(resp.bank_order)) {
      const ids = item.blocks.map((b) => b.id);
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      resp.bank_order = ids;
    }

    const container = el("div", { class: "parsons-grid" });
    const bankPane = el("div", { class: "parsons-pane" }, [el("h4", { text: "Available Blocks (click to add)" })]);
    const solPane = el("div", { class: "parsons-pane" }, [el("h4", { text: "Your Proof Order" })]);

    function redraw() {
      bankPane.querySelectorAll(".p-block").forEach((n) => n.remove());
      solPane.querySelectorAll(".p-block").forEach((n) => n.remove());

      const used = new Set(resp.ordered_ids);
      for (const bid of resp.bank_order) {
        if (used.has(bid)) continue;
        const blk = blockMap.get(bid);
        if (!blk) continue;
        const card = el("div", { class: "p-block p-block-bank", draggable: "true" }, [
          el("span", { html: blk.text }),
          el("div", { class: "p-actions" }, [
            el("button", {
              type: "button",
              class: "p-add-btn",
              text: "+ Add",
              onClick: () => {
                resp.ordered_ids.push(bid);
                if (resp.indents[bid] === undefined) resp.indents[bid] = blk.indent || 0;
                saveDraft();
                redraw();
              },
            }),
          ]),
        ]);
        card.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", JSON.stringify({ from: "bank", id: bid })));
        bankPane.append(card);
      }

      resp.ordered_ids.forEach((bid, idx) => {
        const blk = blockMap.get(bid);
        if (!blk) return;
        const indent = Number(resp.indents[bid] ?? 0);
        const card = el("div", {
          class: "p-block",
          draggable: "true",
          style: `margin-left: ${indent * 22}px`,
        }, [
          el("span", { html: `<strong>${idx + 1}.</strong> ${blk.text}` }),
          el("div", { class: "p-actions" }, [
            el("button", {
              type: "button",
              text: "↑",
              title: "Move up",
              onClick: () => {
                if (idx === 0) return;
                [resp.ordered_ids[idx - 1], resp.ordered_ids[idx]] = [resp.ordered_ids[idx], resp.ordered_ids[idx - 1]];
                saveDraft();
                redraw();
              },
            }),
            el("button", {
              type: "button",
              text: "↓",
              title: "Move down",
              onClick: () => {
                if (idx === resp.ordered_ids.length - 1) return;
                [resp.ordered_ids[idx + 1], resp.ordered_ids[idx]] = [resp.ordered_ids[idx], resp.ordered_ids[idx + 1]];
                saveDraft();
                redraw();
              },
            }),
            el("button", {
              type: "button",
              text: "←",
              title: "Outdent",
              onClick: () => {
                resp.indents[bid] = Math.max(0, indent - 1);
                saveDraft();
                redraw();
              },
            }),
            el("button", {
              type: "button",
              text: "→",
              title: "Indent",
              onClick: () => {
                resp.indents[bid] = Math.min(3, indent + 1);
                saveDraft();
                redraw();
              },
            }),
            el("button", {
              type: "button",
              text: "×",
              title: "Remove",
              onClick: () => {
                resp.ordered_ids.splice(idx, 1);
                saveDraft();
                redraw();
              },
            }),
          ]),
        ]);
        card.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", JSON.stringify({ from: "sol", idx, id: bid })));
        card.addEventListener("dragover", (e) => e.preventDefault());
        card.addEventListener("drop", (e) => {
          e.preventDefault();
          e.stopPropagation();
          try {
            const payload = JSON.parse(e.dataTransfer.getData("text/plain"));
            if (payload.from === "bank") {
              if (!resp.ordered_ids.includes(payload.id)) {
                resp.ordered_ids.splice(idx, 0, payload.id);
              }
            } else if (payload.from === "sol" && payload.idx !== idx) {
              const [moved] = resp.ordered_ids.splice(payload.idx, 1);
              resp.ordered_ids.splice(idx, 0, moved);
            }
            saveDraft();
            redraw();
          } catch {}
        });
        solPane.append(card);
      });

      renderMath(container);
    }

    solPane.addEventListener("dragover", (e) => e.preventDefault());
    solPane.addEventListener("drop", (e) => {
      e.preventDefault();
      try {
        const payload = JSON.parse(e.dataTransfer.getData("text/plain"));
        if (payload.from === "bank" && !resp.ordered_ids.includes(payload.id)) {
          resp.ordered_ids.push(payload.id);
          saveDraft();
          redraw();
        }
      } catch {}
    });

    container.append(bankPane, solPane);
    body.append(container);
    redraw();
  }

  function renderMcqWhy(item, itemState, body) {
    const resp = itemState.response;
    const list = el("div", { class: "mcq-list" });

    function syncSelected() {
      list.querySelectorAll(".mcq-opt").forEach((btn) => {
        btn.classList.toggle("selected", btn.dataset.optId === resp.selected_id);
      });
    }

    for (const opt of item.options || []) {
      const btn = el("button", {
        type: "button",
        class: "mcq-opt",
        "data-opt-id": opt.id,
        html: opt.label,
        onClick: () => {
          resp.selected_id = opt.id;
          resp.selected_label = opt.label;
          syncSelected();
          saveDraft();
        },
      });
      list.append(btn);
    }
    syncSelected();
    body.append(list);

    if (item.why_prompt) {
      const ta = el("textarea", {
        class: "notes-box",
        placeholder: item.why_prompt,
      });
      ta.value = resp.why || "";
      ta.addEventListener("input", () => {
        resp.why = ta.value;
        saveDraft();
      });
      body.append(el("label", { class: "sub-label", text: item.why_prompt }), ta);
    }
  }

  function renderCloze(item, itemState, body) {
    const resp = itemState.response;
    if (!resp.slots) resp.slots = {};

    let activeMf = null;
    const hasMathSlots = (item.segments || []).some((s) => s.kind === "math");
    if (hasMathSlots) {
      body.append(buildSymbolBar(() => activeMf));
    }

    const line = el("div", { class: "cloze-line" });
    for (const seg of item.segments || []) {
      if (seg.kind === "text") {
        line.append(el("span", { html: seg.text }));
      } else if (seg.kind === "math") {
        const mf = createMathField(
          resp.slots[seg.id] || "",
          seg.placeholder || "",
          (val) => {
            resp.slots[seg.id] = val;
          },
          "cloze-math"
        );
        mf.addEventListener("focus", () => { activeMf = mf; });
        if (!activeMf) activeMf = mf;
        line.append(mf);
      } else if (seg.kind === "select") {
        const sel = el("select", { class: "cloze-select" });
        sel.append(el("option", { value: "", text: "-- choose --" }));
        for (const opt of seg.options || []) {
          sel.append(el("option", { value: opt, text: opt }));
        }
        sel.value = resp.slots[seg.id] || "";
        sel.addEventListener("change", () => {
          resp.slots[seg.id] = sel.value;
          saveDraft();
        });
        line.append(sel);
      }
    }
    body.append(line);

    if (item.why_prompt) {
      const ta = el("textarea", { class: "notes-box", placeholder: item.why_prompt });
      ta.value = resp.why || "";
      ta.addEventListener("input", () => {
        resp.why = ta.value;
        saveDraft();
      });
      body.append(el("label", { class: "sub-label", text: item.why_prompt }), ta);
    }
  }

  function renderBucketSort(item, itemState, body) {
    const resp = itemState.response;
    if (!resp.assignments) resp.assignments = {};
    const buckets = item.buckets || [];

    const bank = el("div", { class: "bucket-bank" });
    const cols = el("div", { class: "bucket-cols" });

    function redraw() {
      bank.innerHTML = "";
      cols.innerHTML = "";

      for (const bItem of item.items || []) {
        const currentBucket = resp.assignments[bItem.id] || "";
        const pills = el("div", { class: "bucket-pills" });
        for (const bName of buckets) {
          const pill = el("button", {
            type: "button",
            class: `bucket-pill${currentBucket === bName ? " active" : ""}`,
            text: bName,
            onClick: () => {
              resp.assignments[bItem.id] = currentBucket === bName ? "" : bName;
              if (!resp.assignments[bItem.id]) delete resp.assignments[bItem.id];
              saveDraft();
              redraw();
            },
          });
          pills.append(pill);
        }
        const card = el("div", { class: "bucket-card", draggable: "true" }, [
          el("span", { html: bItem.label }),
          pills,
        ]);
        card.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", bItem.id));
        bank.append(card);
      }

      for (const bName of buckets) {
        const drop = el("div", { class: "bucket-drop" }, [el("h4", { text: bName })]);
        drop.addEventListener("dragover", (e) => e.preventDefault());
        drop.addEventListener("drop", (e) => {
          e.preventDefault();
          const iid = e.dataTransfer.getData("text/plain");
          if (iid) {
            resp.assignments[iid] = bName;
            saveDraft();
            redraw();
          }
        });
        for (const bItem of item.items || []) {
          if (resp.assignments[bItem.id] === bName) {
            drop.append(
              el("div", { class: "bucket-assigned" }, [
                el("span", { html: bItem.label }),
                el("button", {
                  type: "button",
                  text: "×",
                  onClick: () => {
                    delete resp.assignments[bItem.id];
                    saveDraft();
                    redraw();
                  },
                }),
              ])
            );
          }
        }
        cols.append(drop);
      }

      renderMath(body);
    }

    body.append(bank, cols);
    redraw();

    if (item.why_prompt) {
      const ta = el("textarea", { class: "notes-box", placeholder: item.why_prompt });
      ta.value = resp.why || "";
      ta.addEventListener("input", () => {
        resp.why = ta.value;
        saveDraft();
      });
      body.append(el("label", { class: "sub-label", text: item.why_prompt }), ta);
    }
  }

  function renderSpotBug(item, itemState, body) {
    const resp = itemState.response;
    if (!Array.isArray(resp.selected_lines)) resp.selected_lines = [];

    const list = el("div", { class: "bug-lines" });
    function syncFlags() {
      list.querySelectorAll(".bug-line").forEach((btn) => {
        const num = Number(btn.dataset.lineNum);
        btn.classList.toggle("flagged", resp.selected_lines.includes(num));
      });
    }

    for (const ln of item.lines || []) {
      const btn = el("button", {
        type: "button",
        class: "bug-line",
        "data-line-num": String(ln.num),
        onClick: () => {
          const idx = resp.selected_lines.indexOf(ln.num);
          if (idx >= 0) resp.selected_lines.splice(idx, 1);
          else resp.selected_lines.push(ln.num);
          resp.selected_lines.sort((a, b) => a - b);
          syncFlags();
          saveDraft();
        },
      }, [
        el("span", { class: "bug-num", text: `${ln.num}.` }),
        el("span", { html: ln.text }),
      ]);
      list.append(btn);
    }
    syncFlags();
    body.append(list);

    if (item.why_prompt) {
      const ta = el("textarea", { class: "notes-box", placeholder: item.why_prompt });
      ta.value = resp.why || "";
      ta.addEventListener("input", () => {
        resp.why = ta.value;
        saveDraft();
      });
      body.append(el("label", { class: "sub-label", text: item.why_prompt }), ta);
    }
  }

  function renderMathFree(item, itemState, body) {
    const resp = itemState.response;
    if (!resp.math_fields) resp.math_fields = {};
    if (!Array.isArray(itemState.photos)) itemState.photos = [];

    const fields = item.fields || [];
    if (fields.length > 0) {
      let activeMf = null;
      body.append(buildSymbolBar(() => activeMf));
      for (const f of fields) {
        const wrap = el("div", { class: "math-field-wrap" });
        if (f.label) wrap.append(el("label", { class: "math-field-label", html: f.label }));
        const mf = createMathField(resp.math_fields[f.id] || "", f.placeholder || "", (val) => {
          resp.math_fields[f.id] = val;
        });
        mf.addEventListener("focus", () => { activeMf = mf; });
        if (!activeMf) activeMf = mf;
        wrap.append(mf);
        body.append(wrap);
      }
    }

    if (item.text_prompt || fields.length === 0) {
      const label = item.text_prompt || "Rough words / notes (optional):";
      const ta = el("textarea", { class: "notes-box", placeholder: label });
      ta.value = resp.text || "";
      ta.addEventListener("input", () => {
        resp.text = ta.value;
        saveDraft();
      });
      body.append(el("label", { class: "sub-label", text: label }), ta);
    }

    if (item.allow_photo) {
      const fileInput = el("input", {
        type: "file",
        accept: "image/png,image/jpeg,image/webp",
        multiple: "multiple",
        class: "hidden",
      });
      const dz = el("div", {
        class: "dropzone",
        html: "Drop a PNG/JPG/WEBP photo of handwritten work here, or <strong>click to browse</strong>.",
      });
      const thumbs = el("div", { class: "photo-thumbs" });

      function redrawPhotos() {
        thumbs.innerHTML = "";
        itemState.photos.forEach((p, idx) => {
          thumbs.append(
            el("div", { class: "photo-thumb" }, [
              el("img", { src: p.data_url, alt: p.name }),
              el("button", {
                type: "button",
                text: "Remove",
                onClick: () => {
                  itemState.photos.splice(idx, 1);
                  saveDraft();
                  redrawPhotos();
                },
              }),
            ])
          );
        });
      }

      function ingestFiles(files) {
        for (const file of files) {
          if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) continue;
          const reader = new FileReader();
          reader.onload = () => {
            itemState.photos.push({
              name: file.name,
              data_url: String(reader.result || ""),
              item_id: item.id,
            });
            saveDraft();
            redrawPhotos();
          };
          reader.readAsDataURL(file);
        }
      }

      dz.addEventListener("click", () => fileInput.click());
      dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("dragover"); });
      dz.addEventListener("dragleave", () => dz.classList.remove("dragover"));
      dz.addEventListener("drop", (e) => {
        e.preventDefault();
        dz.classList.remove("dragover");
        if (e.dataTransfer?.files) ingestFiles(e.dataTransfer.files);
      });
      fileInput.addEventListener("change", () => {
        if (fileInput.files) ingestFiles(fileInput.files);
        fileInput.value = "";
      });

      body.append(fileInput, dz, thumbs);
      redrawPhotos();
    }
  }

  function evaluatePracticeItem(item, itemState) {
    const r = itemState.response || {};
    if (item.type === "parsons" && Array.isArray(item.solution_order)) {
      const ok = JSON.stringify(r.ordered_ids || []) === JSON.stringify(item.solution_order);
      return { ok, msg: ok ? "Exact logical order!" : "Order or distractor check doesn't quite match yet—recheck dependencies." };
    }
    if (item.type === "mcq_why" && item.correct_option) {
      const ok = r.selected_id === item.correct_option;
      return { ok, msg: ok ? "Option matches!" : "Not that option—try testing a concrete edge case." };
    }
    if (item.type === "bucket_sort") {
      const assign = r.assignments || {};
      const items = item.items || [];
      const allPlaced = items.every((it) => Boolean(assign[it.id]));
      if (!allPlaced) return { ok: false, msg: "Place all items into buckets first." };
      const misses = items.filter((it) => assign[it.id] !== it.answer).length;
      return { ok: misses === 0, msg: misses === 0 ? "All buckets correct!" : `${misses} item(s) are in the wrong bucket.` };
    }
    if (item.type === "spot_bug" && Array.isArray(item.bug_lines)) {
      const got = JSON.stringify([...(r.selected_lines || [])].sort((a, b) => a - b));
      const exp = JSON.stringify([...item.bug_lines].sort((a, b) => a - b));
      const ok = got === exp;
      return { ok, msg: ok ? "Spotted the exact flawed line(s)!" : "Check which line makes an unjustified leap." };
    }
    if (item.type === "cloze") {
      const selects = (item.segments || []).filter((s) => s.kind === "select" && s.answer);
      const slots = r.slots || {};
      const misses = selects.filter((s) => slots[s.id] !== s.answer).length;
      if (selects.length === 0) return { ok: true, msg: "Saved! Symbolic slots will be reviewed in chat." };
      return { ok: misses === 0, msg: misses === 0 ? "Dropdown choices look right! (Math fields reviewed in chat.)" : `${misses} dropdown choice(s) need another look.` };
    }
    return { ok: true, msg: "Ready for chat review." };
  }

  function renderQuestionCard(item, mode) {
    const itemState = ensureItemState(item);
    const card = el("article", { class: `q-card${itemState.not_sure ? " is-blank" : ""}` });

    const chips = (item.concept_ids || []).map((cid) => el("span", { class: "chip", text: cid }));
    chips.push(el("span", { class: "chip", text: item.type }));

    card.append(
      el("div", { class: "q-top" }, [
        el("h4", { class: "q-title", html: item.title }),
        el("div", { class: "q-meta" }, chips),
      ]),
      el("div", { class: "q-prompt", html: item.prompt })
    );

    const body = el("div");
    if (item.type === "parsons") renderParsons(item, itemState, body);
    else if (item.type === "mcq_why") renderMcqWhy(item, itemState, body);
    else if (item.type === "cloze") renderCloze(item, itemState, body);
    else if (item.type === "bucket_sort") renderBucketSort(item, itemState, body);
    else if (item.type === "spot_bug") renderSpotBug(item, itemState, body);
    else renderMathFree(item, itemState, body);
    card.append(body);

    const diagBar = el("div", { class: "diag-bar" });
    const blankBtn = el("button", {
      type: "button",
      class: `toggle-btn${itemState.not_sure ? " active-warn" : ""}`,
      text: itemState.not_sure ? "Flagged: Not sure / Blank" : "Mark: Not sure / Blank",
      onClick: () => {
        itemState.not_sure = !itemState.not_sure;
        blankBtn.classList.toggle("active-warn", itemState.not_sure);
        blankBtn.textContent = itemState.not_sure ? "Flagged: Not sure / Blank" : "Mark: Not sure / Blank";
        card.classList.toggle("is-blank", itemState.not_sure);
        saveDraft();
      },
    });
    diagBar.append(blankBtn);

    const fuzzyGroup = el("div", { class: "fuzzy-group" }, [
      el("span", { style: "color: var(--muted);", text: "Fuzzy?" }),
    ]);
    for (const tag of FUZZY_TAGS) {
      const btn = el("button", {
        type: "button",
        class: `toggle-btn${itemState.fuzzy_reasons.includes(tag) ? " active-chip" : ""}`,
        text: tag,
        onClick: () => {
          const i = itemState.fuzzy_reasons.indexOf(tag);
          if (i >= 0) itemState.fuzzy_reasons.splice(i, 1);
          else itemState.fuzzy_reasons.push(tag);
          btn.classList.toggle("active-chip", itemState.fuzzy_reasons.includes(tag));
          saveDraft();
        },
      });
      fuzzyGroup.append(btn);
    }
    diagBar.append(fuzzyGroup);
    card.append(diagBar);

    if (mode === "practice" || mode === "fast-pass") {
      const pracWrap = el("div", { style: "margin-top: 10px; display: flex; gap: 8px; flex-wrap: wrap;" });
      const fb = el("div", { class: "feedback-box hidden" });
      if (Array.isArray(item.hints) && item.hints.length > 0) {
        let hintIdx = 0;
        const hintBtn = el("button", {
          type: "button",
          class: "ghost",
          text: `Hint (0/${item.hints.length})`,
          onClick: () => {
            if (hintIdx < item.hints.length) hintIdx++;
            hintBtn.textContent = `Hint (${hintIdx}/${item.hints.length})`;
            fb.className = "feedback-box";
            fb.innerHTML = item.hints.slice(0, hintIdx).map((h) => `<div>• ${h}</div>`).join("");
            renderMath(fb);
          },
        });
        pracWrap.append(hintBtn);
      }
      if (item.type !== "math_free") {
        const checkBtn = el("button", {
          type: "button",
          text: "Check",
          onClick: () => {
            const res = evaluatePracticeItem(item, itemState);
            fb.className = `feedback-box ${res.ok ? "ok" : "bad"}`;
            fb.textContent = res.msg;
          },
        });
        pracWrap.append(checkBtn);
      }
      card.append(pracWrap, fb);
    }

    return card;
  }

  function renderCurrentSet() {
    const setObj = state.currentSet;
    const root = document.getElementById("studioRoot");
    const intro = document.getElementById("setIntro");
    const badge = document.getElementById("modeBadge");
    document.getElementById("submitBanner").classList.add("hidden");

    if (!setObj) {
      root.textContent = "No problem set loaded.";
      return;
    }

    badge.textContent =
      setObj.mode === "diagnostic"
        ? "Diagnostic Mode"
        : setObj.mode === "fast-pass"
          ? "Fast-Pass Mode"
          : "Practice Mode";
    intro.classList.remove("hidden");
    intro.innerHTML = `<h2>${setObj.title}</h2><p>${setObj.description || ""}</p>`;
    if (setObj.visualizer_url) {
      const link = el("a", {
        href: resolveAssetUrl(setObj.visualizer_url),
        target: "_blank",
        rel: "noopener",
        text: "Open Companion Visualizer ↗",
        style: "display:inline-block;margin-top:10px;padding:6px 12px;border-radius:7px;background:var(--accent-soft);color:var(--accent);font-weight:600;text-decoration:none;border:1px solid var(--border);",
      });
      intro.append(link);
    }

    root.innerHTML = "";
    for (const cluster of setObj.clusters || []) {
      const head = el("div", { class: "cluster-header" }, [
        el("h3", { html: cluster.title }),
        el("span", { class: "cluster-sub", text: cluster.subtitle || "" }),
      ]);
      root.append(head);
      for (const item of cluster.items || []) {
        root.append(renderQuestionCard(item, setObj.mode || "practice"));
      }
    }

    renderMath(intro);
    renderMath(root);
    updateProgress();
  }

  async function loadSetById(setId) {
    const res = await apiFetch(`/api/sets/${encodeURIComponent(setId)}`);
    if (!res.ok) throw new Error(`Failed to load set ${setId}`);
    state.currentSet = await res.json();
    state.draft = loadDraft(state.currentSet.id);
    state.startedAt = new Date().toISOString();
    renderCurrentSet();
  }

  async function submitAttempt() {
    if (!state.currentSet) return;
    const btn = document.getElementById("saveBtn");
    btn.disabled = true;
    btn.textContent = "Saving...";

    try {
      const items = allItems(state.currentSet);
      const answers = items.map((item) => {
        const st = ensureItemState(item);
        const respCopy = JSON.parse(JSON.stringify(st.response || {}));
        if (item.type === "parsons") {
          const blockMap = new Map(item.blocks.map((b) => [b.id, b]));
          respCopy.ordered_blocks = (respCopy.ordered_ids || []).map((id) => ({
            id,
            text: blockMap.get(id)?.text || id,
            indent: respCopy.indents?.[id] ?? 0,
          }));
        }
        if (item.type === "bucket_sort") {
          const buckets = {};
          for (const bName of item.buckets || []) buckets[bName] = [];
          for (const bItem of item.items || []) {
            const assigned = respCopy.assignments?.[bItem.id];
            if (assigned && buckets[assigned]) buckets[assigned].push(bItem.label);
          }
          respCopy.buckets = buckets;
        }
        return {
          item_id: item.id,
          title: item.title,
          type: item.type,
          concept_ids: item.concept_ids || [],
          not_sure: Boolean(st.not_sure),
          fuzzy_reasons: st.fuzzy_reasons || [],
          response: respCopy,
          photos: st.photos || [],
        };
      });

      const res = await apiFetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          set_id: state.currentSet.id,
          set_title: state.currentSet.title,
          mode: state.currentSet.mode || "practice",
          started_at: state.startedAt,
          answers,
          photos: [],
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Save failed");

      state.lastRelMdPath = data.rel_md_path || "";
      state.lastMarkdown = data.markdown || "";
      state.lastFilename = data.filename || `${state.currentSet.id}-attempt.md`;
      const banner = document.getElementById("submitBanner");
      const titleEl = document.getElementById("submitTitle");
      const copyBtn = document.getElementById("copyPromptBtn");
      let dlBtn = document.getElementById("downloadMdBtn");

      if (state.lastMarkdown) {
        if (titleEl) titleEl.textContent = "Saved attempt in browser & generated Markdown report!";
        document.getElementById("submitPath").textContent = `Report ready: ${state.lastFilename} (download or copy below)`;
        if (copyBtn) copyBtn.textContent = "Copy Markdown Report";
        if (!dlBtn && banner) {
          dlBtn = el("button", { id: "downloadMdBtn", type: "button", class: "ghost", text: "Download .md Report" });
          dlBtn.addEventListener("click", () => {
            if (!state.lastMarkdown) return;
            const blob = new Blob([state.lastMarkdown], { type: "text/markdown;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = state.lastFilename || "attempt.md";
            document.body.append(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          });
          copyBtn?.parentNode?.insertBefore(dlBtn, copyBtn);
        }
        dlBtn?.classList.remove("hidden");
      } else {
        if (titleEl) titleEl.textContent = "Saved attempt to workspace!";
        document.getElementById("submitPath").textContent = `Saved report: ${data.rel_md_path}`;
        if (copyBtn) copyBtn.textContent = "Copy Chat Review Prompt";
        dlBtn?.classList.add("hidden");
      }
      banner.classList.remove("hidden");
      banner.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (err) {
      alert(`Could not save attempt: ${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = "Save Attempt to Workspace";
    }
  }

  function resolvePreferredTheme() {
    const synced = window.LearningSync?.getState?.()?.prefs?.theme;
    if (synced === "dark" || synced === "light") return synced;
    try {
      const saved = localStorage.getItem("math_studio_theme") || localStorage.getItem("language-studio-theme");
      if (saved === "dark" || saved === "light") return saved;
    } catch (_) {}
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    return prefersDark ? "dark" : "light";
  }

  function initTheme() {
    const theme = resolvePreferredTheme();
    document.documentElement.setAttribute("data-theme", theme);
    document.getElementById("themeBtn").addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("math_studio_theme", next);
        localStorage.setItem("language-studio-theme", next);
      } catch (_) {}
      window.LearningSync?.update?.((st) => {
        st.prefs = st.prefs || {};
        st.prefs.theme = next;
      });
    });
  }

  async function init() {
    initTheme();
    document.getElementById("saveBtn").addEventListener("click", submitAttempt);
    document.getElementById("resetDraftBtn").addEventListener("click", () => {
      if (!state.currentSet) return;
      if (!confirm("Clear your current browser draft for this problem set?")) return;
      localStorage.removeItem(storageKey(state.currentSet.id));
      state.draft = {};
      if (window.StaticMathTransport && typeof window.StaticMathTransport.saveDraft === "function") {
        window.StaticMathTransport.saveDraft(state.currentSet.id, {});
      }
      renderCurrentSet();
    });
    document.getElementById("copyPromptBtn").addEventListener("click", async () => {
      const copyBtn = document.getElementById("copyPromptBtn");
      const text = state.lastMarkdown
        ? state.lastMarkdown
        : state.lastRelMdPath
          ? `Please review my submission at ${state.lastRelMdPath}`
          : "";
      if (!text) return;
      const restoreLabel = state.lastMarkdown ? "Copy Markdown Report" : "Copy Chat Review Prompt";
      try {
        await navigator.clipboard.writeText(text);
        copyBtn.textContent = "Copied!";
        setTimeout(() => {
          copyBtn.textContent = restoreLabel;
        }, 1800);
      } catch {
        prompt("Copy this into chat:", text);
      }
    });

    const select = document.getElementById("setSelect");
    const res = await apiFetch("/api/sets");
    const data = await res.json();
    state.sets = data.sets || [];
    select.innerHTML = "";
    for (const s of state.sets) {
      select.append(el("option", { value: s.id, text: `${s.title} (${s.item_count})` }));
    }
    select.addEventListener("change", () => loadSetById(select.value));

    if (state.sets.length > 0) {
      const urlSet = new URLSearchParams(window.location.search).get("set");
      const initialId = state.sets.some((s) => s.id === urlSet) ? urlSet : state.sets[0].id;
      select.value = initialId;
      await loadSetById(initialId);
    } else {
      document.getElementById("studioRoot").textContent = "No sets found in math-study/studio/sets/.";
    }
  }

  window.addEventListener("DOMContentLoaded", init);
})();
