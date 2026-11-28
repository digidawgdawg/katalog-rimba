import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const source = readFileSync(new URL('../resources/invitations/themes/adat/warm-narrative/src/lib/image-source.ts', import.meta.url), 'utf8');
const { imageSource } = await import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64'));

test('missing photos never produce an empty src attribute', () => {
    for (const value of ['', '  ', '\n', null, undefined]) {
        assert.equal(imageSource(value), undefined);
    }
});

test('real uploaded and original demo photo sources remain available', () => {
    assert.equal(imageSource(' /invitations/1/media/0 '), '/invitations/1/media/0');
    assert.equal(imageSource('https://images.example/photo.webp'), 'https://images.example/photo.webp');
});
