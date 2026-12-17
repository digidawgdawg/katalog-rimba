import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/floral/salvia-scroll/',import.meta.url);
const {visibleConfig,visibleSections}=await import(new URL('src/lib/presentation.mjs',theme));
const sample=JSON.parse(fs.readFileSync(new URL('invitation.config.json',theme),'utf8'));
const runtime=createRequire(new URL('../resources/js/build/package.json',import.meta.url));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const display=staticDressCodeRuntime(React,runtime('react/jsx-runtime'));
const modules=new Map();
function load(file){
  if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
  if(modules.has(file))return modules.get(file).exports;
  const module={exports:{}};modules.set(file,module);
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
  function require(name){
    if(name==='react/jsx-runtime')return display;
    if(!name.startsWith('.'))return runtime(name);
    const base=path.resolve(path.dirname(file),name),target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
    if(!target)throw Error('Missing '+name);return load(target);
  }
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/salvia-scroll'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

const {revealDelays,REVEAL}=load(fileURLToPath(new URL('src/lib/useStoryMotion.ts',theme)));
const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8');

test('Salvia exposes all fourteen Warisan sections, without capping the gallery',()=>{
  const content=structuredClone(sample);
  content.gallery=Array.from({length:53},(_,i)=>({src:`/photo-${i}.jpg`,alt:`Photo ${i}`}));
  assert.equal(visibleSections(content,'/video.webm').length,14);
  assert.equal(visibleConfig(content).gallery.length,53);
});

test('lower package rights cannot be enabled through section flags or media',()=>{
  const content=structuredClone(sample);
  Object.keys(content.entitlements).forEach(key=>content.entitlements[key]=false);
  content.entitlements.photos=15;
  const result=visibleConfig(content);
  assert.deepEqual(result.loveStory,[]);
  assert.deepEqual(result.rundown,{akad:[],resepsi:[]});
  assert.equal(result.giftShipping,null);
  const ids=visibleSections(content,'/video.webm');
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut']) assert.ok(!ids.includes(id));
});

const slots=['sv-vine','sv-eucalyptus','sv-crown','sv-blossom','sv-branch','sv-fern','sv-leaf'];

test('every botanical slot ships locally, transparent, checksummed and marked as waiting for a render',()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8'));
  for(const name of slots){
    const file=new URL(`public/images/${name}.webp`,theme),entry=manifest.assets[`images/${name}.webp`];
    assert.ok(fs.statSync(file).size>1000,name);
    assert.ok(entry,name);assert.equal(entry.licenseStatus,'rimba-owned',name);
    assert.equal(entry.sha256,createHash('sha256').update(fs.readFileSync(file)).digest('hex'),name);
    assert.equal(entry.status,'placeholder-library',name);assert.ok(entry.purpose.length>10,name);
  }
  assert.equal(manifest.reference,'assets/katsudoto-chitra-sage/design.md');
  assert.doesNotMatch(JSON.stringify(manifest.assets),/katsudoto|Creattion|Visia/i);
  for(const font of ['type/InstrumentSerif-normal-latin.woff2','type/InstrumentSerif-italic-latin.woff2'])assert.equal(manifest.assets[font].licenseStatus,'ofl-1.1');
  assert.ok(fs.existsSync(new URL('public/type/OFL.txt',theme)));
  for(const media of [sample.music.src,sample.demoVideo,...sample.gallery.map(photo=>photo.src),sample.sectionPhotos.cover[0].src,sample.couple.bride.photo,sample.couple.groom.photo,...sample.loveStory.map(chapter=>chapter.image)])
    assert.ok(fs.existsSync(new URL('public/'+media.replace('/assets/renderers/salvia-scroll/',''),theme)),media);
});

test('Instrument Serif is declared under its own name, outside any /fonts/ path the build rewrites',()=>{
  for(const source of [css,fs.readFileSync(new URL('public/opening.css',theme),'utf8')]){
    assert.match(source,/@font-face\{font-family:"Instrument Serif";font-style:normal;[^}]*\/assets\/renderers\/salvia-scroll\/type\/InstrumentSerif-normal-latin\.woff2/);
    assert.doesNotMatch(source,/\/fonts\//);
  }
  assert.equal(sample.theme.typography.displayFont,'Instrument Serif');
});

test('all sections render in both languages in alternating colour blocks, with real interactions and no foreign media',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`),id);
    assert.match(html,/class="sv-backdrop"/);
    for(const tone of ['sv-greeting sv-tone-deep','sv-gallery sv-tone-sage','sv-video sv-tone-sage','sv-footnote sv-tone-deep'])assert.ok(html.includes(tone),tone);
    for(const art of slots)assert.ok(html.includes(`/images/${art}.webp`),art);
    for(const [label,pattern] of [['cover photo',/class="sv-cover-photo"/],['round portraits',/class="sv-portrait"/],['countdown',/class="sv-countdown"/],['day band',/class="sv-day-band"/],['thumbnails',/class="sv-thumbs"/],['story lines',/class="sv-lines"/],
      ['video',/<video[^>]*controls=""/],['account',/<section class="sv-account"/],['form',/<form/],['radio',/<input[^>]*type="radio"/],['calendar link',/calendar\.google\.com/],['instagram',/instagram\.com\/aruna.contoh/]])assert.match(html,pattern,label);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|katsudoto|\/assets\/renderers\/(?!salvia-scroll)/i);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
    assert.ok(html.includes(locale==='en'?'The Wedding Day':'Hari Pernikahan'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|sv-demo-|<audio|<video|class="sv-backdrop"/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered with one thumbnail per photo, and lower-package sections cannot leak',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  const full=render(c);
  assert.equal((full.match(/data-photo="/g)||[]).length,53);
  assert.equal((full.match(/class="sv-thumb"/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

test('the cover fills with the customer photo and falls back to the initial on deep sage when missing or unsafe',()=>{
  const Cover=load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme))).default;
  for(const heroSrc of ['',undefined,'javascript:alert(1)']){
    const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc,locale:'id'}));
    assert.match(html,/data-has-photo="false"/);assert.match(html,/sv-photo-fallback/);assert.doesNotMatch(html,/src=""|javascript:/);
  }
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc:'/customer/cover.webp',guest:'Keluarga',locale:'id'}));
  assert.match(html,/data-has-photo="true"/);assert.match(html,/src="\/customer\/cover.webp"/);assert.match(html,/sv-guest/);
});

test('the cover follows the reference: photo settles from 120%, eyebrow drops, copy rises 100ms apart, vines last',()=>{
  const {COVER_STAGES}=load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme)));
  const cover=render(structuredClone(sample)).split('data-slide-id="greeting"')[0];
  assert.match(cover,/class="sv-cover-photo" data-sv-reveal="zoom-out" data-sv-at="0"/);
  assert.match(cover,/sv-cover-title" data-sv-reveal="fall" data-sv-at="0"/);
  assert.deepEqual([COVER_STAGES.names,COVER_STAGES.date,COVER_STAGES.guest],[100,200,300]);
  const vines=[...cover.matchAll(/data-sv-reveal="drop" data-sv-at="(\d+)" data-sv-role="ornament"/g)].map(match=>Number(match[1]));
  assert.deepEqual(vines,[COVER_STAGES.vines,COVER_STAGES.vines+200]);
  assert.match(css,/\.sv-cover-photo\[data-sv-reveal\]\{transition-duration:2s\}/);
});

test('each card opens copy first, then its greenery, with the shared stagger and caps',()=>{
  const delays=(...args)=>[...revealDelays(...args)];
  assert.deepEqual(delays(['content','content','ornament','ornament']),[0,160,380,540]);
  const many=delays(Array.from({length:12},(_,i)=>i<8?'content':'ornament'));
  assert.equal(Math.max(...many.slice(0,8)),REVEAL.firstCap);
  assert.equal(many[8],REVEAL.leadCap+REVEAL.gap);
});

test('every reveal pose is styled with the AOS travel, and motion respects reduced motion and the switch',()=>{
  const html=render(structuredClone(sample));
  const kinds=new Set([...html.matchAll(/data-sv-reveal="([^"]+)"/g)].map(match=>match[1]));
  for(const kind of ['rise','fall','left','zoom-in','zoom-out','drop'])assert.ok(kinds.has(kind),kind);
  for(const kind of kinds)assert.ok(css.includes(`[data-sv-reveal=${kind}][data-sv-state=pending]`),kind);
  assert.match(css,/\[data-sv-reveal=rise\]\[data-sv-state=pending\]\{translate:0 60px\}/);
  assert.match(css,/\[data-sv-reveal=left\]\[data-sv-state=pending\]\{translate:60px 0\}/);
  assert.match(css,/\[data-sv-reveal=zoom-in\]\[data-sv-state=pending\]\{scale:\.6\}/);
  assert.match(css,/\[data-sv-reveal=zoom-out\]\[data-sv-state=pending\]\{scale:1\.2\}/);
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)/);
  assert.match(css,/\[data-animation=off\] \[data-sv-state\]\{opacity:1!important/);
  assert.match(html,/data-motion-authored/);
});

test('gallery thumbnails slide in from the right one after another, like the reference strip',()=>{
  const html=render(structuredClone(sample)),strip=html.split('class="sv-thumbs"')[1].split('</div>')[0];
  assert.equal((strip.match(/data-sv-reveal="left"/g)||[]).length,sample.gallery.length);
});

test('Warisan keeps the willow swinging and leaves falling, while lower tiers and private previews stay still',()=>{
  assert.match(render(structuredClone(sample)),/data-ambient="on"/);
  const content=structuredClone(sample);content.entitlements.customStyle=false;
  assert.match(render(content),/data-ambient="off"/);
  assert.match(render(structuredClone(sample),{mode:'private'}),/data-ambient="off"/);
  assert.match(render(structuredClone(sample),{style:{animation:false}}),/data-animation="off"/);
  for(const rule of [/@keyframes sv-sway\{from\{rotate:-2deg\}to\{rotate:2deg\}\}/,/\[data-ambient=on\] \.sv-leaves i\{animation:sv-leaf-fall/,/\[data-sv-visible=false\] :is\(\.sv-sway>img,\.sv-leaves i\)/])assert.match(css,rule);
});

test('attire keeps custom guidance and offers safe named references once, without extra keyboard stops',()=>{
  const content=structuredClone(sample);content.dressCode={theme:'Soft <ivory>',description:'Busana pilihan keluarga.',colors:[{name:'Ivory',hex:'#EFE6D6'},{name:'Mocha keluarga',hex:'#6F5B45'},{name:'Unsafe',hex:'url(javascript:alert(1))'}],avoid:['Neon']};
  const Dress=load(fileURLToPath(new URL('src/components/sections/DressCodeSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Dress,{config:content,locale:'en'}));
  for(const text of ['Soft &lt;ivory&gt;','Busana pilihan keluarga.','Mocha keluarga','Neon'])assert.ok(html.includes(text),text);
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,2);assert.match(html,/role="group"/);assert.doesNotMatch(html,/<button|aria-pressed|Unsafe|javascript:/);
});

test('the reception keeps its own heading when the ceremony is hidden',()=>{
  const solo=structuredClone(sample);solo.sections.enabled.akad=false;
  const html=render(solo);
  assert.match(html,/sv-agenda-second sv-agenda-solo/);assert.doesNotMatch(html,/class="sv-countdown"/);
});

test('the opening keeps the reference timing over the cover photo and lifts away like a curtain',()=>{
  const opening=fs.readFileSync(new URL('public/opening.css',theme),'utf8');
  assert.match(opening,/\[data-state=leaving\]\{transform:translate3d\(0,-120%,0\)/);
  assert.match(opening,/transition:transform 1\.8s var\(--svo-lift\)/);
  assert.match(opening,/--svo-lift:cubic-bezier\(\.23,\.56,\.38,\.78\)/);
  assert.match(opening,/\.svo-copy h1\{animation:svo-zoom-out 1\.2s ease both\}/);
  assert.match(opening,/svo-guest,\.svo-date\{animation:svo-rise 1s ease 100ms both\}/);
  assert.match(opening,/svo-button,[^{]*\{animation:svo-rise 1s ease 400ms both\}/);
  assert.match(opening,/prefers-reduced-motion:reduce/);
  const blade=fs.readFileSync(new URL('../resources/views/components/salvia-opening-scene.blade.php',import.meta.url),'utf8');
  for(const part of ['sv-vine.webp','data-salvia-opening','data-opening-button disabled',"str_starts_with($salviaPhoto, '//')"])assert.ok(blade.includes(part),part);
});

test('a mirrored vine swings around its own centre, so flipping it never pushes it off the page',()=>{
  const cover=render(structuredClone(sample)).split('data-slide-id="greeting"')[0];
  const right=cover.match(/<span class="sv-art sv-sway sv-vine sv-vine-right" data-mirror="true"[^>]*style="([^"]*)"/);
  assert.ok(right,'right vine is mirrored');
  assert.match(right[1],/--sv-origin:50% 0%/);
  assert.match(css,/@media \(max-height:700px\)\{\.sv-cover\{padding-top:52px\}/);
});
