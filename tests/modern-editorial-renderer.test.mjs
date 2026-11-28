import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { appearanceVariables, calendarUrl, copy, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/minimalist/modern-editorial-slideshow/src/lib/presentation.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/minimalist/modern-editorial-slideshow');
const runtime = createRequire(path.join(root, 'resources/js/build/package.json'));
const ts = runtime('typescript'), React = runtime('react');
const { renderToStaticMarkup } = runtime('react-dom/server');
const example = () => JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json'), 'utf8'));

function modules(overrides = {}, globals = {}) {
  const cache = new Map();
  function load(file) {
    if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8'));
    if (cache.has(file)) return cache.get(file).exports;
    const module = { exports: {} }; cache.set(file, module);
    const result = ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file.replace(/\.mjs$/, '.ts'), compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } });
    function require(name) {
      if (name in overrides) return overrides[name];
      if (name.startsWith('.')) {
        const base = path.resolve(path.dirname(file), name);
        const target = [base, base + '.ts', base + '.tsx', base + '.mjs', base + '.json'].find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
        if (!target) throw Error('Missing module: ' + name);
        return load(target);
      }
      return runtime(name);
    }
    vm.runInNewContext(result.outputText, { module, exports: module.exports, require, URL, URLSearchParams, Intl, console, process: { env: { RIMBA_BUNDLED_RENDERER: '1' } }, ...globals }, { filename: file });
    return module.exports;
  }
  return { load, component: file => load(path.join(source, 'src', file)).default };
}
function find(tree, match) {
  if (!tree || typeof tree !== 'object') return null;
  if (match(tree)) return tree;
  return React.Children.toArray(tree.props?.children).map(child => find(child, match)).find(Boolean);
}

test('customer URLs reject executable schemes and preserve valid media, maps and Instagram usernames', () => {
  for (const value of ['javascript:alert(1)', 'data:text/html,test', '//evil.test', '/\\evil.test', 'https://u:p@evil.test/a', '\nhttps://evil.test']) assert.equal(safeUrl(value, true), '');
  assert.equal(safeUrl('/invitations/2/media/1', true), '/invitations/2/media/1');
  assert.equal(safeUrl('http://127.0.0.1:8000/invitations/2/media/1', true), 'http://127.0.0.1:8000/invitations/2/media/1');
  assert.equal(safeUrl('http://example.com/image.jpg', true), '');
  assert.equal(instagramUrl('@nadia.putri'), 'https://www.instagram.com/nadia.putri/');
  assert.equal(instagramUrl('https://instagram.com.evil.test/person'), '');
  assert.equal(instagramUrl('javascript:alert(1)'), '');
});

test('calendar uses real event instants; invalid dates and elapsed countdowns remain safe', () => {
  const c = example(), url = new URL(calendarUrl(c.events.akad, c.couple));
  assert.equal(url.searchParams.get('dates'), '20271212T020000Z/20271212T040000Z');
  assert.equal(calendarUrl({ ...c.events.akad, startISO: 'invalid' }, c.couple), '');
  assert.equal(formatDate('invalid', 'en'), 'Date to be announced');
  assert.equal(countdown('invalid'), null);
  assert.deepEqual(countdown('2020-01-01T00:00:00Z', Date.now()), [0,0,0,0]);
});

test('theme changes affect surfaces and headings while rejecting injected CSS', () => {
  const variables = appearanceVariables({ palette: { bg: '#eef4ee', surface: '#dce8dc', gold: '#376436' }, fontFamily: 'Playfair Display SC, Georgia, serif' });
  assert.equal(variables['--bg'], '#eef4ee'); assert.equal(variables['--surface'], '#dce8dc'); assert.equal(variables['--accent'], '#376436');
  assert.equal(variables['--font-display'], 'Playfair Display SC, Georgia, serif');
  assert.deepEqual(appearanceVariables({ palette: { bg: 'url(https://evil.test)' }, fontFamily: 'serif;display:none' }), {});
  const { load } = modules();
  const { buildCssVars } = load(path.join(source, 'src/lib/css-vars.ts'));
  assert.ok(buildCssVars(example().theme).includes('--surface2:#E5DBCA'));
});

test('every slide renders edited content safely in both languages without missing media or demo substitution', () => {
  const { component } = modules();
  const Render = component('components/RenderSection.tsx');
  const config = example();
  config.coverTitle = 'Hari Nadia & Arif'; config.couple.bride.name = '<script>alert(1)</script>';
  config.couple.bride.photo = ''; config.couple.groom.photo = ''; config.music.src = '';
  config.greeting.text = 'Salam dari pelanggan.'; config.closing.text = 'Pesan penutup pelanggan.';
  config.gallery = []; config.loveStory = [{ chapter: 'Kisah milik pelanggan', year: '', description: 'Pertemuan kami.', image: '' }];
  for (const locale of ['id', 'en']) {
    const manifest = JSON.parse(fs.readFileSync(path.join(source, 'template.manifest.json')));
    const html = manifest.slides.map(slide => renderToStaticMarkup(React.createElement(Render, { id: slide.id, config, locale, mode: 'private', guest: 'Tamu Istimewa', videoUrl: '/invitations/1/media/2', submitResponse: async () => {} }))).join('');
    for (const text of ['Salam dari pelanggan.', 'Pesan penutup pelanggan.', 'Tamu Istimewa', '/invitations/1/media/2', 'Kisah milik pelanggan']) assert.ok(html.includes(text), text);
    assert.doesNotMatch(html, /src=""|<script|demo-couple\.webp|demo-rings\.webp/);
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(html.includes(copy[locale].preview));
  }
});

test('gallery renders 35 authorized photos and accessible lightbox controls without truncation', () => {
  const Gallery = modules().component('components/sections/GallerySection.tsx');
  const photos = Array.from({ length: 35 }, (_, index) => ({ src: '/invitations/1/media/' + index, alt: 'Memory ' + index }));
  const html = renderToStaticMarkup(React.createElement(Gallery, { photos, locale: 'en' }));
  assert.equal((html.match(/data-minimalist-thumb=/g) ?? []).length, 35);
  assert.ok(html.includes('/invitations/1/media/34'));
  assert.ok(html.includes('Previous photo')); assert.ok(html.includes('<dialog'));
});

test('failed customer images retain an accessible frame and never show another couple', () => {
  const Photo = modules({ react: { ...React, useState: () => ['/missing.webp', () => {}] } }).component('components/Photo.tsx');
  const html = renderToStaticMarkup(React.createElement(Photo, { src: '/missing.webp', alt: 'Portrait of Nadia', fallback: 'N' }));
  assert.ok(html.includes('role="img"')); assert.ok(html.includes('Portrait of Nadia')); assert.ok(html.includes('>N</span>')); assert.doesNotMatch(html, /<img|demo-/);
});

test('lightbox swipes change its photo while vertical movement remains available for scrolling', () => {
  const changes = [];
  const fakeReact = { ...React, useEffect() {}, useState: () => [0, value => changes.push(value)], useRef: () => ({ current: null }) };
  const Gallery = modules({ react: fakeReact }).component('components/sections/GallerySection.tsx');
  const photos = [0,1,2].map(i => ({ src:'/photos/' + i, alt:'Photo ' + i }));
  const wrapper = Gallery({ photos, locale:'en' });
  const shared = find(wrapper, node => typeof node.type === 'function' && node.props?.prefix);
  const lightbox = shared.type(shared.props);
  const tree = lightbox.type(lightbox.props);
  const dialog = find(tree, node => node.props?.['data-gallery-image'] !== undefined);
  const event = (x,y) => ({ clientX:x, clientY:y, pointerType:'touch', isPrimary:true, target:{closest:()=>null} });
  dialog.props.onPointerDown(event(120,40)); dialog.props.onPointerUp(event(40,45));
  assert.deepEqual(changes, [1]);
  dialog.props.onPointerDown(event(120,40)); dialog.props.onPointerUp(event(110,140));
  assert.equal(changes.length, 1);
});

test('public RSVP waits for persistence, prevents duplicate submits and distinguishes server failure', async () => {
  for (const fail of [false, true]) {
    const changes = [], values = ['Tamu', 'yes', 2, 'Selamat!', 'idle', '']; let index = 0;
    const fakeReact = { ...React, useRef: () => ({ current: false }), useState: () => { const key = index++; return [values[key], value => changes.push([key, value])]; } };
    const RSVP = modules({ react: fakeReact }).component('components/sections/RSVPSection.tsx');
    const submissions = []; let finish;
    const tree = RSVP({ locale: 'id', mode: 'public', guest: 'Tamu', submitResponse: data => { submissions.push(data); return new Promise((resolve, reject) => { finish = () => fail ? reject(Error('Network error')) : resolve(); }); } });
    const form = find(tree, node => node.type === 'form');
    const pending = form.props.onSubmit({ preventDefault() {} });
    await form.props.onSubmit({ preventDefault() {} });
    assert.equal(submissions.length, 1); assert.equal(submissions[0].guests, 2);
    assert.equal(changes.some(([key,value]) => key === 4 && value === 'saved'), false);
    finish(); await pending;
    assert.equal(changes.some(([key,value]) => key === 4 && value === 'saved'), !fail);
    assert.equal(changes.some(([key,value]) => key === 4 && value === 'error'), fail);
  }
});

test('preview RSVP cannot persist even if its submit handler is called directly', async () => {
  for (const mode of ['catalog', 'private']) {
    let calls = 0;
    const fakeReact = { ...React, useRef: () => ({ current: false }), useState: initial => [initial, () => {}] };
    const RSVP = modules({ react: fakeReact }).component('components/sections/RSVPSection.tsx');
    const tree = RSVP({ locale: 'en', mode, guest: '', submitResponse: async () => { calls++; } });
    await find(tree, node => node.type === 'form').props.onSubmit({ preventDefault() {} });
    assert.equal(calls, 0);
  }
});

test('all authorized sections are readable from the first render without an opening or next button', () => {
  const {load}=modules();
  const Reader=load(path.join(root,'resources/invitations/_shared/components/SectionScrollEngine.tsx')).default;
  const config=example(),manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json')));
  const html=renderToStaticMarkup(React.createElement(Reader,{config,manifest,videoUrl:'/film',renderSlide:section=>React.createElement('p',null,section.title)}));
  assert.ok(html.includes('data-continuous-sections'));assert.ok(html.includes('data-scroll-reader'));
  for(const slide of manifest.slides){if(config.sections.enabled[slide.id]!==false)assert.ok(html.includes('data-slide-id="'+slide.id+'"'),slide.id);}
  assert.doesNotMatch(html, /master-open|master-navigation|aria-hidden|inert| hidden=/);
});

test('renderer policy rejects malformed or oversized data, forged sessions and expired channels', () => {
  const state = [], handlers = {}, timers = []; let refIndex = 0;
  const refs = [ {current:''}, {current:''}, {current:null}, {current:new Map()} ];
  const fakeReact = { ...React, useState: initial => [initial, value => state.push(value)], useRef: initial => { const ref = refs[refIndex++]; if (ref.current === null) ref.current = initial; return ref; }, useCallback: fn => fn, useEffect: fn => fn() };
  const parent = { postMessage() {} }, window = { parent, location: { origin:'http://127.0.0.1:8000' }, addEventListener: (name, fn) => { handlers[name] = fn; }, removeEventListener() {} };
  const { load } = modules({ react: fakeReact }, { window, location:{ search:'?channel=' + 'a'.repeat(40) }, document:{ referrer:'http://127.0.0.1:8000/preview/test' }, setInterval: () => 1, clearInterval() {}, setTimeout: (fn, delay) => { timers.push({fn,delay}); return 2; }, clearTimeout() {}, TextEncoder });
  const { isInvitationConfig } = load(path.join(source, 'src/lib/validate-config.ts'));
  assert.equal(isInvitationConfig(example()), true);
  const { useRimbaRenderer } = load(path.join(root, 'resources/invitations/_shared/lib/useRimbaRenderer.ts'));
  useRimbaRenderer('modern-editorial-slideshow', { maxPayloadBytes:1048576, sessionMaxAgeMs:10000, validateConfig:isInvitationConfig });
  const message = { type:'RIMBA_RENDERER_CONFIG', channel:'a'.repeat(40), mode:'public', config:example() };
  const send = (data, extra = {}) => handlers.message({ source:parent, origin:window.location.origin, data, ...extra });
  send(message, {origin:'https://evil.test'}); send(message, {source:{}}); send({...message, channel:'bad'});
  send({...message, config:{...example(), gallery:null}});
  send({...message, config:{...example(), coverTitle:'x'.repeat(1048576)}});
  assert.equal(state.length, 0);
  send(message); assert.equal(state.length, 1);
  timers.find(timer => timer.delay === 10000).fn();
  assert.equal(state.at(-1), null);
  send(message); assert.equal(state.length, 2);
});

test('audio is absent without an authorized source and never autoplays on mount', () => {
  const Music = modules().component('components/MusicPlayer.tsx');
  assert.equal(renderToStaticMarkup(React.createElement(Music, {src:'',locale:'id'})), '');
  const html = renderToStaticMarkup(React.createElement(Music, {src:'/music/2',locale:'en'}));
  assert.ok(html.includes('preload="none"')); assert.ok(html.includes('Play music')); assert.doesNotMatch(html, /autoplay/i);
});

test('media lifecycle waits for the opening gesture, pauses music for video and pauses hidden videos', async () => {
  const listeners = {}, cleanup = [], effects = [], events = [];
  let plays = 0, pauses = 0, hidden = false, observed;
  const element = { play: async () => { plays++; }, pause: () => { pauses++; }, closest: () => ({hasAttribute:()=>hidden}) };
  const fakeReact = { ...React, useRef: () => ({current:element}), useState: initial => [initial,()=>{}], useEffect: fn => { effects.push(fn); } };
  const document = { addEventListener: (type,fn) => { listeners[type]=fn; }, removeEventListener: type => { delete listeners[type]; }, dispatchEvent: event => events.push(event.type) };
  const { component, load } = modules({ react:fakeReact }, { document, CustomEvent: class {constructor(type){this.type=type;}}, MutationObserver: class {constructor(fn){observed=fn;} observe(){} disconnect(){} } });
  const Music = component('components/MusicPlayer.tsx');
  Music({ src:'/music/2', locale:'en' });
  cleanup.push(effects.pop()());
  assert.equal(plays,0);
  await listeners['invitation-open']();
  assert.equal(plays,1);
  listeners['invitation-video-play'](); assert.equal(pauses,1);
  const Video = component('components/sections/VideoSection.tsx');
  const tree = Video({src:'/invitations/1/media/2',locale:'en'});
  cleanup.push(effects.pop()());
  const VideoPlayer=load(path.join(root,'resources/invitations/_shared/components/InvitationVideo.tsx')).default;
  find(tree,node=>node.type===VideoPlayer).props.onPlay();
  assert.deepEqual(events,['invitation-video-play']);
  hidden=true; observed(); assert.equal(pauses,2);
  for (const dispose of cleanup) dispose();
  assert.equal(pauses,4); assert.equal(Object.keys(listeners).length,0);
});
