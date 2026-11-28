import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { accentInk, appearanceVariables, calendarUrl, visibleSections, readingProgress, activeSection, sectionFromHash, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/adat/lentera-xi-scroll/src/lib/presentation.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/adat/lentera-xi-scroll');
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

test('the ceremonial programme preserves customer grouping, free text, untimed entries and family notes',()=>{
  const Rundown=modules().component('components/sections/RundownSection.tsx'),config=example();
  config.events.akad.title='Tea <family>';config.events.resepsi.title='Jamuan kami';
  config.rundown={akad:[{time:'',title:'09.00 Salam keluarga\nDoa bersama'}],resepsi:[{time:'18:30',title:'Makan malam pribadi'}]};
  config.turutMengundang=[{name:'Keluarga <tercinta>',note:'Kota kami'}];
  const html=renderToStaticMarkup(React.createElement(Rundown,{config,locale:'id'}));
  assert.equal([...html.matchAll(/class="lx-programme-group"/g)].length,2);assert.match(html,/Tea &lt;family&gt;/);assert.match(html,/Jamuan kami/);assert.match(html,/09.00/);assert.match(html,/data-with-time="false"/);assert.match(html,/Salam keluarga/);assert.match(html,/Doa bersama/);assert.match(html,/18:30/);assert.match(html,/Makan malam pribadi/);assert.match(html,/Keluarga &lt;tercinta&gt;/);assert.match(html,/Kota kami/);assert.doesNotMatch(html,/Penutup perayaan/);
});

test('empty programmes do not invent events and family-only content remains available in either language',()=>{
  const Rundown=modules().component('components/sections/RundownSection.tsx'),config=example();config.rundown={akad:[],resepsi:[]};config.turutMengundang=[];
  assert.equal(renderToStaticMarkup(React.createElement(Rundown,{config,locale:'en'})),'');
  config.turutMengundang=[{name:'Our family',note:'A real note'}];const html=renderToStaticMarkup(React.createElement(Rundown,{config,locale:'en'}));assert.match(html,/Our family/);assert.match(html,/Together with our families/);assert.doesNotMatch(html,/<ol|lx-programme-group/);
});

test('silk swatches retain safe customer colors and announce a real selection',()=>{
  let selected='';const fake={...React,useState:()=>[selected,value=>{selected=value}]};
  const Dress=modules({react:fake}).component('components/sections/DressCodeSection.tsx'),config=example();
  config.dressCode.theme='Jade <formal>';config.dressCode.colors=[{hex:'#317455',name:'Jade pilihan'},{hex:'red;display:none',name:'Unsafe'}];config.dressCode.avoid=['Putih polos',''];
  let tree=Dress({config,locale:'id'}),button=find(tree,node=>node.type==='button');assert.equal(button.props['aria-pressed'],false);button.props.onClick();tree=Dress({config,locale:'id'});assert.equal(find(tree,node=>node.type==='button').props['aria-pressed'],true);
  const html=renderToStaticMarkup(tree);assert.match(html,/Jade &lt;formal&gt;/);assert.match(html,/#317455/);assert.match(html,/Warna dipilih: Jade pilihan/);assert.match(html,/Putih polos/);assert.doesNotMatch(html,/Unsafe|red;display:none/);
  const english=renderToStaticMarkup(Dress({config,locale:'en'}));assert.match(english,/Selected color: Jade pilihan/);
});

test('empty attire hides the optional section without adding a demo palette',()=>{
  const Dress=modules().component('components/sections/DressCodeSection.tsx'),config=example();config.dressCode={theme:'',description:'',colors:[],avoid:[]};
  assert.equal(renderToStaticMarkup(React.createElement(Dress,{config,locale:'id'})),'');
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
  assert.equal(sectionFromHash('#lx-rsvp',['cover','rsvp'],'lx'),'rsvp');assert.equal(sectionFromHash('#lx-<script>',['cover','rsvp'],'lx'),null);assert.equal(sectionFromHash('#lx-admin',['cover','rsvp'],'lx'),null);
});

test('free-text itinerary preserves customer wording and recognizes optional times without inventing events',()=>{
  assert.deepEqual(agendaItems({akad:[{time:'',title:'09.00 Akad\nDoa keluarga'}],resepsi:[{time:'18:00',title:'Jamuan'}]}),[{time:'09.00',title:'Akad'},{time:'',title:'Doa keluarga'},{time:'18:00',title:'Jamuan'}]);
});

test('the complete master is a continuous page with accessible section anchors and no slideshow controls',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu Tercinta',videoUrl:'/film.webm',submitResponse:async()=>{}}));
  for(const text of ['data-lx-scroll','id="lx-cover"','id="lx-greeting"','id="lx-rsvp"','Tamu Tercinta','lx-floating-controls'])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/class="lx-header"|lx-menu-button|<nav\b/);
  assert.match(html,/class="lx-music"/);
  assert.doesNotMatch(html,/rimba-slideshow|master-navigation|inert=|data-slide-id=/);
  assert.doesNotMatch(html,/data-lx-state="pending"/,'SSR and unsupported observers keep content visible');
});

test('scroll opening navigates within the reader, preserves guest query and requests audio only in the click gesture',()=>{
  for(const reduced of [false,true]){
    let control,ref=0;const effects=[],actions=[];
    const target={scrollIntoView:options=>actions.push(['scroll',options.behavior]),focus:options=>actions.push(['focus',options.preventScroll])};
    const pane={querySelector:selector=>selector==='#lx-greeting'?target:null};
    const fakeReact={...React,useRef:initial=>({current:ref++===0?pane:initial}),useState:initial=>[initial,()=>{}],useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
    const Scroll=modules({react:fakeReact},{matchMedia:()=>({matches:reduced}),document:{dispatchEvent:event=>actions.push(['event',event.type])},CustomEvent:class{constructor(type){this.type=type;}},location:{pathname:'/renderers/lentera-xi-scroll',search:'?to=Tamu',hash:''},history:{replaceState:(_state,_title,url)=>actions.push(['hash',url])}}).component('components/ScrollExperience.tsx');
    Scroll({prefix:"lx",sections:[{id:'cover',title:'Cover'},{id:'greeting',title:'Welcome'}],renderSection:()=>null,renderHeader:value=>{control=value;return null;}});
    control.navigate('greeting',true);assert.deepEqual(actions[0],['event','invitation-open']);assert.deepEqual(actions[1],['scroll',reduced?'instant':'smooth']);assert.ok(actions.at(-1)[1].endsWith('?to=Tamu#lx-greeting'));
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
  Scroll({prefix:"lx",sections:[{id:'gallery',title:'Gallery'}],renderSection:()=>null,renderHeader:()=>null});
  const cleanup=effects[1]();assert.equal(options.threshold,0);assert.equal(node.attributes['data-lx-state'],'pending');
  observerCallback([{target:node,isIntersecting:true,intersectionRatio:.001}]);assert.equal(node.attributes['data-lx-state'],'shown');
  media.matches=true;change();assert.equal(node.attributes['data-lx-state'],undefined);cleanup();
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
  const Interactive=modules({react:fakeReact}).component('components/sections/GallerySection.tsx'),wrapper=Interactive({photos,locale:'en'}),gallery=find(wrapper,node=>typeof node.type==='function'&&node.props?.prefix),tree=gallery.type(gallery.props),image=find(tree,node=>node.props?.className==='lx-lightbox-image');
  image.props.onPointerDown({pointerType:'touch',isPrimary:true,clientX:150,clientY:20});image.props.onPointerUp({clientX:40,clientY:25});assert.deepEqual(changes,[1]);
});

test('the wireframe album preserves a single photograph and keeps empty or unsafe media out of its rows',()=>{
  const Gallery=modules().component('components/sections/GallerySection.tsx');
  const empty=renderToStaticMarkup(React.createElement(Gallery,{photos:[],locale:'id'}));
  assert.doesNotMatch(empty,/lx-album-rail|src=""/);
  const single=renderToStaticMarkup(React.createElement(Gallery,{photos:[{src:'/one.webp',alt:'Satu kenangan'},{src:'javascript:alert(1)',alt:'Tidak aman'}],locale:'id'}));
  assert.equal((single.match(/data-gallery-original="true"/g)??[]).length,1);
  assert.match(single,/data-photo-count="1"/);
  assert.doesNotMatch(single,/data-gallery-row=|javascript:|lx-album-toggle/);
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
  assert.match(cover,/plum-lantern-header-v2.webp/);assert.match(cover,/plum-photo-corner-v2.webp/);assert.match(cover,/Keluarga Istimewa/);
  assert.doesNotMatch(cover,/xi-moon-gate-v2.webp|xi-silk-lantern-v2.webp|lx-moon-portrait/,'the new opening artwork does not replace the original invitation hero');
  assert.doesNotMatch(cover,/imperial-canopy.webp|imperial-frame.webp/,'heavy ornamental frames no longer cover the portrait');
  const closing=renderToStaticMarkup(React.createElement(Render,{...props,id:'closing'}));
  assert.doesNotMatch(closing,/Dibuat oleh|Created by/);assert.match(closing,/aria-label="Rimba Digital"/);assert.match(closing,/Rimba Digital/);
  assert.ok(closing.includes(config.closing.heading));assert.ok(closing.includes(config.closing.text));
});

test('the small floral accent keeps a transparent centre so it cannot cover the customer photo',async()=>{
  const sharp=runtime('sharp'),file=path.join(source,'public/images/plum-photo-corner-v2.webp');
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const centre=(Math.floor(info.height/2)*info.width+Math.floor(info.width/2))*info.channels;
  assert.equal(data[centre+3],0);
});

test('Chinese accents pause outside their reader, in a hidden tab, and under reduced motion, with complete cleanup',()=>{
  const makeNode=()=>({attributes:{},setAttribute(name,value){this.attributes[name]=value;},removeAttribute(name){delete this.attributes[name];}});
  const cover=makeNode(),closing=makeNode(),reader={};let intersection,preference,visibility,cleanup,disconnected=false,removed=0;
  const media={matches:false,addEventListener(name,fn){preference=fn;},removeEventListener(){removed++;}};
  const document={hidden:false,addEventListener(name,fn){visibility=fn;},removeEventListener(){removed++;}};
  class Observer{constructor(callback,options){intersection=callback;assert.equal(options.root,reader);}observe(){}disconnect(){disconnected=true;}}
  const {useChineseMotion}=modules({react:{...React,useEffect:fn=>{cleanup=fn();}}},{document,matchMedia:()=>media,IntersectionObserver:Observer}).load(path.join(source,'src/lib/useChineseMotion.ts'));
  useChineseMotion({current:{querySelector:selector=>selector==='.lx-scroll'?reader:null,querySelectorAll:()=>[cover,closing]}},true);
  assert.equal(cover.attributes['data-chinese-running'],'false');
  intersection([{target:cover,isIntersecting:true}]);assert.equal(cover.attributes['data-chinese-running'],'true');assert.equal(closing.attributes['data-chinese-running'],'false');
  document.hidden=true;visibility();assert.equal(cover.attributes['data-chinese-running'],'false');
  document.hidden=false;visibility();assert.equal(cover.attributes['data-chinese-running'],'true');
  media.matches=true;preference();assert.equal(cover.attributes['data-chinese-running'],'false');
  media.matches=false;preference();intersection([{target:cover,isIntersecting:false},{target:closing,isIntersecting:true}]);
  assert.equal(cover.attributes['data-chinese-running'],'false');assert.equal(closing.attributes['data-chinese-running'],'true');
  cleanup();assert.equal(disconnected,true);assert.equal(removed,2);assert.deepEqual(cover.attributes,{});assert.deepEqual(closing.attributes,{});
});

test('every permitted master section receives its own floral layer and the decoration control stays separate from music',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json')));
  const expected=visibleSections(manifest,config,'/our-film.webm');
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu',videoUrl:'/our-film.webm',submitResponse:async()=>{}}));
  const decorated=[...html.matchAll(/data-chinese-florals="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(decorated,expected);
  for(const id of ['greeting','lovestory','gallery','rsvp'])assert.ok(decorated.includes(id),id);
  assert.equal((html.match(/aria-label="Jeda animasi dekorasi"/g)??[]).length,1);
  assert.match(html,/lx-music/);
});

test('floral motion pauses behind a dialog and adjusts its speed to long sections',()=>{
  let intersection,changed,resized,cleanup,modal=false,paused=false,disconnected=0;
  const values={},flower={setAttribute(name,value){values[name]=value;},removeAttribute(name){delete values[name];},style:{setProperty(name,value){values[name]=value;},removeProperty(name){delete values[name];}}};
  const reader={},shell={getAttribute:()=>paused?'true':null,querySelector:selector=>selector==='.lx-scroll'?reader:modal?{}:null,querySelectorAll:selector=>{assert.match(selector,/data-chinese-florals/);return [flower];}};
  class Visibility{constructor(callback){intersection=callback;}observe(){}disconnect(){disconnected++;}}
  class Dialogs{constructor(callback){changed=callback;}observe(){}disconnect(){disconnected++;}}
  class Resize{constructor(callback){resized=callback;}observe(){}disconnect(){disconnected++;}}
  const {useChineseMotion}=modules({react:{...React,useEffect:fn=>{cleanup=fn();}}},{document:{hidden:false,addEventListener(){},removeEventListener(){}},matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),IntersectionObserver:Visibility,MutationObserver:Dialogs,ResizeObserver:Resize}).load(path.join(source,'src/lib/useChineseMotion.ts'));
  useChineseMotion({current:shell},true,'gallery,lovestory');
  intersection([{target:flower,isIntersecting:true}]);assert.equal(values['data-chinese-running'],'true');
  modal=true;changed();assert.equal(values['data-chinese-running'],'false');
  modal=false;changed();assert.equal(values['data-chinese-running'],'true');
  resized([{target:flower,contentRect:{height:1600}}]);assert.equal(values['--lx-floral-duration'],'50.0s');
  paused=true;changed();assert.equal(values['data-chinese-running'],'false');assert.equal(values['--lx-floral-duration'],'50.0s');
  paused=false;changed();assert.equal(values['data-chinese-running'],'true');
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
  assert.ok(html.includes('Lantern Serenade'));assert.doesNotMatch(html,/lx-audio-card|ov-audio-card/);
});

test('empty customer music and photos never load a demo recording or a demo couple',()=>{
  const config=example();config.music={src:'',file:''};config.gallery=[];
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
  assert.equal(sectionFromHash('#lx-rsvp',['rsvp'],'lx'),'rsvp');assert.equal(sectionFromHash('#iv-rsvp',['rsvp'],'lx'),null);assert.equal(sectionFromHash('#lx-rsvp',['rsvp'],'[x]'),null);
});

test('ceremony and reception each navigate to their own edited venue without a repeated location section',()=>{
  const config=example(),Render=modules().component('components/RenderSection.tsx');
  config.events.akad.mapsUrl='https://www.google.com/maps/?q=akad-test';config.events.resepsi.mapsUrl='https://www.google.com/maps/?q=resepsi-test';
  for(const id of ['akad','resepsi']){
    const html=renderToStaticMarkup(React.createElement(Render,{id,config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}}));
    assert.ok(html.includes(config.events[id].mapsUrl));assert.doesNotMatch(html,/#lx-location/);assert.match(html,/noopener noreferrer/);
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

