import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {observeGardenMotion} from '../resources/invitations/themes/floral/jardin-soleil/src/lib/garden-motion.mjs';
import { createRequire } from 'node:module';
import { observeSectionMotion } from '../resources/invitations/themes/floral/jardin-soleil/src/lib/section-motion.mjs';
import { appearanceVariables, calendarUrl, visibleSections, readingProgress, activeSection, sectionFromHash, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/floral/jardin-soleil/src/lib/presentation.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/floral/jardin-soleil');
const runtime = createRequire(path.join(root, 'resources/js/build/package.json'));
const ts = runtime('typescript'), React = runtime('react');
const { renderToStaticMarkup } = runtime('react-dom/server');
const example = () => JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json'), 'utf8'));

test('five generated transparent garden assets ship unchanged inside the published renderer',async()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(source,'assets.manifest.json'))),assets=manifest.assets.filter(asset=>asset.path.includes('/garden-v2/')),sharp=runtime('sharp');
  assert.equal(assets.length,5);
  for(const asset of assets){
    const bytes=fs.readFileSync(path.join(source,asset.path)),meta=await sharp(bytes).metadata();
    assert.equal(meta.hasAlpha,true);assert.equal(meta.width,asset.dimensions.width);assert.equal(meta.height,asset.dimensions.height);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256);
    assert.deepEqual(fs.readFileSync(path.join(root,'public/assets/renderers/jardin-soleil',asset.path.replace(/^public\//,''))),bytes);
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

test('garden artwork and curved ink ornaments are local while the complete customer schedule is preserved',()=>{
  const config=example(),Master=modules().component('components/MasterInvitation.tsx');
  config.rundown={akad:[{time:'09.00',title:'Prosesi keluarga <aman>'}],resepsi:[{time:'',title:'Salam hangat'}]};
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu',submitResponse:async()=>{}}));
  for(const name of ['garden-canopy','garden-corner','garden-posy','petal-coral','petal-butter'])assert.ok(html.includes(`garden-v2/${name}.webp`),name);
  assert.ok((html.match(/data-jardin-line=/g)||[]).length>=8);
  assert.match(html,/jl-agenda-connector/);assert.match(html,/pathLength="1"/);assert.match(html,/Prosesi keluarga &lt;aman&gt;/);assert.match(html,/Salam hangat/);
  const ids=[...html.matchAll(/<mask id="([^"]+)"/g)].map(match=>match[1]);assert.ok(ids.length>0);assert.equal(new Set(ids).size,ids.length);
});

test('garden attire keeps all editable guidance, duplicate and invalid color names, and permits one selection at a time',()=>{
  const config=example(),changes=[];
  config.dressCode={theme:'Garden <keluarga>',description:'Busana pilihan kami',colors:[{name:'Blush satu',hex:'#E7A8B3'},{name:'Blush dua',hex:'#E7A8B3'},{name:'Sage pendek',hex:'#ABC'},{name:'Nama tetap ada',hex:'url(unsafe)'}],avoid:[]};
  const Dress=modules({react:{...React,useState:()=>['1:#e7a8b3:Blush dua',value=>changes.push(value)]}}).component('components/sections/DressCodeSection.tsx');
  const tree=Dress({config,locale:'id'}),html=renderToStaticMarkup(tree);
  assert.match(html,/jl-attire-card/);assert.match(html,/Garden &lt;keluarga&gt;/);assert.match(html,/Busana pilihan kami/);assert.match(html,/Sage pendek/);assert.match(html,/Nama tetap ada/);
  assert.doesNotMatch(html,/url\(unsafe\)|Mohon hindari/);assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1);assert.match(html,/Warna dipilih: Blush dua/);
  const choice=find(tree,node=>node.type==='button'&&node.props['aria-pressed']===true);choice.props.onClick();assert.deepEqual(changes,['1:#e7a8b3:Blush dua']);
  config.dressCode={theme:'',description:'',colors:[],avoid:[]};
  const empty=renderToStaticMarkup(React.createElement(modules().component('components/sections/DressCodeSection.tsx'),{config,locale:'en'}));
  assert.doesNotMatch(empty,/role="group"|role="status"|Please avoid/);
});

test('the summer floral master includes every Warisan section and a real wedding calendar',()=>{
  const config=example(),Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga Tercinta',videoUrl:config.demoVideo,submitResponse:async()=>{}}));
  for(const id of config.sections.order)assert.ok(html.includes(`data-jardin-section="${id}"`),id);
  for(const text of ['Juni 2028','is-wedding-day">4<','Keluarga Tercinta','jl-preview-palette','jl-preview-font','BANK DEMO','data-invitation-gallery'])assert.ok(html.includes(text),text);
  assert.match(html,/<footer class="jl-brand-footer"><span class="jl-rimba-mark" role="img" aria-label="Rimba Digital"[^>]*><\/span><\/footer>/);
  assert.doesNotMatch(html,/Dibuat oleh|Made by|\/assets\/logo\.png/);
  assert.match(html,/icon\.png/);
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
  assert.doesNotMatch(html,/<nav\b|rimba-slideshow|master-navigation|jl-scroll-cue/);
});

test('customer guest guidance and RSVP dates render safely and disappear when empty',()=>{
  const config=example(),Master=modules().component('components/MasterInvitation.tsx');
  config.guestInfo={transport:'Our shuttle <east>',accommodation:'Our family stay',note:'Please wear comfortable shoes'};
  config.rsvpDeadline='2027-07-20';
  let html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  for(const text of ['Our shuttle &lt;east&gt;','Our family stay','Please wear comfortable shoes','20 Juli 2027'])assert.ok(html.includes(text),text);
  config.guestInfo={transport:'',accommodation:'',note:''};config.rsvpDeadline='';
  html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/data-jardin-section="guestinfo"|Mohon konfirmasi sebelum/);
});

test('package rights exclude video, story, schedule and shipping without adding demo content',()=>{
  const config=example(),manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json')));
  config.entitlements={...config.entitlements,story:false,video:false,customStyle:false,shipping:false};config.bankAccounts=[];
  const ids=visibleSections(manifest,config,config.demoVideo);
  for(const id of ['lovestory','resepsi','dresscode','video','extras','gift'])assert.ok(!ids.includes(id),id);
  const publicConfig={...config,gallery:[],sectionPhotos:{},couple:{...config.couple,bride:{...config.couple.bride,photo:''},groom:{...config.couple.groom,photo:''}}};
  const Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config:publicConfig,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/soleil-portrait\.webp|soleil-walk\.webp|soleil-venue\.webp/);
  assert.match(html,/jl-hero-empty/);assert.match(html,/data-animation="on"/,'lower packages retain section entrances');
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
  assert.equal(config.gallery[0].src,'/assets/renderers/jardin-soleil/images/soleil-portrait.webp');
});

test('English, private previews and escaped customer strings use the same template',()=>{
  const config=example();config.locale='en';config.couple.bride.name='<script>unsafe</script>';
  const Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'private',guest:'Guest <One>',videoUrl:config.demoVideo,submitResponse:async()=>{}}));
  assert.match(html,/lang="en"/);assert.match(html,/Two hearts, one story/);assert.match(html,/Guest &lt;One&gt;/);
  assert.doesNotMatch(html,/<script>unsafe/);assert.match(html,/data-animation="on"/);assert.doesNotMatch(html,/jl-preview-palette/);
  assert.match(html,/<button class="jl-button" type="submit" disabled=""/);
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

function motionHarness({ enabled=true, reduced=false, supported=true }={}) {
  const listeners=new Map(),observers=[];
  const media={matches:reduced,addEventListener:(name,callback)=>listeners.set('media:'+name,callback),removeEventListener:name=>listeners.delete('media:'+name)};
  const nodes=new Map();
  const view={matchMedia:()=>media,IntersectionObserver:supported?class {
    constructor(callback,options){this.callback=callback;this.options=options;this.observed=new Set();observers.push(this);}
    observe(node){this.observed.add(node);} unobserve(node){this.observed.delete(node);} disconnect(){this.observed.clear();}
  }:undefined};
  const pane={ownerDocument:{defaultView:view,addEventListener:(name,callback)=>listeners.set(name,callback),removeEventListener:name=>listeners.delete(name)},querySelectorAll(selector){
    const node={dataset:{},style:{setProperty(){},removeProperty(){}},removeAttribute(name){const key=name.replace(/^data-/, '').replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase());delete this.dataset[key];}};
    nodes.set(selector,node);return [node];
  }};
  const cleanup=observeSectionMotion(pane,{enabled});
  return {pane,nodes,media,observers,listeners,cleanup};
}

test('motion observes individual compositions once in the reader without animating whole story or form containers',()=>{
  const app=motionHarness(),observer=app.observers[0],targets=[...app.nodes.values()];
  assert.equal(observer.options.root,app.pane);
  assert.ok(new Set(targets.map(node=>node.dataset.jardinMotion)).size>=6);
  for(const selector of app.nodes.keys())assert.doesNotMatch(selector,/(^|, )\.jl-letter\b|\.jl-story article p|\bform\b|fieldset/);
  observer.callback([{target:targets[0],isIntersecting:false}]);
  assert.equal(targets[0].dataset.reveal,undefined);
  observer.callback([{target:targets[0],isIntersecting:true}]);
  assert.equal(targets[0].dataset.reveal,'shown');assert.equal(observer.observed.has(targets[0]),false);
  app.cleanup();assert.equal(observer.observed.size,0);assert.equal(app.listeners.size,0);
  for(const node of targets)assert.deepEqual(node.dataset,{});
});

test('opening and live reduced motion changes reset active entrances and release every observer',()=>{
  const app=motionHarness(),node=[...app.nodes.values()][0];
  app.observers[0].callback([{target:node,isIntersecting:true}]);
  app.listeners.get('invitation-open')();
  assert.equal(app.observers[0].observed.size,0);assert.equal(node.dataset.reveal,undefined);
  app.observers[1].callback([{target:node,isIntersecting:true}]);
  app.media.matches=true;app.listeners.get('media:change')();
  assert.equal(node.dataset.reveal,undefined);assert.equal(app.observers[1].observed.size,0);assert.equal(app.observers.length,2);
  app.cleanup();
});

test('private or disabled motion, device preferences and missing observers leave content readable immediately',()=>{
  for(const options of [{enabled:false},{reduced:true},{supported:false}]){
    const app=motionHarness(options);assert.equal(app.observers.length,0);
    for(const node of app.nodes.values())assert.equal(node.dataset.reveal,undefined);
    app.cleanup();
  }
});

function gardenHarness({reduced=false,enabled=true,supported=true,master=false}={}){
  const events=new Map(),paneEvents=new Map(),observers=[],line={dataset:{}},flowers={dataset:{}},petals={dataset:{}},video={paused:true,ended:false};
  const shell={dataset:{gardenPaused:'false'}},media={matches:reduced,addEventListener:(_event,fn)=>events.set('media',fn),removeEventListener:()=>events.delete('media')};
  let dialog=false,mutated;
  const view={matchMedia:()=>media,MutationObserver:class{constructor(fn){mutated=fn;}observe(){}disconnect(){}},IntersectionObserver:supported?class{constructor(fn,options){this.callback=fn;this.options=options;observers.push(this);}observe(){}disconnect(){}}:undefined};
  const doc={defaultView:view,hidden:false,documentElement:{dataset:{rimbaOpening:'closed',rimbaAmbient:'on'}},addEventListener:(event,fn)=>events.set(event,fn),removeEventListener:event=>events.delete(event)};
  const pane={ownerDocument:doc,closest:selector=>selector==='[data-master-contract]'?master?{hasAttribute:name=>name==='data-master-contract'}:null:shell,querySelectorAll:selector=>selector==='[data-jardin-line]'?[line]:selector==='[data-jardin-ambient]'?[flowers,petals]:selector==='video'?[video]:[],querySelector:()=>dialog?{}:null,addEventListener:(event,fn)=>paneEvents.set(event,fn),removeEventListener:event=>paneEvents.delete(event)};
  const cleanup=observeGardenMotion(pane,{enabled});
  return{line,flowers,petals,video,shell,media,doc,events,paneEvents,observers,cleanup,mutated:()=>mutated(),setDialog:value=>{dialog=value;mutated();},enter:(node,visible=true)=>observers[0].callback([{target:node,isIntersecting:visible}])};
}

test('curved ink draws once after opening while petals pause for visibility, media, dialogs and manual control',()=>{
  const h=gardenHarness();h.enter(h.line);h.enter(h.flowers);h.enter(h.petals);
  assert.equal(h.line.dataset.drawing,'waiting');assert.equal(h.petals.dataset.running,'false');
  h.doc.documentElement.dataset.rimbaOpening='open';h.events.get('invitation-open')();assert.equal(h.line.dataset.drawing,'drawn');assert.equal(h.petals.dataset.running,'true');
  h.enter(h.line,false);h.enter(h.line);assert.equal(h.line.dataset.drawing,'drawn','scrolling back never restarts the path');
  h.shell.dataset.gardenPaused='true';h.mutated();assert.equal(h.petals.dataset.running,'false');h.shell.dataset.gardenPaused='false';h.mutated();assert.equal(h.petals.dataset.running,'true');
  h.doc.hidden=true;h.events.get('visibilitychange')();assert.equal(h.petals.dataset.running,'false');h.doc.hidden=false;h.events.get('visibilitychange')();
  h.setDialog(true);assert.equal(h.petals.dataset.running,'false');h.setDialog(false);assert.equal(h.petals.dataset.running,'true');
  h.video.paused=false;h.paneEvents.get('play')();assert.equal(h.petals.dataset.running,'false');h.video.paused=true;h.paneEvents.get('pause')();assert.equal(h.petals.dataset.running,'true');
  h.enter(h.flowers,false);assert.equal(h.flowers.dataset.running,'false');
  h.events.get('keydown')({key:'Tab'});assert.equal(h.line.dataset.drawing,'complete');h.events.get('rimba-ambient-change')();assert.equal(h.line.dataset.drawing,'complete');
  h.cleanup();assert.equal(h.events.size,0);assert.equal(h.paneEvents.size,0);assert.equal(h.line.dataset.drawing,undefined);assert.equal(h.petals.dataset.running,undefined);
});

test('reduced motion, explicit off and missing observers display complete lines without starting petals',()=>{
  for(const options of [{reduced:true},{enabled:false},{supported:false}]){
    const h=gardenHarness(options);h.doc.documentElement.dataset.rimbaOpening='open';h.events.get('invitation-open')();
    assert.equal(h.line.dataset.drawing,'complete');assert.equal(h.petals.dataset.running,'false');h.cleanup();
  }
  const h=motionHarness();h.listeners.get('keydown')({key:'Tab'});h.listeners.get('invitation-open')();for(const node of h.nodes.values())assert.equal(node.dataset.reveal,undefined);h.cleanup();
});

test('the master owns garden ink during scrolling and keyboard navigation without interrupting flowers',()=>{
  const h=gardenHarness({master:true});
  h.enter(h.line);h.enter(h.flowers);h.doc.documentElement.dataset.rimbaOpening='open';h.events.get('invitation-open')();
  assert.equal(h.line.dataset.drawing,undefined);
  assert.equal(h.flowers.dataset.running,'true');
  for(const key of ['ArrowDown','PageDown',' ','Tab'])h.events.get('keydown')({key});
  assert.equal(h.line.dataset.drawing,undefined,'legacy keyboard completion cannot bypass the shared line clock');
  h.doc.hidden=true;h.events.get('visibilitychange')();assert.equal(h.flowers.dataset.running,'false');
  h.cleanup();assert.equal(h.events.size,0);assert.equal(h.paneEvents.size,0);
});

function sharedTimelineFixture(prefix='bv'){
  const style=()=>({values:new Map(),setProperty(key,value){this.values.set(key,value)},removeProperty(key){this.values.delete(key)}});
  const centers=[30,170,370],dots=centers.map((_,index)=>({style:style(),getBoundingClientRect:()=>({top:100+centers[index]-4,height:8})})),branches=centers.map(()=>({style:style()}));
  const trace={dataset:{}},unrelated={dataset:{}},writes=[],stateKey=prefix+'Rundown',events=new Map(),changes=new Map(),resizes=[];
  const timeline={style:style(),dataset:new Proxy({}, {set(object,key,value){writes.push([key,value]);object[key]=value;return true}}),
    closest:selector=>selector==='[data-master-contract]'?{hasAttribute:name=>name==='data-master-contract'}:{getBoundingClientRect:()=>({top:0,bottom:844})},
    querySelector:selector=>selector===':scope > svg path[data-motion-draw-trace]'?trace:unrelated,
    querySelectorAll:selector=>selector==='.test-dot'?dots:branches,getBoundingClientRect:()=>({top:100,bottom:600}),removeAttribute(){delete this.dataset[stateKey]}};
  const doc={documentElement:{dataset:{rimbaOpening:'closed'}},addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
  const host={document:doc,matchMedia:()=>({matches:false,addEventListener:(name,fn)=>changes.set(name,fn),removeEventListener:name=>changes.delete(name)}),
    IntersectionObserver:class{constructor(){throw Error('A master timeline must not start a second observer or clock');}},
    ResizeObserver:class{constructor(fn){this.callback=fn;resizes.push(this)}observe(){}disconnect(){this.stopped=true}},
    MutationObserver:class{observe(){}disconnect(){}}};
  const options={prefix,reader:'.test-reader',shell:'.test-shell',dot:'.test-dot',branch:'.test-branch'};
  const {mountTimelineDraw}=modules().load(path.join(root,'resources/invitations/_shared/lib/useTimelineDraw.ts'));
  const cleanup=mountTimelineDraw(timeline,true,options,host);
  return {timeline,trace,unrelated,centers,dots,branches,events,changes,resizes,writes,stateKey,cleanup,
    update(){events.get('rimba-line-motion-change')({detail:{element:trace}});}};
}

test('all shared rundown hooks follow the native rail duration and stagger rather than starting their own line',()=>{
  for(const prefix of ['bv','vs','vv','pa','sp','ps']){
    const h=sharedTimelineFixture(prefix);
    assert.equal(h.timeline.dataset[h.stateKey],'pending');
    Object.assign(h.trace.dataset,{masterEntrance:'shown',masterDuration:'6200',masterDelay:'720',masterPlayback:'running'});h.update();
    assert.equal(h.timeline.dataset[h.stateKey],'drawing');
    assert.equal(h.timeline.style.values.get(`--${prefix}-draw-duration`),'6200ms');
    assert.equal(h.timeline.style.values.get(`--${prefix}-draw-play-state`),'running');
    const top=parseFloat(h.timeline.style.values.get(`--${prefix}-rail-top`)),height=parseFloat(h.timeline.style.values.get(`--${prefix}-rail-height`));
    for(let index=0;index<h.dots.length;index++){
      const expected=Math.round(720+(h.centers[index]-top)/height*6200);
      assert.equal(h.dots[index].style.values.get(`--${prefix}-dot-delay`),`${expected}ms`);
      assert.equal(h.branches[index].style.values.get(`--${prefix}-branch-delay`),`${expected+110}ms`);
    }
    h.cleanup();assert.equal(h.events.size,0);assert.equal(h.changes.size,0);assert.equal(h.resizes[0].stopped,true);
  }
});

test('shared rundown pauses and resumes marker clocks without resetting state and ignores other ornaments',()=>{
  const h=sharedTimelineFixture();
  Object.assign(h.trace.dataset,{masterEntrance:'shown',masterDuration:'4200',masterDelay:'480',masterPlayback:'running'});h.update();
  const writes=h.writes.length;
  h.trace.dataset.masterPlayback='paused';h.update();
  assert.equal(h.timeline.dataset.bvRundown,'drawing');assert.equal(h.timeline.style.values.get('--bv-draw-play-state'),'paused');
  h.trace.dataset.masterPlayback='running';h.update();
  assert.equal(h.writes.length,writes,'pause/resume must not restart the CSS marker animation');
  Object.assign(h.unrelated.dataset,{masterEntrance:'complete',masterDuration:'9000'});
  h.events.get('rimba-line-motion-change')({detail:{element:h.unrelated}});
  assert.equal(h.timeline.dataset.bvRundown,'drawing');assert.equal(h.timeline.style.values.get('--bv-draw-duration'),'4200ms');
  h.centers[2]=480;h.resizes[0].callback();assert.ok(parseFloat(h.timeline.style.values.get('--bv-rail-height'))>450);
  h.trace.dataset.masterEntrance='complete';h.update();assert.equal(h.timeline.dataset.bvRundown,undefined);
  h.events.get('rimba-motion-assets-change')();assert.equal(h.timeline.dataset.bvRundown,undefined,'refresh cannot replay a completed rail');
  h.cleanup();assert.equal(h.timeline.style.values.size,0);
});

