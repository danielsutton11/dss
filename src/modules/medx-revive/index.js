import { IS_PDA } from '../../core/constants.js';
import { registerModule } from '../../core/registry.js';
import { gmRequest, hasGmRequest } from '../../core/request.js';
import { Storage } from '../../core/storage.js';
import { UI } from '../../core/ui.js';
import guide from './guide.html?raw';

// ════════════════════════════════════════════════════════════════════════
// Med X Revive
// ════════════════════════════════════════════════════════════════════════

registerModule('medx-revive', {
name: 'Med X Revive',
version: '1.4.0',
description: 'Request a revive from Med X: a MEDX REVIVE ME button under your life bar, in the top page links and on the attack page (desktop) or a floating button (phone) while you are in hospital, plus a revive link on hospitalised players\' profiles. A status box follows each request until it is done.',
pages: ['https://www.torn.com/'],
guide,
init() {
    // Cloudflare challenge page: do nothing
    if (document.querySelector('.iAmUnderAttack, #cf-bubbles, iframe[src*="challenges.cloudflare"]')) return;

    // PDA cleanup: remove stale elements from a previous page load
    ['medx-btn', 'medx-bar-btn', 'medx-attack-btn', 'medx-toast', 'medx-status'].forEach(id => document.getElementById(id)?.remove());

    const API_URL = 'https://medx.fun/revive/request/';
    const LAYOUT_KEY = 'dss_medx_layout';
    const path = location.pathname;

    // ----- Phone button settings -----
    const PHONE_BOTTOM_OFFSET_PX = 56; // Distance from the bottom of the screen
    const SENT_STATE_MS = 10000;       // How long the button stays locked after a successful request
    const ERROR_STATE_MS = 4000;       // How long an error message stays on the button

    // ----- Button text -----
    const SELF_LABEL = 'MEDX REVIVE ME';       // You, while you're in hospital
    const OTHER_LABEL = 'MEDX Revive Player';  // A hospitalised player's profile
    const LINK_GREEN = '#61be3b';              // Header link colour (same green as NITE)
    const LINK_GREEN_HOVER = '#7fd65a';

    // Own class names (medx-*) so Midnight X's global .revive-icon / .revive-text styles can't recolour these
    const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 20 20"><path fill="none" class="medx-icon" d="M18.737,9.691h-5.462c-0.279,0-0.527,0.174-0.619,0.437l-1.444,4.104L8.984,3.195c-0.059-0.29-0.307-0.506-0.603-0.523C8.09,2.657,7.814,2.838,7.721,3.12L5.568,9.668H1.244c-0.36,0-0.655,0.291-0.655,0.655c0,0.36,0.294,0.655,0.655,0.655h4.8c0.281,0,0.532-0.182,0.621-0.45l1.526-4.645l2.207,10.938c0.059,0.289,0.304,0.502,0.595,0.524c0.016,0,0.031,0,0.046,0c0.276,0,0.524-0.174,0.619-0.437L13.738,11h4.999c0.363,0,0.655-0.294,0.655-0.655C19.392,9.982,19.1,9.691,18.737,9.691z"/></svg>`;

    function el(tag, props = {}, children = []) {
        const e = document.createElement(tag);
        Object.assign(e, props);
        children.forEach(c => e.append(c));
        return e;
    }

    // ── Layout setting (DSS guide page) ──────────────────────────────
    UI.wireGuideField('dss-medx-layout', () => {
        const sel = document.getElementById('dss-medx-layout');
        if (!sel || sel.dataset.wired) return;
        sel.dataset.wired = '1';
        sel.value = GM_getValue(LAYOUT_KEY, 'auto');
        sel.addEventListener('change', () => {
            GM_setValue(LAYOUT_KEY, sel.value);
            const s = document.getElementById('dss-medx-layout-status');
            if (s) s.textContent = '\u2705 Saved \u2014 applies on your next page load';
        });
    });

    // ── Device detection ─────────────────────────────────────────────
    function detectPhone() {
        const override = GM_getValue(LAYOUT_KEY, 'auto');
        if (override === 'phone') return true;
        if (override === 'desktop') return false;

        if (IS_PDA) return true;
        if (navigator.userAgentData && navigator.userAgentData.mobile) return true;
        if (/iPhone|iPod|Windows Phone|Android.*Mobile/i.test(navigator.userAgent)) return true;

        // Covers browsers that request desktop sites but still run on a small touch screen
        const coarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        return !!coarsePointer && Math.min(screen.width, screen.height) < 600;
    }

    const isPhone = detectPhone();

    // ── Styles ───────────────────────────────────────────────────────
    if (isPhone) {
        GM_addStyle(`
                #medx-btn.medx-fab {
                    position: fixed;
                    right: 16px;
                    bottom: calc(${PHONE_BOTTOM_OFFSET_PX}px + env(safe-area-inset-bottom, 0px));
                    z-index: 99999;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 2px;
                    width: 52px;
                    height: 52px;
                    padding: 0;
                    border: 0;
                    border-radius: 50%;
                    background: #c62828;
                    box-shadow: 0 3px 10px rgba(0, 0, 0, .45);
                    touch-action: manipulation;
                    -webkit-tap-highlight-color: transparent;
                }
                #medx-btn.medx-fab:active { transform: scale(.96); }
                #medx-btn.medx-fab svg { width: 22px; height: 22px; flex: none; }
                #medx-btn.medx-fab span { color: #fff; font: 700 9px/1 Arial, sans-serif; letter-spacing: .3px; }
                #medx-btn.medx-fab .medx-icon { fill: #fff !important; }
                #medx-btn.medx-fab[data-state="sending"] { background: #616161; }
                #medx-btn.medx-fab[data-state="sent"] { background: #2e7d32; }
                #medx-btn.medx-fab[data-state="error"] { background: #8e1b1b; }

            `);
    } else {
        GM_addStyle(`
                /* Full-width button on its own line, directly under the life bar */
                #medx-bar-btn {
                    all: unset;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 4px;
                    box-sizing: border-box;
                    width: 100%;
                    height: 16px;
                    margin: 4px 0 6px;
                    border-radius: 8px;
                    background: #c62828;
                    color: #fff;
                    font: 700 9px/16px Arial, sans-serif;
                    letter-spacing: .3px;
                    white-space: nowrap;
                    cursor: pointer;
                }
                #medx-bar-btn:hover { background: #e53935; }
                #medx-bar-btn:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
                #medx-bar-btn svg { width: 10px; height: 10px; flex: none; }
                #medx-bar-btn .medx-icon { fill: #fff !important; }
                #medx-bar-btn[data-state="sending"] { background: #616161; cursor: default; }
                #medx-bar-btn[data-state="sent"] { background: #2e7d32; cursor: default; }
                #medx-bar-btn[data-state="error"] { background: #8e1b1b; cursor: default; }

                /* Attack page: button under "You cannot attack while in hospital" */
                #medx-attack-btn {
                    all: unset;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                    box-sizing: border-box;
                    height: 28px;
                    margin-top: 10px;
                    padding: 0 16px;
                    border: 1px solid rgba(255, 255, 255, .6);
                    border-radius: 4px;
                    background: #c62828;
                    box-shadow: 0 2px 6px rgba(0, 0, 0, .35);
                    color: #fff;
                    font: 700 11px/28px Arial, sans-serif;
                    letter-spacing: .4px;
                    white-space: nowrap;
                    cursor: pointer;
                    pointer-events: auto;
                }
                #medx-attack-btn:hover { background: #e53935; }
                #medx-attack-btn:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
                #medx-attack-btn svg { width: 13px; height: 13px; flex: none; }
                #medx-attack-btn .medx-icon { fill: #fff !important; }
                #medx-attack-btn[data-state="sending"] { background: #616161; cursor: default; }
                #medx-attack-btn[data-state="sent"] { background: #2e7d32; cursor: default; }
                #medx-attack-btn[data-state="error"] { background: #8e1b1b; cursor: default; }

                #medx-btn.custom-revive .medx-text { color: ${LINK_GREEN} !important; }
                #medx-btn.custom-revive .medx-icon { fill: ${LINK_GREEN} !important; }
                #medx-btn.custom-revive:hover .medx-text { color: ${LINK_GREEN_HOVER} !important; }
                #medx-btn.custom-revive:hover .medx-icon { fill: ${LINK_GREEN_HOVER} !important; }

                /* Short name next to the icon, only when Torn hides the link text (e.g. Torn PDA) */
                #medx-btn .medx-tag { display: none !important; }
                #medx-btn.medx-tagged { width: auto !important; overflow: visible !important; white-space: nowrap; }
                #medx-btn.medx-tagged .medx-tag {
                    display: inline-block !important;
                    margin-left: 3px;
                    vertical-align: middle;
                    font: 700 8px/1 Arial, sans-serif;
                    color: ${LINK_GREEN};
                    pointer-events: none;
                }
            `);
    }

    // ── Messages ─────────────────────────────────────────────────────
    let toastTimer;

    function showToast(message) {
        document.getElementById('medx-toast')?.remove();
        clearTimeout(toastTimer);
        const toast = el('div', { id: 'medx-toast', className: isPhone ? '' : 'medx-toast-desktop', textContent: message });
        toast.setAttribute('role', 'status');
        document.body.append(toast);
        toastTimer = setTimeout(() => toast.remove(), 4000);
    }

    // Phone only: desktop shows the result on the button itself, no pop-ups
    function notify(message) {
        if (isPhone) showToast(message);
    }

    // ── Torn data ────────────────────────────────────────────────────
    function getSessionData() {
        let session = null;
        const key = Object.keys(sessionStorage).find(k => /sidebarData\d+/.test(k));
        if (key) {
            try {
                const data = JSON.parse(sessionStorage.getItem(key));
                session = { userID: data.user.userID, userName: data.user.name, hospital: data.statusIcons?.icons?.hospital };
            } catch (_) {
                session = null;
            }
        }

        // Pages without the sidebar (e.g. the attack page) still have the player in #torn-user
        if (!session) {
            try {
                const user = JSON.parse(document.getElementById('torn-user')?.value || 'null');
                if (user?.id) session = { userID: user.id, userName: user.playername, hospital: null };
            } catch (_) {
                session = null;
            }
        }

        // Torn marks the whole page while you're in hospital
        if (session && !session.hospital && document.body?.dataset.layout === 'hospital') session.hospital = true;
        return session;
    }

    function isProfileInHospital() {
        const desc = document.querySelector('.main-desc');
        return !!desc && desc.textContent.toLowerCase().includes('hospital');
    }

    function getProfilePlayerId() {
        const params = new URLSearchParams(location.search);
        return params.get('XID') || params.get('playerID') || params.get('playerId');
    }

    // ── Sending requests ─────────────────────────────────────────────
    function httpPost(url, body) {
        const headers = { 'Content-Type': 'application/json' };

        if (hasGmRequest()) {
            return new Promise((resolve, reject) => {
                gmRequest({
                    method: 'POST', url, headers, data: body, timeout: 15000,
                    onload: resolve,
                    onerror: reject,
                    ontimeout: () => reject(new Error('timeout'))
                });
            });
        }
        if (typeof window.flutter_inappwebview !== 'undefined') {
            return window.flutter_inappwebview.callHandler('PDA_httpPost', url, headers, body);
        }
        return Promise.reject(new Error('No cross-site request method available'));
    }

    function httpGet(url) {
        if (hasGmRequest()) {
            return new Promise((resolve, reject) => {
                gmRequest({
                    method: 'GET', url, timeout: 15000,
                    onload: resolve,
                    onerror: reject,
                    ontimeout: () => reject(new Error('timeout'))
                });
            });
        }
        if (typeof window.flutter_inappwebview !== 'undefined') {
            return window.flutter_inappwebview.callHandler('PDA_httpGet', url, {});
        }
        return Promise.reject(new Error('No cross-site request method available'));
    }

    function parseJson(text) {
        try {
            return JSON.parse(text || 'null');
        } catch (_) {
            return null;
        }
    }

    // Resolves to { ok, short, long }: short is shown on desktop buttons, long in the phone toast and tooltip
    async function submitRequest(playerId) {
        // Same key as every other DSS module; DSS has already validated it with Torn
        const apiKey = (Storage.getSettings().apiKey || '').trim();
        const session = getSessionData();

        const fail = (short, long) => { notify(long); return { ok: false, short, long }; };

        if (!apiKey) return fail('NO API KEY', 'No API key set. Add your Torn API key on the DSS Setup page.');
        if (!session) return fail('RELOAD THE PAGE', 'Could not read your Torn session. Reload the page and try again.');

        const payload = {
            vendor: 'MedX',
            tornid: parseInt(playerId, 10),
            username: session.userName,
            requestorid: parseInt(session.userID, 10),
            source: 'userscript',
            type: 'revive'
        };

        try {
            const res = await httpPost(API_URL + encodeURIComponent(apiKey), JSON.stringify(payload));
            const status = Number(res?.status) || 0;
            const data = parseJson(res?.responseText);

            if (status === 200) {
                // The status box follows the request from now on; older Med X servers don't send a token
                if (data && data.token) trackRequest(data.token, data.request);
                else notify('Revive request sent to Med X');
                return { ok: true, short: 'REQUEST SENT', long: 'Revive request sent to Med X' };
            }
            console.warn('[DSS Med X] request failed:', status, res?.responseText);
            // Med X's own reason when it sends one (phone toast and tooltip); the short label stays on desktop buttons
            if (data && data.error) {
                const reason = data.summary ? `${data.error}: ${data.summary}` : String(data.error);
                const short = status === 401 ? 'API KEY REJECTED' : status === 403 ? 'BANNED FROM MED X' : status === 400 ? 'BAD REQUEST' : `FAILED (${status || '?'})`;
                return fail(short, reason);
            }
            if (status === 400) return fail('BAD REQUEST', 'Bad request: missing Torn ID or invalid data');
            if (status === 401) return fail('API KEY REJECTED', 'Med X rejected your API key. Check it on the DSS Setup page.');
            if (status === 403) return fail('BANNED FROM MED X', 'Forbidden: you are banned from the Med X service');
            return fail(`FAILED (${status || '?'})`, `Request failed (status ${status || 'unknown'})`);
        } catch (err) {
            console.error('[DSS Med X] network error:', err);
            return fail('NETWORK ERROR', 'Request failed (network error). Try again.');
        }
    }

    // ── Desktop: Revive link in Torn's top page links (profiles) ─────
    function addDesktopButton(playerId, label) {
        const target = document.querySelector('#top-page-links-list');
        if (!target) return;

        const btn = el('a', {
            id: 'medx-btn',
            className: 'custom-revive t-clear h c-pointer m-icon line-h24 right last',
            href: '#medx-revive',
            innerHTML: `<span class="icon-wrap svg-icon-wrap"><span class="link-icon-svg">${icon}</span></span><span class="medx-text">${label}</span><span class="medx-tag">MEDX</span>`
        });
        btn.dataset.playerId = String(playerId);
        if (document.body.classList.contains('dark-mode')) btn.classList.add('custom-dark-mode');

        const text = btn.querySelector('.medx-text');
        let sending = false;
        let resetTimer;
        btn.addEventListener('click', async e => {
            e.preventDefault();
            if (sending) return;
            sending = true;
            clearTimeout(resetTimer);
            text.textContent = 'Sending\u2026';
            const result = await submitRequest(playerId);
            text.textContent = result.ok ? 'Request sent' : result.short;
            btn.title = result.long;
            resetTimer = setTimeout(() => {
                text.textContent = label;
                btn.title = '';
                sending = false;
            }, result.ok ? SENT_STATE_MS : ERROR_STATE_MS);
        });

        placeHeaderButton(btn, target);
    }

    // Inside Torn's link list (same as Midnight X), directly left of NITE when it's there.
    // Midnight X appends after the list's last item, so if Med X goes in first NITE still lands to its right.
    function placeHeaderButton(btn, list) {
        const nite = list.querySelector('#custom-btn');
        if (nite) {
            if (btn.nextElementSibling !== nite) nite.insertAdjacentElement('beforebegin', btn);
        } else if (btn.parentElement !== list) {
            list.appendChild(btn);
        }
    }

    // ── One press sends, then the button locks briefly ───────────────
    function addSendFlow(btn, playerId, text) {
        const label = el('span');
        btn.append(label);

        let resetTimer;

        function setState(state) {
            clearTimeout(resetTimer);
            btn.dataset.state = state;
            label.textContent = text[state] || '';
            btn.title = text.titles?.[state] || '';
        }

        const reset = () => setState('idle');

        btn.addEventListener('click', async e => {
            e.preventDefault();
            e.stopPropagation();

            if (btn.dataset.state !== 'idle') return;

            setState('sending');
            const result = await submitRequest(playerId);
            if (result.ok) {
                navigator.vibrate?.([30, 50, 30]);
                setState('sent');
                resetTimer = setTimeout(reset, SENT_STATE_MS);
            } else {
                // Show the reason on the button for a moment, then go back to idle
                btn.dataset.state = 'error';
                label.textContent = text.error ?? result.short;
                btn.title = result.long;
                resetTimer = setTimeout(reset, ERROR_STATE_MS);
            }
        });

        reset();
    }

    // ── Phone: large floating button ─────────────────────────────────
    function addPhoneButton(playerId) {
        const btn = el('button', { id: 'medx-btn', className: 'medx-fab', type: 'button', innerHTML: icon });
        btn.dataset.playerId = String(playerId);
        btn.setAttribute('aria-label', 'Request a Med X revive');
        addSendFlow(btn, playerId, {
            idle: 'MEDX',
            sending: 'MEDX',
            sent: 'SENT',
            error: 'MEDX', // the full reason is shown in the toast
            titles: { idle: 'Request a Med X revive', sending: 'Sending request', sent: 'Revive requested' }
        });
        document.body.append(btn);
    }

    // ── Desktop: full-width button on its own line, directly under the life bar ──
    function findLifeBar() {
        return document.querySelector('[class*="bar___"][class*="life___"][class*="barDesktop___"]');
    }

    function showLifeBarButton(playerId) {
        const bar = findLifeBar();
        let btn = document.getElementById('medx-bar-btn');

        if (!bar) {
            btn?.remove();
            return;
        }

        if (!btn) {
            btn = el('button', { id: 'medx-bar-btn', type: 'button', innerHTML: icon });
            btn.setAttribute('aria-label', 'Request a Med X revive');
            addSendFlow(btn, playerId, {
                idle: SELF_LABEL,
                sending: 'SENDING\u2026',
                sent: 'REQUEST SENT',
                titles: { idle: 'Request a Med X revive', sending: 'Sending request', sent: 'Revive requested' }
            });
        }

        // Torn can rebuild the sidebar, so put the button back right after the bar if it was moved or lost
        if (bar.nextElementSibling !== btn) bar.insertAdjacentElement('afterend', btn);
    }

    function removeLifeBarButton() {
        document.getElementById('medx-bar-btn')?.remove();
    }

    // Hospitalised profile: that player. Anywhere else: you, while you're in hospital.
    function getPhoneTarget(session) {
        if (path.includes('profiles.php') && isProfileInHospital()) {
            const profileId = getProfilePlayerId();
            if (profileId) return profileId;
        }
        return session?.hospital ? session.userID : null;
    }

    function updatePhoneButton(playerId) {
        const btn = document.getElementById('medx-btn');
        if (!playerId) return btn?.remove();
        if (btn && btn.dataset.playerId === String(playerId)) return;

        // Rebuild when the target changes, so a press can't go to the wrong player
        btn?.remove();
        addPhoneButton(playerId);
    }

    function showReviveButton(playerId, label) {
        const btn = document.getElementById('medx-btn');
        const list = document.querySelector('#top-page-links-list');
        if (btn && list && btn.dataset.playerId === String(playerId) && list.contains(btn)) {
            placeHeaderButton(btn, list); // keep it left of NITE if NITE appeared after us
            return;
        }
        // Rebuild when the target changes (so a press can't go to the wrong player) or Torn rebuilt the list
        btn?.remove();
        addDesktopButton(playerId, label);
    }

    // Torn hides the top link text on narrow screens (e.g. Torn PDA), leaving only the icon.
    // When that happens, show the short MEDX tag next to the icon so it can't be confused with NITE.
    function updateHeaderTag() {
        const btn = document.getElementById('medx-btn');
        const text = btn?.querySelector('.medx-text');
        if (!text) return;
        const cs = getComputedStyle(text);
        const hidden = cs.display === 'none' || cs.visibility === 'hidden' || text.getBoundingClientRect().width === 0;
        btn.classList.toggle('medx-tagged', hidden);
    }

    function removeReviveButton() {
        document.getElementById('medx-btn')?.remove();
    }

    // ── Desktop: attack page button under "You cannot attack while in hospital" ──
    function findHospitalAttackMessage() {
        return [...document.querySelectorAll('[class*="dialog___"] [class*="title___"]')]
            .find(title => /while in hospital/i.test(title.textContent));
    }

    function isAttackPage() {
        return path.includes('page.php') && new URLSearchParams(location.search).get('sid') === 'attack';
    }

    function showAttackButton(playerId) {
        const message = findHospitalAttackMessage();
        let btn = document.getElementById('medx-attack-btn');

        if (!message) {
            btn?.remove();
            return;
        }

        if (!btn) {
            btn = el('button', { id: 'medx-attack-btn', type: 'button', innerHTML: icon });
            btn.setAttribute('aria-label', 'Request a Med X revive');
            addSendFlow(btn, playerId, {
                idle: SELF_LABEL,
                sending: 'SENDING\u2026',
                sent: 'REQUEST SENT',
                titles: { idle: 'Request a Med X revive', sending: 'Sending request', sent: 'Revive requested' }
            });
        }

        // Torn re-renders the attack screen, so put the button back if it was moved or lost
        if (message.nextElementSibling !== btn) message.insertAdjacentElement('afterend', btn);
    }

    function removeAttackButton() {
        document.getElementById('medx-attack-btn')?.remove();
    }

    // ── Request status box ───────────────────────────────────────────
    // Med X answers an accepted request with a token. The box asks medx.fun for that request's state
    // (with the token only, never the API key) until it is finished.
    const STATUS_KEY = 'dss_medx_requests';
    const STATUS_URL = 'https://medx.fun/revive/request';
    const MAX_SHOWN = 3;
    const MAX_KEPT = 10;
    const KEEP_FINISHED_MS = 10 * 60 * 1000; // Finished requests disappear after this
    const POLL_MS = 3000;                    // While the Torn tab is visible
    const POLL_HIDDEN_MS = 15000;            // While it is in the background

    const expanded = new Set();
    let showAll = false;
    let pollTimer = null;

    function loadRequests() {
        const list = Storage._get(STATUS_KEY, []);
        const now = Date.now();
        return (Array.isArray(list) ? list : [])
            .filter(entry => entry && entry.token && !(entry.finishedAt && now - entry.finishedAt > KEEP_FINISHED_MS));
    }

    function saveRequests(list) {
        Storage._set(STATUS_KEY, list.slice(0, MAX_KEPT));
    }

    function updateEntry(token, view) {
        const list = loadRequests();
        const entry = list.find(item => item.token === token);
        if (!entry) return;
        entry.view = view;
        if (view && view.open === false && !entry.finishedAt) entry.finishedAt = Date.now();
        saveRequests(list);
    }

    function trackRequest(token, view) {
        const list = loadRequests().filter(entry => entry.token !== token);
        list.unshift({ token, view: view || null, finishedAt: view && view.open === false ? Date.now() : null });
        saveRequests(list);
        renderStatus();
        pollSoon(POLL_MS);
    }

    function dismiss(token) {
        saveRequests(loadRequests().filter(entry => entry.token !== token));
        expanded.delete(token);
        renderStatus();
    }

    async function cancelRequest(token) {
        try {
            const res = await httpPost(`${STATUS_URL}/cancel/${encodeURIComponent(token)}`, '{}');
            const status = Number(res?.status) || 0;
            const data = parseJson(res?.responseText);
            if (status === 200 && data) updateEntry(token, data);
            else if (data && data.request) updateEntry(token, data.request);
            else showMessage(data && data.error ? String(data.error) : `Could not cancel (status ${status || 'unknown'})`);
        } catch (_) {
            showMessage('Could not cancel the request (network error)');
        }
        renderStatus();
    }

    // Cancelling has no button to show the result on, so desktop gets the toast too
    function showMessage(message) {
        showToast(message);
    }

    async function pollRequests() {
        pollTimer = null;
        const open = loadRequests().filter(entry => !entry.finishedAt);
        for (const entry of open) {
            try {
                const res = await httpGet(`${STATUS_URL}/status/${encodeURIComponent(entry.token)}`);
                const status = Number(res?.status) || 0;
                if (status === 200) updateEntry(entry.token, parseJson(res.responseText));
                else if (status === 404) updateEntry(entry.token, { open: false, status: 'CLOSED', summary: 'Request not found', payment: '' });
            } catch (_) {
                // tried again next time
            }
        }
        renderStatus();
        if (loadRequests().some(entry => !entry.finishedAt)) pollSoon(document.hidden ? POLL_HIDDEN_MS : POLL_MS);
    }

    function pollSoon(delay) {
        if (pollTimer) clearTimeout(pollTimer);
        pollTimer = setTimeout(pollRequests, delay);
    }

    GM_addStyle(`
        #medx-toast {
            position: fixed;
            left: 16px;
            right: 16px;
            bottom: calc(${PHONE_BOTTOM_OFFSET_PX + 64}px + env(safe-area-inset-bottom, 0px));
            z-index: 100000;
            padding: 12px 14px;
            border-radius: 8px;
            background: rgba(25, 25, 25, .95);
            color: #fff;
            font: 14px/1.35 Arial, sans-serif;
            text-align: center;
        }
        #medx-toast.medx-toast-desktop { left: auto; right: 16px; bottom: 16px; max-width: 320px; font-size: 12px; }
        #medx-status {
            position: fixed;
            z-index: 99998;
            display: flex;
            flex-direction: column;
            gap: 4px;
            box-sizing: border-box;
            color: #fff;
            font: 12px/1.35 Arial, sans-serif;
            text-align: left;
        }
        #medx-status.medx-desktop { right: 16px; bottom: 16px; width: 260px; }
        #medx-status.medx-phone {
            right: 12px;
            bottom: calc(${PHONE_BOTTOM_OFFSET_PX + 60}px + env(safe-area-inset-bottom, 0px));
            max-width: min(78vw, 300px);
            align-items: flex-end;
        }
        #medx-status .medx-entry {
            box-sizing: border-box;
            max-width: 100%;
            padding: 5px 8px;
            border-left: 3px solid #5865f2;
            border-radius: 6px;
            background: rgba(25, 25, 25, .94);
            box-shadow: 0 2px 6px rgba(0, 0, 0, .4);
        }
        #medx-status.medx-desktop .medx-entry { width: 100%; }
        #medx-status .medx-claimed { border-left-color: #fbc02d; }
        #medx-status .medx-revived { border-left-color: #43a047; }
        #medx-status .medx-cancelled, #medx-status .medx-closed { border-left-color: #757575; }
        #medx-status .medx-head { display: flex; align-items: center; gap: 4px; min-width: 0; white-space: nowrap; }
        #medx-status.medx-phone .medx-head { cursor: pointer; }
        #medx-status .medx-stext { overflow: hidden; text-overflow: ellipsis; }
        #medx-status .medx-who { overflow: hidden; color: #aaa; text-overflow: ellipsis; }
        #medx-status .medx-x {
            all: unset;
            flex: none;
            margin-left: auto;
            padding: 0 2px 0 6px;
            color: #aaa;
            font: 700 14px/1 Arial, sans-serif;
            cursor: pointer;
        }
        #medx-status .medx-details { margin-top: 3px; color: #ddd; white-space: normal; }
        #medx-status .medx-details div { overflow: hidden; text-overflow: ellipsis; }
        #medx-status .medx-details a { color: #8ab4f8; text-decoration: none; }
        #medx-status .medx-actions { display: flex; justify-content: flex-end; margin-top: 4px; }
        #medx-status .medx-cancel {
            all: unset;
            padding: 2px 8px;
            border-radius: 4px;
            background: #c62828;
            color: #fff;
            font: 700 11px/16px Arial, sans-serif;
            cursor: pointer;
        }
        #medx-status .medx-more { all: unset; color: #aaa; font-size: 11px; cursor: pointer; }
    `);

    function timeText(epochSecond) {
        const date = new Date(epochSecond * 1000);
        return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`;
    }

    function profileLink(name, id) {
        if (!id) return document.createTextNode(name || '?');
        return el('a', { href: `https://www.torn.com/profiles.php?XID=${encodeURIComponent(id)}`, textContent: name || String(id) });
    }

    function renderEntry(entry) {
        const view = entry.view || {};
        const open = !entry.finishedAt;
        const state = String(view.status || 'OPEN').toLowerCase().replace(/[^a-z]/g, '');
        const row = el('div', { className: `medx-entry medx-${state}` });

        const head = el('div', { className: 'medx-head' }, [
            el('span', { className: 'medx-stext', textContent: view.summary || '\u23F3 Waiting for a reviver' }),
            el('span', { className: 'medx-who', textContent: view.targetName ? `\u00B7 ${view.targetName}` : '' })
        ]);
        if (!open) {
            const close = el('button', { type: 'button', className: 'medx-x', textContent: '\u00D7' });
            close.setAttribute('aria-label', 'Remove');
            close.addEventListener('click', e => {
                e.stopPropagation();
                dismiss(entry.token);
            });
            head.append(close);
        }
        row.append(head);

        // On a phone only the first line is shown until it is tapped
        if (isPhone) {
            head.addEventListener('click', () => {
                if (expanded.has(entry.token)) expanded.delete(entry.token);
                else expanded.add(entry.token);
                renderStatus();
            });
            if (!expanded.has(entry.token)) return row;
        }

        const details = el('div', { className: 'medx-details' });
        if (view.payment) details.append(el('div', { textContent: `\uD83D\uDCB0 ${view.payment}` }));
        (view.attempts || []).slice(-3).forEach(attempt => {
            details.append(el('div', {}, [
                document.createTextNode(`${attempt.success ? '\u2705' : '\u274C'} ${timeText(attempt.timestamp)} `),
                profileLink(attempt.reviverName, attempt.reviverId),
                document.createTextNode(attempt.chance != null ? ` \u00B7 ${attempt.chance} %` : '')
            ]));
        });
        if (details.childElementCount) row.append(details);

        if (view.canCancel) {
            const cancel = el('button', { type: 'button', className: 'medx-cancel', textContent: 'Cancel' });
            let armed = false;
            cancel.addEventListener('click', e => {
                e.stopPropagation();
                // A second press within 4 seconds cancels, so a slip of the finger doesn't
                if (!armed) {
                    armed = true;
                    cancel.textContent = 'Sure?';
                    setTimeout(() => {
                        armed = false;
                        cancel.textContent = 'Cancel';
                    }, 4000);
                    return;
                }
                cancel.textContent = '\u2026';
                cancelRequest(entry.token);
            });
            row.append(el('div', { className: 'medx-actions' }, [cancel]));
        }
        return row;
    }

    function renderStatus() {
        if (!document.body) return;
        const list = loadRequests();
        let box = document.getElementById('medx-status');
        if (!list.length) {
            box?.remove();
            return;
        }
        if (!box) {
            box = el('div', { id: 'medx-status' });
            box.setAttribute('role', 'status');
            document.body.append(box);
        }
        box.className = isPhone ? 'medx-phone' : 'medx-desktop';
        const shown = showAll ? list : list.slice(0, MAX_SHOWN);
        const rows = shown.map(renderEntry);
        if (list.length > shown.length) {
            const more = el('button', { type: 'button', className: 'medx-more', textContent: `+${list.length - shown.length} more` });
            more.addEventListener('click', () => {
                showAll = true;
                renderStatus();
            });
            rows.push(more);
        }
        box.replaceChildren(...rows);
    }

    renderStatus();
    if (loadRequests().some(entry => !entry.finishedAt)) pollSoon(500);
    const onVisible = () => {
        if (!document.hidden && loadRequests().some(entry => !entry.finishedAt)) pollSoon(0);
    };
    document.addEventListener('visibilitychange', onVisible);
    // Finished requests disappear after a while even without a new state
    const statusTimer = setInterval(renderStatus, 60000);

    // ── Loop ─────────────────────────────────────────────────────────
    function tick() {
        if (!document.body) return;

        const session = getSessionData();

        // Phone: floating button on every page. Desktop: life bar button on every page.
        if (isPhone) {
            updatePhoneButton(getPhoneTarget(session));
            return;
        }

        if (session?.hospital) showLifeBarButton(session.userID);
        else removeLifeBarButton();

        if (isAttackPage()) {
            if (session?.hospital) showAttackButton(session.userID);
            else removeAttackButton();
        }

        // Top page links on every page: a hospitalised profile's player, otherwise you while you're in hospital
        const target = getPhoneTarget(session);
        if (target) {
            showReviveButton(target, String(target) === String(session?.userID) ? SELF_LABEL : OTHER_LABEL);
            updateHeaderTag();
        }
        else removeReviveButton();
    }

    const timer = setInterval(tick, 300);
    window.addEventListener('beforeunload', () => { clearInterval(timer); clearInterval(statusTimer); if (pollTimer) clearTimeout(pollTimer); });
}
});
