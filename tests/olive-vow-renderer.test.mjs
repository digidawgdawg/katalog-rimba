import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { accentInk, appearanceVariables, calendarUrl, visibleSections, readingProgress, activeSection, sectionFromHash, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/elegant/olive-vow-scroll/src/lib/presentation.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/elegant/olive-vow-scroll');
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

test('closing keeps the customer message and uses the Linen Vow silhouette logo in ID and EN',()=>{
  const Closing=modules().component('components/sections/ClosingSection.tsx'),config=example();
  config.closing.text='Ucapan keluarga kami <script>hormat</script>';
  for(const locale of ['id','en']){
    const html=renderToStaticMarkup(React.createElement(Closing,{config,locale,mode:'private'}));
    assert.match(html,/<footer class="ov-brand-footer"/);
    assert.doesNotMatch(html,/Dibuat oleh|Created by/);assert.match(html,/aria-label="Rimba Digital"/);
    assert.match(html,/Ucapan keluarga kami &lt;script&gt;hormat&lt;\/script&gt;/);
    assert.match(html,/<(?:img|span)\b[^>]*(?:alt|aria-label)="Rimba Digital"/);
    assert.match(html,/icon.png/);
    const Logo=modules().load(path.resolve('resources/invitations/_shared/components/RimbaLogo.tsx')).default;
    const footer=html.match(/<footer\b[^>]*aria-label="Rimba Digital"[^>]*>(.*?)<\/footer>/s)?.[1];
    assert.equal(footer,renderToStaticMarkup(React.createElement(Logo)));
    assert.ok(html.indexOf('<footer')>html.indexOf('Ucapan keluarga kami'),'branding follows the complete closing message');
  }
  assert.deepEqual(fs.readFileSync(path.join(source,'public/icon.png')),fs.readFileSync(path.resolve('resources/invitations/themes/minimalist/linen-vow-scroll/public/icon.png')));
});

test('dresscode keeps every named colour and localized instruction without CSS URL requests',()=>{
  const Dress=modules().component('components/sections/DressCodeSection.tsx'),config=example();
  config.dressCode={theme:'Olive <keluarga>',description:'Busana & cerita Anda.',colors:Array.from({length:9},(_,i)=>({name:'Warna '+i,hex:i===8?'url(https://tracker.invalid/pixel)':'#abc'})),avoid:['Neon <terang>','Motif ramai']};
  for(const locale of ['id','en']){
    const html=renderToStaticMarkup(React.createElement(Dress,{config,locale}));
    assert.match(html,/Olive &lt;keluarga&gt;/);assert.match(html,/Busana &amp; cerita Anda/);
    for(const color of config.dressCode.colors)assert.ok(html.includes(color.name));
    assert.match(html,/Neon &lt;terang&gt;/);assert.match(html,locale==='en'?/Please avoid/:/Mohon hindari/);
    assert.match(html,locale==='en'?/Color unavailable/:/Warna belum tersedia/);
    assert.doesNotMatch(html,/tracker\.invalid|>\s*#abc\s*<|data-ol-state="pending"/);
  }
});

test('empty dresscode panels are omitted while valid colors remain selectable',()=>{
  const config=example(),Dress=modules().component('components/sections/DressCodeSection.tsx');
  config.dressCode={theme:' ',description:' ',colors:[{name:' ',hex:''}],avoid:[' ','']};
  const html=renderToStaticMarkup(React.createElement(Dress,{config,locale:'en'}));
  assert.match(html,/>Dress code<\/h2>/);assert.doesNotMatch(html,/class="ov-swatches"|class="ov-dresscode-avoid"|class="ov-dresscode-description"/);
  const selected=[],Interactive=modules({react:{...React,useState:()=>['',value=>selected.push(value)]}}).component('components/sections/DressCodeSection.tsx'),original=example();
  find(Interactive({config:original,locale:'en'}),node=>node.type==='button'&&node.props['aria-pressed']===false).props.onClick();
  assert.deepEqual(selected,[original.dressCode.colors[0].hex]);
});

test('the fabric CSS paints the same custom colour property supplied by the customer swatch',()=>{
  const Dress=modules({react:{...React,useState:()=>['',()=>{}]}}).component('components/sections/DressCodeSection.tsx');
  const fabric=find(Dress({config:example(),locale:'id'}),node=>node.props?.className==='ov-swatch-fabric');
  const property=Object.keys(fabric.props.style).find(key=>key.startsWith('--'));
  const css=runtime('postcss').parse(fs.readFileSync(path.join(source,'src/app/globals.css'),'utf8'));
  let background;css.walkRules(rule=>{if(rule.selector==='.ov-swatches .ov-swatch-fabric')rule.walkDecls('background-color',declaration=>{background=declaration.value;});});
  assert.ok(property);assert.equal(fabric.props.style[property],example().dressCode.colors[0].hex);
  assert.ok(background?.includes('var('+property+','),'The cloth sample must use the supplied colour instead of its neutral fallback');
});

test('all sections have visual entrances while forms, media and the logo remain outside them',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu',videoUrl:'/film.mp4',submitResponse:async()=>{}}));
  const sections=[...html.matchAll(/<section\b[^>]*id="ov-[^"]+"[^>]*>/g)];assert.ok(sections.length>=10);
  sections.forEach((section,index)=>assert.match(html.slice(section.index,sections[index+1]?.index??html.length),/data-ol-reveal=/));
  const form=html.match(/<form\b[^>]*>[\s\S]*?<\/form>/)?.[0];assert.ok(form);assert.doesNotMatch(form,/data-ol-reveal|data-ol-state/);
  assert.match(html,/<video[^>]*controls=""/);assert.doesNotMatch(html,/<video[^>]*data-ol-reveal/);
  assert.doesNotMatch(html,/data-ol-state="pending"/);
  assert.doesNotMatch(html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0]??'',/data-ol-reveal/);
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
  assert.equal(sectionFromHash('#ov-rsvp',['cover','rsvp'],'ov'),'rsvp');assert.equal(sectionFromHash('#ov-<script>',['cover','rsvp'],'ov'),null);assert.equal(sectionFromHash('#ov-admin',['cover','rsvp'],'ov'),null);
});

test('free-text itinerary preserves customer wording and recognizes optional times without inventing events',()=>{
  assert.deepEqual(agendaItems({akad:[{time:'',title:'09.00 Akad\nDoa keluarga'}],resepsi:[{time:'18:00',title:'Jamuan'}]}),[{time:'09.00',title:'Akad'},{time:'',title:'Doa keluarga'},{time:'18:00',title:'Jamuan'}]);
});

test('the complete master is a continuous page with accessible section anchors and no slideshow controls',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu Tercinta',videoUrl:'/film.webm',submitResponse:async()=>{}}));
  for(const text of ['data-ov-scroll','id="ov-cover"','id="ov-greeting"','id="ov-rsvp"','Tamu Tercinta','ov-music','ov-language'])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/<header|<nav\b|ov-menu-button|ov-navigation|ov-cover-preview-header/);
  assert.doesNotMatch(html,/rimba-slideshow|master-navigation|inert=|data-slide-id=/);
  assert.doesNotMatch(html,/data-ov-state="pending"/,'SSR and unsupported observers keep content visible');
});

test('scroll opening navigates within the reader, preserves guest query and requests audio only in the click gesture',()=>{
  for(const reduced of [false,true]){
    let control,ref=0;const effects=[],actions=[];
    const target={scrollIntoView:options=>actions.push(['scroll',options.behavior]),focus:options=>actions.push(['focus',options.preventScroll])};
    const pane={querySelector:selector=>selector==='#ov-greeting'?target:null};
    const fakeReact={...React,useRef:initial=>({current:ref++===0?pane:initial}),useState:initial=>[initial,()=>{}],useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
    const Scroll=modules({react:fakeReact},{matchMedia:()=>({matches:reduced}),document:{dispatchEvent:event=>actions.push(['event',event.type])},CustomEvent:class{constructor(type){this.type=type;}},location:{pathname:'/renderers/olive-vow-scroll',search:'?to=Tamu',hash:''},history:{replaceState:(_state,_title,url)=>actions.push(['hash',url])}}).component('components/ScrollExperience.tsx');
    Scroll({prefix:"ov",sections:[{id:'cover',title:'Cover'},{id:'greeting',title:'Welcome'}],renderSection:()=>null,renderHeader:value=>{control=value;return null;}});
    control.navigate('greeting',true);assert.deepEqual(actions[0],['event','invitation-open']);assert.deepEqual(actions[1],['scroll',reduced?'instant':'smooth']);assert.ok(actions.at(-1)[1].endsWith('?to=Tamu#ov-greeting'));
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
  Scroll({prefix:"ov",sections:[{id:'gallery',title:'Gallery'}],renderSection:()=>null,renderHeader:()=>null});
  const cleanup=effects[1]();assert.equal(options.threshold,0);assert.equal(node.attributes['data-ov-state'],'pending');
  observerCallback([{target:node,isIntersecting:true,intersectionRatio:.001}]);assert.equal(node.attributes['data-ov-state'],'shown');
  media.matches=true;change();assert.equal(node.attributes['data-ov-state'],undefined);cleanup();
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
  const html=renderToStaticMarkup(React.createElement(Gallery,{photos,locale:'id'}));
  assert.equal((html.match(/data-elegant-row=/g)??[]).length,2);
  assert.equal((html.match(/data-elegant-photo=/g)??[]).length,10);
  assert.match(html,/data-wide="false"[^>]*data-photo="0"/);
  assert.match(html,/data-wide="true"[^>]*data-photo="1"/);
  assert.match(html,/data-wide="true"[^>]*data-photo="5"/);
  assert.equal((html.match(/src="\/photos\/9"/g)??[]).length,1);
});

test('elegant motion reveals individual blocks and clears pending states for reduced motion or disabled animation',()=>{
  for(const enabled of [true,false]){
    let observerCallback,change,observed=0;const effects=[];
    class Element{className='';attributes={};children=[];style={setProperty(){},removeProperty(){}};matches(){return false;}setAttribute(key,value){this.attributes[key]=value;}removeAttribute(key){delete this.attributes[key];}getBoundingClientRect(){return{top:1200};}}
    const target=new Element(),section=new Element();section.children=[target];
    const pane={getBoundingClientRect:()=>({bottom:844})},shell={querySelector:()=>pane,querySelectorAll:selector=>selector==='[data-elegant-row]'?[]:[section]};
    const media={matches:false,addEventListener:(_name,fn)=>{change=fn;},removeEventListener(){}};
    const fakeReact={...React,useRef:()=>({current:shell}),useEffect:fn=>effects.push(fn)};
    const {load}=modules({react:fakeReact},{document:{documentElement:{dataset:{rimbaOpening:'open'}},hidden:false,addEventListener(){},removeEventListener(){}},HTMLElement:Element,matchMedia:()=>media,IntersectionObserver:class{constructor(callback){observerCallback=callback;}observe(){observed++;}unobserve(){}disconnect(){}}});
    load(path.join(root,'resources/invitations/_shared/lib/useElegantSectionMotion.ts')).useElegantSectionMotion(enabled,'gallery','ov');
    const cleanup=effects[0]();
    if(enabled){assert.equal(target.attributes['data-elegant-state'],'pending');observerCallback([{target,isIntersecting:true}]);assert.equal(target.attributes['data-elegant-state'],'shown');media.matches=true;change();assert.equal(target.attributes['data-elegant-state'],undefined);}
    else{assert.equal(observed,0);assert.equal(target.attributes['data-elegant-state'],undefined);}
    cleanup();assert.equal(target.attributes['data-elegant-motion'],undefined);
  }
});

test('full gallery renders every authorized photo while modal gestures change the image independently',()=>{
  const photos=Array.from({length:35},(_,i)=>({src:'/photos/'+i,alt:'Photo '+i}));
  const Gallery=modules().component('components/sections/GallerySection.tsx');
  const html=renderToStaticMarkup(React.createElement(Gallery,{photos,locale:'en'}));
  assert.equal((html.match(/class="ov-gallery-photo"/g)??[]).length,35);assert.ok(html.includes('/photos/34'));
  const changes=[],fakeReact={...React,useEffect(){},useRef:initial=>({current:initial}),useState:()=>[0,value=>changes.push(value)]};
  const Interactive=modules({react:fakeReact}).component('components/sections/GallerySection.tsx'),wrapper=Interactive({photos,locale:'en'}),gallery=find(wrapper,node=>typeof node.type==='function'&&node.props?.prefix),tree=gallery.type(gallery.props),image=find(tree,node=>node.props?.className==='ov-lightbox-image');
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
  assert.ok(html.includes('Green Hour'));assert.ok(html.includes('ov-audio-card'));
});

test('empty customer music and photos never load a demo recording or a demo couple',()=>{
  const config=example();config.music={src:'',file:''};config.gallery=[];
  const html=renderToStaticMarkup(React.createElement(modules().component('components/MasterInvitation.tsx'),{config,mode:'private',guest:'Tamu',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/<audio\b|demo-couple|demo-walk|green-hour|src=""/);
});

test('guest information and RSVP deadline use edited data and disappear without a package entitlement',()=>{
  const Render=modules().component('components/RenderSection.tsx'),config=example();
  config.guestInfo={transport:'Kendaraan keluarga pukul 15.00',accommodation:'Penginapan pilihan keluarga'};config.rsvpDeadline='2027-06-10';
  const props={config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}};
  const info=renderToStaticMarkup(React.createElement(Render,{...props,id:'guestinfo'})),rsvp=renderToStaticMarkup(React.createElement(Render,{...props,id:'rsvp'}));
  assert.match(info,/Kendaraan keluarga pukul 15.00/);assert.match(info,/Penginapan pilihan keluarga/);assert.match(rsvp,/10 Juni 2027/);
  config.entitlements.customStyle=false;
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Render,{...props,id:'guestinfo'})),/Kendaraan keluarga|Penginapan pilihan/);
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Render,{...props,id:'rsvp'})),/2027-06-10/);
});

test('an olive, pale or user-selected accent retains readable ink and fragments stay namespaced',()=>{
  assert.equal(accentInk('#515A3C'),'#FFFFFF');assert.equal(accentInk('#FFFFFF'),'#000000');assert.equal(accentInk('#000000'),'#FFFFFF');
  assert.equal(accentInk('url(javascript:alert(1))'),'#FFFFFF');
  assert.equal(sectionFromHash('#ov-rsvp',['rsvp'],'ov'),'rsvp');assert.equal(sectionFromHash('#iv-rsvp',['rsvp'],'ov'),null);assert.equal(sectionFromHash('#ov-rsvp',['rsvp'],'[x]'),null);
});

