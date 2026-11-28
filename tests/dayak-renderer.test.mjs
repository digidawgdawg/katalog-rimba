import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { appearanceVariables, calendarUrl, agendaItems, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/adat/dayak/src/lib/presentation.mjs';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/adat/dayak');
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

test('Dayak renders every Pavilion content section in a continuous reader using local supplied artwork',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu Istimewa',videoUrl:'/film.webm',submitResponse:async()=>{}}));
  for(const id of ['cover','greeting','couple','lovestory','akad','resepsi','dresscode','gallery','video','rsvp','gift','rundown','turut','closing'])assert.ok(html.includes(`data-slide-id="${id}"`),id);
  for(const name of ['dayak-opening-v2.webp','dayak-portrait-spray-v2.webp','dayak-forest-leaf-v2.webp','dayak-crown.webp','dayak-bouquet.webp','dayak-corners.webp','dayak-riverside.webp','dayak-betang.webp','dayak-foliage.webp','Tamu Istimewa'])assert.ok(html.includes(name),name);
  assert.doesNotMatch(html,/dayak-frame\.webp|dayak-gateway\.webp/);
  assert.doesNotMatch(html,/<nav\b|iv-header|ov-header|assets-themes\.rimba\.io|src=""/);
});

test('Dayak shows only configured package features and authorized video while keeping an empty gallery readable',()=>{
  const {visibleSections}=modules().load(path.join(source,'src/components/MasterInvitation.tsx')),config=example();
  config.entitlements={...config.entitlements,story:false,video:false,customStyle:false,shipping:false};config.bankAccounts=[];config.gallery=[];
  config.sections.order=['cover','gallery','unknown','video','gift','rundown','turut','lovestory','gallery','closing'];
  assert.deepEqual(Array.from(visibleSections(config,'/film.webm')),['cover','gallery','closing']);
  config.entitlements.video=true;assert.deepEqual(Array.from(visibleSections(config,'/film.webm')),['cover','gallery','video','closing']);
  config.sections.enabled.video=false;assert.deepEqual(Array.from(visibleSections(config,'/film.webm')),['cover','gallery','closing']);
});

test('the Dayak boundary validates identity, shipping data and package metadata',()=>{
  const {isInvitationConfig}=modules().load(path.join(source,'src/lib/validate-config.ts'));
  assert.equal(isInvitationConfig(example()),true);
  assert.equal(isInvitationConfig({...example(),templateId:'pavilion-romance'}),false);
  assert.equal(isInvitationConfig({...example(),entitlements:{story:true}}),false);
  assert.equal(isInvitationConfig({...example(),giftShipping:{recipient:'A',address:42,notes:''}}),false);
});

test('private customer media stays empty and edited text is escaped in every Dayak section',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  config.gallery=[];config.couple.bride.photo='';config.couple.groom.photo='';config.music={src:'',file:''};config.couple.bride.name='<script>alert(1)</script>';
  config.loveStory=[{chapter:'Kisah keluarga kami',year:'',description:'Cerita pelanggan.',image:''}];
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'private',guest:'Keluarga',submitResponse:async()=>{}}));
  assert.match(html,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html,/Kisah keluarga kami/);
  assert.doesNotMatch(html,/<script|\/images\/demo-|<audio|<video|src=""/);
  assert.match(html,/data-motion="on"/);
});

test('Dayak album exposes every safe photo in two rows and clone-free clicks preserve the original index',()=>{
  const photos=Array.from({length:35},(_,i)=>({src:'/photos/'+i,alt:'Memory '+i}));
  photos.splice(4,0,{src:'javascript:alert(1)',alt:'Unsafe'});
  const Gallery=modules().component('components/sections/GallerySection.tsx');
  const html=renderToStaticMarkup(React.createElement(Gallery,{photos,locale:'en'}));
  assert.equal((html.match(/data-dayak-row=/g)??[]).length,2);
  assert.equal((html.match(/class="dy-album-photo"/g)??[]).length,35);
  assert.match(html,/\/photos\/34/);assert.doesNotMatch(html,/javascript:|Unsafe/);
  const opened=[],fakeReact={...React,useRef:initial=>({current:initial}),useState:initial=>[initial,()=>{}],useEffect(){}};
  const {DayakAlbum}=modules({react:fakeReact}).load(path.join(source,'src/components/sections/GallerySection.tsx'));
  const tree=DayakAlbum({photos:photos.filter(photo=>photo.src.startsWith('/')),isOpen:false,locale:'en',openPhoto:index=>opened.push(index)});
  find(tree,node=>node.props?.['data-photo']===34).props.onClick({currentTarget:{}});
  assert.deepEqual(opened,[34]);
});

test('Dayak catalog RSVP remains a simulation and live RSVP waits for the server acknowledgement',async()=>{
  for(const mode of ['catalog','private','public']){
    const values=['Tamu','yes',2,'Selamat!','idle',''],changes=[];let index=0,calls=0,finish;
    const fakeReact={...React,useRef:()=>({current:false}),useState:()=>{const key=index++;return[values[key],value=>changes.push([key,value])];}};
    const Form=modules({react:fakeReact}).component('components/sections/RSVPSection.tsx');
    const tree=Form({locale:'en',mode,guest:'Tamu',submitResponse:()=>{calls++;return new Promise(resolve=>{finish=resolve;});}});
    const pending=find(tree,node=>node.type==='form').props.onSubmit({preventDefault(){}});
    if(mode==='public'){assert.equal(calls,1);assert.equal(changes.some(([key,value])=>key===4&&value==='saved'),false);finish();}
    await pending;
    if(mode!=='public')assert.equal(calls,0);
    assert.equal(changes.some(([key,value])=>key===4&&value==='saved'),mode!=='private');
  }
});

test('all optimized Dayak assets match their manifest and supplied PNG files remain available',()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(source,'assets.manifest.json'),'utf8'));
  for(const asset of manifest.assets){const data=fs.readFileSync(path.join(source,asset.path));assert.equal(data.length,asset.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),asset.sha256);}
  assert.equal(fs.readdirSync(path.join(source,'assets/source')).filter(file=>file.endsWith('.png')).length,5);
  assert.equal(manifest.assets.filter(asset=>asset.licenseStatus==='user-provided'&&asset.transparent).length,4);
});

test('long couple names move below the cover frame and remain complete and escaped',()=>{
  const Cover=modules().component('components/sections/CoverSection.tsx'),config=example();
  config.couple.groom.name='Andra Pradipta dan Keluarga';config.couple.bride.name='Mishel Anindita <Keluarga>';
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:config.couple,weddingDate:config.weddingDate,heroSrc:'/couple.webp'}));
  assert.match(html,/dy-cover-extended/);assert.match(html,/Andra Pradipta dan Keluarga/);assert.match(html,/Mishel Anindita &lt;Keluarga&gt;/);
  assert.equal((html.match(/<h1/g)??[]).length,1);
});


function motionFixture(photoCount=0){
  const element=(top=0,kind='')=>({dataset:kind?{dyReveal:kind}:{},style:{values:new Map(),setProperty(k,v){this.values.set(k,v)},removeProperty(k){this.values.delete(k)}},attributes:new Set(),setAttribute(k){this.attributes.add(k)},removeAttribute(k){this.attributes.delete(k);if(k==='data-dy-active')delete this.dataset.dyActive},getBoundingClientRect:()=>({top,bottom:800})});
  const heading=element(20,'heading'),photo=element(1000,'photo'),rows=[element(1000,'album-first'),element(1000,'album-second')],section=element(),targets=[heading,photo,...rows];
  const events=new Map(),mediaEvents=new Map(),shellEvents=new Map(),observers=[],mutations=[],frames=new Map(),photos=Array.from({length:photoCount},()=>element()),videos=[];let frameId=0;
  const pane=element();pane.querySelector=()=>photoCount?element():null;pane.querySelectorAll=()=>photos;
  const doc={hidden:false,documentElement:{dataset:{rimbaOpening:'closed'}},addEventListener:(key,cb)=>events.set(key,cb),removeEventListener:key=>events.delete(key)};
  const media={matches:false,addEventListener:(key,cb)=>mediaEvents.set(key,cb),removeEventListener:key=>mediaEvents.delete(key)};
  const host={document:doc,matchMedia:()=>media,parent:{},requestAnimationFrame:cb=>{frames.set(++frameId,cb);return frameId},cancelAnimationFrame:id=>frames.delete(id),MutationObserver:class{constructor(callback){this.callback=callback;mutations.push(this);}observe(){}disconnect(){this.disconnected=true;}},IntersectionObserver:class{constructor(callback){this.callback=callback;this.nodes=new Set();this.disconnected=false;observers.push(this)}observe(node){this.nodes.add(node)}unobserve(node){this.nodes.delete(node)}disconnect(){this.disconnected=true;this.nodes.clear()}}};
  const shell={dataset:{},querySelector:()=>pane,querySelectorAll:selector=>selector==='[data-dy-reveal]'?targets:selector==='video'?videos:[section],contains:node=>node.inside===true,addEventListener:(key,cb)=>shellEvents.set(key,cb),removeEventListener:key=>shellEvents.delete(key)};
  return {heading,photo,rows,section,targets,events,mediaEvents,shellEvents,observers,mutations,doc,media,host,shell,frames,photos,videos};
}

test('Dayak motion starts after opening, tracks visible sections, clears reduced-motion targets and removes listeners',()=>{
  const {mountDayakMotion}=modules().load(path.join(source,'src/lib/useDayakMotion.ts')),f=motionFixture();
  const stop=mountDayakMotion(f.shell,true,f.host);
  assert.equal(f.shell.dataset.dayakOpened,'false');
  assert.equal(f.photo.attributes.has('data-dy-pending'),true);
  assert.equal(f.heading.attributes.has('data-dy-pending'),false);
  assert.equal(f.rows[0].style.values.get('--dy-reveal-delay'),'0ms');
  assert.equal(f.rows[1].style.values.get('--dy-reveal-delay'),'180ms');
  f.events.get('invitation-open')();assert.equal(f.shell.dataset.dayakOpened,'false');
  f.doc.documentElement.dataset.rimbaOpening='open';f.mutations[0].callback();assert.equal(f.shell.dataset.dayakOpened,'true');
  f.observers[1].callback([{target:f.section,isIntersecting:true}]);assert.equal(f.section.dataset.dyActive,'true');
  f.observers[1].callback([{target:f.section,isIntersecting:false}]);assert.equal(f.section.dataset.dyActive,'false');
  f.observers[0].callback([{target:f.photo,isIntersecting:true}]);assert.equal(f.photo.attributes.has('data-dy-pending'),false);
  f.doc.hidden=true;f.events.get('visibilitychange')();assert.equal(f.shell.dataset.motionVisible,'false');
  f.doc.hidden=false;f.events.get('visibilitychange')();assert.equal(f.shell.dataset.motionVisible,'true');
  f.media.matches=true;f.mediaEvents.get('change')();assert.equal(f.shell.dataset.reducedMotion,'true');assert.equal(f.section.dataset.dyActive,undefined);
  assert.ok(f.targets.every(target=>!target.attributes.has('data-dy-pending')));assert.ok(f.observers.every(observer=>observer.disconnected));
  f.media.matches=false;f.mediaEvents.get('change')();assert.equal(f.observers.length,4);
  stop();assert.equal(f.events.size,0);assert.equal(f.mediaEvents.size,0);assert.ok(f.observers.every(observer=>observer.disconnected));
  assert.ok(f.targets.every(target=>target.style.values.size===0));assert.equal(f.frames.size,0);
});

test('Dayak private, reduced-motion and unsupported browsers keep all content visible without animation observers',()=>{
  const {mountDayakMotion}=modules().load(path.join(source,'src/lib/useDayakMotion.ts'));
  for(const state of ['private','reduced','unsupported']){const f=motionFixture();if(state==='reduced')f.media.matches=true;if(state==='unsupported')delete f.host.IntersectionObserver;const stop=mountDayakMotion(f.shell,state!=='private',f.host);assert.equal(f.observers.length,0);assert.ok(f.targets.every(target=>!target.attributes.has('data-dy-pending')));stop();assert.equal(f.events.size,0);}
});

test('Dayak has no floating motion or music buttons while preserving audio and the invitation action',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  for(const mode of ['catalog','private','public']){
    const html=renderToStaticMarkup(React.createElement(Master,{config,mode,guest:'Tamu',submitResponse:async()=>{}}));
    assert.doesNotMatch(html,/dy-motion-control|dy-music/);
    assert.match(html,/data-ambient="on"/);assert.match(html,/<audio[^>]+loop=""/);assert.match(html,/Lihat undangan/);
  }
});


test('Dayak only activates the album photos visible inside the horizontal viewport and cleans up a queued reveal',()=>{
  const {mountDayakMotion}=modules().load(path.join(source,'src/lib/useDayakMotion.ts')),f=motionFixture(35);
  const stop=mountDayakMotion(f.shell,true,f.host);
  assert.equal(f.observers.length,3);assert.equal(f.observers[2].nodes.size,35);
  f.observers[2].callback([{target:f.photos[0],isIntersecting:true},{target:f.photos[34],isIntersecting:false}]);
  assert.equal(f.photos[0].dataset.dyPhotoVisible,'true');assert.equal(f.photos[34].dataset.dyPhotoVisible,'false');
  assert.equal(f.shell.dataset.revealReady,'false');assert.equal(f.frames.size,1);
  stop();assert.equal(f.frames.size,0);assert.ok(f.observers.every(observer=>observer.disconnected));
});

test('Dayak keeps ornate leaves exclusive to the premium snapshot and a static private editor',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const render=mode=>renderToStaticMarkup(React.createElement(Master,{config,mode,guest:'Tamu',submitResponse:async()=>{}}));
  assert.match(render('catalog'),/dayak-forest-leaf-v2.webp/);
  config.entitlements.customStyle=false;
  const basic=render('public');assert.doesNotMatch(basic,/dayak-forest-leaf-v2.webp|dy-motion-control/);assert.match(basic,/data-premium="false"/);
  config.entitlements.customStyle=true;assert.doesNotMatch(render('private'),/dayak-forest-leaf-v2.webp|dy-motion-control/);
});

test('Dayak opening and portrait use light corner art without a photo-consuming full frame',()=>{
  const {load}=modules(),Section=load(path.join(source,'src/components/RenderSection.tsx')).default,config=example();
  const props={config,locale:'id',mode:'catalog',guest:'Keluarga',submitResponse:async()=>{},onOpen(){}};
  const portrait=renderToStaticMarkup(React.createElement(Section,{...props,id:'couple'}));
  assert.equal((portrait.match(/dayak-portrait-spray-v2.webp/g)||[]).length,2);assert.doesNotMatch(portrait,/dayak-frame.webp/);
  const cover=renderToStaticMarkup(React.createElement(Section,{...props,id:'cover'}));
  assert.match(cover,/dayak-opening-v2.webp/);assert.doesNotMatch(cover,/dayak-gateway.webp/);
  config.gallery=[];
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Section,{...props,id:'cover'})),/dy-cover-photo|src=""/);
});

test('Dayak pauses rich decoration for native video and ignores late callbacks after cleanup',()=>{
  const {mountDayakMotion}=modules().load(path.join(source,'src/lib/useDayakMotion.ts')),f=motionFixture();
  const stop=mountDayakMotion(f.shell,true,f.host),video={tagName:'VIDEO',inside:true};
  f.shellEvents.get('play')({target:video,type:'play'});assert.equal(f.shell.dataset.motionVisible,'false');
  f.shellEvents.get('error')({target:video,type:'error'});assert.equal(f.shell.dataset.motionVisible,'true');
  f.shellEvents.get('play')({target:{tagName:'AUDIO',inside:true},type:'play'});assert.equal(f.shell.dataset.motionVisible,'true');
  stop();assert.equal(f.shellEvents.size,0);assert.equal(f.mutations[0].disconnected,true);
  f.observers[1].callback([{target:f.section,isIntersecting:true}]);f.mutations[0].callback();
  assert.equal(f.section.dataset.dyActive,undefined);assert.equal(f.shell.dataset.dayakOpened,undefined);
});

test('new Dayak assets have provenance and genuine alpha while reveal timing remains calm and scroll native',async()=>{
  const sharp=runtime('sharp'),manifest=JSON.parse(fs.readFileSync(path.join(source,'assets.manifest.json'),'utf8'));
  for(const name of ['dayak-opening-v2','dayak-portrait-spray-v2','dayak-forest-leaf-v2']){
    const asset=manifest.assets.find(item=>item.path.endsWith(name+'.webp'));assert.ok(asset,name);
    assert.equal(asset.generationTool,'image_gen (built-in)');assert.ok(asset.generationPrompt.length>100);
    assert.equal(createHash('sha256').update(fs.readFileSync(path.join(source,asset.sourcePath))).digest('hex'),asset.sourceSha256);
    if(asset.transparent){const stats=await sharp(path.join(source,asset.path)).stats();assert.equal(stats.channels[3].min,0);}
  }
  const css=fs.readFileSync(path.join(source,'src/app/refinements-v2.css'),'utf8');
  const tree=runtime('postcss').parse(css);const times=[];
  tree.walkDecls('--dy-reveal-duration',decl=>times.push(parseInt(decl.value)));
  assert.ok(times.length>=3);assert.ok(times.every(value=>value>=1000&&value<=1600));
  tree.walkAtRules('keyframes',rule=>rule.walkDecls(decl=>assert.ok(['transform','opacity'].includes(decl.prop))));
  assert.doesNotMatch(fs.readFileSync(path.join(source,'src/lib/useDayakMotion.ts'),'utf8'),/preventDefault|setInterval|addEventListener\(["'](?:wheel|scroll)/);
});

test('Dayak attire preserves edited guidance and displays same-hue references by their own names',()=>{
  const config=example();config.dressCode={theme:'Tenun <keluarga>',description:'Busana nyaman pilihan kami.',avoid:['Neon'],colors:[{hex:'#8C2F28',name:'Marun'},{hex:'#8C2F28',name:'Warna keluarga'},{hex:'url(https://unsafe.test/x)',name:'Unsafe'}]};
  const display=staticDressCodeRuntime(React,runtime('react/jsx-runtime'));
  const Dress=modules({'react/jsx-runtime':display}).component('components/sections/DressCodeSection.tsx');
  const html=renderToStaticMarkup(React.createElement(Dress,{config,locale:'en'}));
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,2);
  assert.match(html,/Marun/);assert.match(html,/Warna keluarga/);
  assert.doesNotMatch(html,/<button|aria-pressed|role="status"/);
  for(const text of ['Tenun &lt;keluarga&gt;','Busana nyaman pilihan kami.','Neon','Please avoid'])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/unsafe.test|Unsafe/);
});

test('Dayak craft cutouts have transparent delivery files, reproducible sources and a compact total payload',async()=>{
  const sharp=runtime('sharp'),manifest=JSON.parse(fs.readFileSync(path.join(source,'refinement-assets.manifest.json'),'utf8'));
  assert.deepEqual(manifest.assets.map(asset=>asset.key),['corner','band','beads','fern','hornbill']);
  let total=0;
  for(const asset of manifest.assets){
    const file=path.join(source,asset.path),data=fs.readFileSync(file),original=fs.readFileSync(path.join(source,asset.original));
    assert.equal(data.length,asset.bytes);total+=data.length;
    assert.equal(createHash('sha256').update(data).digest('hex'),asset.sha256);
    assert.equal(createHash('sha256').update(original).digest('hex'),asset.originalSha256);
    assert.equal(asset.licenseStatus,'generated');assert.equal(asset.generation.tool,'image_gen (built-in)');assert.ok(asset.generation.prompt.length>100);
    const metadata=await sharp(file).metadata(),stats=await sharp(file).stats();
    assert.equal(metadata.width,asset.width);assert.equal(metadata.height,asset.height);assert.equal(metadata.hasAlpha,true);assert.equal(stats.channels[3].min,0);
  }
  assert.ok(total<500_000,`Delivered craft assets: ${total} bytes`);
});

test('Dayak program keeps custom ceremony names, raw times and escaping while omitting empty groups',()=>{
  const config=example(),Rundown=modules().component('components/sections/RundownSection.tsx');
  config.events.akad.title='Upacara <keluarga>';config.rundown.akad=[{time:'Pagi hari',title:'Doa & restu <bersama>'},{time:'',title:'Ramah tamah'}];config.rundown.resepsi=[];
  const html=renderToStaticMarkup(React.createElement(Rundown,{config,locale:'id'}));
  for(const text of ['Upacara &lt;keluarga&gt;','Pagi hari','Doa &amp; restu &lt;bersama&gt;','Ramah tamah'])assert.ok(html.includes(text),text);
  assert.equal((html.match(/class="dy-agenda-group"/g)||[]).length,1);
  assert.doesNotMatch(html,/Resepsi Keluarga|<keluarga>|<bersama>/);
});

test('Dayak film uses its actual orientation after metadata without changing native playback controls',()=>{
  const Video=modules({react:{...React,useEffect(){},useRef:()=>({current:null}),useState:()=>[false,()=>{}]}}).component('components/sections/VideoSection.tsx');
  const tree=Video({src:'/film.webm',locale:'id',mode:'public'}),video=find(tree,node=>typeof node.props?.onLoadedMetadata==='function');
  assert.equal(video.props.controls,true);assert.equal(video.props.playsInline,true);assert.equal(video.props.preload,'metadata');
  const styles=[];for(const [width,height] of [[1920,1080],[1080,1920],[0,0]])video.props.onLoadedMetadata({currentTarget:{videoWidth:width,videoHeight:height,style:{setProperty:(...args)=>styles.push(args)}}});
  assert.deepEqual(styles,[['aspect-ratio','1920 / 1080'],['aspect-ratio','1080 / 1920']]);
});
