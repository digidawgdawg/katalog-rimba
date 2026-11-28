import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { buildRenderers, prepareStylesheet } from '../resources/js/build/build-renderers.mjs';

test('nonblocking font loading removes the whole font import including semicolons inside its URL', () => {
    const css = '@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500&family=Lora:wght@400;500&display=swap");\n@import "tailwindcss";\n.title { font-family: Lora; }';
    const result = prepareStylesheet(css, path.resolve('theme'));
    assert.equal(result, '\n@import "tailwindcss";\n.title { font-family: Lora; }');
});

test('Tailwind scans the real theme and shared components while preserving source exclusions', () => {
    const source = path.resolve('theme');
    const css = '@source "../";\n@source "../../shared";\n@source not "../**/*.test.mjs";';
    const result = prepareStylesheet(css, source);
    assert.ok(result.includes('@source ' + JSON.stringify(path.resolve(source, 'src').replaceAll('\\', '/'))));
    assert.ok(result.includes('@source ' + JSON.stringify(path.resolve(source, 'shared').replaceAll('\\', '/'))));
    assert.ok(result.includes('@source not "../**/*.test.mjs";'));
});

test('unknown renderer keys are rejected before loading dependencies or touching output files', async () => {
    await assert.rejects(buildRenderers(['../unknown']), /Unknown renderer selection/);
    await assert.rejects(buildRenderers([]), /Unknown renderer selection/);
});

test('relative shared CSS imports resolve against the real theme source instead of its private runtime', () => {
    const source = path.resolve('resources/invitations/themes/minimalist/noir-vow');
    const css = '@import "tailwindcss";\n@import "../../../../../_shared/styles/minimalist-gallery.css";';
    const result = prepareStylesheet(css, source);
    assert.ok(result.includes('@import "tailwindcss";'));
    assert.ok(result.includes('@import ' + JSON.stringify(path.resolve('resources/invitations/_shared/styles/minimalist-gallery.css').replaceAll('\\', '/')) + ';'));
});
