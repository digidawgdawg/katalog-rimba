import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {enabledSlides} from '../resources/invitations/_shared/lib/slideshow-state.mjs';

const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'resources/invitations/themes/adat/melayu');
const runtime=createRequire(path.join(root,'resources/js/build/package.json'));
const React=runtime('react'),ts=runtime('typescript');
const {renderToStaticMarkup}=runtime('react-dom/server');
const example=()=>JSON.parse(fs.readFileSync(path.join(source,'invitation.config.json'),'utf8'));
const manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json'),'utf8'));

test('the real Laravel renderer root participates in the bounded native scroll height chain',()=>{
  const css=fs.readFileSync(path.join(source,'src/app/globals.css'),'utf8');
  const postcss=runtime('postcss'),rules=postcss.parse(css);
  const declaresHeight=selector=>{
    let found=false;
    rules.walkRules(rule=>{if(rule.selectors?.includes(selector)&&rule.nodes.some(node=>node.prop==='height'&&['100%','100dvh'].includes(node.value)))found=true;});
    return found;
  };
  for(const selector of ['html','body','#rimba-renderer-root','.ml-master','.ml-master .rimba-slideshow','.ml-master .master-stage'])assert.equal(declaresHeight(selector),true,selector+' must have a bounded height for native wheel scrolling');
});

function modules(overrides={},globals={}){
  const cache=new Map();
  function load(file){
    if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
    if(cache.has(file))return cache.get(file).exports;
    const module={exports:{}};cache.set(file,module);
    const result=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});
    function require(name){
      if(name in overrides)return overrides[name];
      if(!name.startsWith('.'))return runtime(name);
      const base=path.resolve(path.dirname(file),name),target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
      if(!target)throw Error('Missing module: '+name);
      return load(target);
    }
    vm.runInNewContext(result.outputText,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/melayu'}},...globals},{filename:file});
    return module.exports;
  }
  return {load,master:()=>load(path.join(source,'src/components/MasterInvitation.tsx'))};
}

test('all fourteen Melayu sections render the Warisan data with local ornaments and a final brand footer',()=>{
  const config=example(),{RenderSection}=modules().master();
  const markup=manifest.sections.map(({id})=>renderToStaticMarkup(React.createElement(RenderSection,{id,config,mode:'catalog',guest:'Keluarga <Tercinta>',videoUrl:config.demoVideo,submitResponse:async()=>{throw Error('Catalog must not persist RSVP');}}))).join('');
  assert.match(markup,/Aisyah Humaira/);assert.match(markup,/Zafran Hakim/);
  assert.match(markup,/Keluarga &lt;Tercinta&gt;/);assert.match(markup,/data-invitation-gallery/);
  assert.match(markup,/<video[^>]*melayu-demo\.webm/);assert.match(markup,/<form/);
  assert.match(markup,/data-gallery-dialog/);assert.match(markup,/BANK DEMO/);
  assert.match(markup,/Keluarga Besar Kedua Mempelai/);assert.match(markup,/Salam penutup/);
  assert.ok(markup.endsWith('</footer>'));assert.doesNotMatch(markup,/Dibuat oleh|Created by/);assert.match(markup,/aria-label="Rimba Digital"/);assert.match(markup,/icon.png/);
  for(const name of ['melayu-garden-v3','melayu-flowerbed-v3','melayu-canopy-v3'])assert.ok(markup.includes(name),name);
  assert.doesNotMatch(markup,/melayu-frame|songket-corners|crest-main|pucuk-rebung|hibiscus-canopy|hibiscus-spray|hibiscus-bouquet/);
  assert.doesNotMatch(markup,/src=""|<iframe|https:\/\/assets-themes|Elegant Malay Green-Gold Invitation Elements/);
  const stack=[],voids=new Set(['img','input','br','hr','meta','link','source','wbr','area','base','col','embed','param','track']);
  for(const match of markup.matchAll(/<(\/?)([a-z][\w-]*)\b([^>]*)>/gi)){
    const [,closing,tag,attributes]=match;
    if(closing){while(stack.length){if(stack.pop().tag===tag)break;}continue;}
    const animated=/\bdata-ml-reveal=/.test(attributes);
    if(animated){assert.equal(stack.some(node=>node.animated),false,'independent leaves never move inside a moving reading group');assert.ok(!['article','section','form','fieldset','dialog'].includes(tag),'interactive and reading containers remain static');}
    if(/\bdata-invitation-gallery|\bdata-gallery-dialog/.test(attributes))assert.equal(stack.some(node=>node.animated),false,'native gallery/lightbox ancestors remain stationary');
    if(!voids.has(tag)&&!attributes.endsWith('/'))stack.push({tag,animated});
  }
});

test('Warisan particles follow owner settings without floating motion or music buttons',()=>{
  const {default:Master}=modules().master(),config=example();
  const render=(mode,animation)=>renderToStaticMarkup(React.createElement(Master,{config,mode,guest:'',style:{animation},videoUrl:config.demoVideo,submitResponse:async()=>{}}));
  const catalog=render('catalog',null);assert.equal((catalog.match(/class="ml-particle /g)??[]).length,12);assert.match(catalog,/melayu-jasmine-petal-v4.webp/);assert.match(catalog,/melayu-leaf-v4.webp/);
  for(const mode of ['catalog','private','public']){const html=render(mode,true);assert.doesNotMatch(html,/ml-motion-toggle|class="ml-music"|Animasi: lengkap/);assert.match(html,/<audio[^>]+loop=""/);}
  assert.doesNotMatch(render('private',true),/class="ml-particle |ml-motion-toggle/);
  assert.doesNotMatch(render('catalog',false),/class="ml-particle |ml-motion-toggle/);
  config.entitlements.customStyle=false;assert.doesNotMatch(render('public',true),/class="ml-particle /);
});

test('customer content stays separate from demo imagery and premium sections obey entitlements',()=>{
  const config=example(),{RenderSection}=modules().master();
  config.gallery=[];config.couple.bride.photo='';config.couple.groom.photo='';
  config.loveStory=[];config.music.src='';config.giftShipping=null;config.entitlements.story=false;config.entitlements.video=false;
  config.closing.text='Pesan keluarga <script>aman</script>';
  const render=id=>renderToStaticMarkup(React.createElement(RenderSection,{id,config,mode:'private',guest:'',videoUrl:config.demoVideo,submitResponse:async()=>{throw Error('Private preview must not persist RSVP');}}));
  assert.equal(render('lovestory'),'');assert.equal(render('video'),'');
  assert.doesNotMatch(render('couple')+render('gallery')+render('closing'),/demo-couple|demo-bride|demo-groom|src=""/);
  assert.match(render('closing'),/Pesan keluarga &lt;script&gt;aman&lt;\/script&gt;/);
  assert.match(render('rsvp'),/type="submit"[^>]*disabled/);
});

test('edited section photos and per-chapter images retain their own places without changing the gallery',()=>{
  const config=example(),{RenderSection}=modules().master(),gallery=JSON.stringify(config.gallery);
  config.sectionPhotos={closing:[{src:'/customer/closing.webp',alt:'Penutup'}]};
  const closing=renderToStaticMarkup(React.createElement(RenderSection,{id:'closing',config,mode:'private',guest:'',submitResponse:async()=>{}}));
  assert.match(closing,/\/customer\/closing.webp/);assert.equal(JSON.stringify(config.gallery),gallery);
  config.storyPhotosAssigned=true;config.sectionPhotos.lovestory=[{src:'/customer/old.webp',alt:''}];
  config.loveStory[0].image='/customer/chapter-1.webp';
  const story=renderToStaticMarkup(React.createElement(RenderSection,{id:'lovestory',config,mode:'private',guest:'',submitResponse:async()=>{}}));
  assert.match(story,/\/customer\/chapter-1.webp/);assert.doesNotMatch(story,/\/customer\/old.webp/);
});

test('navigation preserves the template order, filters duplicates and unknown sections, and excludes unavailable video',()=>{
  const config=example(),slides={...manifest,slides:manifest.sections};
  assert.deepEqual(enabledSlides(slides,config,config.demoVideo).map(s=>s.id),config.sections.order);
  config.sections.order=['cover','unknown','gallery','video','gallery','closing'];config.sections.enabled.video=false;
  assert.deepEqual(enabledSlides(slides,config,config.demoVideo).map(s=>s.id),['cover','gallery','closing']);
});

test('Melayu portraits and every story chapter retain edited names and photos, including missing photo fallbacks',()=>{
  const config=example(),{RenderSection}=modules().master();
  const render=id=>renderToStaticMarkup(React.createElement(RenderSection,{id,config,mode:'private',guest:'',submitResponse:async()=>{}}));
  config.couple.bride={name:'Ayu',fullName:'Ayu <Keluarga>',parents:'Putri keluarga yang tercinta',photo:'/customer/ayu.webp',instagram:'@ayu'};
  config.couple.groom={name:'Rizal',fullName:'Rizal Hakim',parents:'',photo:'',instagram:''};
  const couple=render('couple');
  assert.match(couple,/Ayu &lt;Keluarga&gt;/);assert.match(couple,/Putri keluarga yang tercinta/);
  assert.match(couple,/src="\/customer\/ayu.webp"/);assert.match(couple,/https:\/\/www.instagram.com\/ayu\//);
  assert.match(couple,/class="ml-portrait-initials" aria-hidden="true">RH</);assert.match(couple,/melayu-jasmine-corner-v6.webp/);
  assert.doesNotMatch(couple,/demo-bride|demo-groom|src=""/);
  config.loveStory=Array.from({length:12},(_,index)=>({year:'20'+String(index).padStart(2,'0'),chapter:'Bab '+index,description:'Cerita keluarga <'+index+'>',image:index%3===0?'':index===4?'javascript:alert(1)':'/customer/story-'+index+'.webp'}));
  const story=render('lovestory');
  assert.equal((story.match(/class="ml-chapter"/g)||[]).length,12);
  for(let index=0;index<12;index++){assert.ok(story.includes('Bab '+index));assert.ok(story.includes('Cerita keluarga &lt;'+index+'&gt;'));}
  assert.match(story,/customer\/story-11.webp/);assert.match(story,/data-story-layout="landscape"/);
  assert.doesNotMatch(story,/javascript:|src=""|demo-couple/);
});

test('Melayu fabric samples preserve all customer colours and labels while rejecting CSS URLs and omitting empty fields',()=>{
  const Dress=modules().load(path.join(source,'src/components/sections/CelebrationSections.tsx')).DressCodeSection;
  const dressCode={theme:'Songket <Pilihan>',description:'Nyaman untuk keluarga',colors:[{name:'Zamrud',hex:'#153'},{name:'Ivory',hex:'#F7F1E3'},{name:'Nilai tidak valid',hex:'url(https://evil.example/colour)'},{name:'',hex:''},...Array.from({length:8},(_,index)=>({name:'Warna '+index,hex:'#B69854'}))],avoid:['Putih penuh','']};
  const html=renderToStaticMarkup(React.createElement(Dress,{dressCode,locale:'id'}));
  assert.equal((html.match(/class="ml-fabric"/g)||[]).length,11);
  assert.match(html,/--ml-swatch:#153/);assert.match(html,/--ml-swatch:#F7F1E3/);assert.match(html,/Songket &lt;Pilihan&gt;/);
  assert.match(html,/Nilai tidak valid/);assert.match(html,/Referensi warna belum tersedia/);assert.match(html,/Mohon hindari/);assert.match(html,/Putih penuh/);
  assert.doesNotMatch(html,/evil.example|url\(|NaN/);
  const css=fs.readFileSync(path.join(source,'src/app/globals.css'),'utf8');assert.match(css,/background-color:var\(--ml-swatch,/);
  const empty=renderToStaticMarkup(React.createElement(Dress,{dressCode:{theme:'',description:'',colors:[],avoid:[]},locale:'en'}));
  assert.doesNotMatch(empty,/ml-swatches|ml-dress-avoid|<h3|<p/);
});

test('both Melayu ceremonies keep edited venue, calendar and map links in the same stationary event sheet',()=>{
  const config=example(),{RenderSection}=modules().master();
  for(const id of ['akad','resepsi']){
    config.events[id].venue='Balai keluarga <Tercinta>';
    config.events[id].address='Jalan Keluarga 12';
    const html=renderToStaticMarkup(React.createElement(RenderSection,{id,config,mode:'private',guest:'',submitResponse:async()=>{}}));
    assert.match(html,/class="ml-event-sheet"/);assert.match(html,/data-surface="paper"/);
    assert.match(html,/Balai keluarga &lt;Tercinta&gt;/);assert.match(html,/Jalan Keluarga 12/);assert.match(html,/20 Juni 2027/);
    assert.match(html,/melayu-pelamin-panorama-v6.webp/);assert.match(html,/https:\/\/www.google.com\/maps/);
    assert.match(html,/https:\/\/calendar.google.com\/calendar\/render/);assert.match(html,/rel="noopener noreferrer"/);
  }
});

test('the new Melayu garden assets remain self-contained, traceable and transparent where intended',async()=>{
  const sharp=runtime('sharp'),{createHash}=await import('node:crypto');
  const assets=JSON.parse(fs.readFileSync(path.join(source,'assets.manifest.json'),'utf8'));
  for(const name of ['melayu-jasmine-corner-v6','melayu-tepak-sirih-v6','melayu-pelamin-panorama-v6']){
    const entry=assets.assets.find(asset=>asset.path==='public/images/'+name+'.webp');assert.ok(entry,name);
    const file=path.join(source,entry.path),metadata=await sharp(file).metadata();
    assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),entry.sha256);
    assert.ok(fs.existsSync(path.join(source,entry.original)));assert.equal(entry.licenseStatus,'generated');assert.ok(entry.generation.prompt.length>200);
    assert.ok(entry.bytes<300000);assert.ok(metadata.width<=1100);
    if(name!=='melayu-pelamin-panorama-v6'){const stats=await sharp(file).stats();assert.equal(metadata.hasAlpha,true);assert.equal(stats.channels[3].min,0);}
  }
});

test('untrusted photo, video, map and Instagram URLs never reach active elements',()=>{
  const config=example(),{RenderSection}=modules().master();
  config.couple.bride.photo='javascript:alert(1)';config.couple.bride.instagram='https://evil.example/user';config.couple.groom.photo='';
  config.events.akad.mapsUrl='data:text/html,unsafe';
  const html=['couple','akad','video'].map(id=>renderToStaticMarkup(React.createElement(RenderSection,{id,config,mode:'public',guest:'',videoUrl:'javascript:alert(1)',submitResponse:async()=>{}}))).join('');
  assert.doesNotMatch(html,/javascript:|data:text|evil.example|src=""/);
});

test('renderer boundary accepts the complete master and rejects malformed or foreign payloads',()=>{
  const validate=modules().load(path.join(source,'src/lib/validate-config.ts')).isInvitationConfig;
  assert.equal(validate(example()),true);
  for(const change of [{templateId:'pavilion-romance'},{locale:'xx'},{gallery:null},{dressCode:{colors:'bad'}},{entitlements:{}},{sections:{order:['cover'],enabled:{cover:'yes'}}},{couple:{bride:{name:'A'},groom:{name:'B'}}}])assert.equal(validate({...example(),...change}),false);
});


test('the Melayu album follows the Adat three-row wireframe with a two-row portrait and keeps every photo once',()=>{
  const {collagePlacement}=modules().load(path.join(source,'src/components/sections/GallerySection.tsx'));
  const occupied=new Set();
  for(let index=0;index<35;index++){
    const tile=collagePlacement(index,35);
    assert.ok(tile.row>=1&&tile.row+tile.rows-1<=3);
    for(let row=tile.row;row<tile.row+tile.rows;row++)for(let column=tile.column;column<tile.column+tile.columns;column++){
      const cell=row+':'+column;assert.equal(occupied.has(cell),false,'photo tiles must not overlap');occupied.add(cell);
    }
  }
  assert.deepEqual(JSON.parse(JSON.stringify(collagePlacement(2,11))),{column:4,row:1,columns:2,rows:2});
  assert.deepEqual(JSON.parse(JSON.stringify(collagePlacement(10,11))),{column:6,row:2,columns:2,rows:1});
  for(const count of [1,2,3,4])for(let index=0;index<count;index++)assert.ok(collagePlacement(index,count).row+collagePlacement(index,count).rows-1<=2);
});

test('the Melayu collage exposes safe photos, ornament assets and the correct original lightbox index without clones',()=>{
  const photos=Array.from({length:35},(_,index)=>({src:'/photos/'+index+'.webp',alt:'Memory '+index}));
  const Gallery=modules().load(path.join(source,'src/components/sections/GallerySection.tsx')).default;
  const html=renderToStaticMarkup(React.createElement(Gallery,{photos:[...photos,{src:'javascript:alert(1)',alt:'Unsafe'}],locale:'en'}));
  assert.equal((html.match(/class="ml-collage-photo"/g)??[]).length,35);
  assert.match(html,/--ml-collage-rows:3/);assert.match(html,/grid-row:1 \/ span 2/);
  assert.match(html,/melayu-gallery-frame-v5.webp/);assert.match(html,/melayu-gallery-garland-v5.webp/);
  assert.match(html,/\/photos\/34.webp/);assert.doesNotMatch(html,/javascript:|Unsafe|data-gallery-expand/);
  const opened=[],fakeReact={...React,useRef:initial=>({current:initial}),useState:initial=>[initial,()=>{}],useEffect(){}};
  const {MelayuCollage}=modules({react:fakeReact}).load(path.join(source,'src/components/sections/GallerySection.tsx'));
  const tree=MelayuCollage({photos,locale:'id',isOpen:false,openPhoto:index=>opened.push(index)});
  function find(node){if(!node||typeof node!=='object')return null;if(node.props?.['data-photo']===34)return node;return React.Children.toArray(node.props?.children).map(find).find(Boolean)}
  find(tree).props.onClick({currentTarget:{}});assert.deepEqual(opened,[34]);
});


test('the Melayu film uses native inline playback without autoplay, escapes customer names, and never falls back to demo video',()=>{
  const Video=modules().load(path.join(source,'src/components/sections/VideoSection.tsx')).default,couple=example().couple;
  couple.bride.name='Aisyah <Keluarga>';
  const html=renderToStaticMarkup(React.createElement(Video,{src:'/customer/film.webm',poster:'/customer/poster.webp',locale:'id',mode:'public',couple}));
  assert.match(html,/Cerita dalam Gerak/);assert.match(html,/Aisyah &lt;Keluarga&gt;/);
  assert.match(html,/<video[^>]*src="\/customer\/film.webm"/);assert.match(html,/playsInline=""/);
  assert.match(html,/aria-label="Putar film pernikahan kami"/);assert.doesNotMatch(html,/autoPlay|autoplay|Film ilustrasi/);
  for(const src of [null,'javascript:alert(1)']){const empty=renderToStaticMarkup(React.createElement(Video,{src,poster:'javascript:alert(1)',locale:'id',mode:'private'}));assert.doesNotMatch(empty,/<video|src=""|javascript:|melayu-demo.webm|class="ml-film-start"/);assert.match(empty,/Film pernikahan akan ditampilkan di sini/);}
});

test('the Melayu film visibility watcher pauses offscreen and hidden media and removes its observer and listener',()=>{
  const {watchVideoVisibility}=modules().load(path.join(source,'src/components/sections/VideoSection.tsx'));
  for(const supported of [true,false]){let paused=0,callback,disconnected=false;const events=new Map(),pane={};const node={closest:()=>pane,pause:()=>paused++};
    const host={document:{hidden:false,addEventListener:(type,fn)=>events.set(type,fn),removeEventListener:type=>events.delete(type)}};
    if(supported)host.IntersectionObserver=class{constructor(fn,options){callback=fn;assert.equal(options.root,pane)}observe(target){assert.equal(target,node)}disconnect(){disconnected=true}};
    const stop=watchVideoVisibility(node,host);
    if(supported){callback([{target:node,isIntersecting:true,intersectionRatio:1}]);assert.equal(paused,0);callback([{target:node,isIntersecting:true,intersectionRatio:.02}]);assert.equal(paused,1);}
    const before=paused;events.get('visibilitychange')();assert.equal(paused,before);host.document.hidden=true;events.get('visibilitychange')();assert.equal(paused,before+1);stop();assert.equal(events.size,0);if(supported)assert.equal(disconnected,true);
  }
});

test('the Melayu YouTube player remains clickable without the native video overlay',()=>{
  const Video=modules().load(path.join(source,'src/components/sections/VideoSection.tsx')).default;
  const html=renderToStaticMarkup(React.createElement(Video,{src:'https://youtu.be/M7lc1UVf-VE',poster:'/customer/poster.webp',locale:'id',mode:'public',couple:example().couple}));
  assert.match(html,/data-youtube-video="M7lc1UVf-VE"/);assert.match(html,/Putar video prewedding/);assert.match(html,/customer\/poster.webp/);
  assert.doesNotMatch(html,/class="ml-film-start"|<video|<iframe|aspect-ratio:0.8/);
});

test('the Melayu film play cover hands control to native playback and offers a retry after a rejected play request',async()=>{
  const values=[],refs=[],events=[];let cursor=0,refIndex=0,plays=0,loads=0,focused=0,rejectPlay=false;
  const video={ended:false,currentTime:0,error:null,play:async()=>{plays++;if(rejectPlay)throw new Error('Playback failed')},load:()=>loads++,focus:()=>focused++};
  const fakeReact={...React,useEffect(){},useRef:initial=>{const i=refIndex++;return refs[i]??(refs[i]={current:i===0?video:initial})},useState:initial=>{const i=cursor++;if(!(i in values))values[i]=initial;return[values[i],value=>{values[i]=typeof value==='function'?value(values[i]):value}];}};
  const Video=modules({react:fakeReact},{document:{dispatchEvent:event=>events.push(event.type)},CustomEvent:class{constructor(type){this.type=type}}}).load(path.join(source,'src/components/sections/VideoSection.tsx')).default;
  const props={src:'/film.webm',locale:'en',mode:'public',couple:example().couple};
  const render=()=>{cursor=0;refIndex=0;return Video(props)};
  function find(node,predicate){if(!node||typeof node!=='object')return null;if(predicate(node))return node;return React.Children.toArray(node.props?.children).map(child=>find(child,predicate)).find(Boolean)}
  let tree=render();find(tree,node=>node.props?.className==='ml-film-start').props.onClick();await new Promise(resolve=>setImmediate(resolve));
  const isVideo=node=>node.type==='video'||node.type?.render?.name==='InvitationVideo';
  tree=render();assert.equal(plays,1);assert.equal(focused,1);assert.equal(find(tree,isVideo).props.controls,true);assert.equal(find(tree,node=>node.props?.className==='ml-film-start'),undefined);
  find(tree,isVideo).props.onPlay();assert.ok(events.includes('invitation-video-play'));
  tree=render();find(tree,isVideo).props.onPause({currentTarget:video});assert.ok(events.includes('invitation-video-stop'));
  tree=render();assert.equal(find(tree,isVideo).props.controls,true);
  find(tree,isVideo).props.onError();tree=render();assert.ok(find(tree,node=>node.props?.role==='alert'));
  rejectPlay=true;find(tree,node=>node.type==='button'&&node.props.children==='Try again').props.onClick();await new Promise(resolve=>setImmediate(resolve));tree=render();assert.equal(loads,1);assert.equal(plays,2);assert.ok(find(tree,node=>node.props?.role==='alert'));assert.equal(find(tree,isVideo).props.controls,false);
});


test('replacing or removing the Melayu film releases the ambient pause even after its media node detaches',()=>{
  const effects=[],events=[],listeners=new Map();let reference=0,pauses=0;
  const node={readyState:0,pause:()=>pauses++};
  const host={document:{hidden:false,addEventListener:(type,callback)=>listeners.set(type,callback),removeEventListener:type=>listeners.delete(type),dispatchEvent:event=>events.push(event.type)}};
  const fakeReact={...React,useRef:initial=>({current:reference++===0?node:initial}),useState:initial=>[initial,()=>{}],useEffect:callback=>effects.push(callback)};
  const Video=modules({react:fakeReact},{window:host,document:host.document,CustomEvent:class{constructor(type){this.type=type}}}).load(path.join(source,'src/components/sections/VideoSection.tsx')).default;
  Video({src:'/film.webm',locale:'id',mode:'public'});const cleanup=effects[0]();
  assert.equal(listeners.size,1);cleanup();assert.equal(pauses,1);assert.equal(listeners.size,0);assert.deepEqual(events,['invitation-video-stop']);
});
