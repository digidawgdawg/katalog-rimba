import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/floral/orangerie-scroll/',import.meta.url);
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
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/orangerie-scroll'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

const {revealDelays,REVEAL}=load(fileURLToPath(new URL('src/lib/useStoryMotion.ts',theme)));
const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8');

test('Orangerie exposes all fourteen Warisan sections, without capping the gallery',()=>{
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

const slots=['or-backdrop','or-stem-lily','or-stem-dahlia','or-stem-alstroemeria','or-stem-nerine','or-stem-ranunculus','or-stem-wild','or-stem-crown','or-bed-left','or-bed-center','or-bed-right',
  'or-cover-cluster','or-couple-spray','or-trellis','or-trellis-foot','or-rsvp-garland','or-gallery-carnation','or-gallery-rose','or-butterfly-blue','or-butterfly-pink','or-corner-blossom','or-leaf'];

test('every design slot ships an original Orangerie render with matching asset metadata',async()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8'));
  const sharp=runtime('sharp');
  for(const name of slots){
    const key=`images/${name}.webp`;
    const entry=manifest.assets[key];
    const file=fs.readFileSync(new URL(`public/${key}`,theme));
    const image=sharp(file);
    const {format,width,height}=await image.metadata();
    assert.ok(entry,name);
    assert.equal(entry.licenseStatus,'rimba-owned',name);
    assert.equal(entry.status,'rendered',name);
    assert.match(entry.source,/^Original ImageGen illustration for Orangerie\b/,name);
    assert.ok(entry.purpose.length>10,name);
    assert.equal(file.length,entry.bytes,name);
    assert.equal(createHash('sha256').update(file).digest('hex'),entry.sha256,name);
    assert.deepEqual([format,width,height],['webp',entry.width,entry.height],name);
    assert.equal((await image.stats()).isOpaque,name==='or-backdrop',name);
    assert.ok(file.equals(fs.readFileSync(new URL(`../public/assets/renderers/orangerie-scroll/${key}`,import.meta.url))),name);
  }
  assert.equal(manifest.reference,'assets/katsudoto-eleanor-floral/design.md');
  assert.doesNotMatch(JSON.stringify(manifest.assets),/katsudoto\.id|eleanor\/original/i);
  for(const media of [sample.music.src,sample.demoVideo,...sample.gallery.map(photo=>photo.src)])assert.ok(fs.existsSync(new URL('public/'+media.replace('/assets/renderers/orangerie-scroll/',''),theme)),media);
});

test('all sections render in both languages over one still backdrop, with real interactions and no foreign media',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`),id);
    assert.equal((html.match(/class="or-backdrop"/g)||[]).length,1);
    assert.ok(html.indexOf('or-backdrop')<html.indexOf('data-scroll-reader'),'the backdrop sits behind the reader, outside the scrolling pages');
    for(const art of ['or-trellis','or-cover-cluster','or-couple-spray','or-rsvp-garland','or-gallery-rose','or-stem-crown','or-bed-center'])assert.ok(html.includes(`/images/${art}.webp`),art);
    for(const [label,pattern] of [['capsule',/or-portrait-capsule/],['oval',/or-portrait-oval/],['countdown',/class="or-countdown"/],['date band',/class="or-date-band"/],['gallery buttons',/data-gallery-navigation="buttons"/],['thumbnails',/class="or-thumbs"/],
      ['video',/<video[^>]*controls=""/],['account',/<section class="or-account"/],['form',/<form/],['radio',/<input[^>]*type="radio"/],['calendar link',/calendar\.google\.com/],['instagram',/instagram\.com\/aruna.contoh/]])assert.match(html,pattern,label);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|katsudoto|\/assets\/renderers\/(?!orangerie-scroll)/i);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
    assert.ok(html.includes(locale==='en'?'The Wedding of':'Pernikahan Kami'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|or-demo-|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered with one thumbnail per photo, and lower-package sections cannot leak',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  const full=render(c);
  assert.equal((full.match(/data-photo="/g)||[]).length,53);
  assert.equal((full.match(/class="or-thumb"/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

test('the cover capsule follows the customer photo and shows the initial when the photo is missing or unsafe',()=>{
  const Cover=load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme))).default;
  for(const heroSrc of ['',undefined,'javascript:alert(1)']){
    const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc,locale:'id'}));
    assert.match(html,/data-has-photo="false"/);assert.match(html,/or-photo-fallback/);assert.doesNotMatch(html,/src=""|javascript:/);
  }
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc:'/customer/cover.webp',locale:'id'}));
  assert.match(html,/data-has-photo="true"/);assert.match(html,/src="\/customer\/cover.webp"/);assert.match(html,/or-portrait-capsule/);
});

test('the cover enters in stages: eyebrow, names, capsule, details, then flowers 200ms apart',()=>{
  const {COVER_STAGES}=load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme)));
  const html=render(structuredClone(sample)),cover=html.split('data-slide-id="greeting"')[0];
  const content=[...cover.matchAll(/data-or-reveal="[a-z-]+" data-or-at="(\d+)"(?! data-or-role)/g)].map(match=>Number(match[1]));
  assert.deepEqual([...new Set(content)].sort((a,b)=>a-b),[COVER_STAGES.title,COVER_STAGES.names,COVER_STAGES.frame,COVER_STAGES.details]);
  const flowers=[...cover.matchAll(/data-or-at="(\d+)" data-or-role="ornament"/g)].map(match=>Number(match[1])).sort((a,b)=>a-b);
  assert.equal(flowers.length,5);flowers.forEach((value,index)=>assert.equal(value,COVER_STAGES.ornaments+index*COVER_STAGES.step));
  assert.ok(Math.min(...flowers)>Math.max(...content),'flowers arrive after every word');
});

test('each card opens copy first, then its flowers, with the reference stagger and caps',()=>{
  const delays=(...args)=>[...revealDelays(...args)];
  assert.deepEqual(delays(['content','content','ornament','ornament']),[0,160,380,540]);
  const many=delays(Array.from({length:12},(_,i)=>i<8?'content':'ornament'));
  assert.equal(Math.max(...many.slice(0,8)),REVEAL.firstCap);
  assert.equal(many[8],REVEAL.leadCap+REVEAL.gap);
});

test('every reveal pose is styled, flowers zoom in like the reference and motion respects reduced motion',()=>{
  const html=render(structuredClone(sample));
  const kinds=new Set([...html.matchAll(/data-or-reveal="([^"]+)"/g)].map(match=>match[1]));
  for(const kind of ['zoom','rise','fall','from-top-left','from-bottom-right'])assert.ok(kinds.has(kind),kind);
  for(const kind of kinds)assert.ok(css.includes(`[data-or-reveal=${kind}][data-or-state=pending]`),kind);
  assert.match(css,/\[data-or-reveal=zoom\]\[data-or-state=pending\]\{scale:\.6\}/);
  assert.match(css,/\[data-or-role=ornament\]\{transition-duration:1\.5s\}/);
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)/);
  assert.match(css,/\[data-animation=off\] \[data-or-state\]\{opacity:1!important/);
  assert.match(html,/data-motion-authored/);
});

test('the glass countdown panes arrive from their four corners',()=>{
  const html=render(structuredClone(sample)),panes=html.split('class="or-countdown"')[1].split('</dl>')[0];
  assert.deepEqual([...panes.matchAll(/data-or-reveal="([^"]+)"/g)].map(match=>match[1]),['from-top-left','from-top-right','from-bottom-left','from-bottom-right']);
});

test('Warisan keeps stems swaying ±3° and the painting settling, while lower tiers and private previews stay still',()=>{
  assert.match(render(structuredClone(sample)),/data-ambient="on"/);
  const content=structuredClone(sample);content.entitlements.customStyle=false;
  assert.match(render(content),/data-ambient="off"/);
  assert.match(render(structuredClone(sample),{mode:'private'}),/data-ambient="off"/);
  assert.match(render(structuredClone(sample),{style:{animation:false}}),/data-animation="off"/);
  for(const rule of [/@keyframes or-sway\{from\{rotate:-3deg\}to\{rotate:3deg\}\}/,/@keyframes or-backdrop-settle\{from\{scale:1\.5\}to\{scale:1\}\}/,/or-backdrop-settle 15s ease-in-out both/,/\[data-or-visible=false\] :is\(\.or-sway>img/,/\[data-ambient=on\] \.or-butterfly\[data-or-state=shown\]>i\{animation:or-drift 8s linear both/])assert.match(css,rule);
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
  assert.match(html,/or-agenda-second or-agenda-solo/);assert.doesNotMatch(html,/class="or-countdown"/);
});

test('the opening grows flowers from the bottom up, opens the names last and lifts away like a curtain',()=>{
  const opening=fs.readFileSync(new URL('public/opening.css',theme),'utf8');
  assert.match(opening,/\[data-state=leaving\]\{transform:translate3d\(0,-120%,0\)/);
  assert.match(opening,/transition:transform 1\.8s var\(--ogo-lift\)/);
  assert.match(opening,/--ogo-lift:cubic-bezier\(\.23,\.56,\.38,\.78\)/);
  const stems=[...opening.matchAll(/\.ogo-stem-(\d)\{--d:(\d+)ms/g)].map(match=>Number(match[2]));
  assert.deepEqual(stems,[400,600,800,1000,1200,1400,1600]);
  assert.match(opening,/\.ogo-copy>\*\{animation:ogo-zoom 1\.8s ease 1500ms both\}/);
  assert.match(opening,/ogo-settle 15s ease-in-out both/);
  assert.match(opening,/prefers-reduced-motion:reduce/);
  const blade=fs.readFileSync(new URL('../resources/views/components/orangerie-opening-scene.blade.php',import.meta.url),'utf8');
  for(const art of ['or-backdrop.webp','or-stem-crown','or-bed-left','or-butterfly-blue'])assert.ok(blade.includes(art),art);
  assert.match(blade,/data-opening-button disabled/);assert.match(blade,/data-orangerie-opening/);
});
