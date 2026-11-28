import test from 'node:test';
import assert from 'node:assert/strict';
import {setInvitationTextOverrides, editableHostProps} from '../resources/invitations/_shared/lib/editable-copy.mjs';

test('plain text customization reaches motion components without changing links or styles', () => {
    setInvitationTextOverrides({'Kisah Kami': 'Perjalanan Kita', 'Lihat lokasi': '<b>Ke lokasi</b>'});
    const MotionHeading = () => null;
    assert.equal(editableHostProps(MotionHeading, {children: 'Kisah Kami'}).children, 'Perjalanan Kita');
    const props = editableHostProps('a', {href: 'https://maps.google.com', children: 'Lihat lokasi', className: 'Kisah Kami'});
    assert.equal(props.children, '<b>Ke lokasi</b>', 'React receives a string, never executable markup.');
    assert.equal(props.href, 'https://maps.google.com');
    assert.equal(props.className, 'Kisah Kami');
});

test('blank overrides restore originals and a new invitation clears previous text choices', () => {
    setInvitationTextOverrides({'Kisah Kami': '   '});
    assert.equal(editableHostProps('h2', {children: 'Kisah Kami'}).children, 'Kisah Kami');
    setInvitationTextOverrides({'Kisah Kami': 'Cerita'});
    assert.equal(editableHostProps('h2', {children: 'Kisah Kami'}).children, 'Cerita');
    setInvitationTextOverrides(undefined);
    assert.equal(editableHostProps('h2', {children: 'Kisah Kami'}).children, 'Kisah Kami');
});
