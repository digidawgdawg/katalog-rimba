import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';
import { createRequire } from 'node:module';
import { accentInk, appearanceVariables, calendarUrl, visibleSections, readingProgress, activeSection, sectionFromHash, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/floral/roseraie-scroll/src/lib/presentation.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/floral/roseraie-scroll');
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

test('dedicated cover and closing photos render even without gallery photos and stay out of the gallery',()=>{
  const Render=modules().component('components/RenderSection.tsx'),config=example();
  config.gallery=[];
  config.sectionPhotos={cover:[{src:'/customer-cover.jpg',alt:'Sampul kami'}],closing:[{src:'/customer-closing.jpg',alt:'Penutup kami'}]};
  config.closing={heading:'Terima kasih keluarga',text:'Kehadiran Anda sangat berarti.',source:'Keluarga kami'};
  const props={config,locale:'id',mode:'private',guest:'Sahabat',submitResponse:async()=>{},navigate(){}};
  const cover=renderToStaticMarkup(React.createElement(Render,{...props,id:'cover'}));
  const closing=renderToStaticMarkup(React.createElement(Render,{...props,id:'closing'}));
  assert.match(cover,/customer-cover\.jpg/);
  assert.doesNotMatch(cover,/customer-closing\.jpg/);
  assert.match(closing,/customer-closing\.jpg/);
  assert.match(closing,/Terima kasih keluarga/);
  assert.match(closing,/Kehadiran Anda sangat berarti/);
  assert.equal(config.gallery.length,0);
});

test('customer chapter images and dresscode theme and avoid notes reach the actual master components',()=>{
  const Render=modules().component('components/RenderSection.tsx'),config=example();
  config.storyPhotosAssigned=true;
  config.sectionPhotos={lovestory:[{src:'/chapter-two.jpg'}]};
  config.loveStory=[{chapter:'Awal berjumpa',year:'2020',description:'Di sebuah taman.',image:''},{chapter:'Lamaran kami',year:'2025',description:'Bersama keluarga.',image:'/chapter-two.jpg'}];
  config.dressCode={theme:'Garden keluarga',description:'Busana yang nyaman.',colors:[{name:'Sage pribadi',hex:'#9BB08A'}],avoid:['Neon terang']};
  const props={config,locale:'id',mode:'private',guest:'Tamu',navigate(){},submitResponse:async()=>{}};
  const story=renderToStaticMarkup(React.createElement(Render,{...props,id:'lovestory'}));
  const dress=renderToStaticMarkup(React.createElement(Render,{...props,id:'dresscode'}));
  assert.match(story,/Awal berjumpa/);
  assert.match(story,/Lamaran kami/);
  assert.equal((story.match(/src="\/chapter-two.jpg"/g)||[]).length,1);
  for(const text of ['Garden keluarga','Busana yang nyaman.','Sage pribadi','Neon terang']) assert.ok(dress.includes(text),text);
});

test('visible navigation goes directly to available events, gallery and RSVP without opening the menu',()=>{
  const actions=[],fakeReact={...React,useRef:()=>({current:null}),useState:initial=>[initial,()=>{}],useEffect(){}};
  const Navigation=modules({react:fakeReact}).component('components/Navigation.tsx');
  const props={config:example(),sections:[{id:'cover',title:'Pembuka'},{id:'akad',title:'Akad'},{id:'gallery',title:'Galeri'},{id:'rsvp',title:'RSVP'}],active:'rsvp',progress:.5,locale:'id',setLocale(){},navigate:id=>actions.push(id),demo:false,onPalette(){},onFont(){}};
  const tree=Navigation(props),nav=find(tree,node=>node.type==='nav'&&node.props['aria-label']==='Navigasi undangan');
  assert.ok(nav,'essential guest destinations must be visible outside the dialog');
  const links=React.Children.toArray(nav.props.children);
  assert.deepEqual(links.map(link=>link.props.href),['#rs-akad','#rs-gallery','#rs-rsvp']);
  assert.equal(links[2].props['aria-current'],'location');
  links[2].props.onClick({preventDefault(){}});assert.deepEqual(actions,['rsvp']);
  const reception=Navigation({...props,active:'resepsi',sections:[...props.sections,{id:'resepsi',title:'Reception'}]});
  const receptionNav=find(reception,node=>node.props?.className==='rs-quick-nav');
  assert.equal(React.Children.toArray(receptionNav.props.children)[0].props['aria-current'],'location');
  const restricted=Navigation({...props,locale:'en',sections:[{id:'cover',title:'Opening'},{id:'resepsi',title:'Reception'}]});
  const restrictedNav=find(restricted,node=>node.type==='nav'&&node.props['aria-label']==='Invitation navigation');
  assert.deepEqual(React.Children.toArray(restrictedNav.props.children).map(link=>link.props.href),['#rs-resepsi']);
});

test('the demo notice is shown on opening only for the catalog, never over customer invitations',()=>{
  const Render=modules().component('components/RenderSection.tsx'),props={id:'cover',config:example(),locale:'en',guest:'Our guest',submitResponse:async()=>{},navigate(){}};
  const catalog=renderToStaticMarkup(React.createElement(Render,{...props,mode:'catalog'}));
  assert.match(catalog,/Warisan preview/);
  assert.match(catalog,/Scroll to explore/);
  for(const mode of ['private','public'])assert.doesNotMatch(renderToStaticMarkup(React.createElement(Render,{...props,mode})),/Warisan preview/);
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
  assert.equal(sectionFromHash('#rs-rsvp',['cover','rsvp'],'rs'),'rsvp');assert.equal(sectionFromHash('#rs-<script>',['cover','rsvp'],'rs'),null);assert.equal(sectionFromHash('#rs-admin',['cover','rsvp'],'rs'),null);
});

test('free-text itinerary preserves customer wording and recognizes optional times without inventing events',()=>{
  assert.deepEqual(agendaItems({akad:[{time:'',title:'09.00 Akad\nDoa keluarga'}],resepsi:[{time:'18:00',title:'Jamuan'}]}),[{time:'09.00',title:'Akad'},{time:'',title:'Doa keluarga'},{time:'18:00',title:'Jamuan'}]);
});

test('the complete master is a continuous page with accessible section anchors and no slideshow controls',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu Tercinta',videoUrl:'/film.webm',submitResponse:async()=>{}}));
  for(const text of ['data-rs-scroll','id="rs-cover"','id="rs-greeting"','id="rs-rsvp"','Tamu Tercinta'])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/class="rs-header"|rs-menu-button|rs-quick-nav|<nav\b/,'the invitation has no obstructing navbar');
  assert.doesNotMatch(html,/rs-floating-controls|rs-preview-motion|Jeda atau putar efek bunga/,'the master has no floating music or animation buttons');
  assert.doesNotMatch(html,/rimba-slideshow|master-navigation|inert=|data-slide-id=/);
  assert.doesNotMatch(html,/data-rs-state="pending"/,'SSR and unsupported observers keep content visible');
});

test('the reference-inspired desktop companion retains current names, date and guest without a duplicated accessible heading',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  config.couple.bride.name='Nadia <Putri>';config.couple.groom.name='Rizky & Aditya';
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Sahabat',submitResponse:async()=>{}}));
  const panel=html.match(/<aside\b[^>]*class="rs-name-panel"[^>]*>([\s\S]*?)<\/aside>/);
  assert.ok(panel,'the desktop companion must exist independently from the scrolling invitation');
  assert.match(panel[0],/aria-hidden="true"/);
  assert.match(panel[1],/Nadia &lt;Putri&gt;/);assert.match(panel[1],/Rizky &amp; Aditya/);
  assert.match(panel[1],/Sahabat/);assert.match(panel[1],/20 Juni 2027/);
  assert.doesNotMatch(panel[1],/<svg|<button|<a\b|<h1|script/i);
  assert.equal((html.match(/<h1\b/g)??[]).length,1,'only the real invitation provides its accessible title');
});

test('falling botanicals are a Warisan effect and never unlock a lower package or disabled animation',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const props={config,mode:'catalog',guest:'Tamu',submitResponse:async()=>{}};
  let html=renderToStaticMarkup(React.createElement(Master,props));
  assert.equal((html.match(/class="rimba-particle /g)??[]).length,22);
  assert.match(html,/rimba-particle-petal/);assert.match(html,/rimba-particle-leaf/);
  config.entitlements.customStyle=false;
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Master,props)),/class="rimba-falling"/);
  config.entitlements.customStyle=true;
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Master,{...props,mode:'public',style:{animation:false}})),/class="rimba-falling"/);
});

test('animation playback is an explicit catalog choice and never overrides motion settings in customer invitations',()=>{
  const fakeReact={...React,useEffect(){},useRef:()=>({current:null}),useState:initial=>[initial===0?1:initial,()=>{}]};
  const Master=modules({react:fakeReact}).component('components/MasterInvitation.tsx');
  for(const mode of ['catalog','private','public']){
    const tree=Master({config:example(),mode,guest:'Tamu',style:{animation:false},submitResponse:async()=>{}});
    const main=find(tree,node=>node.type==='main'),reader=find(tree,node=>node.props?.prefix==='rs');
    assert.equal(main.props['data-motion'],mode==='catalog'?'full':'system');
    assert.equal(main.props['data-animation'],mode==='catalog'?'on':'off');
    assert.equal(reader.props.motionPreference,mode==='catalog'?'full':'system');
  }
});

test('catalog and public covers show the saved couple photo without replay or playback buttons',()=>{
  const Cover=modules().component('components/sections/CoverSection.tsx'),config=example();
  for(const demo of [true,false]){
    const html=renderToStaticMarkup(React.createElement(Cover,{couple:config.couple,weddingDate:config.weddingDate,heroSrc:'/invitations/7/media/2',demo}));
    assert.match(html,/\/invitations\/7\/media\/2/);
    assert.doesNotMatch(html,/<button|rs-preview-motion|Putar animasi|Ulangi animasi|demo-couple/);
    if(demo)assert.match(html,/Preview Warisan/);
  }
});

test('an explicit playback choice enables reveals under reduced motion without changing the system preference',()=>{
  let index=0,constructed=0;const effects=[];
  const node={attributes:{},removeAttribute(name){delete this.attributes[name];},setAttribute(name,value){this.attributes[name]=value;},getBoundingClientRect:()=>({top:1200})};
  const pane={querySelectorAll:()=>[node],getBoundingClientRect:()=>({bottom:844})};
  const media={matches:true,addEventListener(){},removeEventListener(){}};
  const fakeReact={...React,useRef:initial=>({current:index++===0?pane:initial}),useState:initial=>[initial,()=>{}],useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
  const Scroll=modules({react:fakeReact},{matchMedia:()=>media,IntersectionObserver:class{constructor(){constructed++;}observe(){}disconnect(){}}}).component('components/ScrollExperience.tsx');
  Scroll({prefix:'rs',sections:[{id:'gallery',title:'Gallery'}],motionPreference:'full',renderHeader:()=>null,renderSection:()=>null});
  const cleanup=effects[1]();assert.equal(constructed,1);assert.equal(node.attributes['data-rs-state'],'pending');assert.equal(media.matches,true);cleanup();
});

test('scroll opening navigates within the reader, preserves guest query and requests audio only in the click gesture',()=>{
  for(const reduced of [false,true]){
    let control,ref=0;const effects=[],actions=[];
    const target={scrollIntoView:options=>actions.push(['scroll',options.behavior]),focus:options=>actions.push(['focus',options.preventScroll])};
    const pane={querySelector:selector=>selector==='#rs-greeting'?target:null};
    const fakeReact={...React,useRef:initial=>({current:ref++===0?pane:initial}),useState:initial=>[initial,()=>{}],useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
    const Scroll=modules({react:fakeReact},{matchMedia:()=>({matches:reduced}),document:{dispatchEvent:event=>actions.push(['event',event.type])},CustomEvent:class{constructor(type){this.type=type;}},location:{pathname:'/renderers/roseraie-scroll',search:'?to=Tamu',hash:''},history:{replaceState:(_state,_title,url)=>actions.push(['hash',url])}}).component('components/ScrollExperience.tsx');
    Scroll({prefix:"rs",sections:[{id:'cover',title:'Cover'},{id:'greeting',title:'Welcome'}],renderSection:()=>null,renderHeader:value=>{control=value;return null;}});
    control.navigate('greeting',true);assert.deepEqual(actions[0],['event','invitation-open']);assert.deepEqual(actions[1],['scroll',reduced?'instant':'smooth']);assert.ok(actions.at(-1)[1].endsWith('?to=Tamu#rs-greeting'));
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
  Scroll({prefix:"rs",sections:[{id:'gallery',title:'Gallery'}],renderSection:()=>null,renderHeader:()=>null});
  const cleanup=effects[1]();assert.equal(options.threshold,0);assert.equal(node.attributes['data-rs-state'],'pending');
  observerCallback([{target:node,isIntersecting:true,intersectionRatio:.001}]);assert.equal(node.attributes['data-rs-state'],'shown');
  media.matches=true;change();assert.equal(node.attributes['data-rs-state'],undefined);cleanup();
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
  assert.equal((html.match(/data-gallery-original="true"/g)??[]).length,35);assert.ok(html.includes('/photos/34'));
  const changes=[],fakeReact={...React,useEffect(){},useRef:initial=>({current:initial}),useState:()=>[0,value=>changes.push(value)]};
  const Interactive=modules({react:fakeReact}).component('components/sections/GallerySection.tsx'),wrapper=Interactive({photos,locale:'en'}),gallery=find(wrapper,node=>typeof node.type==='function'&&node.props?.prefix),tree=gallery.type(gallery.props),image=find(tree,node=>node.props?.className==='rs-lightbox-image');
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

test('removing floating controls preserves one audio element, real metadata and lifecycle cleanup',async()=>{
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
  assert.ok(html.includes(example().music.src));assert.doesNotMatch(html,/rs-audio-card|ov-audio-card|rs-floating-controls/);
});

test('empty customer music and photos never load a demo recording or a demo couple',()=>{
  const config=example();config.music={src:'',file:''};config.gallery=[];config.couple.bride.photo='';config.couple.groom.photo='';config.loveStory=config.loveStory.map(chapter=>({...chapter,image:''}));
  const html=renderToStaticMarkup(React.createElement(modules().component('components/MasterInvitation.tsx'),{config,mode:'private',guest:'Tamu',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/<audio\b|demo-(?:couple|walk|bride|groom)|green-hour|src=""/);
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
  assert.equal(sectionFromHash('#rs-rsvp',['rsvp'],'rs'),'rsvp');assert.equal(sectionFromHash('#iv-rsvp',['rsvp'],'rs'),null);assert.equal(sectionFromHash('#rs-rsvp',['rsvp'],'[x]'),null);
});

test('ceremony and reception each navigate to their own edited venue without a repeated location section',()=>{
  const config=example(),Render=modules().component('components/RenderSection.tsx');
  config.events.akad.mapsUrl='https://www.google.com/maps/?q=akad-test';config.events.resepsi.mapsUrl='https://www.google.com/maps/?q=resepsi-test';
  for(const id of ['akad','resepsi']){
    const html=renderToStaticMarkup(React.createElement(Render,{id,config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}}));
    assert.ok(html.includes(config.events[id].mapsUrl));assert.doesNotMatch(html,/#rs-location/);assert.match(html,/noopener noreferrer/);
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

test('Roseraie cover uses its own local rose garden, two names and no mandatory opening button',()=>{
  const Cover=modules().component('components/sections/CoverSection.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:config.couple,weddingDate:config.weddingDate,guest:'Keluarga Tercinta'}));
  assert.match(html,/roseraie-scroll\/images\/rose-garden.webp/);
  assert.ok(html.includes('Alya'));assert.ok(html.includes('Raka'));assert.ok(html.includes('Keluarga Tercinta'));
  assert.equal((html.match(/<h1/g)??[]).length,1);assert.doesNotMatch(html,/<button|katsudoto|eucalyptus|sakura/i);
});

test('Roseraie gallery has two staggered photo rows and enlarges photos without extra overlay or pause controls',()=>{
  const Gallery=modules().component('components/sections/GallerySection.tsx');
  const html=renderToStaticMarkup(React.createElement(Gallery,{photos:example().gallery,locale:'id'}));
  assert.match(html,/data-photo-row="0"/);assert.match(html,/data-photo-row="1"/);
  assert.doesNotMatch(html,/rs-photo-enlarge|rs-gallery-pause|Jeda gerak foto|Putar gerak foto/);
  assert.match(html,/demo-couple.webp/);assert.match(html,/demo-walk.webp/);
  assert.match(html,/aria-label="Foto sebelumnya"/);assert.match(html,/aria-label="Foto berikutnya"/);
  assert.match(html,/aria-label="Perbesar foto 1"/);assert.match(html,/aria-label="Perbesar foto 2"/);
  const empty=renderToStaticMarkup(React.createElement(Gallery,{photos:[{src:'javascript:alert(1)',alt:'unsafe'}],locale:'id'}));
  assert.doesNotMatch(empty,/data-photo-row|javascript:|Jeda gerak foto/);assert.match(empty,/Foto akan ditampilkan/);
});

test('Warisan sharing uses the saved WhatsApp message, safely encodes it and includes the actual invitation URL',()=>{
  const Closing=modules().component('components/sections/ClosingSection.tsx'),config=example();
  config.shareUrl='https://rimba.test/u/alyaraka';config.shareMessage='Salam keluarga & sahabat';
  let html=renderToStaticMarkup(React.createElement(Closing,{config,locale:'id',mode:'public'}));
  assert.ok(html.includes('https://wa.me/?text='+encodeURIComponent(config.shareMessage+'\n'+config.shareUrl)));
  assert.match(html,/<footer class="rs-footer"/);
  config.entitlements.customStyle=false;
  html=renderToStaticMarkup(React.createElement(Closing,{config,locale:'id',mode:'public'}));
  assert.ok(!html.includes(encodeURIComponent(config.shareMessage)));
  html=renderToStaticMarkup(React.createElement(Closing,{config,locale:'id',mode:'private'}));assert.doesNotMatch(html,/wa.me/);
});

test('Roseraie media has local files, real alpha for the botanical cutout, and decodable audio/video containers',async()=>{
  for(const file of ['rose-spray.webp','rose-canopy.webp','rose-meadow.webp','rose-corner.webp']){
    const metadata=await runtime('sharp')(path.join(source,'public/images',file)).metadata();assert.equal(metadata.hasAlpha,true,file);
    assert.ok(metadata.width>=700&&metadata.height>=500,'botanical artwork must retain sufficient resolution');
  }
  for(const file of ['petal-blush.webp','leaf-sage.webp']){
    const metadata=await runtime('sharp')(path.join(source,'public/images',file)).metadata();assert.equal(metadata.hasAlpha,true,file);assert.equal(metadata.width,128);
  }
  const config=example();
  for(const url of [config.music.src,config.demoVideo,...config.gallery.map(photo=>photo.src)]) {
    assert.ok(url.startsWith('/assets/renderers/roseraie-scroll/'));
    assert.ok(fs.existsSync(path.join(source,'public',url.split('/roseraie-scroll/')[1])),url);
  }
  const wave=fs.readFileSync(path.join(source,'public/audio/roseraie-reverie.wav'));
  assert.equal(wave.toString('ascii',0,4),'RIFF');assert.equal(wave.toString('ascii',8,12),'WAVE');
  const film=fs.readFileSync(path.join(source,'public/video/roseraie-memories.webm'));
  assert.equal(film.subarray(0,4).toString('hex'),'1a45dfa3');assert.ok(film.includes(Buffer.from('V_VP8')));
});

test('floral scenes keep their artwork decorative and preserve the interactive content once',()=>{
  const {FloralFrame}=modules().load(path.join(source,'src/components/Ornaments.tsx'));
  for(const variant of ['arch','garden','border']){
    const html=renderToStaticMarkup(React.createElement(FloralFrame,{variant},React.createElement('button',{type:'submit'},'Kirim konfirmasi')));
    assert.match(html,/rose-meadow.webp/);assert.ok(html.includes(variant==='garden'?'rose-garden.webp':'rose-canopy.webp'));
    assert.equal((html.match(/<button\b/g)??[]).length,1);
    assert.equal((html.match(/Kirim konfirmasi/g)??[]).length,1);
    for(const tag of html.match(/<img\b[^>]*>/g)??[]) {assert.match(tag,/alt=""/);assert.match(tag,/aria-hidden="true"/);}
    assert.doesNotMatch(html,/href=|<script|<iframe|tabindex=/i);
  }
});

test('the new atelier plants use six independent decorative cutouts and keep live content once',()=>{
  const {RoseFrame}=modules().load(path.join(source,'src/components/RoseraieArt.tsx'));
  const html=renderToStaticMarkup(React.createElement(RoseFrame,{variant:'arch'},React.createElement('button',{type:'submit'},'Kirim RSVP')));
  for(const kind of ['rose','hydrangea','amaranthus','calla','sweetpea','blossom'])assert.match(html,new RegExp('roseraie-'+kind+'-v2.webp'));
  assert.equal((html.match(/data-rs-botanical=/g)||[]).length,6);assert.equal((html.match(/<button/g)||[]).length,1);
  assert.doesNotMatch(html,/rose-canopy.webp|rose-meadow.webp|tabindex=|<iframe/);
  for(const tag of html.match(/<img\b[^>]*>/g)||[]){assert.match(tag,/alt=""/);assert.match(tag,/draggable="false"/);}
});

test('new render assets have real alpha and preserved provenance, with a compact combined download',async()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(source,'refinement-assets.manifest.json')));let bytes=0;
  assert.equal(manifest.assets.length,7);
  for(const art of manifest.assets){
    const file=path.join(source,art.path),original=path.join(source,art.original);bytes+=fs.statSync(file).size;
    assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),art.sha256);
    assert.equal(createHash('sha256').update(fs.readFileSync(original)).digest('hex'),art.originalSha256);
    assert.equal((await runtime('sharp')(file).metadata()).hasAlpha,true);
    assert.equal((await runtime('sharp')(file).stats()).channels[3].min,0);
    assert.ok(art.generation.prompt.length>100);assert.equal(art.generation.tool,'image_gen (built-in)');
  }
  assert.ok(bytes<750000);
});

test('Roseraie attire rejects unsafe colors, preserves edited notes and names equal-hue references separately',()=>{
  const config=example();config.dressCode={theme:'Roseraie <keluarga>',description:'Busana pilihan kami.',avoid:['Neon'],colors:[{hex:'#C4CCB8',name:'Sage'},{hex:'#C4CCB8',name:'Hijau keluarga'},{hex:'url(https://unsafe.test/x)',name:'Unsafe'}]};
  const display=staticDressCodeRuntime(React,runtime('react/jsx-runtime'));
  const Dress=modules({'react/jsx-runtime':display}).component('components/sections/DressCodeSection.tsx');
  const html=renderToStaticMarkup(React.createElement(Dress,{config,locale:'en'}));
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,2);
  assert.match(html,/Sage/);assert.match(html,/Hijau keluarga/);
  assert.doesNotMatch(html,/<button|aria-pressed|role="status"/);
  for(const text of ['Roseraie &lt;keluarga&gt;','Busana pilihan kami.','Neon','Please avoid'])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/unsafe.test|Unsafe/);
});

test('the new program preserves custom event names and times, escapes family text and omits empty sessions',()=>{
  const config=example();config.events.akad.title='Janji keluarga';config.rundown={akad:[{time:'08.15 WIB',title:'Doa <bersama>'}],resepsi:[]};config.turutMengundang=[{name:'Keluarga <Hadi>',note:'Orang tua'}];
  const Program=modules().component('components/sections/RundownSection.tsx'),html=renderToStaticMarkup(React.createElement(Program,{config,locale:'id'}));
  for(const text of ['Janji keluarga','08.15 WIB','Doa &lt;bersama&gt;','Keluarga &lt;Hadi&gt;','Orang tua'])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/>Resepsi</);
});

test('the framed film retains native playback and fits the actual video aspect ratio',()=>{
  const {component}=modules({react:{...React,useEffect(){},useState:()=>[false,()=>{}],useRef:()=>({current:null})}});
  const Film=component('components/sections/VideoSection.tsx'),props={src:'/media/film.webm',poster:'/media/poster.webp',locale:'id',mode:'public'},tree=Film(props);
  const video=find(tree,node=>node.props?.src===props.src);
  video.props.onLoadedMetadata({currentTarget:{videoWidth:1920,videoHeight:1080,style:{setProperty(key,value){assert.equal(key,'aspect-ratio');assert.equal(value,'1920 / 1080');}}}});
  const html=renderToStaticMarkup(React.createElement(modules().component('components/sections/VideoSection.tsx'),props));
  assert.match(html,/class="rs-video-frame"/);assert.match(html,/controls=""/);assert.match(html,/playsInline=""/);assert.match(html,/poster="\/media\/poster.webp"/);
  assert.doesNotMatch(html,/autoplay|autoPlay|loop=""|src=""/);
});

function roseraieMotionHarness({premium=true,enabled=true,full=false,reduced=false,opened=true,shared=false}={}){
  const events=new Map(),documentEvents=new Map(),media={matches:reduced,addEventListener(type,fn){this.listener=fn;},removeEventListener(){this.listener=null;}};
  const target={dataset:{},className:'heading',children:[],parentElement:null,style:{setProperty(){},removeProperty(){}},matches(selector){return selector==='h1,h2';},querySelector:()=>null,closest:()=>null,removeAttribute(name){if(name==='data-rs-stage')delete this.dataset.rsStage;if(name==='data-rs-enter')delete this.dataset.rsEnter;}};
  const scene={dataset:{},removeAttribute(){delete this.dataset.rsBotanicVisible;}},pane={};let modal=false,hidden=false,observer,mutation;
  const html={dataset:{rimbaOpening:opened?'open':'closed',rimbaAmbient:'on'}};
  const shell={dataset:{},closest:()=>shared?{}:null,querySelector:selector=>selector==='[data-scroll-reader]'?pane:selector==='dialog[open]'&&modal?{}:null,querySelectorAll:selector=>selector==='.rs-section-inner,.rs-cover-copy'?[{children:[target]}]:selector==='[data-rs-botanical-scene]'?[scene]:[],contains:node=>node===target||node===scene,addEventListener:(type,fn)=>events.set(type,fn),removeEventListener:type=>events.delete(type)};
  const document={documentElement:html,get hidden(){return hidden;},addEventListener:(type,fn)=>documentEvents.set(type,fn),removeEventListener:type=>documentEvents.delete(type)};
  class IO{constructor(fn,options){this.fn=fn;this.options=options;this.observed=new Set();observer=this;}observe(node){this.observed.add(node);}unobserve(node){this.observed.delete(node);}disconnect(){this.observed.clear();}}
  class MO{constructor(fn){this.fn=fn;mutation=this;}observe(){}disconnect(){this.disconnected=true;}}
  const {installRoseraieMotion}=modules({}, {document,matchMedia:()=>media,IntersectionObserver:IO,MutationObserver:MO}).load(path.join(source,'src/lib/roseraie-motion.ts'));
  const cleanup=installRoseraieMotion(shell,{enabled,premium,full});
  return{shell,target,scene,observer,mutation,media,cleanup,events,documentEvents,open(){html.dataset.rimbaOpening='open';mutation.fn([{type:'attributes',attributeName:'data-rimba-opening'}]);},modal(value){modal=value;mutation.fn([{type:'attributes',attributeName:'open'}]);},hidden(value){hidden=value;documentEvents.get('visibilitychange')();}};
}

test('shared Roseraie entrances have one owner while botanical motion remains available',()=>{
  const app=roseraieMotionHarness({shared:true});
  assert.equal(app.target.dataset.rsEnter,undefined);
  assert.equal(app.target.dataset.rsStage,undefined);
  assert.equal(app.observer.observed.has(app.target),false);
  assert.equal(app.observer.observed.has(app.scene),true);
  assert.equal(app.shell.dataset.rsBotanicals,'running');
  app.hidden(true);assert.equal(app.shell.dataset.rsBotanicals,'paused');
  app.cleanup();
});

test('finite Roseraie transitions wait for opening and work without premium decoration',()=>{
  const app=roseraieMotionHarness({premium:false,opened:false});
  assert.equal(app.target.dataset.rsStage,'pending');assert.equal(app.observer.observed.has(app.target),false);assert.equal(app.shell.dataset.rsBotanicals,'paused');
  app.open();assert.equal(app.observer.observed.has(app.target),true);
  app.observer.fn([{target:app.target,isIntersecting:true}]);assert.equal(app.target.dataset.rsStage,'shown');
  app.cleanup();assert.equal(app.target.dataset.rsStage,undefined);assert.equal(app.events.size,0);assert.equal(app.documentEvents.size,0);
  app.observer.fn([{target:app.target,isIntersecting:true}]);assert.equal(app.target.dataset.rsStage,undefined);
});

test('Roseraie flower motion pauses for hidden tabs, dialogs, film playback and reduced motion',()=>{
  const app=roseraieMotionHarness();assert.equal(app.shell.dataset.rsBotanicals,'running');
  app.hidden(true);assert.equal(app.shell.dataset.rsBotanicals,'paused');app.hidden(false);assert.equal(app.shell.dataset.rsBotanicals,'running');
  app.modal(true);assert.equal(app.shell.dataset.rsBotanicals,'paused');app.modal(false);
  const video={tagName:'VIDEO'};app.events.get('play')({target:video});assert.equal(app.shell.dataset.rsBotanicals,'paused');app.events.get('pause')({target:video});assert.equal(app.shell.dataset.rsBotanicals,'running');
  app.media.matches=true;app.media.listener();assert.equal(app.target.dataset.rsStage,undefined);assert.equal(app.shell.dataset.rsBotanicals,'paused');app.cleanup();
  const disabled=roseraieMotionHarness({enabled:false,full:true});assert.equal(disabled.target.dataset.rsStage,undefined);assert.equal(disabled.shell.dataset.rsBotanicals,'paused');disabled.cleanup();
  const choice=roseraieMotionHarness({reduced:true,full:true});assert.equal(choice.target.dataset.rsStage,'pending');choice.cleanup();
});

