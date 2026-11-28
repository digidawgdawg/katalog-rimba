import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';

const theme=new URL('../resources/invitations/themes/floral/bleuet-jardin-scroll/',import.meta.url);
const {visibleConfig,visibleSections,weddingMonth}=await import(new URL('src/lib/presentation.mjs',theme));
const sample=JSON.parse(fs.readFileSync(new URL('invitation.config.json',theme),'utf8'));
const runtime=createRequire(new URL('../resources/js/build/package.json',import.meta.url));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const modules=new Map();
function load(file){
  if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
  if(modules.has(file))return modules.get(file).exports;
  const module={exports:{}};modules.set(file,module);
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
  function require(name){
    if(!name.startsWith('.'))return runtime(name);
    const base=path.resolve(path.dirname(file),name),target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
    if(!target)throw Error('Missing '+name);return load(target);
  }
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/bleuet-jardin-scroll'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));
const Section=load(fileURLToPath(new URL('src/components/RenderSection.tsx',theme))).default;
const renderSection=(id,config=structuredClone(sample))=>renderToStaticMarkup(React.createElement(Section,{id,config,locale:config.locale,mode:'catalog',guest:'Keluarga',submitResponse:async()=>{}}));

test('each event has its own garden artwork and puts customer details before the ceremony calendar',()=>{
  const config=structuredClone(sample);
  for(const id of ['akad','resepsi']){
    config.events[id].venue='Rumah <Keluarga>';
    const html=renderSection(id,config);
    assert.ok(html.includes(`/images/events/bleuet-${id}-garden-v3.webp`));
    assert.match(html,/Rumah &lt;Keluarga&gt;/);
    assert.match(html,/calendar\.google\.com/);
    assert.match(html,/google\.com\/maps/);
    if(id==='akad')assert.ok(html.indexOf('Rumah &lt;Keluarga&gt;')<html.indexOf('bj-calendar'));
    assert.doesNotMatch(html,/bleuet-couple-v1|bleuet-bride-v1/);
  }
});

test('event photographs are used only when the customer assigns them to that event',()=>{
  const config=structuredClone(sample);config.sectionPhotos={akad:[{src:'/customer/venue.webp',alt:'Tempat keluarga'}]};
  assert.match(renderSection('akad',config),/src="\/customer\/venue.webp"/);
  assert.doesNotMatch(renderSection('akad',config),/bleuet-akad-garden-v3/);
  assert.doesNotMatch(renderSection('resepsi',config),/\/customer\/venue.webp/);
});

test('dress palette has named keyboard controls, filters unsafe colors and preserves customer guidance',()=>{
  const config=structuredClone(sample);
  config.dressCode={theme:'Garden <blue>',description:'Busana keluarga kami.',colors:[{name:'Biru pilihan',hex:'#8899AA'},{name:'Invalid',hex:'url(unsafe)'}],avoid:['Putih <pengantin>']};
  const html=renderSection('dresscode',config);
  assert.match(html,/Garden &lt;blue&gt;/);assert.match(html,/Busana keluarga kami\./);
  assert.match(html,/<button[^>]*aria-pressed="false"[^>]*>.*Biru pilihan/);
  assert.match(html,/Putih &lt;pengantin&gt;/);
  assert.doesNotMatch(html,/url\(unsafe\)|Invalid|bj-look-strip|bleuet-bride-v1/);
  config.dressCode.colors=[];
  assert.doesNotMatch(renderSection('dresscode',config),/bj-palette-list|<button/);
});

test('floral album keeps every valid customer photograph as a focusable lightbox opener',()=>{
  const config=structuredClone(sample);config.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Kenangan ${i}`}));
  config.gallery.push({src:'javascript:alert(1)',alt:'Unsafe'});
  const html=renderSection('gallery',config);
  assert.match(html,/bj-album-grid/);
  assert.equal((html.match(/data-photo="/g)||[]).length,53);
  assert.equal((html.match(/aria-label="Perbesar foto/g)||[]).length,53);
  assert.match(html,/data-gallery-dialog/);assert.doesNotMatch(html,/javascript:|Unsafe/);
});

test('Bleuet Jardin exposes all fourteen Warisan sections, without capping the gallery',()=>{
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
  for(const name of ['bleuet-couple-v1','bleuet-paper-v1','bleuet-canopy-v1','bleuet-swag-v1','bleuet-bride-v1','bleuet-groom-v1','bleuet-petal-v1']){
    assert.ok(fs.statSync(new URL(`public/images/${name}.webp`,theme)).size>1000);
  }
  assert.match(sample.music.src,/\/bleuet-jardin-scroll\/audio\//);
  assert.match(sample.demoVideo,/\/bleuet-jardin-scroll\/video\//);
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
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!bleuet-jardin-scroll)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|bleuet-couple-v1|bleuet-bride-v1|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered and lower-package sections cannot leak into the reader',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  assert.equal((render(c).match(/data-photo="/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

test('Bleuet Jardin keeps the invitation unobstructed without preview settings or floating play controls',()=>{
  for(const mode of ['catalog','private','public']){
    const html=render(structuredClone(sample),{mode});
    assert.doesNotMatch(html,/bj-preview-tools|bj-tools|bj-icon-button|Tampilan contoh|Preview appearance/);
    assert.match(html,/<video[^>]*controls=""/,'Video playback remains available in its own section');
    assert.match(html,/<audio[^>]*bleuet-notes\.wav/,'Music still follows the invitation opening gesture');
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
  }
});



test('guest details are optional, escaped and never granted by customer flags on a lower package',()=>{
 const config=structuredClone(sample);config.guestInfo={transport:'<script>unsafe</script>',accommodation:'Hotel pilihan keluarga',note:''};
 let html=render(config);assert.match(html,/&lt;script&gt;unsafe&lt;\/script&gt;/);assert.doesNotMatch(html,/<script/);
 config.entitlements.customStyle=false;html=render(config);assert.doesNotMatch(html,/Hotel pilihan keluarga|bj-guest-details/);
 config.entitlements.customStyle=true;config.guestInfo={transport:'',accommodation:'',note:''};assert.doesNotMatch(render(config),/bj-guest-details/);
});

test('the renderer boundary accepts optional guest details and rejects malformed or oversized values',()=>{
 const {isInvitationConfig}=load(path.resolve('resources/invitations/themes/floral/bleuet-jardin-scroll/src/lib/validate-config.ts'));
 assert.equal(isInvitationConfig(sample),true);
 for(const guestInfo of [null,[],{transport:3,accommodation:''},{transport:'',accommodation:[]},{transport:'',accommodation:'',note:{}},{transport:'x'.repeat(1001),accommodation:''}])assert.equal(isInvitationConfig({...structuredClone(sample),guestInfo}),false);
 const config=structuredClone(sample);delete config.guestInfo;assert.equal(isInvitationConfig(config),true);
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

test('the floral cover remains typographic and customer names are escaped without injecting a photo',()=>{
  const Cover=load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme))).default;
  const couple=structuredClone(sample.couple);couple.bride.name='<script>Alya</script>';
  const html=renderToStaticMarkup(React.createElement(Cover,{couple,weddingDate:sample.weddingDate,guest:'Keluarga & Sahabat',locale:'id'}));
  assert.match(html,/bleuet-canopy-v1/);assert.match(html,/bleuet-swag-v1/);
  assert.match(html,/&lt;script&gt;Alya&lt;\/script&gt;/);assert.match(html,/Keluarga &amp; Sahabat/);
  assert.doesNotMatch(html,/bleuet-couple|bleuet-bride|cover-image|<script|src=""/);
  assert.match(html,/\u2193/);
});

test('the Warisan program can be explored in a native focusable scroll track',()=>{
  const config=structuredClone(sample),html=render(config);
  assert.match(html,/<ol class="bj-timeline" tabindex="0" aria-label="Geser atau gulir/);
  for(const group of Object.values(config.rundown))for(const item of group){assert.ok(html.includes(item.title));assert.ok(html.includes(item.time));}
  assert.match(html,/Kalender pernikahan/);assert.match(html,/Something blue/);
  assert.match(html,/bj-lightbox-image/);assert.doesNotMatch(html,/mm-lightbox-image/);
  assert.doesNotMatch(html,/bleuet-venue|bleuet-silk|bleuet-botanical|bj-postmark|bj-cover-image/);
});

test('falling petals follow the animation, decoration and package controls',()=>{
  const config=structuredClone(sample);
  assert.match(render(config),/bj-petals/);
  for(const style of [{animation:false},{decorations:false}])assert.doesNotMatch(render(config,{style}),/bj-petals/);
  config.entitlements.customStyle=false;assert.doesNotMatch(render(config),/bj-petals/);
});

test('all configured media ships locally and the botanical cutouts retain transparency',()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8'));
  const urls=JSON.stringify(sample).match(/\/assets\/renderers\/bleuet-jardin-scroll\/[a-z0-9/.-]+/g)||[];
  for(const url of urls)assert.ok(fs.statSync(new URL('public/'+url.split('/bleuet-jardin-scroll/')[1],theme)).size>0,url);
  for(const name of ['canopy','swag','petal']){
    const asset=manifest.assets.find(item=>item.path.endsWith(`bleuet-${name}-v1.webp`));
    assert.equal(asset.transparent,true);assert.match(asset.generationPrompt,/transparent/i);
  }
  for(const name of ['garland','bouquet','sprig','swag']){
    const item=manifest.assets.find(asset=>asset.path.endsWith(`bleuet-${name}-v2.webp`));
    assert.equal(item.transparent,true);assert.match(item.generationPrompt,/transparent/i);
    assert.ok(fs.statSync(new URL(item.path,theme)).size>1000);
    for(const [filename,digest] of [[item.path,item.sha256],[item.sourcePath,item.sourceSha256]])assert.equal(createHash('sha256').update(fs.readFileSync(new URL(filename,theme))).digest('hex'),digest);
  }
  for(const name of ['akad','resepsi']){
    const item=manifest.assets.find(asset=>asset.path.endsWith(`bleuet-${name}-garden-v3.webp`));
    assert.equal(item.transparent,true);assert.match(item.generationPrompt,/transparent/i);
    for(const [filename,digest] of [[item.path,item.sha256],[item.sourcePath,item.sourceSha256]])assert.equal(createHash('sha256').update(fs.readFileSync(new URL(filename,theme))).digest('hex'),digest);
  }
  assert.equal(manifest.assets.filter(item=>item.path.endsWith('.webp')).length,13);
});

