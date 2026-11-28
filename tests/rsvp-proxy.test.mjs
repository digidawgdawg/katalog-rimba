import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { forwardRsvpRequest } from '../resources/invitations/_shared/lib/laravel-invitation.mjs';

const input = { slug: 'fixture-invitation', name: 'Fixture Guest', attendance: 'yes', guests: 1, message: '' };
const settings = { apiUrl: 'https://fixture-backend.invalid', proxyKey: 'fixture-only-key-for-isolated-tests', clientIpHeader: 'cf-connecting-ip' };
function request(body, headers = {}) {
    return new Request('https://fixture-theme.invalid/api/rsvp', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '192.0.2.1', ...headers }, body });
}

test('declared oversized RSVP bodies are rejected before consuming their stream', async () => {
    let read = false, canceled = false;
    const incoming = { headers: new Headers({ 'content-length': '16384' }), body: { cancel: async () => { canceled = true; }, getReader: () => { read = true; throw Error('Oversized body must not be read'); } } };
    const response = await forwardRsvpRequest(incoming, settings);
    assert.equal(response.status, 413);
    assert.equal(read, false);
    assert.equal(canceled, true);
});

test('chunked bodies are bounded by UTF-8 bytes and canceled without forwarding', async () => {
    const bytes = new TextEncoder().encode(JSON.stringify({ ...input, padding: '🌸'.repeat(2200) }));
    let canceled = false, forwarded = false, offset = 0;
    const body = new ReadableStream({
        pull(controller) { if (offset >= bytes.length) controller.close(); else { controller.enqueue(bytes.slice(offset, offset + 1024)); offset += 1024; } },
        cancel() { canceled = true; },
    });
    const incoming = new Request('https://fixture-theme.invalid/api/rsvp', { method: 'POST', body, duplex: 'half' });
    const response = await forwardRsvpRequest(incoming, { ...settings, fetcher: async () => { forwarded = true; return Response.json({}, { status: 201 }); } });
    assert.equal(response.status, 413);
    assert.equal(canceled, true);
    assert.equal(forwarded, false);
});

test('valid international guest names survive a split UTF-8 character and only allowed fields are sent', async () => {
    const data = { ...input, name: 'Tamu 🌸', ignored: 'not forwarded' };
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    let index = 0, sent;
    const body = new ReadableStream({ pull(controller) { if (index === bytes.length) controller.close(); else controller.enqueue(bytes.slice(index, ++index)); } });
    const incoming = new Request('https://fixture-theme.invalid/api/rsvp', { method: 'POST', headers: { 'cf-connecting-ip': '192.0.2.1' }, body, duplex: 'half' });
    const response = await forwardRsvpRequest(incoming, { ...settings, fetcher: async (_url, options) => { sent = JSON.parse(options.body); return Response.json({}, { status: 201 }); } });
    assert.equal(response.status, 201);
    assert.deepEqual(sent, { name: data.name, attendance: 'yes', guests: 1, message: '' });
});

test('the proxy authenticates a pseudonymous visitor and signs the exact outgoing body', async () => {
    let sent;
    const response = await forwardRsvpRequest(request(JSON.stringify(input)), { ...settings, fetcher: async (_url, options) => { sent = options; return Response.json({}, { status: 201 }); } });
    assert.equal(response.status, 201);
    const headers = sent.headers;
    const sign = value => createHmac('sha256', settings.proxyKey).update(value).digest('hex');
    assert.equal(headers['X-Rimba-Visitor'], sign('visitor\n192.0.2.1'));
    assert.equal(headers['X-Rimba-Signature'], sign(`${headers['X-Rimba-Timestamp']}\n${input.slug}\n${headers['X-Rimba-Visitor']}\n${sent.body}`));
    assert.ok(Math.abs(Number(headers['X-Rimba-Timestamp']) - Date.now() / 1000) < 5);
    assert.ok(!JSON.stringify(headers).includes('192.0.2.1'));
});

test('invalid UTF-8 cancels the incoming stream and never reaches the backend', async () => {
    let canceled = false, forwarded = false;
    const body = new ReadableStream({
        pull(controller) { controller.enqueue(new Uint8Array([0xff])); },
        cancel() { canceled = true; },
    });
    const incoming = new Request('https://fixture-theme.invalid/api/rsvp', { method: 'POST', body, duplex: 'half' });
    const response = await forwardRsvpRequest(incoming, { ...settings, fetcher: async () => { forwarded = true; throw Error('Must not forward'); } });
    assert.equal(response.status, 422);
    assert.equal(canceled, true);
    assert.equal(forwarded, false);
});

for (const options of [{ proxyKey: '' }, { clientIpHeader: '' }, { clientIpHeader: 'x-forwarded-for' }]) {
    test(`incomplete or untrusted proxy configuration fails closed: ${Object.keys(options)[0]} ${Object.values(options)[0]}`, async () => {
        let forwarded = false;
        const response = await forwardRsvpRequest(request(JSON.stringify(input)), { ...settings, ...options, fetcher: async () => { forwarded = true; return Response.json({}, { status: 201 }); } });
        assert.equal(response.status, 503);
        assert.equal(forwarded, false);
    });
}
