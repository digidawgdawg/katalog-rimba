import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { accentInk, appearanceVariables, calendarUrl, visibleSections, readingProgress, activeSection, sectionFromHash, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/adat/nusa-pranaya/src/lib/presentation.mjs';
import { weddingCalendar } from '../resources/invitations/_shared/lib/wedding-calendar.mjs';


const root = path.resolve(import.meta.dirname, '..');

const source = path.join(root, 'resources/invitations/themes/adat/nusa-pranaya');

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

test('Nusa attire keeps editable guidance and independent textile selections with readable empty states',()=>{
  const config=example(),changes=[];
  config.dressCode={theme:'Tenun <keluarga>',description:'Busana pilihan keluarga kami.',colors:[{name:'Cocoa pertama',hex:'#4F3A25'},{name:'Cocoa kedua',hex:'#4F3A25'},{name:'Sage pendek',hex:'#ABC'},{name:'Warna keluarga',hex:'url(unsafe)'}],avoid:[]};
  const Dress=modules({react:{...React,useState:()=>['1:#4f3a25:Cocoa kedua',value=>changes.push(value)]}}).component('components/sections/DressCodeSection.tsx');
  const tree=Dress({config,locale:'id'}),html=renderToStaticMarkup(tree);
  assert.match(html,/np-attire-card/);assert.match(html,/tenun-border.svg/);assert.match(html,/Tenun &lt;keluarga&gt;/);assert.match(html,/Busana pilihan keluarga kami/);
  assert.match(html,/Sage pendek/);assert.match(html,/Warna keluarga/);assert.doesNotMatch(html,/url\(unsafe\)|Mohon hindari/);
  assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1);assert.match(html,/Warna dipilih: Cocoa kedua/);
  find(tree,node=>node.type==='button'&&node.props['aria-pressed']===true).props.onClick();assert.deepEqual(changes,['1:#4f3a25:Cocoa kedua']);
  config.dressCode={theme:'',description:'',colors:[],avoid:[]};
  const empty=renderToStaticMarkup(React.createElement(modules().component('components/sections/DressCodeSection.tsx'),{config,locale:'en'}));assert.doesNotMatch(empty,/role="group"|role="status"|Please avoid/);
});

test('Nusa rundown has one normalized path and preserves arbitrary event wording without empty connectors',()=>{
  const config=example(),Agenda=modules().component('components/sections/AgendaSection.tsx');
  config.rundown={akad:[{time:'09.00',title:'Akad keluarga <aman>'}],resepsi:[{time:'',title:'Doa bersama'}]};
  const html=renderToStaticMarkup(React.createElement(Agenda,{config,locale:'id'}));
  assert.equal((html.match(/class="np-agenda-path"/g)||[]).length,1);assert.match(html,/pathLength="1"/);assert.match(html,/<time>09.00<\/time>/);assert.match(html,/Akad keluarga &lt;aman&gt;/);assert.match(html,/Doa bersama/);
  config.rundown.resepsi=[];
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Agenda,{config,locale:'id'})),/np-agenda-path/);
});

test('Nusa footer ships the original local R monogram and renders it without visible attribution',()=>{
  assert.ok(fs.existsSync(path.join(source,'public/icon.png')),'the footer mask image must ship with the master');
  assert.deepEqual(fs.readFileSync(path.join(root,'public/assets/renderers/nusa-pranaya/icon.png')),fs.readFileSync(path.join(source,'public/icon.png')));
  const Closing=modules().component('components/sections/ClosingSection.tsx');
  for(const locale of ['id','en']){
    const html=renderToStaticMarkup(React.createElement(Closing,{config:example(),locale,mode:'catalog'})),footer=html.match(/<footer[^>]*aria-label="Rimba Digital"[^>]*>(.*?)<\/footer>/s);
    assert.ok(footer);assert.match(footer[1],/aria-label="Rimba Digital"/);assert.equal(footer[1].replace(/<[^>]*>/g,'').trim(),'');
  }
});

test('timeline geometry joins the actual row centers and refuses an empty or invalid connector',()=>{
  const {agendaPath}=modules().load(path.join(source,'src/components/AgendaTimeline.tsx'));
  assert.equal(agendaPath([{x:4.5,y:13.5},{x:4.5,y:75.5},{x:4.5,y:180.5}]),'M4.5 13.5 L4.5 75.5 L4.5 180.5');
  assert.equal(agendaPath([]),'');assert.equal(agendaPath([{x:4.5,y:13.5}]),'');
  assert.equal(agendaPath([{x:4.5,y:13.5},{x:4.5,y:13.5}]),'');
  assert.equal(agendaPath([{x:4.5,y:13.5},{x:4.5,y:NaN}]),'');
});

test('Nusa Pranaya renders its own textile border, palm art and edited portrait and edited cover data without floating controls',()=>{
  const config=example();
  const Cover=modules().component('components/sections/CoverSection.tsx');
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:config.couple,weddingDate:config.weddingDate,heroSrc:'/customer/couple.webp',title:'Pernikahan keluarga',guest:'Keluarga <Alya>',locale:'id'}));
  assert.match(html,/tenun-border.svg/);assert.match(html,/palm-engraving.webp/);assert.match(html,/src="\/customer\/couple.webp"/);
  assert.match(html,/Lila/);assert.match(html,/Bima/);assert.match(html,/Keluarga &lt;Alya&gt;/);
  const Master=modules().component('components/MasterInvitation.tsx');
  const all=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu',videoUrl:'/film.webm',submitResponse:async()=>{}}));
  for(const id of['cover','couple','akad','resepsi','gallery','video','rsvp','extras','guestinfo','closing'])assert.ok(all.includes(`id="np-${id}"`));
  assert.doesNotMatch(all,/floating-controls|slideshow|src=""/);
  assert.match(all,/np-music/,'music can be paused inline in the cover');
});

test('Nusa Pranaya keeps readable sand and cocoa surfaces and validates only its own master identity',()=>{
  const c=example(),color=hex=>hex.slice(1).match(/../g).map(n=>parseInt(n,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  const ratio=(a,b)=>(Math.max(color(a),color(b))+.05)/(Math.min(color(a),color(b))+.05);
  assert.ok(ratio(c.theme.colors.text,c.theme.colors.bg)>=4.5);
  assert.ok(ratio('#FFF9EE',c.theme.colors.accent)>=4.5);
  assert.ok(ratio(c.theme.colors.textMuted,c.theme.colors.surface)>=4.5);
  const manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json')));
  assert.equal(manifest.category,'Adat');assert.equal(manifest.preview.package,'warisan');
  const validator=modules().load(path.join(source,'src/lib/validate-config.ts')).isInvitationConfig;
  assert.equal(validator(c),true);assert.equal(validator({...c,templateId:'bleu-vow-scroll'}),false);
});

function heritageMotionHarness(preference, deviceReduced=false, opening='open') {
  const effects=[],events=new Map(),paneEvents=new Map();let mediaChanged,enter,observerOptions,disconnected=0;
  const target={dataset:{},className:'np-copy',style:{setProperty(){},removeProperty(){}},matches:()=>false,getBoundingClientRect:()=>({top:1200}),contains:()=>false};
  const pane={getBoundingClientRect:()=>({bottom:844}),addEventListener:(name,fn)=>paneEvents.set(name,fn),removeEventListener:name=>paneEvents.delete(name)};
  const shell={dataset:{},querySelector:()=>pane,querySelectorAll:selector=>selector==='.np-section-inner,.np-cover-copy'?[{children:[target]}]:[]};
  let ref=0;const fakeReact={...React,useRef:initial=>({current:ref++===0?shell:initial}),useEffect:fn=>effects.push(fn)};
  const media={matches:deviceReduced,addEventListener:(_name,fn)=>{mediaChanged=fn;},removeEventListener(){}};
  const document={documentElement:{dataset:{rimbaOpening:opening}},addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
  const {useHeritageMotion}=modules({react:fakeReact},{document,matchMedia:()=>media,IntersectionObserver:class{constructor(callback,options){enter=callback;observerOptions=options;}observe(){}unobserve(){}disconnect(){disconnected++;}}}).load(path.join(source,'src/lib/useHeritageMotion.ts'));
  useHeritageMotion(preference,'cover,rsvp');const cleanup=effects[0]();
  return {target,shell,pane,media,document,events,paneEvents,cleanup,enter:entry=>enter(entry),changed:()=>mediaChanged(),options:()=>observerOptions,disconnected:()=>disconnected};
}

test('Nusa Pranaya motion respects explicit on/off, device preference and the real scroll reader',()=>{
  for(const [preference,device,enabled] of [[undefined,false,true],[undefined,true,false],[true,true,false],[false,false,false]]){
    const h=heritageMotionHarness(preference,device);
    assert.equal(h.shell.dataset.animation,enabled?'on':'off');
    assert.equal(h.target.dataset.npState,enabled?'pending':undefined);
    if(enabled){assert.equal(h.options().root,h.pane);h.enter([{target:h.target,isIntersecting:true}]);assert.equal(h.target.dataset.npState,'shown');h.media.matches=true;h.changed();assert.equal(h.target.dataset.npState,undefined);}
    h.cleanup();assert.equal(h.events.size,0);assert.equal(h.paneEvents.size,0);
  }
});

test('Nusa Pranaya waits for the opening gate and keyboard/focus never leave text hidden',()=>{
  const h=heritageMotionHarness(undefined,false,'closed');
  assert.equal(h.target.dataset.npState,undefined);
  h.events.get('invitation-open')();assert.equal(h.target.dataset.npState,undefined);
  h.document.documentElement.dataset.rimbaOpening='open';h.events.get('rimba-ambient-change')();assert.equal(h.target.dataset.npState,'pending');
  h.events.get('keydown')({key:'Tab'});assert.equal(h.target.dataset.npState,undefined);
  h.events.get('rimba-ambient-change')();assert.equal(h.target.dataset.npState,undefined,'keyboard reading must not become hidden again');h.target.contains=()=>true;h.paneEvents.get('focusin')({target:{}});assert.equal(h.target.dataset.npState,undefined);
  h.cleanup();assert.ok(h.disconnected()>0);
  for(const key of['ArrowDown','ArrowUp',' ']){
    const keyboard=heritageMotionHarness(undefined,false,'open');keyboard.events.get('keydown')({key});assert.equal(keyboard.target.dataset.npState,undefined);keyboard.cleanup();
  }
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
  assert.equal(sectionFromHash('#np-rsvp',['cover','rsvp'],'np'),'rsvp');assert.equal(sectionFromHash('#np-<script>',['cover','rsvp'],'np'),null);assert.equal(sectionFromHash('#np-admin',['cover','rsvp'],'np'),null);
});


test('free-text itinerary preserves customer wording and recognizes optional times without inventing events',()=>{
  assert.deepEqual(agendaItems({akad:[{time:'',title:'09.00 Akad\nDoa keluarga'}],resepsi:[{time:'18:00',title:'Jamuan'}]}),[{time:'09.00',title:'Akad'},{time:'',title:'Doa keluarga'},{time:'18:00',title:'Jamuan'}]);
});


test('scroll opening navigates within the reader, preserves guest query and requests audio only in the click gesture',()=>{
  for(const reduced of [false,true]){
    let control,ref=0;const effects=[],actions=[];
    const target={scrollIntoView:options=>actions.push(['scroll',options.behavior]),focus:options=>actions.push(['focus',options.preventScroll])};
    const pane={querySelector:selector=>selector==='#np-greeting'?target:null};
    const fakeReact={...React,useRef:initial=>({current:ref++===0?pane:initial}),useState:initial=>[initial,()=>{}],useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
    const Scroll=modules({react:fakeReact},{matchMedia:()=>({matches:reduced}),document:{dispatchEvent:event=>actions.push(['event',event.type])},CustomEvent:class{constructor(type){this.type=type;}},location:{pathname:'/renderers/nusa-pranaya',search:'?to=Tamu',hash:''},history:{replaceState:(_state,_title,url)=>actions.push(['hash',url])}}).component('components/ScrollExperience.tsx');
    Scroll({prefix:"np",sections:[{id:'cover',title:'Cover'},{id:'greeting',title:'Welcome'}],renderSection:()=>null,renderHeader:value=>{control=value;return null;}});
    control.navigate('greeting',true);assert.deepEqual(actions[0],['event','invitation-open']);assert.deepEqual(actions[1],['scroll',reduced?'instant':'smooth']);assert.ok(actions.at(-1)[1].endsWith('?to=Tamu#np-greeting'));
    const count=actions.length;control.navigate('unknown');assert.equal(actions.length,count);
  }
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
  const Interactive=modules({react:fakeReact}).component('components/sections/GallerySection.tsx'),wrapper=Interactive({photos,locale:'en'}),gallery=find(wrapper,node=>typeof node.type==='function'&&node.props?.prefix),tree=gallery.type(gallery.props),image=find(tree,node=>node.props?.className==='np-lightbox-image');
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
  assert.ok(html.includes(example().music.title));assert.doesNotMatch(html,/np-audio-card|ov-audio-card/);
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
  assert.equal(sectionFromHash('#np-rsvp',['rsvp'],'np'),'rsvp');assert.equal(sectionFromHash('#iv-rsvp',['rsvp'],'np'),null);assert.equal(sectionFromHash('#np-rsvp',['rsvp'],'[x]'),null);
});


test('ceremony and reception each navigate to their own edited venue without a repeated location section',()=>{
  const config=example(),Render=modules().component('components/RenderSection.tsx');
  config.events.akad.mapsUrl='https://www.google.com/maps/?q=akad-test';config.events.resepsi.mapsUrl='https://www.google.com/maps/?q=resepsi-test';
  for(const id of ['akad','resepsi']){
    const html=renderToStaticMarkup(React.createElement(Render,{id,config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}}));
    assert.ok(html.includes(config.events[id].mapsUrl));assert.doesNotMatch(html,/#np-location/);assert.match(html,/noopener noreferrer/);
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
