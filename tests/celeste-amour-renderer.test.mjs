import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { observeSectionMotion } from '../resources/invitations/themes/floral/celeste-amour/src/lib/section-motion.mjs';
import { appearanceVariables, calendarUrl, visibleSections, readingProgress, activeSection, sectionFromHash, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/floral/celeste-amour/src/lib/presentation.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/floral/celeste-amour');
const runtime = createRequire(path.join(root, 'resources/js/build/package.json'));
const ts = runtime('typescript'), React = runtime('react');
const { renderToStaticMarkup } = runtime('react-dom/server');
const example = () => JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json'), 'utf8'));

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

test('the floral letter master includes every Warisan section and a real wedding calendar',()=>{
  const config=example(),Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga Tercinta',videoUrl:config.demoVideo,submitResponse:async()=>{}}));
  for(const id of config.sections.order)assert.ok(html.includes(`data-celeste-section="${id}"`),id);
  for(const text of ['Agustus 2027','is-wedding-day">29<','Keluarga Tercinta','ca-preview-palette','ca-preview-font','BANK DEMO','data-invitation-gallery'])assert.ok(html.includes(text),text);
  assert.match(html,/<footer class="ca-brand-footer"><span class="ca-rimba-mark" role="img" aria-label="Rimba Digital"[^>]*><\/span><\/footer>/);
  assert.doesNotMatch(html,/Dibuat oleh|Made by|\/assets\/logo\.png/);
  assert.match(html,/icon\.png/);
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
  assert.doesNotMatch(html,/<nav\b|rimba-slideshow|master-navigation|ca-scroll-cue/);
});

test('Celeste reception uses its own edited venue, date and directions while story chapters keep their own images',()=>{
  const config=example();config.sectionPhotos={};
  config.events.resepsi={...config.events.resepsi,title:'Jamuan keluarga',venue:'Taman <Keluarga>',mapsUrl:'https://maps.example/resepsi'};
  config.loveStory=[{year:'2021',chapter:'Pertemuan <kami>',description:'Cerita pribadi.',image:'/storage/chapter.webp'}];
  const Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Tamu',submitResponse:async()=>{}}));
  assert.match(html,/ca-reception-ticket/);assert.match(html,/Taman &lt;Keluarga&gt;/);assert.match(html,/https:\/\/maps.example\/resepsi/);
  assert.match(html,/Jamuan keluarga/);assert.match(html,/src="\/storage\/chapter.webp"/);assert.match(html,/Pertemuan &lt;kami&gt;/);
  assert.match(html,/data-rundown-line/);assert.match(html,/pathLength="1"/);assert.match(html,/ca-welcome-sheet/);
  assert.match(html,/ca-guest-guide/);
});

test('Celeste dress selection keeps edited wording and safe swatches without inventing an avoid list',()=>{
  const config=example(),changes=[];config.dressCode={theme:'Lavender <family>',description:'Busana pilihan keluarga.',colors:[{name:'Mauve keluarga',hex:'#82698A'},{name:'Unsafe',hex:'url(bad)'}],avoid:[]};
  const Dress=modules({react:{...React,useState:()=>['#82698A',value=>changes.push(value)]}}).component('components/sections/DressCodeSection.tsx');
  const tree=Dress({config,locale:'id'}),html=renderToStaticMarkup(tree);
  assert.match(html,/ca-attire-sheet/);assert.match(html,/Lavender &lt;family&gt;/);assert.match(html,/Busana pilihan keluarga/);
  assert.doesNotMatch(html,/Unsafe|url\(bad\)|Mohon hindari/);
  find(tree,node=>node.type==='button'&&node.props['aria-pressed']).props.onClick();assert.deepEqual(changes,['#82698A']);
  assert.match(html,/role="status"[^>]*aria-live="polite"/);
});

test('new Celeste artwork is alpha-ready, recorded and included in the published renderer',async()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(source,'assets.manifest.json'),'utf8'));
 const entries=manifest.assets.filter(asset=>asset.path.startsWith('public/images/refresh-v2/'));
 assert.equal(entries.length,6);const sharp=runtime('sharp'),{createHash}=runtime('node:crypto');
 for(const entry of entries){const bytes=fs.readFileSync(path.join(source,entry.path)),meta=await sharp(bytes).metadata();assert.equal(meta.hasAlpha,!entry.path.endsWith('/garden.webp'));assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);assert.ok(bytes.equals(fs.readFileSync(path.join(root,'public/assets/renderers/celeste-amour',entry.path.replace(/^public\//,'')))));}
});

test('Celeste RSVP simulates catalog responses and waits for public acknowledgement before success',async()=>{
 for(const mode of ['catalog','public','private']){
  const changes=[],values=['Tamu keluarga','yes',2,'Selamat berbahagia.','idle',''];let index=0,calls=0,ack;
  const fakeReact={...React,useRef:()=>({current:false}),useState:()=>{const key=index++;return[values[key],value=>changes.push([key,value])];}};
  const RSVP=modules({react:fakeReact}).component('components/sections/RSVPSection.tsx');
  const tree=RSVP({locale:'id',mode,guest:'Tamu',submitResponse:()=>{calls++;return new Promise(resolve=>{ack=resolve;});}});
  const pending=find(tree,node=>node.type==='form').props.onSubmit({preventDefault(){}});
  if(mode==='public'){assert.equal(calls,1);assert.equal(changes.some(([key,value])=>key===4&&value==='saved'),false);ack();}
  await pending;if(mode!=='public')assert.equal(calls,0);
  assert.equal(changes.some(([key,value])=>key===4&&value==='saved'),mode!=='private');
  assert.equal(find(tree,node=>node.type==='input'&&node.props.type==='radio'&&node.props.value==='yes').props.checked,true);
 }
});

test('empty itineraries do not draw a timeline and gift copy preserves the customer account number',async()=>{
 const config=example();config.rundown={akad:[],resepsi:[]};config.turutMengundang=[{name:'Keluarga kami',note:''}];
 const Agenda=modules().component('components/sections/AgendaSection.tsx'),html=renderToStaticMarkup(React.createElement(Agenda,{config,locale:'id'}));
 assert.match(html,/Keluarga kami/);assert.doesNotMatch(html,/data-rundown-line/);
 config.bankAccounts=[{bank:'Bank keluarga',number:'001234567890',name:'Nama keluarga'}];config.entitlements.shipping=false;
 const copied=[],Gift=modules({react:{...React,useState:()=>['',()=>{}]}},{navigator:{clipboard:{writeText:async value=>copied.push(value)}}}).component('components/sections/GiftSection.tsx');
 const tree=Gift({config,locale:'id',mode:'public'});await find(tree,node=>node.type==='button').props.onClick();assert.deepEqual(copied,['001234567890']);
});

test('customer guest guidance and RSVP dates render safely and disappear when empty',()=>{
  const config=example(),Master=modules().component('components/MasterInvitation.tsx');
  config.guestInfo={transport:'Our shuttle <east>',accommodation:'Our family stay',note:'Please wear comfortable shoes'};
  config.rsvpDeadline='2027-07-20';
  let html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  for(const text of ['Our shuttle &lt;east&gt;','Our family stay','Please wear comfortable shoes','20 Juli 2027'])assert.ok(html.includes(text),text);
  config.guestInfo={transport:'',accommodation:'',note:''};config.rsvpDeadline='';
  html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/data-celeste-section="guestinfo"|Mohon konfirmasi sebelum/);
});

test('package rights exclude video, story, schedule and shipping without adding demo content',()=>{
  const config=example(),manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json')));
  config.entitlements={...config.entitlements,story:false,video:false,customStyle:false,shipping:false};config.bankAccounts=[];
  const ids=visibleSections(manifest,config,config.demoVideo);
  for(const id of ['lovestory','resepsi','dresscode','video','extras','gift'])assert.ok(!ids.includes(id),id);
  const publicConfig={...config,gallery:[],sectionPhotos:{},couple:{...config.couple,bride:{...config.couple.bride,photo:''},groom:{...config.couple.groom,photo:''}}};
  const Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config:publicConfig,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/celeste-portrait\.webp|celeste-walk\.webp|celeste-venue\.webp/);
  assert.match(html,/ca-hero-empty/);assert.match(html,/data-animation="on"/,'lower packages retain section entrances');
});

test('an unlimited album renders every customer photo and keeps semantic lightbox triggers',()=>{
  const config=example();config.gallery=Array.from({length:37},(_,i)=>({src:`/storage/our-${i}.webp`,alt:`Kenangan ${i}`}));config.sectionPhotos={};
  const Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Sahabat',videoUrl:config.demoVideo,submitResponse:async()=>{}}));
  for(const photo of config.gallery)assert.ok(html.includes(photo.src));
  assert.equal((html.match(/aria-label="Perbesar foto/g)||[]).length,37);
});

test('customer section photographs stay local to the hero, location and RSVP artwork',()=>{
  const config=example();config.sectionPhotos={cover:[{src:'/storage/our-cover.webp',alt:'Cover'}],location:[{src:'/storage/our-venue.webp',alt:'Venue'}],rsvp:[{src:'/storage/our-rsvp.webp',alt:'RSVP'}]};
  const Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  for(const src of ['/storage/our-cover.webp','/storage/our-venue.webp','/storage/our-rsvp.webp'])assert.ok(html.includes(src),src);
  assert.equal(config.gallery[0].src,'/assets/renderers/celeste-amour/images/celeste-portrait.webp');
});

test('English, private previews and escaped customer strings use the same template',()=>{
  const config=example();config.locale='en';config.couple.bride.name='<script>unsafe</script>';
  const Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'private',guest:'Guest <One>',videoUrl:config.demoVideo,submitResponse:async()=>{}}));
  assert.match(html,/lang="en"/);assert.match(html,/Two hearts, one story/);assert.match(html,/Guest &lt;One&gt;/);
  assert.doesNotMatch(html,/<script>unsafe/);assert.match(html,/data-animation="on"/);assert.doesNotMatch(html,/ca-preview-palette/);
  assert.match(html,/<button class="ca-button" type="submit" disabled=""/);
});

test('the boundary validates this template and rejects another template, malformed rights and photos',()=>{
  const validate=modules().load(path.join(source,'src/lib/validate-config.ts')).isInvitationConfig;
  assert.equal(validate(example()),true);
  for(const mutate of [c=>c.templateId='ivory-bloom-scroll',c=>c.gallery=[{src:42,alt:'Bad'}],c=>c.entitlements.customStyle='yes']){const c=example();mutate(c);assert.equal(validate(c),false);}
});

test('calendar math handles leap days and date failures without showing NaN or Infinity',()=>{
  const config=example(),Master=modules().component('components/MasterInvitation.tsx');
  for(const date of ['2028-02-29T12:00:00+07:00','invalid']){config.weddingDate=date;const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'private',guest:'Sahabat',submitResponse:async()=>{}}));assert.doesNotMatch(html,/NaN|Infinity/);if(date.startsWith('2028'))assert.match(html,/is-wedding-day">29</);}
});

function motionHarness({ enabled=true, reduced=false, supported=true, ambient=false }={}) {
  const listeners=new Map(),observers=[];
  const ambientNode={dataset:{},removeAttribute(){delete this.dataset.ambientRunning;}},shell={dataset:{decorations:'on',decorationsPaused:'false'}},dialog={open:false};let mutation;
  const media={matches:reduced,addEventListener:(name,callback)=>listeners.set('media:'+name,callback),removeEventListener:name=>listeners.delete('media:'+name)};
  const nodes=new Map();
  const view={MutationObserver:class{constructor(callback){mutation=callback;}observe(){}disconnect(){}},matchMedia:()=>media,IntersectionObserver:supported?class {
    constructor(callback,options){this.callback=callback;this.options=options;this.observed=new Set();observers.push(this);}
    observe(node){this.observed.add(node);} unobserve(node){this.observed.delete(node);} disconnect(){this.observed.clear();}
  }:undefined};
  const pane={closest:()=>shell,querySelector:()=>dialog.open?{}:null,getBoundingClientRect:()=>({top:0,bottom:844}),ownerDocument:{documentElement:{dataset:{}},defaultView:view,addEventListener:(name,callback)=>listeners.set(name,callback),removeEventListener:name=>listeners.delete(name)},querySelectorAll(selector){
    if(selector==='[data-celeste-ambient]')return ambient?[ambientNode]:[];
    const node={dataset:{},getBoundingClientRect:()=>({top:1200,bottom:1400}),contains(value){return value===this;},style:{setProperty(){},removeProperty(){}},removeAttribute(name){delete this.dataset[name==='data-reveal'?'reveal':'celesteMotion'];}};
    nodes.set(selector,node);return [node];
  }};
  const cleanup=observeSectionMotion(pane,{enabled});
  return {pane,nodes,media,observers,listeners,cleanup,ambientNode,shell,dialog,mutate:()=>mutation()};
}

test('Celeste botanical motion pauses offscreen, in hidden tabs, during dialogs, and on request',()=>{
 const app=motionHarness({ambient:true}),ambientObserver=app.observers[0],node=app.ambientNode;
 assert.equal(node.dataset.ambientRunning,'false');ambientObserver.callback([{target:node,isIntersecting:true}]);assert.equal(node.dataset.ambientRunning,'true');
 app.pane.ownerDocument.hidden=true;app.listeners.get('visibilitychange')();assert.equal(node.dataset.ambientRunning,'false');
 app.pane.ownerDocument.hidden=false;app.listeners.get('visibilitychange')();assert.equal(node.dataset.ambientRunning,'true');
 app.dialog.open=true;app.mutate();assert.equal(node.dataset.ambientRunning,'false');app.dialog.open=false;app.mutate();assert.equal(node.dataset.ambientRunning,'true');
 app.shell.dataset.decorationsPaused='true';app.mutate();assert.equal(node.dataset.ambientRunning,'false');app.shell.dataset.decorationsPaused='false';app.mutate();assert.equal(node.dataset.ambientRunning,'true');
 app.media.matches=true;app.listeners.get('media:change')();assert.equal(node.dataset.ambientRunning,'false');
 app.cleanup();assert.deepEqual(node.dataset,{});assert.equal(app.listeners.size,0);assert.equal(ambientObserver.observed.size,0);
});

test('motion observes individual compositions once in the reader without animating whole story or form containers',()=>{
  const app=motionHarness(),observer=app.observers[0],targets=[...app.nodes.values()];
  assert.equal(observer.options.root,app.pane);
  assert.ok(new Set(targets.map(node=>node.dataset.celesteMotion)).size>=6);
  for(const selector of app.nodes.keys())assert.doesNotMatch(selector,/(^|, )\.ca-letter\b|\.ca-story article p|\bform\b|fieldset/);
  observer.callback([{target:targets[0],isIntersecting:false}]);
  assert.equal(targets[0].dataset.reveal,'pending');
  observer.callback([{target:targets[0],isIntersecting:true}]);
  assert.equal(targets[0].dataset.reveal,'shown');assert.equal(observer.observed.has(targets[0]),false);
  app.cleanup();assert.equal(observer.observed.size,0);assert.equal(app.listeners.size,0);
  for(const node of targets)assert.deepEqual(node.dataset,{});
});

test('opening and live reduced motion changes preserve visited elements and release every observer',()=>{
  const app=motionHarness(),node=[...app.nodes.values()][0];
  app.observers[0].callback([{target:node,isIntersecting:true}]);
  app.listeners.get('invitation-open')();
  assert.equal(app.observers[0].observed.size,0);assert.equal(node.dataset.reveal,undefined);
  assert.equal(app.observers[1].observed.has(node),false,'a visited element never replays');
  app.media.matches=true;app.listeners.get('media:change')();
  assert.equal(node.dataset.reveal,undefined);assert.equal(app.observers[1].observed.size,0);assert.equal(app.observers.length,2);
  app.cleanup();
});

test('Celeste waits for the envelope and releases future entrances for keyboard and focused controls',()=>{
 const app=motionHarness(),targets=[...app.nodes.values()],node=targets[0];
 app.pane.ownerDocument.documentElement.dataset.rimbaOpening='closed';app.listeners.get('invitation-open')();
 assert.equal(app.observers.at(-1).observed.size,0);
 app.pane.ownerDocument.documentElement.dataset.rimbaOpening='open';app.listeners.get('rimba-ambient-change')();
 assert.equal(node.dataset.reveal,'pending');
 app.listeners.get('focusin')({target:node});assert.equal(node.dataset.reveal,undefined);
 assert.equal(targets[1].dataset.reveal,'pending');app.listeners.get('keydown')({key:'PageDown'});
 for(const target of targets)assert.equal(target.dataset.reveal,undefined);
 app.cleanup();assert.equal(app.listeners.size,0);
});

test('private or disabled motion, device preferences and missing observers leave content readable immediately',()=>{
  for(const options of [{enabled:false},{reduced:true},{supported:false}]){
    const app=motionHarness(options);assert.equal(app.observers.length,0);
    for(const node of app.nodes.values())assert.equal(node.dataset.reveal,undefined);
    app.cleanup();
  }
});

