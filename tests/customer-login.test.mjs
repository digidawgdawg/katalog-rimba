import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../public/assets/rimba.js', import.meta.url), 'utf8');

function openLogin({fieldExists = true, registration = false} = {}) {
    const events = new Map();
    const clicks = new Map();
    const submits = new Map();
    const field = {type:'password', value:'TestingPassword123'};
    const attributes = new Map([['aria-controls', 'customer-password'], ['aria-label', 'Tampilkan kata sandi']]);
    const toggle = {
        hidden:true, textContent:'Tampilkan',
        dataset:{showLabel:'Tampilkan', hideLabel:'Sembunyikan', showDescription:'Tampilkan kata sandi', hideDescription:'Sembunyikan kata sandi'},
        getAttribute: name => attributes.get(name),
        setAttribute: (name, value) => attributes.set(name, value),
        addEventListener: (name, callback) => clicks.set(name, callback),
    };
    const confirmationField = {type:'password', value:'TestingPassword123'};
    const confirmationClicks = new Map();
    const confirmationAttributes = new Map([['aria-controls', 'customer-password-confirmation'], ['aria-label', 'Tampilkan konfirmasi kata sandi']]);
    const confirmationToggle = {
        ...toggle,
        dataset:{...toggle.dataset, showDescription:'Tampilkan konfirmasi kata sandi', hideDescription:'Sembunyikan konfirmasi kata sandi'},
        getAttribute: name => confirmationAttributes.get(name),
        setAttribute: (name, value) => confirmationAttributes.set(name, value),
        addEventListener: (name, callback) => confirmationClicks.set(name, callback),
    };
    const label = {textContent:registration ? 'Buat Akun' : 'Masuk'};
    const button = {disabled:false, querySelector: () => label};
    const formAttributes = new Map();
    const form = {
        dataset:{pendingLabel:registration ? 'Membuat akun…' : 'Memproses…'},
        querySelector: () => button,
        addEventListener: (name, callback) => submits.set(name, callback),
        setAttribute: (name, value) => formAttributes.set(name, value),
        removeAttribute: name => formAttributes.delete(name),
    };
    runInNewContext(source, {
        document:{
            querySelector: () => null,
            querySelectorAll: selector => selector === '[data-password-toggle]' ? registration ? [toggle, confirmationToggle] : [toggle] : selector === '[data-submit-once]' ? [form] : [],
            getElementById: id => id === 'customer-password-confirmation' ? confirmationField : fieldExists ? field : null,
            addEventListener: () => {},
            documentElement:{dataset:{restoreLanguage:'false'}},
        },
        window:{
            matchMedia: () => ({matches:false, addEventListener: () => {}}),
            addEventListener: (name, callback) => events.set(name, [...(events.get(name) ?? []), callback]),
        },
    });
    return {
        field, toggle, attributes, form, button, label, formAttributes, clicks, confirmationField, confirmationToggle, confirmationAttributes,
        click: () => clicks.get('click')(),
        clickConfirmation: () => confirmationClicks.get('click')(),
        submit: event => submits.get('submit')(event),
        emit: name => events.get(name)?.forEach(callback => callback({persisted:true})),
    };
}

test('password visibility and accessible action labels toggle without changing the entered password', () => {
    const login = openLogin();
    assert.equal(login.toggle.hidden, false);
    login.click();
    assert.equal(login.field.type, 'text');
    assert.equal(login.toggle.textContent, 'Sembunyikan');
    assert.equal(login.attributes.get('aria-label'), 'Sembunyikan kata sandi');
    login.click();
    assert.equal(login.field.type, 'password');
    assert.equal(login.toggle.textContent, 'Tampilkan');
    assert.equal(login.attributes.get('aria-label'), 'Tampilkan kata sandi');
    assert.equal(login.field.value, 'TestingPassword123');
});

test('leaving the page masks an exposed password before it enters browser history', () => {
    const login = openLogin();
    login.click();
    login.emit('pagehide');
    assert.equal(login.field.type, 'password');
    assert.equal(login.toggle.textContent, 'Tampilkan');
});

test('the toggle stays hidden when its password input is unavailable', () => {
    const login = openLogin({fieldExists:false});
    assert.equal(login.toggle.hidden, true);
    assert.equal(login.clicks.has('click'), false);
});

test('submitting shows progress and prevents a repeated submission without disabling the password field', () => {
    const login = openLogin();
    let prevented = 0;
    const event = {preventDefault: () => prevented++};
    login.submit(event);
    assert.equal(login.button.disabled, true);
    assert.equal(login.label.textContent, 'Memproses…');
    assert.equal(login.formAttributes.get('aria-busy'), 'true');
    assert.equal(prevented, 0);
    assert.equal(login.field.disabled, undefined);
    login.submit(event);
    assert.equal(prevented, 1);
});

test('returning through browser history restores a working sign-in button', () => {
    const login = openLogin();
    login.submit({preventDefault: () => {}});
    login.emit('pageshow');
    assert.equal(login.button.disabled, false);
    assert.equal(login.label.textContent, 'Masuk');
    assert.equal(login.form.dataset.submitting, 'false');
    assert.equal(login.formAttributes.has('aria-busy'), false);
});

test('registration password controls work independently and both mask when leaving the page', () => {
    const registration = openLogin({registration:true});
    registration.clickConfirmation();
    assert.equal(registration.confirmationField.type, 'text');
    assert.equal(registration.field.type, 'password');
    assert.equal(registration.confirmationAttributes.get('aria-label'), 'Sembunyikan konfirmasi kata sandi');
    registration.click();
    assert.equal(registration.field.type, 'text');
    registration.emit('pagehide');
    assert.equal(registration.field.type, 'password');
    assert.equal(registration.confirmationField.type, 'password');
    assert.equal(registration.confirmationField.value, 'TestingPassword123');
});

test('registration progress uses its own wording and the button works again after browser back', () => {
    const registration = openLogin({registration:true});
    registration.submit({preventDefault: () => {}});
    assert.equal(registration.label.textContent, 'Membuat akun…');
    assert.equal(registration.button.disabled, true);
    registration.emit('pageshow');
    assert.equal(registration.label.textContent, 'Buat Akun');
    assert.equal(registration.button.disabled, false);
});
