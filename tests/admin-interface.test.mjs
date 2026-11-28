import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../public/assets/rimba.js', import.meta.url), 'utf8');

function openAdmin({desktop = false} = {}) {
    const events = new Map();
    const menuEvents = new Map();
    const shellEvents = new Map();
    const preferenceHandlers = [];
    const invalid = [];
    const attributes = new Map([['aria-expanded', 'true']]);
    const indicator = {textContent:'−'};
    const navigation = {hidden:false};
    let focused = false;
    const menu = {
        hidden:true,
        querySelector: () => indicator,
        setAttribute: (key, value) => attributes.set(key, value),
        getAttribute: key => attributes.get(key),
        addEventListener: (name, callback) => menuEvents.set(name, callback),
        focus: () => { focused = true; },
    };
    const shell = {
        querySelector: selector => selector === '[data-admin-menu-toggle]' ? menu : navigation,
        addEventListener: (name, callback) => shellEvents.set(name, callback),
    };
    const preference = {matches:desktop, addEventListener: (_, callback) => preferenceHandlers.push(callback)};
    const form = {addEventListener: (name, callback, capture) => invalid.push({name, callback, capture})};
    runInNewContext(source, {
        document:{
            querySelector: selector => selector === '[data-admin-shell]' ? shell : selector === '[data-admin-content-form]' ? form : null,
            querySelectorAll: () => [], getElementById: () => null, addEventListener: () => {},
            body:{classList:{remove: () => {}}}, documentElement:{dataset:{restoreLanguage:'false'}},
        },
        window:{
            matchMedia: query => query === '(min-width: 1024px)' ? preference : {matches:false, addEventListener: () => {}},
            addEventListener: (name, callback) => {
                if (!events.has(name)) events.set(name, []);
                events.get(name).push(callback);
            },
        },
    });
    return {
        menu, navigation, attributes, indicator,
        click: () => menuEvents.get('click')(),
        escape: () => shellEvents.get('keydown')({key:'Escape'}),
        focused: () => focused,
        resize: matches => { preference.matches = matches; preferenceHandlers.forEach(callback => callback()); },
        restore: () => events.get('pageshow').forEach(callback => callback({persisted:true})),
        invalid,
    };
}

test('mobile admin navigation starts collapsed and can open and close with keyboard focus restored', () => {
    const admin = openAdmin();
    assert.equal(admin.menu.hidden, false);
    assert.equal(admin.navigation.hidden, true);
    admin.click();
    assert.equal(admin.navigation.hidden, false);
    assert.equal(admin.attributes.get('aria-expanded'), 'true');
    assert.equal(admin.indicator.textContent, '−');
    admin.escape();
    assert.equal(admin.navigation.hidden, true);
    assert.equal(admin.attributes.get('aria-expanded'), 'false');
    assert.equal(admin.focused(), true);
});

test('desktop navigation remains visible and responds correctly when the viewport changes', () => {
    const admin = openAdmin({desktop:true});
    assert.equal(admin.menu.hidden, true);
    assert.equal(admin.navigation.hidden, false);
    admin.escape();
    assert.equal(admin.navigation.hidden, false);
    admin.resize(false);
    assert.equal(admin.menu.hidden, false);
    assert.equal(admin.navigation.hidden, true);
    admin.resize(true);
    assert.equal(admin.menu.hidden, true);
    assert.equal(admin.navigation.hidden, false);
});

test('returning through browser history resets the mobile menu to a clear collapsed state', () => {
    const admin = openAdmin();
    admin.click();
    admin.restore();
    assert.equal(admin.navigation.hidden, true);
    assert.equal(admin.attributes.get('aria-expanded'), 'false');
});

test('invalid fields in multiple content sections stay visible for native validation and keyboard correction', () => {
    const admin = openAdmin();
    const handler = admin.invalid.find(event => event.name === 'invalid');
    assert.equal(handler.capture, true, 'Native invalid events do not bubble');
    const sections = Array.from({length:2}, () => ({
        open:false, name:'content-editor',
        removeAttribute(key) { if (key === 'name') { this.name = null; } },
        parentElement:{closest: () => null},
    }));
    sections.forEach(section => handler.callback({target:{closest: () => section}}));
    assert.ok(sections.every(section => section.open && section.name === null));
});
