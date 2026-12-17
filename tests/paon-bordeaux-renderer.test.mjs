import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/floral/paon-bordeaux-scroll/',import.meta.url);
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
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/paon-bordeaux-scroll'}}},{filename:file});return module.exports;
}
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));
const {ART_SLOTS,artSize}=load(fileURLToPath(new URL('src/components/Botanica.tsx',theme)));
const {revealDelays}=load(fileURLToPath(new URL('src/lib/useStoryMotion.ts',theme)));
const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8');
const manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8'));

test('Paon Bordeaux exposes all fourteen Warisan sections, without capping the gallery',()=>{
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
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!ids.includes(id),id);
});

test('every artwork slot the page draws is briefed in the asset manifest with its size, and every shipped file is checksummed',()=>{
  const slots=new Map(manifest.artworkSlots.map(slot=>[slot.path.replace('public/images/','').replace('.webp',''),slot]));
  for(const name of ART_SLOTS){const [width,height]=artSize(name);
    const slot=slots.get(name);
    assert.ok(slot,name);assert.equal(slot.width,width,name);assert.equal(slot.height,height,name);assert.ok(slot.brief.length>20,name);
    assert.equal(slot.status,fs.existsSync(new URL(slot.path,theme))?'ready':'pending',name);
  }
  for(const asset of manifest.assets)assert.equal(asset.sha256,createHash('sha256').update(fs.readFileSync(new URL(asset.path,theme))).digest('hex'),asset.path);
  for(const media of [sample.music.src,sample.demoVideo,...sample.gallery.map(photo=>photo.src)])assert.ok(fs.existsSync(new URL('public/'+media.replace('/assets/renderers/paon-bordeaux-scroll/',''),theme)),media);
  assert.doesNotMatch(JSON.stringify(manifest),/katsudoto\.id/i);
});

test('an artwork slot that is not rendered yet hides itself instead of showing a broken image',()=>{
  assert.match(css,/\.pb-art\[data-missing\]\{display:none\}/);
  const html=render(structuredClone(sample));
  const arts=[...html.matchAll(/<span class="pb-art[^"]*"[^>]*><img [^>]*>/g)].map(match=>match[0]);
  assert.ok(arts.length>40);
  for(const art of arts)assert.match(art,/src="\/assets\/renderers\/paon-bordeaux-scroll\/images\/pb-[a-z0-9-]+\.webp"/);
});

test('all sections render in both languages with real interactions and no foreign media',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`),id);
    for(const art of ['pb-frame','pb-forest','pb-sprig','pb-peacock','pb-meadow-3','pb-bloom-sunflower'])assert.ok(html.includes(`/images/${art}.webp`),art);
    for(const [label,pattern] of [['capsule portrait',/pb-portrait-capsule/],['arch portrait',/pb-portrait-arch/],['countdown',/class="pb-countdown"/],['event capsule',/class="pb-capsule"/],['mosaic',/class="pb-mosaic"/],
      ['video',/<video[^>]*controls=""/],['account',/<section class="pb-account"/],['form',/<form/],['radio',/<input[^>]*type="radio"/],['calendar link',/calendar\.google\.com/],['story pages',/class="pb-page"/],['brand footer',/class="pb-brand"/]])assert.match(html,pattern,label);
    assert.doesNotMatch(html,/src=""|katsudoto|orangerie|\/assets\/renderers\/(?!paon-bordeaux-scroll)/i);
    assert.ok(html.includes(locale==='en'?'Save The Date':'Simpan Tanggalnya')||html.includes('Save The Date'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|pb-demo-|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the full gallery is rendered and lower-package sections cannot leak',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  assert.equal((render(c).match(/class="pb-tile pb-tile-/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`),id);
});

test('the reception keeps the save-the-date card and day header when the ceremony is hidden',()=>{
  const solo=structuredClone(sample);solo.sections.enabled.akad=false;
  const html=render(solo),reception=html.split('data-slide-id="resepsi"')[1];
  assert.match(reception,/class="pb-savedate"/);assert.match(reception,/class="pb-dayheader"/);
  assert.equal((html.match(/class="pb-savedate"/g)||[]).length,1);
});

test('the cover opens words first, then the frame, then the wreath flowers 50ms apart',()=>{
  const {COVER_STAGES}=load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme)));
  const cover=render(structuredClone(sample)).split('data-slide-id="greeting"')[0];
  const flowers=[...cover.matchAll(/data-pb-at="(\d+)" data-pb-role="ornament"/g)].map(match=>Number(match[1])).sort((a,b)=>a-b);
  assert.equal(flowers.length,7);flowers.forEach((value,index)=>assert.equal(value,COVER_STAGES.wreath+index*50));
  assert.ok(COVER_STAGES.frame<COVER_STAGES.wreath);
  for(const heroSrc of ['',undefined,'javascript:alert(1)']){
    const Cover=load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme))).default;
    const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,heroSrc,locale:'id'}));
    assert.match(html,/data-has-photo="false"/);assert.doesNotMatch(html,/src=""|javascript:/);
  }
});

test('every reveal pose is styled, motion respects reduced motion and Warisan stems sway ±4°',()=>{
  const html=render(structuredClone(sample));
  const kinds=new Set([...html.matchAll(/data-pb-reveal="([^"]+)"/g)].map(match=>match[1]));
  for(const kind of ['zoom','zoom-up','rise','fall','left','right','settle'])assert.ok(kinds.has(kind),kind);
  for(const kind of kinds)assert.ok(css.includes(`[data-pb-reveal=${kind}][data-pb-state=pending]`),kind);
  assert.deepEqual([...revealDelays(['content','ornament'])].length,2);
  assert.match(css,/@keyframes pb-sway\{from\{rotate:-4deg\}to\{rotate:4deg\}\}/);
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)/);
  assert.match(css,/\[data-animation=off\] \[data-pb-state\]\{opacity:1!important/);
  assert.match(html,/data-ambient="on"/);
  const lower=structuredClone(sample);lower.entitlements.customStyle=false;
  assert.match(render(lower),/data-ambient="off"/);
  assert.match(render(structuredClone(sample),{mode:'private'}),/data-ambient="off"/);
});

test('attire keeps custom guidance and only safe swatches',()=>{
  const content=structuredClone(sample);content.dressCode={theme:'Soft <ivory>',description:'Busana pilihan keluarga.',colors:[{name:'Ivory',hex:'#EFE6D6'},{name:'Mocha keluarga',hex:'#6F5B45'},{name:'Unsafe',hex:'url(javascript:alert(1))'}],avoid:['Neon']};
  const Dress=load(fileURLToPath(new URL('src/components/sections/DressCodeSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Dress,{config:content,locale:'en'}));
  for(const text of ['Soft &lt;ivory&gt;','Busana pilihan keluarga.','Mocha keluarga','Neon'])assert.ok(html.includes(text),text);
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,4,'two swatches for each guest group');
  assert.doesNotMatch(html,/Unsafe|javascript:/);
});

test('the opening settles the photograph, blooms the corners and lifts away like a curtain',()=>{
  const opening=fs.readFileSync(new URL('public/opening.css',theme),'utf8');
  assert.match(opening,/\[data-state=leaving\]\{transform:translate3d\(0,-120%,0\)/);
  assert.match(opening,/transition:transform 1\.8s var\(--pbo-lift\)/);
  assert.match(opening,/--pbo-lift:cubic-bezier\(\.23,\.56,\.38,\.78\)/);
  assert.match(opening,/@keyframes pbo-sway\{from\{rotate:-4deg\}to\{rotate:4deg\}\}/);
  assert.match(opening,/prefers-reduced-motion:reduce/);
  const blade=fs.readFileSync(new URL('../resources/views/components/paon-bordeaux-opening-scene.blade.php',import.meta.url),'utf8');
  for(const art of ['pb-cover-branch','pb-cover-lineart','pb-cover-wild','pb-cover-honeysuckle'])assert.ok(blade.includes(art),art);
  assert.match(blade,/data-opening-button disabled/);assert.match(blade,/data-paon-opening/);assert.match(blade,/is_file\(public_path/);
});
