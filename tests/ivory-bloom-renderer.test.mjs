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

test('Ivory uses the Linen Vow logo component and keeps edited closing copy and sharing',()=>{
  const Closing=modules().component('components/sections/ClosingSection.tsx'),config=example();
  const Logo=modules().load(path.resolve('resources/invitations/_shared/components/RimbaLogo.tsx')).default;
  config.closing.text='Terima kasih keluarga kami.';config.shareUrl='https://example.test/our-wedding';
  for(const locale of ['id','en']){
    const html=renderToStaticMarkup(React.createElement(Closing,{config,locale,mode:'public'}));
    const footer=html.match(/<footer\b[^>]*aria-label="Rimba Digital"[^>]*>(.*?)<\/footer>/s)?.[1];
    assert.equal(footer,renderToStaticMarkup(React.createElement(Logo)));
    assert.match(html,/Terima kasih keluarga kami/);assert.match(html,locale==='en'?/Share invitation/:/Bagikan undangan/);
    assert.doesNotMatch(html,/Dibuat oleh|Made by/);
  }
});

test('dresscode keeps every named colour and translated instruction while rejecting CSS URLs',()=>{
  const Dress=modules().component('components/sections/DressCodeSection.tsx'),config=example();
  config.dressCode={theme:'Ivory <keluarga>',description:'Busana & kenangan.',colors:Array.from({length:9},(_,i)=>({name:'Pilihan '+i,hex:i===8?'url(https://tracker.invalid/pixel)':'#abc'})),avoid:['Neon <terang>','Motif ramai']};
  for(const locale of ['id','en']){
    const html=renderToStaticMarkup(React.createElement(Dress,{config,locale}));
    assert.match(html,/Ivory &lt;keluarga&gt;/);assert.match(html,/Busana &amp; kenangan/);
    for(const color of config.dressCode.colors)assert.ok(html.includes(color.name));
    assert.match(html,/Neon &lt;terang&gt;/);assert.match(html,locale==='en'?/Please avoid/:/Mohon hindari/);
    assert.match(html,locale==='en'?/Color unavailable/:/Warna belum tersedia/);
    assert.doesNotMatch(html,/tracker\.invalid|>\s*#abc\s*<|data-ib-state="pending"/);
  }
});

test('empty dresscode fields omit empty panels and valid colours remain selectable',()=>{
  const config=example(),Dress=modules().component('components/sections/DressCodeSection.tsx');
  config.dressCode={theme:' ',description:' ',colors:[{name:' ',hex:''}],avoid:[' ','']};
  const html=renderToStaticMarkup(React.createElement(Dress,{config,locale:'en'}));
  assert.match(html,/>Dress code<\/h2>/);assert.doesNotMatch(html,/class="iv-swatches"|class="iv-dresscode-avoid"|class="iv-dresscode-description"/);
  const selections=[],Interactive=modules({react:{...React,useState:()=>['',value=>selections.push(value)]}}).component('components/sections/DressCodeSection.tsx');
  const chosen=example();const tree=Interactive({config:chosen,locale:'en'});
  find(tree,node=>node.type==='button'&&node.props['aria-pressed']===false).props.onClick();
  assert.deepEqual(selections,[chosen.dressCode.colors[0].hex]);
});

test('each section has a visual entrance while RSVP, media controls and logo remain outside slow animation',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu',videoUrl:'/film.webm',submitResponse:async()=>{}}));
  const sections=[...html.matchAll(/<section\b[^>]*id="iv-[^"]+"[^>]*>/g)];assert.ok(sections.length>=10);
  sections.forEach((section,index)=>assert.match(html.slice(section.index,sections[index+1]?.index??html.length),/data-ib-reveal=/));
  const form=html.match(/<form\b[^>]*>[\s\S]*?<\/form>/)?.[0];assert.ok(form);assert.doesNotMatch(form,/data-ib-reveal|data-ib-state/);
  assert.match(html,/<video[^>]*controls=""/);assert.doesNotMatch(html,/<video[^>]*data-ib-reveal/);
  assert.doesNotMatch(html,/data-ib-state="pending"/);
  assert.doesNotMatch(html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0]??'',/data-ib-reveal/);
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
  assert.equal(sectionFromHash('#iv-rsvp',['cover','rsvp']),'rsvp');assert.equal(sectionFromHash('#iv-<script>',['cover','rsvp']),null);assert.equal(sectionFromHash('#iv-admin',['cover','rsvp']),null);
});

test('free-text itinerary preserves customer wording and recognizes optional times without inventing events',()=>{
  assert.deepEqual(agendaItems({akad:[{time:'',title:'09.00 Akad\nDoa keluarga'}],resepsi:[{time:'18:00',title:'Jamuan'}]}),[{time:'09.00',title:'Akad'},{time:'',title:'Doa keluarga'},{time:'18:00',title:'Jamuan'}]);
});

test('the complete master is a continuous page with accessible section anchors and no slideshow controls',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu Tercinta',videoUrl:'/film.webm',submitResponse:async()=>{}}));
  for(const text of ['data-iv-scroll','id="iv-cover"','id="iv-greeting"','id="iv-rsvp"','Tamu Tercinta','iv-music','iv-language','iv-preview-palette'])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/<header|<nav\b|iv-menu-button|iv-navigation|iv-cover-preview-header/);
  assert.doesNotMatch(html,/rimba-slideshow|master-navigation|inert=|data-slide-id=/);
  assert.doesNotMatch(html,/data-iv-state="pending"/,'SSR and unsupported observers keep content visible');
});

test('venue artwork uses its own illustration or an assigned location photo while preserving the map',()=>{
  const Render=modules().component('components/RenderSection.tsx'),config=example();
  const render=config=>renderToStaticMarkup(React.createElement(Render,{id:'location',config,locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{},navigate(){}}));
  const original=render(config);
  assert.match(original,/ivory-celebration-garden\.webp/);
  assert.match(original,/Ilustrasi taman perayaan/);
  assert.ok(original.includes(config.events.akad.venue));
  assert.ok(original.includes(config.events.akad.mapsUrl.replace(/&/g,'&amp;')));
  assert.doesNotMatch(original,/iv-venue-sketch|demo-couple\.webp/);
  config.sectionPhotos={location:[{src:'/uploads/venue.webp',alt:'Taman tempat acara kami'}]};
  const assigned=render(config);
  assert.match(assigned,/src="\/uploads\/venue\.webp"/);
  assert.match(assigned,/alt="Taman tempat acara kami"/);
  assert.doesNotMatch(assigned,/Ilustrasi taman perayaan/);
  config.sectionPhotos.location=[{src:'javascript:alert(1)',alt:'Unsafe'}];
  assert.match(render(config),/ivory-celebration-garden\.webp/);
});

test('scroll opening navigates within the reader, preserves guest query and requests audio only in the click gesture',()=>{
  for(const reduced of [false,true]){
    let control,ref=0;const effects=[],actions=[];
    const target={scrollIntoView:options=>actions.push(['scroll',options.behavior]),focus:options=>actions.push(['focus',options.preventScroll])};
    const pane={querySelector:selector=>selector==='#iv-greeting'?target:null};
    const fakeReact={...React,useRef:initial=>({current:ref++===0?pane:initial}),useState:initial=>[initial,()=>{}],useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
    const Scroll=modules({react:fakeReact},{matchMedia:()=>({matches:reduced}),document:{dispatchEvent:event=>actions.push(['event',event.type])},CustomEvent:class{constructor(type){this.type=type;}},location:{pathname:'/renderers/ivory-bloom-scroll',search:'?to=Tamu',hash:''},history:{replaceState:(_state,_title,url)=>actions.push(['hash',url])}}).component('components/ScrollExperience.tsx');
    Scroll({sections:[{id:'cover',title:'Cover'},{id:'greeting',title:'Welcome'}],renderSection:()=>null,renderHeader:value=>{control=value;return null;}});
    control.navigate('greeting',true);assert.deepEqual(actions[0],['event','invitation-open']);assert.deepEqual(actions[1],['scroll',reduced?'instant':'smooth']);assert.ok(actions.at(-1)[1].endsWith('?to=Tamu#iv-greeting'));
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
  Scroll({sections:[{id:'gallery',title:'Gallery'}],renderSection:()=>null,renderHeader:()=>null});
  const cleanup=effects[1]();assert.equal(options.threshold,0);assert.equal(node.attributes['data-iv-state'],'pending');
  observerCallback([{target:node,isIntersecting:true,intersectionRatio:.001}]);assert.equal(node.attributes['data-iv-state'],'shown');
  media.matches=true;change();assert.equal(node.attributes['data-iv-state'],undefined);cleanup();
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
  assert.equal((html.match(/data-minimalist-thumb=/g)??[]).length,35);assert.ok(html.includes('/photos/34'));
  const changes=[],fakeReact={...React,useEffect(){},useRef:initial=>({current:initial}),useState:()=>[0,value=>changes.push(value)]};
  const Interactive=modules({react:fakeReact}).component('components/sections/GallerySection.tsx'),wrapper=Interactive({photos,locale:'en'}),gallery=find(wrapper,node=>typeof node.type==='function'&&node.props?.prefix),tree=gallery.type(gallery.props),image=find(tree,node=>node.props?.className==='iv-lightbox-image');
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

test('audio waits for a guest gesture, pauses for video, and pauses when the tab is hidden',async()=>{
  const effects=[],listeners=new Map(),actions=[];let hidden=false;
  const fakeReact={...React,useRef:()=>({current:{play:async()=>actions.push('play'),pause:()=>actions.push('pause')}}),useState:initial=>[initial,()=>{}],useEffect:fn=>effects.push(fn)};
  const document={get hidden(){return hidden;},addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)};
  const Music=modules({react:fakeReact},{document}).component('components/MusicPlayer.tsx');Music({src:'/audio/demo.wav',locale:'en'});const cleanup=effects[0]();assert.deepEqual(actions,[]);await listeners.get('invitation-open')();listeners.get('invitation-video-play')();hidden=true;listeners.get('visibilitychange')();assert.deepEqual(actions,['play','pause','pause']);cleanup();assert.equal(listeners.size,0);
});

