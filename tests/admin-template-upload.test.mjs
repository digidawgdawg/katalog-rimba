import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../public/assets/rimba.js', import.meta.url), 'utf8');

function openUpload({ complete = true } = {}) {
    const inputEvents = new Map();
    const pageEvents = new Map();
    const input = {files:[], addEventListener:(name, callback) => inputEvents.set(name, callback)};
    const picker = {hidden:true};
    const name = {textContent:''};
    const choose = {textContent:''};
    const feedback = {hidden:true, textContent:''};
    const elements = {'[data-template-file]':input, '[data-template-picker]':picker, '[data-template-name]':name, '[data-template-choose]':choose, '[data-template-selection]':feedback};
    const control = {dataset:{}, querySelector:selector => complete ? elements[selector] : null};
    runInNewContext(source, {
        document:{querySelector:() => null, querySelectorAll:selector => selector === '[data-template-upload]' ? [control] : [], getElementById:() => null, addEventListener:() => {}, documentElement:{dataset:{restoreLanguage:'false'}}},
        window:{matchMedia:() => ({matches:false, addEventListener:() => {}}), addEventListener:(name, callback) => pageEvents.set(name, [...(pageEvents.get(name) ?? []), callback])},
    });
    return {input, picker, name, choose, feedback, control,
        change:() => inputEvents.get('change')?.(),
        restore:() => pageEvents.get('pageshow')?.forEach(callback => callback({persisted:true})),
    };
}

test('the file picker displays the chosen filename safely and its size without claiming compatibility', () => {
    const upload = openUpload();
    assert.equal(upload.picker.hidden, false);
    assert.equal(upload.control.dataset.enhanced, 'true');
    upload.input.files = [{name:'<img src=x onerror=alert(1)>.zip', size:2 * 1024 * 1024}];
    upload.change();
    assert.equal(upload.name.textContent, '<img src=x onerror=alert(1)>.zip');
    assert.equal(upload.name.innerHTML, undefined);
    assert.equal(upload.choose.textContent, 'Ganti File ZIP');
    assert.match(upload.feedback.textContent, /2 MB/);
    assert.equal(upload.feedback.hidden, false);
});

test('clearing or restoring the file selection updates the visible state from the real input', () => {
    const upload = openUpload();
    upload.input.files = [{name:'kisah-kami.zip', size:42000}];
    upload.restore();
    assert.equal(upload.name.textContent, 'kisah-kami.zip');
    upload.input.files = [];
    upload.change();
    assert.equal(upload.name.textContent, 'Belum ada file dipilih');
    assert.equal(upload.choose.textContent, 'Pilih File ZIP');
    assert.equal(upload.feedback.hidden, true);
});

test('incomplete markup keeps the native file control available', () => {
    const upload = openUpload({complete:false});
    assert.equal(upload.control.dataset.enhanced, undefined);
    assert.equal(upload.picker.hidden, true);
});
