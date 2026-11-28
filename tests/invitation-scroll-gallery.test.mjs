import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { appearanceVariables, calendarUrl, visibleSections, readingProgress, activeSection, sectionFromHash, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/minimalist/ivory-bloom-scroll/src/lib/presentation.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/minimalist/ivory-bloom-scroll');
const runtime = createRequire(path.join(root, 'resources/js/build/package.json'));
const ts = runtime('typescript'), React = runtime('react');
const { renderToStaticMarkup } = runtime('react-dom/server');
const example = () => JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json'), 'utf8'));

function modules(overrides = {}, globals = {}, themeSource = source) {
  const cache = new Map();
  function load(file) {
    if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8'));
    if (cache.has(file)) return cache.get(file).exports;
    const module = { exports: {} }; cache.set(file, module);
    const result = ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file.replace(/\.mjs$/, '.ts'), compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } });
    function require(name) {
      if (name in overrides) return overrides[name];
      if (name === 'next/navigation') return {useSearchParams: () => new URLSearchParams()};
      if (name === 'next/image') return {__esModule: true, default: ({fill, priority, unoptimized, ...props}) => React.createElement('img', props)};
      if (name.startsWith('.') || name.startsWith('@/')) {
        const base = name.startsWith('@/') ? path.join(themeSource, 'src', name.slice(2)) : path.resolve(path.dirname(file), name);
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

const shared = name => path.join(root, 'resources/invitations/_shared/components', name + '.tsx');

test('Twilight gallery keeps all safe photos in two royal-framed rows with the shared lightbox',()=>{
  const theme=path.join(root,'resources/invitations/themes/elegant/twilight-castle');
  const empty=()=>null;
  const Gallery=modules({'@/components/shared/SceneBackground':empty,'@/components/shared/SectionCastleDecor':empty,'@/components/shared/Stardust':empty},{},theme).load(path.join(theme,'src/components/sections/GallerySection.tsx')).default;
  const photos=Array.from({length:35},(_,index)=>({src:'/photos/'+index,alt:'Memory '+index}));
  photos.splice(2,0,{src:'javascript:alert(1)',alt:'Unsafe'});
  const html=renderToStaticMarkup(React.createElement(Gallery,{gallery:photos}));
  assert.equal((html.match(/data-elegant-row=/g)??[]).length,2);
  assert.equal((html.match(/data-elegant-photo=/g)??[]).length,35);
  assert.match(html,/data-elegant-theme="tc"/);
  assert.match(html,/data-frame-style="royal"/);
  assert.match(html,/\/photos\/34/);
  assert.match(html,/data-gallery-dialog/);
  assert.doesNotMatch(html,/javascript:|Unsafe/);
});

function minimalistAlbumHarness() {
  let selected = null, refIndex = 0;
  const refs = [], opened = [], focused = [], scrolled = [];
  const fakeReact = {...React, useState: () => [selected, value => {selected = value;}], useRef: initial => {
    const index = refIndex++;
    return refs[index] ??= {current:initial};
  }};
  const Surface = modules({react:fakeReact}).load(shared('MinimalistGallery')).MinimalistGallerySurface;
  let photos = [0,1,2,3,4].map(index => ({src:'/album/'+index,alt:'Memory '+index}));
  const children = photos.map((_,index) => ({focus:options => focused.push([index,options]),scrollIntoView:options => scrolled.push([index,options])}));
  function render(nextPhotos = photos) {
    photos = nextPhotos; refIndex = 0;
    const tree = Surface({photos,locale:'en',isOpen:false,openPhoto:(...args) => opened.push(args)});
    refs[0].current = {children};
    return tree;
  }
  return {render,opened,focused,scrolled,get selected(){return selected?.src ?? null;}};
}

test('minimalist album shows one featured image, every safe thumbnail and an empty state without placeholders', () => {
  const Gallery = modules().load(shared('MinimalistGallery')).default;
  const photos = [{src:'javascript:bad',alt:'Unsafe'}, ...Array.from({length:35},(_,index) => ({src:'/album/'+index,alt:'Memory '+index}))];
  const html = renderToStaticMarkup(React.createElement(Gallery,{photos,locale:'en'}));
  assert.equal((html.match(/data-minimalist-feature=/g)??[]).length,1);
  assert.equal((html.match(/data-minimalist-thumb=/g)??[]).length,35);
  assert.equal((html.match(/aria-pressed="true"/g)??[]).length,1);
  assert.match(html,/Show photo 35: Memory 34/); assert.match(html,/01 \/ 35/);
  assert.doesNotMatch(html,/javascript:|Unsafe/);
  const empty = renderToStaticMarkup(React.createElement(Gallery,{photos:[],locale:'en'}));
  assert.match(empty,/Photos will appear here/); assert.doesNotMatch(empty,/data-minimalist-feature|<img/);
  const single = renderToStaticMarkup(React.createElement(Gallery,{photos:[photos[1]],locale:'id'}));
  assert.equal((single.match(/data-minimalist-thumb=/g)??[]).length,1);
  assert.match(single,/Tampilkan foto 1/);
});

test('minimalist thumbnails select the featured image; keyboard navigation keeps the focused thumbnail visible', () => {
  const harness = minimalistAlbumHarness();
  let tree = harness.render();
  find(tree,node => node.props?.['data-minimalist-thumb']===3).props.onClick();
  assert.equal(harness.selected,'/album/3');
  tree = harness.render();
  const feature = find(tree,node => node.props?.['data-minimalist-feature']!==undefined);
  assert.match(feature.props['aria-label'],/Enlarge photo 4/);
  const opener = {};
  feature.props.onClick({currentTarget:opener});
  assert.deepEqual(harness.opened,[[3,opener]]);
  const event = key => ({key,preventDefault(){},stopPropagation(){}});
  find(tree,node => node.props?.['data-minimalist-thumb']===3).props.onKeyDown(event('End'));
  assert.equal(harness.selected,'/album/4'); assert.equal(harness.focused.at(-1)[0],4);
  assert.equal(harness.scrolled.at(-1)[1].block,'nearest');
  tree = harness.render();
  find(tree,node => node.props?.['data-minimalist-feature']!==undefined).props.onKeyDown(event('ArrowRight'));
  assert.equal(harness.selected,'/album/0');
  tree = harness.render([{src:'/saved/new',alt:'Updated'}]);
  assert.match(find(tree,node => node.props?.['data-minimalist-feature']!==undefined).props['aria-label'],/Enlarge photo 1: Updated/);
  const duplicatePhotos = [{src:'/saved/same',alt:'First caption'},{src:'/saved/same',alt:'Second caption'}];
  tree = harness.render(duplicatePhotos);
  find(tree,node => node.props?.['data-minimalist-thumb']===1).props.onClick();
  tree = harness.render();
  assert.match(find(tree,node => node.props?.['data-minimalist-feature']!==undefined).props['aria-label'],/Enlarge photo 2: Second caption/);
});

test('minimalist main-photo swipes select photos without opening a lightbox or hijacking vertical scrolling', () => {
  const harness = minimalistAlbumHarness();
  const feature = find(harness.render(),node => node.props?.['data-minimalist-feature']!==undefined);
  const pointer = (x,y) => ({pointerType:'touch',isPrimary:true,clientX:x,clientY:y});
  feature.props.onPointerDown(pointer(150,20)); feature.props.onPointerUp(pointer(140,130));
  assert.equal(harness.selected,null);
  feature.props.onPointerDown(pointer(150,20)); feature.props.onPointerUp(pointer(30,25));
  assert.equal(harness.selected,'/album/1');
  feature.props.onClick({currentTarget:{}}); assert.equal(harness.opened.length,0);
  feature.props.onClick({currentTarget:{},detail:0}); assert.equal(harness.opened.length,1,'keyboard activation is never swallowed after a swipe');
  feature.props.onPointerDown(pointer(150,20)); feature.props.onPointerCancel(); feature.props.onPointerUp(pointer(30,25));
  feature.props.onClick({currentTarget:{}}); assert.equal(harness.opened.length,2);
  const image = find(feature,node => node.type==='img'), placeholder = {hidden:true}, target = {hidden:false,previousElementSibling:{removeAttribute:key => {assert.equal(key,'hidden');placeholder.hidden=false;}}};
  assert.equal(find(feature,node => node.props?.className==='minimalist-gallery-fallback').props.hidden,true,'successful photo fades must not expose an error message');
  image.props.onError({currentTarget:target}); assert.equal(target.hidden,true); assert.equal(placeholder.hidden,false);
});

test('a custom gallery opens the shared lightbox using filtered photo indexes and restores focus', () => {
  const changes = [], refs = [];
  let state = 0, surface;
  const fakeReact = {...React, useEffect() {}, useState: initial => [state++ === 0 ? null : initial, value => changes.push(value)], useRef: initial => {const ref = {current:initial}; refs.push(ref); return ref;}};
  const Gallery = modules({react:fakeReact}).load(shared('PhotoLightbox')).default;
  const tree = Gallery({photos:[{src:'javascript:bad',alt:'Unsafe'},{src:'/photo/one',alt:'First'},{src:'/photo/two',alt:'Second'}], renderGallery: value => {surface=value;return React.createElement('div', {'data-custom-gallery':true});}});
  assert.ok(surface, 'the custom surface receives the shared lightbox controls');
  assert.deepEqual(Array.from(surface.photos, photo => photo.src), ['/photo/one','/photo/two']);
  assert.equal(surface.isOpen, false);
  let focused = false;
  refs[0].current = {open:true,close(){this.open=false;}};
  const opener = {focus: () => {assert.equal(refs[0].current.open,false,'close the modal before restoring outside focus');focused=true;}};
  surface.openPhoto(1, opener);
  assert.equal(changes[0], 1);
  find(tree, node => node.props?.['data-gallery-close'] !== undefined).props.onClick();
  assert.equal(changes.at(-1), null);
  assert.equal(focused, true);
});

function galleryHarness(selected = null) {
  const changes = [], refs = []; let state = 0;
  const fakeReact = {...React, useEffect() {}, useState: initial => [state++ === 0 ? selected : initial, value => changes.push(value)], useRef: initial => {const ref = {current:initial}; refs.push(ref); return ref;}};
  const Gallery = modules({react:fakeReact}).load(shared('PhotoLightbox')).default;
  const tree = Gallery({photos:[0,1,2].map(i => ({src:'/photos/'+i,alt:'Photo '+i})),locale:'en'});
  return {tree,changes,refs,track:find(tree,node => node.props?.['data-gallery-track'] !== undefined)};
}

test('native gallery touch gestures do not intercept vertical page scrolling or open a modal', () => {
  const {track,changes} = galleryHarness();
  const event = {pointerType:'touch',isPrimary:true,clientX:120,clientY:20,button:0,preventDefault(){throw Error('Touch scrolling must remain native');}};
  track.props.onPointerDown(event);track.props.onPointerMove({...event,clientX:20,clientY:25});track.props.onPointerUp();
  assert.deepEqual(changes,[]);
});

test('desktop dragging moves only the photo track and suppresses the resulting click', () => {
  const {track,changes,refs}=galleryHarness(),attributes=new Map(),captures=new Set();
  const element={scrollLeft:0,setAttribute:(key,value)=>attributes.set(key,value),removeAttribute:key=>attributes.delete(key),setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),releasePointerCapture:id=>captures.delete(id)};
  refs[1].current=element;let prevented=0,stopped=0;
  const event={pointerType:'mouse',isPrimary:true,button:0,pointerId:1,clientX:150,clientY:20,currentTarget:element,preventDefault(){prevented++;},stopPropagation(){stopped++;}};
  track.props.onPointerDown(event);track.props.onPointerMove({...event,clientX:40,clientY:25});
  assert.equal(element.scrollLeft,110);assert.equal(attributes.get('data-gallery-dragging'),'true');
  track.props.onPointerUp();track.props.onClickCapture(event);
  assert.equal(attributes.size,0);assert.equal(captures.size,0);assert.equal(stopped,1);assert.equal(prevented,2);assert.deepEqual(changes,[]);
});

test('photo keys stay scoped to the focused track and honor reduced motion', () => {
  const calls=[],{track,refs}=galleryHarness();
  const element={children:[{offsetLeft:0},{offsetLeft:320},{offsetLeft:640}],scrollTo:value=>calls.push(value)};refs[1].current=element;
  // The module's media query must resolve in the same VM as its handler.
  const fakeReact={...React,useEffect(){},useState:initial=>[initial,()=>{}],useRef:initial=>({current:initial})};
  const Gallery=modules({react:fakeReact},{matchMedia:()=>({matches:true})}).load(shared('PhotoLightbox')).default;
  const tree=Gallery({photos:[0,1].map(i=>({src:'/photo/'+i,alt:'Photo'}))});
  const region=find(tree,node=>node.props?.['data-gallery-track']!==undefined);region.props.ref.current=element;
  region.props.onKeyDown({target:{},currentTarget:element,key:'ArrowRight',preventDefault(){throw Error('Nested keys must remain available');}});
  region.props.onKeyDown({target:element,currentTarget:element,key:'ArrowRight',preventDefault(){}});
  assert.equal(calls.length,1);assert.equal(calls[0].left,320);assert.equal(calls[0].behavior,'instant');
});

test('reveal animates sections only when entered and becomes visible when reduced motion is enabled', () => {
  for(const disabled of [false,true]) {
    const effects=[],attributes=new Map(),element={getBoundingClientRect:()=>({top:800}),setAttribute:(key,value)=>attributes.set(key,value),removeAttribute:key=>attributes.delete(key)};
    const pane={querySelectorAll:()=>[element],getBoundingClientRect:()=>({bottom:600})};
    let callback,mediaChange,disconnected=0;
    const media={matches:disabled,addEventListener:(name,fn)=>{mediaChange=fn;},removeEventListener(){}};
    const fakeReact={...React,useRef:()=>({current:pane}),useState:initial=>[initial,()=>{}],useEffect:fn=>effects.push(fn)};
    const Reader=modules({react:fakeReact},{matchMedia:()=>media,IntersectionObserver:class{constructor(fn){callback=fn;}observe(){}unobserve(){}disconnect(){disconnected++;}}}).load(shared('SectionScrollEngine')).default;
    Reader({manifest:{version:'1',slides:[{id:'cover',title:'Cover'}],navigation:{axis:'vertical',durationMs:600}},config:{sections:{order:['cover'],enabled:{cover:true}}},renderSlide:()=>null});
    const cleanup=effects[1]();
    if(disabled){assert.equal(attributes.size,0);assert.equal(callback,undefined);}
    else {assert.equal(attributes.get('data-reader-state'),'pending');callback([{isIntersecting:true,target:element}]);assert.equal(attributes.get('data-reader-state'),'shown');media.matches=true;mediaChange();assert.equal(attributes.size,0);assert.ok(disconnected>0);}
    cleanup();assert.equal(attributes.size,0);
  }
});

test('legacy preview RSVP is a local simulation and live mode retains the original form', () => {
  const values=[],fakeReact={...React,useState:initial=>[initial,value=>values.push(value)]};
  const Wrapper=modules({react:fakeReact}).load(shared('DemoOrLiveRSVP')).default;
  const original=React.createElement('form',{'data-live-form':true});
  assert.equal(Wrapper({demo:false,children:original}),original);
  const wrapper=Wrapper({demo:true,children:original}),tree=wrapper.type(wrapper.props);
  const form=find(tree,node=>node.type==='form');let prevented=false;
  form.props.onSubmit({preventDefault(){prevented=true;}});
  assert.equal(prevented,true);assert.deepEqual(values,[true]);
  assert.ok(find(tree,node=>node.type==='input'&&node.props.name==='name'&&node.props.required));
});

test('audio waits for one real guest gesture and releases its document listeners', () => {
  const handlers=new Map(),events=[];let cleanup;
  const fakeReact={...React,useEffect:fn=>{cleanup=fn();}};
  const Audio=modules({react:fakeReact},{document:{addEventListener:(name,fn)=>handlers.set(name,fn),removeEventListener:name=>handlers.delete(name),dispatchEvent:event=>events.push(event.type)},CustomEvent:class{constructor(type){this.type=type;}}}).load(shared('InteractionAudio')).default;
  assert.equal(Audio(),null);assert.deepEqual(events,[]);
  handlers.get('keydown')({key:'ArrowDown'});assert.deepEqual(events,[]);
  handlers.get('pointerup')();handlers.get('keydown')({key:'Enter'});
  assert.deepEqual(events,['invitation-open']);cleanup();assert.equal(handlers.size,0);
});

const warmSource=path.join(root,'resources/invitations/themes/adat/warm-narrative');
function warmModules(overrides={}) {
  const motion=runtime('framer-motion');
  return modules({'framer-motion':{...motion,useInView:()=>true,useScroll:()=>({scrollYProgress:motion.motionValue(0)})},...overrides},{},warmSource);
}
function renderWarm(section,props) {
  const {load}=warmModules(),Component=load(path.join(warmSource,'src/components/sections',section+'.tsx')).default;
  const Provider=load(path.join(warmSource,'src/components/shared/MotionProvider.tsx')).default;
  return renderToStaticMarkup(React.createElement(Provider,{animation:false},React.createElement(Component,props)));
}

test('Warm Narrative filmstrip exposes every photo in two complementary rows without navigation buttons',()=>{
  const gallery=Array.from({length:35},(_,i)=>({src:'/photos/'+i,alt:'Memory '+i}));
  const html=renderWarm('GallerySection',{gallery});
  assert.match(html,/<h2[^>]*>Kenangan Kami<\/h2>/);
  assert.equal((html.match(/data-photo=/g)??[]).length,35);
  assert.equal((html.match(/data-filmstrip-row=/g)??[]).length,2);assert.match(html,/data-warm-gallery/);
  const originals=Array.from(html.matchAll(/class="warm-filmstrip-photo (is-\w+)" data-photo="(\d+)"/g));
  assert.deepEqual(originals.slice(0,4).map(match=>match[1]),['is-wide','is-narrow','is-narrow','is-wide']);
  assert.deepEqual(originals.slice(18,22).map(match=>match[1]),['is-narrow','is-wide','is-wide','is-narrow']);
  assert.deepEqual(originals.map(match=>Number(match[2])),Array.from({length:35},(_,i)=>i));
  assert.doesNotMatch(html,/data-filmstrip-toggle|Jeda gerak foto|Lanjutkan gerak foto|Geser untuk menjelajah|Ketuk foto untuk memperbesar/);assert.match(html,/warm-sakura-v2\.webp/);
  assert.doesNotMatch(html,/aria-label="(?:Previous photo|Next photo|Foto sebelumnya|Foto berikutnya)"/);
});

test('Warm story is an ordered, readable album and omits empty or missing photo frames',()=>{
  assert.equal(renderWarm('LoveStorySection',{loveStory:[]}), '');
  const chapters=[{year:'2024',chapter:'Pertemuan <pertama>',description:'Cerita kami\n'+('panjang '.repeat(60)),image:'/saved/story.jpg'},{year:'',chapter:'Janji Kami',description:'Keluarga & sahabat',image:''}];
  const html=renderWarm('LoveStorySection',{loveStory:chapters});
  const single=renderWarm('LoveStorySection',{loveStory:[chapters[0]]});
  assert.equal((single.match(/<article/g)??[]).length,1);assert.equal((single.match(/class="warm-story-photo"/g)??[]).length,1);
  assert.match(html,/<h2[^>]*>Kisah Kami<\/h2>/);assert.match(html,/<ol[^>]*class="warm-story-chapters"/);
  assert.equal((html.match(/<article/g)??[]).length,2);assert.equal((html.match(/class="warm-story-photo"/g)??[]).length,1);
  assert.ok(html.indexOf('Pertemuan &lt;pertama&gt;')<html.indexOf('Janji Kami'));assert.ok(html.includes('Keluarga &amp; sahabat'));assert.ok(html.includes(chapters[0].description));
  assert.doesNotMatch(html,/sepia\(|SakuraFloret|SakuraBudTwig|Setiap momen|src=""|min-width:260/);
  assert.match(html,/gallery-sakura-corner\.webp/);
  const css=fs.readFileSync(path.join(warmSource,'src/app/globals.css'),'utf8');assert.match(css,/\.warm-story-photo[^}]*width:100%/);
});

test('Warm cinema preserves native playback, optional saved poster and an empty source',()=>{
  const {load}=warmModules(),Video=load(path.join(warmSource,'src/components/sections/PersonalSections.tsx')).VideoSection;
  const render=props=>renderToStaticMarkup(React.createElement(Video,props));
  assert.equal(render({src:''}), '');
  const html=render({src:'/saved/video.mp4',poster:'/saved/video-poster.jpg'});
  assert.match(html,/<video[^>]*src="\/saved\/video.mp4"[^>]*poster="\/saved\/video-poster.jpg"[^>]*controls=""/);
  assert.match(html,/playsInline=""|playsinline=""/);assert.match(html,/preload="metadata"/);assert.match(html,/warm-cinema-mat/);assert.match(html,/gallery-sakura-corner\.webp/);
  assert.doesNotMatch(html,/autoplay|autoPlay|PhotoFrameLandscape|<button/);
  assert.doesNotMatch(render({src:'/saved/video.mp4',poster:'javascript:alert(1)'}),/poster=/);
  const config=JSON.parse(fs.readFileSync(path.join(warmSource,'invitation.config.json'),'utf8'));
  config.sectionPhotos={video:[{src:'/saved/section-poster.jpg',alt:'Foto video'}]};
  const fakeReact={...React,useEffect(){},useRef:initial=>({current:initial}),useState:()=>[{config,mode:'private',videoUrl:'/saved/video.mp4'},()=>{}]};
  const App=warmModules({react:fakeReact}).load(path.join(warmSource,'src/app/rimba/page.tsx')).default;
  const video=find(App(),node=>node.type?.name==='VideoSection');
  assert.equal(video.props.poster,'/saved/section-poster.jpg');assert.equal(video.props.src,'/saved/video.mp4');
});

test('Warm Narrative zero, one, two and odd photo counts preserve all customer photos and captions',()=>{
  for(const count of [0,1,2,3,7]){
    const gallery=Array.from({length:count},(_,i)=>({src:'/saved/photo-'+i,alt:'Kenangan '+i}));
    const html=renderWarm('GallerySection',{gallery});
    assert.equal((html.match(/data-photo="/g)??[]).length,count);
    assert.equal((html.match(/data-filmstrip-row=/g)??[]).length,Math.min(count,2));
    if(count<3)assert.doesNotMatch(html,/data-filmstrip-copy/);
    for(const photo of gallery){assert.ok(html.includes(photo.src));assert.ok(html.includes(photo.alt));}
    assert.doesNotMatch(html,/src=""/);
    if(count===0)assert.match(html,/Foto akan ditampilkan di sini/);
    const clones=Array.from(html.matchAll(/<button[^>]*data-photo-copy="\d+"[^>]*>/g));
    assert.ok(clones.every(match=>match[0].includes('tabindex="-1"')));
  }
});

test('Warm filmstrip clone clicks open the correct original photo and keyboard browsing stays instant',()=>{
  const changes=[],fakeReact={...React,useEffect(){},useLayoutEffect(){},useRef:initial=>({current:initial}),useState:initial=>[initial,()=>{}]};
  const Filmstrip=warmModules({react:fakeReact,'./MotionProvider':{useInvitationAnimations:()=>false}}).load(path.join(warmSource,'src/components/shared/PhotoFilmstrip.tsx')).default;
  const tree=Filmstrip({photos:Array.from({length:7},(_,i)=>({src:'/original/'+i,alt:'Photo '+i})),isOpen:false,openPhoto:(...args)=>changes.push(args)});
  const clone=find(tree,node=>node.props?.['data-photo-copy']===2);
  const canonical={offsetLeft:420,offsetWidth:100},viewport={clientWidth:360,scrollLeft:0,querySelector:selector=>{assert.equal(selector,'[data-photo="2"]');return canonical;}};
  clone.props.onClick({currentTarget:{closest:()=>viewport}});
  assert.equal(changes[0][0],2);assert.equal(changes[0][1],canonical);assert.equal(viewport.scrollLeft,290);assert.equal(clone.props.tabIndex,-1);
  const row=find(tree,node=>node.props?.['data-filmstrip-row']===0);let focused=false,prevented=false;
  const first={},second={offsetLeft:200,focus:options=>{assert.equal(options.preventScroll,true);focused=true;}};
  const rowElement={querySelectorAll:()=>[first,second],scrollLeft:0};
  row.props.onKeyDown({key:'ArrowRight',target:first,currentTarget:rowElement,preventDefault(){prevented=true;}});
  assert.equal(prevented,true);assert.equal(focused,true);assert.equal(rowElement.scrollLeft,176);
});

test('Warm Narrative partner profiles keep readable names even when full names or photos are empty',()=>{
  const config=JSON.parse(fs.readFileSync(path.join(warmSource,'invitation.config.json')));
  for(const role of ['bride','groom']){config.couple[role].fullName='';config.couple[role].photo='';}
  const html=renderWarm('CoupleSection',{couple:config.couple});
  assert.equal((html.match(/<article/g)??[]).length,2);
  for(const role of ['bride','groom'])assert.ok(html.includes(config.couple[role].name));
  assert.doesNotMatch(html,/src=""/);assert.match(html,/Foto Aryan belum tersedia/);
  assert.match(html,/href="https:\/\/www.instagram.com\/aryan.budi\//);
});

test('Warm Narrative dresscode skips an empty section and displays color names without technical hex labels',()=>{
  assert.equal(renderWarm('DressCodeSection',{dressCode:{theme:'',description:'',colors:[],avoid:[]}}),'');
  const html=renderWarm('DressCodeSection',{dressCode:{theme:'Earth tone',description:'Busana yang nyaman.',colors:[{hex:'#E8D9C4',name:'Ivory hangat'},{hex:'url(javascript:bad)',name:'Invalid'}],avoid:['Putih pengantin']}});
  assert.match(html,/Ivory hangat/);assert.match(html,/Putih pengantin/);assert.match(html,/warm-dresscode-swatches/);
  assert.doesNotMatch(html,/>#E8D9C4<|javascript:bad|>Invalid</);
});

test('Warm Narrative rundown keeps ceremony and reception groups and supports long time labels',()=>{
  const {load}=warmModules(),{RundownSection}=load(path.join(warmSource,'src/components/sections/PersonalSections.tsx'));
  const html=renderToStaticMarkup(React.createElement(RundownSection,{rundown:{akad:[{time:'08.00 - 09.00 WIB',title:'Pemberkatan keluarga'}],resepsi:[{time:'11.00',title:'Jamuan makan'}]},eventLabels:{akad:'Pemberkatan',resepsi:'Jamuan'}}));
  assert.match(html,/<h3[^>]*>Pemberkatan<\/h3>/);assert.match(html,/<h3[^>]*>Jamuan<\/h3>/);
  assert.match(html,/<time[^>]*>08.00 - 09.00 WIB<\/time>/);assert.match(html,/Pemberkatan keluarga/);assert.match(html,/Jamuan makan/);
});

test('Warm Narrative closing uses editable copy and a footer in document flow without a hardcoded package',()=>{
  const couple=JSON.parse(fs.readFileSync(path.join(warmSource,'invitation.config.json'))).couple;
  const html=renderWarm('ClosingSection',{couple,gallery:[],closing:{heading:'Sampai berjumpa',text:'Ucapan terima kasih keluarga kami.',source:'Keluarga besar'}});
  for(const text of ['Sampai berjumpa','Ucapan terima kasih keluarga kami.','Keluarga besar'])assert.ok(html.includes(text));
  assert.match(html,/<footer/);assert.doesNotMatch(html,/height:100svh;overflow:hidden|RIMBA DIGITAL[^<]*KISAH/);
  assert.match(html,/<footer[^>]*aria-label="Rimba Digital"/);assert.doesNotMatch(html,/Dibuat oleh|Created by/);
  assert.match(html,/<img[^>]*src="\/icon.png"[^>]*alt="Rimba Digital"/);assert.doesNotMatch(html,/Deeply Rooted in Your Moments/);
  const empty=renderWarm('ClosingSection',{couple,gallery:[],closing:{heading:'',text:'',source:''}});
  assert.doesNotMatch(empty,/QS\. Ar-Rum|Merupakan suatu|Terima Kasih/);
});

test('Warm Narrative portrait failures show the same persons initial and recover when the image is changed',()=>{
  let failed=null;
  const fakeReact={...React,useContext:()=>false,useState:initial=>[failed??initial,value=>{failed=value;}]};
  const {load}=warmModules({react:fakeReact}),Couple=load(path.join(warmSource,'src/components/sections/CoupleSection.tsx')).default;
  const couple=JSON.parse(fs.readFileSync(path.join(warmSource,'invitation.config.json'))).couple;
  const tree=Couple({couple}),portrait=find(tree,node=>typeof node.type==='function'&&node.type.name==='Portrait');
  const first=portrait.type(portrait.props),image=find(first,node=>node.type==='img'&&node.props.alt===couple.groom.fullName);
  image.props.onError();
  const fallback=portrait.type(portrait.props);
  assert.ok(find(fallback,node=>node.props?.role==='img'&&node.props.children==='A'));
  assert.equal(find(fallback,node=>node.type==='img'&&node.props.alt===couple.groom.fullName),undefined);
  const changed=portrait.type({person:{...portrait.props.person,photo:'/portraits/new.webp'}});
  assert.ok(find(changed,node=>node.type==='img'&&node.props.src==='/portraits/new.webp'));
});

test('Warm Narrative section mapping passes stored closing copy and ceremony labels to the rendered sections',()=>{
  const {load}=warmModules(),{renderSection}=load(path.join(warmSource,'src/components/RenderSection.tsx'));
  const config=JSON.parse(fs.readFileSync(path.join(warmSource,'invitation.config.json')));
  config.closing={heading:'Pesan keluarga',text:'Sampai berjumpa bersama keluarga.',source:''};
  const closing=renderToStaticMarkup(renderSection('closing',config));
  assert.ok(closing.includes(config.closing.text));
  config.events.akad.title='Pemberkatan';config.rundown={akad:[{time:'09.00',title:'Doa bersama'}],resepsi:[]};
  assert.match(renderToStaticMarkup(renderSection('rundown',config)),/<h3[^>]*>Pemberkatan<\/h3>/);
});

