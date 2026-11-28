import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source = readFileSync(new URL('../public/assets/editor-gallery.js', import.meta.url), 'utf8');

function mount({limit = 3, total = 2, saved = 1} = {}) {
    const state = {created: [], revoked: [], changes: 0, focus: null, picked: null, lifecycle: {}};
    function slot() {
        const elements = {};
        for (const key of ['file', 'placeholder', 'filename', 'clear', 'number']) {
            elements[key] = {
                files: [], hidden: key === 'preview' || key === 'clear', events: {}, attributes: {},
                addEventListener(name, callback) { this.events[name] = callback; },
                setAttribute(name, value) { this.attributes[name] = value; },
                removeAttribute(name) { delete this[name]; },
                dispatchEvent(event) { this.events[event.type]?.(event); state.changes++; },
                focus() { state.focus = this; },
                click() { state.picked = this; },
            };
        }
        elements.preview = null;
        elements.placeholder.dataset = {previewAlt:'Pratinjau foto galeri 1'};
        elements.placeholder.before = image => {
            assert.ok(image.src, 'An image must have a source before entering the document');
            elements.preview = image;
            image.remove = () => {elements.preview = null;};
        };
        Object.defineProperty(elements.file, 'value', {set(value) { if (value === '') this.files = []; }});
        const label = {htmlFor: ''};
        return {elements, label, querySelector(selector) {
            return selector === 'label' ? label : elements[selector.match(/data-gallery-(\w+)/)?.[1]];
        }};
    }
    const grid = {items: Array.from({length: total}, slot), querySelectorAll() { return this.items; }, append(fragment) { this.items.push(fragment.firstElementChild); }};
    const add = {hidden: true, addEventListener(name, callback) { this[name] = callback; }};
    const status = {}, error = {hidden: true},batch={files:[],hidden:true,events:{},addEventListener(name,handler){this.events[name]=handler;},setAttribute(){}};
    const batchControl={hidden:true};
    const template = {content: {cloneNode() { return {firstElementChild: slot()}; }}};
    const gallery = {
        dataset: {galleryLimit: String(limit), gallerySavedCount: String(saved), galleryMaxBytes: '5242880'},
        querySelector(selector) { return {'[data-gallery-grid]': grid, '[data-gallery-add]': add, '[data-gallery-status]': status, '[data-gallery-error]': error, '[data-gallery-template]': template,'[data-gallery-batch]':batch,'[data-gallery-batch-control]':batchControl}[selector]; },
    };
    runInNewContext(source, {
        document: {createElement() {return {dataset:{}, hidden:false};}, querySelectorAll() { return [gallery]; }},
        window: {addEventListener(name, callback) { state.lifecycle[name] = callback; }},
        URL: {createObjectURL(file) { const url = 'blob:' + state.created.length; state.created.push(file); return url; }, revokeObjectURL(url) { state.revoked.push(url); }},
        Event: class {constructor(type, options) {this.type = type; Object.assign(this, options);}},
        DataTransfer:class{constructor(){this.files=[];this.items={add:file=>this.files.push(file)};}},
    });
    const select = (index, file) => {
        const input = grid.items[index].elements.file;
        input.files = file ? [file] : [];
        input.events.change();
    };
    return {state, grid, add, status, error, select,batchControl,batch(files){batch.files=files;batch.events.change?.();}};
}

const photo = {name: 'kenangan.jpg', type: 'image/jpeg', size: 1000};

test('each photo tile previews only its own selected file and reports unsaved photos', () => {
    const app = mount();
    app.select(1, photo);
    assert.equal(app.grid.items[0].elements.preview, null);
    assert.equal(app.grid.items[1].elements.preview.src, 'blob:0');
    assert.equal(app.grid.items[1].elements.placeholder.hidden, true);
    assert.equal(app.grid.items[1].elements.filename.textContent, photo.name);
    assert.equal(app.grid.items[1].elements.clear.hidden, false);
    assert.match(app.status.textContent, /1 foto tersimpan.*1 foto baru/);
});

test('cancelling a pending photo clears the actual file input and notifies the form', () => {
    const app = mount();
    app.select(0, photo);
    const {file, clear, preview, placeholder} = app.grid.items[0].elements;
    clear.events.click();
    assert.equal(file.files.length, 0);
    assert.equal(app.grid.items[0].elements.preview, null);
    assert.equal(placeholder.hidden, false);
    assert.equal(clear.hidden, true);
    assert.equal(app.state.changes, 1);
    assert.equal(app.state.focus, file);
    assert.deepEqual(app.state.revoked, ['blob:0']);
    assert.equal(app.status.textContent, '1 foto tersimpan');
});

test('replacing a pending photo and leaving the page release temporary image URLs', () => {
    const app = mount();
    app.select(0, photo);
    app.select(0, {...photo, name: 'foto-baru.webp', type: 'image/webp'});
    app.select(1, photo);
    assert.deepEqual(app.state.revoked, ['blob:0']);
    app.state.lifecycle.pagehide();
    assert.deepEqual(app.state.revoked, ['blob:0', 'blob:1', 'blob:2']);
});

test('invalid types and oversized files are cleared before submission with useful feedback', () => {
    for (const file of [{...photo, type: 'image/svg+xml'}, {...photo, size: 5242881}]) {
        const app = mount();
        app.select(0, file);
        assert.equal(app.error.hidden, false);
        assert.ok(app.error.textContent.length > 10);
        assert.equal(app.grid.items[0].elements.file.files.length, 0);
        assert.equal(app.state.created.length, 0);
        app.select(0, photo);
        assert.equal(app.error.hidden, true);
    }
});

test('adding a photo tile opens its device picker immediately and respects package capacity', () => {
    const app = mount();
    assert.equal(app.add.hidden, false);
    app.add.click();
    assert.equal(app.grid.items.length, 3);
    const added = app.grid.items[2];
    assert.equal(added.elements.file.id, 'gallery-photo-4');
    assert.equal(added.label.htmlFor, 'gallery-photo-4');
    assert.equal(added.elements.number.textContent, 'Foto ke-4');
    assert.equal(app.state.focus, added.elements.file);
    assert.equal(app.state.picked, added.elements.file);
    assert.equal(app.add.hidden, true);
    app.add.click();
    assert.equal(app.grid.items.length, 3);
    app.select(2, photo);
    assert.equal(added.elements.preview.src, 'blob:0');
});

test('device photos without MIME metadata use their extension while known unsafe image types remain rejected',()=>{
    const app=mount();
    app.select(0,{...photo,name:'GALERI.JPEG',type:''});
    assert.equal(app.grid.items[0].elements.preview?.src,'blob:0');
    app.batch([{...photo,name:'foto-hp.png',type:''}]);
    assert.equal(app.grid.items[1].elements.preview?.src,'blob:1');
    app.select(0,{...photo,name:'palsu.jpg',type:'image/svg+xml'});
    assert.equal(app.error.hidden,false);
    assert.equal(app.grid.items[0].elements.file.files.length,0);
});

test('exhausted quota has no add action and empty selections do not create previews', () => {
    const full = mount({limit: 0, total: 0});
    assert.equal(full.add.hidden, true);
    full.add.click();
    assert.equal(full.grid.items.length, 0);
    const app = mount();
    app.select(0, null);
    assert.equal(app.state.created.length, 0);
    assert.equal(app.grid.items[0].elements.preview, null);
});

test('batch photo selection fills available slots once and preserves existing picks within quota',()=>{
    const app=mount({limit:4,total:1});app.select(0,photo);
    app.batch([{...photo,name:'two.jpg'},{...photo,name:'three.jpg'}]);
    assert.equal(app.batchControl.hidden,false);assert.equal(app.grid.items.length,3);
    assert.deepEqual(app.grid.items.map(slot=>slot.elements.file.files[0].name),['kenangan.jpg','two.jpg','three.jpg']);
    assert.equal(app.state.created.length,3);
    app.batch([photo,photo]);assert.equal(app.error.hidden,false);assert.equal(app.grid.items.length,3);
    app.batch([{...photo,type:'image/svg+xml'}]);assert.equal(app.error.hidden,false);assert.equal(app.state.created.length,3);
});
