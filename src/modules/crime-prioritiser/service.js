import { IS_PDA } from '../../core/constants.js';
import { gmRequest } from '../../core/request.js';
import { Storage } from '../../core/storage.js';

// ════════════════════════════════════════════════════════════════════════
// Family X OC Managers service client
// ════════════════════════════════════════════════════════════════════════
//
// The service decides whether the OC Prioritiser runs at all (only factions
// set up on it), and holds each faction's settings: blocked crimes, min CPR,
// paid/unpaid per slot, and the recruiting priority rules.
//
// Everything is cached in GM storage so pages never wait on the service:
//   - "not set up" answers are kept for 24h
//   - config and the crime catalogue are re-checked every 10 minutes
//     (conditional requests, so an unchanged config costs one tiny 304)
// The Torn key is sent once to sign in and swapped for a 12h token.

const BASE = 'https://familyxocmanagers-production.up.railway.app/api';
const CACHE_KEY = 'dss_ocp_service';
const NOT_ENABLED_TTL = 24 * 3600 * 1000;
const CONFIG_TTL = 10 * 60 * 1000;
const TOKEN_MARGIN = 10 * 60 * 1000;

/** Same rules as the server: lower case, accents stripped, spaces collapsed. */
function nameKey(s) {
    return String(s == null ? '' : s).normalize('NFKD').replace(/[̀-ͯ]/g, '')
        .toLowerCase().trim().replace(/\s+/g, ' ');
}

/** Short fingerprint of the API key, so a changed key forces a fresh check. */
function keyTag(key) {
    let h = 5381;
    for (let i = 0; i < key.length; i++) h = ((h << 5) + h + key.charCodeAt(i)) >>> 0;
    return h.toString(36);
}

function load() {
    return Storage._get(CACHE_KEY, {});
}
function save(c) {
    Storage._set(CACHE_KEY, c);
}

function header(headers, name) {
    const m = String(headers || '').match(new RegExp('^' + name + ':\\s*(.+)$', 'im'));
    return m ? m[1].trim() : null;
}

const REQUEST_TIMEOUT = 15000;

function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
}

/**
 * One request. Settles exactly once: Torn PDA can drop a connection without
 * calling any callback, so our own timer rejects it if nothing comes back.
 */
function requestOnce(method, path, { body, token, ifMatch, ifNoneMatch } = {}) {
    return new Promise((resolve, reject) => {
        let done = false;
        const finish = (fn, v) => { if (done) return; done = true; clearTimeout(timer); fn(v); };
        const timer = setTimeout(() => finish(reject, Object.assign(new Error('The OC service took too long to answer'), { network: true })), REQUEST_TIMEOUT + 2000);
        const headers = { 'Accept': 'application/json' };
        if (body !== undefined) headers['Content-Type'] = 'application/json';
        if (token) headers['Authorization'] = 'Bearer ' + token;
        if (ifMatch != null) headers['If-Match'] = '"' + ifMatch + '"';
        // PDA's request bridge doesn't handle 304s reliably: always ask for the full answer there.
        if (ifNoneMatch && !IS_PDA) headers['If-None-Match'] = ifNoneMatch;
        try {
            gmRequest({
                method,
                url: BASE + path,
                headers,
                data: body !== undefined ? JSON.stringify(body) : undefined,
                timeout: REQUEST_TIMEOUT,
                onload: (res) => {
                    const status = Number(res.status || 0);
                    if (!status) { finish(reject, Object.assign(new Error('Could not reach the OC service'), { network: true })); return; }
                    let data = null;
                    try { data = res.responseText ? JSON.parse(res.responseText) : null; } catch (_) { /* non-JSON */ }
                    finish(resolve, { status, data, etag: header(res.responseHeaders, 'etag') });
                },
                onerror: () => finish(reject, Object.assign(new Error('Could not reach the OC service'), { network: true })),
                ontimeout: () => finish(reject, Object.assign(new Error('The OC service took too long to answer'), { network: true })),
            });
        } catch (err) {
            finish(reject, Object.assign(new Error('Could not reach the OC service'), { network: true }));
        }
    });
}

/** Retries connection-level failures (PDA handshake drops); a real HTTP status is an answer. */
async function rawRequest(method, path, opts = {}) {
    const attempts = 3;
    for (let i = 1; ; i++) {
        try {
            return await requestOnce(method, path, opts);
        } catch (err) {
            if (!err.network || i >= attempts) throw err;
            await sleep(400 * i);
        }
    }
}

class ServiceError extends Error {
    constructor(status, code, message) {
        super(message || 'Request failed');
        this.status = status;
        this.code = code;
    }
}

let refreshing = null;

const OcService = {
    nameKey,

    /** Cached answer only: is this player's faction set up on the service? */
    allowed() {
        const s = Storage.getSettings();
        if (!s.apiKey) return false;
        const c = load();
        return c.enabled === true && c.keyTag === keyTag(s.apiKey);
    },

    cache() {
        return load();
    },

    isEditor() {
        return this.allowed() && !!load().isEditor;
    },

    /**
     * Brings the cache up to date (sign-in, config, catalogue) when it's stale.
     * Resolves true if allowed() changed, so callers can re-render. Never throws.
     */
    refresh(force = false) {
        if (!refreshing) {
            const before = this.allowed();
            refreshing = this._refresh(force)
                .catch(() => { /* keep the cache we have */ })
                .then(() => this.allowed() !== before)
                .finally(() => { refreshing = null; });
        }
        return refreshing;
    },

    async _refresh(force) {
        const s = Storage.getSettings();
        if (!s.apiKey || !s.apiKeyValid) {
            const c = load();
            if (c.enabled) save({});
            return;
        }
        let c = load();
        const tag = keyTag(s.apiKey);
        if (c.keyTag !== tag) {
            c = { keyTag: tag };
            save(c);
        }
        const now = Date.now();
        if (!force && c.enabled === false && now - (c.checkedAt || 0) < NOT_ENABLED_TTL) return;

        if (!c.token || (c.tokenExp || 0) - now < TOKEN_MARGIN || c.enabled !== true) {
            await this._signIn(s.apiKey);
            c = load();
            if (c.enabled !== true) return;
        }
        if (force || !c.config || now - (c.configAt || 0) > CONFIG_TTL) {
            await this._fetchConfig();
            await this._fetchCatalogue();
        }
    },

    async _signIn(apiKey) {
        const r = await rawRequest('POST', '/auth/session', { body: { apiKey } });
        const c = load();
        if (r.status === 200 && r.data && r.data.enabled === true) {
            Object.assign(c, {
                enabled: true,
                checkedAt: Date.now(),
                token: r.data.token,
                tokenExp: Date.parse(r.data.expiresAt) || (Date.now() + 3600 * 1000),
                playerId: r.data.playerId,
                factionId: r.data.factionId,
                isEditor: !!r.data.isEditor,
            });
        } else if ((r.status === 200 && r.data && r.data.enabled === false) || r.status === 401) {
            // Not set up, or Torn rejected the key: stay hidden, check again tomorrow.
            Object.assign(c, { enabled: false, checkedAt: Date.now(), token: null, config: null, isEditor: false });
        } else {
            throw new ServiceError(r.status, r.data && r.data.error, r.data && r.data.message);
        }
        save(c);
    },

    /** Authenticated call; signs in again once on 401. Throws ServiceError on failure. */
    async api(method, path, opts = {}) {
        let c = load();
        let r = await rawRequest(method, path, { ...opts, token: c.token });
        if (r.status === 401) {
            await this._signIn(Storage.getSettings().apiKey);
            c = load();
            if (c.enabled !== true) throw new ServiceError(403, 'faction_disabled', 'Your faction is not set up on the OC service');
            r = await rawRequest(method, path, { ...opts, token: c.token });
        }
        if (r.status === 403 && r.data && r.data.error === 'faction_disabled') {
            save({ keyTag: c.keyTag, enabled: false, checkedAt: Date.now() });
        }
        if (r.status >= 400) throw new ServiceError(r.status, r.data && r.data.error, r.data && r.data.message);
        return r;
    },

    async _fetchConfig() {
        const c = load();
        const r = await this.api('GET', '/config', { ifNoneMatch: c.config ? c.configEtag : null });
        const n = load();
        if (r.status === 200 && r.data) {
            n.config = r.data;
            n.configEtag = r.etag;
            n.isEditor = !!r.data.isEditor;
        }
        n.configAt = Date.now();
        save(n);
    },

    async _fetchCatalogue() {
        const c = load();
        const r = await this.api('GET', '/catalogue', { ifNoneMatch: c.catalogue ? c.catalogueEtag : null });
        const n = load();
        if (r.status === 200 && r.data) {
            n.catalogue = r.data;
            n.catalogueEtag = r.etag;
        }
        save(n);
    },

    config() {
        return load().config || null;
    },

    catalogue() {
        const cat = load().catalogue;
        return cat && Array.isArray(cat.crimes) ? cat.crimes : [];
    },

    /**
     * Lookup used on the crimes page: crime name key → { blocked, difficulty, slots: { labelKey → {minCpr, unpaid} } }.
     * Only crimes the faction has configured appear; anything else has no restrictions.
     */
    buildLookup() {
        const out = {};
        const cfg = this.config();
        const cat = this.catalogue();
        const difficulty = {};
        cat.forEach(cr => { difficulty[cr.key] = cr.difficulty; });
        if (!cfg || !cfg.crimes) return { crimes: out, difficulty, rules: [] };
        cat.forEach(cr => {
            const setting = cfg.crimes[cr.key];
            if (!setting) return;
            const slots = {};
            cr.slots.forEach(sl => {
                const role = setting.roles && setting.roles[sl.id];
                if (!role) return;
                slots[nameKey(sl.label)] = { minCpr: role.minCpr == null ? null : role.minCpr, unpaid: role.paid === false };
            });
            out[cr.key] = { blocked: !!setting.blocked, slots };
        });
        return { crimes: out, difficulty, rules: Array.isArray(cfg.rules) ? cfg.rules : [] };
    },

    // ── Editor actions (settings screens) ──
    async saveCrime(crimeKey, body) {
        const r = await this.api('PUT', '/config/crimes/' + encodeURIComponent(crimeKey), { body, ifMatch: this.config()?.version });
        await this._fetchConfig();
        return r.data;
    },
    async saveRules(rules) {
        const r = await this.api('PUT', '/config/rules', { body: rules, ifMatch: this.config()?.version });
        await this._fetchConfig();
        return r.data;
    },
    async copyFrom(factionId) {
        const r = await this.api('POST', '/config/copy-from/' + encodeURIComponent(factionId), { ifMatch: this.config()?.version });
        await this._fetchConfig();
        return r.data;
    },
    async editors() {
        return (await this.api('GET', '/editors')).data || [];
    },
    /** Adds an editor by Torn player ID; the service looks up their name. */
    async addEditor(playerId) {
        return (await this.api('POST', '/editors', { body: { playerId } })).data || [];
    },
    /** Other factions on the service, for "Copy from faction". */
    async factions() {
        return (await this.api('GET', '/factions')).data || [];
    },
    async removeEditor(playerId) {
        return (await this.api('DELETE', '/editors/' + encodeURIComponent(playerId))).data || [];
    },
    /** The faction's 10 most recent changes. */
    async audit() {
        return (await this.api('GET', '/audit?limit=10')).data || [];
    },
    async reload() {
        await this._fetchConfig();
        await this._fetchCatalogue();
    },
};

export { OcService, ServiceError, nameKey };
