import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const source = readFileSync(new URL('../resources/invitations/themes/adat/warm-narrative/src/lib/motion-preference.ts', import.meta.url), 'utf8');
const { motionPreference } = await import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64'));

test('following the device leaves motion enabled unless reduced motion is requested', () => {
    assert.deepEqual(motionPreference(null, false), {enabled:true, mode:'user', attribute:'user'});
    assert.deepEqual(motionPreference(undefined, true), {enabled:false, mode:'user', attribute:'user'});
});

test('an explicit animation choice enables falling flowers even on a reduced-motion device', () => {
    assert.deepEqual(motionPreference(true, true), {enabled:true, mode:'never', attribute:'full'});
});

test('disabling animation disables both Framer effects and decorative CSS motion', () => {
    assert.deepEqual(motionPreference(false, false), {enabled:false, mode:'always', attribute:'reduced'});
    assert.deepEqual(motionPreference(false, true), {enabled:false, mode:'always', attribute:'reduced'});
});
