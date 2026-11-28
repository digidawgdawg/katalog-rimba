import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../public/assets/rimba.js', import.meta.url), 'utf8');
const source = script.slice(script.indexOf('const payment ='), script.indexOf('const invitationEditor ='));

function mount(responses, currentStatus) {
    const timers = [];
    const state = { requests: 0, redirects: [], reloads: 0 };
    const feedback = { textContent: '' };
    const art = { dataset: { state: currentStatus || 'pending' } };
    const document = {
        hidden: false,
        querySelector(selector) {
            if (selector === '[data-payment-art]') return art;
            if (selector === '[data-payment-status]') {
                return { dataset: { statusUrl: '/orders/transfer/status', dashboardUrl: '/dashboard', currentStatus } };
            }
            return selector === '[data-payment-feedback]' ? feedback : null;
        },
    };
    runInNewContext(source, {
        document,
        window: {
            setTimeout(callback) { timers.push(callback); },
            location: { assign(url) { state.redirects.push(url); }, reload() { state.reloads++; } },
        },
        async fetch(url, options) {
            assert.equal(url, '/orders/transfer/status');
            assert.equal(options.cache, 'no-store');
            const response = responses[Math.min(state.requests++, responses.length - 1)];
            if (response instanceof Error) { throw response; }
            return { ok: true, status: 200, json: async () => response, ...response };
        },
    });
    return { state, feedback, art, document, timers, async tick() { await timers.shift()(); } };
}

test('verified payment opens the configured dashboard and ends polling', async () => {
    const app = mount([{ status: 'paid', redirect_url: '/dashboard' }]);
    await app.tick();
    assert.deepEqual(app.state.redirects, ['/dashboard']);
    assert.equal(app.timers.length, 0);
});

test('pending and preview transfers keep waiting beyond ten minutes without reloading', async () => {
    const app = mount([{ status: 'preview' }, { status: 'pending' }]);
    for (let index = 0; index < 70; index++) { await app.tick(); }
    assert.equal(app.state.requests, 70);
    assert.equal(app.state.reloads, 0);
    assert.equal(app.timers.length, 1);
});

test('network and provider failures retry automatically and recover after settlement', async () => {
    const app = mount([new Error('offline'), { ok: false, status: 503 }, { status: 'paid', redirect_url: '/dashboard' }]);
    await app.tick();
    assert.match(app.feedback.textContent, /mencoba lagi otomatis/);
    await app.tick();
    await app.tick();
    assert.deepEqual(app.state.redirects, ['/dashboard']);
});

test('an inactive demo paid status never opens the dashboard without access confirmation', async () => {
    const app = mount([{ status: 'paid', redirect_url: null }]);
    await app.tick();
    assert.deepEqual(app.state.redirects, []);
    assert.equal(app.timers.length, 1);
});

test('expired sessions stop polling and explain how to resume', async () => {
    const app = mount([{ ok: false, status: 401 }]);
    await app.tick();
    assert.match(app.feedback.textContent, /Masuk kembali/);
    assert.equal(app.timers.length, 0);
});

test('hidden tabs pause requests and resume when visible', async () => {
    const app = mount([{ status: 'pending' }]);
    app.document.hidden = true;
    await app.tick();
    assert.equal(app.state.requests, 0);
    app.document.hidden = false;
    await app.tick();
    assert.equal(app.state.requests, 1);
});

test('terminal payment states reload the payment explanation', async () => {
    for (const status of ['expired', 'failed', 'refunded', 'payment_rejected']) {
        const app = mount([{ status }]);
        await app.tick();
        assert.equal(app.state.reloads, 1);
        assert.equal(app.timers.length, 0);
    }
});

test('manual review keeps the page waiting and displays the admin confirmation message', async () => {
    const app = mount([{ status: 'awaiting_confirmation', redirect_url: null, message: 'Menunggu konfirmasi admin.' }]);
    await app.tick();
    assert.equal(app.feedback.textContent, 'Menunggu konfirmasi admin.');
    assert.equal(app.state.reloads, 0);
    assert.deepEqual(app.state.redirects, []);
    assert.equal(app.art.dataset.state, 'awaiting_confirmation');
});

test('an interrupted status check pauses the visual and only verified settlement shows success', async () => {
    const app = mount([new Error('offline'), { status: 'paid', redirect_url: null }, { status: 'paid', redirect_url: '/dashboard' }]);
    await app.tick();
    assert.equal(app.art.dataset.connection, 'offline');
    assert.equal(app.art.dataset.state, 'pending');
    await app.tick();
    assert.equal(app.art.dataset.connection, 'online');
    assert.equal(app.art.dataset.state, 'pending');
    await app.tick();
    assert.equal(app.art.dataset.state, 'paid');
    assert.deepEqual(app.state.redirects, ['/dashboard']);
});

test('a rejected confirmation page retains the customer correction form instead of repeatedly reloading', async () => {
    const app = mount([{ status: 'payment_rejected', redirect_url: null }], 'payment_rejected');
    await app.tick();
    await app.tick();
    assert.equal(app.state.reloads, 0);
    assert.equal(app.timers.length, 1);
});
