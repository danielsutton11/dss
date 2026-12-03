import { MODULES_KEY, SETTINGS_KEY } from './constants.js';

// ════════════════════════════════════════════════════════════════════════
// STORAGE
// ════════════════════════════════════════════════════════════════════════

const Storage = {
    _get(key, fallback) {
        try {
            const v = GM_getValue(key);
            return v !== undefined ? JSON.parse(v) : fallback;
        } catch (_) { return fallback; }
    },
    // Returns true only if the value reads back as written. Torn PDA's GM_setValue
    // silently drops writes when localStorage is full, so callers can't trust it blindly.
    _set(key, val) {
        const s = JSON.stringify(val);
        try { GM_setValue(key, s); } catch (_) { /* */ }
        try { return GM_getValue(key) === s; } catch (_) { return false; }
    },

    getSettings() {
        return this._get(SETTINGS_KEY, {
            apiKey: '',
            apiKeyValid: false,
            myFactionId: '',
            privacyAgreed: false
        });
    },
    setSettings(s) { return this._set(SETTINGS_KEY, s); },

    getModuleStates() { return this._get(MODULES_KEY, {}); },
    setModuleStates(s) { this._set(MODULES_KEY, s); },

    getModuleState(id) {
        const all = this.getModuleStates();
        return all[id] || { enabled: false, settings: {} };
    },
    setModuleState(id, state) {
        const all = this.getModuleStates();
        all[id] = state;
        this.setModuleStates(all);
    }
};
export { Storage };
