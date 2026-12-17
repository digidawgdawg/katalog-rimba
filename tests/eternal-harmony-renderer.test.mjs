import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { buildIcs, countdownState, initials, visibleEvents, visibleSections } from '../resources/invitations/themes/adat/eternal-harmony/src/lib/presentation.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/adat/eternal-harmony');
const runtime = createRequire(path.join(root, 'resources/js/build/package.json'));
const ts = runtime('typescript'), React = runtime('react');
const { renderToStaticMarkup } = runtime('react-dom/server');
const manifest = JSON.parse(fs.readFileSync(path.join(source, 'template.manifest.json'), 'utf8'));
const example = () => JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json'), 'utf8'));

function load(file, cache = new Map()) {
    if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8'));
    if (cache.has(file)) return cache.get(file).exports;
    const module = { exports: {} };
    cache.set(file, module);
    const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file.replace(/\.mjs$/, '.ts'), compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
    const require = name => {
        if (!name.startsWith('.')) return runtime(name);
        const base = path.resolve(path.dirname(file), name);
        const target = [base, base + '.ts', base + '.tsx', base + '.mjs', base + '.json'].find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
        if (!target) throw Error('Missing module: ' + name);
        return load(target, cache);
    };
    vm.runInNewContext(output, { module, exports: module.exports, require, URL, URLSearchParams, Intl, console, process: { env: { NEXT_PUBLIC_RENDERER_BASE: '/assets/renderers/eternal-harmony' } } }, { filename: file });
    return module.exports;
}

test('the sample config passes the renderer boundary and keeps the fixed story order', () => {
    const { isInvitationConfig } = load(path.join(source, 'src/lib/validate-config.ts'));
    const config = example();
    assert.equal(isInvitationConfig(config), true);
    assert.equal(isInvitationConfig({ ...config, templateId: 'lentera-xi-scroll' }), false);
    assert.deepEqual(visibleSections(manifest, config, config.demoVideo), ['cover', 'hero', 'countdown', 'quote', 'greeting', 'gallery', 'video', 'akad', 'dresscode', 'extras', 'lovestory', 'gift', 'guestinfo', 'rsvp', 'thanks', 'closing']);
});

test('composed sections follow their source flag and empty optional features stay hidden', () => {
    const config = example();
    config.sections.enabled = { ...config.sections.enabled, cover: false, closing: false, gift: false };
    config.gallery = [];
    config.couple.quote = '';
    const ids = visibleSections(manifest, config, null);
    for (const id of ['cover', 'hero', 'closing', 'thanks', 'gift', 'gallery', 'quote', 'video']) assert.equal(ids.includes(id), false, id);
    assert.ok(ids.includes('greeting'));
});

test('package rights gate story, dress code and itinerary', () => {
    const config = example();
    config.entitlements = { ...config.entitlements, story: false, customStyle: false, video: false };
    const ids = visibleSections(manifest, config, config.demoVideo);
    for (const id of ['lovestory', 'dresscode', 'extras', 'video']) assert.equal(ids.includes(id), false, id);
});

test('events are ordered by time and a reception without venue or date is skipped', () => {
    const config = example();
    assert.deepEqual(visibleEvents(config).map(([id]) => id), ['akad', 'resepsi']);
    config.events.resepsi = { ...config.events.resepsi, venue: '', startISO: '' };
    assert.deepEqual(visibleEvents(config).map(([id]) => id), ['akad']);
});

test('countdown phases never report negative values', () => {
    const start = '2027-06-27T10:00:00+07:00', end = '2027-06-27T21:00:00+07:00';
    assert.deepEqual(countdownState(start, end, Date.parse(start) - 90061000), { status: 'upcoming', days: 1, hours: 1, minutes: 1, seconds: 1 });
    assert.equal(countdownState(start, end, Date.parse(start) + 1).status, 'ongoing');
    assert.equal(countdownState(start, end, Date.parse(end)).status, 'finished');
    assert.equal(countdownState('bukan tanggal', end).status, 'invalid');
    assert.equal(countdownState(end, start).status, 'invalid');
});

test('calendar file is UTC, CRLF separated and escapes text', () => {
    const config = example();
    const ics = buildIcs([{ ...config.events.akad, venue: 'Balai, Harmoni; Utama' }], config.couple, new Date('2026-12-10T00:00:00Z'));
    assert.ok(ics.includes('\r\nDTSTART:20270627T030000Z\r\n'));
    assert.ok(ics.includes('LOCATION:Balai\\, Harmoni\\; Utama'));
    assert.equal(ics.split('\r\n').every(line => !line.includes('\n')), true);
    assert.equal(buildIcs([{ ...config.events.akad, startISO: '' }], config.couple), '');
});

test('initials handle short and long names', () => {
    assert.equal(initials('clara wijaya putri'), 'CW');
    assert.equal(initials('  '), '·');
});

test('every section renders statically, escapes guest text and shows fallbacks without photos', () => {
    const RenderSection = load(path.join(source, 'src/components/RenderSection.tsx')).default;
    const config = example();
    config.gallery = [];
    const markup = id => renderToStaticMarkup(React.createElement(RenderSection.type ?? RenderSection, { id, config, locale: 'id', mode: 'public', guest: '<b>Tamu</b>', videoUrl: config.demoVideo, submitResponse: async () => {}, navigate: () => {} }));
    for (const { id } of manifest.sections) assert.equal(typeof markup(id), 'string', id);
    assert.ok(markup('cover').includes('&lt;b&gt;Tamu&lt;/b&gt;'));
    assert.ok(markup('hero').includes('eh-name-seal'));
    assert.ok(markup('akad').includes('Penghormatan dan ungkapan terima kasih'));
    assert.ok(markup('gift').includes('Salin nomor rekening'));
    assert.ok(!markup('video').includes('<video'), 'the player loads only after a tap');
});

test('every artwork the components name is packaged, present and at its required resolution', () => {
    const assets = JSON.parse(fs.readFileSync(path.join(source, 'assets.manifest.json'), 'utf8')).assets;
    const ornaments = fs.readFileSync(path.join(source, 'src/components/Ornaments.tsx'), 'utf8');
    const names = /export type ArtName = ([^;]+);/.exec(ornaments)[1].match(/"([a-z-]+)"/g).map(name => name.slice(1, -1));
    for (const name of names) {
        const entry = assets.find(asset => asset.id === name);
        assert.ok(entry, `${name} is in assets.manifest.json`);
        assert.ok(fs.existsSync(path.join(source, 'public', entry.file)), `${entry.file} exists`);
        assert.equal(entry.status, 'ok', `${name} is ${entry.status}`);
        assert.ok(entry.width >= entry.required[0] && entry.height >= entry.required[1], `${name} is ${entry.width}x${entry.height}`);
    }
});

test('the paper is one fixed sheet: rooms carry no background of their own', () => {
    const css = fs.readFileSync(path.join(source, 'src/app/globals.css'), 'utf8');
    assert.match(css, /\.eh-paper\{position:absolute;inset:0/);
    for (const [, rule] of css.matchAll(/\.eh-section-[a-z]+>div\{([^}]*)\}/g)) assert.doesNotMatch(rule, /background/, rule);
});

test('the motion hook never animates a section and decorative pieces declare their own reveal', () => {
    const hook = fs.readFileSync(path.join(source, 'src/lib/useHarmonyMotion.ts'), 'utf8');
    assert.match(hook, /target\.matches\("section,/);
    const RenderSection = load(path.join(source, 'src/components/RenderSection.tsx')).default;
    const config = example();
    const markup = id => renderToStaticMarkup(React.createElement(RenderSection.type ?? RenderSection, { id, config, locale: 'id', mode: 'public', guest: 'Tamu', videoUrl: config.demoVideo, submitResponse: async () => {}, navigate: () => {} }));
    const cover = markup('cover');
    const delays = [...cover.matchAll(/data-eh-delay="(\d+)"/g)].map(match => Number(match[1]));
    assert.ok(delays.length >= 8, 'the first page builds in steps');
    assert.match(cover, /eh-cover-landscape[^"]*" aria-hidden="true" data-eh-reveal="zoom-out" data-eh-duration="\d+" data-eh-delay="0"/, 'the scenery is the first thing seen through the parted doors');
    const names = Number(cover.match(/eh-cover-names" data-eh-reveal="zoom-in" data-eh-duration="\d+" data-eh-delay="(\d+)"/)?.[1]);
    const button = Number(cover.match(/eh-cover-next" data-eh-reveal="fade-up" data-eh-duration="\d+" data-eh-delay="(\d+)"/)?.[1]);
    assert.ok(delays.filter(delay => delay < names).length >= 8 && names < button, 'the names come after the artwork and before the button, one piece at a time');
    assert.ok(button + 1000 <= 3500, 'the whole first page has built within about three and a half seconds of the doors parting');
    assert.match(markup('akad'), /eh-lantern[^"]*" aria-hidden="true" data-eh-reveal="zoom-in-down" data-eh-duration="2500"/, 'lanterns drop in like the reference Orn-21');
    assert.match(markup('akad'), /eh-events-pine[^"]*" aria-hidden="true" data-eh-reveal="zoom-out-up"/);
    assert.match(markup('greeting'), /data-eh-ambient="[345]"/, 'goyang runs at 3, 4 or 5 seconds');
});
