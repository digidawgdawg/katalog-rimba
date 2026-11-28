import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { observeSectionMotion } from '../resources/invitations/themes/floral/fleur-de-givre/src/lib/section-motion.mjs';
import { appearanceVariables, calendarUrl, visibleSections, readingProgress, activeSection, sectionFromHash, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/floral/fleur-de-givre/src/lib/presentation.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/floral/fleur-de-givre');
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

test('the winter floral master includes every Warisan section and a real wedding calendar',()=>{
  const config=example(),Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga Tercinta',videoUrl:config.demoVideo,submitResponse:async()=>{}}));
  for(const id of config.sections.order)assert.ok(html.includes(`data-givre-section="${id}"`),id);
  for(const text of ['Januari 2028','is-wedding-day">23<','Keluarga Tercinta','fg-preview-palette','fg-preview-font','BANK DEMO','data-invitation-gallery'])assert.ok(html.includes(text),text);
  assert.match(html,/<footer class="fg-brand-footer"><span class="fg-rimba-mark" role="img" aria-label="Rimba Digital"[^>]*><\/span><\/footer>/);
  assert.doesNotMatch(html,/Dibuat oleh|Made by|\/assets\/logo\.png/);
  assert.match(html,/icon\.png/);
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
  assert.doesNotMatch(html,/<nav\b|rimba-slideshow|master-navigation|fg-scroll-cue/);
});

test('customer guest guidance and RSVP dates render safely and disappear when empty',()=>{
  const config=example(),Master=modules().component('components/MasterInvitation.tsx');
  config.guestInfo={transport:'Our shuttle <east>',accommodation:'Our family stay',note:'Please wear comfortable shoes'};
  config.rsvpDeadline='2027-07-20';
  let html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  for(const text of ['Our shuttle &lt;east&gt;','Our family stay','Please wear comfortable shoes','20 Juli 2027'])assert.ok(html.includes(text),text);
  config.guestInfo={transport:'',accommodation:'',note:''};config.rsvpDeadline='';
  html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/data-givre-section="guestinfo"|Mohon konfirmasi sebelum/);
});

test('package rights exclude video, story, schedule and shipping without adding demo content',()=>{
  const config=example(),manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json')));
  config.entitlements={...config.entitlements,story:false,video:false,customStyle:false,shipping:false};config.bankAccounts=[];
  const ids=visibleSections(manifest,config,config.demoVideo);
  for(const id of ['lovestory','resepsi','dresscode','video','extras','gift'])assert.ok(!ids.includes(id),id);
  const publicConfig={...config,gallery:[],sectionPhotos:{},couple:{...config.couple,bride:{...config.couple.bride,photo:''},groom:{...config.couple.groom,photo:''}}};
  const Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config:publicConfig,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/givre-portrait\.webp|givre-walk\.webp|givre-venue\.webp/);
  assert.match(html,/fg-hero-empty/);assert.match(html,/data-animation="on"/,'lower packages retain section entrances');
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
  assert.equal(config.gallery[0].src,'/assets/renderers/fleur-de-givre/images/givre-portrait.webp');
});

test('English, private previews and escaped customer strings use the same template',()=>{
  const config=example();config.locale='en';config.couple.bride.name='<script>unsafe</script>';
  const Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'private',guest:'Guest <One>',videoUrl:config.demoVideo,submitResponse:async()=>{}}));
  assert.match(html,/lang="en"/);assert.match(html,/Two hearts, one story/);assert.match(html,/Guest &lt;One&gt;/);
  assert.doesNotMatch(html,/<script>unsafe/);assert.match(html,/data-animation="on"/);assert.doesNotMatch(html,/fg-preview-palette/);
  assert.match(html,/<button class="fg-button" type="submit" disabled=""/);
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

function motionHarness({enabled=true,reduced=false,supported=true,opened=true,mutation=true,rich=false}={}){
  const listeners=new Map(),frames=new Map(),observers=[],mutations=[],nodes=new Map();let sequence=0,modal=false;
  const media={matches:reduced,addEventListener:(name,callback)=>listeners.set('media:'+name,callback),removeEventListener:name=>listeners.delete('media:'+name)};
  const view={matchMedia:()=>media,requestAnimationFrame:callback=>{const id=++sequence;frames.set(id,callback);return id;},cancelAnimationFrame:id=>frames.delete(id)};
  if(supported)view.IntersectionObserver=class{
    constructor(callback,options){this.callback=callback;this.options=options;this.observed=new Set();observers.push(this);}
    observe(node){this.observed.add(node);}unobserve(node){this.observed.delete(node);}disconnect(){this.observed.clear();}
  };
  if(mutation)view.MutationObserver=class{
    constructor(callback){this.callback=callback;mutations.push(this);}observe(){}disconnect(){this.disconnected=true;}
  };
  const doc={defaultView:view,documentElement:{dataset:{rimbaOpening:opened?'open':'closed'}},hidden:false,addEventListener:(name,callback)=>listeners.set(name,callback),removeEventListener:name=>listeners.delete(name)};
  const cover={rect:{top:0,bottom:820,left:0,right:390,width:390,height:820},getBoundingClientRect(){return this.rect;}};
  const pane={dataset:{},ownerDocument:doc,getBoundingClientRect:()=>({top:0,bottom:800,left:0,right:390,height:800,width:390}),
    addEventListener:(name,callback)=>listeners.set(name,callback),removeEventListener:name=>listeners.delete(name),
    querySelector:selector=>selector==='.fg-hero'?cover:modal?{}:null,
    querySelectorAll(selector){
      const node={dataset:{},rect:{top:100,bottom:220,left:30,right:360,width:330,height:120},style:{setProperty(){},removeProperty(){}},closest:()=>null,contains:()=>false,getBoundingClientRect(){return this.rect;},
        removeAttribute(name){delete this.dataset[name==='data-reveal'?'reveal':'givreMotion'];}};
      nodes.set(selector,node);return[node];
    }};
  const cleanup=observeSectionMotion(pane,{enabled,rich});
  if(rich&&observers[1])observers[1].callback([{target:pane,isIntersecting:true}]);
  const flush=()=>{for(let pass=0;pass<2;pass++){const pending=[...frames.values()];frames.clear();pending.forEach(callback=>callback());}};
  return{pane,doc,view,cover,nodes,media,observers,listeners,mutations,frames,cleanup,flush,modal(value){modal=value;mutations.forEach(item=>{if(!item.disconnected)item.callback();});}};
}

test('motion observes individual compositions once in the reader without animating whole story or form containers',()=>{
  const app=motionHarness(),observer=app.observers[0],targets=[...app.nodes.values()];
  assert.equal(observer.options.root,app.pane);
  assert.ok(new Set(targets.map(node=>node.dataset.givreMotion)).size>=6);
  for(const selector of app.nodes.keys())for(const leaf of selector.split(','))assert.doesNotMatch(leaf.trim(),/\b(?:article|form|fieldset|video|footer|button|\.fg-event|\.fg-hero-copy|\.fg-swatches)$/);
  observer.callback([{target:targets[0],isIntersecting:false}]);
  assert.equal(targets[0].dataset.reveal,'pending');
  observer.callback([{target:targets[0],isIntersecting:true}]);app.flush();
  assert.equal(targets[0].dataset.reveal,'shown');assert.equal(observer.observed.has(targets[0]),false);
  app.cleanup();assert.equal(observer.observed.size,0);assert.equal(app.listeners.size,0);assert.equal(app.frames.size,0);
  for(const node of targets)assert.deepEqual(node.dataset,{});
});

test('opening does not consume or replay entrances and live reduced motion releases pending content',()=>{
  const app=motionHarness({opened:false}),node=[...app.nodes.values()][0];
  app.observers[0].callback([{target:node,isIntersecting:true}]);app.flush();
  assert.equal(node.dataset.reveal,'pending');assert.equal(app.frames.size,0);
  app.doc.documentElement.dataset.rimbaOpening='open';app.listeners.get('invitation-open')();app.flush();
  assert.equal(node.dataset.reveal,'shown');assert.equal(app.observers.length,1);
  app.listeners.get('invitation-open')();app.flush();assert.equal(node.dataset.reveal,'shown');assert.equal(app.observers.length,1);
  app.media.matches=true;app.listeners.get('media:change')();
  assert.equal(node.dataset.reveal,undefined);assert.equal(app.observers[0].observed.size,0);assert.equal(app.frames.size,0);
  app.media.matches=false;app.listeners.get('media:change')();assert.equal(node.dataset.reveal,'instant');
  app.cleanup();
});

test('disabled motion, device preferences and missing observers leave content readable immediately',()=>{
  for(const options of [{enabled:false},{reduced:true},{supported:false},{mutation:false}]){
    const app=motionHarness(options);assert.equal(app.observers.length,0);assert.equal(app.frames.size,0);
    for(const node of app.nodes.values())assert.equal(node.dataset.reveal,undefined);
    app.cleanup();
  }
});

test('hidden tabs, lightboxes and video defer entrances and stale offscreen callbacks never consume them',()=>{
  const app=motionHarness(),node=[...app.nodes.values()][0];
  node.rect={...node.rect,top:1000,bottom:1120};app.flush();
  app.observers[0].callback([{target:node,isIntersecting:true}]);app.flush();assert.equal(node.dataset.reveal,'pending');
  node.rect={...node.rect,top:100,bottom:220};
  app.doc.hidden=true;app.listeners.get('visibilitychange')();app.observers[0].callback([{target:node,isIntersecting:true}]);app.flush();assert.equal(node.dataset.reveal,'pending');
  app.doc.hidden=false;app.listeners.get('visibilitychange')();app.modal(true);app.flush();assert.equal(node.dataset.reveal,'pending');
  app.modal(false);app.listeners.get('invitation-video-play')();app.flush();assert.equal(node.dataset.reveal,'pending');
  app.listeners.get('invitation-video-stop')();app.flush();assert.equal(node.dataset.reveal,'shown');
  app.cleanup();app.observers[0].callback([{target:node,isIntersecting:true}]);app.flush();assert.equal(node.dataset.reveal,undefined);assert.equal(app.frames.size,0);
});

test('keyboard focus shows photo leaves immediately without moving their button or dialog ancestors',()=>{
  const app=motionHarness(),node=[...app.nodes.values()].find(node=>node.dataset.givreMotion==='photograph'),button={contains:target=>target===node};
  app.pane.contains=()=>true;app.listeners.get('focusin')({target:app.pane});assert.equal(node.dataset.reveal,'pending','focusing the reader must not finish every future entrance');
  app.listeners.get('focusin')({target:button});assert.equal(node.dataset.reveal,'instant');assert.equal(app.observers[0].observed.has(node),false);
  app.flush();assert.equal(node.dataset.reveal,'instant');app.cleanup();
});

test('Fleur de Givre fabric samples keep all edited colours, reject CSS URLs and expose a readable label when unavailable',()=>{
  const config=example(),Dress=modules().component('components/sections/DressCodeSection.tsx');
  config.dressCode={theme:'Linen <Pilihan>',description:'Busana nyaman untuk keluarga',colors:[{name:'Cokelat',hex:'#632'},{name:'Gading',hex:'#F5EAD6'},{name:'Referensi belum ada',hex:'url(https://evil.example/test)'},...Array.from({length:8},(_,index)=>({name:'Warna '+index,hex:'#A58D6F'}))],avoid:['Putih penuh']};
  const html=renderToStaticMarkup(React.createElement(Dress,{config,locale:'id'}));
  assert.equal((html.match(/class="fg-fabric"/g)||[]).length,11);assert.equal((html.match(/type="button"/g)||[]).length,10);
  assert.match(html,/--fg-swatch:#632/);assert.match(html,/--fg-swatch:#F5EAD6/);assert.match(html,/Linen &lt;Pilihan&gt;/);
  assert.match(html,/Referensi warna belum tersedia/);assert.match(html,/Mohon hindari/);assert.match(html,/Putih penuh/);
  assert.doesNotMatch(html,/evil.example|url\(|src=""/);
  const css=fs.readFileSync(path.join(source,'src/app/globals.css'),'utf8');assert.match(css,/background-color:var\(--fg-swatch,/);
  config.dressCode={theme:'',description:'',colors:[],avoid:[]};
  const empty=renderToStaticMarkup(React.createElement(Dress,{config,locale:'en'}));assert.doesNotMatch(empty,/class="fg-swatches"|fg-dress-avoid|<h3(?:\s|>)|<p(?:\s|>)/);
});

test('a selected fabric colour has one pressed state and changing the editor palette clears stale feedback',()=>{
  const state=[];let cursor=0;
  const react={...React,useState:initial=>{const index=cursor++;if(!(index in state))state[index]=initial;return[state[index],value=>{state[index]=value;}];}};
  const Dress=modules({react}).component('components/sections/DressCodeSection.tsx'),config=example();
  config.dressCode.colors=[{name:'Sand',hex:'#a89'},{name:'Sand',hex:'#a89'}];
  const render=()=>{cursor=0;return Dress({config,locale:'en'});};
  let tree=render();find(tree,node=>node.type==='button').props.onClick();tree=render();
  const html=renderToStaticMarkup(tree);assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1);assert.match(html,/Selected color: Sand/);
  config.dressCode.colors=[];tree=render();assert.doesNotMatch(renderToStaticMarkup(tree),/Selected color|fg-swatches/);
});

test('new orchid assets preserve alpha, original sources and checksums and are used in the real template',async()=>{
  const sharp=runtime('sharp'),{createHash}=await import('node:crypto');
  const assetManifest=JSON.parse(fs.readFileSync(path.join(source,'assets.manifest.json'),'utf8'));
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu',submitResponse:async()=>{}}));
  for(const name of ['givre-orchid-canopy-v2','givre-orchid-garden-v2']){
    assert.ok(html.includes(name+'.webp'));const entry=assetManifest.assets.find(asset=>asset.path==='public/images/'+name+'.webp');assert.ok(entry);
    const file=path.join(source,entry.path),metadata=await sharp(file).metadata(),stats=await sharp(file).stats();
    assert.equal(metadata.hasAlpha,true);assert.equal(stats.channels[3].min,0);
    assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),entry.sha256);assert.ok(entry.bytes<350000);
    assert.ok(fs.existsSync(path.join(source,entry.original)));assert.ok(entry.prompt.length>200);
  }
});

test('foreground video always releases section motion on pause, completion, error, replacement and unmount',()=>{
  const effects=[],events=[],listeners=new Map(),video={pause(){}};
  const react={...React,useRef:()=>({current:video}),useState:initial=>[initial,()=>{}],useEffect:callback=>effects.push(callback)};
  const Video=modules({react},{document:{hidden:false,dispatchEvent:event=>events.push(event.type),addEventListener:(key,callback)=>listeners.set(key,callback),removeEventListener:key=>listeners.delete(key)},CustomEvent:class{constructor(type){this.type=type}}}).component('components/sections/VideoSection.tsx');
  const tree=Video({src:'/customer/video.webm',locale:'id',mode:'public'}),player=find(tree,node=>node.props?.controls&&node.props?.src);
  player.props.onPlay();assert.deepEqual(events,['invitation-video-play']);
  for(const handler of ['onPause','onEnded','onEmptied','onError']){player.props[handler]();assert.equal(events.at(-1),'invitation-video-stop');}
  const cleanup=effects[0]();assert.equal(listeners.size,1);cleanup();assert.equal(listeners.size,0);assert.equal(events.at(-1),'invitation-video-stop');
});

test('the rundown connector joins the real first and last marker centres, including long edited rows',()=>{
  const {measureAgendaLine,AgendaTimeline}=modules().load(path.join(source,'src/components/sections/AgendaSection.tsx'));
  const marks=[{top:220,left:40,width:9,height:9},{top:395,left:40,width:9,height:9},{top:680,left:40,width:9,height:9}];
  const root={querySelectorAll:()=>marks.map(rect=>({getBoundingClientRect:()=>rect})),getBoundingClientRect:()=>({top:200,left:40,width:330,height:520})};
  assert.equal(JSON.stringify(measureAgendaLine(root)),JSON.stringify({top:24.5,left:4,height:460}));
  marks[2].top=820;assert.equal(measureAgendaLine(root).height,600);
  marks.splice(1);assert.equal(measureAgendaLine(root),null);
  const single=renderToStaticMarkup(React.createElement(AgendaTimeline,{items:[{time:'',title:'Doa bersama'}]}));
  assert.doesNotMatch(single,/fg-agenda-line|fg-agenda-ink/);assert.match(single,/Doa bersama/);
});

test('rundown measurements respond to resize and release observers, listeners and late font callbacks',async()=>{
  const effects=[],listeners=new Map(),updates=[];let resizeCallback,disconnected=false,state=null,lastTop=400,finishFonts;
  const ready=new Promise(resolve=>{finishFonts=resolve;});
  const root={querySelectorAll:()=>[220,lastTop].map(top=>({getBoundingClientRect:()=>({top,left:40,width:9,height:9})})),getBoundingClientRect:()=>({top:200,left:40,width:330,height:500})};
  const fakeReact={...React,useRef:()=>({current:root}),useState:()=>[state,value=>{const next=typeof value==='function'?value(state):value;if(next!==state){state=next;updates.push(next);}}],useEffect:callback=>effects.push(callback)};
  const Timeline=modules({react:fakeReact},{window:{addEventListener:(key,callback)=>listeners.set(key,callback),removeEventListener:key=>listeners.delete(key)},document:{fonts:{ready}},ResizeObserver:class{constructor(callback){resizeCallback=callback;}observe(target){assert.equal(target,root);}disconnect(){disconnected=true;}}}).load(path.join(source,'src/components/sections/AgendaSection.tsx')).AgendaTimeline;
  Timeline({items:[{time:'09:00',title:'Akad'},{time:'10:00',title:'Doa bersama'}]});
  const cleanup=effects[0]();assert.equal(updates.at(-1).height,180);assert.equal(listeners.size,1);
  lastTop=600;resizeCallback();assert.equal(updates.at(-1).height,380);
  cleanup();assert.equal(disconnected,true);assert.equal(listeners.size,0);
  const count=updates.length;finishFonts();await ready;resizeCallback();assert.equal(updates.length,count);
});

test('rundown ink is drawn from start to finish while its SVG frame stays stationary',()=>{
  const css=fs.readFileSync(path.join(source,'src/app/globals.css'),'utf8'),ast=runtime('postcss').parse(css),frames=[];
  ast.walkAtRules('keyframes',rule=>{if(rule.params==='fg-agenda-draw')rule.walkDecls(declaration=>frames.push([declaration.prop,declaration.value]));});
  assert.deepEqual(frames,[['stroke-dashoffset','1'],['stroke-dashoffset','0']]);
  let stationary=false,reduced=false;
  ast.walkRules(rule=>{
    if(rule.selector==='[data-givre-motion=draw]')stationary=rule.nodes.some(node=>node.prop==='opacity'&&node.value==='1')&&rule.nodes.some(node=>node.prop==='transform'&&node.value==='none')&&rule.nodes.some(node=>node.prop==='animation'&&node.value==='none');
    if(rule.parent.type==='atrule'&&rule.parent.name==='media'&&rule.parent.params==='(prefers-reduced-motion:reduce)'&&rule.selector==='.fg-agenda-ink')reduced=rule.nodes.some(node=>node.prop==='stroke-dashoffset'&&node.value==='0'&&node.important);
  });
  assert.equal(stationary,true);assert.equal(reduced,true);
  assert.doesNotMatch(css,/givre-curve\.svg|\.fg-agenda li:not\(:last-child\)::after/);
});

test('an edited family-only section has no empty timeline and single events have no connector',()=>{
  const config=example(),Agenda=modules().component('components/sections/AgendaSection.tsx');
  config.rundown={akad:[],resepsi:[]};config.turutMengundang=[{name:'Keluarga <Ayu>',note:'Keluarga besar'}];
  const html=renderToStaticMarkup(React.createElement(Agenda,{config,locale:'id'}));
  assert.match(html,/Turut mengundang/);assert.match(html,/Keluarga &lt;Ayu&gt;/);assert.match(html,/Keluarga besar/);
  assert.doesNotMatch(html,/fg-agenda-timeline|<ol/);
  config.turutMengundang=[];assert.equal(renderToStaticMarkup(React.createElement(Agenda,{config,locale:'en'})),'');
});

test('Warisan flowers sway only on a visible cover and pause behind the opening, media and hidden tabs',()=>{
  const app=motionHarness({rich:true,opened:false}),observer=app.observers[0];
  assert.equal(app.pane.dataset.givreGarden,'paused');assert.equal(observer.observed.has(app.cover),true);
  app.doc.documentElement.dataset.rimbaOpening='open';app.listeners.get('invitation-open')();app.flush();
  assert.equal(app.pane.dataset.givreGarden,'running');
  app.cover.rect={...app.cover.rect,top:-840,bottom:-20};observer.callback([{target:app.cover,isIntersecting:false}]);app.flush();
  assert.equal(app.pane.dataset.givreGarden,'paused');
  app.cover.rect={...app.cover.rect,top:0,bottom:820};observer.callback([{target:app.cover,isIntersecting:true}]);app.flush();
  assert.equal(app.pane.dataset.givreGarden,'running');
  app.doc.hidden=true;app.listeners.get('visibilitychange')();assert.equal(app.pane.dataset.givreGarden,'paused');
  app.doc.hidden=false;app.listeners.get('visibilitychange')();app.modal(true);assert.equal(app.pane.dataset.givreGarden,'paused');
  app.modal(false);app.listeners.get('invitation-video-play')();assert.equal(app.pane.dataset.givreGarden,'paused');
  app.listeners.get('invitation-video-stop')();assert.equal(app.pane.dataset.givreGarden,'running');
  app.cleanup();assert.equal(app.pane.dataset.givreGarden,undefined);assert.equal(observer.observed.size,0);assert.equal(app.frames.size,0);
  const lower=motionHarness();assert.equal(lower.pane.dataset.givreGarden,'paused');assert.equal(lower.observers[0].observed.has(lower.cover),false);lower.cleanup();
});

test('Warisan shows twelve real petal sprites and a pause control while lower packages and disabled effects remain still',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const render=(mode='catalog',style={})=>renderToStaticMarkup(React.createElement(Master,{config,mode,style,guest:'Sahabat',submitResponse:async()=>{}}));
  for(const mode of ['catalog','private','public']){
    const html=render(mode);
    assert.equal((html.match(/class="fg-petal-flight"/g)||[]).length,12);
    assert.match(html,/class="fg-petal-rain" aria-hidden="true"/);
    for(const name of ['givre-ivory-petal-v3.webp','givre-blue-petal-v3.webp','givre-ivory-posy-v3.webp','givre-floral-garland-v3.webp'])assert.ok(html.includes(name));
    assert.match(html,/aria-label="Jeda animasi bunga"/);
  }
  for(const style of [{animation:false},{decorations:false}]){
    const html=render('public',style);assert.doesNotMatch(html,/fg-petal-rain|fg-floral-control|givre-(?:ivory|blue)-petal/);
  }
  config.entitlements.customStyle=false;
  assert.doesNotMatch(render(),/fg-petal-rain|fg-floral-control|givre-(?:ivory|blue)-petal/);
});

test('the flower pause control changes only ambient motion and can resume without disabling section entrances',()=>{
  const values=[];let cursor=0;
  const react={...React,useState:initial=>{const index=cursor++;if(!(index in values))values[index]=typeof initial==='function'?initial():initial;return[values[index],value=>{values[index]=typeof value==='function'?value(values[index]):value;}];},useRef:()=>({current:null}),useEffect(){}};
  const Master=modules({react}).component('components/MasterInvitation.tsx'),config=example();
  const render=()=>{cursor=0;return Master({config,mode:'catalog',guest:'Keluarga',submitResponse:async()=>{}});};
  let tree=render(),button=find(tree,node=>node.type==='button'&&node.props.className==='fg-floral-control');
  assert.ok(button);assert.equal(button.props['aria-pressed'],false);
  button.props.onClick();tree=render();button=find(tree,node=>node.props?.className==='fg-floral-control');
  assert.equal(tree.props['data-florals-paused'],'true');assert.equal(tree.props['data-animation'],'on');assert.equal(button.props['aria-pressed'],true);
  assert.equal(button.props['aria-label'],'Lanjutkan animasi bunga');
  button.props.onClick();tree=render();assert.equal(tree.props['data-florals-paused'],'false');
});

test('the ambient layer waits for viewport visibility and follows bridge consent without disabling text entrances',()=>{
  const app=motionHarness({rich:true}),viewport=app.observers[1];
  assert.ok(viewport);assert.equal(viewport.observed.has(app.pane),true);
  assert.equal(app.pane.dataset.givrePetals,'running');
  viewport.callback([{target:app.pane,isIntersecting:false}]);app.flush();
  assert.equal(app.pane.dataset.givrePetals,'paused');assert.equal(app.pane.dataset.givreMotionState,'paused');
  viewport.callback([{target:app.pane,isIntersecting:true}]);app.flush();
  app.doc.documentElement.dataset.rimbaAmbient='off';app.listeners.get('rimba-ambient-change')();app.flush();
  assert.equal(app.pane.dataset.givrePetals,'paused');assert.equal(app.pane.dataset.givreGarden,'paused');
  assert.equal(app.pane.dataset.givreMotionState,'running');
  app.doc.documentElement.dataset.rimbaAmbient='on';app.listeners.get('rimba-ambient-change')();
  assert.equal(app.pane.dataset.givrePetals,'running');
  app.media.matches=true;app.listeners.get('media:change')();
  assert.equal(app.pane.dataset.givrePetals,'paused');assert.equal(viewport.observed.size,0);
  app.media.matches=false;app.listeners.get('media:change')();
  const resumed=app.observers.at(-1);assert.equal(app.pane.dataset.givrePetals,'paused','wait for a fresh viewport observation after Reduced Motion');
  resumed.callback([{target:app.pane,isIntersecting:true}]);assert.equal(app.pane.dataset.givrePetals,'running');
  app.cleanup();assert.equal(viewport.observed.size,0);assert.equal(app.pane.dataset.givrePetals,undefined);assert.equal(app.listeners.size,0);
  assert.equal(resumed.observed.size,0);
});

test('rendered flower and petal assets retain alpha, exact source hashes and small sprite delivery',async()=>{
  const sharp=runtime('sharp'),{createHash}=await import('node:crypto'),manifest=JSON.parse(fs.readFileSync(path.join(source,'assets.manifest.json'),'utf8'));
  for(const name of ['givre-ivory-posy-v3','givre-floral-garland-v3','givre-ivory-petal-v3','givre-blue-petal-v3']){
    const entry=manifest.assets.find(item=>item.path==='public/images/'+name+'.webp');
    assert.ok(entry);const file=path.join(source,entry.path),metadata=await sharp(file).metadata(),stats=await sharp(file).stats();
    assert.equal(metadata.hasAlpha,true);assert.equal(stats.channels[3].min,0);
    assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),entry.sha256);
    assert.equal(createHash('sha256').update(fs.readFileSync(path.join(source,entry.original))).digest('hex'),entry.originalSha256);
    assert.ok(entry.prompt.length>200);
    if(name.includes('petal')){assert.equal(metadata.width,128);assert.equal(metadata.height,128);assert.ok(entry.bytes<12000);}
  }
});

