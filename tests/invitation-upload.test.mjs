import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../public/assets/invitation-editor.js', import.meta.url), 'utf8');
const mb = 1048576;

function uploadForm(fields, limits = {}) {
    const events = new Map();
    const feedback = { hidden:true, textContent:'', focus() { this.focused = true; } };
    const fieldError = {hidden:true, textContent:''};
    const timers = [];
    const form = {
        dataset:{postMaxBytes:String(8 * mb), uploadMaxBytes:String(25 * mb), uploadMaxFiles:'24', ...limits},
        querySelector:selector => selector === '[data-upload-feedback]' ? feedback : fieldError,
        querySelectorAll:() => [fieldError],
        addEventListener:(name, callback) => events.set(name, callback),
    };
    runInNewContext(source, {
        document:{querySelectorAll:() => [], querySelector:selector => selector === '[data-invitation-form]' ? form : null},
        setTimeout:(callback, delay) => { timers.push({callback, delay}); return timers.length; }, clearTimeout() {},
        FormData:class { *[Symbol.iterator]() { yield* fields; } },
        TextEncoder,
    });
    return { feedback, fields, fieldError, timers, submit() {
        const event = {defaultPrevented:false, preventDefault() {this.defaultPrevented = true;}};
        events.get('submit')?.(event); return event;
    } };
}

test('an oversized combined upload is blocked without clearing selected files or text', () => {
    const fields = [['title', 'Kisah kami'], ['photos[]', {name:'foto.jpg', size:20 * mb}], ['music', {name:'lagu.mp3', size:4 * mb}]];
    const form = uploadForm(fields);
    assert.equal(form.submit().defaultPrevented, true);
    assert.match(form.feedback.textContent, /total.*8 MB/i);
    assert.equal(form.feedback.hidden, false);
    assert.equal(form.feedback.focused, true);
    assert.equal(form.fields, fields);
    assert.equal(fields[0][1], 'Kisah kami');
});

test('per-file and PHP file-count limits are checked before saving', () => {
    const tooBig = uploadForm([['photos[]', {name:'large.jpg', size:21 * mb}]], {postMaxBytes:String(512 * mb)});
    assert.equal(tooBig.submit().defaultPrevented, true);
    assert.match(tooBig.feedback.textContent, /large.jpg.*20 MB/);
    const tooMany = uploadForm(Array.from({length:22}, () => ['photos[]', {name:'foto.jpg', size:1000}]));
    assert.equal(tooMany.submit().defaultPrevented, true);
    const phpLimit = uploadForm([['photos[]', {name:'foto.jpg', size:3 * mb}]], {uploadMaxBytes:String(2 * mb)});
    assert.equal(phpLimit.submit().defaultPrevented, true);
    assert.match(phpLimit.feedback.textContent, /2 MB/);
    const fields = Array.from({length:20}, () => ['photos[]', {name:'foto.jpg', size:1000}]);
    fields.push(['music', {name:'lagu.mp3', size:1000}]);
    const phpCount = uploadForm(fields, {uploadMaxFiles:'20'});
    assert.equal(phpCount.submit().defaultPrevented, true);
    assert.match(phpCount.feedback.textContent, /20 file/);
});

test('twenty photos, music and a YouTube link within server limits can be saved together', () => {
    const fields = Array.from({length:20}, () => ['photos[]', {name:'foto.jpg', size:5 * mb}]);
    fields.push(['music', {name:'musik.mp3', size:10 * mb}], ['video_url', 'https://youtu.be/M7lc1UVf-VE']);
    const form = uploadForm(fields, {postMaxBytes:String(512 * mb)});
    assert.equal(form.submit().defaultPrevented, false);
    assert.equal(form.feedback.hidden, true);
});

test('two partner portraits are separate from the twenty gallery photos and obey the twenty MB limit', () => {
    const fields = Array.from({length:20}, () => ['photos[]', {name:'foto.jpg', size:5 * mb}]);
    fields.push(['bride_photo', {name:'bride.jpg', size:20 * mb}], ['groom_photo', {name:'groom.jpg', size:20 * mb}], ['music', {name:'music.mp3', size:10 * mb}], ['video', {name:'video.mp4', size:20 * mb}]);
    assert.equal(uploadForm(fields, {postMaxBytes:String(512 * mb)}).submit().defaultPrevented, false);
    fields[20][1].size = 21 * mb;
    const oversized = uploadForm(fields, {postMaxBytes:String(512 * mb)});
    assert.equal(oversized.submit().defaultPrevented, true);
    assert.match(oversized.feedback.textContent, /bride.jpg.*20 MB/);
});

test('correcting the selection clears the upload error and allows another save', () => {
    const fields = [['photos[]', {name:'foto.jpg', size:21 * mb}]];
    const form = uploadForm(fields);
    assert.equal(form.submit().defaultPrevented, true);
    fields[0][1].size = mb;
    assert.equal(form.submit().defaultPrevented, false);
    assert.equal(form.feedback.hidden, true);
});

test('upload notifications expire at five seconds while the error beside the file stays visible', () => {
    const form = uploadForm([['bride_photo', {name:'bride.png', size:21 * mb}]]);
    assert.equal(form.submit().defaultPrevented, true);
    assert.equal(form.feedback.hidden, false);
    assert.equal(form.fieldError.hidden, false);
    assert.equal(form.timers[0].delay, 5000);
    form.timers[0].callback();
    assert.equal(form.feedback.hidden, true);
    assert.equal(form.fieldError.hidden, false);
    assert.match(form.fieldError.textContent, /bride.png.*20 MB/);
});
