import { escHtml, IS_PDA } from '../../core/constants.js';
import { OcService } from './service.js';
import { Weights } from './weights.js';

// ════════════════════════════════════════════════════════════════════════
// Faction OC settings (editors only) — shown inside the module guide page
// ════════════════════════════════════════════════════════════════════════
//
// Compact, single-column layout that works in the DSS guide on desktop and on
// Torn PDA alike. Crimes open in place (accordion) so there's no list/detail
// navigation; rules, editors and the audit log are tight one-line rows.

const RULE_INFO = {
    PAUSED_FIRST: { name: 'Paused crimes first', tie: 'fewest empty slots, then soonest due' },
    PAUSING_WITHIN: { name: 'Pausing within N hours', tie: 'soonest pause first (time left − empty slots × 24h)' },
    RECRUITING: { name: 'Recruiting (no countdown yet)', tie: 'most empty slots first' },
    HIGHEST_DIFFICULTY_MET: { name: 'Highest level where member meets min CPR', tie: 'highest level, then soonest pause' },
    EVERYTHING_ELSE: { name: 'Everything else', tie: 'soonest pause first' },
};
const RULE_ORDER = ['PAUSED_FIRST', 'PAUSING_WITHIN', 'RECRUITING', 'HIGHEST_DIFFICULTY_MET', 'EVERYTHING_ELSE'];

const ACTION_LABELS = {
    CRIME_SAVE: 'Saved crime', RULES_SAVE: 'Saved priority rules', COPY_FROM: 'Copied settings',
    EDITOR_ADD: 'Added editor', EDITOR_REMOVE: 'Removed editor', SHEET_IMPORT: 'Imported from sheet',
    FACTION_CREATE: 'Faction set up', FACTION_UPDATE: 'Faction updated',
};

const STATUS_LABEL = { ok: 'Set', blocked: 'Blocked', none: 'Not set' };

const e = escHtml;

function ago(iso) {
    const t = Date.parse(iso);
    if (!t) return '';
    const s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
}

function when(iso) {
    const d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function clone(x) {
    return JSON.parse(JSON.stringify(x));
}

function injectStyles() {
    if (document.getElementById('dss-ocp-styles')) return;
    const st = document.createElement('style');
    st.id = 'dss-ocp-styles';
    st.textContent = `
.ocp { --bg:#0b1622; --row:#101e2b; --line:#1f3a52; --field:#2a4a66; --text:#e6f1f8; --muted:#8fb3cc; --accent:#00bfff;
  --h:28px; background:var(--bg); color:var(--text); border-radius:8px; padding:12px; font-size:12px; line-height:1.35;
  display:flex; flex-direction:column; gap:10px; }
.ocp.pda { --h:30px; font-size:12px; padding:10px; }
.ocp * { box-sizing:border-box; }
.ocp p { margin:0; }
.ocp button { font:inherit; cursor:pointer; }
.ocp button:disabled { cursor:not-allowed; opacity:.4; }
.ocp a { color:var(--accent); }
.ocp-top { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.ocp-top-info { flex:1; min-width:0; color:var(--muted); }
.ocp-top-info strong { color:var(--text); font-size:13px; }
.ocp-link { border:0; background:transparent; color:var(--accent); padding:0 4px; min-height:var(--h); }
.ocp-tabs { display:flex; border-bottom:1px solid var(--line); overflow-x:auto; }
.ocp-tab { flex-shrink:0; min-height:calc(var(--h) + 4px); padding:0 10px; border:0; border-bottom:2px solid transparent; background:transparent; color:var(--muted); }
.ocp-tab.active { border-bottom-color:var(--accent); color:var(--accent); font-weight:600; }
.ocp-btn { min-height:var(--h); padding:0 10px; border-radius:5px; border:1px solid var(--field); background:transparent; color:#cfe6f5; }
.ocp-btn:hover:not(:disabled) { border-color:var(--accent); }
.ocp-btn-primary { background:var(--accent); border-color:var(--accent); color:#04121c; font-weight:700; }
.ocp-btn-danger { color:#ff9a9a; }
.ocp-in { background:var(--row); border:1px solid var(--field); border-radius:5px; color:var(--text); font:inherit; min-height:var(--h); padding:0 7px; }
.ocp input[type=number] { -moz-appearance:textfield; appearance:textfield; }
.ocp input[type=number]::-webkit-outer-spin-button, .ocp input[type=number]::-webkit-inner-spin-button { -webkit-appearance:none; margin:0; }
.ocp input[type=checkbox] { width:16px; height:16px; accent-color:var(--accent); margin:0; cursor:pointer; }
.ocp.pda input[type=checkbox] { width:18px; height:18px; }
.ocp.pda .ocp-in { font-size:12px; padding:0 6px; }
.ocp.pda .ocp-grid { grid-template-columns:minmax(0,1fr) 76px 50px 30px; column-gap:8px; }
.ocp.pda .ocp-wbar { width:30px; }
.ocp.pda .ocp-upd { display:none; }
.ocp.pda .ocp-rule { gap:6px; padding:5px 6px; }
.ocp.pda .ocp-ico { width:28px; height:28px; }
.ocp.pda .ocp-tab { padding:0 8px; }
.ocp.pda .ocp-toolbar select { max-width:30%; }
.ocp-toolbar { display:flex; gap:6px; }
.ocp-toolbar .ocp-search { flex:1; min-width:0; }
.ocp-list { display:flex; flex-direction:column; border:1px solid var(--line); border-radius:6px; overflow:hidden; }
.ocp-level { padding:5px 10px; background:#0f1c28; color:#6fb8d8; font-size:10px; font-weight:700; letter-spacing:1.2px; text-transform:uppercase; border-top:1px solid var(--line); }
.ocp-level:first-child { border-top:0; }
.ocp-crime { display:flex; align-items:center; gap:8px; width:100%; min-height:calc(var(--h) + 4px); padding:0 10px; border:0; border-top:1px solid var(--line); background:transparent; color:var(--text); text-align:left; }
.ocp-crime:hover { background:#13283a; }
.ocp-crime.open { background:#1a3550; }
.ocp-caret { width:10px; color:var(--muted); flex-shrink:0; }
.ocp-crime-name { flex:1; min-width:0; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.ocp-crime-meta { color:var(--muted); font-size:11px; flex-shrink:0; }
.ocp-pill { font-size:10px; font-weight:700; border-radius:999px; padding:1px 7px; flex-shrink:0; }
.ocp-pill-ok { background:#0f3a2a; color:#7fe0b0; }
.ocp-pill-blocked { background:#3a1418; color:#ff9a9a; }
.ocp-pill-none { background:#3a2a0a; color:#f5c56b; }
.ocp-edit { background:#0d1a26; border-top:1px solid var(--line); padding:8px 10px 10px 28px; display:flex; flex-direction:column; gap:6px; }
.ocp.pda .ocp-edit { padding-left:10px; }
.ocp-check { display:flex; align-items:center; gap:7px; cursor:pointer; min-height:var(--h); }
.ocp-grid { display:grid; grid-template-columns:minmax(0,1fr) 110px 60px 36px; column-gap:12px; align-items:center; }
.ocp-grid > div { display:contents; }
.ocp-grid-hd span { font-size:10px; color:var(--muted); text-transform:uppercase; letter-spacing:.8px; padding-bottom:2px; }
.ocp-grid .ocp-in { width:100%; text-align:center; }
.ocp-grid .ocp-r { min-height:calc(var(--h) + 2px); display:flex; align-items:center; }
.ocp-slot { color:var(--muted); font-size:11px; }
.ocp-role-name { gap:4px 6px; flex-wrap:wrap; }
.ocp-wcell { gap:7px; }
.ocp-wbar { flex:1; height:6px; border-radius:3px; background:#16293a; overflow:hidden; }
.ocp-wbar i { display:block; height:100%; border-radius:3px; background:linear-gradient(90deg,#0a8fc0,#00bfff); }
.ocp-wpct { width:38px; text-align:right; font-size:11px; color:#cfe6f5; font-variant-numeric:tabular-nums; }
.ocp-wnone { color:var(--muted); }
.ocp-paidcell { justify-content:center; }
.ocp-grid > div:not(.ocp-grid-hd) > .ocp-r { border-top:1px solid rgba(31,58,82,.55); }
.ocp-tag { font-size:9px; font-weight:700; letter-spacing:.6px; color:#1a1205; background:#f0a040; border-radius:3px; padding:0 4px; }
.ocp-bar { display:flex; align-items:center; gap:6px; justify-content:flex-end; margin-top:2px; }
.ocp-bar-note { flex:1; color:var(--muted); font-size:11px; }
.ocp-bar-note.dirty { color:#f5c56b; }
.ocp-note { color:var(--muted); font-size:11px; line-height:1.45; }
.ocp-rules { display:flex; flex-direction:column; border:1px solid var(--line); border-radius:6px; overflow:hidden; }
.ocp-rule { display:flex; align-items:center; gap:8px; padding:6px 8px; border-top:1px solid var(--line); min-height:calc(var(--h) + 12px); }
.ocp-rule:first-child { border-top:0; }
.ocp-rule-n { width:20px; height:20px; border-radius:999px; background:var(--accent); color:#04121c; font-weight:700; font-size:11px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
.ocp-rule-main { flex:1; min-width:0; }
.ocp-rule-name { font-weight:600; display:flex; align-items:center; gap:5px; flex-wrap:wrap; }
.ocp-rule-name .ocp-in { width:52px; text-align:center; min-height:24px; }
.ocp-rule-tie { color:var(--muted); font-size:11px; }
.ocp-ico { width:var(--h); height:var(--h); border-radius:5px; border:1px solid var(--field); background:transparent; color:#cfe6f5; flex-shrink:0; padding:0; }
.ocp-ico:hover:not(:disabled) { border-color:var(--accent); }
.ocp-row { display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
.ocp-row .ocp-grow { flex:1; min-width:0; }
.ocp-item { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 10px; border-top:1px solid var(--line); }
.ocp-item:first-child { border-top:0; }
.ocp-box { border:1px solid var(--line); border-radius:6px; overflow:hidden; }
.ocp-msg { padding:6px 10px; border-radius:5px; font-size:12px; }
.ocp-msg:empty { display:none; }
.ocp-msg.ok { color:#7fe0b0; background:#0f3a2a; } .ocp-msg.err { color:#ff9a9a; background:#3a1418; }
#dss-ocp-card > summary::-webkit-details-marker { display:none; }
.ocp-audit-has { cursor:help; }
.ocp-audit-has:hover, .ocp-audit-has:focus { background:#13273a; outline:none; }
.ocp-audit-i { display:inline-flex; align-items:center; justify-content:center; width:14px; height:14px; border-radius:50%;
  border:1px solid var(--field); color:var(--muted); font:italic 700 9px Georgia, serif; flex:none; vertical-align:middle; }
#ocp-audit-tip { display:none; position:fixed; z-index:100000; max-width:340px; min-width:200px; padding:8px 10px; border-radius:6px;
  background:#0b1622; border:1px solid #2a4a66; box-shadow:0 8px 24px rgba(0,0,0,.55); color:#e6f1f8;
  font:12px/1.4 Inter, system-ui, -apple-system, "Segoe UI", sans-serif; pointer-events:none; }
#ocp-audit-tip.pda { pointer-events:auto; max-width:calc(100vw - 12px); }
#ocp-audit-tip .ocp-tip-title { font-weight:700; margin-bottom:6px; color:#00bfff; }
#ocp-audit-tip .ocp-tip-line { display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 6px; padding:2px 0; }
#ocp-audit-tip .ocp-tip-what { color:#8fb3cc; min-width:110px; }
#ocp-audit-tip .ocp-tip-val { font-weight:600; }
#ocp-audit-tip .ocp-tip-arrow { color:#8fb3cc; }
#ocp-audit-tip .ocp-tip-head { color:#8fb3cc; font-size:10px; text-transform:uppercase; letter-spacing:.08em; margin:6px 0 2px; }
#ocp-audit-tip .ocp-tip-head:first-child { margin-top:0; }
#ocp-audit-tip .ocp-tip-rule { padding:1px 0; }
#dss-ocp-card:not([open]) > summary { border-bottom:0; }
.ocp-copy { display:flex; gap:6px; align-items:center; flex-wrap:wrap; padding:8px 10px; border:1px solid var(--line); border-radius:6px; background:#0d1a26; }
`;
    document.head.appendChild(st);
}

/** Mounts the settings UI into the guide card, once per render of the guide. Safe to call repeatedly. */
const OPEN_KEY = 'dss_ocp_settings_open';

/** Collapsible card: remembers open/closed between visits. */
function wireCollapse() {
    const card = document.getElementById('dss-ocp-card');
    if (!card || card.dataset.wired) return;
    card.dataset.wired = '1';
    card.open = GM_getValue(OPEN_KEY, '1') === '1';
    const arrow = card.querySelector('.dss-ocp-arrow');
    const sync = () => { if (arrow) arrow.textContent = card.open ? '\u25BE' : '\u25B8'; };
    sync();
    card.addEventListener('toggle', () => {
        GM_setValue(OPEN_KEY, card.open ? '1' : '0');
        sync();
    });
}

function mountSettings() {
    wireCollapse();
    const host = document.getElementById('dss-ocp-admin');
    if (!host || host.dataset.mounted) return;
    host.dataset.mounted = '1';
    injectStyles();

    if (!OcService.allowed()) {
        host.innerHTML = '<p>Your faction isn\'t set up on the Family X OC service.</p>';
        return;
    }
    if (!OcService.isEditor()) {
        host.innerHTML = '<p>Your faction\'s OC editors set the minimum CPR, blocked crimes and priority order. Ask one of them if something looks wrong.</p>';
        // Editor rights may have changed since the cache was filled.
        OcService.reload().then(() => {
            if (OcService.isEditor() && document.body.contains(host)) { delete host.dataset.mounted; mountSettings(); }
        }).catch(() => {});
        return;
    }
    new SettingsUI(host).start();
}

class SettingsUI {
    constructor(host) {
        this.host = host;
        this.tab = 'crimes';
        this.search = '';
        this.level = 'all';
        this.filter = 'all';
        this.open = null;        // crime key being edited
        this.draft = null;
        this.rulesDraft = null;
        this.editorList = null;
        this.auditList = null;
        this.confirm = null;
        this.copyId = '';
        this.factionList = null;
        this.busy = false;
        this.msg = { text: '', kind: '' };
    }

    async start() {
        this.root = document.createElement('div');
        this.root.className = 'ocp' + (IS_PDA ? ' pda' : '');
        this.host.innerHTML = '';
        this.host.appendChild(this.root);
        this.root.addEventListener('click', (ev) => this.onClick(ev));
        this.root.addEventListener('input', (ev) => this.onInput(ev));
        this.root.addEventListener('change', (ev) => this.onChange(ev));
        // Audit log: hover (desktop) or tap (PDA) a change to see its old and new values
        this.root.addEventListener('mouseover', (ev) => {
            if (IS_PDA) return;
            const row = ev.target.closest && ev.target.closest('[data-audit]');
            if (row) this.showAuditTip(row);
        });
        this.root.addEventListener('mouseout', (ev) => {
            if (IS_PDA) return;
            const row = ev.target.closest && ev.target.closest('[data-audit]');
            if (row && !row.contains(ev.relatedTarget)) this.hideAuditTip();
        });
        this.root.addEventListener('focusin', (ev) => {
            const row = ev.target.closest && ev.target.closest('[data-audit]');
            if (row && !IS_PDA) this.showAuditTip(row);
        });
        this.root.addEventListener('focusout', () => { if (!IS_PDA) this.hideAuditTip(); });
        document.addEventListener('click', (ev) => {
            const tip = document.getElementById('ocp-audit-tip');
            const row = ev.target.closest && ev.target.closest('[data-audit]');
            if (row && this.root.contains(row)) {
                if (tip && tip.style.display === 'block' && tip.dataset.row === row.dataset.audit) this.hideAuditTip();
                else this.showAuditTip(row);
            } else if (tip && !tip.contains(ev.target)) this.hideAuditTip();
        });

        // tornprobability role weights, shown next to each role.
        this.weights = Weights.cached();
        Weights.load().then(w => {
            if (!w || w === this.weights) return;
            this.weights = w;
            const list = this.root.querySelector('.ocp-list');
            if (list && this.open) list.innerHTML = this.renderCrimeList();
        });

        // Show the saved copy straight away, then bring it up to date in the background.
        const cached = !!OcService.config() && OcService.catalogue().length > 0;
        if (cached) this.render();
        else this.root.innerHTML = '<p class="ocp-note">Loading your faction\'s settings…</p>';
        try {
            await OcService.reload();
            if (!this.dirtyCrime() && !this.dirtyRules()) {
                if (this.open) this.draft = this.draftFrom(this.open);
                this.render();
            }
        } catch (err) {
            if (cached) {
                this.flash('Couldn\'t reach the OC service (' + err.message + '). Showing your saved copy; saving may fail until it\'s back.', 'err');
            } else {
                this.root.innerHTML = '<p class="ocp-note">Couldn\'t reach the OC service (' + e(err.message) + '). <button type="button" class="ocp-btn" data-act="retry-start">Try again</button></p>';
            }
        }
    }

    // ── data helpers ──
    cfg() { return OcService.config() || { crimes: {}, rules: [] }; }
    crimes() { return OcService.catalogue(); }
    crimeByKey(key) { return this.crimes().find(c => c.key === key) || null; }
    status(key) {
        const s = this.cfg().crimes[key];
        if (!s) return 'none';
        return s.blocked ? 'blocked' : 'ok';
    }

    draftFrom(key) {
        const crime = this.crimeByKey(key);
        const s = this.cfg().crimes[key] || { blocked: false, roles: {} };
        const roles = {};
        (crime ? crime.slots : []).forEach(sl => {
            const r = s.roles[sl.id];
            roles[sl.id] = { minCpr: r && r.minCpr != null ? r.minCpr : null, paid: r ? r.paid !== false : true };
        });
        return { blocked: !!s.blocked, roles };
    }

    dirtyCrime() {
        return !!(this.draft && this.open) && JSON.stringify(this.draft) !== JSON.stringify(this.draftFrom(this.open));
    }

    dirtyRules() {
        return !!this.rulesDraft && JSON.stringify(this.rulesDraft) !== JSON.stringify(this.cfg().rules || []);
    }

    flash(text, kind = 'ok') {
        this.msg = { text, kind };
        const m = this.root && this.root.querySelector('.ocp-msg');
        if (m) { m.textContent = text; m.className = 'ocp-msg ' + kind; }
    }

    // ── rendering ──
    render() {
        const cfg = this.cfg();
        const fetched = (OcService.cache().catalogue || {}).fetchedAt;
        const tabs = [['crimes', 'Crimes'], ['rules', 'Priority rules'], ['editors', 'Editors'], ['audit', 'Audit log']];
        const copyOpen = this.confirm === 'copy-open' || this.confirm === 'copy-confirm';
        this.root.innerHTML = `
            <div class="ocp-top">
                <div class="ocp-top-info"><strong>${e(cfg.name || 'Your faction')}</strong> · ${this.crimes().length} crimes${fetched ? '<span class="ocp-upd"> · list updated ' + e(ago(fetched)) + '</span>' : ''}</div>
                <button type="button" class="ocp-link" data-act="copy-open">${copyOpen ? 'Close copy' : 'Copy from faction'}</button>
                <button type="button" class="ocp-link" data-act="reload">Refresh</button>
            </div>
            ${copyOpen ? this.renderCopy() : ''}
            <div class="ocp-tabs" role="tablist">
                ${tabs.map(([id, label]) => `<button type="button" class="ocp-tab${this.tab === id ? ' active' : ''}" data-tab="${id}">${label}</button>`).join('')}
            </div>
            <div class="ocp-msg ${this.msg.kind}">${e(this.msg.text)}</div>
            <div class="ocp-body">${this.renderTab()}</div>`;
    }

    renderCopy() {
        const confirming = this.confirm === 'copy-confirm';
        if (!this.factionList) {
            if (!this.factionsLoading) this.loadFactions();
            return '<div class="ocp-copy"><span class="ocp-note">Loading factions…</span></div>';
        }
        if (!this.factionList.length) {
            return '<div class="ocp-copy"><span class="ocp-note">No other factions are using the service yet.</span></div>';
        }
        const picked = this.copyId || String(this.factionList[0].factionId);
        return `
            <div class="ocp-copy">
                <span class="ocp-note">Copy blocked crimes, min CPR and paid settings from</span>
                <select class="ocp-in" data-field="copy-id" aria-label="Faction to copy from">
                    ${this.factionList.map(f => `<option value="${e(f.factionId)}"${String(f.factionId) === picked ? ' selected' : ''}>${e(f.name)}</option>`).join('')}
                </select>
                <button type="button" class="ocp-btn ${confirming ? 'ocp-btn-danger' : 'ocp-btn-primary'}" data-act="copy-run">${confirming ? 'Replace all? Click to confirm' : 'Copy'}</button>
            </div>`;
    }

    async loadFactions() {
        this.factionsLoading = true;
        try {
            this.factionList = await OcService.factions();
        } catch (err) {
            this.factionList = [];
            this.flash(err.message, 'err');
        }
        this.factionsLoading = false;
        if (this.confirm === 'copy-open' || this.confirm === 'copy-confirm') this.render();
    }


    renderTab() {
        if (this.tab === 'rules') return this.renderRules();
        if (this.tab === 'editors') return this.renderEditors();
        if (this.tab === 'audit') return this.renderAudit();
        return this.renderCrimes();
    }

    rerenderBody() {
        const body = this.root.querySelector('.ocp-body');
        if (body) body.innerHTML = this.renderTab();
    }

    // Crimes
    filteredCrimes() {
        const q = this.search.trim().toLowerCase();
        return this.crimes()
            .filter(c => this.level === 'all' || String(c.difficulty) === this.level)
            .filter(c => !q || c.name.toLowerCase().includes(q))
            .filter(c => this.filter === 'all' || this.status(c.key) === this.filter)
            .sort((a, b) => a.difficulty - b.difficulty || a.name.localeCompare(b.name));
    }

    renderCrimes() {
        const all = this.crimes();
        const counts = { none: 0, blocked: 0 };
        all.forEach(c => { const s = this.status(c.key); if (counts[s] != null) counts[s]++; });
        const levels = [...new Set(all.map(c => c.difficulty))].sort((a, b) => a - b);
        const opt = (v, label, cur) => `<option value="${v}"${cur === v ? ' selected' : ''}>${label}</option>`;
        return `
            <div style="display:flex;flex-direction:column;gap:8px">
                <div class="ocp-toolbar">
                    <input type="search" class="ocp-in ocp-search" data-field="search" value="${e(this.search)}" placeholder="Search crimes" aria-label="Search crimes">
                    <select class="ocp-in" data-field="level" aria-label="Level">
                        ${opt('all', 'All levels', this.level)}${levels.map(l => opt(String(l), 'Level ' + l, this.level)).join('')}
                    </select>
                    <select class="ocp-in" data-field="filter" aria-label="Status">
                        ${opt('all', 'Any status', this.filter)}${opt('none', 'Not set (' + counts.none + ')', this.filter)}${opt('blocked', 'Blocked (' + counts.blocked + ')', this.filter)}${opt('ok', 'Set', this.filter)}
                    </select>
                </div>
                <div class="ocp-list">${this.renderCrimeList()}</div>
                <div class="ocp-note">Click a crime to edit it. Empty Min CPR = no requirement. Unpaid slots show the UNPAID tag and have no CPR requirement.</div>
            </div>`;
    }

    renderCrimeList() {
        const rows = this.filteredCrimes();
        if (!rows.length) return '<div class="ocp-item ocp-note">No crimes match.</div>';
        let html = '';
        rows.forEach((c, i) => {
            if (i === 0 || rows[i - 1].difficulty !== c.difficulty) html += `<div class="ocp-level">Level ${c.difficulty}</div>`;
            const st = this.status(c.key);
            const isOpen = this.open === c.key;
            html += `
                <button type="button" class="ocp-crime${isOpen ? ' open' : ''}" data-crime="${e(c.key)}" aria-expanded="${isOpen}">
                    <span class="ocp-caret" aria-hidden="true">${isOpen ? '▾' : '▸'}</span>
                    <span class="ocp-crime-name">${e(c.name)}</span>
                    <span class="ocp-crime-meta">${c.slots.length} roles</span>
                    <span class="ocp-pill ocp-pill-${st}">${STATUS_LABEL[st]}</span>
                </button>
                ${isOpen ? this.renderEditor(c) : ''}`;
        });
        return html;
    }

    renderEditor(crime) {
        const d = this.draft;
        // Highest tornprobability weight first; roles without a weight keep slot order at the end.
        const rows = crime.slots.map((sl, i) => ({ sl, i, w: Weights.get(this.weights, crime.name, sl.label) }));
        rows.sort((a, b) => (a.w == null) - (b.w == null) || (b.w ?? 0) - (a.w ?? 0) || a.i - b.i);
        const maxW = Math.max(0, ...rows.map(x => x.w || 0));
        const roles = rows.map(({ sl, w }) => {
            const r = d.roles[sl.id];
            const pct = w == null ? null : Math.max(0, w);
            const bar = pct == null || !maxW ? 0 : Math.max(4, Math.round((pct / maxW) * 100));
            return `<div>
                    <span class="ocp-r ocp-role-name">${e(sl.label)}${r.paid ? '' : '<span class="ocp-tag">UNPAID</span>'}</span>
                    <span class="ocp-r ocp-wcell">${pct == null
                        ? '<span class="ocp-wnone">–</span>'
                        : `<span class="ocp-wbar" aria-hidden="true"><i style="width:${bar}%"></i></span><span class="ocp-wpct">${e(pct.toFixed(1))}%</span>`}</span>
                    <span class="ocp-r"><input type="number" min="0" max="100" class="ocp-in" data-slot-cpr="${e(sl.id)}" value="${r.minCpr == null ? '' : r.minCpr}" placeholder="–" aria-label="Min CPR for ${e(sl.label)}"></span>
                    <span class="ocp-r ocp-paidcell"><input type="checkbox" data-slot-paid="${e(sl.id)}"${r.paid ? ' checked' : ''} aria-label="${e(sl.label)} is paid"></span>
                </div>`;
        }).join('');
        const dirty = this.dirtyCrime();
        const note = dirty ? 'Unsaved changes' : (this.status(crime.key) === 'none' ? 'Not set yet: no restrictions until you save' : (crime.prerequisite ? 'Needs ' + crime.prerequisite + ' first' : ''));
        return `
            <div class="ocp-edit">
                <label class="ocp-check"><input type="checkbox" data-field="blocked"${d.blocked ? ' checked' : ''}><span><strong>Block this crime</strong> <span class="ocp-note">— no role can be joined, sorted last</span></span></label>
                <div class="ocp-grid">
                    <div class="ocp-grid-hd"><span>Role</span><span>Weight</span><span style="text-align:center">Min CPR</span><span style="text-align:center">Paid</span></div>
                    ${roles}
                </div>
                <div class="ocp-bar">
                    <span class="ocp-bar-note${dirty ? ' dirty' : ''}" data-dirty>${e(note)}</span>
                    <button type="button" class="ocp-btn" data-act="crime-discard"${dirty ? '' : ' disabled'}>Discard</button>
                    <button type="button" class="ocp-btn ocp-btn-primary" data-act="crime-save"${this.busy || !dirty ? ' disabled' : ''}>Save</button>
                </div>
            </div>`;
    }

    // Rules
    renderRules() {
        if (!this.rulesDraft) this.rulesDraft = clone(this.cfg().rules || []);
        const rules = this.rulesDraft;
        const used = new Set(rules.map(r => r.type));
        const unused = RULE_ORDER.filter(t => !used.has(t));
        const rows = rules.map((r, i) => {
            const info = RULE_INFO[r.type] || { name: r.type, tie: '' };
            const name = r.type === 'PAUSING_WITHIN'
                ? `Pausing within <input type="number" min="1" max="168" class="ocp-in" data-rule-hours="${i}" value="${e((r.params && r.params.hours) || 24)}" aria-label="Hours"> hours`
                : e(info.name);
            return `
                <div class="ocp-rule">
                    <span class="ocp-rule-n">${i + 1}</span>
                    <span class="ocp-rule-main"><span class="ocp-rule-name">${name}</span><span class="ocp-rule-tie">Then ${e(info.tie)}</span></span>
                    <button type="button" class="ocp-ico" data-rule-up="${i}" aria-label="Move up"${i === 0 ? ' disabled' : ''}>↑</button>
                    <button type="button" class="ocp-ico" data-rule-down="${i}" aria-label="Move down"${i === rules.length - 1 ? ' disabled' : ''}>↓</button>
                    <button type="button" class="ocp-ico ocp-btn-danger" data-rule-del="${i}" aria-label="Remove rule">✕</button>
                </div>`;
        }).join('');
        const dirty = this.dirtyRules();
        return `
            <div style="display:flex;flex-direction:column;gap:8px">
                <div class="ocp-note">The Recruiting list shows crimes matching rule 1 first, then rule 2, and so on. Blocked crimes always go last; with no rules, Torn's order is kept.</div>
                <div class="ocp-rules">${rows || '<div class="ocp-rule ocp-note">No rules: members see Torn\'s normal order.</div>'}</div>
                <div class="ocp-row">
                    ${unused.length ? `
                    <select class="ocp-in ocp-grow" data-field="rule-add" aria-label="Rule to add">
                        ${unused.map(t => `<option value="${t}">${e(RULE_INFO[t].name)}</option>`).join('')}
                    </select>
                    <button type="button" class="ocp-btn" data-act="rule-add">+ Add rule</button>` : '<span class="ocp-note ocp-grow">All rule types are in use.</span>'}
                </div>
                <div class="ocp-bar">
                    <span class="ocp-bar-note${dirty ? ' dirty' : ''}">${dirty ? 'Unsaved changes' : ''}</span>
                    <button type="button" class="ocp-btn" data-act="rules-discard"${dirty ? '' : ' disabled'}>Discard</button>
                    <button type="button" class="ocp-btn ocp-btn-primary" data-act="rules-save"${this.busy || !dirty ? ' disabled' : ''}>Save</button>
                </div>
            </div>`;
    }

    // Editors
    renderEditors() {
        if (!this.editorList) {
            this.loadEditors();
            return '<div class="ocp-note">Loading editors…</div>';
        }
        const me = OcService.cache().playerId;
        const last = this.editorList.length <= 1;
        const rows = this.editorList.map(ed => {
            const confirming = this.confirm === 'remove-' + ed.playerId;
            return `
                <div class="ocp-item">
                    <span><a href="/profiles.php?XID=${e(ed.playerId)}">${e(ed.playerName || 'Player')} [${e(ed.playerId)}]</a>${ed.playerId === me ? ' <span class="ocp-note">(you)</span>' : ''}
                        <span class="ocp-note"> · added ${e(when(ed.addedAt))}</span></span>
                    <button type="button" class="ocp-btn ocp-btn-danger" data-editor-del="${e(ed.playerId)}"${last ? ' disabled' : ''}>${confirming ? 'Confirm' : 'Remove'}</button>
                </div>`;
        }).join('');
        return `
            <div style="display:flex;flex-direction:column;gap:8px">
                <div class="ocp-note">Editors can change crimes, rules and this list for your faction.${last ? ' Add another editor before removing yourself.' : ''}</div>
                <div class="ocp-box">${rows}</div>
                <div class="ocp-row">
                    <input type="number" class="ocp-in ocp-grow" data-field="editor-id" placeholder="Torn player ID, e.g. 1561637" aria-label="Torn player ID">
                    <button type="button" class="ocp-btn ocp-btn-primary" data-act="editor-add">+ Add editor</button>
                </div>
            </div>`;
    }

    // Audit
    renderAudit() {
        if (!this.auditList) {
            this.loadAudit();
            return '<div class="ocp-note">Loading audit log…</div>';
        }
        const rows = this.auditList.map((a, i) => {
            const has = !!this.auditChanges(a);
            return `
            <div class="ocp-item${has ? ' ocp-audit-has' : ''}" style="justify-content:flex-start"${has ? ` data-audit="${i}" tabindex="0"` : ''}>
                <span style="flex:1;min-width:0"><strong>${e(ACTION_LABELS[a.action] || a.action)}</strong>${this.auditSummary(a)}
                    <span class="ocp-note"> · ${e(a.actorName || 'Admin')}, ${e(when(a.at))}</span></span>
                ${has ? '<span class="ocp-audit-i" aria-hidden="true">i</span>' : ''}
            </div>`;
        }).join('');
        return `
            <div style="display:flex;flex-direction:column;gap:8px">
                <div class="ocp-note">Your faction's last 10 changes. ${IS_PDA ? 'Tap' : 'Hover over'} a change marked <span class="ocp-audit-i">i</span> to see the old and new values.</div>
                <div class="ocp-box">${rows || '<div class="ocp-item ocp-note">Nothing logged yet.</div>'}</div>
            </div>`;
    }

    auditSummary(a) {
        const d = a.detail || {};
        if (a.action === 'CRIME_SAVE' && d.crime) return ' — ' + e(d.crime) + (d.after && d.after.blocked ? ' (blocked)' : '');
        if (a.action === 'RULES_SAVE' && Array.isArray(d.after)) return ' — ' + e(d.after.map(r => (RULE_INFO[r.type] || { name: r.type }).name).join(' → ') || 'none');
        if ((a.action === 'EDITOR_ADD' || a.action === 'EDITOR_REMOVE') && d.playerId) return ' — ' + e(d.playerName || '') + ' [' + e(d.playerId) + ']';
        if (a.action === 'COPY_FROM' && d.sourceFactionId) return ' — from faction ' + e(d.sourceFactionId);
        return '';
    }

    // Old → new values for one audit entry, as HTML, or '' when the entry has nothing to compare.
    auditChanges(a) {
        const d = a.detail || {};
        const lines = [];
        const val = v => '<span class="ocp-tip-val">' + e(v) + '</span>';
        const line = (what, from, to) => lines.push('<div class="ocp-tip-line"><span class="ocp-tip-what">' + e(what) + '</span>'
            + val(from) + '<span class="ocp-tip-arrow">→</span>' + val(to) + '</div>');
        if (a.action === 'CRIME_SAVE') {
            const before = d.before || { blocked: false, roles: {} };
            const after = d.after || { blocked: false, roles: {} };
            if (!!before.blocked !== !!after.blocked) line('Blocked', before.blocked ? 'Yes' : 'No', after.blocked ? 'Yes' : 'No');
            const crime = this.crimes().find(c => c.name === d.crime);
            const label = id => { const sl = crime && crime.slots.find(x => x.id === id); return sl ? sl.label : id; };
            const ids = Array.from(new Set(Object.keys(before.roles || {}).concat(Object.keys(after.roles || {}))));
            if (crime) ids.sort((x, y) => crime.slots.findIndex(sl => sl.id === x) - crime.slots.findIndex(sl => sl.id === y));
            const role = (set, id) => (set.roles || {})[id] || {};
            ids.forEach(id => {
                const b = role(before, id), n = role(after, id);
                const bm = b.minCpr == null ? 'none' : b.minCpr + '%', nm = n.minCpr == null ? 'none' : n.minCpr + '%';
                if (bm !== nm) line(label(id) + ' min CPR', bm, nm);
                const bp = b.paid !== false, np = n.paid !== false;
                if (bp !== np) line(label(id), bp ? 'Paid' : 'Unpaid', np ? 'Paid' : 'Unpaid');
            });
            if (!lines.length) return '<div class="ocp-tip-line">Saved with no changes.</div>';
        } else if (a.action === 'RULES_SAVE' && Array.isArray(d.after)) {
            const list = rules => !rules || !rules.length ? '<div class="ocp-tip-rule">None (Torn\'s order)</div>'
                : rules.map((r, i) => '<div class="ocp-tip-rule">' + (i + 1) + '. ' + e((RULE_INFO[r.type] || { name: r.type }).name
                    .replace('N hours', ((r.params && r.params.hours) || 24) + ' hours')) + '</div>').join('');
            lines.push('<div class="ocp-tip-head">Before</div>' + list(d.before) + '<div class="ocp-tip-head">After</div>' + list(d.after));
        } else if (a.action === 'COPY_FROM' && d.sourceFactionId) {
            lines.push('<div class="ocp-tip-line">All crime settings replaced with faction ' + e(d.sourceFactionId) + '\'s. Priority rules were not changed.</div>');
        } else {
            return '';
        }
        return lines.join('');
    }

    showAuditTip(row) {
        const a = this.auditList && this.auditList[+row.dataset.audit];
        if (!a) return;
        let tip = document.getElementById('ocp-audit-tip');
        if (!tip) {
            tip = document.createElement('div');
            tip.id = 'ocp-audit-tip';
            tip.className = IS_PDA ? 'pda' : '';
            document.body.appendChild(tip);
            const hide = () => this.hideAuditTip();
            window.addEventListener('scroll', hide, true);
            window.addEventListener('resize', hide);
        }
        tip.innerHTML = '<div class="ocp-tip-title">' + e(ACTION_LABELS[a.action] || a.action) + (a.detail && a.detail.crime ? ' — ' + e(a.detail.crime) : '') + '</div>' + this.auditChanges(a);
        tip.style.display = 'block';
        tip.dataset.row = row.dataset.audit;
        const r = row.getBoundingClientRect(), t = tip.getBoundingClientRect();
        const left = Math.max(6, Math.min(r.left + 10, window.innerWidth - t.width - 6));
        const top = r.bottom + 4 + t.height > window.innerHeight - 6 ? Math.max(6, r.top - t.height - 4) : r.bottom + 4;
        tip.style.left = left + 'px';
        tip.style.top = top + 'px';
    }

    hideAuditTip() {
        const tip = document.getElementById('ocp-audit-tip');
        if (tip) { tip.style.display = 'none'; delete tip.dataset.row; }
    }

    async loadEditors() {
        try {
            this.editorList = await OcService.editors();
        } catch (err) {
            this.editorList = [];
            this.flash(err.message, 'err');
        }
        if (this.tab === 'editors') this.rerenderBody();
    }

    async loadAudit() {
        try {
            this.auditList = await OcService.audit();
        } catch (err) {
            this.auditList = [];
            this.flash(err.message, 'err');
        }
        if (this.tab === 'audit') this.rerenderBody();
    }

    // ── events ──
    updateCrimeBar() {
        const dirty = this.dirtyCrime();
        const note = this.root.querySelector('[data-dirty]');
        if (note) {
            note.classList.toggle('dirty', dirty);
            note.textContent = dirty ? 'Unsaved changes' : '';
        }
        const save = this.root.querySelector('[data-act="crime-save"]');
        const discard = this.root.querySelector('[data-act="crime-discard"]');
        if (save) save.disabled = this.busy || !dirty;
        if (discard) discard.disabled = !dirty;
    }

    updateRulesBar() {
        const dirty = this.dirtyRules();
        const note = this.root.querySelector('.ocp-bar-note');
        if (note) { note.classList.toggle('dirty', dirty); note.textContent = dirty ? 'Unsaved changes' : ''; }
        const save = this.root.querySelector('[data-act="rules-save"]');
        const discard = this.root.querySelector('[data-act="rules-discard"]');
        if (save) save.disabled = this.busy || !dirty;
        if (discard) discard.disabled = !dirty;
    }

    onInput(ev) {
        const t = ev.target;
        if (t.dataset.field === 'search') {
            this.search = t.value;
            const list = this.root.querySelector('.ocp-list');
            if (list) list.innerHTML = this.renderCrimeList();
            return;
        }
        if (t.dataset.field === 'copy-id' && t.tagName !== 'SELECT') {
            this.copyId = t.value;
            if (this.confirm === 'copy-confirm') {
                this.confirm = 'copy-open';
                const b = this.root.querySelector('[data-act="copy-run"]');
                if (b) { b.textContent = 'Copy'; b.className = 'ocp-btn ocp-btn-primary'; }
            }
            return;
        }
        if (t.dataset.slotCpr && this.draft) {
            const v = t.value.trim();
            const n = parseInt(v, 10);
            this.draft.roles[t.dataset.slotCpr].minCpr = v === '' || isNaN(n) ? null : Math.max(0, Math.min(100, n));
            this.updateCrimeBar();
            return;
        }
        if (t.dataset.ruleHours != null && this.rulesDraft) {
            const n = parseInt(t.value, 10);
            this.rulesDraft[+t.dataset.ruleHours].params = { hours: isNaN(n) ? 24 : n };
            this.updateRulesBar();
        }
    }

    onChange(ev) {
        const t = ev.target;
        if (t.dataset.field === 'level') { this.level = t.value; this.rerenderBody(); return; }
        if (t.dataset.field === 'copy-id') {
            this.copyId = t.value;
            if (this.confirm === 'copy-confirm') { this.confirm = 'copy-open'; this.render(); }
            return;
        }
        if (t.dataset.field === 'filter') { this.filter = t.value; this.rerenderBody(); return; }
        if (t.dataset.field === 'blocked' && this.draft) { this.draft.blocked = t.checked; this.updateCrimeBar(); return; }
        if (t.dataset.slotPaid && this.draft) {
            this.draft.roles[t.dataset.slotPaid].paid = t.checked;
            // Show/hide the UNPAID tag in place without redrawing the list (keeps scroll/focus).
            const name = t.closest('div') && t.closest('div').querySelector('.ocp-role-name');
            if (name) {
                const tag = name.querySelector('.ocp-tag');
                if (t.checked && tag) tag.remove();
                if (!t.checked && !tag) name.insertAdjacentHTML('beforeend', '<span class="ocp-tag">UNPAID</span>');
            }
            this.updateCrimeBar();
        }
    }

    onClick(ev) {
        const b = ev.target.closest('button');
        if (!b || !this.root.contains(b)) return;
        const d = b.dataset;

        if (d.tab) {
            if (this.dirtyCrime() && this.confirm !== 'leave-' + d.tab) {
                this.confirm = 'leave-' + d.tab;
                this.flash('This crime has unsaved changes. Click the tab again to discard them.', 'err');
                return;
            }
            if (this.tab === 'rules' && d.tab !== 'rules' && this.dirtyRules() && this.confirm !== 'leave-' + d.tab) {
                this.confirm = 'leave-' + d.tab;
                this.flash('The rules have unsaved changes. Click the tab again to discard them.', 'err');
                return;
            }
            this.confirm = null;
            this.open = null; this.draft = null;
            if (d.tab !== 'rules') this.rulesDraft = null;
            this.tab = d.tab;
            if (d.tab === 'audit') this.auditList = null;
            this.msg = { text: '', kind: '' };
            this.render();
            return;
        }
        if (d.crime) {
            if (this.open === d.crime) {
                if (this.dirtyCrime() && this.confirm !== 'close-' + d.crime) {
                    this.confirm = 'close-' + d.crime;
                    this.flash('Unsaved changes. Click the crime again to close without saving.', 'err');
                    return;
                }
                this.open = null; this.draft = null;
            } else {
                if (this.dirtyCrime() && this.confirm !== 'switch-' + d.crime) {
                    this.confirm = 'switch-' + d.crime;
                    this.flash('Unsaved changes on the open crime. Click again to discard them.', 'err');
                    return;
                }
                this.open = d.crime;
                this.draft = this.draftFrom(d.crime);
            }
            this.confirm = null;
            this.flash('', '');
            const list = this.root.querySelector('.ocp-list');
            if (list) list.innerHTML = this.renderCrimeList();
            return;
        }
        if (d.ruleUp != null) { this.moveRule(+d.ruleUp, -1); return; }
        if (d.ruleDown != null) { this.moveRule(+d.ruleDown, 1); return; }
        if (d.ruleDel != null) { this.rulesDraft.splice(+d.ruleDel, 1); this.rerenderBody(); return; }
        if (d.editorDel) { this.removeEditor(Number(d.editorDel)); return; }

        switch (d.act) {
            case 'crime-discard':
                if (this.open) {
                    this.draft = this.draftFrom(this.open);
                    const list = this.root.querySelector('.ocp-list');
                    if (list) list.innerHTML = this.renderCrimeList();
                }
                break;
            case 'crime-save': this.saveCrime(); break;
            case 'rule-add': {
                const sel = this.root.querySelector('[data-field="rule-add"]');
                if (!sel) break;
                this.rulesDraft.push(sel.value === 'PAUSING_WITHIN' ? { type: sel.value, params: { hours: 24 } } : { type: sel.value, params: {} });
                this.rerenderBody();
                break;
            }
            case 'rules-discard': this.rulesDraft = clone(this.cfg().rules || []); this.rerenderBody(); break;
            case 'rules-save': this.saveRules(); break;
            case 'editor-add': this.addEditor(); break;
            case 'reload': this.reloadAll(); break;
            case 'retry-start': this.start(); break;
            case 'copy-open': this.confirm = (this.confirm === 'copy-open' || this.confirm === 'copy-confirm') ? null : 'copy-open'; this.render(); break;
            case 'copy-run': this.copyFrom(); break;
        }
    }

    moveRule(i, dir) {
        const j = i + dir;
        if (j < 0 || j >= this.rulesDraft.length) return;
        [this.rulesDraft[i], this.rulesDraft[j]] = [this.rulesDraft[j], this.rulesDraft[i]];
        this.rerenderBody();
    }

    /** Runs a save, keeps the list where it was, and shows the outcome. */
    async run(fn, okText) {
        if (this.busy) return;
        this.busy = true;
        const list = this.root.querySelector('.ocp-list');
        const scroll = window.scrollY;
        try {
            await fn();
            this.msg = { text: typeof okText === 'function' ? okText() : okText, kind: 'ok' };
        } catch (err) {
            if (err.status === 409) {
                await OcService.reload().catch(() => {});
                if (this.open) this.draft = this.draftFrom(this.open);
                this.rulesDraft = null;
                this.msg = { text: 'Someone else saved changes first. The latest settings are loaded; make your change again.', kind: 'err' };
            } else {
                this.msg = { text: err.message || 'Something went wrong', kind: 'err' };
            }
        } finally {
            this.busy = false;
            this.render();
            if (list) window.scrollTo(0, scroll);
        }
    }

    saveCrime() {
        const key = this.open;
        const body = clone(this.draft);
        const name = this.crimeByKey(key)?.name || 'crime';
        return this.run(async () => {
            await OcService.saveCrime(key, body);
            this.draft = this.draftFrom(key);
        }, 'Saved ' + name + '. Members get it within 10 minutes, or on their next page reload.');
    }

    saveRules() {
        const rules = clone(this.rulesDraft).map(r => r.type === 'PAUSING_WITHIN' ? { type: r.type, params: { hours: Number(r.params?.hours) || 24 } } : { type: r.type, params: {} });
        return this.run(async () => {
            await OcService.saveRules(rules);
            this.rulesDraft = clone(this.cfg().rules || []);
        }, 'Priority rules saved.');
    }

    copyFrom() {
        const id = parseInt(this.copyId || (this.factionList && this.factionList[0] && this.factionList[0].factionId), 10);
        if (!id) { this.flash('Pick a faction to copy from.', 'err'); return; }
        const source = (this.factionList || []).find(f => f.factionId === id);
        if (this.confirm !== 'copy-confirm') { this.confirm = 'copy-confirm'; this.render(); return; }
        return this.run(async () => {
            await OcService.copyFrom(id);
            this.confirm = null;
            if (this.open) this.draft = this.draftFrom(this.open);
        }, 'Crime settings copied from ' + (source ? source.name : 'faction ' + id) + '. Your rules were not changed.');
    }

    addEditor() {
        this.lastAdded = null;
        const id = parseInt(this.root.querySelector('[data-field="editor-id"]')?.value, 10);
        if (!id) { this.flash('Enter the Torn player ID to add.', 'err'); return; }
        return this.run(async () => {
            this.editorList = await OcService.addEditor(id);
            const added = this.editorList.find(ed => ed.playerId === id);
            this.lastAdded = added && added.playerName ? added.playerName + ' [' + id + ']' : 'Player ' + id;
        }, () => this.lastAdded + ' added as an editor.');
    }

    removeEditor(id) {
        if (this.confirm !== 'remove-' + id) { this.confirm = 'remove-' + id; this.rerenderBody(); return; }
        this.confirm = null;
        return this.run(async () => { this.editorList = await OcService.removeEditor(id); }, 'Editor removed.');
    }

    reloadAll() {
        return this.run(async () => {
            await OcService.reload();
            if (this.open && !this.dirtyCrime()) this.draft = this.draftFrom(this.open);
            if (!this.dirtyRules()) this.rulesDraft = null;
            this.editorList = null;
            this.auditList = null;
            this.factionList = null;
        }, 'Latest settings loaded.');
    }
}

export { mountSettings };
