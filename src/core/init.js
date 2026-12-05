import { validateApiKey } from './api.js';
import { MODULE_THEME_CSS } from './module-theme.js';
import { Loader } from './loader.js';
import { MODULES } from './registry.js';
import { addSidebarButton, setActiveNav } from './sidebar.js';
import { Storage } from './storage.js';
import { UI } from './ui.js';

// ════════════════════════════════════════════════════════════════════════
// INITIALIZATION
// ════════════════════════════════════════════════════════════════════════

function init() {
    // Navy style for the agreed module panels and pop-ups (scoped to their own IDs/classes).
    if (!document.getElementById('dss-module-theme')) {
        const t = document.createElement('style');
        t.id = 'dss-module-theme';
        t.textContent = MODULE_THEME_CSS;
        (document.head || document.documentElement).appendChild(t);
    }
    // Sidebar button on every page
    addSidebarButton();

    // Settings page handling
    if (window.location.hash.startsWith('#/dss/')) {
        if (!window.location.pathname.includes('/city.php')) {
            window.location.href = 'https://www.torn.com/city.php' + window.location.hash;
        } else {
            setTimeout(() => { UI.render(); setActiveNav(); }, 100);
        }
    }
    window.addEventListener('hashchange', () => {
        if (window.location.hash.startsWith('#/dss/')) {
            if (!window.location.pathname.includes('/city.php')) {
                window.location.href = 'https://www.torn.com/city.php' + window.location.hash;
                return;
            }
            setTimeout(() => { UI.render(); setActiveNav(); }, 100);
        } else {
            UI.clear();
            setActiveNav();
        }
    });

    const s = Storage.getSettings();
    const lastFactionCheck = Number(GM_getValue('dss_faction_checked', 0));
    if (s.apiKeyValid && s.apiKey && Date.now() - lastFactionCheck > 86400000) {
        validateApiKey(s.apiKey).then(r => {
            if (!r.valid) return;
            const cur = Storage.getSettings();
            cur.myFactionId = r.factionId || '';
            Storage.setSettings(cur);
            GM_setValue('dss_faction_checked', Date.now());
        });
    }


    // Boot enabled modules
    Loader.runAll();

    // Server-gated modules: refresh their cached answer in the background. If it
    // changes (e.g. faction newly set up), boot them now and redraw the DSS page.
    for (const mod of Object.values(MODULES)) {
        if (!mod.gate || typeof mod.gate.refresh !== 'function') continue;
        mod.gate.refresh().then((changed) => {
            if (!changed) return;
            Loader.runAll();
            if (window.location.hash.startsWith('#/dss/')) { UI.render(); setActiveNav(); }
        }).catch(() => { /* gate keeps its cached answer */ });
    }
}
export { init };
