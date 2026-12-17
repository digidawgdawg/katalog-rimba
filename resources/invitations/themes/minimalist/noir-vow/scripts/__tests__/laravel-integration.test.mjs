import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);
const ts = require('typescript'), React = require('react'), framer = require('framer-motion');
const { renderToStaticMarkup } = require('react-dom/server');
const root = fileURLToPath(new URL('../../src/', import.meta.url));
const modules = new Map();
function load(relative) {
    const filename = path.resolve(root, relative);
    if (modules.has(filename)) return modules.get(filename).exports;
    const source = fs.readFileSync(filename, 'utf8');
    const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
    const module = { exports: {} }; modules.set(filename, module);
    const localRequire = name => {
        if (name === 'next/navigation') return { useSearchParams: () => new URLSearchParams('to=Nama+Tamu') };
        if (name === 'framer-motion/client') return framer.motion;
        if (name === 'framer-motion') return { ...framer, useInView: () => true, useReducedMotion: () => false };
        if (!name.startsWith('@/') && !name.startsWith('.')) return require(name);
        const base = name.startsWith('@/') ? path.join(root, name.slice(2)) : path.resolve(path.dirname(filename), name);
        if (/\.(mjs|json)$/.test(base)) return require(base);
        for (const extension of ['.tsx', '.ts']) if (fs.existsSync(base + extension)) return load(base + extension);
        throw new Error('Missing module: ' + base);
    };
    runInNewContext(code, { require: localRequire, module, exports: module.exports, process, console, URL, URLSearchParams });
    return module.exports;
}
const config = JSON.parse(fs.readFileSync(path.join(root, '../invitation.config.json'), 'utf8'));
const render = (filename, props) => renderToStaticMarkup(React.createElement(load(filename).default, props));

test('edited headings, copy, portraits and Instagram reach the original sections without empty image sources', () => {
    const couple = structuredClone(config.couple);
    couple.bride = { name: 'Nadia', fullName: 'Nadia <Putri>', photo: '', instagram: '@nadia', parents: 'Putri Bapak Hasan' };
    const people = render('components/sections/CoupleSection.tsx', { couple });
    assert.match(people, /Nadia &lt;Putri&gt;/);
    assert.match(people, /https:\/\/www.instagram.com\/nadia\//);
    assert.doesNotMatch(people, /src=""/);
    assert.match(render('components/sections/CoverSection.tsx', { couple, weddingDate: '', title: 'Hari Bahagia' }), /Hari Bahagia/);
    assert.match(render('components/sections/GreetingSection.tsx', { couple, greeting: { heading: 'Salam Nadia', text: 'Mari rayakan bersama.' } }), /Mari rayakan bersama\./);
    assert.match(render('components/sections/ClosingSection.tsx', { couple, closing: { heading: 'Sampai jumpa', text: 'Doa Anda berarti.' } }), /Doa Anda berarti\./);
});

test('an unset wedding date never displays Invalid Date and ISO dates produce valid calendar links', () => {
    const cover = render('components/sections/CoverSection.tsx', { couple: config.couple, weddingDate: '' });
    assert.doesNotMatch(cover, /Invalid Date|NaN/);
    const event = { ...config.events.akad, startISO: '2027-06-20T09:00:00+07:00', endISO: '2027-06-20T11:00:00+07:00', embedUrl: '' };
    assert.match(render('components/sections/EventSection.tsx', { couple: config.couple, event, index: 0, sectionId: 'akad' }), /20270620T020000Z/);
});

test('the private editor bypasses the opening gate and does not render disabled premium sections', () => {
    const data = structuredClone(config);
    for (const id of ['lovestory', 'rundown', 'turut', 'gift']) data.sections.enabled[id] = false;
    data.rsvp = null;
    data.music = { src: '', file: '' };
    const html = render('components/shared/InvitationExperience.tsx', { config: data, initiallyOpen: true });
    assert.doesNotMatch(html, /Ketuk untuk membuka undangan|id="lovestory"|id="rundown"|id="turut"|id="gift"/);
    assert.match(html, /Simulasi RSVP\. Respons tidak dikirim atau disimpan/);
    assert.doesNotMatch(html, /Konfirmasi kehadiran tersedia pada undangan yang telah diterbitkan/);
    assert.doesNotMatch(html, /Putar musik|Jeda musik/);
});

test('a permitted customer video is presented without replacing the original local assets', () => {
    const html = render('components/shared/InvitationExperience.tsx', { config, initiallyOpen: true, videoUrl: 'https://example.test/wedding.mp4' });
    assert.match(html, /id="video"/);
    assert.match(html, /https:\/\/example.test\/wedding.mp4/);
    assert.ok(fs.existsSync(path.join(root, '../public/images/AmbientLoop.mp4')), 'The original ambient asset is retained.');
    assert.ok(fs.existsSync(path.join(root, '../public/images/couple-film.mp4')), 'The supplied couple film is available locally.');
    assert.equal((html.match(/src="https:\/\/example.test\/wedding.mp4"/g) ?? []).length, 4, 'Customer footage is used by the framed cover, both backdrops and the playable video section.');
});
