import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/elegant/villa-serene-scroll/',import.meta.url);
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
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/villa-serene-scroll'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

test('Villa Serene exposes all fourteen Warisan sections, without capping the gallery',()=>{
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

test('missing media never receives demo photographs, audio, or video',()=>{
  const content=structuredClone(sample);
  content.gallery=[];content.music={src:'',file:''};
  content.couple.bride.photo='';content.couple.groom.photo='';
  assert.deepEqual(visibleConfig(content).gallery,[]);
  assert.equal(visibleConfig(content).music.src,'');
  assert.ok(!visibleSections(content,'').includes('video'));
});

test('section order and visibility remain editable and reject unknown sections',()=>{
  const content=structuredClone(sample);
  content.sections={order:['closing','unknown','cover','closing','gallery'],enabled:{closing:true,unknown:true,cover:true,gallery:false}};
  assert.deepEqual(visibleSections(content,'/video.webm'),['closing','cover']);
});

test('assets are local and original visual files ship with the master',()=>{
  for(const name of ['villa-couple-v1','villa-detail-v1','villa-venue-v1','villa-paper-v1','villa-bride-v1','villa-groom-v1']){
    assert.ok(fs.statSync(new URL(`public/images/${name}.webp`,theme)).size>1000);
  }
  assert.match(sample.music.src,/\/villa-serene-scroll\/audio\//);
  assert.match(sample.demoVideo,/\/villa-serene-scroll\/video\//);
});

test('all Warisan sections render in both languages with real interactions and no broken media sources',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`));
    assert.match(html,/data-scroll-reader/);assert.match(html,/data-gallery-navigation="gestures"/);
    assert.match(html,/<video[^>]*controls=""/);assert.match(html,/<form/);
    assert.match(html,/<input[^>]*type="radio"/);assert.match(html,/calendar\.google\.com/);
    assert.match(html,/instagram\.com\/alya.contoh/);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!villa-serene-scroll)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|villa-couple-v1|villa-bride-v1|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered and lower-package sections cannot leak into the reader',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  assert.equal((render(c).match(/data-photo="/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

test('Villa Serene keeps the invitation unobstructed without preview settings or floating play controls',()=>{
  for(const mode of ['catalog','private','public']){
    const html=render(structuredClone(sample),{mode});
    assert.doesNotMatch(html,/vs-preview-tools|vs-tools|vs-icon-button|Tampilan contoh|Preview appearance/);
    assert.match(html,/<video[^>]*controls=""/,'Video playback remains available in its own section');
    assert.match(html,/<audio[^>]*villa-notes\.wav/,'Music still follows the invitation opening gesture');
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
  }
});



test('Villa Serene renders venue photography, torn paper, a straight timeline and editable dresscode',()=>{
  const html=render(structuredClone(sample));
  assert.match(html,/villa-venue-v1\.webp/);assert.match(html,/villa-detail-v1\.webp/);assert.match(html,/class="vs-timeline"/);assert.match(html,/vs-location-card/);assert.match(html,/Soft earth tones/);assert.doesNotMatch(html,/villa-frame|villa-lake|villa-gate|vs-wedding-week/);
  assert.match(html,/Mohon konfirmasi sebelum/);
});

test('the cover follows the customer photo and collapses an empty or unsafe photo area',()=>{
  const Cover=load(path.resolve(new URL('src/components/sections/CoverSection.tsx',theme).pathname.replace(/^\/([A-Za-z]:)/,'$1'))).default;
  for(const heroSrc of ['',undefined,'javascript:alert(1)']){
    const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc,locale:'id'}));
    assert.match(html,/data-has-photo="false"/);assert.doesNotMatch(html,/vs-cover-image|<img|src=""/);assert.match(html,/\u2193/);
  }
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc:'/customer/cover.webp',locale:'id'}));
  assert.match(html,/data-has-photo="true"/);assert.match(html,/src="\/customer\/cover.webp"/);
});

test('Warisan receives individual villa ornaments while lower tiers keep section entrances without ambient artwork',()=>{
  const content=structuredClone(sample),premium=render(content);
  for(const key of ['olive','ribbon','villa'])assert.ok(premium.includes(`villa-${key}-v2.webp`),key);
  content.entitlements.customStyle=false;
  const basic=render(content);assert.doesNotMatch(basic,/villa-(?:olive|ribbon|villa)-v2.webp/);assert.match(basic,/data-animation="on"/);
  assert.match(render(content,{style:{animation:false}}),/data-animation="off"/);
});

test('Villa attire preserves custom guidance and offers safe named references without extra keyboard stops',()=>{
  const content=structuredClone(sample);content.dressCode={theme:'Soft <linen>',description:'Busana pilihan keluarga.',colors:[{name:'Ivory',hex:'#D7C9B7'},{name:'Hijau keluarga',hex:'#737764'},{name:'Unsafe',hex:'url(javascript:alert(1))'}],avoid:['Neon']};
  const Dress=load(fileURLToPath(new URL('src/components/sections/DressCodeSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Dress,{config:content,locale:'en'}));
  for(const text of ['Soft &lt;linen&gt;','Busana pilihan keluarga.','Hijau keluarga','Neon','Please avoid'])assert.ok(html.includes(text),text);
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,2);assert.match(html,/role="group"/);assert.doesNotMatch(html,/<button|aria-pressed|role="status"|Unsafe|javascript:/);
});

test('each nonempty Villa ceremony has a drawing rail and real dots without changing saved events',()=>{
  const content=structuredClone(sample);content.events.akad.title='Upacara <keluarga>';content.rundown={akad:[{time:'Pagi hari',title:'Doa & restu'},{time:'',title:'Ramah tamah'}],resepsi:[]};
  const Rundown=load(fileURLToPath(new URL('src/components/sections/RundownSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Rundown,{config:content,locale:'id'}));
  assert.match(html,/Upacara &lt;keluarga&gt;/);assert.match(html,/Pagi hari/);assert.match(html,/Doa &amp; restu/);assert.match(html,/Ramah tamah/);
  assert.equal((html.match(/class="vs-program-line"/g)||[]).length,1);assert.equal((html.match(/class="vs-program-dot"/g)||[]).length,2);assert.doesNotMatch(html,/data-vs-reveal="type"[^>]*><time/);
});

test('the added Villa ornaments have original sources, true transparency and a compact delivered payload',async()=>{
  const sharp=runtime('sharp'),manifest=JSON.parse(fs.readFileSync(new URL('refinement-assets.manifest.json',theme),'utf8'));let total=0;
  assert.deepEqual(manifest.assets.map(asset=>asset.key),['olive','ribbon','villa']);
  for(const asset of manifest.assets){
    const file=new URL(asset.path,theme),data=fs.readFileSync(file),original=fs.readFileSync(new URL(asset.original,theme));
    assert.equal(data.length,asset.bytes);total+=asset.bytes;assert.equal(createHash('sha256').update(data).digest('hex'),asset.sha256);assert.equal(createHash('sha256').update(original).digest('hex'),asset.originalSha256);
    const meta=await sharp(fileURLToPath(file)).metadata(),stats=await sharp(fileURLToPath(file)).stats();assert.equal(meta.hasAlpha,true);assert.equal(stats.channels[3].min,0);assert.equal(meta.width,asset.width);assert.equal(meta.height,asset.height);
    assert.equal(asset.generation.tool,'image_gen (built-in)');assert.ok(asset.generation.prompt.length>100);assert.equal(asset.licenseStatus,'generated');
  }
  assert.ok(total<300_000,`Ornament payload: ${total} bytes`);
});
