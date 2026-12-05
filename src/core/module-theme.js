// ════════════════════════════════════════════════════════════════════════
// Navy style for module UIs on Torn pages
// ════════════════════════════════════════════════════════════════════════
//
// Restyles the DSS-made panels, bars and pop-ups of the modules agreed for
// the navy look, without touching each module's own CSS. Every rule starts
// with "html body" so it outranks the module's rules whatever order the
// styles load in. Warning colours (red alarms, green money, status dots,
// family button colours, red/green on-off and up/down states) and each pop-up's coloured glow and border are
// kept on purpose: only the backgrounds, text and buttons change.
//
// Modules covered: Attack Enhancer, Chain Monitor (pop-up only), Hospital
// Revive Filter, OC Join Reminder, Faction Family Buttons, Activity Stats,
// Faction War Pay, Armoury Notes (editor, pop-ups, bars), Cash Monitor,
// Item Price Sorter (stale banner only).

const N = {
    bg: '#0b1622', card: '#12212f', row: '#101e2b', head: '#0f1c28', line: '#1f3a52', field: '#2a4a66',
    text: '#e6f1f8', soft: '#cfe6f5', muted: '#8fb3cc', accent: '#00bfff', ink: '#04121c',
};

const MODULE_THEME_CSS = `
/* ── Shared pop-up shell (chain, OC reminder, cash, execute alert) ── */
html body #chain-target-dialog .dialog-content,
html body #oc-reminder-dialog .dialog-content,
html body #cash-alert-dialog .dialog-content,
html body #tc-mob-dialog .tc-mob-content {
  background:${N.bg}; border-radius:10px; color:${N.text};
  font-family:Inter, system-ui, -apple-system, "Segoe UI", sans-serif;
}
html body #chain-target-dialog p, html body #oc-reminder-dialog p, html body #cash-alert-dialog p { color:${N.muted}; }
html body #chain-target-dialog .dialog-close, html body #oc-reminder-dialog .dialog-close,
html body #cash-alert-dialog .dialog-close, html body #tc-mob-dialog .tc-mob-close {
  background:transparent; border:1px solid ${N.field}; color:${N.muted}; border-radius:6px;
}
html body #chain-target-dialog .dialog-close:hover, html body #oc-reminder-dialog .dialog-close:hover,
html body #cash-alert-dialog .dialog-close:hover, html body #tc-mob-dialog .tc-mob-close:hover {
  background:${N.row}; color:${N.text}; transform:none;
}

/* ── Chain Monitor: navy pop-up, red stays (alarm) ── */
html body #chain-target-dialog .dialog-content { border:2px solid #ef4444; }
html body #chain-target-dialog h3 { color:#ff9a9a; }
html body #chain-target-dialog .profile-link { color:${N.accent}; }
html body #chain-target-dialog .profile-link:hover { color:#7fdcff; }
html body #chain-target-dialog .btn-attack { background:#ef4444; border-radius:6px; }
html body #chain-target-dialog .btn-new-target { background:transparent; border:1px solid ${N.field}; color:${N.soft}; border-radius:6px; }
html body #chain-target-dialog .btn-new-target:hover { background:${N.row}; border-color:${N.accent}; transform:none; }

/* ── Attack Enhancer: execute alert keeps red ── */
html body #tc-mob-dialog .tc-mob-content { border:2px solid rgba(239,68,68,.7); }
html body #tc-mob-dialog .tc-mob-desc { color:${N.muted}; }
html body #tc-mob-dialog .tc-mob-stat { background:${N.row}; border:1px solid ${N.line}; }
html body #tc-mob-dialog .tc-mob-btn { background:transparent; border:1px solid ${N.field}; color:${N.soft}; border-radius:6px; }
html body #tc-mob-dialog .tc-mob-btn:hover { background:${N.row}; border-color:${N.accent}; color:${N.text}; transform:none; }

/* ── OC Join Reminder ── */
html body #oc-reminder-dialog .dialog-content { border:2px solid rgb(96,165,250); }
html body #oc-reminder-dialog h3 { color:${N.accent}; }
html body #oc-reminder-dialog .btn-join { background:${N.accent}; color:${N.ink}; border-radius:6px; }
html body #oc-reminder-dialog .btn-join:hover { filter:brightness(1.1); }
html body #oc-reminder-dialog .btn-dismiss { background:transparent; border:1px solid ${N.field}; color:${N.soft}; border-radius:6px; }
html body #oc-reminder-dialog .btn-dismiss:hover { background:${N.row}; }

/* ── Cash Monitor: navy, green kept for money ── */
html body #cash-alert-dialog .dialog-content { border:2px solid rgb(34,197,94); }
html body #cash-alert-dialog h3 { color:#7fe0b0; }
html body #cash-alert-dialog .cash-amount { color:#4ade80; }
html body #cash-alert-dialog .btn-vault { background:#22c55e; color:${N.ink}; border-radius:6px; }
html body #cash-alert-dialog .btn-vault:hover { filter:brightness(1.1); }
html body #cash-alert-dialog .btn-faction-vault, html body #cash-alert-dialog .btn-trade {
  background:transparent; border:1px solid ${N.field}; color:${N.soft}; border-radius:6px; }
html body #cash-alert-dialog .btn-faction-vault:hover, html body #cash-alert-dialog .btn-trade:hover { background:${N.row}; border-color:${N.accent}; transform:none; }
html body #cash-alert-dialog .btn-dismiss { background:transparent; border:1px solid ${N.line}; color:${N.muted}; border-radius:6px; }
html body #cash-alert-dialog .btn-dismiss:hover { background:${N.row}; }

/* ── Attack Enhancer: war status bar + settings ── */
html body #tc-online-status-wrap { background:${N.bg}; border:1px solid ${N.line}; border-radius:8px; overflow:hidden; }
html body #tc-status-header, html body #tae-toggle-wrap { background:${N.head}; border-bottom:1px solid ${N.line}; }
html body #tc-status-header:hover, html body #tae-toggle-wrap:hover { background:#13283a; }
html body #tc-status-header-label, html body #tae-toggle-label { color:${N.accent}; letter-spacing:.1em; }
html body #tc-status-header-arrow, html body #tae-toggle-arrow { color:${N.muted}; }
html body #tc-online-status-bar, html body #tc-mob-config-row { background:${N.bg}; }
html body .tc-mob-config-label, html body .tc-mob-pct-label, html body .tc-mob-prefix { color:${N.muted}; }
html body #tc-mob-toggle, html body .tc-sort-btn { background:#1a2f42; border:0; border-radius:999px; color:${N.soft}; }
html body #tc-mob-toggle:hover, html body .tc-sort-btn:hover { background:#21384e; color:${N.text}; }
html body #tc-mob-toggle.active, html body .tc-sort-btn.tc-sort-active { background:${N.accent}; color:${N.ink}; }
html body #tc-mob-input, html body .tc-mob-cd-input, html body #tae-settings .tae-threshold-input {
  background:${N.row}; border:1px solid ${N.field}; border-radius:5px; color:${N.text}; }
html body #tc-mob-input:focus, html body .tc-mob-cd-input:focus, html body #tae-settings .tae-threshold-input:focus { border-color:${N.accent}; }
html body #tae-settings, html body #tae-hud-wrap { background:${N.bg}; border-bottom:1px solid ${N.line}; color:${N.soft}; }
html body #tae-settings .tae-label, html body #tae-hud-wrap .tae-label { color:${N.muted}; }
html body #tae-settings .tae-row-break, html body #tae-hud-wrap .tae-row-break { background:${N.line}; }
html body #tae-settings .tae-btn, html body #tae-hud-wrap .tae-btn { background:#1a2f42; border:0; border-radius:999px; color:${N.soft}; }
html body #tae-settings .tae-btn:hover, html body #tae-hud-wrap .tae-btn:hover { background:#21384e; color:${N.text}; }
html body #tae-settings .tae-btn.active, html body #tae-settings .tae-btn.active-green,
html body #tae-hud-wrap .tae-btn.active, html body #tae-hud-wrap .tae-btn.active-green { background:${N.accent}; color:${N.ink}; }
html body #tae-hud-wrap .tae-badge { background:#1a2f42; border-color:${N.line}; color:${N.text}; }
html body #tae-settings .tae-btn.active-green, html body #tae-hud-wrap .tae-btn.active-green {
  background:rgba(34,197,94,.2); box-shadow:inset 0 0 0 1px rgba(34,197,94,.6); color:#7ee2a0; }
html body #tc-mob-dialog .tc-mob-stat { background:rgba(239,68,68,.08); border:1px solid rgba(239,68,68,.25); }

/* ── Hospital Revive Filter ── */
html body #hospital-revive-filter-bar { background:${N.bg}; border:1px solid ${N.line}; border-radius:8px; color:${N.soft}; }
html body #hospital-revive-filter-bar .hrf-label { color:${N.muted}; }
html body #hospital-revive-filter-bar .hrf-divider { background:${N.line}; }
html body .hrf-toggle-btn { background:${N.accent}; border:0; border-radius:999px; color:${N.ink}; font-weight:600; }
html body .hrf-toggle-btn.off { background:#1a2f42; color:${N.soft}; }
html body .hrf-toggle-btn { background:rgba(34,197,94,.2); box-shadow:inset 0 0 0 1px rgba(34,197,94,.6); color:#7ee2a0; }
html body .hrf-toggle-btn.off { background:rgba(239,68,68,.15); box-shadow:inset 0 0 0 1px rgba(239,68,68,.55); color:#ff9a9a; }
html body .hrf-status-label input { accent-color:${N.accent}; }
html body .hrf-slider { background:#1a2f42; }
html body .hrf-slider::-webkit-slider-thumb { background:${N.accent}; border-color:${N.accent}; }
html body .hrf-slider::-moz-range-thumb { background:${N.accent}; border-color:${N.accent}; }
html body .hrf-slider-val { color:${N.text}; }

/* ── Faction Family Buttons: navy boxes, button type colours kept ── */
html body #ffb-config, html body .ffb-button-section { background:${N.bg}; border:1px solid ${N.line}; border-radius:8px; }
html body #ffb-config.config-open #ffb-config-header, html body .ffb-button-section.section-open .ffb-section-header { border-bottom-color:${N.line}; }
html body #ffb-config-header, html body .ffb-section-header { background:${N.head}; }
html body #ffb-config-header:hover, html body .ffb-section-header:hover { background:#13283a; }
html body .ffb-header-label { color:${N.accent}; }
html body .ffb-header-arrow, html body .ffb-section-arrow, html body .ffb-section-count { color:${N.muted}; }
html body .ffb-label { color:${N.muted}; }
html body .ffb-row-break { background:${N.line}; }
html body .ffb-btn, html body .ffb-bpr-btn { background:#1a2f42; border-color:transparent; color:${N.soft}; }
html body .ffb-btn:hover, html body .ffb-bpr-btn:hover { background:#21384e; color:${N.text}; }
html body .ffb-btn.active, html body .ffb-bpr-btn.active { background:${N.accent}; border-color:${N.accent}; color:${N.ink}; }
html body .ffb-input, html body .ffb-edit-type { background:${N.row}; border-color:${N.field}; color:${N.text}; }
html body .ffb-input:focus, html body .ffb-edit-type:focus { border-color:${N.accent}; }
html body .ffb-edit-type option { background:${N.row}; color:${N.text}; }
html body .ffb-faction-tag { background:${N.row}; border-color:${N.line}; color:${N.soft}; }
html body #ffb-search-dropdown { background:${N.row}; border-color:${N.field}; }
html body .ffb-suggestion { border-bottom-color:${N.line}; color:${N.soft}; }
html body .ffb-suggestion:hover { background:#1a3550; }
html body #ffb-edit-panel { background:${N.row}; border-top-color:${N.line}; }
html body .ffb-edit-row { background:transparent; }
html body .ffb-edit-row:hover { background:#13283a; }
html body .ffb-edit-move { border-color:${N.field}; color:${N.muted}; }
html body .ffb-toggle { background:#1a2f42; }
html body .ffb-toggle.on { background:${N.accent}; }
html body .ffb-toggle.on { background:rgba(34,197,94,.7); }

/* ── Activity Stats ── */
html body #recruit-stats-panel { background:${N.bg}; border:1px solid ${N.line}; border-radius:8px; color:${N.soft}; }
html body #recruit-stats-panel .rs-header { background:${N.head}; border-bottom:1px solid ${N.line}; color:${N.accent}; }
html body .rs-period-btn { background:#1a2f42; border:0; border-radius:999px; color:${N.soft}; padding:2px 9px; }
html body .rs-period-btn:hover { background:#21384e; color:${N.text}; }
html body .rs-period-btn.active { background:${N.accent}; color:${N.ink}; }
html body .rs-collapse-btn, html body .rs-collapse-btn.collapsed { background:transparent; border:1px solid ${N.field}; color:${N.muted}; border-radius:5px; }
html body .rs-collapse-btn:hover, html body .rs-collapse-btn.collapsed:hover { background:${N.row}; color:${N.text}; }
html body .rs-collapse-btn { border-color:rgba(34,197,94,.5); color:#7ee2a0; }
html body .rs-collapse-btn.collapsed { border-color:rgba(239,68,68,.5); color:#ff9a9a; }
html body #recruit-stats-panel .rs-table thead tr { background:${N.head}; border-bottom:1px solid ${N.line}; }
html body #recruit-stats-panel .rs-table thead th { color:${N.muted}; }
html body #recruit-stats-panel .rs-table tbody tr,
html body #recruit-stats-panel .rs-table tbody tr:nth-child(odd) { background:${N.bg}; border-bottom:1px solid ${N.line}; }
html body #recruit-stats-panel .rs-table tbody tr:nth-child(even) { background:${N.card}; border-bottom:1px solid ${N.line}; }
html body #recruit-stats-panel .rs-table tbody tr:hover { background:#13283a; }
html body #recruit-stats-panel .rs-table td.rs-label, html body #recruit-stats-panel .rs-table td.rs-perday { color:${N.muted}; }
html body #recruit-stats-panel .rs-table td.rs-amount { color:${N.text}; }
html body #recruit-stats-panel .rs-table td.positive { color:#4ade80; }
html body #recruit-stats-panel .rs-table td.negative { color:#f87171; }
html body #recruit-stats-panel .rs-loading { color:${N.muted}; }
html body #recruit-stats-panel .rs-footer { background:${N.head}; border-top:1px solid ${N.line}; color:${N.muted}; }
html body .rs-copy-btn { background:transparent; border:1px solid ${N.field}; border-radius:5px; color:${N.soft}; }
html body .rs-copy-btn:hover { background:${N.row}; color:${N.text}; }

/* ── Faction War Pay (its pop-ups carry inline styles, hence !important) ── */
html body .fm-navy { background:${N.bg} !important; border:1px solid ${N.line} !important; border-radius:10px !important; color:${N.soft} !important;
  font-family:Inter, system-ui, -apple-system, "Segoe UI", sans-serif; }
html body .fm-navy h3 { color:${N.text} !important; }
html body .fm-navy .fm-navy-head { background:${N.head} !important; border-bottom:1px solid ${N.line} !important; }
html body .fm-navy table { color:${N.soft} !important; }
html body .fm-navy thead tr { background:${N.head} !important; }
html body .fm-navy th { border-bottom:1px solid ${N.line} !important; color:${N.muted} !important; }
html body .fm-navy td { border-bottom-color:${N.line} !important; }
html body .fm-navy textarea, html body .fm-navy input[type=text] {
  background:${N.row} !important; border:1px solid ${N.field} !important; border-radius:6px !important; color:${N.text} !important; }
html body .fm-navy .torn-btn { background:transparent !important; background-image:none !important; border:1px solid ${N.field} !important;
  border-radius:6px !important; color:${N.soft} !important; text-shadow:none !important; box-shadow:none !important; height:auto !important;
  min-height:0 !important; line-height:1.2 !important; padding:7px 14px !important; font:600 12px Inter, system-ui, -apple-system, "Segoe UI", sans-serif !important;
  text-transform:none !important; letter-spacing:normal !important; }
html body .fm-navy .torn-btn:disabled { opacity:.45 !important; cursor:default !important; }
html body .fm-navy .torn-btn:hover:not(:disabled) { border-color:${N.accent} !important; color:${N.text} !important; }
html body .fm-navy .torn-btn.ctaButton___waMIZ, html body .fm-navy .torn-btn.fm-primary { background:${N.accent} !important; border-color:${N.accent} !important; color:${N.ink} !important; font-weight:700 !important; }
html body .fm-navy tbody tr { background:transparent !important; }
html body .fm-navy tbody tr:hover { background:#13283a !important; }
html body .fm-navy .fm-drop { background:${N.row} !important; border:2px dashed ${N.field} !important; border-radius:8px !important; }
html body .fm-navy .fm-drop.fm-drag { background:rgba(34,197,94,.1) !important; border-color:#22c55e !important; }
html body .fm-navy tbody tr.fm-err { background:rgba(239,68,68,.12) !important; }
html body .fm-navy p { color:${N.muted} !important; }
html body .torn-btn.fm-pay-btn { background:${N.accent} !important; background-image:none !important; border:1px solid ${N.accent} !important;
  border-radius:6px !important; color:${N.ink} !important; text-shadow:none !important; box-shadow:none !important;
  height:auto !important; min-height:0 !important; line-height:1.2 !important; padding:9px 14px !important;
  font:700 12px Inter, system-ui, -apple-system, "Segoe UI", sans-serif !important; text-transform:none !important; letter-spacing:normal !important; }
html body .torn-btn.fm-pay-btn:hover:not(:disabled) { filter:brightness(1.1); }
html body .torn-btn.fm-pay-btn:disabled { background:#1a2f42 !important; border-color:${N.field} !important; color:${N.muted} !important; cursor:default !important; }
html body .fm-navy .fm-tabs { background:${N.head} !important; border-bottom:1px solid ${N.line} !important; }
html body .fm-navy .fm-tab { border:0 !important; border-bottom:2px solid transparent !important; border-radius:0 !important; color:${N.muted} !important;
  padding:9px 14px !important; font-size:11px !important; text-transform:uppercase !important; letter-spacing:.08em !important; }
html body .fm-navy .fm-tab:hover { color:${N.text} !important; }
html body .fm-navy .fm-tab.fm-tab-on { border-bottom-color:${N.accent} !important; color:${N.accent} !important; background:transparent !important; }

/* ── Armoury Notes: editor, pop-ups, toasts and bars (row icons untouched) ── */
html body .an-modal-panel { background:${N.bg}; color:${N.text}; border:1px solid ${N.line}; border-radius:10px;
  font-family:Inter, system-ui, -apple-system, "Segoe UI", sans-serif; }
html body .an-modal-title { color:${N.text}; }
html body .an-label, html body .an-council-sub { color:${N.muted}; opacity:1; }
html body .an-input, html body .an-textarea { background:${N.row}; border:1px solid ${N.field}; color:${N.text}; }
html body .an-input:focus, html body .an-textarea:focus { border-color:${N.accent}; outline:none; }
html body .an-owner-dropdown { background:${N.row}; border-color:${N.field}; }
html body .an-owner-item { border-bottom-color:${N.line}; }
html body .an-owner-item:hover { background:#1a3550; }
html body .an-btn { background:transparent; border:1px solid ${N.field}; color:${N.soft}; border-radius:6px; }
html body .an-btn:hover { background:${N.row}; border-color:${N.accent}; color:${N.text}; }
html body .an-btn-primary { background:${N.accent}; border-color:${N.accent}; color:${N.ink}; font-weight:700; }
html body .an-btn-primary:hover { background:${N.accent}; filter:brightness(1.1); color:${N.ink}; }
html body .an-btn-danger { background:transparent; border-color:rgba(255,154,154,.5); color:#ff9a9a; }
html body .an-btn-danger:hover { background:#3a1418; color:#ff9a9a; }
html body .an-council-section-title { border-bottom-color:${N.line}; }
html body .an-readonly-banner { background:${N.row}; border-color:${N.line}; color:${N.soft}; }
html body .an-trade-filter-bar { background:${N.bg}; border-bottom:1px solid ${N.line}; }
html body .an-trade-filter { color:${N.soft}; }
html body .an-toast { background:${N.bg}; border-color:${N.line}; color:${N.text}; }
html body .an-toast.an-toast-error { border-color:rgba(239,68,68,.7); }
html body .an-toast.an-toast-info { border-color:rgba(0,191,255,.6); }
html body .an-cat-pick { background:${N.row}; border-color:${N.field}; }

/* ── Item Price Sorter: stale-prices banner only ── */
html body .dss-price-stale-banner { background:${N.bg}; border:1px solid #5a3a1a; border-radius:8px; color:#f5c56b; }
html body .dss-price-stale-banner .dss-psb-close { color:${N.muted}; }
`;

export { MODULE_THEME_CSS };
