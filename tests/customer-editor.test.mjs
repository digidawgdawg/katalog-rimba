import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../public/assets/rimba.js', import.meta.url), 'utf8');

function openEditor({hash = '', errors = false, confirm = false} = {}) {
    const events = new Map();
    const formEvents = new Map();
    const editorEvents = new Map();
    const register = map => (name, callback) => map.set(name, [...(map.get(name) ?? []), callback]);
    const emit = (map, name, event) => map.get(name)?.forEach(callback => callback(event));
    const label = {textContent:'Simpan Perubahan'};
    const save = {disabled:false, querySelector: () => label};
    const remove = {disabled:false, querySelector: () => null};
    const form = {
        dataset:{pendingLabel:'Menyimpan'},
        querySelector: selector => selector === '[type="submit"]' ? remove : save,
        addEventListener:register(formEvents), setAttribute() {}, removeAttribute() {},
    };
    const sections = Object.fromEntries(['template', 'responses', 'event'].map(id => [id, {
        open:false, name:'invitation-editor', matches: () => true, removeAttribute(name) { this[name] = null; },
    }]));
    const outside = {open:false, matches: () => true};
    const tabs = ['settings', 'preview'].map(panel => ({dataset:{editorTab:panel}, pressed:panel === 'settings', setAttribute(name, value) { this.pressed = value === 'true'; }}));
    const controls = {hidden:true};
    const classes = new Set(['show-preview']);
    const layout = {classList:{remove:value => classes.delete(value)}};
    const editor = {
        dataset:{editorErrors:errors ? 'true' : 'false', editorUnsaved:errors ? 'true' : 'false'}, classList:{add() {}},
        querySelector: selector => ({'[data-invitation-form]':form, '[data-editor-tabs]':controls, '.editor-layout':layout})[selector],
        querySelectorAll: () => tabs,
        contains: element => Object.values(sections).includes(element),
        addEventListener:register(editorEvents),
    };
    const location = {hash};
    let confirmations = 0;
    runInNewContext(source, {
        document:{
            querySelector: selector => selector === '[data-invitation-editor]' ? editor : null,
            querySelectorAll: selector => selector === '[data-submit-once]' ? [form] : [],
            getElementById: id => sections[id] ?? (id === 'outside' ? outside : null),
            addEventListener() {}, documentElement:{dataset:{restoreLanguage:'false'}},
        },
        window:{location, confirm: () => { confirmations++; return confirm; }, addEventListener:register(events), matchMedia: () => ({matches:false, addEventListener() {}})},
    });
    const event = target => ({target, prevented:false, stopped:false, get defaultPrevented() {return this.prevented;}, preventDefault() {this.prevented = true;}, stopImmediatePropagation() {this.stopped = true;}});
    return {
        sections, controls, classes, tabs, save, remove, label,
        get confirmations() {return confirmations;},
        type: () => emit(formEvents, 'input', {}),
        navigate: hash => { location.hash = hash; emit(events, 'hashchange', {}); },
        unload: () => {const e=event(); emit(events, 'beforeunload', e); return e;},
        submit: (main = false, blocked = false, guarded = false) => {const e=event(main ? form : guarded ? {dataset:{templateGuarded:'true'}} : {}); emit(editorEvents, 'submit', e); if (main && !e.prevented) {if (blocked) {e.preventDefault();} emit(formEvents, 'submit', e);} return e;},
        invalid: () => emit(formEvents, 'invalid', {target:{closest: () => sections.event}}),
    };
}

test('dashboard links open the matching editor section without opening unrelated elements', () => {
    const editor = openEditor({hash:'#template'});
    assert.equal(editor.controls.hidden, false);
    assert.equal(editor.sections.template.open, true);
    editor.navigate('#responses');
    assert.equal(editor.sections.responses.open, true);
    assert.doesNotThrow(() => editor.navigate('#%invalid'));
    assert.doesNotThrow(() => editor.navigate('#outside'));
});

test('a saved hash does not override a section opened for server validation errors', () => {
    const editor = openEditor({hash:'#template',errors:true});
    assert.equal(editor.sections.template.open, false);
    assert.equal(editor.unload().prevented, true);
});

test('unsaved edits are retained when leaving or applying a separate form is cancelled', () => {
    const editor = openEditor();
    editor.type();
    assert.equal(editor.unload().prevented, true);
    const submission = editor.submit();
    assert.equal(submission.prevented, true);
    assert.equal(submission.stopped, true);
    assert.equal(editor.confirmations, 1);
    assert.equal(editor.unload().prevented, true);
});

test('confirming a separate action allows navigation without a second unsaved-edits prompt', () => {
    const editor = openEditor({confirm:true});
    editor.type();
    assert.equal(editor.submit().prevented, false);
    assert.equal(editor.confirmations, 1);
    assert.equal(editor.unload().prevented, false);
});

test('the guarded template chooser retains dirty state and delegates to its inline save protection', () => {
    const editor = openEditor();editor.type();editor.submit(false, false, true);
    assert.equal(editor.confirmations, 0);
    assert.equal(editor.unload().prevented, true);
});

test('saving uses the save button rather than a photo deletion button owned by another form', () => {
    const editor = openEditor();
    editor.type();
    assert.equal(editor.submit(true).prevented, false);
    assert.equal(editor.confirmations, 0);
    assert.equal(editor.save.disabled, true);
    assert.equal(editor.remove.disabled, false);
    assert.equal(editor.label.textContent, 'Menyimpan');
    assert.equal(editor.unload().prevented, false);
});

test('native validation reveals its collapsed field and returns mobile users to editing', () => {
    const editor = openEditor();
    editor.invalid();
    assert.equal(editor.sections.event.open, true);
    assert.equal(editor.sections.event.name, null);
    assert.equal(editor.classes.has('show-preview'), false);
    assert.equal(editor.tabs[0].pressed, true);
    assert.equal(editor.tabs[1].pressed, false);
});

test('a blocked upload keeps save available and preserves the unsaved changes warning', () => {
    const editor = openEditor();
    editor.type();
    assert.equal(editor.submit(true, true).prevented, true);
    assert.equal(editor.save.disabled, false);
    assert.equal(editor.label.textContent, 'Simpan Perubahan');
    assert.equal(editor.unload().prevented, true);
    assert.equal(editor.submit(true).prevented, false);
    assert.equal(editor.save.disabled, true);
    assert.equal(editor.unload().prevented, false);
});
