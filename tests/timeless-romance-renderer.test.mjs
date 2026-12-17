import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/elegant/timeless-romance/',import.meta.url);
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
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/timeless-romance'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

test('Timeless Romance exposes all fourteen Warisan sections, without capping the gallery',()=>{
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

test('the supplied ivory and gold kit ships locally with the master',()=>{
  for(const name of ['gate-left','gate-right','hero-arch','portrait-frame','orn-divider','orn-corner','floral-left','floral-right','gift-envelope','tr-velvet-drape','tr-chandelier','tr-candelabra','tr-satin','tr-parchment','tr-wax-seal','tr-frame-landscape','tr-frame-portrait','tr-damask-woven','tr-classical-pillar','tr-roses-maroon','tr-red-carpet-stairs','tr-ring-marker']){
    assert.ok(fs.statSync(new URL(`public/images/${name}.webp`,theme)).size>1000,name);
  }
  for(const name of ['tr-damask-woven','tr-red-carpet-stairs','tr-ring-marker']){
    assert.ok(fs.statSync(new URL(`public/images/${name}.webp`,theme)).size>1000,name);
  }
  assert.match(fs.readFileSync(new URL('src/app/globals.css',theme),'utf8'),/\.tr-panel\{[^}]*tr-damask-woven\.webp/);
  assert.ok(fs.statSync(new URL('public/opening.css',theme)).size>1000);
  assert.match(sample.music.src,/\/timeless-romance\/audio\//);
  assert.match(sample.demoVideo,/\/timeless-romance\/video\//);
});

test('all sections render in both languages with framed photos, real interactions and no foreign media',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`),id);
    for(const art of ['hero-arch','portrait-frame','gift-envelope','tr-velvet-drape','tr-chandelier','tr-candelabra','tr-frame-portrait','tr-frame-landscape'])assert.match(html,new RegExp(art+'\\.webp'),art);
    assert.equal((html.match(/tr-ring-marker\.webp/g)||[]).length,2);
    const closing=html.split('data-slide-id="closing"')[1];
    assert.match(closing,/tr-red-carpet-stairs\.webp/);
    assert.doesNotMatch(closing,/gate-(left|right)\.webp/);
    assert.match(html,/data-gallery-navigation="gestures"/);assert.match(html,/<video[^>]*controls=""/);
    assert.match(html,/<form/);assert.match(html,/<input[^>]*type="radio"/);assert.match(html,/calendar\.google\.com/);
    assert.match(html,/instagram\.com\/clara.contoh/);assert.match(html,/class="tr-date-crest"/);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!timeless-romance)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|tr-demo-|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered and lower-package sections cannot leak into the reader',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  assert.equal((render(c).match(/data-photo="/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

test('the cover follows the customer photo and collapses an empty or unsafe photo area',()=>{
  const Cover=load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme))).default;
  for(const heroSrc of ['',undefined,'javascript:alert(1)']){
    const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc,locale:'id'}));
    assert.match(html,/data-has-photo="false"/);assert.doesNotMatch(html,/hero-arch|src=""/);
  }
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc:'/customer/cover.webp',locale:'id'}));
  assert.match(html,/data-has-photo="true"/);assert.match(html,/src="\/customer\/cover.webp"/);assert.match(html,/tr-roses-maroon\.webp/);
});

test('Warisan adds roses and drifting petals while lower tiers keep entrances without ambient artwork',()=>{
  const content=structuredClone(sample),premium=render(content);
  assert.match(premium,/data-ambient="on"/);assert.match(premium,/class="tr-petals"/);assert.match(premium,/tr-person-satin/);
  content.entitlements.customStyle=false;
  const basic=render(content);
  assert.doesNotMatch(basic,/tr-petals|tr-person-satin/);assert.match(basic,/data-animation="on"/);assert.match(basic,/data-ambient="off"/);
  const still=render(structuredClone(sample),{style:{animation:false}});
  assert.match(still,/data-animation="off"/);assert.doesNotMatch(still,/tr-petals/);
});

test('every reveal uses a known choreography so no element can stay hidden',()=>{
  const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8'),html=render(structuredClone(sample));
  const kinds=new Set([...html.matchAll(/data-tr-reveal="([^"]+)"/g)].map(match=>match[1]));
  for(const kind of kinds)assert.ok(kind==='type'||css.includes(`[data-tr-reveal=${kind}]`),kind);
  assert.match(css,/prefers-reduced-motion:reduce/);
});

test('attire keeps custom guidance and offers safe named references without extra keyboard stops',()=>{
  const content=structuredClone(sample);content.dressCode={theme:'Soft <ivory>',description:'Busana pilihan keluarga.',colors:[{name:'Ivory',hex:'#EFE6D6'},{name:'Mocha keluarga',hex:'#6F5B45'},{name:'Unsafe',hex:'url(javascript:alert(1))'}],avoid:['Neon']};
  const Dress=load(fileURLToPath(new URL('src/components/sections/DressCodeSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Dress,{config:content,locale:'en'}));
  for(const text of ['Soft &lt;ivory&gt;','Busana pilihan keluarga.','Mocha keluarga','Neon','Please avoid'])assert.ok(html.includes(text),text);
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,2);assert.match(html,/role="group"/);assert.doesNotMatch(html,/<button|aria-pressed|Unsafe|javascript:/);
});

test('each nonempty ceremony lists its moments, the first in a gilt cartouche, without changing saved events',()=>{
  const content=structuredClone(sample);content.events.akad.title='Upacara <keluarga>';content.rundown={akad:[{time:'Pagi hari',title:'Doa & restu'},{time:'',title:'Ramah tamah'}],resepsi:[]};
  const Rundown=load(fileURLToPath(new URL('src/components/sections/RundownSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Rundown,{config:content,locale:'id'}));
  assert.match(html,/Upacara &lt;keluarga&gt;/);assert.match(html,/Pagi hari/);assert.match(html,/Doa &amp; restu/);
  assert.equal((html.match(/class="tr-cartouche"/g)||[]).length,1);assert.equal((html.match(/<li/g)||[]).length,2);
});

test('the agenda panel continues from the ceremony into the reception, or stands alone without one',()=>{
  const both=render(structuredClone(sample));
  assert.match(both,/tr-agenda-open/);assert.match(both,/tr-agenda-close"/);
  const solo=structuredClone(sample);solo.sections.enabled.akad=false;
  assert.match(render(solo),/tr-agenda-close tr-agenda-solo/);
});

test('the opening scene ships with the master and slides away like the reference top cover',()=>{
  const css=fs.readFileSync(new URL('public/opening.css',theme),'utf8');
  assert.match(css,/\[data-state=leaving\]\{transform:translate3d\(0,-120%,0\)/);
  assert.match(css,/transition:transform 1\.8s/);
  assert.match(css,/prefers-reduced-motion:reduce/);
});
