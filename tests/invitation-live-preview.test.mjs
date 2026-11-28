import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../public/assets/invitation-editor.js', import.meta.url), 'utf8');

function editor(options = {}) {
    const events = new Map();
    const guestEvents = new Map();
    const timers = new Map();
    const requests = [];
    const status = {textContent:''};
    const guest = {value:'', addEventListener:(name, callback) => guestEvents.set(name, callback)};
    const fields = [['_token', 'csrf'], ['_method', 'PUT'], ['bride', 'Sari'], ['groom', 'Liber'], ['title', 'Pernikahan'], ['photos[]', {name:'private.jpg'}]];
    const frame = {srcdoc:'', contentWindow:{scrollY:180, scrollTo() {}}, setAttribute() {}, addEventListener() {}};
    const form = {dataset:{}, addEventListener:(name, callback) => events.set(name, callback)};
    const preview = {
        dataset:{previewUrl:'http://localhost/invitations/1/preview'},
        querySelector:selector => ({iframe:frame, '[data-preview-status]':status, '[data-preview-guest]':guest})[selector],
    };
    let timerId = 0;
    runInNewContext(source, {
        document:{querySelectorAll:() => [], querySelector:selector => ({'[data-live-invitation-preview]':preview, '[data-invitation-form]':form})[selector] ?? null},
        window:{location:{href:'http://localhost/invitations/1/edit', origin:'http://localhost'}, AbortController, fetch:async (url, options) => new Promise((resolve, reject) => requests.push({url, options, resolve, reject}))},
        FormData:class { *[Symbol.iterator]() { yield* fields; } }, URL, URLSearchParams,
        setTimeout:callback => {timers.set(++timerId, callback); return timerId;},
        clearTimeout:id => timers.delete(id),
        ...options,
    });
    return {
        requests, frame, status, fields, guest,
        input:() => events.get('input')({}),
        change:() => events.get('change')({}),
        submit:() => events.get('submit')({}),
        guestInput:() => guestEvents.get('input')({}),
        flush:() => {const work=[...timers.values()]; timers.clear(); return Promise.all(work.map(callback => callback()));},
        respond:(index, {html='<html>preview</html>', status=200, type='text/html'}={}) => requests[index].resolve({ok:status===200, status, redirected:false, headers:{get:() => type}, text:async () => html}),
    };
}

test('updates React preview data without replacing its iframe or restarting animations', async () => {
    const settings = { mode:'private', channel:'current', origin:'http://127.0.0.1:3101', url:'http://127.0.0.1:3101/rimba?to=Budi', config:{templateId:'warm-narrative'} };
    const next = {...settings, channel:'new', config:{templateId:'warm-narrative', couple:{bride:{name:'Nadia'}}}};
    const app = editor({DOMParser:class {parseFromString() {return {getElementById:() => ({textContent:JSON.stringify(next)})};}}});
    app.frame.contentDocument = {getElementById:() => ({textContent:JSON.stringify(settings)})};
    const messages = [];
    app.frame.contentWindow.postMessage = (message, origin) => messages.push({message, origin});
    app.input();
    const done = app.flush();
    app.respond(0, {html:'<script id="rimba-renderer-config"></script>'});
    await done;
    assert.equal(app.frame.srcdoc, '');
    assert.equal(messages[0].origin, 'http://localhost');
    assert.equal(messages[0].message.channel, 'current');
    assert.equal(messages[0].message.settings.config.couple.bride.name, 'Nadia');
});

test('typing is debounced and previews omit file contents and the save method override', async () => {
    const app = editor();
    app.input(); app.input(); app.change();
    assert.equal(app.requests.length, 0);
    const done = app.flush();
    assert.equal(app.requests.length, 1);
    const request = app.requests[0];
    assert.equal(request.options.method, 'POST');
    assert.equal(request.options.body.get('bride'), 'Sari');
    assert.equal(request.options.body.get('_token'), 'csrf');
    assert.equal(request.options.body.has('_method'), false);
    assert.equal(request.options.body.has('photos[]'), false);
    app.respond(0);
    await done;
    assert.equal(app.frame.srcdoc, '<html>preview</html>');
    assert.match(app.status.textContent, /belum disimpan/i);
});

test('a delayed older response cannot replace newer edits', async () => {
    const app = editor();
    app.input();
    const first = app.flush();
    app.fields[2][1] = 'Nadia';
    app.input();
    const second = app.flush();
    assert.equal(app.requests[0].options.signal.aborted, true);
    app.respond(1, {html:'<html>Nadia</html>'});
    await second;
    app.respond(0, {html:'<html>Sari</html>'});
    await first;
    assert.equal(app.frame.srcdoc, '<html>Nadia</html>');
});

test('guest names are URL encoded for preview without becoming saved invitation details', async () => {
    const app = editor();
    app.guest.value = 'Joko & Keluarga';
    app.guestInput();
    const done = app.flush();
    assert.equal(new URL(app.requests[0].url).searchParams.get('to'), 'Joko & Keluarga');
    assert.equal(app.requests[0].options.body.has('to'), false);
    app.respond(0);
    await done;
});

test('validation errors and expired sessions keep the last valid preview', async () => {
    for (const status of [422, 401, 403, 419, 429]) {
        const app = editor();
        app.frame.srcdoc = '<html>last valid</html>';
        app.input();
        const done = app.flush();
        app.respond(0, {status, type:'application/json'});
        await done;
        assert.equal(app.frame.srcdoc, '<html>last valid</html>');
        assert.match(app.status.textContent, /belum|isian|sesi|tunggu/i);
    }
});

test('saving cancels pending preview requests and preserves the normal form submission', async () => {
    const app = editor();
    app.input();
    app.submit();
    await app.flush();
    assert.equal(app.requests.length, 0);
    app.input();
    const done = app.flush();
    app.submit();
    app.respond(0);
    await done;
    assert.equal(app.requests[0].options.signal.aborted, true);
    assert.equal(app.frame.srcdoc, '');
});

test('network failures and non-HTML responses cannot replace the invitation with an error page', async () => {
    const app = editor();
    app.frame.srcdoc = '<html>last valid</html>';
    app.input();
    const failed = app.flush();
    app.requests[0].reject(new TypeError('Network unavailable'));
    await failed;
    assert.equal(app.frame.srcdoc, '<html>last valid</html>');
    assert.match(app.status.textContent, /belum dapat diperbarui/i);
    app.input();
    const invalid = app.flush();
    app.respond(1, {type:'application/json', html:'{"error":true}'});
    await invalid;
    assert.equal(app.frame.srcdoc, '<html>last valid</html>');
});
