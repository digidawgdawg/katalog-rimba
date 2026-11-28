import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { observeSectionMotion } from '../resources/invitations/themes/floral/violette-lettre/src/lib/section-motion.mjs';
import { appearanceVariables, calendarUrl, visibleSections, readingProgress, activeSection, sectionFromHash, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/floral/violette-lettre/src/lib/presentation.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/floral/violette-lettre');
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

test('Violette attire preserves customer instructions, accessible color selection and an empty avoid list',()=>{
  const config=example(),changes=[];
  config.dressCode={theme:'Mauve <keluarga>',description:'Busana nyaman pilihan kami.',colors:[{name:'Mauve keluarga',hex:'#98728D'},{name:'Unsafe',hex:'url(bad)'}],avoid:[]};
  const Dress=modules({react:{...React,useState:()=>['#98728D',value=>changes.push(value)]}}).component('components/sections/DressCodeSection.tsx');
  const tree=Dress({config,locale:'id'}),html=renderToStaticMarkup(tree);
  assert.match(html,/vl-attire-letter/);assert.match(html,/Mauve &lt;keluarga&gt;/);assert.match(html,/Busana nyaman pilihan kami/);
  assert.doesNotMatch(html,/Unsafe|url\(bad\)|Mohon hindari/);
  const button=find(tree,node=>node.type==='button'&&node.props['aria-pressed']===true);assert.ok(button);
  button.props.onClick();assert.deepEqual(changes,['#98728D']);assert.match(html,/role="status"[^>]*aria-live="polite"/);
  assert.match(html,/Warna dipilih: Mauve keluarga/);
});

test('the floral letter master includes every Warisan section and a real wedding calendar',()=>{
  const config=example(),Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga Tercinta',videoUrl:config.demoVideo,submitResponse:async()=>{}}));
  for(const id of config.sections.order)assert.ok(html.includes(`data-violette-section="${id}"`),id);
  for(const text of ['April 2027','is-wedding-day">18<','Keluarga Tercinta','vl-preview-palette','vl-preview-font','BANK DEMO','data-invitation-gallery'])assert.ok(html.includes(text),text);
  assert.match(html,/<footer class="vl-brand-footer"><span class="vl-rimba-mark" role="img" aria-label="Rimba Digital"[^>]*><\/span><\/footer>/);
  assert.doesNotMatch(html,/Dibuat oleh|Made by|\/assets\/logo\.png/);
  assert.match(html,/icon\.png/);
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
  assert.doesNotMatch(html,/<nav\b|rimba-slideshow|master-navigation|vl-scroll-cue/);
});

test('customer guest guidance and RSVP dates render safely and disappear when empty',()=>{
  const config=example(),Master=modules().component('components/MasterInvitation.tsx');
  config.guestInfo={transport:'Our shuttle <east>',accommodation:'Our family stay',note:'Please wear comfortable shoes'};
  config.rsvpDeadline='2027-07-20';
  let html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  for(const text of ['Our shuttle &lt;east&gt;','Our family stay','Please wear comfortable shoes','20 Juli 2027'])assert.ok(html.includes(text),text);
  config.guestInfo={transport:'',accommodation:'',note:''};config.rsvpDeadline='';
  html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/data-violette-section="guestinfo"|Mohon konfirmasi sebelum/);
});

test('package rights exclude video, story, schedule and shipping without adding demo content',()=>{
  const config=example(),manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json')));
  config.entitlements={...config.entitlements,story:false,video:false,customStyle:false,shipping:false};config.bankAccounts=[];
  const ids=visibleSections(manifest,config,config.demoVideo);
  for(const id of ['lovestory','resepsi','dresscode','video','extras','gift'])assert.ok(!ids.includes(id),id);
  const publicConfig={...config,gallery:[],sectionPhotos:{},couple:{...config.couple,bride:{...config.couple.bride,photo:''},groom:{...config.couple.groom,photo:''}}};
  const Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config:publicConfig,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/violette-portrait\.webp|violette-walk\.webp|violette-venue\.webp/);
  assert.match(html,/vl-hero-empty/);assert.match(html,/data-animation="on"/,'lower packages retain section entrances');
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
  assert.equal(config.gallery[0].src,'/assets/renderers/violette-lettre/images/violette-portrait.webp');
});

test('English, private previews and escaped customer strings use the same template',()=>{
  const config=example();config.locale='en';config.couple.bride.name='<script>unsafe</script>';
  const Master=modules().component('components/MasterInvitation.tsx');
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'private',guest:'Guest <One>',videoUrl:config.demoVideo,submitResponse:async()=>{}}));
  assert.match(html,/lang="en"/);assert.match(html,/Two hearts, one story/);assert.match(html,/Guest &lt;One&gt;/);
  assert.doesNotMatch(html,/<script>unsafe/);assert.match(html,/data-animation="on"/);assert.doesNotMatch(html,/vl-preview-palette/);
  assert.match(html,/<button class="vl-button" type="submit" disabled=""/);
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
    const node={dataset:{},style:{setProperty(){},removeProperty(){}},removeAttribute(name){delete this.dataset[name==='data-reveal'?'reveal':'violetteMotion'];}};
    nodes.set(selector,node);return [node];
  }};
  const cleanup=observeSectionMotion(pane,{enabled});
  return {pane,nodes,media,observers,listeners,cleanup};
}

test('motion observes individual compositions once in the reader without animating whole story or form containers',()=>{
  const app=motionHarness(),observer=app.observers[0],targets=[...app.nodes.values()];
  assert.equal(observer.options.root,app.pane);
  assert.ok(new Set(targets.map(node=>node.dataset.violetteMotion)).size>=6);
  for(const selector of app.nodes.keys())assert.doesNotMatch(selector,/(^|, )\.vl-letter\b|\.vl-story article p|\bform\b|fieldset/);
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

