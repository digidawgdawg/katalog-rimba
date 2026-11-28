import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

async function sourceModule(name) {
    const directory = name === 'instagram-profile' ? '_shared' : 'themes/adat/warm-narrative/src';
    const source = readFileSync(new URL(`../resources/invitations/${directory}/lib/${name}.ts`, import.meta.url), 'utf8');
    return import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
}
const { instagramProfile } = await sourceModule('instagram-profile');
const { appearanceVariables } = await sourceModule('invitation-appearance');

test('partner Instagram links use short labels and a canonical profile URL', () => {
    assert.deepEqual(instagramProfile('@sari.dewi'), {label:'@sari.dewi', href:'https://www.instagram.com/sari.dewi/'});
    assert.deepEqual(instagramProfile('https://www.instagram.com/liber_jaya/'), {label:'@liber_jaya', href:'https://www.instagram.com/liber_jaya/'});
    for (const value of ['', 'javascript:alert(1)', 'https://attacker.example/profile', 'https://instagram.com/p/photo/id', 'https://instagram.com@attacker.example/name']) {
        assert.equal(instagramProfile(value), null);
    }
});

test('a theme palette updates the background and surfaces with the matching text colors', () => {
    const variables = appearanceVariables({palette:{bg:'#f1f5ec', surface:'#e4ecdd', text:'#26332a', gold:'#4a603e'}});
    assert.equal(variables['--bg'], '#f1f5ec');
    assert.equal(variables['--surface'], '#e4ecdd');
    assert.equal(variables['--text'], '#26332a');
    assert.equal(variables['--gold'], '#4a603e');
});

test('registered font families work without falling back to only classic or modern', () => {
    assert.equal(appearanceVariables({fontFamily:'"Playfair Display SC", Georgia, serif'})['--font-playfair'], '"Playfair Display SC", Georgia, serif');
    assert.deepEqual(appearanceVariables({palette:{bg:'url(https://attacker.example)'}, fontFamily:'bad; color:red'}), {});
    assert.deepEqual(appearanceVariables({}), {});
});
