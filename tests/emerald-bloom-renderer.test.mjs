import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { accentInk, appearanceVariables, calendarUrl, visibleSections, readingProgress, activeSection, sectionFromHash, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/floral/emerald-bloom-scroll/src/lib/presentation.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/floral/emerald-bloom-scroll');
const runtime = createRequire(path.join(root, 'resources/js/build/package.json'));
const ts = runtime('typescript'), React = runtime('react');
const { renderToStaticMarkup } = runtime('react-dom/server');
const example = () => JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json'), 'utf8'));

test('emerald and ivory reading surfaces retain accessible contrast',()=>{
  const colors=example().theme.colors;
  const luminance=hex=>{
    const values=[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16)/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);
    return values[0]*.2126+values[1]*.7152+values[2]*.0722;
  };
  for(const [ink,paper] of [['text','bg'],['textMuted','bg'],['ink','paper'],['paperMuted','paper']]){
    const a=luminance(colors[ink]),b=luminance(colors[paper]);
    assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,`${ink} on ${paper}`);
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

test('Emerald atelier preserves customer dress instructions, filters unsafe colors and announces selection',()=>{
  const config=example();
  config.dressCode={theme:'Garden <Atelier>',description:'Busana keluarga sesuai pilihan kami.',colors:[{name:'Hijau keluarga',hex:'#174C3C'},{name:'Unsafe',hex:'url(https://bad.test)'}],avoid:[]};
  const changes=[];
  const Dress=modules({react:{...React,useState:()=>['#174C3C',value=>changes.push(value)]}}).component('components/sections/DressCodeSection.tsx');
  const tree=Dress({config,locale:'id'}),html=renderToStaticMarkup(tree);
  assert.match(html,/eb-atelier-card/);assert.match(html,/Garden &lt;Atelier&gt;/);
  assert.match(html,/Busana keluarga sesuai pilihan kami/);assert.doesNotMatch(html,/Unsafe|bad.test|Mohon hindari/);
  const button=find(tree,node=>node.type==='button'&&node.props['aria-pressed']===true);
  assert.ok(button);button.props.onClick();assert.deepEqual(changes,['#174C3C']);
  assert.match(html,/role="status"[^>]*aria-live="polite"/);assert.match(html,/Hijau keluarga/);
});

test('Emerald flowers are separate assets with independent stem phases instead of flattened bouquets',()=>{
  const Spray=modules().component('components/BotanicalSpray.tsx');
  const html=renderToStaticMarkup(React.createElement(Spray,{variant:'canopy'}));
  for(const stem of ['magnolia','calla','orchid','hellebore','fern'])assert.match(html,new RegExp('refresh-v2/'+stem+'\\.webp'));
  assert.equal((html.match(/data-emerald-stem=/g)??[]).length,5);
  assert.doesNotMatch(html,/emerald-swag|emerald-corner/);
  assert.ok(new Set([...html.matchAll(/--eb-stem-duration:([^;\"]+)/g)].map(m=>m[1])).size>=5);
});

test('all six refreshed artworks are packaged locally with alpha stems and matching published copies',async()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(source,'assets.manifest.json'),'utf8'));
  const assets=manifest.assets.filter(asset=>asset.path.startsWith('public/images/refresh-v2/'));
  assert.equal(assets.length,6);
  const sharp=runtime('sharp'),{createHash}=runtime('node:crypto');
  for(const asset of assets){
    const file=path.join(source,asset.path),bytes=fs.readFileSync(file),meta=await sharp(file).metadata();
    assert.equal(meta.hasAlpha,asset.path.endsWith('/gate.webp')?false:true);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256);
    assert.equal(meta.width,asset.dimensions.width);assert.equal(meta.height,asset.dimensions.height);
    assert.ok(bytes.equals(fs.readFileSync(path.join(root,'public/assets/renderers/emerald-bloom-scroll',asset.path.replace(/^public\//,'')))));
  }
});

test('Emerald entrances wait for the doors, reveal once, and release hidden text for keyboard and reduced motion',()=>{
  const handlers=new Map(),effects=[];let observer,cleanup,disconnected=0;
  class Node{
    attributes={};style={setProperty(){},removeProperty(){}};className='';parentElement=null;
    setAttribute(name,value){this.attributes[name]=value;}removeAttribute(name){delete this.attributes[name];}
    matches(selector){return selector==='h1,h2';}closest(){return null;}querySelectorAll(){return [];}
    getBoundingClientRect(){return {top:1200,bottom:1300};}
    contains(value){return value===this;}
  }
  const node=new Node(),keyboardNode=new Node(),focusNode=new Node(),reader={getBoundingClientRect:()=>({top:0,bottom:844})};
  const shell={querySelector:()=>reader,querySelectorAll:()=>[node,keyboardNode,focusNode]};
  const document={documentElement:{dataset:{rimbaOpening:'closed'}},addEventListener:(name,fn)=>handlers.set(name,fn),removeEventListener:name=>handlers.delete(name)};
  const media={matches:false,addEventListener:(name,fn)=>handlers.set('media',fn),removeEventListener:()=>handlers.delete('media')};
  class Observer{constructor(fn){observer=fn;}observe(){}unobserve(){}disconnect(){disconnected++;}}
  const fakeReact={...React,useRef:value=>({current:value instanceof WeakSet?value:shell}),useEffect:fn=>effects.push(fn)};
  const {useEmeraldMotion}=modules({react:fakeReact},{document,matchMedia:()=>media,IntersectionObserver:Observer,HTMLElement:Node,Node,WeakSet}).load(path.join(source,'src/lib/useEmeraldMotion.ts'));
  useEmeraldMotion(true,'greeting');cleanup=effects[0]();assert.equal(observer,undefined);
  document.documentElement.dataset.rimbaOpening='open';handlers.get('rimba-ambient-change')();
  assert.equal(node.attributes['data-emerald-state'],'pending');observer([{target:node,isIntersecting:true}]);
  assert.equal(node.attributes['data-emerald-state'],'shown');handlers.get('rimba-ambient-change')();
  assert.equal(node.attributes['data-emerald-state'],undefined,'an already revealed node is never hidden again');
  assert.equal(keyboardNode.attributes['data-emerald-state'],'pending');
  media.matches=true;handlers.get('media')();assert.equal(keyboardNode.attributes['data-emerald-state'],undefined);
  media.matches=false;handlers.get('media')();assert.equal(keyboardNode.attributes['data-emerald-state'],'pending');
  handlers.get('focusin')({target:focusNode});assert.equal(focusNode.attributes['data-emerald-state'],undefined);assert.equal(keyboardNode.attributes['data-emerald-state'],'pending');
  handlers.get('keydown')({key:'PageDown'});assert.equal(keyboardNode.attributes['data-emerald-state'],undefined);
  cleanup();assert.equal(handlers.size,0);assert.ok(disconnected>0);assert.deepEqual(node.attributes,{});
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
  assert.equal(sectionFromHash('#eb-rsvp',['cover','rsvp'],'eb'),'rsvp');assert.equal(sectionFromHash('#eb-<script>',['cover','rsvp'],'eb'),null);assert.equal(sectionFromHash('#eb-admin',['cover','rsvp'],'eb'),null);
});

test('free-text itinerary preserves customer wording and recognizes optional times without inventing events',()=>{
  assert.deepEqual(agendaItems({akad:[{time:'',title:'09.00 Akad\nDoa keluarga'}],resepsi:[{time:'18:00',title:'Jamuan'}]}),[{time:'09.00',title:'Akad'},{time:'',title:'Doa keluarga'},{time:'18:00',title:'Jamuan'}]);
});

test('the complete master is a continuous page with accessible section anchors and no slideshow controls',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu Tercinta',videoUrl:'/film.webm',submitResponse:async()=>{}}));
  for(const text of ['data-eb-scroll','id="eb-cover"','id="eb-greeting"','id="eb-rsvp"','Tamu Tercinta','eb-floating-controls'])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/class="eb-header"|eb-menu-button|<nav\b/);
  assert.match(html,/class="eb-music"/);
  assert.doesNotMatch(html,/rimba-slideshow|master-navigation|inert=|data-slide-id=/);
  assert.doesNotMatch(html,/data-eb-state="pending"/,'SSR and unsupported observers keep content visible');
});

test('scroll opening navigates within the reader, preserves guest query and requests audio only in the click gesture',()=>{
  for(const reduced of [false,true]){
    let control,ref=0;const effects=[],actions=[];
    const target={scrollIntoView:options=>actions.push(['scroll',options.behavior]),focus:options=>actions.push(['focus',options.preventScroll])};
    const pane={querySelector:selector=>selector==='#eb-greeting'?target:null};
    const fakeReact={...React,useRef:initial=>({current:ref++===0?pane:initial}),useState:initial=>[initial,()=>{}],useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
    const Scroll=modules({react:fakeReact},{matchMedia:()=>({matches:reduced}),document:{dispatchEvent:event=>actions.push(['event',event.type])},CustomEvent:class{constructor(type){this.type=type;}},location:{pathname:'/renderers/emerald-bloom-scroll',search:'?to=Tamu',hash:''},history:{replaceState:(_state,_title,url)=>actions.push(['hash',url])}}).component('components/ScrollExperience.tsx');
    Scroll({prefix:"eb",sections:[{id:'cover',title:'Cover'},{id:'greeting',title:'Welcome'}],renderSection:()=>null,renderHeader:value=>{control=value;return null;}});
    control.navigate('greeting',true);assert.deepEqual(actions[0],['event','invitation-open']);assert.deepEqual(actions[1],['scroll',reduced?'instant':'smooth']);assert.ok(actions.at(-1)[1].endsWith('?to=Tamu#eb-greeting'));
    const count=actions.length;control.navigate('unknown');assert.equal(actions.length,count);
  }
});

test('reveal setup keeps long sections visible on entry and immediately clears hidden states for reduced motion',()=>{
  let ref=0,observerCallback,options,change;const effects=[];
  const node={attributes:{},removeAttribute(name){delete this.attributes[name];},setAttribute(name,value){this.attributes[name]=value;},getBoundingClientRect:()=>({top:1200})};
  const pane={querySelectorAll:()=>[node],getBoundingClientRect:()=>({bottom:844})};
  const media={matches:false,addEventListener:(_type,fn)=>{change=fn;},removeEventListener(){}};
  const fakeReact={...React,useRef:initial=>({current:ref++===0?pane:initial}),useState:initial=>[initial,()=>{}],useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
  const Scroll=modules({react:fakeReact},{matchMedia:()=>media,IntersectionObserver:class{constructor(callback,config){observerCallback=callback;options=config;}observe(){}unobserve(){}disconnect(){}}}).component('components/ScrollExperience.tsx');
  Scroll({prefix:"eb",sections:[{id:'gallery',title:'Gallery'}],renderSection:()=>null,renderHeader:()=>null});
  const cleanup=effects[1]();assert.equal(options.threshold,0);assert.equal(node.attributes['data-eb-state'],'pending');
  observerCallback([{target:node,isIntersecting:true,intersectionRatio:.001}]);assert.equal(node.attributes['data-eb-state'],'shown');
  media.matches=true;change();assert.equal(node.attributes['data-eb-state'],undefined);cleanup();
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
  const Interactive=modules({react:fakeReact}).component('components/sections/GallerySection.tsx'),wrapper=Interactive({photos,locale:'en'}),gallery=find(wrapper,node=>typeof node.type==='function'&&node.props?.prefix),tree=gallery.type(gallery.props),image=find(tree,node=>node.props?.className==='eb-lightbox-image');
  image.props.onPointerDown({pointerType:'touch',isPrimary:true,clientX:150,clientY:20});image.props.onPointerUp({clientX:40,clientY:25});assert.deepEqual(changes,[1]);
});

test('the wireframe album preserves a single photograph and keeps empty or unsafe media out of its rows',()=>{
  const Gallery=modules().component('components/sections/GallerySection.tsx');
  const empty=renderToStaticMarkup(React.createElement(Gallery,{photos:[],locale:'id'}));
  assert.doesNotMatch(empty,/eb-album-rail|src=""/);
  const single=renderToStaticMarkup(React.createElement(Gallery,{photos:[{src:'/one.webp',alt:'Satu kenangan'},{src:'javascript:alert(1)',alt:'Tidak aman'}],locale:'id'}));
  assert.equal((single.match(/data-gallery-original="true"/g)??[]).length,1);
  assert.match(single,/data-photo-count="1"/);
  assert.doesNotMatch(single,/data-gallery-row=|javascript:|eb-album-toggle/);
});

test('the Roseraie-style gallery uses exactly two rows and no featured or lower contact strip',()=>{
  const Gallery=modules().component('components/sections/GallerySection.tsx');
  for(const count of [2,3,8,35]){
    const photos=Array.from({length:count},(_,index)=>({src:`/photos/${index}.webp`,alt:`Foto ${index}`}));
    const html=renderToStaticMarkup(React.createElement(Gallery,{photos,locale:'id'}));
    assert.deepEqual([...html.matchAll(/data-gallery-row="(\d+)"/g)].map(match=>match[1]),['1','2']);
    assert.equal((html.match(/data-gallery-original="true"/g)??[]).length,count);
    assert.match(html,/refresh-v2\/magnolia.webp/);
    assert.doesNotMatch(html,/eb-album-feature|eb-album-collage|eb-album-toggle/);
  }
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

test('new album florals retain a transparent centre and the door retains its clipping aspect ratio',async()=>{
  const sharp=runtime('sharp');
  const door=await sharp(path.join(source,'public/images/emerald-door.webp')).metadata();
  assert.equal(door.width/door.height,.75);assert.equal(door.hasAlpha,true);
  const {data,info}=await sharp(path.join(source,'public/images/album-botanical.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const centre=(Math.floor(info.height/2)*info.width+Math.floor(info.width/2))*info.channels;
  assert.equal(data[centre+3],0);
});

test('loop copies open the correct original photograph and a modal pauses the album',()=>{
  const opener={},calls=[];let state=0;
  const fakeReact={...React,useEffect(){},useRef:()=>({current:{querySelector:()=>opener}}),useState:()=>[[true,false,false][state++],()=>{}]};
  const Album=modules({react:fakeReact}).component('components/GalleryAlbum.tsx');
  const photos=Array.from({length:7},(_,index)=>({src:`/photos/${index}.webp`,alt:`Foto ${index}`}));
  const tree=Album({photos,locale:'id',isOpen:true,openPhoto:(...args)=>calls.push(args)});
  assert.equal(tree.props['data-running'],'false');
  const copy=find(tree,node=>node.type==='button'&&node.props['aria-hidden']===true);
  copy.props.onClick({currentTarget:{}});
  assert.deepEqual(calls,[[copy.props['data-photo-index'],opener]]);
  assert.equal(copy.props.tabIndex,-1);
});

test('story chapters use their own customer photos once, preserve wording and omit empty image frames',()=>{
  const Render=modules().component('components/RenderSection.tsx'),config=example();
  config.gallery=[];
  config.loveStory=[{chapter:'Pertemuan kami',year:'2021',description:'Cerita pribadi <script>aman</script>',image:'/our-first-meeting.webp'},{chapter:'Memilih selamanya',year:'2026',description:'Bersama keluarga',image:''}];
  const html=renderToStaticMarkup(React.createElement(Render,{id:'lovestory',config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}}));
  assert.equal((html.match(/src="\/our-first-meeting.webp"/g)??[]).length,1);
  assert.match(html,/Cerita pribadi &lt;script&gt;aman&lt;\/script&gt;/);
  assert.match(html,/Memilih selamanya/);assert.doesNotMatch(html,/src=""/);
});

test('hero and photo frames use local transparent artwork and the closing preserves editable copy with Rimba branding',()=>{
  const Render=modules().component('components/RenderSection.tsx'),config=example();
  const props={config,locale:'id',mode:'private',guest:'Keluarga Istimewa',submitResponse:async()=>{},navigate(){}};
  const cover=renderToStaticMarkup(React.createElement(Render,{...props,id:'cover'}));
  assert.match(cover,/refresh-v2\/magnolia.webp/);assert.match(renderToStaticMarkup(React.createElement(Render,{...props,id:"gallery"})),/refresh-v2\/magnolia.webp/);assert.match(cover,/Keluarga Istimewa/);
  assert.doesNotMatch(cover,/imperial-canopy.webp|imperial-frame.webp/,'heavy ornamental frames no longer cover the portrait');
  const closing=renderToStaticMarkup(React.createElement(Render,{...props,id:'closing'}));
  assert.doesNotMatch(closing,/Dibuat oleh|Created by/);assert.match(closing,/aria-label="Rimba Digital"/);assert.match(closing,/Rimba Digital/);
  assert.ok(closing.includes(config.closing.heading));assert.ok(closing.includes(config.closing.text));
});

test('the small floral accent keeps a transparent centre so it cannot cover the customer photo',async()=>{
  const sharp=runtime('sharp'),file=path.join(source,'public/images/emerald-corner.webp');
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const centre=(Math.floor(info.height/2)*info.width+Math.floor(info.width/2))*info.channels;
  assert.equal(data[centre+3],0);
});

test('Floral accents pause outside their reader, in a hidden tab, and under reduced motion, with complete cleanup',()=>{
  const makeNode=()=>({attributes:{},setAttribute(name,value){this.attributes[name]=value;},removeAttribute(name){delete this.attributes[name];}});
  const cover=makeNode(),closing=makeNode(),reader={};let intersection,preference,visibility,cleanup,disconnected=false,removed=0;
  const media={matches:false,addEventListener(name,fn){preference=fn;},removeEventListener(){removed++;}};
  const document={hidden:false,addEventListener(name,fn){if(name==='visibilitychange')visibility=fn;},removeEventListener(){removed++;}};
  class Observer{constructor(callback,options){intersection=callback;assert.equal(options.root,reader);}observe(){}disconnect(){disconnected=true;}}
  const {useFloralMotion}=modules({react:{...React,useEffect:fn=>{cleanup=fn();}}},{document,matchMedia:()=>media,IntersectionObserver:Observer}).load(path.join(source,'src/lib/useFloralMotion.ts'));
  useFloralMotion({current:{querySelector:selector=>selector==='.eb-scroll'?reader:null,querySelectorAll:()=>[cover,closing]}},true);
  assert.equal(cover.attributes['data-floral-running'],'false');
  intersection([{target:cover,isIntersecting:true}]);assert.equal(cover.attributes['data-floral-running'],'true');assert.equal(closing.attributes['data-floral-running'],'false');
  document.hidden=true;visibility();assert.equal(cover.attributes['data-floral-running'],'false');
  document.hidden=false;visibility();assert.equal(cover.attributes['data-floral-running'],'true');
  media.matches=true;preference();assert.equal(cover.attributes['data-floral-running'],'false');
  media.matches=false;preference();intersection([{target:cover,isIntersecting:false},{target:closing,isIntersecting:true}]);
  assert.equal(cover.attributes['data-floral-running'],'false');assert.equal(closing.attributes['data-floral-running'],'true');
  cleanup();assert.equal(disconnected,true);assert.equal(removed,3);assert.deepEqual(cover.attributes,{});assert.deepEqual(closing.attributes,{});
});

test('every permitted master section receives its own floral layer and the decoration control stays separate from music',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json')));
  const expected=visibleSections(manifest,config,'/our-film.webm');
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu',videoUrl:'/our-film.webm',submitResponse:async()=>{}}));
  const decorated=[...html.matchAll(/data-emerald-florals="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(decorated,expected);
  for(const id of ['greeting','lovestory','gallery','rsvp'])assert.ok(decorated.includes(id),id);
  assert.equal((html.match(/aria-label="Jeda animasi dekorasi"/g)??[]).length,1);
  assert.match(html,/eb-music/);
});

test('floral motion pauses behind a dialog and adjusts its speed to long sections',()=>{
  let intersection,changed,resized,cleanup,modal=false,paused=false,disconnected=0;
  const values={},flower={setAttribute(name,value){values[name]=value;},removeAttribute(name){delete values[name];},style:{setProperty(name,value){values[name]=value;},removeProperty(name){delete values[name];}}};
  const reader={},shell={getAttribute:()=>paused?'true':null,querySelector:selector=>selector==='.eb-scroll'?reader:modal?{}:null,querySelectorAll:selector=>{assert.match(selector,/data-emerald-florals/);return [flower];}};
  class Visibility{constructor(callback){intersection=callback;}observe(){}disconnect(){disconnected++;}}
  class Dialogs{constructor(callback){changed=callback;}observe(){}disconnect(){disconnected++;}}
  class Resize{constructor(callback){resized=callback;}observe(){}disconnect(){disconnected++;}}
  const {useFloralMotion}=modules({react:{...React,useEffect:fn=>{cleanup=fn();}}},{document:{hidden:false,addEventListener(){},removeEventListener(){}},matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),IntersectionObserver:Visibility,MutationObserver:Dialogs,ResizeObserver:Resize}).load(path.join(source,'src/lib/useFloralMotion.ts'));
  useFloralMotion({current:shell},true,'gallery,lovestory');
  intersection([{target:flower,isIntersecting:true}]);assert.equal(values['data-floral-running'],'true');
  modal=true;changed();assert.equal(values['data-floral-running'],'false');
  modal=false;changed();assert.equal(values['data-floral-running'],'true');
  resized([{target:flower,contentRect:{height:1600}}]);assert.equal(values['--eb-floral-duration'],'50.0s');
  paused=true;changed();assert.equal(values['data-floral-running'],'false');assert.equal(values['--eb-floral-duration'],'50.0s');
  paused=false;changed();assert.equal(values['data-floral-running'],'true');
  cleanup();assert.equal(disconnected,3);assert.deepEqual(values,{});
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
  assert.ok(html.includes('Garden Serenade'));assert.doesNotMatch(html,/eb-audio-card|ov-audio-card/);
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
  config.entitlements.customStyle=false;
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Render,{...props,id:'guestinfo'})),/Kendaraan keluarga|Penginapan pilihan/);
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Render,{...props,id:'rsvp'})),/2027-06-10/);
});

test('an olive, pale or user-selected accent retains readable ink and fragments stay namespaced',()=>{
  assert.equal(accentInk('#8B1619'),'#FFFFFF');assert.equal(accentInk('#FFFFFF'),'#000000');assert.equal(accentInk('#000000'),'#FFFFFF');
  assert.equal(accentInk('url(javascript:alert(1))'),'#FFFFFF');
  assert.equal(sectionFromHash('#eb-rsvp',['rsvp'],'eb'),'rsvp');assert.equal(sectionFromHash('#iv-rsvp',['rsvp'],'eb'),null);assert.equal(sectionFromHash('#eb-rsvp',['rsvp'],'[x]'),null);
});

test('ceremony and reception each navigate to their own edited venue without a repeated location section',()=>{
  const config=example(),Render=modules().component('components/RenderSection.tsx');
  config.events.akad.mapsUrl='https://www.google.com/maps/?q=akad-test';config.events.resepsi.mapsUrl='https://www.google.com/maps/?q=resepsi-test';
  for(const id of ['akad','resepsi']){
    const html=renderToStaticMarkup(React.createElement(Render,{id,config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}}));
    assert.ok(html.includes(config.events[id].mapsUrl));assert.doesNotMatch(html,/#eb-location/);assert.match(html,/noopener noreferrer/);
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

test('sharing links use the real invitation address and stay unavailable in the private editor',async()=>{
  const config=example();config.shareUrl='https://rimba.example/u/meilin-adrian';config.shareMessage='Mari rayakan hari kami & keluarga tercinta.';
  const Closing=modules().component('components/sections/ClosingSection.tsx');
  const html=renderToStaticMarkup(React.createElement(Closing,{config,locale:'id',mode:'public'}));
  const href=/href="(https:\/\/wa\.me\/[^\"]+)"/.exec(html)?.[1];assert.ok(href);
  assert.ok(new URL(href).searchParams.get('text').includes(config.shareUrl));
  assert.ok(new URL(href).searchParams.get('text').startsWith(config.shareMessage));
  config.entitlements.customStyle=false;
  const basicHtml=renderToStaticMarkup(React.createElement(Closing,{config,locale:'id',mode:'public'}));
  const basicHref=/href="(https:\/\/wa\.me\/[^\"]+)"/.exec(basicHtml)?.[1];
  assert.equal(new URL(basicHref).searchParams.get('text').includes(config.shareMessage),false);
  config.entitlements.customStyle=true;
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Closing,{config,locale:'id',mode:'private'})),/href="https:\/\/wa.me/);
  const changes=[],copied=[];
  const fakeReact={...React,useState:initial=>[initial,value=>changes.push(value)]};
  const Interactive=modules({react:fakeReact},{navigator:{clipboard:{writeText:async value=>copied.push(value)}}}).component('components/sections/ClosingSection.tsx');
  const tree=Interactive({config,locale:'id',mode:'public'}),copy=find(tree,node=>node.type==='button'&&node.props.children==='Salin tautan');
  await copy.props.onClick();assert.deepEqual(copied,[config.shareUrl]);assert.ok(changes.some(value=>value.includes('disalin')));
});

test('RSVP attendance choices remain real labeled radio inputs without collecting unsupported email or meal data',()=>{
  const RSVP=modules().component('components/sections/RSVPSection.tsx');
  const html=renderToStaticMarkup(React.createElement(RSVP,{locale:'id',mode:'catalog',guest:'Tamu',submitResponse:async()=>{}}));
  assert.equal((html.match(/type="radio"/g)??[]).length,2);assert.match(html,/name="attendance"/);
  assert.doesNotMatch(html,/name="(?:email|meal|diet|seat_quota)"/);
});

