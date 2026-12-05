/* Inline conceptual SVG diagrams for Japanese particles and grammar patterns. */
(function () {
  const SVG_BASE = 'viewBox="0 0 260 96" width="260" height="96" class="grammar-svg" role="img"';
  let defUid = 0;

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

    to_list: `
      <svg ${SVG_BASE} aria-label="Inclusive pairing particle to">
        <rect x="12" y="24" width="76" height="48" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
        <text x="50" y="53" text-anchor="middle" font-size="14" font-weight="700" fill="var(--accent)">A</text>
        <circle cx="130" cy="48" r="18" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="2"/>
        <text x="130" y="53" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ok)">と</text>
        <rect x="172" y="24" width="76" height="48" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
        <text x="210" y="53" text-anchor="middle" font-size="14" font-weight="700" fill="var(--accent)">B</text>
        <line x1="88" y1="48" x2="112" y2="48" stroke="var(--accent)" stroke-width="2"/>
        <line x1="148" y1="48" x2="172" y2="48" stroke="var(--accent)" stroke-width="2"/>
      </svg>`,

    made: `
      <svg ${SVG_BASE} aria-label="Endpoint or limit particle made">
        <line x1="20" y1="54" x2="210" y2="54" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/>
        <circle cx="28" cy="54" r="6" fill="var(--muted)"/>
        <rect x="206" y="30" width="8" height="46" rx="3" fill="var(--warn)"/>
        <text x="115" y="28" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)">UP TO LIMIT (まで)</text>
        <text x="212" y="88" text-anchor="end" font-size="10.5" fill="var(--muted)">endpoint / even</text>
      </svg>`,

    dake: `
      <svg ${SVG_BASE} aria-label="Restriction only dake">
        <rect x="16" y="18" width="228" height="60" rx="10" fill="var(--surface-alt)" stroke="var(--border)" stroke-dasharray="4 3"/>
        <circle cx="56" cy="48" r="14" fill="var(--border)" opacity="0.45"/>
        <circle cx="130" cy="48" r="22" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.2"/>
        <text x="130" y="53" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--accent)">だけ</text>
        <circle cx="204" cy="48" r="14" fill="var(--border)" opacity="0.45"/>
        <text x="130" y="88" text-anchor="middle" font-size="10.5" fill="var(--muted)">exclusively this, nothing else</text>
      </svg>`,

    demo_conj: `
      <svg ${SVG_BASE} aria-label="Contrast conjunction demo">
        <rect x="12" y="22" width="90" height="50" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="57" y="52" text-anchor="middle" font-size="12.5" fill="var(--text)">Expectation</text>
        <path d="M106 47 L146 47" stroke="var(--warn)" stroke-width="2.2" marker-end="url(#arrowAccent)"/>
        <text x="126" y="39" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--warn)">でも</text>
        <rect x="152" y="22" width="96" height="50" rx="10" fill="var(--warn-soft)" stroke="var(--warn)" stroke-width="1.8"/>
        <text x="200" y="52" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--warn)">Pivot / But</text>
      </svg>`,

    dakara: `
      <svg ${SVG_BASE} aria-label="Result conjunction dakara">
        <rect x="10" y="22" width="90" height="50" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="55" y="52" text-anchor="middle" font-size="12.5" fill="var(--text)">Cause A</text>
        <path d="M104 47 L150 47" stroke="var(--ok)" stroke-width="2.4" marker-end="url(#arrowOk)"/>
        <text x="127" y="38" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ok)">だから</text>
        <rect x="154" y="22" width="96" height="50" rx="10" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="2"/>
        <text x="202" y="52" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ok)">So B</text>
      </svg>`,

    sorekara: `
      <svg ${SVG_BASE} aria-label="Sequential conjunction sorekara">
        <rect x="14" y="26" width="66" height="44" rx="8" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="47" y="52" text-anchor="middle" font-size="12" fill="var(--text)">Step 1</text>
        <path d="M84 48 L158 48" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#arrowAccent)"/>
        <text x="121" y="38" text-anchor="middle" font-size="11" font-weight="700" fill="var(--accent)">それから</text>
        <rect x="164" y="26" width="82" height="44" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
        <text x="205" y="52" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--accent)">Next Step</text>
      </svg>`,

    nara_cond: `
      <svg ${SVG_BASE} aria-label="Conditional trigger">
        <polygon points="60,16 112,48 60,80 8,48" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
        <text x="60" y="52" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)">IF と/なら</text>
        <path d="M116 48 L156 48" stroke="var(--ok)" stroke-width="2.4" marker-end="url(#arrowOk)"/>
        <rect x="162" y="22" width="88" height="52" rx="10" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="2"/>
        <text x="206" y="52" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ok)">Follows B</text>
      </svg>`,

    noda: `
      <svg ${SVG_BASE} aria-label="Explanatory context noda">
        <rect x="14" y="16" width="232" height="64" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
        <text x="130" y="36" text-anchor="middle" font-size="11" font-weight="700" fill="var(--accent)">SHARED CONTEXT (の / んだ)</text>
        <rect x="34" y="44" width="192" height="28" rx="7" fill="var(--surface)" stroke="var(--border)"/>
        <text x="130" y="62" text-anchor="middle" font-size="12" fill="var(--text)">wraps fact as explanation / reason</text>
      </svg>`,

    desu_pol: `
      <svg ${SVG_BASE} aria-label="Polite copula frame desu">
        <rect x="14" y="22" width="144" height="50" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="86" y="52" text-anchor="middle" font-size="13" fill="var(--text)">Statement Core</text>
        <rect x="166" y="22" width="80" height="50" rx="10" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="2"/>
        <text x="206" y="44" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--ok)">です</text>
        <text x="206" y="61" text-anchor="middle" font-size="10.5" fill="var(--muted)">polite finish</text>
      </svg>`,

    sfp_yo: `
      <svg ${SVG_BASE} aria-label="Sentence-ending particle yo ne">
        <circle cx="46" cy="48" r="24" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
        <text x="46" y="52" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)">Me</text>
        <path d="M74 44 L178 44" stroke="var(--accent)" stroke-width="2.4" marker-end="url(#arrowAccent)"/>
        <text x="126" y="34" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)">よ / ね</text>
        <circle cx="212" cy="48" r="24" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="2"/>
        <text x="212" y="52" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ok)">You</text>
        <text x="126" y="72" text-anchor="middle" font-size="10.5" fill="var(--muted)">shares new info or invites agreement</text>
      </svg>`,

    mitai_you: `
      <svg ${SVG_BASE} aria-label="Resemblance mitai or you">
        <circle cx="62" cy="48" r="26" fill="var(--surface-alt)" stroke="var(--border)" stroke-width="2"/>
        <text x="62" y="52" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--text)">A</text>
        <text x="130" y="53" text-anchor="middle" font-size="16" font-weight="700" fill="var(--accent)">≈</text>
        <text x="130" y="31" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--accent)">みたい / よう</text>
        <circle cx="198" cy="48" r="26" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>
        <text x="198" y="52" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--accent)">B</text>
      </svg>`,

    kosoado_ko: `
      <svg ${SVG_BASE} aria-label="Proximal demonstratives ko">
        <circle cx="58" cy="48" r="28" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.2"/>
        <text x="58" y="45" text-anchor="middle" font-size="13" font-weight="700" fill="var(--accent)">こ〜</text>
        <text x="58" y="61" text-anchor="middle" font-size="10" fill="var(--muted)">here / me</text>
        <circle cx="196" cy="48" r="20" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="196" y="52" text-anchor="middle" font-size="11" fill="var(--muted)">listener</text>
      </svg>`,

    kosoado_so: `
      <svg ${SVG_BASE} aria-label="Medial demonstratives so">
        <circle cx="58" cy="48" r="20" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="58" y="52" text-anchor="middle" font-size="11" fill="var(--muted)">speaker</text>
        <circle cx="196" cy="48" r="28" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.2"/>
        <text x="196" y="45" text-anchor="middle" font-size="13" font-weight="700" fill="var(--accent)">そ〜</text>
        <text x="196" y="61" text-anchor="middle" font-size="10" fill="var(--muted)">near you / known</text>
      </svg>`,

    kosoado_a: `
      <svg ${SVG_BASE} aria-label="Distal demonstratives a">
        <circle cx="44" cy="56" r="18" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="44" y="60" text-anchor="middle" font-size="10.5" fill="var(--muted)">me</text>
        <circle cx="88" cy="56" r="18" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="88" y="60" text-anchor="middle" font-size="10.5" fill="var(--muted)">you</text>
        <circle cx="206" cy="40" r="26" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.2"/>
        <text x="206" y="38" text-anchor="middle" font-size="13" font-weight="700" fill="var(--accent)">あ〜</text>
        <text x="206" y="53" text-anchor="middle" font-size="9.5" fill="var(--muted)">over there</text>
      </svg>`,

    tari_list: `
      <svg ${SVG_BASE} aria-label="Representative actions tari">
        <rect x="12" y="20" width="72" height="44" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
        <text x="48" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)">V1 たり</text>
        <rect x="94" y="20" width="72" height="44" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
        <text x="130" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)">V2 たり</text>
        <rect x="176" y="20" width="70" height="44" rx="8" fill="var(--surface-alt)" stroke="var(--border)" stroke-dasharray="4 3"/>
        <text x="211" y="46" text-anchor="middle" font-size="12" fill="var(--muted)">etc. する</text>
        <text x="130" y="84" text-anchor="middle" font-size="10.5" fill="var(--muted)">sample activities back &amp; forth</text>
      </svg>`,

    nagara: `
      <svg ${SVG_BASE} aria-label="Simultaneous action nagara">
        <line x1="20" y1="32" x2="236" y2="32" stroke="var(--accent)" stroke-width="5" stroke-linecap="round"/>
        <text x="128" y="22" text-anchor="middle" font-size="11" font-weight="700" fill="var(--accent)">Action A ながら</text>
        <line x1="20" y1="62" x2="236" y2="62" stroke="var(--ok)" stroke-width="5" stroke-linecap="round"/>
        <text x="128" y="82" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ok)">Simultaneous Main Action B</text>
      </svg>`,

    tame_youni: `
      <svg ${SVG_BASE} aria-label="Purpose youni">
        <rect x="12" y="24" width="84" height="48" rx="10" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="54" y="52" text-anchor="middle" font-size="12.5" fill="var(--text)">Action</text>
        <path d="M100 48 L152 48" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#arrowAccent)"/>
        <text x="126" y="38" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--accent)">ように</text>
        <rect x="158" y="22" width="90" height="52" rx="10" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="2"/>
        <text x="203" y="43" text-anchor="middle" font-size="10" fill="var(--muted)">AIM / RESULT</text>
        <text x="203" y="59" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ok)">so that...</text>
      </svg>`,

    te_aru: `
      <svg ${SVG_BASE} aria-label="Prepared resultant state te-aru">
        <circle cx="56" cy="48" r="20" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
        <text x="56" y="52" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--accent)">Prepped</text>
        <path d="M80 48 L118 48" stroke="var(--ok)" stroke-width="2.2" marker-end="url(#arrowOk)"/>
        <rect x="124" y="24" width="122" height="48" rx="10" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="2"/>
        <text x="185" y="44" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ok)">〜てある</text>
        <text x="185" y="61" text-anchor="middle" font-size="10" fill="var(--muted)">done intentionally, ready</text>
      </svg>`,

    teiku_tekuru: `
      <svg ${SVG_BASE} aria-label="Directional and temporal trajectory teiku and tekuru">
        <rect x="6" y="20" width="68" height="48" rx="9" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="1.8"/>
        <text x="40" y="40" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ok)">〜てくる</text>
        <text x="40" y="56" text-anchor="middle" font-size="9.5" fill="var(--muted)">toward / past→</text>
        <path d="M76 44 L103 44" stroke="var(--ok)" stroke-width="2.2" marker-end="url(#arrowOk)"/>
        <circle cx="130" cy="44" r="22" fill="var(--surface)" stroke="var(--border)" stroke-width="2"/>
        <text x="130" y="41" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--text)">HERE</text>
        <text x="130" y="54" text-anchor="middle" font-size="9.5" fill="var(--muted)">&amp; NOW</text>
        <path d="M155 44 L182 44" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#arrowAccent)"/>
        <rect x="186" y="20" width="68" height="48" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
        <text x="220" y="40" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)">〜ていく</text>
        <text x="220" y="56" text-anchor="middle" font-size="9.5" fill="var(--muted)">away / →future</text>
        <text x="130" y="86" text-anchor="middle" font-size="10" fill="var(--muted)">speaker viewpoint trajectory in space &amp; time</text>
      </svg>`,

    teoku: `
      <svg ${SVG_BASE} aria-label="Action done in advance teoku">
        <line x1="14" y1="73" x2="246" y2="73" stroke="var(--border)" stroke-width="1.8"/>
        <rect x="10" y="16" width="104" height="46" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
        <text x="62" y="36" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)">V ておく / とく</text>
        <text x="62" y="52" text-anchor="middle" font-size="10" fill="var(--muted)">do &amp; leave ready</text>
        <path d="M118 39 L154 39" stroke="var(--ok)" stroke-width="2.2" stroke-dasharray="4 3" marker-end="url(#arrowOk)"/>
        <text x="136" y="31" text-anchor="middle" font-size="9.5" font-weight="600" fill="var(--ok)">set</text>
        <rect x="160" y="16" width="90" height="46" rx="9" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="2"/>
        <text x="205" y="36" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ok)">Future Need</text>
        <text x="205" y="52" text-anchor="middle" font-size="10" fill="var(--muted)">effect stays put</text>
        <circle cx="62" cy="73" r="4" fill="var(--accent)"/>
        <circle cx="205" cy="73" r="4" fill="var(--ok)"/>
        <text x="62" y="89" text-anchor="middle" font-size="9.5" fill="var(--muted)">now (prep)</text>
        <text x="205" y="89" text-anchor="middle" font-size="9.5" fill="var(--muted)">later (ready)</text>
      </svg>`,

    temiru: `
      <svg ${SVG_BASE} aria-label="Trying out temiru vs attempting volitional to suru">
        <rect x="8" y="10" width="94" height="34" rx="8" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="1.8"/>
        <text x="55" y="31" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ok)">V てみる</text>
        <path d="M106 27 L142 27" stroke="var(--ok)" stroke-width="2.2" marker-end="url(#arrowOk)"/>
        <rect x="148" y="10" width="104" height="34" rx="8" fill="var(--surface-alt)" stroke="var(--border)"/>
        <text x="200" y="31" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text)">do &amp; see outcome</text>
        <rect x="8" y="52" width="94" height="34" rx="8" fill="var(--warn-soft)" stroke="var(--warn)" stroke-width="1.8"/>
        <text x="55" y="73" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--warn)">Vようとする</text>
        <path d="M106 69 L142 69" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#arrowAccent)"/>
        <rect x="148" y="52" width="104" height="34" rx="8" fill="var(--surface-alt)" stroke="var(--border)" stroke-dasharray="4 3"/>
        <text x="200" y="73" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text)">exert effort toward</text>
      </svg>`,

    question_ka: `
      <svg ${SVG_BASE} aria-label="Question marker ka and indeterminate grid">
        <rect x="8" y="14" width="114" height="68" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
        <text x="65" y="34" text-anchor="middle" font-size="10" fill="var(--muted)">OPEN / EMBEDDED</text>
        <text x="65" y="53" text-anchor="middle" font-size="13" font-weight="700" fill="var(--accent)">[ Clause ] か</text>
        <text x="65" y="70" text-anchor="middle" font-size="10" fill="var(--text)">〜か / かどうか</text>
        <rect x="132" y="14" width="120" height="20" rx="5" fill="var(--ok-soft)" stroke="var(--ok)" stroke-width="1.2"/>
        <text x="192" y="28" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ok)">Q+か = some- (何か)</text>
        <rect x="132" y="38" width="120" height="20" rx="5" fill="var(--warn-soft)" stroke="var(--warn)" stroke-width="1.2"/>
        <text x="192" y="52" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--warn)">Q+も = all / none</text>
        <rect x="132" y="62" width="120" height="20" rx="5" fill="var(--surface-alt)" stroke="var(--border)" stroke-width="1.2"/>
        <text x="192" y="76" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--text)">Q+でも = any- (何でも)</text>
      </svg>`,
  };

  function wrapDefs(svgText) {
    if (!svgText) return "";
    const uid = ++defUid;
    const accentId = `arrowAccent_${uid}`;
    const okId = `arrowOk_${uid}`;
    const defs = `
      <defs>
        <marker id="${accentId}" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--accent)"/>
        </marker>
        <marker id="${okId}" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--ok)"/>
        </marker>
      </defs>`;
    return svgText
      .replace(/url\(#arrowAccent\)/g, `url(#${accentId})`)
      .replace(/url\(#arrowOk\)/g, `url(#${okId})`)
      .replace(/(<svg[^>]*>)/, `$1${defs}`);
  }

  window.GrammarDiagrams = {
    render(key) {
      return wrapDefs(DIAGRAMS[key] || "");
    },
    has(key) {
      return Boolean(DIAGRAMS[key]);
    },
    keys() {
      return Object.keys(DIAGRAMS);
    },
  };
})();
