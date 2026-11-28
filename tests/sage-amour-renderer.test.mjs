import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { accentInk, appearanceVariables, calendarUrl, visibleSections, readingProgress, activeSection, sectionFromHash, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/elegant/sage-amour-scroll/src/lib/presentation.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/elegant/sage-amour-scroll');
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

test('closing keeps the customer message and adds accessible Twilight-style Rimba branding in ID and EN',()=>{
  const Closing=modules().component('components/sections/ClosingSection.tsx'),config=example();
  config.closing.text='Ucapan keluarga kami <script>hormat</script>';
  for(const locale of ['id','en']){
    const html=renderToStaticMarkup(React.createElement(Closing,{config,locale,mode:'private'}));
    assert.match(html,/<footer class="elegant-brand-footer"/);
    assert.doesNotMatch(html,/Dibuat oleh|Created by/);assert.match(html,/aria-label="Rimba Digital"/);
    assert.match(html,/Ucapan keluarga kami &lt;script&gt;hormat&lt;\/script&gt;/);
    assert.match(html,/<(?:img|span)\b[^>]*(?:alt|aria-label)="Rimba Digital"/);
    assert.match(html,/icon.png/);
    assert.ok(html.endsWith('</footer>'),'branding follows the complete closing message instead of overlaying it');
  }
  assert.deepEqual(fs.readFileSync(path.join(source,'public/icon.png')),fs.readFileSync(path.resolve('resources/invitations/themes/elegant/twilight-castle/public/icon.png')));
});

test('dress guidance retains custom text, validates colors and announces the exact selected swatch',()=>{
  const config=example();
  config.dressCode={theme:'Garden <sore>',description:'Busana keluarga yang nyaman.',avoid:['Putih pengantin'],colors:[{hex:'#C4CCB8',name:'Sage muda'},{hex:'#C4CCB8',name:'Hijau pilihan keluarga'},{hex:'url(https://unsafe.test/x)',name:'Tidak valid'}]};
  let selection='';
  const fakeReact={...React,useState:()=>[selection,value=>{selection=value;}]};
  const Dress=modules({react:fakeReact}).component('components/sections/DressCodeSection.tsx');
  let tree=Dress({config,locale:'id'}),buttons=React.Children.toArray(find(tree,node=>node.props?.role==='group').props.children);
  assert.equal(buttons.length,2);
  assert.equal(buttons[0].props['aria-pressed'],false);buttons[1].props.onClick();
  tree=Dress({config,locale:'id'});buttons=React.Children.toArray(find(tree,node=>node.props?.role==='group').props.children);
  assert.equal(buttons[0].props['aria-pressed'],false);assert.equal(buttons[1].props['aria-pressed'],true);
  assert.match(renderToStaticMarkup(find(tree,node=>node.props?.role==='status')),/Hijau pilihan keluarga/);
  const html=renderToStaticMarkup(React.createElement(modules().component('components/sections/DressCodeSection.tsx'),{config,locale:'en'}));
  assert.match(html,/Garden &lt;sore&gt;/);assert.match(html,/Busana keluarga yang nyaman/);assert.match(html,/Putih pengantin/);assert.match(html,/Please avoid/);assert.doesNotMatch(html,/unsafe\.test|Tidak valid/);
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
  assert.equal(sectionFromHash('#sg-rsvp',['cover','rsvp'],'sg'),'rsvp');assert.equal(sectionFromHash('#sg-<script>',['cover','rsvp'],'sg'),null);assert.equal(sectionFromHash('#sg-admin',['cover','rsvp'],'sg'),null);
});

test('free-text itinerary preserves customer wording and recognizes optional times without inventing events',()=>{
  assert.deepEqual(agendaItems({akad:[{time:'',title:'09.00 Akad\nDoa keluarga'}],resepsi:[{time:'18:00',title:'Jamuan'}]}),[{time:'09.00',title:'Akad'},{time:'',title:'Doa keluarga'},{time:'18:00',title:'Jamuan'}]);
});

test('the complete master is a continuous page with accessible section anchors and no slideshow controls',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu Tercinta',videoUrl:'/film.webm',submitResponse:async()=>{}}));
  for(const text of ['data-sg-scroll','id="sg-cover"','id="sg-greeting"','id="sg-rsvp"','Tamu Tercinta','sg-floating-controls'])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/class="sg-header"|sg-menu-button|<nav\b/,'the master has no obstructing navbar');
  assert.match(html,/class="sg-music"/,'music remains available without the navbar');
  assert.doesNotMatch(html,/rimba-slideshow|master-navigation|inert=|data-slide-id=/);
  assert.doesNotMatch(html,/data-sg-state="pending"/,'SSR and unsupported observers keep content visible');
});

test('scroll opening navigates within the reader, preserves guest query and requests audio only in the click gesture',()=>{
  for(const reduced of [false,true]){
    let control,ref=0;const effects=[],actions=[];
    const target={scrollIntoView:options=>actions.push(['scroll',options.behavior]),focus:options=>actions.push(['focus',options.preventScroll])};
    const pane={querySelector:selector=>selector==='#sg-greeting'?target:null};
    const fakeReact={...React,useRef:initial=>({current:ref++===0?pane:initial}),useState:initial=>[initial,()=>{}],useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
    const Scroll=modules({react:fakeReact},{matchMedia:()=>({matches:reduced}),document:{dispatchEvent:event=>actions.push(['event',event.type])},CustomEvent:class{constructor(type){this.type=type;}},location:{pathname:'/renderers/sage-amour-scroll',search:'?to=Tamu',hash:''},history:{replaceState:(_state,_title,url)=>actions.push(['hash',url])}}).component('components/ScrollExperience.tsx');
    Scroll({prefix:"sg",sections:[{id:'cover',title:'Cover'},{id:'greeting',title:'Welcome'}],renderSection:()=>null,renderHeader:value=>{control=value;return null;}});
    control.navigate('greeting',true);assert.deepEqual(actions[0],['event','invitation-open']);assert.deepEqual(actions[1],['scroll',reduced?'instant':'smooth']);assert.ok(actions.at(-1)[1].endsWith('?to=Tamu#sg-greeting'));
    const count=actions.length;control.navigate('unknown');assert.equal(actions.length,count);
  }
});

test('Sage motion includes the cover image, invitation and footer, and clears them when reduced motion changes',()=>{
  const effects=[],observed=[],listeners=new Map();let changed,intersect;
  class Element{attributes={};style={setProperty(){},removeProperty(){}};constructor(className){this.className=className;}setAttribute(key,value){this.attributes[key]=value;}removeAttribute(key){delete this.attributes[key];}getBoundingClientRect(){return{top:1200};}}
  const extras=[new Element('sg-cover-image'),new Element('sg-cover-invitation'),new Element('elegant-brand-footer')];
  const selector='.sg-cover-image,.sg-cover-invitation,.elegant-brand-footer';
  const pane={getBoundingClientRect:()=>({bottom:844})},shell={querySelector:()=>pane,querySelectorAll:value=>value===selector?extras:[]};
  const media={matches:false,addEventListener:(_name,callback)=>{changed=callback;},removeEventListener(){}};
  const fakeReact={...React,useRef:()=>({current:shell}),useEffect:fn=>effects.push(fn)};
  const {load}=modules({react:fakeReact},{document:{documentElement:{dataset:{rimbaOpening:'open'}},hidden:false,addEventListener:(name,callback)=>listeners.set(name,callback),removeEventListener:name=>listeners.delete(name)},HTMLElement:Element,matchMedia:()=>media,IntersectionObserver:class{constructor(callback){intersect=callback;}observe(target){observed.push(target);}unobserve(){}disconnect(){}}});
  load(path.join(root,'resources/invitations/_shared/lib/useElegantSectionMotion.ts')).useElegantSectionMotion(true,'cover,closing','sg',selector);
  const cleanup=effects[0]();assert.equal(observed.length,3);
  assert.equal(extras[0].attributes['data-elegant-motion'],'photo');
  assert.ok(extras.every(target=>target.attributes['data-elegant-state']==='pending'));
  intersect([{target:extras[2],isIntersecting:true}]);assert.equal(extras[2].attributes['data-elegant-state'],'shown');
  assert.ok(listeners.has('invitation-open'),'opening the envelope starts the visible cover motion');
  listeners.get('invitation-open')();assert.equal(observed.length,5);assert.equal(observed.filter(target=>target===extras[2]).length,1,'Opening must not reobserve the completed footer entrance');
  media.matches=true;changed();assert.ok(extras.every(target=>target.attributes['data-elegant-state']===undefined));
  cleanup();assert.ok(extras.every(target=>target.attributes['data-elegant-motion']===undefined));assert.equal(listeners.size,0);
});

test('reveal setup keeps long sections visible on entry and immediately clears hidden states for reduced motion',()=>{
  let ref=0,observerCallback,options,change;const effects=[];
  const node={attributes:{},removeAttribute(name){delete this.attributes[name];},setAttribute(name,value){this.attributes[name]=value;},getBoundingClientRect:()=>({top:1200})};
  const pane={querySelectorAll:()=>[node],getBoundingClientRect:()=>({bottom:844})};
  const media={matches:false,addEventListener:(_type,fn)=>{change=fn;},removeEventListener(){}};
  const fakeReact={...React,useRef:initial=>({current:ref++===0?pane:initial}),useState:initial=>[initial,()=>{}],useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
  const Scroll=modules({react:fakeReact},{matchMedia:()=>media,IntersectionObserver:class{constructor(callback,config){observerCallback=callback;options=config;}observe(){}unobserve(){}disconnect(){}}}).component('components/ScrollExperience.tsx');
  Scroll({prefix:"sg",sections:[{id:'gallery',title:'Gallery'}],renderSection:()=>null,renderHeader:()=>null});
  const cleanup=effects[1]();assert.equal(options.threshold,0);assert.equal(node.attributes['data-sg-state'],'pending');
  observerCallback([{target:node,isIntersecting:true,intersectionRatio:.001}]);assert.equal(node.attributes['data-sg-state'],'shown');
  media.matches=true;change();assert.equal(node.attributes['data-sg-state'],undefined);cleanup();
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

test('gallery follows the two-row wireframe without repeating photos or changing lightbox indexes',()=>{
  const Gallery=modules().component('components/sections/GallerySection.tsx');
  const photos=Array.from({length:10},(_,index)=>({src:'/photos/'+index,alt:'Photo '+index}));
  const html=renderToStaticMarkup(React.createElement(Gallery,{photos,locale:'en'}));
  assert.equal((html.match(/data-elegant-row=/g)??[]).length,2);
  assert.equal((html.match(/data-elegant-photo=/g)??[]).length,10);
  assert.match(html,/data-wide="false"[^>]*data-photo="0"/);
  assert.match(html,/data-wide="true"[^>]*data-photo="1"/);
  assert.match(html,/data-wide="true"[^>]*data-photo="5"/);
  assert.equal((html.match(/src="\/photos\/9"/g)??[]).length,1);
});

test('full gallery renders every authorized photo while modal gestures change the image independently',()=>{
  const photos=Array.from({length:35},(_,i)=>({src:'/photos/'+i,alt:'Photo '+i}));
  const Gallery=modules().component('components/sections/GallerySection.tsx');
  const html=renderToStaticMarkup(React.createElement(Gallery,{photos,locale:'en'}));
  assert.equal((html.match(/class="sg-gallery-photo"/g)??[]).length,35);assert.ok(html.includes('/photos/34'));
  const changes=[],fakeReact={...React,useEffect(){},useRef:initial=>({current:initial}),useState:()=>[0,value=>changes.push(value)]};
  const Interactive=modules({react:fakeReact}).component('components/sections/GallerySection.tsx'),wrapper=Interactive({photos,locale:'en'}),gallery=find(wrapper,node=>typeof node.type==='function'&&node.props?.prefix),tree=gallery.type(gallery.props),image=find(tree,node=>node.props?.className==='sg-lightbox-image');
  image.props.onPointerDown({pointerType:'touch',isPrimary:true,clientX:150,clientY:20});image.props.onPointerUp({clientX:40,clientY:25});assert.deepEqual(changes,[1]);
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
  assert.ok(html.includes('Sage Letter'));assert.doesNotMatch(html,/sg-audio-card|ov-audio-card/);
});

test('empty customer music and photos never load a demo recording or a demo couple',()=>{
  const config=example();config.music={src:'',file:''};config.gallery=[];
  const html=renderToStaticMarkup(React.createElement(modules().component('components/MasterInvitation.tsx'),{config,mode:'private',guest:'Tamu',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/<audio\b|demo-couple|demo-walk|green-hour|src=""/);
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
  assert.equal(accentInk('#3E4E35'),'#FFFFFF');assert.equal(accentInk('#FFFFFF'),'#000000');assert.equal(accentInk('#000000'),'#FFFFFF');
  assert.equal(accentInk('url(javascript:alert(1))'),'#FFFFFF');
  assert.equal(sectionFromHash('#sg-rsvp',['rsvp'],'sg'),'rsvp');assert.equal(sectionFromHash('#iv-rsvp',['rsvp'],'sg'),null);assert.equal(sectionFromHash('#sg-rsvp',['rsvp'],'[x]'),null);
});

test('ceremony and reception each navigate to their own edited venue without a repeated location section',()=>{
  const config=example(),Render=modules().component('components/RenderSection.tsx');
  config.events.akad.mapsUrl='https://www.google.com/maps/?q=akad-test';config.events.resepsi.mapsUrl='https://www.google.com/maps/?q=resepsi-test';
  for(const id of ['akad','resepsi']){
    const html=renderToStaticMarkup(React.createElement(Render,{id,config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}}));
    assert.ok(html.includes(config.events[id].mapsUrl));assert.doesNotMatch(html,/#sg-location/);assert.match(html,/noopener noreferrer/);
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

