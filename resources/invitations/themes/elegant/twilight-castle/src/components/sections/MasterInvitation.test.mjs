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
const config=JSON.parse(readFileSync(path.join(sourceRoot,'../invitation.config.json'),'utf8'));
const manifest=JSON.parse(readFileSync(path.join(sourceRoot,'../template.manifest.json'),'utf8'));
const render=(id,data=config,options={})=>renderToStaticMarkup(renderSection(id,data,options));

test('every slide retains its original asset CDN rather than substituted images',()=>{
  const urls=new Set();for(const slide of manifest.slides){for(const match of render(slide.id).matchAll(/src="([^"]+\.webp)"/g))urls.add(match[1]);}
  assert.ok(urls.size>=8);
  assert.ok([...urls].every(url=>url.startsWith('https://assets-themes.rimba.io/dongeng/kisah/twilight-castle/')));
  assert.match(render('cover'),/DuniaIstana.webp/);assert.match(render('cover'),/GerbangDepan.webp/);
});

test('editable title, greeting, closing and couple profiles reach the original sections',()=>{
  const data=structuredClone(config);data.coverTitle='Janji <selamanya>';
  data.greeting={heading:'Salam bahagia',text:'Mari bersama keluarga.'};
  data.closing={heading:'Sampai jumpa',text:'Terima kasih atas doa Anda.',source:'Keluarga Nadia'};
  data.couple.bride={name:'Nadia',fullName:'Nadia Putri',parents:'Putri Bapak Hasan',photo:'',instagram:'@nadia'};
  assert.match(render('cover',data),/Janji &lt;selamanya&gt;/);assert.match(render('greeting',data),/Mari bersama keluarga/);
  assert.match(render('closing',data),/Terima kasih atas doa Anda/);
  assert.match(render('couple',data),/https:\/\/www.instagram.com\/nadia\//);
  assert.doesNotMatch(render('couple',data),/src=""/);
});

test('original gallery renders the complete permitted photo set and ignores blank images',()=>{
  const data=structuredClone(config);data.gallery=Array.from({length:26},(_,i)=>({src:'https://example.test/'+i+'.jpg',alt:'Momen '+i}));
  data.gallery.push({src:'',alt:'Kosong'});const html=render('gallery',data);
  assert.equal((html.match(/src="https:\/\/example.test\//g)||[]).length,26);assert.doesNotMatch(html,/src=""/);
});

test('empty dates cannot render invalid calendar actions or blank map frames',()=>{
  const data=structuredClone(config);data.weddingDate='';
  data.events.akad={title:'Akad',date:'Tanggal akan diumumkan',day:'',time:'',venue:'',address:'',mapsUrl:'',embedUrl:'',startISO:'',endISO:''};
  assert.doesNotMatch(render('cover',data),/Invalid Date|NaN/);assert.doesNotMatch(render('akad',data),/calendar.google.com|src=""|<iframe/);
});

test('preview RSVP cannot send while the published mode accepts the Laravel bridge callback',()=>{
  assert.match(render('rsvp'),/preview/);assert.match(render('rsvp'),/disabled/);
  const html=render('rsvp',config,{submitResponse:async()=>{}});assert.doesNotMatch(html,/Ini adalah preview desain/);
});

test('master navigation starts on one cover and video only renders when supplied',()=>{
  const html=renderToStaticMarkup(React.createElement(SlideshowEngine,{manifest,config,renderSlide:slide=>renderSection(slide.id,config)}));
  assert.equal((html.match(/data-slide-id=/g)||[]).length,1);assert.match(html,/data-template-version="1.0.0"/);
  assert.doesNotMatch(render('video'),/<video/);assert.match(render('video',config,{videoUrl:'https://example.test/movie.mp4'}),/<video/);
});

test('optional customer appearance maps to Twilight tokens without changing the original preset',()=>{
  const {appearanceVariables}=loadComponent('lib/invitation-appearance.ts');
  assert.equal(Object.keys(appearanceVariables({})).length,0);
  const variables=appearanceVariables({palette:{bg:'#faf7f0',goldLight:'#806334'},fontFamily:'"Playfair Display SC", Georgia, serif'});
  assert.equal(variables['--bg'],'#faf7f0');assert.equal(variables['--gold-light'],'#806334');assert.equal(variables['--accent-soft'],'#806334');
  assert.match(variables['--font-display'],/Playfair Display SC/);
  assert.equal(Object.keys(appearanceVariables({fontFamily:'x;display:none'})).length,0);
});
