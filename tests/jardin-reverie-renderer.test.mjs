import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const theme=new URL('../resources/invitations/themes/floral/jardin-reverie-scroll/',import.meta.url);
const sample=JSON.parse(fs.readFileSync(new URL('invitation.config.json',theme),'utf8'));
const runtime=createRequire(new URL('../resources/js/build/package.json',import.meta.url));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const modules=new Map();
function load(file){
  if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
  if(modules.has(file))return modules.get(file).exports;
  const module={exports:{}};modules.set(file,module);
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
  function require(name){
    if(!name.startsWith('.'))return runtime(name);
    const base=path.resolve(path.dirname(file),name),target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
    if(!target)throw Error('Missing '+name);
    return load(target);
  }
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/jardin-reverie-scroll'}}},{filename:file});
  return module.exports;
}
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

test('Jardin Reverie renders fourteen Warisan sections and functional controls in both languages',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale};

    const html=render(config);

    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`));
    assert.match(html,/data-scroll-reader/);
    assert.match(html,/<video[^>]*controls=""/);
    assert.match(html,/<form/);
    assert.match(html,/<input[^>]*type="radio"/);
    assert.match(html,/calendar\.google\.com/);
    assert.match(html,/instagram\.com\/alya.contoh/);
    assert.match(html,/jr-lightbox-image/);
    assert.match(html,/Rimba Digital/);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!jardin-reverie-scroll)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('lower package rights cannot be overridden by media or appearance flags',()=>{
  const config=structuredClone(sample);
  config.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};

  const html=render(config,{style:{animation:true,decorations:true},mode:'public'});

  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
  assert.match(html,/data-animation="off"/);
  assert.doesNotMatch(html,/class="jr-petals"|jr-motion-control|<video/);
});

test('empty customer uploads stay empty and hostile content cannot become HTML or links',()=>{
  const config=structuredClone(sample);
  config.gallery=[];config.sectionPhotos={};config.music={src:'',file:''};config.loveStory=[];
  config.couple.bride={...config.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  config.couple.groom.photo='';config.events.akad.mapsUrl='javascript:alert(1)';config.events.resepsi.mapsUrl='javascript:alert(1)';

  const html=render(config,{mode:'public',videoUrl:null});

  assert.match(html,/&lt;script&gt;/);
  assert.doesNotMatch(html,/src=""|<script|javascript:|demo-couple|demo-bride|demo-groom|<video|<audio/);
  assert.match(html,/jardin-garden-depth-v4/);
  assert.match(html,/data-slide-id="rsvp"/);
});

test('edited photos belong to their own sections and all uploaded gallery photos remain accessible',()=>{
  const config=structuredClone(sample);
  config.gallery=Array.from({length:53},(_,i)=>({src:`/customer/gallery-${i}.webp`,alt:`Photo ${i}`}));
  config.sectionPhotos.cover=[{src:'/customer/cover.webp',alt:'Cover'}];
  config.sectionPhotos.event=[{src:'/customer/venue.webp',alt:'Venue'}];
  config.sectionPhotos.closing=[{src:'/customer/closing.webp',alt:'Closing'}];

  const html=render(config);

  assert.equal((html.match(/data-photo="/g)||[]).length,53);
  for(const role of ['cover','venue','closing'])assert.match(html,new RegExp(`src="/customer/${role}\\.webp"`));
  assert.doesNotMatch(html,/src="[^\"]*demo-(couple|venue)\.webp"[^>]*class="jr-location-photo"/);
});

test('Jardin gallery presents full-size photographic prints with native swipe and no thumbnail picker',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale,gallery:sample.gallery.slice(0,2)};
    const html=render(config);
    assert.match(html,/class="jr-album-track"/);
    assert.equal((html.match(/class="jr-album-print"/g)||[]).length,2);
    assert.match(html,/data-gallery-navigation="gestures"/);
    assert.match(html,new RegExp(`aria-label="${locale==='en'?'Enlarge photo ':'Perbesar foto '}1"`));
    assert.match(html,locale==='en'?/Swipe to explore/:/Geser untuk melihat/);
    assert.match(html,/aria-describedby="jr-album-guide jr-album-position"/);
    assert.match(html,locale==='en'?/Use the left and right arrow keys/:/Gunakan panah kiri dan kanan/);
    assert.match(html,locale==='en'?/Photo 1 of 2/:/Foto 1 dari 2/);
    assert.doesNotMatch(html,/jr-album-nav-button|jr-album-enlarge|jr-album-grid|role="tablist"/);
  }
});

test('the gallery uses one floral composition around the photographs instead of repeating art on every print',()=>{
  const Gallery=load(fileURLToPath(new URL('src/components/sections/GallerySection.tsx',theme))).default;
  const photos=Array.from({length:53},(_,i)=>({src:'/customer/'+i+'.webp',alt:'Kenangan '+i}));
  const html=renderToStaticMarkup(React.createElement(Gallery,{photos,locale:'id'}));
  assert.equal((html.match(/class="jr-album-garden"/g)||[]).length,1);
  assert.equal((html.match(/data-jr-garden="true"/g)||[]).length,2);
  for(const asset of ['jardin-climbing-rose-v3.webp','jardin-peony-v3.webp','jardin-hanging-blossom-v3.webp'])assert.match(html,new RegExp(asset));
  assert.equal((html.match(/data-photo="/g)||[]).length,53);
  assert.match(html,/draggable="false"/);
});

test('empty and single-photo galleries retain meaningful states without fake photos or swipe controls',()=>{
  const Gallery=load(fileURLToPath(new URL('src/components/sections/GallerySection.tsx',theme))).default;
  const empty=renderToStaticMarkup(React.createElement(Gallery,{photos:[],locale:'id'}));
  assert.match(empty,/Foto akan ditampilkan/);assert.doesNotMatch(empty,/jr-album-print|jr-album-garden|src=""/);
  const one=renderToStaticMarkup(React.createElement(Gallery,{photos:[{src:'/customer/only.jpg',alt:'Foto mempelai'}],locale:'id'}));
  assert.match(one,/data-single="true"/);assert.match(one,/Sentuh foto untuk melihat utuh/);
  assert.equal((one.match(/data-photo="/g)||[]).length,1);
  assert.doesNotMatch(one,/Geser untuk melihat|jr-album-nav-button/);
});

test('the cover collapses missing customer photographs without a blank portrait frame',()=>{
  const Cover=load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme))).default;
  for(const heroSrc of ['',undefined,'javascript:alert(1)']){
    const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc,locale:'id'}));

    assert.match(html,/data-has-photo="false"/);
    assert.doesNotMatch(html,/jr-cover-portrait|src=""/);
    assert.match(html,/jardin-hanging-blossom-v3/);
    assert.doesNotMatch(html,/jardin-arch-v1/);
  }
});

test('all configured demonstration media and original botanical assets ship locally',()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8'));
  const urls=JSON.stringify(sample).match(/\/assets\/renderers\/jardin-reverie-scroll\/[a-z0-9/.-]+/g)||[];

  for(const url of urls)assert.ok(fs.statSync(new URL('public/'+url.split('/jardin-reverie-scroll/')[1],theme)).size>0,url);
  for(const name of ['garden-v1','arch-v1','bouquet-v1','petal-v1','foliage-v2','rose-v2','hydrangea-v2','butterfly-wing-v2','butterfly-body-v2','garden-v3','climbing-rose-v3','hanging-blossom-v3','peony-v3','delphinium-v3','butterfly-gold-wing-v3','butterfly-side-v3']){
    const asset=manifest.assets.find(item=>item.path===`public/images/jardin-${name}.webp`);
    assert.ok(asset,`Original ${name} must be documented`);
    assert.ok(fs.statSync(new URL(asset.path,theme)).size>0);
  }
  assert.doesNotMatch(JSON.stringify(sample),/katsudoto|vino|ivelle/i);
});

test('section visibility, order and disabling decoration are respected without disabling the reader',()=>{
  const config=structuredClone(sample);
  config.sections={order:['cover','closing','unknown','cover'],enabled:{cover:true,closing:true,unknown:true}};

  const html=render(config,{style:{animation:false,decorations:false}});

  assert.equal((html.match(/data-slide-id=/g)||[]).length,2);
  assert.ok(html.indexOf('data-slide-id="cover"')<html.indexOf('data-slide-id="closing"'));
  assert.match(html,/data-scroll-reader/);
  assert.doesNotMatch(html,/class="jr-petals"|jr-motion-control|data-slide-id="unknown"/);
});

test('malformed renderer configurations fail validation before rendering',()=>{
  const {isInvitationConfig}=load(fileURLToPath(new URL('src/lib/validate-config.ts',theme)));

  assert.equal(isInvitationConfig(sample),true);
  for(const guestInfo of [null,[],{transport:3,accommodation:''},{transport:'x'.repeat(1001),accommodation:''}]){
    assert.equal(isInvitationConfig({...structuredClone(sample),guestInfo}),false);
  }
  assert.equal(isInvitationConfig({...structuredClone(sample),templateId:'another-template'}),false);
});

test('garden ornaments have ordered independent entrances and a butterfly with two hinged wings',()=>{
  const {GardenEdges}=load(fileURLToPath(new URL('src/components/GardenDecor.tsx',theme)));

  const html=renderToStaticMarkup(React.createElement(GardenEdges,{butterfly:true}));

  assert.ok(html.indexOf('jardin-foliage-v2.webp')<html.indexOf('jardin-climbing-rose-v3.webp'));
  for(const order of [0,1,2])assert.ok(html.includes('--jr-layer-order:'+order));
  for(const layer of [10,20,50])assert.ok(html.includes('data-jr-layer="'+layer+'"'));
  assert.equal((html.match(/class="jr-ornament-entrance"/g)||[]).length,3);
  assert.equal((html.match(/class="jr-ornament-sway"/g)||[]).length,2);
  assert.equal((html.match(/src="[^\"]*jardin-butterfly-wing-v2.webp"/g)||[]).length,2);
  assert.match(html,/jr-butterfly-wing-left/);assert.match(html,/jr-butterfly-wing-right/);
  assert.match(html,/jardin-butterfly-body-v2.webp/);
  assert.doesNotMatch(html,/jardin-bouquet-v1/);
});

test('the garden cover and interior use distinct arrangements while keeping customer controls outside them',()=>{
  const html=render(structuredClone(sample));
  const section=id=>html.slice(html.indexOf(`data-slide-id="${id}"`)).split('</section>')[0];
  const cover=section('cover'),couple=section('couple'),story=section('lovestory'),rsvp=section('rsvp');

  for(const file of ['garden-depth-v4','hanging-blossom-v3','climbing-rose-v3','peony-v3','delphinium-v3','butterfly-gold-wing-v3'])assert.ok(cover.includes('jardin-'+file));
  assert.doesNotMatch(cover,/jardin-arch-v1/);
  assert.equal((couple.match(/class="jr-portrait-garden"/g)||[]).length,2);
  assert.match(story,/jardin-butterfly-side-v3/);
  assert.match(story,/jr-garden-rose/);assert.match(story,/jr-garden-sprig/);
  assert.doesNotMatch(rsvp,/data-jr-garden|jr-ornament/);
  assert.match(rsvp,/<form/);
});

function gardenMotionHarness({opened=true,reduced=false,enabled=true,decorations=true,supported=true,grouped=false}={}){
  const listeners=new Map(),frames=new Map(),observers=[],mutations=[];let id=0,modal=false;
  const media={matches:reduced,addEventListener:(key,callback)=>listeners.set('media:'+key,callback),removeEventListener:key=>listeners.delete('media:'+key)};
  const view={CustomEvent:class{constructor(type){this.type=type;}},matchMedia:()=>media,requestAnimationFrame:callback=>{frames.set(++id,callback);return id;},cancelAnimationFrame:key=>frames.delete(key)};
  if(supported){
    view.IntersectionObserver=class{constructor(callback){this.callback=callback;this.observed=new Set();observers.push(this);}observe(node){this.observed.add(node);}unobserve(node){this.observed.delete(node);}disconnect(){this.observed.clear();}};
    view.MutationObserver=class{constructor(callback){this.callback=callback;this.disconnected=false;mutations.push(this);}observe(){}disconnect(){this.disconnected=true;}};
  }
  const scene={},style=()=>{const properties=new Map();return {getPropertyValue:key=>properties.get(key)||'',setProperty:(key,value)=>properties.set(key,value),removeProperty:key=>properties.delete(key)};};
  const element=(top=100)=>{
    const depth={dataset:{jrGardenDepth:'1'},style:style()};
    const depths=grouped?[{dataset:{jrGardenDepth:'.35'},style:style()},{dataset:{jrGardenDepth:'1.3'},style:style()}]:[depth];
    const layers=grouped?(top<844?[30,10]:[40,20]).map(layer=>({dataset:{jrLayer:String(layer)},style:style()})):[];
    return {dataset:{},depth,depths,layers,querySelector:()=>depth,querySelectorAll:selector=>selector==='[data-jr-layer]'?layers:depths,rect:{top,bottom:top+120,left:20,right:360,width:340,height:120},matches:()=>false,closest:()=>grouped?scene:null,parentElement:null,contains:()=>false,getBoundingClientRect(){return this.rect;},removeAttribute(key){if(key==='data-jr-state')delete this.dataset.jrState;}};
  };
  const content=[element()],gardens=[element(),element(1200)];
  const doc={defaultView:view,hidden:false,documentElement:{dataset:{rimbaOpening:opened?'open':'closed'}},dispatchEvent:event=>listeners.get(event.type)?.(event),addEventListener:(key,callback)=>listeners.set(key,callback),removeEventListener:key=>listeners.delete(key)};
  const pane={querySelectorAll:selector=>selector==='[data-jr-garden]'?gardens:content,getBoundingClientRect:()=>({top:0,bottom:844,left:0,right:390,width:390,height:844}),addEventListener:(key,callback,options)=>{listeners.set('pane:'+key,callback);if(key==='scroll')assert.equal(options.passive,true);},removeEventListener:key=>listeners.delete('pane:'+key)};
  const shell={ownerDocument:doc,dataset:{gardenPaused:'false'},querySelector:selector=>selector==='[data-scroll-reader]'?pane:modal?{}:null,addEventListener:(key,callback)=>listeners.set(key,callback),removeEventListener:key=>listeners.delete(key)};
  const observe=load(fileURLToPath(new URL('src/lib/section-motion.mjs',theme))).observeJardinMotion;
  const cleanup=observe(shell,{enabled,decorations}),flush=()=>{for(let i=0;i<2;i++){const batch=[...frames.values()];frames.clear();batch.forEach(callback=>callback());}};
  return{content,gardens,shell,doc,media,observers,mutations,listeners,frames,flush,cleanup,modal(value){modal=value;mutations[0]?.callback();}};
}

test('ornament entrances wait for the native opener and their actual decorated edge to become visible',()=>{
  const app=gardenMotionHarness({opened:false}),[near,far]=app.gardens;

  app.observers[0].callback([{target:near,isIntersecting:true}]);app.flush();
  assert.equal(near.dataset.gardenState,'pending');assert.equal(near.dataset.gardenRunning,'false');
  app.doc.documentElement.dataset.rimbaOpening='open';app.listeners.get('invitation-open')();app.flush();
  assert.equal(near.dataset.gardenState,'entered');assert.equal(near.dataset.gardenRunning,'true');
  assert.equal(far.dataset.gardenState,'pending','A long section must not consume the entrance of its below-fold flowers');
  far.rect={...far.rect,top:600,bottom:720};app.observers[0].callback([{target:far,isIntersecting:true}]);app.flush();
  assert.equal(far.dataset.gardenState,'entered');assert.equal(far.dataset.gardenRunning,'true');
  near.rect={...near.rect,top:-300,bottom:-180};app.observers[0].callback([{target:near,isIntersecting:false}]);
  assert.equal(near.dataset.gardenRunning,'false');
  near.rect={...near.rect,top:100,bottom:220};app.observers[0].callback([{target:near,isIntersecting:true}]);app.flush();
  assert.equal(near.dataset.gardenState,'entered','Returning to an ornament resumes its timeline instead of replaying its entrance');
  app.cleanup();
});

test('manual pause, video, dialogs and hidden tabs suspend flowers without consuming future entrances',()=>{
  const app=gardenMotionHarness();app.flush();
  const [near,far]=app.gardens;

  app.shell.dataset.gardenPaused='true';app.mutations[0].callback();
  far.rect={...far.rect,top:100,bottom:220};app.observers[0].callback([{target:far,isIntersecting:true}]);app.flush();
  assert.equal(near.dataset.gardenRunning,'false');assert.equal(far.dataset.gardenState,'pending');
  app.shell.dataset.gardenPaused='false';app.mutations[0].callback();app.flush();
  assert.equal(far.dataset.gardenState,'entered');
  app.listeners.get('invitation-video-play')();assert.equal(near.dataset.gardenRunning,'false');
  app.listeners.get('invitation-video-stop')();assert.equal(near.dataset.gardenRunning,'true');
  app.modal(true);assert.equal(near.dataset.gardenRunning,'false');app.modal(false);
  app.doc.hidden=true;app.listeners.get('visibilitychange')();assert.equal(near.dataset.gardenRunning,'false');
  app.doc.hidden=false;app.listeners.get('visibilitychange')();assert.equal(near.dataset.gardenRunning,'true');
  app.cleanup();
});

test('reduced motion, unavailable observers and package decoration flags leave static ornaments readable',()=>{
  for(const settings of [{reduced:true},{enabled:false},{decorations:false},{supported:false}]){
    const app=gardenMotionHarness(settings);app.flush();

    for(const node of app.gardens){assert.equal(node.dataset.gardenState,'instant');assert.equal(node.dataset.gardenRunning,'false');}
    app.cleanup();
  }
  const app=gardenMotionHarness();app.flush();app.media.matches=true;app.listeners.get('media:change')();
  assert.equal(app.gardens[0].dataset.gardenRunning,'false');assert.equal(app.gardens[0].dataset.gardenState,'entered');
  assert.equal(app.shell.dataset.motionDisabled,'true','Reduced motion displays the final pose without deleting entered state');
  app.media.matches=false;app.listeners.get('media:change')();app.flush();
  assert.equal(app.gardens[0].dataset.gardenState,'entered','Already-seen scenery retains its entered state after a system preference change');
  app.cleanup();
});

test('unmounting motion removes listeners, observers, pending frames and decoration state',()=>{
  const app=gardenMotionHarness();

  app.cleanup();

  assert.equal(app.frames.size,0);assert.equal(app.listeners.size,0);
  assert.equal(app.shell.dataset.motionState,undefined);
  assert.equal(app.shell.dataset.gardenMotionState,undefined);
  for(const observer of app.observers)assert.equal(observer.observed.size,0);
  for(const mutation of app.mutations)assert.equal(mutation.disconnected,true);
  for(const node of app.gardens){assert.equal(node.dataset.gardenState,undefined);assert.equal(node.dataset.gardenRunning,undefined);}
  for(const node of app.gardens)assert.equal(node.depth.style.getPropertyValue('transform'),'');
});

test('a paused native cover stays paused after opening and the renderer can resume it',()=>{
  const app=gardenMotionHarness({opened:false});
  const {setJardinAmbient}=load(fileURLToPath(new URL('src/lib/section-motion.mjs',theme)));
  app.doc.documentElement.dataset.rimbaAmbient='off';

  app.doc.documentElement.dataset.rimbaOpening='open';app.listeners.get('rimba-ambient-change')();app.flush();

  assert.equal(app.shell.dataset.motionState,'running','Reading entrances are independent of optional ambient motion');
  assert.equal(app.shell.dataset.gardenMotionState,'paused','Petals inherit the native cover preference');
  assert.equal(app.gardens[0].dataset.gardenState,'pending');
  assert.equal(app.gardens[0].dataset.gardenRunning,'false');
  setJardinAmbient(app.doc,true);app.flush();
  assert.equal(app.doc.documentElement.dataset.rimbaAmbient,'on');
  assert.equal(app.shell.dataset.gardenMotionState,'running');
  assert.equal(app.gardens[0].dataset.gardenState,'entered');
  assert.equal(app.gardens[0].dataset.gardenRunning,'true');
  setJardinAmbient(app.doc,false);assert.equal(app.gardens[0].dataset.gardenRunning,'false');
  app.cleanup();
});

test('explicit editor off-to-on restores flowers without replacing an initial or public guest pause',()=>{
  const app=gardenMotionHarness();
  const {restoreJardinEditorAmbient}=load(fileURLToPath(new URL('src/lib/section-motion.mjs',theme)));
  app.doc.documentElement.dataset.rimbaOpening='bypass';app.doc.documentElement.dataset.rimbaAmbient='off';

  restoreJardinEditorAmbient(app.doc,undefined,true,'private');app.listeners.get('rimba-ambient-change')();app.flush();
  assert.equal(app.doc.documentElement.dataset.rimbaAmbient,'off','Mounting an editor does not invent an enable action');
  restoreJardinEditorAmbient(app.doc,false,true,'public');
  assert.equal(app.doc.documentElement.dataset.rimbaAmbient,'off','A public guest pause remains respected');
  restoreJardinEditorAmbient(app.doc,false,false,'private');
  assert.equal(app.doc.documentElement.dataset.rimbaAmbient,'off');
  restoreJardinEditorAmbient(app.doc,false,true,'private');app.flush();
  assert.equal(app.doc.documentElement.dataset.rimbaAmbient,'on');
  assert.equal(app.shell.dataset.gardenMotionState,'running');
  assert.equal(app.gardens[0].dataset.gardenState,'entered');
  app.cleanup();
});

test('appearance updates keep already entered scenery and do not recreate the motion observer',()=>{
  const app=gardenMotionHarness();app.flush();
  const [near,far]=app.gardens;
  const observer=app.observers[0];

  app.cleanup.update({enabled:true,decorations:false});
  assert.equal(near.dataset.gardenRunning,'false');
  app.cleanup.update({enabled:true,decorations:true});app.flush();

  assert.equal(near.dataset.gardenState,'entered');
  assert.equal(near.dataset.gardenRunning,'true');
  assert.equal(far.dataset.gardenState,'pending');
  assert.equal(app.observers[0],observer);
  assert.equal(app.observers.length,1,'Changing appearance does not replace the observer or entered animation state');
  const readingState=app.content[0].dataset.jrState;
  app.cleanup.update({enabled:false,decorations:false});
  assert.equal(app.shell.dataset.motionState,'paused');
  assert.equal(app.shell.dataset.motionDisabled,'true');
  assert.equal(app.content[0].dataset.jrState,readingState);
  app.cleanup.update({enabled:true,decorations:true});app.flush();
  assert.equal(app.content[0].dataset.jrState,readingState,'Reading entrances keep their state through editor motion changes');
  assert.equal(app.observers.length,1);
  app.cleanup();
});

test('one scene starts both arrangements together in back-to-front order',()=>{
  const app=gardenMotionHarness({grouped:true});app.flush();
  const [left,right]=app.gardens;

  assert.deepEqual(left.layers.map(layer=>layer.style.getPropertyValue('--jr-layer-order')),['2','0']);
  assert.deepEqual(right.layers.map(layer=>layer.style.getPropertyValue('--jr-layer-order')),['3','1']);
  assert.equal(left.dataset.gardenState,'entered');
  assert.equal(right.dataset.gardenState,'entered','All ornaments of the same scene share its start, including the foreground');
  assert.equal(right.dataset.gardenRunning,'true');
  right.rect={...right.rect,top:600,bottom:720};app.observers[0].callback();app.flush();
  assert.equal(right.dataset.gardenState,'entered');
  assert.deepEqual(right.layers.map(layer=>layer.style.getPropertyValue('--jr-layer-order')),['3','1'],'Visibility does not reset the shared order');
  left.rect={...left.rect,top:-500,bottom:-380};right.rect={...right.rect,top:-300,bottom:-180};
  app.observers[0].callback();
  assert.equal(left.dataset.gardenRunning,'false');assert.equal(right.dataset.gardenRunning,'false');
  app.cleanup();
});

test('native scroll reveals an ornament after an observer callback exactly at the viewport boundary',()=>{
  const app=gardenMotionHarness();app.flush();
  const far=app.gardens[1];
  far.rect={...far.rect,top:796,bottom:916};app.observers[0].callback();app.flush();
  assert.equal(far.dataset.gardenState,'pending');

  far.rect={...far.rect,top:790,bottom:910};app.listeners.get('pane:scroll')();app.flush();app.flush();

  assert.equal(far.dataset.gardenState,'entered','Scrolling beyond the observer edge still activates the scene without another observer notification');
  app.cleanup();
});

test('foreground and background flowers respond at different depths without moving reading content',()=>{
  const app=gardenMotionHarness({grouped:true});app.flush();
  const [near]=app.gardens;

  assert.equal(near.depths[0].style.getPropertyValue('transform'),'translate3d(0,-2.17px,0)');
  assert.equal(near.depths[1].style.getPropertyValue('transform'),'translate3d(0,-8.07px,0)');
  assert.equal(app.content[0].depth.style.getPropertyValue('transform'),'');
  app.modal(true);
  for(const layer of near.depths)assert.equal(layer.style.getPropertyValue('transform'),'');
  app.cleanup();
});

test('native scrolling moves only visible decoration depth with one frame and resets all pause paths',()=>{
  const app=gardenMotionHarness();app.flush();const [near,far]=app.gardens;
  assert.equal(near.depth.style.getPropertyValue('transform'),'translate3d(0,-6.21px,0)');
  assert.equal(far.depth.style.getPropertyValue('transform'),'');
  near.rect={...near.rect,top:600,bottom:720};

  for(let i=0;i<3;i++)app.listeners.get('pane:scroll')();
  assert.equal(app.frames.size,1,'Native scroll writes are coalesced into one animation frame');
  app.flush();
  assert.equal(near.depth.style.getPropertyValue('transform'),'translate3d(0,5.64px,0)');
  assert.equal(app.content[0].depth.style.getPropertyValue('transform'),'','Reading content is never moved by decorative depth');
  app.shell.dataset.gardenPaused='true';app.mutations[0].callback();
  assert.equal(near.depth.style.getPropertyValue('transform'),'');
  app.shell.dataset.gardenPaused='false';app.mutations[0].callback();app.flush();
  app.doc.hidden=true;app.listeners.get('visibilitychange')();assert.equal(near.depth.style.getPropertyValue('transform'),'');
  app.doc.hidden=false;app.listeners.get('visibilitychange')();app.flush();
  near.rect={...near.rect,top:1200,bottom:1320};app.listeners.get('pane:scroll')();app.flush();
  assert.equal(near.depth.style.getPropertyValue('transform'),'');
  app.cleanup();
  for(const settings of [{enabled:false},{decorations:false},{reduced:true},{opened:false}]){
    const disabled=gardenMotionHarness(settings);disabled.flush();disabled.listeners.get('pane:scroll')();disabled.flush();
    assert.equal(disabled.gardens[0].depth.style.getPropertyValue('transform'),'');disabled.cleanup();
  }
});
