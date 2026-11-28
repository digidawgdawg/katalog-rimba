import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {collectInvitationCopy} from '../resources/js/build/invitation-copy-registry.mjs';
const require = createRequire(new URL('../resources/js/build/package.json', import.meta.url));
const ts = require('typescript');

test('registry collects rendered labels and preserves section and language metadata without exposing source internals', () => {
    const source = `const translations = {id: {gallery: "Kenangan kami", attendance: "Apakah Anda hadir?", rsvp: "RSVP"}, en: {gallery: "Our memories", attendance: "Will you attend?", rsvp: "RSVP"}}; const internalClass = "grid grid-cols-2"; const token = "private-example"; export const View = () => <a className={internalClass} href="https://example.com">Lihat lokasi</a>;`;
    const fields = collectInvitationCopy(ts, source, 'i18n.tsx');
    assert.deepEqual(fields.find(field => field.original === 'Kenangan kami'), {original:'Kenangan kami', section:'gallery', locale:'id'});
    assert.deepEqual(fields.find(field => field.original === 'Will you attend?'), {original:'Will you attend?', section:'rsvp', locale:'en'});
    assert.equal(fields.find(field => field.original === 'RSVP').locale, undefined);
    assert.ok(fields.some(field => field.original === 'Lihat lokasi'));
    assert.ok(fields.every(field => !['grid grid-cols-2', 'private-example', 'https://example.com'].includes(field.original)));
});
