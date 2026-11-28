import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

const theme = new URL('../resources/invitations/themes/elegant/twilight-castle/', import.meta.url);
const digest = path => crypto.createHash('sha256').update(fs.readFileSync(new URL(path, theme))).digest('hex').toUpperCase();

test('Twilight migration preserves the original public assets and CDN resolver byte for byte', () => {
    assert.deepEqual(fs.readdirSync(new URL('public/', theme)), ['icon.png']);
    assert.equal(digest('public/icon.png'), '21A58EC7BAF48860461DD4989F401740F33680C93E82AEF0F53C839859A4884A');
    assert.equal(digest('src/lib/assets.ts'), 'E2AB4D299B9FAB0C3CDBB9C72DA9339F4BAF20075688783FBB3FFE06B2FB9F4B');
});
