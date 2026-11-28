import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/elegant/perle-azure-scroll/',import.meta.url);
const {visibleConfig,visibleSections,weddingMonth}=await import(new URL('src/lib/presentation.mjs',theme));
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
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/perle-azure-scroll'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

test('Perle Azure exposes all fourteen Warisan sections, without capping the gallery',()=>{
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
  for(const name of ['perle-couple-v1','perle-venue-v1','perle-silk-v1','perle-bride-v1','perle-groom-v1','perle-botanical-v1']){
    assert.ok(fs.statSync(new URL(`public/images/${name}.webp`,theme)).size>1000);
  }
  assert.match(sample.music.src,/\/perle-azure-scroll\/audio\//);
  assert.match(sample.demoVideo,/\/perle-azure-scroll\/video\//);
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
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!perle-azure-scroll)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|perle-couple-v1|perle-bride-v1|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered and lower-package sections cannot leak into the reader',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  assert.equal((render(c).match(/data-photo="/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

test('Perle Azure keeps the invitation unobstructed without preview settings or floating play controls',()=>{
  for(const mode of ['catalog','private','public']){
    const html=render(structuredClone(sample),{mode});
    assert.doesNotMatch(html,/pa-preview-tools|pa-tools|pa-icon-button|Tampilan contoh|Preview appearance/);
    assert.match(html,/<video[^>]*controls=""/,'Video playback remains available in its own section');
    assert.match(html,/<audio[^>]*perle-notes\.wav/,'Music still follows the invitation opening gesture');
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
  }
});



test('the cover follows the customer photo and collapses an empty or unsafe photo area',()=>{
  const Cover=load(path.resolve(new URL('src/components/sections/CoverSection.tsx',theme).pathname.replace(/^\/([A-Za-z]:)/,'$1'))).default;
  for(const heroSrc of ['',undefined,'javascript:alert(1)']){
    const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc,locale:'id'}));
    assert.match(html,/data-has-photo="false"/);assert.doesNotMatch(html,/pa-cover-image|src=""/);assert.match(html,/\u2193/);
  }
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc:'/customer/cover.webp',locale:'id'}));
  assert.match(html,/data-has-photo="true"/);assert.match(html,/src="\/customer\/cover.webp"/);
});

test('guest details are optional, escaped and never granted by customer flags on a lower package',()=>{
 const config=structuredClone(sample);config.guestInfo={transport:'<script>unsafe</script>',accommodation:'Hotel pilihan keluarga',note:''};
 let html=render(config);assert.match(html,/&lt;script&gt;unsafe&lt;\/script&gt;/);assert.doesNotMatch(html,/<script/);
 config.entitlements.customStyle=false;html=render(config);assert.doesNotMatch(html,/Hotel pilihan keluarga|pa-guest-details/);
 config.entitlements.customStyle=true;config.guestInfo={transport:'',accommodation:'',note:''};assert.doesNotMatch(render(config),/pa-guest-details/);
});

test('the renderer boundary accepts optional guest details and rejects malformed or oversized values',()=>{
 const {isInvitationConfig}=load(path.resolve('resources/invitations/themes/elegant/perle-azure-scroll/src/lib/validate-config.ts'));
 assert.equal(isInvitationConfig(sample),true);
 for(const guestInfo of [null,[],{transport:3,accommodation:''},{transport:'',accommodation:[]},{transport:'',accommodation:'',note:{}},{transport:'x'.repeat(1001),accommodation:''}])assert.equal(isInvitationConfig({...structuredClone(sample),guestInfo}),false);
 const config=structuredClone(sample);delete config.guestInfo;assert.equal(isInvitationConfig(config),true);
});

test('Perle Azure renders its oval cover, complete wedding calendar and optional guest accordions',()=>{
  const config=structuredClone(sample),html=render(config);
  assert.match(html,/pa-cover-image/);assert.match(html,/perle-botanical-v1\.webp/);
  assert.match(html,/Kalender pernikahan/);assert.match(html,/aria-current="date"><time dateTime="2027-11-21">21/);
  assert.match(html,/<details class="pa-guest-detail"><summary>/);assert.match(html,/Pearl &amp; powder blue/);
  assert.doesNotMatch(html,/pa-stamp-bar|pa-postmark|pa-cityline|perle-detail-v1|perle-paper-v1|perle-rose-v1/);
});

test('cover and couple use the same isolated portrait window so botanical images cannot become framed photographs',async()=>{
  const {PortraitFrame}=load(fileURLToPath(new URL('src/components/Stationery.tsx',theme)));
  const html=renderToStaticMarkup(React.createElement(PortraitFrame,{src:'/customer/portrait.webp',alt:'Potret keluarga',fallback:'A',ornament:true}));
  assert.match(html,/<div class="pa-portrait-window"[^>]*><img[^>]*src="\/customer\/portrait.webp"/);
  assert.ok(html.indexOf('perle-botanical-v1.webp')>html.indexOf('</div>'),'botanical sits outside the clipped photo window');
  const metadata=await runtime('sharp')(fileURLToPath(new URL('public/images/perle-botanical-v1.webp',theme))).metadata();
  assert.ok(html.includes('width="'+metadata.width+'" height="'+metadata.height+'"'),'botanical dimensions match the real transparent asset');
  assert.equal((render(structuredClone(sample)).match(/data-pa-portrait-frame=/g)||[]).length,3);
  const empty=renderToStaticMarkup(React.createElement(PortraitFrame,{src:'javascript:alert(1)',alt:'Potret <keluarga>',fallback:'A'}));
  assert.doesNotMatch(empty,/javascript:|src=""/);assert.match(empty,/pa-photo-fallback/);assert.match(empty,/Potret &lt;keluarga&gt;/);
});

test('Perle dress code preserves custom notes and displays only valid named colour references',()=>{
  const config=structuredClone(sample);config.dressCode={theme:'Busana <keluarga>',description:'Pilihan nyaman keluarga.',avoid:['Neon'],colors:[{hex:'#A7BDC9',name:'Biru keluarga'},{hex:'#C4CECF',name:'Mutiara'},{hex:'url(unsafe)',name:'Unsafe'}]};
  const Dress=load(fileURLToPath(new URL('src/components/sections/DressCodeSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Dress,{config,locale:'en'}));
  for(const text of ['Busana &lt;keluarga&gt;','Pilihan nyaman keluarga.','Biru keluarga','Neon','Please avoid'])assert.ok(html.includes(text),text);
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,2);assert.match(html,/role="group"/);assert.doesNotMatch(html,/<button|aria-pressed|role="status"|Unsafe|url\(unsafe\)/);
});

test('Perle rundown retains saved ceremony names and times with a continuous drawing rail per session',()=>{
  const config=structuredClone(sample);config.events.akad.title='Upacara <keluarga>';config.rundown={akad:[{time:'Pagi hari',title:'Doa & restu'},{time:'',title:'Ramah tamah'}],resepsi:[]};
  const Rundown=load(fileURLToPath(new URL('src/components/sections/RundownSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Rundown,{config,locale:'id'}));
  for(const text of ['Upacara &lt;keluarga&gt;','Pagi hari','Doa &amp; restu','Ramah tamah'])assert.ok(html.includes(text),text);
  assert.equal((html.match(/class="pa-program-line"/g)||[]).length,1);assert.equal((html.match(/class="pa-program-dot"/g)||[]).length,2);
});

test('basic Perle invitations keep section entrances while honoring the owner animation switch',()=>{
  const config=structuredClone(sample);config.entitlements.customStyle=false;
  assert.match(render(config),/data-animation="on"/);assert.match(render(config,{style:{animation:false}}),/data-animation="off"/);
});

test('the full calendar handles leap years, Monday alignment and invitation time zones',()=>{
  const leap=weddingMonth('2028-02-29T23:30:00+07:00','en');
  assert.equal(leap.month,'February 2028');assert.equal(leap.days.filter(Boolean).length,29);
  assert.equal(leap.days[0],null);assert.equal(leap.days[1].number,1);
  assert.equal(leap.days.filter(day=>day?.selected).length,1);
  assert.equal(leap.days.find(day=>day?.selected).iso,'2028-02-29');
  const shifted=weddingMonth('2027-11-21T18:30:00Z','id','Asia/Makassar');
  assert.equal(shifted.days.find(day=>day?.selected).iso,'2027-11-22');
  for(const input of ['', 'unknown', '2027-99-99'])assert.equal(weddingMonth(input),null);
  assert.equal(weddingMonth(sample.weddingDate,'id','Invalid/Zone'),null);
});

test('each configured media asset resolves within this master and decorative flowers preserve alpha',()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8'));
  const configured=JSON.stringify(sample).match(/\/assets\/renderers\/perle-azure-scroll\/[a-z0-9/.-]+/g)||[];
  for(const url of configured)assert.ok(fs.statSync(new URL('public/'+url.split('/perle-azure-scroll/')[1],theme)).size>0,url);
  const flower=manifest.assets.find(asset=>asset.path.endsWith('perle-botanical-v1.webp'));
  assert.equal(flower.transparent,true);assert.ok(flower.generationPrompt.includes('transparent'));
  assert.equal(manifest.assets.filter(asset=>asset.path.endsWith('.webp')).length,6);
});
