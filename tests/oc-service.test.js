import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// GM storage + a fake OC service behind GM.xmlHttpRequest.
let store, calls, server;
globalThis.__DSS_VERSION__ = "test";
globalThis.navigator ??= { userAgent: "node" };
globalThis.window ??= {};
globalThis.GM_getValue = (k, d) => (k in store ? store[k] : d);
globalThis.GM_setValue = (k, v) => { store[k] = v; };

const { OcService } = await import('../src/modules/crime-prioritiser/service.js');

const CATALOGUE = { fetchedAt: '2026-12-05T00:00:00Z', crimes: [
    { key: 'blast from the past', name: 'Blast from the Past', difficulty: 7, slots: [
        { id: 'P1', label: 'Picklock #1' }, { id: 'P6', label: 'Picklock #2' }] },
    { key: 'gone fission', name: 'Gone Fission', difficulty: 9, slots: [{ id: 'P1', label: 'Hijacker' }] },
    { key: 'disorderly conduct', name: 'Disorderly Conduct', difficulty: 2, slots: [{ id: 'P1', label: 'Vandal' }] },
] };
const CONFIG = { factionId: 9357, name: 'Capacity X', version: 34, isEditor: true,
    crimes: {
        'blast from the past': { blocked: false, roles: { P1: { minCpr: 66, paid: true }, P6: { minCpr: null, paid: false } } },
        'gone fission': { blocked: true, roles: { P1: { minCpr: 100, paid: true } } },
    },
    rules: [{ type: 'PAUSED_FIRST', params: {} }] };

function settings(key = 'AAAAAAAAAAAAAAAA') {
    store.dss_settings = JSON.stringify({ apiKey: key, apiKeyValid: true, myFactionId: '9357' });
}

beforeEach(() => {
    store = {};
    calls = [];
    server = {
        session: () => ({ status: 200, body: { enabled: true, token: 'T1', expiresAt: new Date(Date.now() + 12 * 3600e3).toISOString(), playerId: 1561637, factionId: 9357, isEditor: true } }),
        config: (h) => (h['If-None-Match'] === '"34"' ? { status: 304 } : { status: 200, body: CONFIG, etag: '"34"' }),
        catalogue: () => ({ status: 200, body: CATALOGUE, etag: '"1"' }),
    };
    globalThis.GM = { xmlHttpRequest: (o) => {
        const path = o.url.replace(/^https:\/\/[^/]+\/api/, '');
        calls.push({ method: o.method, path, headers: o.headers, data: o.data });
        let r;
        if (path === '/auth/session') r = server.session(JSON.parse(o.data));
        else if (path === '/config') r = server.config(o.headers);
        else if (path === '/catalogue') r = server.catalogue(o.headers);
        else if (server.other) r = server.other(o.method, path, o);
        else r = { status: 404, body: { error: 'not_found' } };
        setTimeout(() => o.onload({ status: r.status, responseText: r.body ? JSON.stringify(r.body) : '', responseHeaders: r.etag ? 'etag: ' + r.etag + '\r\n' : '' }), 0);
    } };
});

test('no API key: hidden, no requests', async () => {
    store.dss_settings = JSON.stringify({ apiKey: '', apiKeyValid: false });
    assert.equal(await OcService.refresh(), false);
    assert.equal(OcService.allowed(), false);
    assert.equal(calls.length, 0);
});

test('faction not set up: hidden and not asked again for 24h', async () => {
    settings();
    server.session = () => ({ status: 200, body: { enabled: false } });
    await OcService.refresh();
    assert.equal(OcService.allowed(), false);
    await OcService.refresh();
    assert.equal(calls.filter(c => c.path === '/auth/session').length, 1);
});

test('set-up faction: signs in, loads config and catalogue, reports the change', async () => {
    settings();
    assert.equal(await OcService.refresh(), true);
    assert.equal(OcService.allowed(), true);
    assert.equal(OcService.isEditor(), true);
    assert.deepEqual(calls.map(c => c.path), ['/auth/session', '/config', '/catalogue']);
    assert.equal(calls[1].headers.Authorization, 'Bearer T1');
    // Fresh cache: a second refresh makes no requests.
    assert.equal(await OcService.refresh(), false);
    assert.equal(calls.length, 3);
});

test('lookup: per-slot min CPR, unpaid, blocked, difficulty and rules', async () => {
    settings();
    await OcService.refresh();
    const L = OcService.buildLookup();
    assert.deepEqual(L.crimes['blast from the past'].slots['picklock #1'], { minCpr: 66, unpaid: false });
    assert.deepEqual(L.crimes['blast from the past'].slots['picklock #2'], { minCpr: null, unpaid: true });
    assert.equal(L.crimes['gone fission'].blocked, true);
    assert.equal(L.crimes['disorderly conduct'], undefined);
    assert.equal(L.difficulty['disorderly conduct'], 2);
    assert.deepEqual(L.rules, [{ type: 'PAUSED_FIRST', params: {} }]);
});

test('changing the API key forces a fresh check', async () => {
    settings();
    await OcService.refresh();
    settings('BBBBBBBBBBBBBBBB');
    assert.equal(OcService.allowed(), false);
    server.session = () => ({ status: 200, body: { enabled: false } });
    await OcService.refresh();
    assert.equal(OcService.allowed(), false);
});

test('expired token: one silent re-sign-in, then retries the call', async () => {
    settings();
    await OcService.refresh();
    let n = 0;
    server.other = (m, p, o) => {
        if (p === '/editors') return o.headers.Authorization === 'Bearer T2' ? { status: 200, body: [{ playerId: 1 }] } : { status: 401, body: { error: 'unauthorized' } };
        return { status: 404 };
    };
    server.session = () => { n++; return { status: 200, body: { enabled: true, token: 'T2', expiresAt: new Date(Date.now() + 3600e3).toISOString(), playerId: 1, factionId: 9357, isEditor: true } }; };
    const list = await OcService.editors();
    assert.deepEqual(list, [{ playerId: 1 }]);
    assert.equal(n, 1);
});

test('save sends If-Match with the config version and surfaces 409', async () => {
    settings();
    await OcService.refresh();
    server.other = (m, p, o) => {
        if (m === 'PUT' && p === '/config/crimes/blast%20from%20the%20past') {
            return o.headers['If-Match'] === '"34"' ? { status: 409, body: { error: 'conflict', message: 'Someone else saved changes.' } } : { status: 500 };
        }
        return { status: 404 };
    };
    await assert.rejects(OcService.saveCrime('blast from the past', { blocked: false, roles: {} }), (e) => e.status === 409);
});

test('faction switched off server-side hides the module', async () => {
    settings();
    await OcService.refresh();
    server.other = () => ({ status: 403, body: { error: 'faction_disabled', message: 'not set up' } });
    await assert.rejects(OcService.editors());
    assert.equal(OcService.allowed(), false);
});

test('PDA quirks: string status codes and dropped connections are retried', async () => {
    settings();
    let tries = 0;
    const real = globalThis.GM.xmlHttpRequest;
    globalThis.GM = { xmlHttpRequest: (o) => {
        if (o.url.endsWith('/auth/session') && tries++ < 2) { setTimeout(() => o.onerror(new Error('handshake')), 0); return; }
        real({ ...o, onload: (r) => o.onload({ ...r, status: String(r.status) }) });
    } };
    await OcService.refresh();
    assert.equal(tries, 3);
    assert.equal(OcService.allowed(), true);
});

test('a request that never answers is given up on instead of hanging', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    settings();
    globalThis.GM = { xmlHttpRequest: () => { /* PDA dropped it: no callback ever */ } };
    const p = OcService.refresh();
    for (let i = 0; i < 10; i++) { t.mock.timers.tick(20000); await Promise.resolve(); await Promise.resolve(); }
    assert.equal(await p, false);
    assert.equal(OcService.allowed(), false);
});
