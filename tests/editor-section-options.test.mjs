import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const source = readFileSync(new URL('../public/assets/editor-section-options.js', import.meta.url), 'utf8');
const control = props => ({...props, listeners: new Map(), addEventListener(name, callback) {this.listeners.set(name, callback);}, change() {this.listeners.get('change')?.();}});

function mount(states = [true]) {
    const title = {name: 'title', value: 'Judul belum disimpan', required: true, readOnly: false, disabled: false};
    const photos = {files: [{name: 'foto-baru.jpg'}], required: false, disabled: false};
    const advice = {value: 'Putih khusus pengantin', required: false, readOnly: false, disabled: false};
    const groupInputs = states.map(() => ({required: true, readOnly: false, disabled: false}));
    const fields = {hidden: false, disabled: false, querySelectorAll: () => [title, photos, advice, ...groupInputs]};
    const note = {hidden: true};
    const toggles = states.map((checked, index) => control({checked, dataset: {sectionToggle: String(index)}}));
    const groups = states.map((_, index) => ({dataset: {sectionControlFields: String(index)}, hidden: false, disabled: false, querySelectorAll: () => [groupInputs[index]]}));
    const section = {
        querySelector: selector => selector === '[data-section-fields]' ? fields : note,
        querySelectorAll: () => groups,
    };
    const visibility = {closest: () => section, querySelectorAll: () => toggles};
    const count = control({value: '6'});
    const empty = {disabled: true};
    const rows = Array.from({length: 6}, (_, index) => ({hidden: false, disabled: false, value: `Pilihan ${index + 1}`}));
    const palette = {querySelector: selector => selector === '[data-dresscode-color-count]' ? count : empty, querySelectorAll: () => rows};
    const avoidToggle = control({checked: true});
    const avoidFields = {hidden: false, disabled: false, advice, querySelectorAll: () => [advice]};
    const avoid = {querySelector: selector => selector === '[data-dresscode-avoid-toggle]' ? avoidToggle : avoidFields};
    const document = {querySelectorAll: selector => ({
        '[data-section-visibility-controls]': [visibility], '[data-dresscode-colors]': [palette], '[data-dresscode-avoid]': [avoid],
    })[selector] ?? []};
    runInNewContext(source, {document});
    return {fields, title, photos, note, toggles, groups, count, empty, rows, avoidToggle, avoidFields, advice, groupInputs};
}

test('an off section hides its form while retaining submitted values and a usable switch', () => {
    const app = mount([false]);
    assert.equal(app.fields.hidden, true);
    assert.equal(app.fields.disabled, false);
    assert.equal(app.fields.inert, true);
    assert.equal(app.note.hidden, false);
    assert.equal(app.title.required, false);
    assert.equal(app.title.readOnly, true);
    app.toggles[0].checked = true;
    app.toggles[0].change();
    assert.equal(app.fields.hidden, false);
    assert.equal(app.fields.disabled, false);
    assert.equal(app.title.required, true);
    assert.equal(app.title.readOnly, false);
    assert.equal(app.note.hidden, true);
});

test('switching off retains edited text and selected files without excluding uploads', () => {
    const app = mount();
    const photos = app.photos.files;
    app.title.value = 'Judul terbaru';
    app.toggles[0].checked = false;
    app.toggles[0].change();
    assert.equal(app.title.value, 'Judul terbaru');
    assert.equal(app.title.disabled, false);
    assert.equal(app.photos.disabled, false);
    app.toggles[0].checked = true;
    app.toggles[0].change();
    assert.equal(app.title.value, 'Judul terbaru');
    assert.equal(app.photos.files, photos);
});

test('ceremony and reception fields follow their own switches independently', () => {
    const app = mount([false, true]);
    assert.equal(app.fields.hidden, false);
    assert.equal(app.groups[0].inert, true);
    assert.equal(app.groups[1].inert, false);
    assert.equal(app.groupInputs[0].required, false);
    assert.equal(app.groupInputs[1].required, true);
    app.toggles[1].checked = false;
    app.toggles[1].change();
    assert.equal(app.fields.hidden, true);
    app.toggles[0].checked = true;
    app.toggles[0].change();
    assert.equal(app.fields.hidden, false);
    assert.equal(app.groups[0].inert, false);
    assert.equal(app.groups[1].inert, true);
    assert.equal(app.groupInputs[0].required, true);
    assert.equal(app.groupInputs[1].required, false);
});

test('the chosen number of colors controls submitted rows without erasing pending edits', () => {
    const app = mount();
    app.rows[4].value = 'Warna keluarga';
    app.count.value = '2'; app.count.change();
    assert.equal(app.rows.filter(row => !row.disabled).length, 2);
    assert.equal(app.empty.disabled, true);
    app.count.value = '0'; app.count.change();
    assert.ok(app.rows.every(row => row.hidden && row.disabled));
    assert.equal(app.empty.disabled, false);
    app.count.value = '6'; app.count.change();
    assert.ok(app.rows.every(row => !row.hidden && !row.disabled));
    assert.equal(app.rows[4].value, 'Warna keluarga');
});

test('turning off the avoid-colors option hides its field and preserves the advice', () => {
    const app = mount();
    app.avoidToggle.checked = false; app.avoidToggle.change();
    assert.equal(app.avoidFields.hidden, true);
    assert.equal(app.avoidFields.disabled, false);
    assert.equal(app.advice.readOnly, true);
    app.avoidToggle.checked = true; app.avoidToggle.change();
    assert.equal(app.avoidFields.hidden, false);
    assert.equal(app.advice.value, 'Putih khusus pengantin');
});

test('nested off options keep validation suspended until both their section and option are active', () => {
    const app = mount([false]);
    app.avoidToggle.checked = false; app.avoidToggle.change();
    app.toggles[0].checked = true; app.toggles[0].change();
    assert.equal(app.advice.readOnly, true);
    assert.equal(app.title.readOnly, false);
    app.avoidToggle.checked = true; app.avoidToggle.change();
    assert.equal(app.advice.readOnly, false);
});

test('pages without section options do not require an editor', () => {
    assert.doesNotThrow(() => runInNewContext(source, {document: {querySelectorAll: () => []}}));
});
