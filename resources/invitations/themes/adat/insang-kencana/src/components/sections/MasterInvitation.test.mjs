import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const framer = require('framer-motion');
const sourceRoot = fileURLToPath(new URL('../../', import.meta.url));
const cache = new Map();

function loadComponent(filename) {
    const full = path.join(sourceRoot, filename);
    if (cache.has(full)) return cache.get(full).exports;
    const code = ts.transpileModule(readFileSync(full, 'utf8'), {
        compilerOptions:{module:ts.ModuleKind.CommonJS, jsx:ts.JsxEmit.ReactJSX, esModuleInterop:true},
    }).outputText;
    const module = {exports:{}};
    cache.set(full, module);
    const localRequire = specifier => {
        if (specifier === 'next/navigation') return {useSearchParams:()=>new URLSearchParams('to=Nama+Tamu')};
        if (specifier === 'framer-motion') return {
            ...framer, useInView:() => true, useReducedMotion:() => false,
            useScroll:() => ({scrollYProgress:framer.motionValue(0)}),
        };
        if (!specifier.startsWith('@/') && !specifier.startsWith('.')) return require(specifier);
        if (specifier.endsWith('.mjs') || specifier.endsWith('.json')) return require(path.resolve(path.dirname(full), specifier));
        const base = specifier.startsWith('@/') ? path.join(sourceRoot, specifier.slice(2)) : path.resolve(path.dirname(full), specifier);
        for (const extension of ['.tsx', '.ts']) {
            try { return loadComponent(path.relative(sourceRoot, base + extension)); }
            catch (error) { if (error.code !== 'ENOENT') throw error; }
        }
        throw new Error(`Local component not found: ${specifier}`);
    };
    runInNewContext(code, {require:localRequire, module, exports:module.exports, process, console, URL, URLSearchParams});
    return module.exports;
}



const {renderSection} = loadComponent('components/RenderSection.tsx');
const {default:SlideshowEngine} = loadComponent('../../../../_shared/components/SlideshowEngine.tsx');
const config = JSON.parse(readFileSync(path.join(sourceRoot,'../invitation.config.json'),'utf8'));
const manifest = JSON.parse(readFileSync(path.join(sourceRoot,'../template.manifest.json'),'utf8'));
const render = (id, data=config) => renderToStaticMarkup(renderSection(id,data));

test('every master slide renders with its complete local ornament kit', () => {
  const missing = new Set();
  for (const slide of manifest.slides) {
    for (const match of render(slide.id).matchAll(/src="(\/images\/[^"?]+)"/g)) {
      try {readFileSync(path.join(sourceRoot,'../public',match[1]));} catch {missing.add(match[1]);}
    }
  }
  assert.deepEqual([...missing],[]);
});

test('cover, greeting, closing and portraits use customer data safely', () => {
  const data=structuredClone(config);
  data.coverTitle='Janji <selamanya>';
  data.greeting={heading:'Salam Nadia',text:'Mari hadir bersama keluarga.'};
  data.closing={heading:'Sampai jumpa',text:'Doa Anda berarti.',source:'Arif & Nadia'};
  data.couple.bride={name:'Nadia',fullName:'Nadia Putri',parents:'Putri Bapak Hasan',photo:'',instagram:'@nadia'};
  assert.match(render('cover',data),/Janji &lt;selamanya&gt;/);
  assert.match(render('greeting',data),/Salam Nadia/);
  assert.match(render('closing',data),/Doa Anda berarti/);
  const people=render('couple',data);
  assert.match(people,/https:\/\/www.instagram.com\/nadia\//);
  assert.match(people,/Putri Bapak Hasan/);
  assert.doesNotMatch(people,/src=""/);
});

test('all gallery photos have a lightbox action and blank sources are skipped', () => {
  const data=structuredClone(config);
  data.gallery=Array.from({length:26},(_,i)=>({src:'https://example.test/'+i+'.jpg',alt:'Momen '+i}));
  data.gallery.push({src:'',alt:'Kosong'});
  const html=render('gallery',data);
  assert.equal((html.match(/aria-label="Perbesar /g)||[]).length,26);
  assert.doesNotMatch(html,/src=""/);
  assert.equal((html.match(/class="ik-photo-frame"/g)||[]).length,26);
});

test('Kencana correspondence preserves the guest and personalized message', () => {
  const data=structuredClone(config);
  data.greeting={heading:'Untuk Sahabat',text:'Sampai jumpa <di rumah>.'};
  const html=render('greeting',data);
  assert.match(html,/Untuk Sahabat/);
  assert.match(html,/Nama Tamu/);
  assert.match(html,/Sampai jumpa &lt;di rumah&gt;/);
  assert.match(html,/data-kencana-reveal="letter"/);
  assert.doesNotMatch(html,/data-kencana-state="pending"/);
});

test('story chapters preserve local media, skip empty photos, and escape their text', () => {
  const data=structuredClone(config);
  data.loveStory=[
    {chapter:'Awal <bertemu>',year:'2021',description:'Cerita <kami>.',image:'/invitations/1/media/first.webp'},
    {chapter:'Melangkah bersama',year:'2024',description:'Tanpa foto.',image:''},
    {chapter:'Janji',year:'2026',description:'Tetap aman.',image:'javascript:alert(1)'},
  ];
  const html=render('lovestory',data);
  assert.match(html,/src="\/invitations\/1\/media\/first.webp"/);
  assert.equal((html.match(/class="ik-chapter"/g)||[]).length,3);
  assert.equal((html.match(/class="ik-photo-frame"/g)||[]).length,1);
  assert.match(html,/Awal &lt;bertemu&gt;/);
  assert.match(html,/Cerita &lt;kami&gt;/);
  assert.doesNotMatch(html,/javascript:|src=""/);
});

test('empty dates do not produce invalid countdowns, calendar links or map frames', () => {
  const data=structuredClone(config);data.weddingDate='';
  data.events.akad={title:'Akad',date:'Tanggal akan diumumkan',day:'',time:'',venue:'',address:'',mapsUrl:'',embedUrl:'',startISO:'',endISO:''};
  assert.doesNotMatch(render('cover',data),/Invalid Date|NaN/);
  assert.doesNotMatch(render('akad',data),/calendar.google.com|src=""|<iframe/);
});

test('catalog RSVP is disabled and cannot claim a response was stored', () => {
  const html=render('rsvp');assert.match(html,/preview/);assert.match(html,/disabled/);
  assert.doesNotMatch(html,/Konfirmasi Anda telah kami terima/);
});

test('the shared engine exposes one active slide and the Insang version', () => {
  const html=renderToStaticMarkup(React.createElement(SlideshowEngine,{manifest,config,renderSlide:slide=>renderSection(slide.id,config)}));
  assert.match(html,/data-template-version="1.0.0"/);
  assert.equal((html.match(/data-slide-id=/g)||[]).length,1);
  assert.match(html,/Buka undangan/);
});

test('theme palettes and font choices update real Insang tokens and reject injected CSS', () => {
  const {appearanceVariables} = loadComponent('lib/invitation-appearance.ts');
  const result=appearanceVariables({palette:{bg:'#faf7f0',text:'#3f372c',gold:'#806334'},fontFamily:'"Playfair Display SC", Georgia, serif'});
  assert.equal(result['--bg'],'#faf7f0');
  assert.equal(result['--accent'],'#806334');
  assert.equal(result['--text'],'#3f372c');
  assert.match(result['--font-display'],/Playfair Display SC/);
  assert.equal(Object.keys(appearanceVariables({accent:'red;display:none',fontFamily:'x;display:none'})).length,0);
});
