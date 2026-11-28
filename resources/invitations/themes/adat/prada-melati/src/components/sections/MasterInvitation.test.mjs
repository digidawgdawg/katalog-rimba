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


const {default:MotionProvider} = loadComponent('components/shared/MotionProvider.tsx');
const {default:CoupleSection} = loadComponent('components/sections/CoupleSection.tsx');
const {default:GallerySection} = loadComponent('components/sections/GallerySection.tsx');
const {default:EventSection} = loadComponent('components/sections/EventSection.tsx');
const {default:RSVPSection} = loadComponent('components/sections/RSVPSection.tsx');
const {default:VideoSection} = loadComponent('components/sections/VideoSection.tsx');
const {default:SlideshowEngine} = loadComponent('../../../../_shared/components/SlideshowEngine.tsx');
const {renderSection} = loadComponent('components/RenderSection.tsx');
const render = (component, props) => renderToStaticMarkup(React.createElement(MotionProvider, null, React.createElement(component, props)));
const config = JSON.parse(readFileSync(path.join(sourceRoot,'../invitation.config.json'),'utf8'));

test('invitation content stays visible without the retired scroll reveal controller', () => {
  const postcss = require('postcss');
  const stylesheet = postcss.parse(readFileSync(path.join(sourceRoot, 'app/globals.css'), 'utf8'));
  const hiddenContent = [];
  stylesheet.walkRules(rule => {
    if (!rule.selector.includes('.scene-reveal')) return;
    rule.walkDecls(declaration => {
      if ((declaration.prop === 'opacity' && Number(declaration.value) === 0)
        || (declaration.prop === 'visibility' && declaration.value === 'hidden')) {
        hiddenContent.push(`${rule.selector}: ${declaration.prop}=${declaration.value}`);
      }
    });
  });
  assert.deepEqual(hiddenContent, [], 'Text must remain readable before hydration and when entrance animations are disabled.');
});

test('every decorative image used across every slide exists in the local kit', () => {
  const missing = new Set();
  for (const id of config.sections.order) {
    const html = renderToStaticMarkup(React.createElement(MotionProvider, null, renderSection(id, config)));
    for (const match of html.matchAll(/src="(\/images\/[^"?]+)"/g)) {
      try { readFileSync(path.join(sourceRoot, '../public', match[1])); }
      catch { missing.add(match[1]); }
    }
  }
  assert.deepEqual([...missing], [], 'Every slide needs its complete decorative kit, not only the cover.');
});

test('greeting and closing render the customer copy instead of fixed demo text', () => {
  const changed = {...config, greeting:{heading:'Salam bahagia',text:'Kami mengundang keluarga tersayang.'}, closing:{heading:'Sampai berjumpa',text:'Terima kasih atas doa Anda.',source:'Keluarga kami'}};
  const greeting = renderToStaticMarkup(React.createElement(MotionProvider, null, renderSection('greeting', changed)));
  const closing = renderToStaticMarkup(React.createElement(MotionProvider, null, renderSection('closing', changed)));
  assert.ok(greeting.includes(changed.greeting.heading));
  assert.ok(greeting.includes(changed.greeting.text));
  assert.ok(closing.includes(changed.closing.heading));
  assert.ok(closing.includes(changed.closing.text));
  assert.ok(closing.includes(changed.closing.source));
});

test('the private editor can jump directly to an enabled slide without exposing excluded sections', () => {
  const manifest = {templateId:'prada-melati',version:'1.0.0',navigation:{axis:'horizontal',durationMs:600},slides:[{id:'cover',title:'Pembuka'},{id:'gallery',title:'Galeri'},{id:'video',title:'Film'}]};
  const html = render(SlideshowEngine,{manifest,preview:true,config:{sections:{order:['cover','gallery','video'],enabled:{cover:true,gallery:true,video:false}}},renderSlide:slide=>React.createElement('p',null,slide.title)});
  assert.match(html,/aria-label="Pilih bagian undangan"/);
  assert.match(html,/<option value="gallery"/);
  assert.doesNotMatch(html,/<option value="video"/);
});

test('the master shows only one permitted slide and a count based on enabled content', () => {
  const manifest = {templateId:'prada-melati',version:'1.0.0',navigation:{axis:'horizontal',durationMs:600},slides:[{id:'cover',title:'Pembuka'},{id:'gallery',title:'Galeri'},{id:'rsvp',title:'RSVP'}]};
  const html = render(SlideshowEngine,{manifest,config:{sections:{order:['cover','gallery','rsvp'],enabled:{cover:true,gallery:true,rsvp:false}}},renderSlide:slide=>React.createElement('p',null,'Content:'+slide.id)});
  assert.match(html,/data-template-version="1.0.0"/);
  assert.match(html,/Content:cover/);
  assert.doesNotMatch(html,/Content:gallery|Content:rsvp/);
  assert.match(html,/max="2"/);
  assert.match(html,/Buka undangan/);
});

test('portraits retain gold ornament and safe Instagram links without empty image URLs', () => {
  const couple = structuredClone(config.couple);
  couple.bride.photo=''; couple.groom.photo='';
  couple.bride.instagram='https://www.instagram.com/sari.dewi/';
  couple.groom.instagram='javascript:alert(1)';
  const html=render(CoupleSection,{couple});
  assert.match(html,/CeplokTruntum.svg/);
  assert.match(html,/RonceanSudut.svg/);
  assert.ok(html.includes('href="https://www.instagram.com/sari.dewi/"'));
  assert.match(html,/Foto mempelai belum ditambahkan/);
  assert.doesNotMatch(html,/url(&quot;&quot;)|src=""|href="javascript/);
});

test('all permitted gallery photos can open the lightbox and empty sources are omitted', () => {
  const gallery=Array.from({length:12},(_,index)=>({src:'https://rimba.test/photo-'+index+'.webp',alt:'Momen '+index}));
  const html=render(GallerySection,{gallery:[...gallery,{src:'',alt:'Kosong'}]});
  for(const item of gallery) assert.ok(html.includes(item.src));
  assert.match(html,/<dialog/);
  assert.match(html,/Perbesar Momen 11/);
  assert.equal((html.match(/class="pm-photo-frame"/g)||[]).length,12);
  assert.doesNotMatch(html,/src=""/);
});

test('the welcome preserves custom copy and names without hidden server content', () => {
  const data=structuredClone(config);
  data.greeting={heading:'Salam <hangat>',text:'Untuk keluarga & sahabat.'};
  data.couple.groom.name='Arif';data.couple.bride.name='Nadia';
  const html=renderToStaticMarkup(renderSection('greeting',data));
  assert.match(html,/Salam &lt;hangat&gt;/);
  assert.match(html,/Untuk keluarga &amp; sahabat/);
  assert.match(html,/Arif &amp; Nadia/);
  assert.doesNotMatch(html,/data-prada-state="pending"/);
});

test('story chapters omit unsafe and empty images while preserving every narrative', () => {
  const data=structuredClone(config);
  data.loveStory=[
    {year:'2020',chapter:'Awal <cerita>',description:'Pertemuan pertama.',image:'/invitations/1/media/story.webp'},
    {year:'2024',chapter:'Bersama',description:'Bab tanpa foto.',image:''},
    {year:'2026',chapter:'Janji',description:'Hari bahagia.',image:'javascript:alert(1)'},
  ];
  const html=renderToStaticMarkup(renderSection('lovestory',data));
  assert.equal((html.match(/class="pm-chapter"/g)||[]).length,3);
  assert.equal((html.match(/class="pm-photo-frame"/g)||[]).length,1);
  assert.match(html,/src="\/invitations\/1\/media\/story.webp"/);
  assert.match(html,/Awal &lt;cerita&gt;/);
  assert.match(html,/Bab tanpa foto/);
  assert.doesNotMatch(html,/javascript:|src=""/);
});

test('the film has accessible native controls and rejects unsafe media URLs', () => {
  assert.equal(render(VideoSection,{src:'javascript:alert(1)',names:'Arif & Nadia'}),'');
  const html=render(VideoSection,{src:'/invitations/1/media/film.mp4',poster:'/invitations/1/media/poster.webp',names:'Arif & Nadia'});
  assert.match(html,/<video[^>]*controls=""[^>]*playsInline=""[^>]*preload="metadata"/);
  assert.match(html,/aria-label="Film pernikahan Arif &amp; Nadia"/);
  assert.match(html,/poster="\/invitations\/1\/media\/poster.webp"/);
  assert.doesNotMatch(html,/autoPlay|autoplay/);
});

test('the closing includes Rimba branding backed by a real logo asset', () => {
  const html=renderToStaticMarkup(renderSection('closing',config));
  assert.match(html,/aria-label="Dibuat oleh Rimba Digital"/);
  assert.match(html,/class="elegant-brand-logo"/);
  assert.ok(readFileSync(path.join(sourceRoot,'../public/icon.png')).length>0);
});

test('unconfigured events do not render empty maps or invalid calendar links', () => {
  const html=render(EventSection,{couple:config.couple,event:{...config.events.akad,startISO:'',endISO:'',embedUrl:'',mapsUrl:''},index:0,sectionId:'akad'});
  assert.doesNotMatch(html,/<iframe|href=""|calendar.google/);
  assert.match(html,/AktorCandiBentar.svg/);
});

test('catalog RSVP is clearly a preview and cannot pretend to save a guest response', () => {
  const html=render(RSVPSection,{});
  assert.match(html,/Ini adalah preview desain/);
  assert.match(html,/<button[^>]*type="submit"[^>]*disabled=""/);
  assert.doesNotMatch(html,/Konfirmasi Anda telah kami terima/);
});
