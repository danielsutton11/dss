// ════════════════════════════════════════════════════════════════════════
// DSS dark-navy theme
// ════════════════════════════════════════════════════════════════════════
//
// Same look as the Faction OC settings card, applied to the whole DSS
// settings page. Everything is scoped under .dss-page so Torn's own pages
// are untouched. Loaded after the base styles, so these rules win.

const THEME_CSS = `
.dss-page { --t-bg:#0b1622; --t-card:#12212f; --t-row:#101e2b; --t-head:#0f1c28; --t-line:#1f3a52; --t-field:#2a4a66;
  --t-text:#e6f1f8; --t-soft:#cfe6f5; --t-muted:#8fb3cc; --t-accent:#00bfff; --t-accent-dim:rgba(0,191,255,.14); }

/* Page header */
.dss-page .content-title h4 { color:var(--t-text); }
.dss-page .dss-ver { background:var(--t-card); color:var(--t-soft); border:1px solid var(--t-line); }
.dss-page .dss-ver-tag { background:var(--t-card); color:var(--t-muted); border:1px solid var(--t-line); }
.dss-page .dss-footer, .dss-page .dss-footer p { color:var(--t-muted); }
.dss-page a, .dss-page .t-blue { color:var(--t-accent); }

/* Sidebar */
.dss-page .dss-sidebar { background:var(--t-bg); border:1px solid var(--t-line); border-radius:8px; padding:10px; }
.dss-page .dss-sb-title { color:var(--t-muted); font-size:10px; letter-spacing:1.2px; }
.dss-page .dss-sb-item { color:var(--t-soft); border-radius:6px; }
.dss-page .dss-sb-item:hover { background:#13283a; color:var(--t-text); }
.dss-page .dss-sb-item.active { background:#1a3550; color:var(--t-accent); }
.dss-page .dss-mobile-nav { background-color:var(--t-bg); border:1px solid var(--t-field); color:var(--t-text); border-radius:6px; }

/* Panels: replace Torn's grey title bar + body with one navy card */
.dss-page .dss-panel > .title-black, .dss-page .dss-main .title-black {
  background:var(--t-head); background-image:none; border:1px solid var(--t-line); border-bottom:0;
  border-radius:8px 8px 0 0; color:var(--t-text); text-shadow:none; }
.dss-page .dss-main .title-black h6 { color:var(--t-text); }
.dss-page .dss-main .cont-gray { background:var(--t-bg); border:1px solid var(--t-line); border-top:1px solid var(--t-line); border-radius:0 0 8px 8px; color:var(--t-soft); }
.dss-page .dss-desc, .dss-page .dss-help { color:var(--t-muted); }
.dss-page .dss-hr { border-top-color:var(--t-line); }

/* Cards (guides, privacy, instructions, module meta) */
.dss-page .dss-guide { color:var(--t-soft); }
.dss-page .dss-guide-card, .dss-page .dss-pcard, .dss-page .dss-instructions, .dss-page .dss-agree-box, .dss-page .dss-mod-meta {
  background:var(--t-card); border:1px solid var(--t-line); border-radius:8px; }
.dss-page .dss-guide-card-header, .dss-page .dss-pcard-h {
  background:var(--t-head); border-bottom:1px solid var(--t-line); color:var(--t-accent); letter-spacing:1px; }
.dss-page .dss-guide-card-body, .dss-page .dss-pcard-b { color:var(--t-soft); }
.dss-page .dss-guide-card-body strong, .dss-page .dss-mod-meta strong, .dss-page .dss-step strong { color:var(--t-text); }
.dss-page .dss-pq, .dss-page .dss-step p, .dss-page .dss-mod-meta li, .dss-page .dss-note { color:var(--t-muted); }
.dss-page .dss-pa { color:#7fe0b0; }
.dss-page .dss-note { border-top-color:var(--t-line); }
.dss-page .dss-instr-title { color:var(--t-accent); }
.dss-page .dss-step-n { background:var(--t-accent); color:#04121c; }
.dss-page .dss-agree-label { color:var(--t-text); }
.dss-page input[type=checkbox] { accent-color:var(--t-accent); }

/* Status boxes */
.dss-page .dss-status { border-radius:8px; border:1px solid var(--t-line); border-left-width:4px; }
.dss-page .dss-status-ok { background:#0f2a24; border-left-color:#4caf50; }
.dss-page .dss-status-warn { background:#2a2110; border-left-color:#ff9800; }
.dss-page .dss-status strong { color:var(--t-text); }
.dss-page .dss-status p { color:var(--t-muted); }
.dss-page .dss-donate-box { background:#0f2a24; border:1px solid #1d4a3a; border-radius:8px; }
.dss-page .dss-donate-box p { color:var(--t-muted); }
.dss-page .dss-donate-title { color:#7fe0b0; }

/* Forms and buttons */
.dss-page .dss-label { color:var(--t-text); }
.dss-page .dss-input { background:var(--t-row); border:1px solid var(--t-field); border-radius:6px; color:var(--t-text); }
.dss-page .dss-input:focus { border-color:var(--t-accent); box-shadow:0 0 0 2px rgba(0,191,255,.15); }
.dss-page .dss-btn-icon { background:var(--t-row); border:1px solid var(--t-field); border-radius:6px; color:var(--t-soft); }
.dss-page .dss-btn-icon:hover { background:#13283a; color:var(--t-accent); }
.dss-page .dss-main .torn-btn { background:transparent; background-image:none; border:1px solid var(--t-field); border-radius:6px;
  color:var(--t-soft); text-shadow:none; box-shadow:none; height:auto; line-height:1; padding:9px 14px; }
.dss-page .dss-main .torn-btn:hover { border-color:var(--t-accent); color:var(--t-text); }

/* Module list */
.dss-page .dss-mod-tools .dss-input { font-family:inherit; }
.dss-page .dss-mod-filter-btn { background:#1a2f42; border:0; border-radius:999px; color:var(--t-soft); padding:6px 12px; }
.dss-page .dss-mod-filter-btn:hover { background:#21384e; }
.dss-page .dss-mod-filter-btn.active { background:var(--t-accent); color:#04121c; font-weight:600; }
.dss-page .dss-mod-group { background:var(--t-row); border:1px solid var(--t-line); border-radius:8px; }
.dss-page .dss-mod-group-h { background:var(--t-head); color:var(--t-accent); letter-spacing:1.2px; }
.dss-page .dss-mod-group-h:hover { background:#13283a; }
.dss-page .dss-mod-group-count { color:var(--t-muted); }
.dss-page .dss-mod-row { border-bottom-color:var(--t-line); }
.dss-page .dss-mod-name { color:var(--t-text); }
.dss-page .dss-mod-desc { color:var(--t-muted); }
.dss-page .dss-mod-ver { background:var(--t-card); color:var(--t-muted); border:1px solid var(--t-line); }

/* Badges and switches */
.dss-page .dss-badge.on { background:#0f3a2a; color:#7fe0b0; }
.dss-page .dss-badge.off { background:#1a2f42; color:var(--t-muted); }
.dss-page .dss-switch-s { background:var(--t-row); border-color:var(--t-field); }
.dss-page .dss-switch-s:before { background:var(--t-muted); }
.dss-page .dss-switch input:checked + .dss-switch-s { background:var(--t-accent); border-color:var(--t-accent); }
.dss-page .dss-switch input:checked + .dss-switch-s:before { background:#04121c; }

/* The OC settings card already sits on navy: drop its own background so it blends in. */
.dss-page .dss-guide-card-body > #dss-ocp-admin > .ocp { background:transparent; padding:2px 0; }
`;

export { THEME_CSS };
