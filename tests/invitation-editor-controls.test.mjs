import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../public/assets/invitation-editor.js', import.meta.url), 'utf8');

function controls(savedSource = '/invitations/1/media/0') {
    const events = new Map();
    const input = {files:[], addEventListener:(name, callback) => events.set(name, callback)};
    let preview = savedSource ? {src:savedSource, hidden:false, getAttribute:() => savedSource} : null;
    const makeImage = () => ({dataset:{}, hidden:false, remove() {preview = null;}});
    const placeholder = {hidden:Boolean(savedSource), dataset:{previewAlt:'Foto mempelai wanita'}, before(image) {
        assert.ok(image.src, 'An image must have a source before entering the document');
        preview = image;
    }};
    const filename = {textContent:''};
    const portrait = {querySelector:selector => ({'[data-portrait-file]':input, '[data-portrait-preview]':preview, '[data-portrait-placeholder]':placeholder, '[data-portrait-filename]':filename})[selector]};
    const fontEvents = new Map();
    const select = {selectedOptions:[{dataset:{fontFamily:'Georgia, serif'}}], addEventListener:(name, callback) => fontEvents.set(name, callback)};
    const specimen = {style:{}};
    const revoked = [];
    let nextUrl = 0;
    runInNewContext(source, {
        document:{createElement:makeImage, querySelectorAll:selector => selector === '[data-portrait-upload]' ? [portrait] : [], querySelector:selector => ({'[data-editor-font]':select, '[data-font-specimen]':specimen})[selector] ?? null},
        window:{addEventListener() {}},
        URL:{createObjectURL:() => `blob:portrait-${++nextUrl}`, revokeObjectURL:value => revoked.push(value)},
    });
    return {input, get preview() {return preview;}, placeholder, filename, revoked, select, specimen,
        choose:file => {input.files = file ? [file] : []; events.get('change')();},
        font:family => {select.selectedOptions[0].dataset.fontFamily = family; fontEvents.get('change')();},
    };
}

test('portrait selection previews locally and releases old object URLs without changing gallery files', () => {
    const editor = controls();
    editor.choose({name:'potret.png', type:'image/png'});
    assert.equal(editor.preview.src, 'blob:portrait-1');
    assert.equal(editor.preview.hidden, false);
    assert.equal(editor.placeholder.hidden, true);
    editor.choose({name:'pengganti.webp', type:'image/webp'});
    assert.deepEqual(editor.revoked, ['blob:portrait-1']);
    editor.choose(null);
    assert.equal(editor.preview.src, '/invitations/1/media/0');
    assert.deepEqual(editor.revoked, ['blob:portrait-1', 'blob:portrait-2']);
});

test('unsupported files keep the saved portrait and untrusted filenames remain text', () => {
    const editor = controls(null);
    editor.choose({name:'<script>file</script>.svg', type:'image/svg+xml'});
    assert.equal(editor.preview, null);
    assert.equal(editor.filename.textContent, '<script>file</script>.svg');
});

test('portraits selected from a device gallery can lack MIME metadata without accepting explicit SVG files',()=>{
    const editor=controls(null);
    editor.choose({name:'potret-hp.JPG',type:''});
    assert.equal(editor.preview?.src,'blob:portrait-1');
    editor.choose({name:'palsu.jpg',type:'image/svg+xml'});
    assert.equal(editor.preview,null);
});

test('an empty portrait creates an image only after selecting a photo and removes it on cancellation', () => {
    const editor = controls(null);
    assert.equal(editor.preview, null);
    editor.choose({name:'baru.jpg', type:'image/jpeg'});
    assert.equal(editor.preview.src, 'blob:portrait-1');
    assert.equal(editor.preview.alt, 'Foto mempelai wanita');
    editor.choose(null);
    assert.equal(editor.preview, null);
    assert.equal(editor.placeholder.hidden, false);
    assert.deepEqual(editor.revoked, ['blob:portrait-1']);
});

test('the font specimen follows the selected registered family', () => {
    const editor = controls();
    assert.equal(editor.specimen.style.fontFamily, 'Georgia, serif');
    editor.font('"Playfair Display SC", Georgia, serif');
    assert.equal(editor.specimen.style.fontFamily, '"Playfair Display SC", Georgia, serif');
    editor.font('');
    assert.equal(editor.specimen.style.fontFamily, 'var(--serif)');
});
