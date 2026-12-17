import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';

const require = createRequire(path.resolve('resources/js/build/package.json'));
const ts = require('typescript'), React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const source = path.resolve('resources/invitations/themes/minimalist/noir-vow/src');
function load(relative, globals = {}, cache = new Map()) {
  const filename = path.resolve(source, relative);
  if (cache.has(filename)) return cache.get(filename).exports;
  const module = { exports: {} }; cache.set(filename, module);
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  function localRequire(name) {
    if (name === 'react' && globals.react) return globals.react;
    if (name === 'next/navigation') return { useSearchParams: () => new URLSearchParams('to=Keluarga+Rimba') };
    if (name === 'next/image') return { __esModule: true, default: ({ priority, ...props }) => React.createElement('img', props) };
    if (name === 'framer-motion/client') return require('framer-motion').motion;
    if (name === 'framer-motion') return { ...require(name), useInView: () => true };
    if (!name.startsWith('@/') && !name.startsWith('.')) return require(name);
    const base = name.startsWith('@/') ? path.join(source, name.slice(2)) : path.resolve(path.dirname(filename), name);
    if (/\.(mjs|json)$/.test(base)) return require(base);
    for (const ext of ['.tsx', '.ts']) if (fs.existsSync(base + ext)) return load(base + ext, globals, cache);
    throw Error('Missing module ' + name);
  }
  runInNewContext(code, { require: localRequire, module, exports: module.exports, process, console, URL, URLSearchParams, ...globals });
  return module.exports;
}
const config = JSON.parse(fs.readFileSync(path.join(source, '../invitation.config.json'), 'utf8'));
const render = (file, props) => renderToStaticMarkup(React.createElement(load(file).default, props));

test('the cover keeps wedding details and frames the film separately from its animated text',()=>{
  const html=render('components/sections/CoverSection.tsx',{couple:config.couple,weddingDate:config.weddingDate,coverVideo:{src:'/customer/film.mp4'}});
  assert.ok(html.includes(config.couple.groom.name));assert.ok(html.includes(config.couple.bride.name));
  assert.match(html,/<dl[^>]+class="noir-countdown"/);
  assert.match(html,/class="noir-cover-film"[^>]*>.*<video[^>]*src="\/customer\/film\.mp4".*class="noir-cover-title"/);
  assert.doesNotMatch(html,/<video[^>]*poster=/);
  assert.match(html,/<section[^>]+data-motion-authored="true"/);
  assert.doesNotMatch(html,/data-noir-reveal/);
  assert.doesNotMatch(html,/<button|noir-film-control|noir-scroll-hint|Gulir untuk membaca|Jeda video latar/);
});

test('the film section respects its own switch and stays after the cover when the couple is removed',()=>{
  const data=structuredClone(config);data.sections.enabled.video=false;
  const html=()=>render('components/shared/InvitationExperience.tsx',{config:data,videoUrl:'/our-film.webm',initiallyOpen:true});
  assert.doesNotMatch(html(),/<section[^>]*id="video"/);
  data.sections.enabled.video=true;data.sections.enabled.couple=false;
  const result=html();assert.equal((result.match(/<section[^>]*id="video"/g)||[]).length,1);
  assert.ok(result.indexOf('id="cover"')<result.indexOf('id="video"'));assert.doesNotMatch(result,/<section[^>]*id="couple"/);
});

test('dresscode keeps every customer colour and instruction without exposing hex codes or accepting CSS URLs',()=>{
  const dressCode={theme:'Formal <keluarga>',description:'Busana pilihan & cerita Anda.',colors:Array.from({length:9},(_,i)=>({name:'Warna '+i,hex:i===8?'url(https://tracker.invalid/pixel)':'#abc'})),avoid:['Neon <terang>','Motif ramai']};
  const html=render('components/sections/DressCodeSection.tsx',{dressCode});
  assert.match(html,/Formal &lt;keluarga&gt;/);assert.match(html,/Busana pilihan &amp; cerita Anda/);
  assert.match(html,/<ul[^>]+aria-label="Pilihan warna busana"/);
  for(const color of dressCode.colors)assert.ok(html.includes(color.name));
  assert.match(html,/Neon &lt;terang&gt;/);assert.match(html,/Warna belum tersedia/);
  assert.doesNotMatch(html,/tracker\.invalid|>\s*#abc\s*<|data-noir-pending/);
});

test('empty dresscode fields do not leave empty palette or avoid panels',()=>{
  const html=render('components/sections/DressCodeSection.tsx',{dressCode:{theme:' ',description:' ',colors:[{name:' ',hex:''}],avoid:[' ','']}});
  assert.match(html,/>Dress Code<\/h2>/);
  assert.doesNotMatch(html,/class="noir-swatches"|class="noir-dresscode-avoid"|class="noir-dresscode-intro"/);
});

test('Noir finishes with the same local silhouette logo component as Linen Vow',()=>{
  const html=render('components/sections/ClosingSection.tsx',{couple:config.couple});
  const Logo=load(path.resolve('resources/invitations/_shared/components/RimbaLogo.tsx')).default;
  const logo=renderToStaticMarkup(React.createElement(Logo));
  const footer=html.match(/<footer\b[^>]*aria-label="Rimba Digital"[^>]*>(.*?)<\/footer>/s)?.[1];
  assert.equal(footer,logo);
});

test('backdrop selects customer footage first, rejects active URLs and supplies a still image', () => {
  const { backdropMedia } = load('lib/backdrop-media.ts');
  assert.equal(backdropMedia(config, 'https://example.test/happy.mp4').src, 'https://example.test/happy.mp4');
  assert.match(backdropMedia(config, 'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0').src, /couple-film.mp4$/);
  assert.equal(backdropMedia({ ...config, coverVideo: { src: '/storage/couple.mp4' } }).src, '/storage/couple.mp4');
  assert.match(backdropMedia(config, 'javascript:alert(1)').src, /couple-film.mp4$/);
  assert.equal(backdropMedia({ ...config, sectionPhotos: { cover: [{ src: '/cover.jpg' }] } }).poster, '/cover.jpg');
  assert.ok(backdropMedia(config).poster);
  assert.equal(config.demoVideo, '/assets/renderers/noir-vow/images/couple-film.mp4');
  assert.equal(fs.readFileSync(path.join(source, '../public/images/couple-film.mp4')).subarray(4, 8).toString(), 'ftyp');
});

test('decorative video never uses the couple photo as its poster', () => {
  const poster = '/customer/cover.jpg';
  const video = { src: '/customer/film.mp4' };
  const backdrop = render('components/shared/VideoBackdrop.tsx', { video, poster });
  assert.match(backdrop, /class="noir-backdrop-anchor noir-backdrop-still"[^>]*>.*<img[^>]*src="\/customer\/cover\.jpg"/);
  assert.doesNotMatch(backdrop, /<video[^>]*\bposter=/);

  const desktop = render('components/shared/DesktopCover.tsx', {
    couple: config.couple, weddingDate: config.weddingDate, coverVideo: video,
  });
  assert.match(desktop, /<video[^>]*src="\/customer\/film\.mp4"/);
  assert.doesNotMatch(desktop, /noir-backdrop-still|<img/);
});

test('video pauses behind the gate, offscreen, hidden or reduced and cleans up observers', async () => {
  const events = new Map(), listeners = new Map(); let intersection, mutation, disconnected = 0, plays = 0, pauses = 0;
  const media = { matches: false, addEventListener: (key, callback) => listeners.set(key, callback), removeEventListener: key => listeners.delete(key) };
  const root = { dataset: { rimbaOpening: 'closed', noirMotion: 'user' } };
  const doc = { hidden: false, documentElement: root, addEventListener: (key, callback) => events.set(key, callback), removeEventListener: key => events.delete(key) };
  const video = { hidden: true, play: () => { plays++; return Promise.resolve(); }, pause: () => { pauses++; }, addEventListener() {}, removeEventListener() {} };
  class IO { constructor(callback) { intersection = callback; } observe() {} disconnect() { disconnected++; } }
  class MO { constructor(callback) { mutation = callback; } observe() {} disconnect() { disconnected++; } }
  const { installBackdropPlayback } = load('lib/backdrop-media.ts', { document: doc, window: { matchMedia: () => media }, IntersectionObserver: IO, MutationObserver: MO });
  const cleanup = installBackdropPlayback(video, {dataset:{}});
  assert.equal(plays, 0); root.dataset.rimbaOpening = 'open'; mutation(); assert.equal(plays, 1);
  doc.hidden = true; events.get('visibilitychange')(); assert.ok(video.hidden);
  doc.hidden = false; events.get('visibilitychange')(); assert.equal(plays, 2);
  intersection([{ isIntersecting: false }]); assert.ok(video.hidden);
  intersection([{ isIntersecting: true }]); assert.equal(plays, 3);
  media.matches = true; listeners.get('change')(); assert.ok(video.hidden);
  root.dataset.noirMotion = 'full'; mutation(); assert.equal(plays, 4);
  root.dataset.noirFilmPaused = 'true'; mutation(); assert.ok(video.hidden);
  root.dataset.noirFilmPaused = 'false'; mutation(); assert.equal(plays, 5);
  root.dataset.noirMotion = 'reduced'; mutation(); assert.ok(video.hidden);
  cleanup(); assert.equal(disconnected, 2); assert.equal(events.size, 0); assert.equal(listeners.size, 0); assert.ok(pauses > 0);
});

test('lower packages keep the cinematic still while Warisan may play its decorative background',()=>{
  let mutation,plays=0,pauses=0;
  const root={dataset:{rimbaOpening:'bypass',noirMotion:'full',rimbaDecorations:'off'}};
  const document={documentElement:root,hidden:false,addEventListener(){},removeEventListener(){}};
  const video={hidden:false,play(){plays++;return Promise.resolve();},pause(){pauses++;},addEventListener(){},removeEventListener(){}};
  const {installBackdropPlayback}=load('lib/backdrop-media.ts',{document,window:{matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}})},MutationObserver:class{constructor(callback){mutation=callback;}observe(){}disconnect(){}}});
  const cleanup=installBackdropPlayback(video,{dataset:{}});
  assert.equal(plays,0);assert.equal(video.hidden,true);
  root.dataset.rimbaDecorations='on';mutation();assert.equal(plays,1);
  root.dataset.rimbaDecorations='off';mutation();assert.equal(video.hidden,true);assert.ok(pauses>0);
  cleanup();
});

test('reader keeps editable copy, square portraits, story chapters and closing after optional sections', () => {
  const couple = structuredClone(config.couple); couple.bride.fullName = 'Nama Lengkap Pengantin';
  const html = render('components/sections/CoupleSection.tsx', { couple });
  assert.match(html, /noir-person/); assert.match(html, /Nama Lengkap Pengantin/); assert.doesNotMatch(html, /photo-ring|src=""/);
  const chapters = render('components/sections/LoveStorySection.tsx', { loveStory: [{ chapter: 'Pertemuan', year: '2020', description: 'Cerita dari editor.', image: '' }] });
  assert.match(chapters, /<ol/); assert.match(chapters, /Cerita dari editor/); assert.doesNotMatch(chapters, /src=""/);
  const data = structuredClone(config); data.sections.order = ['cover', 'closing', 'rundown', 'turut'];
  const reader = render('components/shared/InvitationExperience.tsx', { config: data, videoUrl: '/storage/happy.mp4' });
  assert.ok(reader.lastIndexOf('id="closing"') > reader.indexOf('id="rundown"'));
  assert.match(reader, /noir-edition/); assert.match(reader, /poster=/);
});

test('portrait frames never render initials and are omitted when a photo is absent', () => {
  const couple = structuredClone(config.couple);
  couple.groom.photo = '';
  const html = render('components/sections/CoupleSection.tsx', { couple });
  assert.equal((html.match(/class="noir-person-photo"/g) ?? []).length, 1);
  assert.match(html, /class="noir-person-photo"[^>]*><img[^>]*loading="lazy"/);
  assert.doesNotMatch(html, /<span\b[^>]*aria-hidden="true"/);
  assert.ok(html.includes(couple.groom.fullName));
});

test('autoplay rejection leaves the still visible and late rejection cannot affect a disposed pane', async () => {
  let rejectPlay, rejectSecond, pauses = 0;
  const events = new Map(), preference = { matches: false, addEventListener() {}, removeEventListener() {} };
  const doc = { hidden: false, documentElement: { dataset: {} }, addEventListener() {}, removeEventListener() {} };
  const video = { hidden: true, play: () => new Promise((resolve, reject) => { rejectPlay = reject; }), pause: () => { pauses++; }, addEventListener: (name, callback) => events.set(name, callback), removeEventListener: name => events.delete(name) };
  const { installBackdropPlayback } = load('lib/backdrop-media.ts', { document: doc, window: { matchMedia: () => preference } });
  const pane = {dataset:{}};
  const cleanup = installBackdropPlayback(video, pane); assert.equal(video.hidden, false);
  rejectPlay(Error('Autoplay denied')); await Promise.resolve(); assert.equal(video.hidden, true);
  assert.equal(pane.dataset.noirFilmUnavailable, 'true');
  cleanup(); assert.equal(events.size, 0);
  video.play = () => new Promise((resolve, reject) => { rejectSecond = reject; });
  const close = installBackdropPlayback(video, pane); close(); const before = video.hidden;
  rejectSecond(Error('Old request')); await Promise.resolve(); assert.equal(video.hidden, before); assert.ok(pauses >= 2);
  assert.equal(pane.dataset.noirFilmUnavailable, undefined);
});

test('the content backdrop waits until the framed cover is outside the viewport', () => {
  const pane = {dataset:{}}, cover = {};
  let intersect, plays = 0, pauses = 0;
  const observed = [];
  class IO {
    constructor(callback) { intersect = callback; }
    observe(target) { observed.push(target); }
    disconnect() {}
  }
  const doc = {hidden:false,documentElement:{dataset:{}},addEventListener(){},removeEventListener(){}};
  const preference = {matches:false,addEventListener(){},removeEventListener(){}};
  const video = {hidden:true,play(){plays++;},pause(){pauses++;},addEventListener(){},removeEventListener(){}};
  const {installBackdropPlayback} = load('lib/backdrop-media.ts', {document:doc,window:{matchMedia:()=>preference},IntersectionObserver:IO});
  const cleanup = installBackdropPlayback(video, pane, cover);
  assert.deepEqual(observed, [pane, cover]);
  intersect([{target:pane,isIntersecting:true},{target:cover,isIntersecting:true}]);
  assert.equal(plays, 0);
  intersect([{target:cover,isIntersecting:false}]);
  assert.equal(plays, 1);
  intersect([{target:cover,isIntersecting:true}]);
  assert.equal(pauses, 1);
  cleanup();
});

test('entrances wait for the gate, reveal once, ignore clock text mutations and release keyboard focus', () => {
  let effect, enter, observed = 0, cleaned = 0;
  const listeners = new Map(), mutations = [];
  class Element {
    constructor() { this.dataset = {}; this.attributes = new Set(); this.parentElement = null; }
    setAttribute(name) { this.attributes.add(name); }
    removeAttribute(name) { this.attributes.delete(name); }
    hasAttribute(name) { return this.attributes.has(name); }
  }
  const root = new Element(), first = new Element(), later = new Element(), input = new Element();
  first.parentElement = root; later.parentElement = root; input.parentElement = later;
  root.contains = node => [root, first, later, input].includes(node);
  root.querySelectorAll = () => [first, later];
  root.addEventListener = (key, callback) => listeners.set(key, callback);
  root.removeEventListener = key => listeners.delete(key);
  const html = { dataset: { rimbaOpening: 'closed' } };
  class IO { constructor(callback) { enter = callback; } observe() { observed++; } unobserve() {} disconnect() { cleaned++; } }
  class MO { constructor(callback) { mutations.push(callback); } observe() {} disconnect() { cleaned++; } }
  const component = load('components/shared/RevealController.tsx', { react: { useEffect: callback => { effect = callback; } }, document: { documentElement: html, querySelector: () => root }, HTMLElement: Element, IntersectionObserver: IO, MutationObserver: MO }).default;
  component(); const cleanup = effect();
  assert.ok(first.hasAttribute('data-noir-pending'));
  enter([{ target: first, isIntersecting: true }]); assert.equal(first.dataset.noirShown, undefined);
  html.dataset.rimbaOpening = 'open'; mutations[1](); enter([{ target: first, isIntersecting: true }]);
  assert.equal(first.dataset.noirShown, 'true'); assert.equal(first.hasAttribute('data-noir-pending'), false);
  const before = observed; mutations[0]([{ addedNodes: [{ nodeType: 3 }] }]); assert.equal(observed, before);
  mutations[0]([{ addedNodes: [{ nodeType: 1 }] }]); assert.equal(first.hasAttribute('data-noir-pending'), false);
  listeners.get('focusin')({ target: input }); assert.equal(later.dataset.noirShown, 'true');
  cleanup(); assert.equal(cleaned, 3); assert.equal(listeners.size, 0);
});

function revealHarness({reduced=false,opening='closed',unsupported=false}={}) {
  const events=new Map(),mediaEvents=new Map(),mutations=[],observers=[];let effect;
  class Element {
    constructor(role){this.dataset={};this.attributes=new Map();this.children=[];this.parentElement=null;this.animations=[];if(role)this.setAttribute('data-noir-reveal',role);}
    setAttribute(name,value=''){this.attributes.set(name,value);if(name.startsWith('data-'))this.dataset[name.slice(5).replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())]=value;}
    removeAttribute(name){this.attributes.delete(name);if(name.startsWith('data-'))delete this.dataset[name.slice(5).replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())];}
    hasAttribute(name){return this.attributes.has(name);}
    contains(node){while(node){if(node===this)return true;node=node.parentElement;}return false;}
    querySelectorAll(){return this.children.flatMap(child=>[...(child.hasAttribute('data-noir-reveal')?[child]:[]),...child.querySelectorAll()]);}
    querySelector(){return this.querySelectorAll()[0]??null;}
    getAnimations(){return this.animations;}
    addEventListener(name,fn){events.set(name,fn);}
    removeEventListener(name){events.delete(name);}
  }
  const root=new Element(),html={dataset:{rimbaOpening:opening,noirMotion:'user'}};
  const append=(parent,node)=>{parent.children.push(node);node.parentElement=parent;return node;};
  const first=append(root,new Element('cover')),later=append(root,new Element('portrait')),input=append(later,new Element());
  const media={matches:reduced,addEventListener:(name,fn)=>mediaEvents.set(name,fn),removeEventListener:name=>mediaEvents.delete(name)};
  class IO {constructor(callback,options){this.callback=callback;this.options=options;this.observed=new Set();this.calls=0;observers.push(this);}observe(node){this.observed.add(node);this.calls++;}unobserve(node){this.observed.delete(node);}disconnect(){this.observed.clear();this.disconnected=true;}}
  class MO {constructor(callback){this.callback=callback;mutations.push(this);}observe(){}disconnect(){this.disconnected=true;}}
  const Component=load('components/shared/RevealController.tsx',{react:{useEffect:fn=>{effect=fn;}},document:{documentElement:html,querySelector:()=>root},window:{matchMedia:()=>media},HTMLElement:Element,IntersectionObserver:unsupported?undefined:IO,MutationObserver:MO}).default;
  Component();const cleanup=effect();
  return {root,first,later,input,html,media,mediaEvents,events,mutations,observers,append,Element,cleanup};
}

test('each Noir section has distinct leaf reveal roles without an animated ancestor',()=>{
  const cases=[
    ['GreetingSection',{couple:config.couple},'greeting'],['CoupleSection',{couple:config.couple},'portrait'],
    ['LoveStorySection',{loveStory:[{chapter:'Saved chapter',year:'2024',description:'Saved copy',image:'/saved.jpg'}]},'chapter'],
    ['GallerySection',{gallery:[{src:'/saved.jpg',alt:'Original'}]},'album'],
    ['EventSection',{couple:config.couple,event:config.events.akad,index:0,sectionId:'akad'},'group'],
    ['EventSection',{couple:config.couple,event:config.events.resepsi,index:1,sectionId:'resepsi'},'group'],
    ['DressCodeSection',{dressCode:config.dressCode},'group'],['GiftSection',{bankAccounts:config.bankAccounts},'group'],
    ['RundownSection',{rundown:{akad:[{time:'09.00',title:'Ceremony'}],resepsi:[]}},'group'],
    ['TurutMengundangSection',{turutMengundang:[{name:'Family',note:''}]},'group'],
    ['RSVPSection',{slug:'saved'},'fade'],['ClosingSection',{couple:config.couple},'closing'],
  ];
  for(const [name,props,role] of cases){
    const html=render('components/sections/'+name+'.tsx',props);assert.ok(html.includes('data-noir-reveal="'+role+'"'),name+' missing '+role);
    assert.doesNotMatch(html,/data-noir-enter/);
    const stack=[];
    for(const match of html.matchAll(/<(\/?)([a-z][\w-]*)([^>]*)>/gi)){
      const [,close,tag,attributes]=match;if(close){stack.pop();continue;}
      const revealed=attributes.includes('data-noir-reveal=');if(revealed)assert.equal(stack.some(Boolean),false,name+' nests reveal targets');
      if(!['img','input','br','hr','link','meta','source'].includes(tag.toLowerCase()))stack.push(revealed);
    }
    assert.doesNotMatch(html,/data-noir-step="[4-9]\d*"/);
    if(name==='RSVPSection')assert.doesNotMatch(html,/<(?:form|input|textarea|button)[^>]*data-noir-reveal/);
  }
  const videoSection=render('components/shared/InvitationExperience.tsx',{config,videoUrl:'/customer/wedding.mp4'}).match(/<section id="video"[\s\S]*?<\/section>/)?.[0];
  assert.ok(videoSection);assert.match(videoSection,/<h2[^>]*data-noir-reveal="rise"/);assert.match(videoSection,/<video[^>]*controls=""/);
  assert.doesNotMatch(videoSection,/<video[^>]*data-noir-reveal/,'Native video controls stay available during the slower title entrance');
});

test('role controller keeps gate intersections, observes new nodes once and releases removed nodes',()=>{
  const h=revealHarness(),io=h.observers[0];io.callback([{target:h.first,isIntersecting:true}]);assert.equal(h.first.dataset.noirShown,undefined);
  h.html.dataset.rimbaOpening='open';h.mutations[1].callback();assert.equal(h.first.dataset.noirShown,'true');assert.equal(io.observed.has(h.first),false);
  const before=io.calls;h.mutations[0].callback([{addedNodes:[{nodeType:3}],removedNodes:[]}]);assert.equal(io.calls,before);
  const added=h.append(h.root,new h.Element('chapter'));h.mutations[0].callback([{addedNodes:[{nodeType:1}],removedNodes:[]}]);assert.ok(io.observed.has(added));assert.equal(io.calls,before+1);
  h.root.children=h.root.children.filter(node=>node!==h.later);h.later.parentElement=null;h.mutations[0].callback([{addedNodes:[],removedNodes:[{nodeType:1}]}]);assert.equal(io.observed.has(h.later),false);assert.equal(h.later.hasAttribute('data-noir-pending'),false);
  h.cleanup();assert.ok(io.disconnected);assert.ok(h.mutations.every(observer=>observer.disconnected));assert.equal(h.events.size,0);assert.equal(h.mediaEvents.size,0);
});

test('focus cancels running entrances and immediately reveals pending ancestors with no delay',()=>{
  const h=revealHarness({opening:'open'}),io=h.observers[0];let cancelled=0;
  io.callback([{target:h.later,isIntersecting:true}]);h.later.animations=[{cancel(){cancelled++;}}];h.root.setAttribute('data-noir-pending','');
  h.events.get('focusin')({target:h.input});assert.equal(h.later.dataset.noirInstant,'true');assert.equal(h.root.hasAttribute('data-noir-pending'),false);assert.equal(cancelled,1);
  const css=fs.readFileSync(path.join(source,'app/globals.css'),'utf8');assert.match(css,/data-noir-instant[^}]*transition:\s*none\s*!important/);h.cleanup();
});

test('reduced motion and missing observers stay readable while explicit full remains opt-in',()=>{
  const h=revealHarness({reduced:true,opening:'open'});assert.equal(h.first.hasAttribute('data-noir-pending'),false);assert.equal(h.first.dataset.noirShown,'true');
  h.html.dataset.noirMotion='full';h.mutations[1].callback();const added=h.append(h.root,new h.Element('group'));h.mutations[0].callback([{addedNodes:[{nodeType:1}],removedNodes:[]}]);assert.ok(added.hasAttribute('data-noir-pending'));
  h.html.dataset.noirMotion='user';h.mutations[1].callback();assert.equal(added.hasAttribute('data-noir-pending'),false);assert.equal(added.dataset.noirInstant,'true');h.cleanup();
  const fallback=revealHarness({unsupported:true});assert.equal(fallback.first.hasAttribute('data-noir-pending'),false);fallback.cleanup?.();
});

test('nested editor markers are flattened and RSVP has no layout or scale feedback animation',()=>{
  const h=revealHarness({opening:'open'}),child=h.append(h.first,new h.Element('group'));
  h.mutations[0].callback([{addedNodes:[{nodeType:1}],removedNodes:[]}]);assert.equal(h.first.hasAttribute('data-noir-pending'),false);assert.ok(child.hasAttribute('data-noir-pending'));h.cleanup();
  const rsvp=fs.readFileSync(path.join(source,'components/sections/RSVPSection.tsx'),'utf8');assert.doesNotMatch(rsvp,/initial=|height:\s*0|scale:\s*0\.9/);
});

test('a failed story image collapses its mat and a different source remounts a clean one',()=>{
  const Story=load('components/sections/LoveStorySection.tsx').default;
  const chapter={chapter:'Saved chapter',year:'2024',description:'The complete edited story remains readable.',image:'/customer/first.jpg'};
  function find(tree,match){if(!tree||typeof tree!=='object')return null;if(match(tree))return tree;return React.Children.toArray(tree.props?.children).map(child=>find(child,match)).find(Boolean);}
  const tree=Story({loveStory:[chapter]}),image=find(tree,node=>node.type==='img');let display;
  image.props.onError({currentTarget:{parentElement:{style:{setProperty:(name,value)=>{assert.equal(name,'display');display=value;}}}}});assert.equal(display,'none');
  assert.match(find(tree,node=>node.props?.className==='noir-story-photo').key,/\/customer\/first\.jpg$/);
  const recovered=Story({loveStory:[{...chapter,image:'/customer/replacement.jpg'}]});assert.match(find(recovered,node=>node.props?.className==='noir-story-photo').key,/\/customer\/replacement\.jpg$/);
  assert.ok(renderToStaticMarkup(recovered).includes(chapter.description));
});

test('preset photos are Noir-local byte-identical approved assets while customer URLs retain priority',()=>{
  const couple='/assets/renderers/noir-vow/images/demo-couple.webp',still='/assets/renderers/noir-vow/images/demo-film-still.webp';
  assert.equal(config.couple.groom.photo,couple);assert.equal(config.couple.bride.photo,couple);
  assert.deepEqual(config.gallery.map(photo=>photo.src),[couple,still]);assert.deepEqual(config.loveStory.map(chapter=>chapter.image),[couple,still,couple]);
  const local=fs.readFileSync(path.join(source,'../public/images/demo-couple.webp'));
  assert.equal(createHash('sha256').update(local).digest('hex'),'1c25aac4abd53ecff7432350912a4ab7c03617a7ec1400dd8744d3055bfe5e88');
  assert.equal(createHash('sha256').update(fs.readFileSync(path.join(source,'../public/images/demo-film-still.webp'))).digest('hex'),'0af8b5652c88a19979c8c5c86e923c0c90811be77bbd59685e4993c62dcea47f');
  assert.ok(render('components/sections/CoupleSection.tsx',{couple:{...config.couple,groom:{...config.couple.groom,photo:'/customer/portrait.jpg'}}}).includes('/customer/portrait.jpg'));
});
