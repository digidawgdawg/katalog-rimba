import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { accentInk, appearanceVariables, calendarUrl, visibleSections, readingProgress, activeSection, sectionFromHash, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/elegant/bleu-vow-scroll/src/lib/presentation.mjs';
import { weddingCalendar } from '../resources/invitations/_shared/lib/wedding-calendar.mjs';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/elegant/bleu-vow-scroll');
const runtime = createRequire(path.join(root, 'resources/js/build/package.json'));
const ts = runtime('typescript'), React = runtime('react');
const { renderToStaticMarkup } = runtime('react-dom/server');
const example = () => JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json'), 'utf8'));

test('the printed calendar marks the correct wedding date across leap years and time zones',()=>{
  const leap=weddingCalendar('2028-02-29T16:00:00+07:00','id','Asia/Jakarta');
  assert.equal(leap.day,29);assert.equal(leap.month,'Februari 2028');
  assert.equal(leap.weeks.flat().filter(Boolean).length,29);assert.ok(leap.weeks.every(week=>week.length===7));
  const rollover=weddingCalendar('2027-12-31T18:00:00Z','en','Asia/Jakarta');
  assert.equal(rollover.day,1);assert.equal(rollover.month,'January 2028');
  assert.equal(weddingCalendar('2027-12-31T18:00:00Z','en','UTC').day,31);
  assert.equal(weddingCalendar('not-a-date','id','Asia/Jakarta'),null);
  assert.equal(weddingCalendar('','id','Asia/Jakarta'),null);
  assert.equal(weddingCalendar('2028-02-20','id','invalid-zone'),null);
});

test('navy and ivory reading surfaces retain accessible contrast',()=>{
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

test('the illustrated cover and calendar use customer data with an independent ink identity',()=>{
  const Cover=modules().component('components/sections/CoverSection.tsx'),config=example();
  const cover=renderToStaticMarkup(React.createElement(Cover,{couple:config.couple,weddingDate:config.weddingDate,guest:'Keluarga <Istimewa>',locale:'id'}));
  assert.match(cover,/ink-pavilion.webp/);assert.match(cover,/Nadine/);assert.match(cover,/Arka/);
  assert.match(cover,/Keluarga &lt;Istimewa&gt;/);
  assert.doesNotMatch(cover,/emerald|lentera|rose|door|src=""/i);
  const Calendar=modules().component('components/sections/WeddingCalendar.tsx');
  const calendar=renderToStaticMarkup(React.createElement(Calendar,{date:'2028-02-20T16:00:00+07:00',locale:'id',timeZone:'Asia/Jakarta'}));
  assert.match(calendar,/Februari 2028/);assert.match(calendar,/<caption>/);
  assert.equal((calendar.match(/aria-label="Hari pernikahan"/g)??[]).length,1);
  assert.match(calendar,/aria-label="Hari pernikahan">20<\/span>/);
  assert.equal(renderToStaticMarkup(React.createElement(Calendar,{date:'',locale:'id',timeZone:'Asia/Jakarta'})),'');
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
  assert.equal(sectionFromHash('#bv-rsvp',['cover','rsvp'],'bv'),'rsvp');assert.equal(sectionFromHash('#bv-<script>',['cover','rsvp'],'bv'),null);assert.equal(sectionFromHash('#bv-admin',['cover','rsvp'],'bv'),null);
});

test('free-text itinerary preserves customer wording and recognizes optional times without inventing events',()=>{
  assert.deepEqual(agendaItems({akad:[{time:'',title:'09.00 Akad\nDoa keluarga'}],resepsi:[{time:'18:00',title:'Jamuan'}]}),[{time:'09.00',title:'Akad'},{time:'',title:'Doa keluarga'},{time:'18:00',title:'Jamuan'}]);
});

test('the complete master is a continuous page with accessible section anchors and no slideshow controls',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu Tercinta',videoUrl:'/film.webm',submitResponse:async()=>{}}));
  for(const text of ['data-bv-scroll','id="bv-cover"','id="bv-greeting"','id="bv-rsvp"','Tamu Tercinta','bv-floating-controls'])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/class="bv-header"|bv-menu-button|<nav\b/);
  assert.match(html,/class="bv-music"/);
  assert.doesNotMatch(html,/rimba-slideshow|master-navigation|inert=|data-slide-id=/);
  assert.doesNotMatch(html,/data-bv-state="pending"/,'SSR and unsupported observers keep content visible');
});

test('scroll opening navigates within the reader, preserves guest query and requests audio only in the click gesture',()=>{
  for(const reduced of [false,true]){
    let control,ref=0;const effects=[],actions=[];
    const target={scrollIntoView:options=>actions.push(['scroll',options.behavior]),focus:options=>actions.push(['focus',options.preventScroll])};
    const pane={querySelector:selector=>selector==='#bv-greeting'?target:null};
    const fakeReact={...React,useRef:initial=>({current:ref++===0?pane:initial}),useState:initial=>[initial,()=>{}],useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
    const Scroll=modules({react:fakeReact},{matchMedia:()=>({matches:reduced}),document:{dispatchEvent:event=>actions.push(['event',event.type])},CustomEvent:class{constructor(type){this.type=type;}},location:{pathname:'/renderers/bleu-vow-scroll',search:'?to=Tamu',hash:''},history:{replaceState:(_state,_title,url)=>actions.push(['hash',url])}}).component('components/ScrollExperience.tsx');
    Scroll({prefix:"bv",sections:[{id:'cover',title:'Cover'},{id:'greeting',title:'Welcome'}],renderSection:()=>null,renderHeader:value=>{control=value;return null;}});
    control.navigate('greeting',true);assert.deepEqual(actions[0],['event','invitation-open']);assert.deepEqual(actions[1],['scroll',reduced?'instant':'smooth']);assert.ok(actions.at(-1)[1].endsWith('?to=Tamu#bv-greeting'));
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
  Scroll({prefix:"bv",sections:[{id:'gallery',title:'Gallery'}],renderSection:()=>null,renderHeader:()=>null});
  const cleanup=effects[1]();assert.equal(options.threshold,0);assert.equal(node.attributes['data-bv-state'],'pending');
  observerCallback([{target:node,isIntersecting:true,intersectionRatio:.001}]);assert.equal(node.attributes['data-bv-state'],'shown');
  media.matches=true;change();assert.equal(node.attributes['data-bv-state'],undefined);cleanup();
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
  const Interactive=modules({react:fakeReact}).component('components/sections/GallerySection.tsx'),wrapper=Interactive({photos,locale:'en'}),gallery=find(wrapper,node=>typeof node.type==='function'&&node.props?.prefix),tree=gallery.type(gallery.props),image=find(tree,node=>node.props?.className==='bv-lightbox-image');
  image.props.onPointerDown({pointerType:'touch',isPrimary:true,clientX:150,clientY:20});image.props.onPointerUp({clientX:40,clientY:25});assert.deepEqual(changes,[1]);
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

test('story chapters use their own customer photos once, preserve wording and omit empty image frames',()=>{
  const Render=modules().component('components/RenderSection.tsx'),config=example();
  config.gallery=[];
  config.loveStory=[{chapter:'Pertemuan kami',year:'2021',description:'Cerita pribadi <script>aman</script>',image:'/our-first-meeting.webp'},{chapter:'Memilih selamanya',year:'2026',description:'Bersama keluarga',image:''}];
  const html=renderToStaticMarkup(React.createElement(Render,{id:'lovestory',config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}}));
  assert.equal((html.match(/src="\/our-first-meeting.webp"/g)??[]).length,1);
  assert.match(html,/Cerita pribadi &lt;script&gt;aman&lt;\/script&gt;/);
  assert.match(html,/Memilih selamanya/);assert.doesNotMatch(html,/src=""/);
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
  assert.ok(html.includes('Pavilion Nocturne'));assert.doesNotMatch(html,/bv-audio-card|ov-audio-card/);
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
  assert.equal(sectionFromHash('#bv-rsvp',['rsvp'],'bv'),'rsvp');assert.equal(sectionFromHash('#iv-rsvp',['rsvp'],'bv'),null);assert.equal(sectionFromHash('#bv-rsvp',['rsvp'],'[x]'),null);
});

test('ceremony and reception each navigate to their own edited venue without a repeated location section',()=>{
  const config=example(),Render=modules().component('components/RenderSection.tsx');
  config.events.akad.mapsUrl='https://www.google.com/maps/?q=akad-test';config.events.resepsi.mapsUrl='https://www.google.com/maps/?q=resepsi-test';
  for(const id of ['akad','resepsi']){
    const html=renderToStaticMarkup(React.createElement(Render,{id,config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}}));
    assert.ok(html.includes(config.events[id].mapsUrl));assert.doesNotMatch(html,/#bv-location/);assert.match(html,/noopener noreferrer/);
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

test('static attire references retain custom guidance and distinguish two named colors with the same hue',()=>{
  const config=example();config.dressCode={theme:'Tenun <keluarga>',description:'Busana nyaman pilihan kami.',avoid:['Neon'],colors:[{hex:'#294962',name:'Navy'},{hex:'#294962',name:'Biru keluarga'},{hex:'url(unsafe)',name:'Unsafe'}]};
  const display=staticDressCodeRuntime(React,runtime('react/jsx-runtime'));
  const Dress=modules({'react/jsx-runtime':display}).component('components/sections/DressCodeSection.tsx');
  const html=renderToStaticMarkup(React.createElement(Dress,{config,locale:'en'}));
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,2);
  assert.match(html,/Navy/);assert.match(html,/Biru keluarga/);
  assert.doesNotMatch(html,/<button|aria-pressed|role="status"/);
  for(const text of ['Tenun &lt;keluarga&gt;','Busana nyaman pilihan kami.','Neon','Please avoid'])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/url\(unsafe\)|Unsafe/);
});

test('new engraving assets belong to Warisan while basic invitations retain their static illustrations',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const render=()=>renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Tamu',submitResponse:async()=>{}}));
  for(const key of ['magnolia','ribbon','swallow'])assert.ok(render().includes(`bleu-${key}-v2.webp`),key);
  config.entitlements.customStyle=false;
  const basic=render();assert.doesNotMatch(basic,/bleu-(?:magnolia|ribbon|swallow)-v2.webp/);assert.match(basic,/ink-botanical.webp/);
});

function ornamentFixture(){
  const listeners=new Map(),shellListeners=new Map(),changes=new Map(),observers=[],mutations=[],section={dataset:{},removeAttribute(){delete this.dataset.bvVisible;}};
  const doc={hidden:false,documentElement:{dataset:{rimbaOpening:'closed'}},addEventListener:(key,fn)=>listeners.set(key,fn),removeEventListener:key=>listeners.delete(key)};
  const media={matches:false,addEventListener:(key,fn)=>changes.set(key,fn),removeEventListener:key=>changes.delete(key)};
  const host={document:doc,parent:{},matchMedia:()=>media,IntersectionObserver:class{constructor(fn){this.callback=fn;observers.push(this);}observe(){}disconnect(){this.stopped=true;}},MutationObserver:class{constructor(fn){this.callback=fn;mutations.push(this);}observe(){}disconnect(){this.stopped=true;}}};
  const shell={dataset:{},querySelector:()=>({}),querySelectorAll:selector=>selector==='video'?[]:[section],contains:node=>node.inside===true,addEventListener:(key,fn)=>shellListeners.set(key,fn),removeEventListener:key=>shellListeners.delete(key)};
  return {doc,media,host,shell,section,listeners,shellListeners,changes,observers,mutations};
}

test('Warisan engraving motion follows opening, visible sections, video and reduced motion with full cleanup',()=>{
  const {mountBleuOrnaments}=modules().load(path.join(source,'src/lib/useBleuOrnaments.ts')),f=ornamentFixture(),stop=mountBleuOrnaments(f.shell,true,f.host);
  assert.equal(f.shell.dataset.bvAmbient,'paused');f.observers[0].callback([{target:f.section,isIntersecting:true}]);assert.equal(f.section.dataset.bvVisible,'true');
  f.doc.documentElement.dataset.rimbaOpening='open';f.mutations[0].callback();assert.equal(f.shell.dataset.bvAmbient,'running');
  const video={tagName:'VIDEO',inside:true};f.shellListeners.get('play')({target:video,type:'play'});assert.equal(f.shell.dataset.bvAmbient,'paused');f.shellListeners.get('pause')({target:video,type:'pause'});assert.equal(f.shell.dataset.bvAmbient,'running');
  f.listeners.get('invitation-video-play')();assert.equal(f.shell.dataset.bvAmbient,'paused');f.listeners.get('invitation-video-stop')();assert.equal(f.shell.dataset.bvAmbient,'running');
  f.doc.hidden=true;f.listeners.get('visibilitychange')();assert.equal(f.shell.dataset.bvAmbient,'paused');f.doc.hidden=false;
  f.media.matches=true;f.changes.get('change')();assert.equal(f.shell.dataset.bvAmbient,'paused');assert.equal(f.section.dataset.bvVisible,undefined);
  stop();assert.equal(f.listeners.size,0);assert.equal(f.shellListeners.size,0);assert.equal(f.changes.size,0);assert.equal(f.mutations[0].stopped,true);
  f.observers[0].callback([{target:f.section,isIntersecting:true}]);assert.equal(f.section.dataset.bvVisible,undefined);
});

test('basic, private or unsupported engraving motion never installs a running scene',()=>{
  const {mountBleuOrnaments}=modules().load(path.join(source,'src/lib/useBleuOrnaments.ts'));
  for(const type of ['disabled','reduced','unsupported']){
    const f=ornamentFixture();if(type==='reduced')f.media.matches=true;if(type==='unsupported')delete f.host.IntersectionObserver;
    const stop=mountBleuOrnaments(f.shell,type!=='disabled',f.host);assert.equal(f.shell.dataset.bvAmbient,'paused');assert.equal(f.observers.length,0);stop();
  }
});

test('the three delivered Warisan engravings retain their provenance, true alpha and compact payload',async()=>{
  const sharp=runtime('sharp'),manifest=JSON.parse(fs.readFileSync(path.join(source,'refinement-assets.manifest.json'),'utf8'));
  assert.deepEqual(manifest.assets.map(asset=>asset.key),['magnolia','ribbon','swallow']);let total=0;
  for(const asset of manifest.assets){
    const file=path.join(source,asset.path),data=fs.readFileSync(file),original=fs.readFileSync(path.join(source,asset.original));
    assert.equal(data.length,asset.bytes);total+=data.length;
    assert.equal(createHash('sha256').update(data).digest('hex'),asset.sha256);assert.equal(createHash('sha256').update(original).digest('hex'),asset.originalSha256);
    assert.equal(asset.generation.tool,'image_gen (built-in)');assert.equal(asset.licenseStatus,'generated');assert.ok(asset.generation.prompt.length>100);
    const meta=await sharp(file).metadata(),stats=await sharp(file).stats();
    assert.equal(meta.width,asset.width);assert.equal(meta.height,asset.height);assert.equal(meta.hasAlpha,true);assert.equal(stats.channels[3].min,0);
  }
  assert.ok(total<200_000,`Additional image payload: ${total}`);
});

function rundownFixture(){
  const style=()=>({values:new Map(),setProperty(key,value){this.values.set(key,value)},removeProperty(key){this.values.delete(key)}});
  const centers=[37,155,361],dots=centers.map((_,index)=>({style:style(),getBoundingClientRect:()=>({top:1000+centers[index]-4,height:8})})),branches=centers.map(()=>({style:style()}));
  const timeline={dataset:{},style:style(),closest:selector=>selector==='.bv-scroll'?{getBoundingClientRect:()=>({top:0,bottom:844})}:{dataset:{mode:'public'}},querySelectorAll:selector=>selector==='.bv-agenda-marker'?dots:branches,getBoundingClientRect:()=>({top:1000,bottom:1600}),removeAttribute(){delete this.dataset.bvRundown}};
  const observers=[],resizes=[],mutations=[],listeners=new Map(),changes=new Map(),media={matches:false,addEventListener:(key,fn)=>changes.set(key,fn),removeEventListener:key=>changes.delete(key)};
  const doc={documentElement:{dataset:{rimbaOpening:'closed'}},addEventListener:(key,fn)=>listeners.set(key,fn),removeEventListener:key=>listeners.delete(key)};
  const host={document:doc,matchMedia:()=>media,IntersectionObserver:class{constructor(fn){this.callback=fn;observers.push(this)}observe(){}disconnect(){this.stopped=true}},ResizeObserver:class{constructor(fn){this.callback=fn;resizes.push(this)}observe(){}disconnect(){this.stopped=true}},MutationObserver:class{constructor(fn){this.callback=fn;mutations.push(this)}observe(){}disconnect(){this.stopped=true}}};
  return {timeline,dots,branches,centers,media,doc,host,observers,resizes,mutations,listeners,changes};
}

test('rundown dots follow the drawn line at their actual positions, including unequal event heights',()=>{
  const {mountRundownDraw}=modules().load(path.join(source,'src/lib/useRundownDraw.ts')),f=rundownFixture(),stop=mountRundownDraw(f.timeline,true,f.host);
  assert.equal(f.timeline.dataset.bvRundown,'pending');f.observers[0].callback([{isIntersecting:true}]);assert.equal(f.timeline.dataset.bvRundown,'pending','cover still closed');
  f.doc.documentElement.dataset.rimbaOpening='open';f.mutations[0].callback();assert.equal(f.timeline.dataset.bvRundown,'drawing');
  const top=parseFloat(f.timeline.style.values.get('--bv-rail-top')),height=parseFloat(f.timeline.style.values.get('--bv-rail-height')),duration=parseFloat(f.timeline.style.values.get('--bv-draw-duration'));
  assert.ok(height>0);assert.ok(duration>=2200);assert.ok(top<f.centers[0]);assert.ok(top+height>f.centers.at(-1));
  for(let i=0;i<f.dots.length;i++){
    const delay=parseFloat(f.dots[i].style.values.get('--bv-dot-delay'));
    assert.equal(delay,Math.round((f.centers[i]-top)/height*duration));
    assert.ok(parseFloat(f.branches[i].style.values.get('--bv-branch-delay'))>=delay);
  }
  f.centers[2]=480;f.resizes[0].callback();assert.ok(parseFloat(f.timeline.style.values.get('--bv-rail-height'))>height);
  f.media.matches=true;f.changes.get('change')();assert.equal(f.timeline.dataset.bvRundown,undefined);assert.equal(f.observers[0].stopped,true);
  stop();assert.equal(f.listeners.size,0);assert.equal(f.changes.size,0);assert.equal(f.resizes[0].stopped,true);assert.equal(f.mutations[0].stopped,true);
  f.observers[0].callback([{isIntersecting:true}]);assert.equal(f.timeline.dataset.bvRundown,undefined);
});

test('disabled, reduced and unsupported rundown drawing leaves the complete line and dots visible',()=>{
  const {mountRundownDraw}=modules().load(path.join(source,'src/lib/useRundownDraw.ts'));
  for(const mode of ['off','reduced','unsupported']){
    const f=rundownFixture();if(mode==='reduced')f.media.matches=true;if(mode==='unsupported')delete f.host.IntersectionObserver;
    const stop=mountRundownDraw(f.timeline,mode!=='off',f.host);assert.equal(f.timeline.dataset.bvRundown,undefined);assert.equal(f.observers.length,0);stop();
  }
});

test('a saved public preview that bypasses its cover still draws the itinerary',()=>{
  const {mountRundownDraw}=modules().load(path.join(source,'src/lib/useRundownDraw.ts')),f=rundownFixture();
  f.doc.documentElement.dataset.rimbaOpening='bypass';const stop=mountRundownDraw(f.timeline,true,f.host);
  f.observers[0].callback([{isIntersecting:true}]);assert.equal(f.timeline.dataset.bvRundown,'drawing');stop();
});
