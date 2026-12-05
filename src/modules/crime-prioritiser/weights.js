import { gmRequest } from '../../core/request.js';
import { Storage } from '../../core/storage.js';

// ════════════════════════════════════════════════════════════════════════
// tornprobability.com role weights, for the settings screen
// ════════════════════════════════════════════════════════════════════════
//
// Same source and name matching as the crimes page (index.js). A plain GET:
// nothing about the player is sent. Cached for 12h so opening the settings
// doesn't hit tornprobability every time.

const URL = 'https://tornprobability.com:3000/api/GetRoleWeights';
const CACHE_KEY = 'dss_ocp_weights';
const TTL = 12 * 3600 * 1000;

const norm = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
/** "Looter #2" → "looter2", the way tornprobability names roles. */
const roleKey = (label) => norm(String(label || '').replace(/\s*#(\d+)$/, (m, n) => n));

let loading = null;

function fetchWeights() {
    return new Promise((resolve, reject) => {
        let done = false;
        const timer = setTimeout(() => { if (!done) { done = true; reject(new Error('timeout')); } }, 15000);
        gmRequest({
            method: 'GET',
            url: URL,
            timeout: 12000,
            onload: (res) => {
                if (done) return;
                done = true; clearTimeout(timer);
                try {
                    const raw = JSON.parse(res.responseText || '{}');
                    const out = {};
                    for (const [crime, roles] of Object.entries(raw)) {
                        out[norm(crime)] = {};
                        for (const [role, w] of Object.entries(roles || {})) out[norm(crime)][norm(role)] = w;
                    }
                    resolve(out);
                } catch (err) { reject(err); }
            },
            onerror: () => { if (!done) { done = true; clearTimeout(timer); reject(new Error('network')); } },
            ontimeout: () => { if (!done) { done = true; clearTimeout(timer); reject(new Error('timeout')); } },
        });
    });
}

const Weights = {
    /** Cached weights (may be stale or empty); never waits. */
    cached() {
        return (Storage._get(CACHE_KEY, {}) || {}).data || null;
    },

    /** Loads fresh weights if the cache is older than 12h. Resolves to the weights or null. */
    load() {
        const c = Storage._get(CACHE_KEY, {}) || {};
        if (c.data && Date.now() - (c.at || 0) < TTL) return Promise.resolve(c.data);
        if (!loading) {
            loading = fetchWeights()
                .then(data => { Storage._set(CACHE_KEY, { at: Date.now(), data }); return data; })
                .catch(() => c.data || null)
                .finally(() => { loading = null; });
        }
        return loading;
    },

    /** Weight (percent) for a crime's role, or null if tornprobability doesn't list it. */
    get(weights, crimeName, roleLabel) {
        if (!weights) return null;
        const crime = norm(crimeName);
        let roles = weights[crime];
        if (!roles) {
            const k = Object.keys(weights).find(key => key.includes(crime) || crime.includes(key));
            roles = k ? weights[k] : null;
        }
        if (!roles) return null;
        const w = roles[roleKey(roleLabel)];
        return typeof w === 'number' ? w : null;
    },
};

export { Weights };
