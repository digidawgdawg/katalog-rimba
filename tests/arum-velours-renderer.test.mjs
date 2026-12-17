import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import { createRequire } from 'node:module';
import { accentInk, appearanceVariables, calendarUrl, visibleSections, readingProgress, activeSection, sectionFromHash, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/elegant/arum-velours/src/lib/presentation.mjs';
import { weddingCalendar } from '../resources/invitations/_shared/lib/wedding-calendar.mjs';


const root = path.resolve(import.meta.dirname, '..');

const source = path.join(root, 'resources/invitations/themes/elegant/arum-velours');

const runtime = createRequire(path.join(root, 'resources/js/build/package.json'));

const ts = runtime('typescript'), React = runtime('react');

const { renderToStaticMarkup } = runtime('react-dom/server');

const example = () => JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json'), 'utf8'));

test('every Eloise artwork in Arum is packaged intact, light and licensed as original or generated',async()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(source,'assets.manifest.json'))),sharp=runtime('sharp');
  const art=manifest.assets.filter(asset=>asset.path.startsWith('public/images/arum/'));
  assert.deepEqual(art.map(asset=>path.basename(asset.path,'.webp')).sort(),['corner','floral-cluster','floral-spray','frame-arch','frame-band','frame-event','frame-landscape','frame-oval','gold-swirl','ic-calendar','ic-camera','ic-car','ic-clock','ic-dress','ic-envelope','ic-gift','ic-hotel','ic-map','ic-note','ic-suit','paper','seal','seal-plain']);
  for(const asset of art){
    const bytes=fs.readFileSync(path.join(source,asset.path)),metadata=await sharp(bytes).metadata();
    assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256);assert.equal(bytes.length,asset.bytes);
    assert.equal(metadata.format,'webp');assert.equal(metadata.width,asset.dimensions.width);assert.equal(metadata.height,asset.dimensions.height);
    assert.equal(!!metadata.hasAlpha,asset.transparent);assert.equal(asset.licenseStatus,['corner','floral-cluster','floral-spray','seal','seal-plain'].includes(path.basename(asset.path,'.webp'))?'generated':'original');assert.match(asset.source,/assets\/katsudoto-eloise\//);
    assert.ok(bytes.length<240*1024,`${asset.path} stays light`);
    assert.deepEqual(fs.readFileSync(path.join(root,'public/assets/renderers/arum-velours',asset.path.replace(/^public\//,''))),bytes);
  }
  for(const asset of manifest.assets)assert.ok(fs.existsSync(path.join(source,asset.path)),asset.path);
  assert.match(manifest.reference,/No reference photos, logo or artwork reused/);
  assert.doesNotMatch(JSON.stringify(manifest),/katsudoto\.id\/(?!107754)|\/sogan\//);
});

test('sections follow the reference motion grammar with role-based entrances',()=>{
  const config=example(),Couple=modules().component('components/sections/CoupleSection.tsx');
  const couple=renderToStaticMarkup(React.createElement(Couple,{couple:config.couple,locale:'id'}));
  assert.match(couple,/data-ar-reveal="fade-up-right"/);assert.match(couple,/data-ar-reveal="fade-up-left"/);
  assert.match(couple,/ar-person-name" data-ar-reveal="zoom-in"/);assert.match(couple,/ar-person-role" data-ar-reveal="fade-up"/);
  assert.match(couple,/class="ar-oval "/);assert.match(couple,/class="ar-oval ar-oval-mirror"/);assert.match(couple,/images\/arum\/frame-oval\.webp/);assert.match(couple,/ar-people-amp/);
  const Stage=modules().component('components/HeritageStage.tsx');
  const linen=renderToStaticMarkup(React.createElement(Stage,{active:'lovestory'})),ivory=renderToStaticMarkup(React.createElement(Stage,{active:'couple'}));
  assert.match(linen,/data-tone="linen"/);assert.match(ivory,/data-tone="ivory"/);assert.match(linen,/data-petals="off"/);assert.match(ivory,/data-petals="on"/);
  for(const html of [linen,ivory]){
    assert.match(html,/class="ar-stage" data-ar-stage="" data-ar-ambient/);
    assert.equal((html.match(/<img src="[^"]*images\/arum\/corner\.webp"/g)||[]).length,4,'both diagonals stay mounted so the roses crossfade instead of popping');
    for(const corner of ['tl','tr','bl','br'])assert.match(html,new RegExp('ar-corner-'+corner));
    assert.doesNotMatch(html,/data-ar-reveal/,'stage roses never ride the scroll-reveal');
  }
  assert.ok(!fs.existsSync(path.join(source,'src/components/HeritageMargins.tsx')),'per-section margins no longer scroll their paper and roses away');
  const css=fs.readFileSync(path.join(source,'src/app/globals.css'),'utf8');
  assert.match(css,/\.ar-content,\.ar-section\{background:none\}/);assert.match(css,/\.ar-story-note\{position:sticky;/);assert.match(css,/\.ar-stage-corner\{opacity:0;transform:scale\(\.9\);transition:/);
  for(const name of ['ar-fade-up','ar-fade-down','ar-fade-left','ar-fade-right','ar-fade-up-left','ar-fade-up-right','ar-zoom-in','ar-zoom-in-up','ar-zoom-out','ar-goyang','ar-goyang-soft','ar-petal'])assert.match(css,new RegExp(`@keyframes ${name}\\{`));
  for(const kind of ['fade-down','fade-left','fade-right','fade-up-left','fade-up-right','zoom-in','zoom-in-up','zoom-out'])assert.match(css,new RegExp(`\\[data-ar-motion=${kind}\\]\\[data-ar-state=shown\\]\\{animation-name:ar-${kind}`));
  assert.match(css,/prefers-reduced-motion:reduce\)\{\.ar-master \*/);
});

test('the printed calendar marks the correct wedding date across leap years and time zones',()=>{
  const leap=weddingCalendar('2028-02-29T16:00:00+07:00','id','Asia/Jakarta');
  assert.equal(leap.day,29);assert.equal(leap.month,'Februari 2028');
  assert.equal(leap.weeks.flat().filter(Boolean).length,29);assert.ok(leap.weeks.every(week=>week.length===7));
  const rollover=weddingCalendar('2027-12-31T18:00:00Z','en','Asia/Jakarta');
  assert.equal(rollover.day,1);assert.equal(rollover.month,'January 2028');
  assert.equal(weddingCalendar('2027-12-31T18:00:00Z','en','UTC').day,31);
  assert.equal(weddingCalendar('not-a-date','id','Asia/Jakarta'),null);
  assert.equal(weddingCalendar('','id','Asia/Jakarta'),null);
  assert.equal(weddingCalendar('2028-02-20','id','invalid-zone'),null);
});

test('Arum media frames preserve every gallery trigger and native film controls inside an ivory mount',()=>{
  const config=example(),Gallery=modules().component('components/sections/GallerySection.tsx');
  const gallery=renderToStaticMarkup(React.createElement(Gallery,{photos:config.gallery,locale:'id'}));
  assert.equal((gallery.match(/data-ar-media-frame="photo"/g)||[]).length,config.gallery.length);
  assert.equal((gallery.match(/data-gallery-original="true"/g)||[]).length,config.gallery.length);
  assert.doesNotMatch(gallery,/refresh-v2|corner\.webp/);
  assert.equal((gallery.match(/ar-media-frame-landscape/g)||[]).length,1,'only the lead photograph takes the landscape frame');
  const Video=modules().component('components/sections/VideoSection.tsx');
  const film=renderToStaticMarkup(React.createElement(Video,{src:'/our-film.webm',poster:'/our-poster.webp',locale:'id',mode:'public'}));
  assert.match(film,/data-ar-media-frame="film"/);assert.match(film,/ar-media-frame-landscape/);assert.match(film,/frame-landscape\.webp/);assert.match(film,/<video[^>]*controls=""/);assert.match(film,/src="\/our-film.webm"/);assert.match(film,/poster="\/our-poster.webp"/);
});

test('Arum Velours attire preserves editable guidance, selected colors and an empty avoid list',()=>{
  const config=example(),changes=[];config.dressCode={theme:'Batik <keluarga>',description:'Busana pilihan keluarga.',colors:[{name:'Merlot kami',hex:'#762A32'},{name:'Unsafe',hex:'url(bad)'}],avoid:[]};
  const Dress=modules({react:{...React,useState:()=>['#762A32',value=>changes.push(value)]}}).component('components/sections/DressCodeSection.tsx');
  const tree=Dress({config,locale:'id'}),html=renderToStaticMarkup(tree);
  assert.match(html,/ar-attire-card/);assert.match(html,/images\/arum\/ic-suit\.webp/);assert.match(html,/images\/arum\/ic-dress\.webp/);assert.match(html,/Batik &lt;keluarga&gt;/);assert.match(html,/Busana pilihan keluarga/);assert.doesNotMatch(html,/Unsafe|url\(bad\)|Mohon hindari/);
  find(tree,node=>node.type==='button'&&node.props['aria-pressed']===true).props.onClick();assert.deepEqual(changes,['#762A32']);assert.match(html,/role="status"[^>]*aria-live="polite"/);
});

test('Arum Velours closes with an accessible logo and no visible attribution',()=>{
  assert.ok(fs.existsSync(path.join(source,'public/icon.png')),'the masked logo must ship inside the master package');
  assert.deepEqual(fs.readFileSync(path.join(root,'public/assets/renderers/arum-velours/icon.png')),fs.readFileSync(path.join(source,'public/icon.png')));
  const Closing=modules().component('components/sections/ClosingSection.tsx');
  for(const locale of ['id','en']){
    const html=renderToStaticMarkup(React.createElement(Closing,{config:example(),locale,mode:'catalog'}));
    const footer=html.match(/<footer[^>]*aria-label="Rimba Digital"[^>]*>(.*?)<\/footer>/s);
    assert.ok(footer);assert.match(footer[1],/aria-label="Rimba Digital"/);assert.equal(footer[1].replace(/<[^>]*>/g,'').trim(),'');assert.doesNotMatch(html,/Dibuat oleh|Created by|Made by/);
  }
});


function modules(overrides = {}, globals = {}) {
  const cache = new Map();
  function load(file) {
    if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8'));
    if (cache.has(file)) return cache.get(file).exports;
    const module = { exports: {} }; cache.set(file, module);
    const result = ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file.replace(/\.mjs$/, '.ts'), compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } });
    function require(name) {
      if (name in overrides) return overrides[name];
      if (name.startsWith('.')) {
        const base = path.resolve(path.dirname(file), name);
        const target = [base, base + '.ts', base + '.tsx', base + '.mjs', base + '.json'].find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
        if (!target) throw Error('Missing module: ' + name);
        return load(target);
      }
      return runtime(name);
    }
    vm.runInNewContext(result.outputText, { module, exports: module.exports, require, URL, URLSearchParams, Intl, console, process: { env: { RIMBA_BUNDLED_RENDERER: '1' } }, ...globals }, { filename: file });
    return module.exports;
  }
  return { load, component: file => load(path.join(source, 'src', file)).default };
}

function find(tree, match) {
  if (!tree || typeof tree !== 'object') return null;
  if (match(tree)) return tree;
  return React.Children.toArray(tree.props?.children).map(child => find(child, match)).find(Boolean);
}

test('Arum Velours frames the couple in a gold arch between rose corners with edited cover data and no floating controls',()=>{
  const config=example();
  const Cover=modules().component('components/sections/CoverSection.tsx');
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:config.couple,weddingDate:config.weddingDate,heroSrc:'/customer/couple.webp',title:'Pernikahan keluarga',guest:'Keluarga <Alya>',locale:'id'}));
  for(const asset of ['frame-arch','floral-cluster'])assert.match(html,new RegExp('images/arum/'+asset+'\\.webp'));
  assert.doesNotMatch(html,/corner\.webp/,'the live cover borrows the fixed stage roses');
  assert.match(html,/class="ar-arch ar-cover-arch"/);assert.match(html,/ar-cover-has-photo/);assert.match(html,/src="\/customer\/couple\.webp"/);
  assert.doesNotMatch(html,/\.svg"/);
  assert.match(html,/Kirana/);assert.match(html,/Arya/);
  const staticCover=renderToStaticMarkup(React.createElement(Cover,{couple:config.couple,weddingDate:config.weddingDate,master:true,locale:'id'}));
  assert.doesNotMatch(staticCover,/ar-petals|ar-cover-has-photo/);assert.equal((staticCover.match(/<img src="[^"]*corner\.webp"/g)||[]).length,2,'the catalog still image keeps its own corners');assert.match(html,/Keluarga &lt;Alya&gt;/);
  const Master=modules().component('components/MasterInvitation.tsx');
  const all=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu',videoUrl:'/film.webm',submitResponse:async()=>{}}));
  for(const id of['cover','couple','akad','resepsi','gallery','video','rsvp','extras','guestinfo','closing'])assert.ok(all.includes(`id="ar-${id}"`));
  assert.doesNotMatch(all,/floating-controls|slideshow|src=""/);
  assert.match(all,/ar-music/,'music can be paused inline in the cover');
});

test('Arum Velours keeps readable ivory and gold surfaces and validates only its own master identity',()=>{
  const c=example(),color=hex=>hex.slice(1).match(/../g).map(n=>parseInt(n,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  const ratio=(a,b)=>(Math.max(color(a),color(b))+.05)/(Math.min(color(a),color(b))+.05);
  assert.ok(ratio(c.theme.colors.text,c.theme.colors.bg)>=4.5);
  assert.ok(ratio('#FFF9EE',c.theme.colors.accent)>=4.5);
  assert.ok(ratio(c.theme.colors.textMuted,c.theme.colors.surface)>=4.5);
  const manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json')));
  assert.equal(manifest.category,'Elegan');assert.equal(manifest.design,'minimal');assert.equal(manifest.preview.package,'warisan');
  const validator=modules().load(path.join(source,'src/lib/validate-config.ts')).isInvitationConfig;
  assert.equal(validator(c),true);assert.equal(validator({...c,templateId:'bleu-vow-scroll'}),false);
});

function heritageMotionHarness(preference, deviceReduced=false, opening='open',withAmbient=false,reveals=[]) {
  const effects=[],events=new Map(),paneEvents=new Map(),ambient={dataset:withAmbient==='stage'?{arStage:''}:{}};let mediaChanged,enter,ambientEnter,mutationChanged,dialog=false,observerOptions,disconnected=0;
  const target={dataset:{},className:'ar-copy',style:{setProperty(){},removeProperty(){}},matches:()=>false,closest:()=>null,getBoundingClientRect:()=>({top:1200,bottom:1260}),contains:()=>false};
  const pane={getBoundingClientRect:()=>({top:0,bottom:844}),addEventListener:(name,fn)=>paneEvents.set(name,fn),removeEventListener:name=>paneEvents.delete(name)};
  const shell={dataset:{},querySelector:selector=>selector==='.ar-scroll'?pane:selector==='dialog[open]'&&dialog?{}:null,querySelectorAll:selector=>selector==='.ar-section-inner,.ar-cover-copy'?[{children:[target]}]:selector==='[data-ar-ambient]'&&withAmbient?[ambient]:selector==='[data-ar-reveal]'?reveals:[]};
  let ref=0;const fakeReact={...React,useRef:initial=>({current:ref++===0?shell:initial}),useEffect:fn=>effects.push(fn)};
  const media={matches:deviceReduced,addEventListener:(_name,fn)=>{mediaChanged=fn;},removeEventListener(){}};
  const document={hidden:false,documentElement:{dataset:{rimbaOpening:opening}},addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
  const {useHeritageMotion}=modules({react:fakeReact},{document,matchMedia:()=>media,MutationObserver:class{constructor(fn){mutationChanged=fn;}observe(){}disconnect(){}},IntersectionObserver:class{constructor(callback,options){if(options.rootMargin) {enter=callback;observerOptions=options;}else ambientEnter=callback;}observe(){}unobserve(){}disconnect(){disconnected++;}}}).load(path.join(source,'src/lib/useHeritageMotion.ts'));
  useHeritageMotion(preference,'cover,rsvp');const cleanup=effects[0]();
  return {target,shell,pane,media,document,events,paneEvents,ambient,cleanup,enter:entry=>enter(entry),ambientEnter:entry=>ambientEnter(entry),mutationChanged:()=>mutationChanged(),setDialog:value=>{dialog=value;mutationChanged();},changed:()=>mediaChanged(),options:()=>observerOptions,disconnected:()=>disconnected};
}

test('Arum ambient rose corners and petals pause behind the gate, offscreen, in dialogs, on request and in a hidden tab',()=>{
  const h=heritageMotionHarness(undefined,false,'closed',true),running=()=>h.ambient.dataset.arRunning;
  h.ambientEnter([{target:h.ambient,isIntersecting:true}]);assert.equal(running(),'false');
  h.document.documentElement.dataset.rimbaOpening='open';h.events.get('invitation-open')();assert.equal(running(),'true');
  h.document.hidden=true;h.events.get('visibilitychange')();assert.equal(running(),'false');
  h.document.hidden=false;h.events.get('visibilitychange')();assert.equal(running(),'true');
  h.shell.dataset.decorationsPaused='true';h.mutationChanged();assert.equal(running(),'false');
  h.shell.dataset.decorationsPaused='false';h.mutationChanged();assert.equal(running(),'true');
  h.setDialog(true);assert.equal(running(),'false');h.setDialog(false);assert.equal(running(),'true');
  h.document.documentElement.dataset.rimbaAmbient='off';h.events.get('rimba-ambient-change')();assert.equal(running(),'false');
  h.document.documentElement.dataset.rimbaAmbient='on';h.events.get('rimba-ambient-change')();assert.equal(running(),'true');
  h.media.matches=true;h.changed();assert.equal(running(),'false');h.media.matches=false;h.changed();assert.equal(running(),'true');
  h.ambientEnter([{target:h.ambient,isIntersecting:false}]);assert.equal(running(),'false');
  h.cleanup();assert.equal(running(),undefined);assert.equal(h.events.size,0);
});

test('whole rooms never enter with the scroll reveal; only their contents do',()=>{
  const room={dataset:{arReveal:''},className:'ar-section ar-section-gallery',style:{setProperty(){}},matches:selector=>selector.split(',').includes('section'),getBoundingClientRect:()=>({top:1200,bottom:2000})};
  const h=heritageMotionHarness(undefined,false,'open',false,[room]);
  assert.equal(room.dataset.arMotion,undefined);assert.equal(room.dataset.arState,undefined);assert.equal(h.target.dataset.arState,'pending');
  h.cleanup();
});

test('the fixed stage runs its ambient roses without an intersection observer',()=>{
  const h=heritageMotionHarness(undefined,false,'closed','stage'),running=()=>h.ambient.dataset.arRunning;
  assert.equal(running(),'false','still behind the opening gate');
  h.document.documentElement.dataset.rimbaOpening='open';h.events.get('invitation-open')();assert.equal(running(),'true');
  h.document.hidden=true;h.events.get('visibilitychange')();assert.equal(running(),'false');
  h.cleanup();
});

test('Arum Velours motion respects explicit on/off, device preference and the real scroll reader',()=>{
  for(const [preference,device,enabled] of [[undefined,false,true],[undefined,true,false],[true,true,false],[false,false,false]]){
    const h=heritageMotionHarness(preference,device);
    assert.equal(h.shell.dataset.animation,enabled?'on':'off');
    assert.equal(h.target.dataset.arState,enabled?'pending':undefined);
    if(enabled){assert.equal(h.options().root,h.pane);h.enter([{target:h.target,isIntersecting:true}]);assert.equal(h.target.dataset.arState,'shown');h.media.matches=true;h.changed();assert.equal(h.target.dataset.arState,undefined);}
    h.cleanup();assert.equal(h.events.size,0);assert.equal(h.paneEvents.size,0);
  }
});

test('Arum Velours waits for the opening gate and keyboard/focus never leave text hidden',()=>{
  const h=heritageMotionHarness(undefined,false,'closed');
  assert.equal(h.target.dataset.arState,undefined);
  h.events.get('invitation-open')();assert.equal(h.target.dataset.arState,undefined);
  h.document.documentElement.dataset.rimbaOpening='open';h.events.get('rimba-ambient-change')();assert.equal(h.target.dataset.arState,'pending');
  h.events.get('keydown')({key:'Tab'});assert.equal(h.target.dataset.arState,undefined);
  h.events.get('rimba-ambient-change')();assert.equal(h.target.dataset.arState,undefined,'keyboard reading never becomes hidden again');h.target.contains=()=>true;h.paneEvents.get('focusin')({target:{}});assert.equal(h.target.dataset.arState,undefined);
  h.cleanup();assert.ok(h.disconnected()>0);
  for(const key of['ArrowDown','ArrowUp',' ']){
    const keyboard=heritageMotionHarness(undefined,false,'open');keyboard.events.get('keydown')({key});assert.equal(keyboard.target.dataset.arState,undefined);keyboard.cleanup();
  }
});


test('scroll navigation excludes unknown IDs and unavailable package features while preserving the configured order',()=>{
  const config=example(),manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json')));
  config.sections.order=['cover','unknown','gallery','video','gallery','dresscode','gift','extras'];
  config.entitlements={...config.entitlements,story:false,video:false,shipping:false,customStyle:false};config.bankAccounts=[];
  assert.deepEqual(visibleSections(manifest,config,'/film'),['cover','gallery']);
  config.entitlements.video=true;assert.deepEqual(visibleSections(manifest,config,'/film'),['cover','gallery','video']);
  config.sections.enabled.video=false;assert.deepEqual(visibleSections(manifest,config,'/film'),['cover','gallery']);
});


test('reading progress is bounded; section selection and fragments use only known anchors',()=>{
  assert.equal(readingProgress(400,1200,400),.5);assert.equal(readingProgress(-50,1200,400),0);assert.equal(readingProgress(2000,1200,400),1);assert.equal(readingProgress(0,300,400),0);
  const offsets=[{id:'cover',top:64},{id:'greeting',top:844},{id:'rsvp',top:3000}];
  assert.equal(activeSection(offsets,700,844),'greeting');assert.equal(activeSection(offsets,2900,844),'rsvp');
  assert.equal(sectionFromHash('#ar-rsvp',['cover','rsvp'],'ar'),'rsvp');assert.equal(sectionFromHash('#ar-<script>',['cover','rsvp'],'ar'),null);assert.equal(sectionFromHash('#ar-admin',['cover','rsvp'],'ar'),null);
});


test('free-text itinerary preserves customer wording and recognizes optional times without inventing events',()=>{
  assert.deepEqual(agendaItems({akad:[{time:'',title:'09.00 Akad\nDoa keluarga'}],resepsi:[{time:'18:00',title:'Jamuan'}]}),[{time:'09.00',title:'Akad'},{time:'',title:'Doa keluarga'},{time:'18:00',title:'Jamuan'}]);
});


test('scroll opening navigates within the reader, preserves guest query and requests audio only in the click gesture',()=>{
  for(const reduced of [false,true]){
    let control,ref=0;const effects=[],actions=[];
    const target={scrollIntoView:options=>actions.push(['scroll',options.behavior]),focus:options=>actions.push(['focus',options.preventScroll])};
    const pane={querySelector:selector=>selector==='#ar-greeting'?target:null};
    const fakeReact={...React,useRef:initial=>({current:ref++===0?pane:initial}),useState:initial=>[initial,()=>{}],useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
    const Scroll=modules({react:fakeReact},{matchMedia:()=>({matches:reduced}),document:{dispatchEvent:event=>actions.push(['event',event.type])},CustomEvent:class{constructor(type){this.type=type;}},location:{pathname:'/renderers/arum-velours',search:'?to=Tamu',hash:''},history:{replaceState:(_state,_title,url)=>actions.push(['hash',url])}}).component('components/ScrollExperience.tsx');
    Scroll({prefix:"ar",sections:[{id:'cover',title:'Cover'},{id:'greeting',title:'Welcome'}],renderSection:()=>null,renderHeader:value=>{control=value;return null;}});
    control.navigate('greeting',true);assert.deepEqual(actions[0],['event','invitation-open']);assert.deepEqual(actions[1],['scroll',reduced?'instant':'smooth']);assert.ok(actions.at(-1)[1].endsWith('?to=Tamu#ar-greeting'));
    const count=actions.length;control.navigate('unknown');assert.equal(actions.length,count);
  }
});


test('all edited personal sections render safely in ID and EN without demo portraits or empty media sources',()=>{
  const Render=modules().component('components/RenderSection.tsx'),config=example();
  config.couple.bride.name='<script>alert(1)</script>';config.couple.bride.photo='';config.couple.groom.photo='';config.gallery=[];config.music={src:'',file:''};config.loveStory=[{chapter:'Kisah kami sendiri',year:'',description:'Pertemuan pelanggan.',image:''}];config.greeting.text='Salam keluarga kami.';config.closing.text='Pesan penutup kami.';
  for(const locale of ['id','en']){
    const html=config.sections.order.map(id=>renderToStaticMarkup(React.createElement(Render,{id,config,locale,mode:'private',guest:'Tamu Istimewa',videoUrl:'/invitations/1/media/0',submitResponse:async()=>{},navigate(){}}))).join('');
    for(const text of ['Kisah kami sendiri','Salam keluarga kami.','Pesan penutup kami.','Tamu Istimewa','/invitations/1/media/0'])assert.ok(html.includes(text),text);
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));assert.doesNotMatch(html,/<script|src=""|demo-couple\.webp|demo-rings\.webp/);
  }
});


test('full gallery renders every authorized photo while modal gestures change the image independently',()=>{
  const photos=Array.from({length:35},(_,i)=>({src:'/photos/'+i,alt:'Photo '+i}));
  const Gallery=modules().component('components/sections/GallerySection.tsx');
  const html=renderToStaticMarkup(React.createElement(Gallery,{photos,locale:'en'}));
  const originals=[...html.matchAll(/<button\b[^>]*data-gallery-original="true"[^>]*data-photo-index="(\d+)"/g)].map(match=>Number(match[1]));
  assert.equal(originals.length,35);
  assert.deepEqual([...originals].sort((a,b)=>a-b),Array.from({length:35},(_,index)=>index));
  assert.ok(html.includes('/photos/34'));
  const changes=[],fakeReact={...React,useEffect(){},useRef:initial=>({current:initial}),useState:()=>[0,value=>changes.push(value)]};
  const Interactive=modules({react:fakeReact}).component('components/sections/GallerySection.tsx'),wrapper=Interactive({photos,locale:'en'}),gallery=find(wrapper,node=>typeof node.type==='function'&&node.props?.prefix),tree=gallery.type(gallery.props),image=find(tree,node=>node.props?.className==='ar-lightbox-image');
  image.props.onPointerDown({pointerType:'touch',isPrimary:true,clientX:150,clientY:20});image.props.onPointerUp({clientX:40,clientY:25});assert.deepEqual(changes,[1]);
});


test('the agenda preserves customer events and omits blank headings before inviting families',()=>{
  const Agenda=modules().component('components/sections/AgendaSection.tsx'),config=example();
  config.rundown={akad:[{time:'09:00',title:'Akad keluarga'},{time:'',title:'Doa bersama'}],resepsi:[]};
  config.turutMengundang=[{name:'Keluarga Andini',note:'Keluarga mempelai wanita'}];
  const full=renderToStaticMarkup(React.createElement(Agenda,{config,locale:'id'}));
  assert.match(full,/<time>09:00<\/time>/);assert.match(full,/Akad keluarga/);assert.match(full,/Doa bersama/);
  assert.ok(full.indexOf('Akad keluarga')<full.indexOf('Turut mengundang'));
  assert.match(full,/Keluarga Andini/);
  config.rundown={akad:[{time:'',title:' \n '}],resepsi:[]};
  const invitingOnly=renderToStaticMarkup(React.createElement(Agenda,{config,locale:'id'}));
  assert.doesNotMatch(invitingOnly,/<ol>|Susunan acara/);assert.match(invitingOnly,/Turut mengundang/);
  config.turutMengundang=[{name:'  ',note:''}];
  assert.equal(renderToStaticMarkup(React.createElement(Agenda,{config,locale:'id'})),'');
  const manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json')));
  assert.ok(!visibleSections(manifest,config,null).includes('extras'));
});


test('story chapters use their own customer photos once, preserve wording and omit empty image frames',()=>{
  const Render=modules().component('components/RenderSection.tsx'),config=example();
  config.gallery=[];
  config.loveStory=[{chapter:'Pertemuan kami',year:'2021',description:'Cerita pribadi <script>aman</script>',image:'/our-first-meeting.webp'},{chapter:'Memilih selamanya',year:'2026',description:'Bersama keluarga',image:''}];
  const html=renderToStaticMarkup(React.createElement(Render,{id:'lovestory',config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}}));
  assert.equal((html.match(/src="\/our-first-meeting.webp"/g)??[]).length,1);
  assert.equal((html.match(/class="ar-landscape "/g)??[]).length,1,'only the chapter with a photo gets the landscape frame');
  assert.match(html,/Cerita pribadi &lt;script&gt;aman&lt;\/script&gt;/);
  assert.match(html,/Memilih selamanya/);assert.doesNotMatch(html,/src=""/);
});


test('catalog RSVP is explicitly simulated without calling Laravel while public RSVP waits for acknowledgement',async()=>{
  for(const mode of ['catalog','private','public']){
    const changes=[],values=['Tamu','yes',2,'Selamat!','idle',''];let index=0,calls=0,finish;
    const fakeReact={...React,useRef:()=>({current:false}),useState:()=>{const key=index++;return[values[key],value=>changes.push([key,value])];}};
    const Form=modules({react:fakeReact}).component('components/sections/RSVPSection.tsx');
    const tree=Form({locale:'en',mode,guest:'Tamu',submitResponse:()=>{calls++;return new Promise(resolve=>{finish=resolve;});}}),form=find(tree,node=>node.type==='form');
    const pending=form.props.onSubmit({preventDefault(){}});
    if(mode==='public'){assert.equal(calls,1);assert.equal(changes.some(([key,value])=>key===4&&value==='saved'),false);finish();}
    await pending;
    if(mode==='catalog'){assert.equal(calls,0);assert.ok(changes.some(([key,value])=>key===5&&value.includes('not sent to the server')));}
    if(mode==='private')assert.equal(calls,0);
    assert.equal(changes.some(([key,value])=>key===4&&value==='saved'),mode!=='private');
  }
});


test('failed public responses remain retryable and do not display success',async()=>{
  const changes=[],values=['Tamu','yes',2,'Selamat!','idle',''];let index=0;
  const fakeReact={...React,useRef:()=>({current:false}),useState:()=>{const key=index++;return[values[key],value=>changes.push([key,value])];}};
  const Form=modules({react:fakeReact}).component('components/sections/RSVPSection.tsx');
  const tree=Form({locale:'en',mode:'public',guest:'Tamu',submitResponse:async()=>{throw Error('Offline');}});
  await find(tree,node=>node.type==='form').props.onSubmit({preventDefault(){}});
  assert.ok(changes.some(([key,value])=>key===4&&value==='error'));assert.equal(changes.some(([key,value])=>key===4&&value==='saved'),false);
});


test('master data validates independently and invalid shipping, rights or template identity are rejected',()=>{
  const {load}=modules(),{isInvitationConfig}=load(path.join(source,'src/lib/validate-config.ts'));
  assert.equal(isInvitationConfig(example()),true);assert.equal(isInvitationConfig({...example(),templateId:'modern-editorial-slideshow'}),false);assert.equal(isInvitationConfig({...example(),entitlements:{customStyle:true}}),false);assert.equal(isInvitationConfig({...example(),giftShipping:{address:42}}),false);
});


test('cover and navigation share one audio element with real metadata, seeking and lifecycle cleanup',async()=>{
  const effects=[],listeners=new Map(),actions=[],updates=[];let hidden=false;
  const node={currentTime:0,duration:16,muted:false,load:()=>actions.push('load'),play:async()=>actions.push('play'),pause:()=>actions.push('pause')};
  let state=0;
  const fakeReact={...React,useRef:()=>({current:node}),useState:initial=>{const key=state++;return[initial,value=>updates.push([key,value])];},useEffect:fn=>effects.push(fn)};
  const document={get hidden(){return hidden;},addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)};
  const Provider=modules({react:fakeReact},{document}).component('components/AudioProvider.tsx');
  const tree=Provider({music:example().music,children:null}),control=tree.props.value;
  const cleanup=effects[0]();assert.deepEqual(actions,['load'],'loading metadata does not autoplay');
  await listeners.get('invitation-open')();listeners.get('invitation-video-play')();hidden=true;listeners.get('visibilitychange')();
  assert.deepEqual(actions,['load','play','pause','pause']);
  const audio=find(tree,element=>element.type==='audio');audio.props.onLoadedMetadata();assert.ok(updates.some(([key,value])=>key===3&&value===16));
  assert.equal(audio.props.autoPlay,undefined);assert.equal(audio.props.loop,true);
  cleanup();assert.equal(listeners.size,0);
  const controlReact={...React,useRef:()=>({current:node}),useEffect(){},useState:initial=>[typeof initial==='number'&&initial===0?16:initial,()=>{}]};
  const ready=modules({react:controlReact},{document}).component('components/AudioProvider.tsx')({music:example().music,children:null}).props.value;
  ready.seek(200);assert.equal(node.currentTime,16);ready.seek(-5);assert.equal(node.currentTime,0);ready.seek(NaN);assert.equal(node.currentTime,0);ready.mute();assert.equal(node.muted,true);
  const html=renderToStaticMarkup(React.createElement(modules().component('components/MasterInvitation.tsx'),{config:example(),mode:'catalog',guest:'Tamu',submitResponse:async()=>{}}));
  assert.equal((html.match(/<audio\b/g)??[]).length,1);
  assert.ok(html.includes(example().music.title));assert.doesNotMatch(html,/ar-audio-card|ov-audio-card/);
});


test('empty customer music and photos never load a demo recording or a demo couple',()=>{
  const config=example();config.music={src:'',file:''};config.gallery=[];config.couple.bride.photo='';config.couple.groom.photo='';
  config.loveStory=config.loveStory.map(chapter=>({...chapter,image:''}));
  const html=renderToStaticMarkup(React.createElement(modules().component('components/MasterInvitation.tsx'),{config,mode:'private',guest:'Tamu',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/<audio\b|demo-couple|demo-garden|green-hour|src=""/);
});


test('guest information and RSVP deadline use edited data and disappear without a package entitlement',()=>{
  const Render=modules().component('components/RenderSection.tsx'),config=example();
  config.guestInfo={transport:'Kendaraan keluarga pukul 15.00',accommodation:'Penginapan pilihan keluarga',note:'Gunakan alas kaki nyaman'};config.rsvpDeadline='2027-06-10';
  const props={config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}};
  const info=renderToStaticMarkup(React.createElement(Render,{...props,id:'guestinfo'})),rsvp=renderToStaticMarkup(React.createElement(Render,{...props,id:'rsvp'}));
  assert.match(info,/Kendaraan keluarga pukul 15.00/);assert.match(info,/Penginapan pilihan keluarga/);assert.match(rsvp,/10 Juni 2027/);
  for(const icon of ['car','hotel','note','camera'])assert.match(info,new RegExp('images/arum/ic-'+icon+'\\.webp'));assert.doesNotMatch(info,/<svg/);
  assert.match(rsvp,/images\/arum\/ic-envelope\.webp/);assert.match(rsvp,/images\/arum\/floral-spray\.webp/);
  config.entitlements.customStyle=false;
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Render,{...props,id:'guestinfo'})),/Kendaraan keluarga|Penginapan pilihan/);
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Render,{...props,id:'rsvp'})),/2027-06-10/);
});


test('an olive, pale or user-selected accent retains readable ink and fragments stay namespaced',()=>{
  assert.equal(accentInk('#8B1619'),'#FFFFFF');assert.equal(accentInk('#FFFFFF'),'#000000');assert.equal(accentInk('#000000'),'#FFFFFF');
  assert.equal(accentInk('url(javascript:alert(1))'),'#FFFFFF');
  assert.equal(sectionFromHash('#ar-rsvp',['rsvp'],'ar'),'rsvp');assert.equal(sectionFromHash('#iv-rsvp',['rsvp'],'ar'),null);assert.equal(sectionFromHash('#ar-rsvp',['rsvp'],'[x]'),null);
});


test('ceremony and reception each navigate to their own edited venue without a repeated location section',()=>{
  const config=example(),Render=modules().component('components/RenderSection.tsx');
  config.events.akad.mapsUrl='https://www.google.com/maps/?q=akad-test';config.events.resepsi.mapsUrl='https://www.google.com/maps/?q=resepsi-test';
  for(const id of ['akad','resepsi']){
    const html=renderToStaticMarkup(React.createElement(Render,{id,config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}}));
    assert.ok(html.includes(config.events[id].mapsUrl));assert.doesNotMatch(html,/#ar-location/);assert.match(html,/noopener noreferrer/);
    assert.equal(/images\/arum\/frame-band\.webp/.test(html),id==='akad','only the ceremony carries the save-the-date band');
    for(const icon of ['clock','map','calendar'])assert.match(html,new RegExp('images/arum/ic-'+icon+'\\.webp'));assert.match(html,/images\/arum\/floral-spray\.webp/);
  }
  assert.equal(config.sections.order.includes('location'),false);
});


test('optional guest note renders safely, needs the right package, and never invents reserved seating or an adult-only policy',()=>{
  const config=example(),Render=modules().component('components/RenderSection.tsx'),manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json')));
  config.couple.hashtag='';config.guestInfo={transport:'',accommodation:'',note:'<script>note</script> Acara outdoor'};
  const props={id:'guestinfo',config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}};
  const html=renderToStaticMarkup(React.createElement(Render,props));
  assert.match(html,/&lt;script&gt;note&lt;\/script&gt;/);assert.doesNotMatch(html,/<script|reserved seats|adults only/i);
  assert.ok(visibleSections(manifest,config,null).includes('guestinfo'));
  config.entitlements.customStyle=false;
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Render,props)),/Acara outdoor/);
  assert.equal(visibleSections(manifest,config,null).includes('guestinfo'),false);
});


test('edited ceremony names are rendered safely without changing the invitation into a fixed religious ceremony',()=>{
  const config=example(),Render=modules().component('components/RenderSection.tsx');
  config.events.akad.title='Pemberkatan <script>test</script>';config.events.resepsi.title='Jamuan Keluarga';
  config.couple.quote='Kutipan keluarga yang sudah diedit.';
  const props={config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}};
  const ceremony=renderToStaticMarkup(React.createElement(Render,{...props,id:'akad'}));
  assert.match(ceremony,/Pemberkatan &lt;script&gt;test&lt;\/script&gt;/);assert.doesNotMatch(ceremony,/<script|Akad nikah/);
  assert.match(renderToStaticMarkup(React.createElement(Render,{...props,id:'resepsi'})),/Jamuan Keluarga/);
  assert.match(renderToStaticMarkup(React.createElement(Render,{...props,id:'greeting'})),/Kutipan keluarga yang sudah diedit/);
});


test('the closing keeps its message and logo without sharing controls',()=>{
  const Closing=modules().component('components/sections/ClosingSection.tsx');
  const config=example();
  config.closing.text='Sampai bertemu bersama keluarga.';
  config.shareUrl='https://rimba.example/u/our-wedding';
  config.shareMessage='Salam dari kedua mempelai.';

  for(const mode of ['catalog','private','public']){
    const html=renderToStaticMarkup(React.createElement(Closing,{config,locale:'id',mode}));
    assert.match(html,/Sampai bertemu bersama keluarga/);
    assert.match(html,/aria-label="Rimba Digital"/);
    assert.match(html,/class="ar-initial-seal ar-thanks-seal"[^>]*><img[^>]*seal-plain\.webp"[^>]*\/><b>K<i>A<\/i><\/b>/,'the closing seal carries the couple\'s initials');
    for(const asset of ['frame-arch','seal-plain','floral-cluster','floral-spray'])assert.match(html,new RegExp('images/arum/'+asset+'\\.webp'));
    assert.doesNotMatch(html,/<button\b|<a\b|our-wedding|Salam dari kedua mempelai/);
  }
});


test('RSVP attendance choices remain real labeled radio inputs without collecting unsupported email or meal data',()=>{
  const RSVP=modules().component('components/sections/RSVPSection.tsx');
  const html=renderToStaticMarkup(React.createElement(RSVP,{locale:'id',mode:'catalog',guest:'Tamu',submitResponse:async()=>{}}));
  assert.equal((html.match(/type="radio"/g)??[]).length,2);assert.match(html,/name="attendance"/);
  assert.doesNotMatch(html,/name="(?:email|meal|diet|seat_quota)"/);
});

test('after the letter opens, the cover builds one layer at a time like Joglo Sogan',()=>{
  const css=fs.readFileSync(path.join(source,'src/app/globals.css'),'utf8');
  const delay=name=>Number(css.match(new RegExp(`:not\\(\\.ar-cover-static\\) ${name}\\[data-ar-state=shown\\]\\{animation-delay:(\\d+)ms`))?.[1]);
  const order=['.ar-cover-arch','.ar-cover-cluster','.ar-cover-title','.ar-couple-names','.ar-cover-copy time','.ar-cover-invitation'].map(name=>delay(name.replace(/\./g,'\\.')));
  assert.ok(order.every(Number.isFinite),'every cover layer has a staged delay');
  assert.deepEqual([...order].sort((a,b)=>a-b),order,'arch, roses, title, names, date, then the invitation line');
  assert.match(css,/:root\[data-rimba-opening=closed\][^{]*:is\(\.ar-cover-title,\.ar-cover-arch,\.ar-cover-cluster,\.ar-cover-invitation\)\{opacity:0\}/,'nothing jumps in before the opening hands over');
  const opening=fs.readFileSync(path.join(source,'public/opening.css'),'utf8');
  for(const step of ['arum-envelope-centre','arum-seal-left','arum-seal-right','arum-flap-open','arum-letter-rise','arum-letter-zoom'])assert.match(opening,new RegExp(`@keyframes ${step}\\{`));
});
