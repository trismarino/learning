/* Inline conceptual SVG diagrams for Japanese particles and grammar patterns. */
(function () {
  const SVG_BASE = 'viewBox="0 0 260 96" width="260" height="96" class="grammar-svg" role="img"';

  const DIAGRAMS = {
    wa: `
      <svg ${SVG_BASE} aria-label="Topic marker wa">
        <rect x="8" y="20" width="84" height="52" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
        <text x="50" y="42" text-anchor="middle" font-size="11" fill="var(--muted)">TOPIC FRAME</text>
        <text x="50" y="61" text-anchor="middle" font-size="16" font-weight="700" fill="var(--accent)">X は</text>
        <path d="M98 46 L142 46" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#arrowAccent)"/>
        <rect x="148" y="22" width="102" height="48" rx="10" fill="var(--surface-alt)" stroke="var(--border)" stroke-width="1.5"/>
        <text x="199" y="43" text-anchor="middle" font-size="11" fill="var(--muted)">ABOUT X...</text>
        <text x="199" y="60" text-anchor="middle" font-size="13" font-weight="600" fill="var(--text)">[ comment ]</text>
      </svg>`,

    ga: `
      <svg ${SVG_BASE} aria-label="Identifier particle ga">
        <circle cx="52" cy="48" r="24" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="2.2"/>
        <text x="52" y="54" text-anchor="middle" font-size="16" font-weight="700" fill="var(--ok)">X が</text>
        <path d="M132 48 L84 48" stroke="var(--ok)" stroke-width="2.2" marker-end="url(#arrowOk)"/>
        <rect x="136" y="20" width="114" height="56" rx="10" fill="var(--surface-alt)" stroke="var(--border)" stroke-width="1.5"/>
        <text x="193" y="41" text-anchor="middle" font-size="11" fill="var(--muted)">IDENTIFIES</text>
        <text x="193" y="59" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--text)">"the one that..."</text>
      </svg>`,

    mo: `
      <svg ${SVG_BASE} aria-label="Inclusive particle mo">
        <rect x="10" y="14" width="70" height="30" rx="8" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="45" y="34" text-anchor="middle" font-size="13" fill="var(--text)">A</text>
        <rect x="10" y="52" width="70" height="30" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
        <text x="45" y="72" text-anchor="middle" font-size="14" font-weight="700" fill="var(--accent)">B も</text>
        <path d="M84 29 L136 46" stroke="var(--muted)" stroke-width="1.8"/>
        <path d="M84 67 L136 50" stroke="var(--accent)" stroke-width="2.2"/>
        <rect x="140" y="24" width="110" height="48" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="195" y="44" text-anchor="middle" font-size="11" fill="var(--muted)">SHARED STATE</text>
        <text x="195" y="61" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--text)">same predicate</text>
      </svg>`,

    wo: `
      <svg ${SVG_BASE} aria-label="Direct object particle wo">
        <rect x="10" y="22" width="88" height="50" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
        <text x="54" y="43" text-anchor="middle" font-size="11" fill="var(--muted)">TARGET / PATH</text>
        <text x="54" y="61" text-anchor="middle" font-size="15" font-weight="700" fill="var(--accent)">N を</text>
        <path d="M150 47 L106 47" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#arrowAccent)"/>
        <rect x="154" y="24" width="96" height="46" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="202" y="43" text-anchor="middle" font-size="11" fill="var(--muted)">ACTION</text>
        <text x="202" y="60" text-anchor="middle" font-size="13" font-weight="600" fill="var(--text)">Transitive V</text>
      </svg>`,

    ni: `
      <svg ${SVG_BASE} aria-label="Target particle ni">
        <rect x="12" y="26" width="84" height="44" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="54" y="52" text-anchor="middle" font-size="12.5" fill="var(--text)">Action / State</text>
        <path d="M100 48 L152 48" stroke="var(--accent)" stroke-width="2.4" marker-end="url(#arrowAccent)"/>
        <circle cx="196" cy="48" r="28" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
        <text x="196" y="45" text-anchor="middle" font-size="15" font-weight="700" fill="var(--accent)">に</text>
        <text x="196" y="62" text-anchor="middle" font-size="10.5" fill="var(--muted)">pinpoint target</text>
      </svg>`,

    e: `
      <svg ${SVG_BASE} aria-label="Directional particle e">
        <rect x="12" y="26" width="80" height="44" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="52" y="52" text-anchor="middle" font-size="12.5" fill="var(--text)">Motion V</text>
        <path d="M96 48 L154 48" stroke="var(--accent)" stroke-dasharray="5 3" stroke-width="2.4" marker-end="url(#arrowAccent)"/>
        <polygon points="164,48 214,22 246,48 214,74" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
        <text x="208" y="46" text-anchor="middle" font-size="15" font-weight="700" fill="var(--accent)">へ</text>
        <text x="208" y="61" text-anchor="middle" font-size="10" fill="var(--muted)">toward</text>
      </svg>`,

    de: `
      <svg ${SVG_BASE} aria-label="Context particle de">
        <rect x="16" y="14" width="228" height="68" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 3"/>
        <text x="130" y="34" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)">STAGE / MEANS で</text>
        <rect x="50" y="42" width="160" height="30" rx="8" fill="var(--surface)" stroke="var(--border)"/>
        <text x="130" y="62" text-anchor="middle" font-size="12.5" fill="var(--text)">Action happens inside / via</text>
      </svg>`,

    no: `
      <svg ${SVG_BASE} aria-label="Modifier particle no">
        <rect x="10" y="22" width="86" height="50" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
        <text x="53" y="44" text-anchor="middle" font-size="11" fill="var(--muted)">MODIFIER</text>
        <text x="53" y="61" text-anchor="middle" font-size="14" font-weight="700" fill="var(--accent)">A の</text>
        <path d="M100 47 L144 47" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#arrowAccent)"/>
        <rect x="150" y="22" width="98" height="50" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="199" y="44" text-anchor="middle" font-size="11" fill="var(--muted)">CORE NOUN</text>
        <text x="199" y="61" text-anchor="middle" font-size="13.5" font-weight="600" fill="var(--text)">B (or omitted)</text>
      </svg>`,

    te_chain: `
      <svg ${SVG_BASE} aria-label="Te-form sequence">
        <rect x="8" y="26" width="64" height="44" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
        <text x="40" y="53" text-anchor="middle" font-size="13" font-weight="700" fill="var(--accent)">V1 て</text>
        <path d="M74 48 L94 48" stroke="var(--accent)" stroke-width="2" marker-end="url(#arrowAccent)"/>
        <rect x="98" y="26" width="64" height="44" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
        <text x="130" y="53" text-anchor="middle" font-size="13" font-weight="700" fill="var(--accent)">V2 て</text>
        <path d="M164 48 L184 48" stroke="var(--accent)" stroke-width="2" marker-end="url(#arrowAccent)"/>
        <rect x="188" y="24" width="64" height="48" rx="8" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="2"/>
        <text x="220" y="45" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ok)">V3</text>
        <text x="220" y="61" text-anchor="middle" font-size="10" fill="var(--muted)">sets tense</text>
      </svg>`,

    teiru_ongoing: `
      <svg ${SVG_BASE} aria-label="Teiru ongoing action">
        <line x1="16" y1="68" x2="244" y2="68" stroke="var(--border)" stroke-width="2"/>
        <path d="M30 48 Q 50 24, 70 48 T 110 48 T 150 48 T 190 48 T 230 48" fill="none" stroke="var(--accent)" stroke-width="3"/>
        <text x="130" y="20" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--accent)">ONGOING ACTION (〜ている)</text>
        <text x="130" y="86" text-anchor="middle" font-size="10.5" fill="var(--muted)">action actively in progress</text>
      </svg>`,

    teiru_result: `
      <svg ${SVG_BASE} aria-label="Teiru resultant state">
        <line x1="16" y1="68" x2="244" y2="68" stroke="var(--border)" stroke-width="2"/>
        <circle cx="62" cy="46" r="8" fill="var(--accent)"/>
        <text x="62" y="24" text-anchor="middle" font-size="10.5" fill="var(--muted)">change occurs</text>
        <line x1="70" y1="46" x2="232" y2="46" stroke="var(--ok)" stroke-width="5" stroke-linecap="round"/>
        <text x="155" y="24" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ok)">STATE STILL HOLDS (〜ている)</text>
        <text x="155" y="86" text-anchor="middle" font-size="10.5" fill="var(--muted)">e.g. 開いている, 知っている, 来ている</text>
      </svg>`,

    relative_clause: `
      <svg ${SVG_BASE} aria-label="Relative clause modifier">
        <rect x="10" y="18" width="136" height="58" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="5 3"/>
        <text x="78" y="41" text-anchor="middle" font-size="11" fill="var(--muted)">PLAIN CLAUSE</text>
        <text x="78" y="59" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--accent)">[ 昨日買った ]</text>
        <path d="M150 47 L176 47" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#arrowAccent)"/>
        <rect x="182" y="22" width="68" height="50" rx="10" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="2"/>
        <text x="216" y="52" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--ok)">Noun</text>
      </svg>`,

    kara: `
      <svg ${SVG_BASE} aria-label="Direct reason kara">
        <rect x="10" y="22" width="96" height="50" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
        <text x="58" y="43" text-anchor="middle" font-size="11" fill="var(--muted)">DIRECT REASON</text>
        <text x="58" y="61" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--accent)">A から</text>
        <path d="M110 47 L148 47" stroke="var(--accent)" stroke-width="2.4" marker-end="url(#arrowAccent)"/>
        <rect x="154" y="22" width="96" height="50" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="202" y="52" text-anchor="middle" font-size="13" font-weight="600" fill="var(--text)">Result B</text>
      </svg>`,

    node: `
      <svg ${SVG_BASE} aria-label="Soft causation node">
        <rect x="10" y="22" width="98" height="50" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
        <text x="59" y="43" text-anchor="middle" font-size="10.5" fill="var(--muted)">CONTEXT / FACT</text>
        <text x="59" y="61" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--accent)">A ので</text>
        <path d="M112 47 L148 47" stroke="var(--accent)" stroke-dasharray="4 3" stroke-width="2.2" marker-end="url(#arrowAccent)"/>
        <rect x="154" y="22" width="96" height="50" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="202" y="44" text-anchor="middle" font-size="10.5" fill="var(--muted)">SOFT OUTCOME</text>
        <text x="202" y="60" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--text)">Result B</text>
      </svg>`,

    noni: `
      <svg ${SVG_BASE} aria-label="Unexpected contrast noni">
        <rect x="10" y="22" width="96" height="50" rx="10" fill="var(--warn-soft)" stroke="var(--warn)" stroke-width="2"/>
        <text x="58" y="43" text-anchor="middle" font-size="10.5" fill="var(--muted)">DESPITE A</text>
        <text x="58" y="61" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--warn)">A のに</text>
        <path d="M110 47 L148 47" stroke="var(--warn)" stroke-width="2.2"/>
        <text x="129" y="41" text-anchor="middle" font-size="13" font-weight="700" fill="var(--bad)">✕</text>
        <rect x="154" y="22" width="96" height="50" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="202" y="43" text-anchor="middle" font-size="10.5" fill="var(--muted)">SURPRISING</text>
        <text x="202" y="60" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--text)">Outcome B</text>
      </svg>`,

    kedo: `
      <svg ${SVG_BASE} aria-label="Contrast or soft bridge kedo">
        <rect x="10" y="22" width="94" height="50" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="57" y="52" text-anchor="middle" font-size="13" fill="var(--text)">Clause A</text>
        <rect x="110" y="33" width="40" height="28" rx="8" fill="var(--accent-soft)" stroke="var(--accent)"/>
        <text x="130" y="51" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)">けど</text>
        <rect x="156" y="22" width="94" height="50" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="203" y="44" text-anchor="middle" font-size="10.5" fill="var(--muted)">CONTRAST / BRIDGE</text>
        <text x="203" y="60" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--text)">Clause B</text>
      </svg>`,
  };

  function wrapDefs(svgText) {
    if (!svgText) return "";
    const defs = `
      <defs>
        <marker id="arrowAccent" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--accent)"/>
        </marker>
        <marker id="arrowOk" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--ok)"/>
        </marker>
      </defs>`;
    return svgText.replace(/(<svg[^>]*>)/, `$1${defs}`);
  }

  window.GrammarDiagrams = {
    render(key) {
      return wrapDefs(DIAGRAMS[key] || "");
    },
    has(key) {
      return Boolean(DIAGRAMS[key]);
    },
  };
})();
