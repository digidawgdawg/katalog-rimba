import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const theme=new URL('../resources/invitations/themes/minimalist/clair-obscur-scroll/',import.meta.url);
const {visibleConfig,visibleSections,weddingMonth}=await import(new URL('src/lib/presentation.mjs',theme));
const sample=JSON.parse(fs.readFileSync(new URL('invitation.config.json',theme),'utf8'));
const runtime=createRequire(new URL('../resources/js/build/package.json',import.meta.url));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
function createLoader(overrides={},globals={}){
const modules=new Map();
function load(file){
  if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
  if(modules.has(file))return modules.get(file).exports;
  const module={exports:{}};modules.set(file,module);
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
  function require(name){
    if(name in overrides)return overrides[name];
    if(!name.startsWith('.'))return runtime(name);
    const base=path.resolve(path.dirname(file),name),target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
    if(!target)throw Error('Missing '+name);return load(target);
  }
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/clair-obscur-scroll'}},...globals},{filename:file});return module.exports;
}
return load;
}
const load=createLoader();
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

test('the phone preview cannot wash out the white cover text with its generic light overlay',()=>{
  const postcss=runtime('postcss'),classes=new Set(['invitation-preview-screen','rimba-opening','minimalist-cover-visual']);
  const attributes={'data-cover':'clair-obscur-scroll','data-opening-style':'minimalist','data-cover-design':'cinematic','data-cover-has-art':'true'};
  const sheets=[fs.readFileSync(path.resolve('public/assets/react-invitation.css'),'utf8'),fs.readFileSync(new URL('public/opening.css',theme),'utf8'),fs.readFileSync(path.resolve('public/assets/invitation-preview-phone.css'),'utf8')];
  let winner=null;
  for(const css of sheets)postcss.parse(css).walkRules(rule=>{
    for(const selector of rule.selectors||[]){
      if(!selector.trim().endsWith('.minimalist-cover-visual::after'))continue;
      if([...selector.matchAll(/\.([\w-]+)/g)].some(([,name])=>!classes.has(name)))continue;
      if([...selector.matchAll(/\[([\w-]+)=['"]?([^\]'"\s]+)['"]?\]/g)].some(([,name,value])=>attributes[name]!==value))continue;
      const specificity=(selector.match(/\.[\w-]+|\[[^\]]+\]/g)||[]).length;
      rule.walkDecls('background',declaration=>{
        if(!winner||specificity>=winner.specificity)winner={value:declaration.value,specificity,selector};
      });
    }
  });
  assert.ok(winner);
  assert.doesNotMatch(winner.value,/--opening-bg/,'The phone frame must not replace the dark photo scrim with an ivory wash');
  assert.match(winner.selector,/data-cover=['"]?clair-obscur-scroll/,'The theme owns the effective photo overlay');
});

test('cover names remain fully opaque throughout their entrance, including the first frame',()=>{
  const postcss=runtime('postcss');
  for(const [file,name] of [['public/opening.css','co-opening-name'],['src/app/globals.css','co-signature-arrive']]){
    let found=false;
    postcss.parse(fs.readFileSync(new URL(file,theme),'utf8')).walkAtRules('keyframes',rule=>{
      if(rule.params!==name)return;
      found=true;rule.walkDecls('opacity',declaration=>assert.equal(Number(declaration.value),1,`${name} must not fade readable text into its photograph`));
    });
    assert.ok(found);
  }
});

test('Clair Obscur exposes all fourteen Warisan sections, without capping the gallery',()=>{
  const content=structuredClone(sample);
  content.gallery=Array.from({length:53},(_,i)=>({src:`/photo-${i}.jpg`,alt:`Photo ${i}`}));
  assert.equal(visibleSections(content,'/video.webm').length,14);
  assert.equal(visibleConfig(content).gallery.length,53);
});

test('lower package rights cannot be enabled through section flags or media',()=>{
  const content=structuredClone(sample);
  Object.keys(content.entitlements).forEach(key=>content.entitlements[key]=false);
  content.entitlements.photos=15;
  const result=visibleConfig(content);
  assert.deepEqual(result.loveStory,[]);
  assert.deepEqual(result.rundown,{akad:[],resepsi:[]});
  assert.equal(result.giftShipping,null);
  const ids=visibleSections(content,'/video.webm');
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut']) assert.ok(!ids.includes(id));
});

test('missing media never receives demo photographs, audio, or video',()=>{
  const content=structuredClone(sample);
  content.gallery=[];content.music={src:'',file:''};
  content.couple.bride.photo='';content.couple.groom.photo='';
  assert.deepEqual(visibleConfig(content).gallery,[]);
  assert.equal(visibleConfig(content).music.src,'');
  assert.ok(!visibleSections(content,'').includes('video'));
});

test('section order and visibility remain editable and reject unknown sections',()=>{
  const content=structuredClone(sample);
  content.sections={order:['closing','unknown','cover','closing','gallery'],enabled:{closing:true,unknown:true,cover:true,gallery:false}};
  assert.deepEqual(visibleSections(content,'/video.webm'),['closing','cover']);
});

test('assets are local and original visual files ship with the master',()=>{
  for(const name of ['clair-couple-v1','clair-venue-v1','clair-detail-v1','clair-bride-v1','clair-groom-v1']){
    assert.ok(fs.statSync(new URL(`public/images/${name}.webp`,theme)).size>1000);
  }
  assert.match(sample.music.src,/\/clair-obscur-scroll\/audio\//);
  assert.match(sample.demoVideo,/\/clair-obscur-scroll\/video\//);
});

test('all Warisan sections render in both languages with real interactions and no broken media sources',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`));
    assert.match(html,/data-scroll-reader/);assert.match(html,/data-gallery-navigation="buttons"/);
    assert.match(html,/<video[^>]*controls=""/);assert.match(html,/<form/);
    assert.match(html,/<input[^>]*type="radio"/);assert.match(html,/calendar\.google\.com/);
    assert.match(html,/instagram\.com\/alya.contoh/);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!clair-obscur-scroll)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|clair-couple-v1|clair-bride-v1|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered and lower-package sections cannot leak into the reader',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  assert.equal((render(c).match(/data-photo="/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

test('Clair Obscur keeps the invitation unobstructed without preview settings or floating play controls',()=>{
  for(const mode of ['catalog','private','public']){
    const html=render(structuredClone(sample),{mode});
    assert.doesNotMatch(html,/co-preview-tools|co-tools|co-icon-button|Tampilan contoh|Preview appearance/);
    assert.match(html,/<video[^>]*controls=""/,'Video playback remains available in its own section');
    assert.match(html,/<audio[^>]*clair-notes\.wav/,'Music still follows the invitation opening gesture');
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
  }
});



test('the cover follows the customer photo and collapses an empty or unsafe photo area',()=>{
  const Cover=load(path.resolve(new URL('src/components/sections/CoverSection.tsx',theme).pathname.replace(/^\/([A-Za-z]:)/,'$1'))).default;
  for(const heroSrc of ['',undefined,'javascript:alert(1)']){
    const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc,locale:'id'}));
    assert.match(html,/data-has-photo="false"/);assert.doesNotMatch(html,/co-cover-image|src=""/);assert.match(html,/\u2193/);
  }
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc:'/customer/cover.webp',locale:'id'}));
  assert.match(html,/data-has-photo="true"/);assert.match(html,/src="\/customer\/cover.webp"/);
});

test('guest details are optional, escaped and never granted by customer flags on a lower package',()=>{
 const config=structuredClone(sample);config.guestInfo={transport:'<script>unsafe</script>',accommodation:'Hotel pilihan keluarga',note:''};
 let html=render(config);assert.match(html,/&lt;script&gt;unsafe&lt;\/script&gt;/);assert.doesNotMatch(html,/<script/);
 config.entitlements.customStyle=false;html=render(config);assert.doesNotMatch(html,/Hotel pilihan keluarga|co-guest-details/);
 config.entitlements.customStyle=true;config.guestInfo={transport:'',accommodation:'',note:''};assert.doesNotMatch(render(config),/co-guest-details/);
});

test('the renderer boundary accepts optional guest details and rejects malformed or oversized values',()=>{
 const {isInvitationConfig}=load(path.resolve('resources/invitations/themes/minimalist/clair-obscur-scroll/src/lib/validate-config.ts'));
 assert.equal(isInvitationConfig(sample),true);
 for(const guestInfo of [null,[],{transport:3,accommodation:''},{transport:'',accommodation:[]},{transport:'',accommodation:'',note:{}},{transport:'x'.repeat(1001),accommodation:''}])assert.equal(isInvitationConfig({...structuredClone(sample),guestInfo}),false);
 const config=structuredClone(sample);delete config.guestInfo;assert.equal(isInvitationConfig(config),true);
});

test('the full calendar handles leap years, Monday alignment and invitation time zones',()=>{
  const leap=weddingMonth('2028-02-29T23:30:00+07:00','en');
  assert.equal(leap.month,'February 2028');assert.equal(leap.days.filter(Boolean).length,29);
  assert.equal(leap.days[0],null);assert.equal(leap.days[1].number,1);
  assert.equal(leap.days.filter(day=>day?.selected).length,1);
  assert.equal(leap.days.find(day=>day?.selected).iso,'2028-02-29');
  const shifted=weddingMonth('2027-11-21T18:30:00Z','id','Asia/Makassar');
  assert.equal(shifted.days.find(day=>day?.selected).iso,'2027-11-22');
  for(const input of ['', 'unknown', '2027-99-99'])assert.equal(weddingMonth(input),null);
  assert.equal(weddingMonth(sample.weddingDate,'id','Invalid/Zone'),null);
});

test('the location photograph follows its own upload and never falls back to an unrelated gallery image',()=>{
  const c=structuredClone(sample);c.sectionPhotos.event=[{src:'/customer/venue.webp',alt:'Lokasi keluarga'}];
  let html=render(c);assert.match(html,/class="co-location-photo"/);assert.match(html,/src="\/customer\/venue.webp"/);
  c.sectionPhotos.event=[];html=render(c);assert.doesNotMatch(html,/class="co-location-photo"/);
  c.sectionPhotos.event=[{src:'javascript:alert(1)',alt:'Unsafe'}];html=render(c);assert.doesNotMatch(html,/class="co-location-photo"|javascript:/);
});

test('the monochrome invitation keeps one closing countdown and the gallery uses its own theme styles',()=>{
  const html=render(structuredClone(sample));
  assert.match(html,/co-cover-image/);assert.match(html,/co-greeting/);assert.match(html,/co-timeline/);assert.match(html,/co-gift-icon/);
  assert.match(html,/co-lightbox-image/);assert.doesNotMatch(html,/mm-lightbox-image|Botanical|botanical|clair-silk|clair-paper/);
  assert.equal((html.match(/aria-label="Hitung mundur pernikahan"/g)||[]).length,1);
  const closing=html.slice(html.indexOf('data-slide-id="closing"'));
  assert.match(closing,/Hitung mundur pernikahan/);assert.match(closing,/Rimba Digital/);
});

test('the five original photos and all configured media are delivered locally',()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8'));
  assert.equal(manifest.assets.filter(item=>item.path.endsWith('.webp')).length,5);
  const urls=JSON.stringify(sample).match(/\/assets\/renderers\/clair-obscur-scroll\/[a-z0-9/.-]+/g)||[];
  for(const url of urls)assert.ok(fs.statSync(new URL('public/'+url.split('/clair-obscur-scroll/')[1],theme)).size>0,url);
  for(const image of manifest.assets.filter(item=>item.path.endsWith('.webp'))){assert.ok(image.generationPrompt.length>60);assert.equal(image.generationTool,'image_gen (built-in)');}
});

test('the new dresscode retains every edited colour and shows a readable unavailable label instead of CSS URLs',()=>{
  const Dress=load(fileURLToPath(new URL('src/components/sections/DressCodeSection.tsx',theme))).default,c=structuredClone(sample);
  c.dressCode={theme:'Busana <keluarga>',description:'Formal yang nyaman.',colors:[{name:'Noir',hex:'#222'},{name:'Taupe',hex:'#C3BBB2'},{name:'Referensi keluarga',hex:'url(https://unsafe.example)'},...Array.from({length:5},(_,i)=>({name:'Pilihan '+i,hex:'#AAA'}))],avoid:['Putih pengantin','']};
  const html=renderToStaticMarkup(React.createElement(Dress,{config:c,locale:'id'}));
  for(const text of ['Busana &lt;keluarga&gt;','Formal yang nyaman.','Referensi keluarga','Referensi warna belum tersedia','Putih pengantin'])assert.ok(html.includes(text));
  assert.equal((html.match(/class="co-fabric"/g)||[]).length,8);
  assert.equal((html.match(/aria-pressed="false"/g)||[]).length,7);
  assert.match(html,/--co-swatch:#222/);assert.doesNotMatch(html,/unsafe.example|url\(|co-look-strip/);
  c.dressCode={theme:'',description:'',colors:[],avoid:[]};
  const empty=renderToStaticMarkup(React.createElement(Dress,{config:c,locale:'en'}));
  assert.doesNotMatch(empty,/co-swatches|co-dress-intro|co-dress-avoid|<h3(?:\s|>)|<p(?:\s|>)/);
});

test('dresscode selection stays unique for duplicate colours and clears when the editor changes its palette',()=>{
  const state=[];let cursor=0;
  const react={...React,useState:initial=>{const i=cursor++;if(!(i in state))state[i]=initial;return[state[i],value=>{state[i]=value;}];}};
  const Dress=createLoader({react})(fileURLToPath(new URL('src/components/sections/DressCodeSection.tsx',theme))).default,c=structuredClone(sample);
  c.dressCode.colors=[{name:'Noir',hex:'#222'},{name:'Noir',hex:'#222'}];
  const find=(tree)=>{if(!tree||typeof tree!=='object')return null;if(tree.type==='button')return tree;return React.Children.toArray(tree.props?.children).map(find).find(Boolean);};
  const renderDress=()=>{cursor=0;return Dress({config:c,locale:'en'});};
  find(renderDress()).props.onClick();
  const html=renderToStaticMarkup(renderDress());assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1);assert.match(html,/Selected colour: Noir/);
  c.dressCode.colors=[];assert.doesNotMatch(renderToStaticMarkup(renderDress()),/Selected colour|co-swatches/);
});

test('the photo album exposes all safe customer images, including one-photo galleries, and keeps original lightbox indexes',()=>{
  const Gallery=load(fileURLToPath(new URL('src/components/sections/GallerySection.tsx',theme))).default;
  const photos=Array.from({length:53},(_,i)=>({src:'/customer/album-'+i+'.webp',alt:'Kenangan '+i}));
  let html=renderToStaticMarkup(React.createElement(Gallery,{photos:[{src:'javascript:alert(1)',alt:'Unsafe'},...photos],locale:'id'}));
  assert.equal((html.match(/data-photo="/g)||[]).length,53);
  assert.match(html,/co-album-grid/);assert.match(html,/co-album-feature/);assert.match(html,/Lihat foto 53/);
  assert.match(html,/data-photo="52"/);assert.match(html,/data-gallery-dialog/);assert.match(html,/aria-label="Foto berikutnya"/);assert.doesNotMatch(html,/javascript:|Unsafe|src=""/);
  html=renderToStaticMarkup(React.createElement(Gallery,{photos:[photos[0]],locale:'en'}));assert.equal((html.match(/data-photo="/g)||[]).length,1);
  assert.match(html,/Enlarge photo 1/);
  html=renderToStaticMarkup(React.createElement(Gallery,{photos:[],locale:'en'}));assert.doesNotMatch(html,/co-album-grid|src=""/);assert.match(html,/Photos will appear here/);
});

function motionHarness({opened=true,reduced=false,enabled=true,supported=true}={}){
  const listeners=new Map(),frames=new Map(),observers=[];let id=0,modal=false;
  const media={matches:reduced,addEventListener:(key,cb)=>listeners.set('media:'+key,cb),removeEventListener:key=>listeners.delete('media:'+key)};
  const view={matchMedia:()=>media,requestAnimationFrame:cb=>{frames.set(++id,cb);return id;},cancelAnimationFrame:key=>frames.delete(key)};
  if(supported){
    view.IntersectionObserver=class{constructor(callback,options){this.callback=callback;this.options=options;this.observed=new Set();observers.push(this);}observe(node){this.observed.add(node);}unobserve(node){this.observed.delete(node);}disconnect(){this.observed.clear();}};
    view.MutationObserver=class{constructor(callback){this.callback=callback;}observe(){}disconnect(){}};
  }
  const nodes=['heading','cover-photo','type','album','fabric'].map(profile=>({dataset:{coReveal:profile},rect:{top:100,bottom:220,left:20,right:360,width:340,height:120},matches:()=>false,closest:()=>null,parentElement:null,contains:()=>false,getBoundingClientRect(){return this.rect;},removeAttribute(key){if(key==='data-co-state')delete this.dataset.coState;}}));
  const doc={defaultView:view,hidden:false,documentElement:{dataset:{rimbaOpening:opened?'open':'closed'}},addEventListener:(key,cb)=>listeners.set(key,cb),removeEventListener:key=>listeners.delete(key)};
  const pane={querySelectorAll:()=>nodes,getBoundingClientRect:()=>({top:0,bottom:844,left:0,right:390,width:390,height:844})};
  const shell={ownerDocument:doc,dataset:{},querySelector:selector=>selector==='[data-scroll-reader]'?pane:modal?{}:null,addEventListener:(key,cb)=>listeners.set(key,cb),removeEventListener:key=>listeners.delete(key)};
  const observe=load(fileURLToPath(new URL('src/lib/section-motion.mjs',theme))).observeClairMotion;
  const cleanup=observe(shell,{enabled}),flush=()=>{for(let i=0;i<2;i++){const batch=[...frames.values()];frames.clear();batch.forEach(callback=>callback());}};
  return{nodes,pane,shell,doc,media,observers,listeners,frames,flush,cleanup,modal(value){modal=value;listeners.get('visibilitychange')();}};
}

test('cinematic motion waits for opening and real visibility, reveals only once, and cleans up scheduled work',()=>{
  const app=motionHarness({opened:false}),node=app.nodes[0],observer=app.observers[0];
  observer.callback([{target:node,isIntersecting:true}]);app.flush();assert.equal(node.dataset.coState,'pending');assert.equal(app.frames.size,0);
  app.doc.documentElement.dataset.rimbaOpening='open';app.listeners.get('invitation-open')();app.flush();
  assert.equal(node.dataset.coState,'shown');assert.equal(observer.observed.has(node),false);
  app.listeners.get('invitation-open')();app.flush();assert.equal(node.dataset.coState,'shown');
  app.cleanup();assert.equal(node.dataset.coState,undefined);assert.equal(node.dataset.coReveal,'heading');assert.equal(app.frames.size,0);assert.equal(app.listeners.size,0);
});

test('motion defers behind media, hidden tabs and dialogs and keyboard focus bypasses decorative entrances',()=>{
  const app=motionHarness(),node=app.nodes[3];
  node.rect={...node.rect,top:1200,bottom:1320};app.flush();
  app.observers[0].callback([{target:node,isIntersecting:true}]);app.flush();assert.equal(node.dataset.coState,'pending');
  node.rect={...node.rect,top:100,bottom:220};app.doc.hidden=true;app.listeners.get('visibilitychange')();app.flush();assert.equal(node.dataset.coState,'pending');
  app.doc.hidden=false;app.listeners.get('invitation-video-play')();app.listeners.get('visibilitychange')();app.flush();assert.equal(node.dataset.coState,'pending');
  app.listeners.get('invitation-video-stop')();app.modal(true);app.flush();assert.equal(node.dataset.coState,'pending');
  app.modal(false);const button={contains:target=>target===node};app.listeners.get('focusin')({target:button});assert.equal(node.dataset.coState,'instant');
  app.flush();assert.equal(node.dataset.coState,'instant');app.cleanup();
  for(const settings of [{reduced:true},{enabled:false},{supported:false}]){const immediate=motionHarness(settings);for(const item of immediate.nodes)assert.equal(item.dataset.coState,undefined);immediate.cleanup();}
});

test('Reduced Motion changes release pending photos without replaying content already read',()=>{
  const app=motionHarness();app.flush();assert.equal(app.nodes[0].dataset.coState,'shown');
  app.media.matches=true;app.listeners.get('media:change')();assert.equal(app.nodes[0].dataset.coState,undefined);
  app.media.matches=false;app.listeners.get('media:change')();assert.equal(app.nodes[0].dataset.coState,'instant');
  app.cleanup();for(const observer of app.observers)assert.equal(observer.observed.size,0);
});

test('the four-thumbnail album selects the main photo, opens its correct lightbox index and supports keyboard choices',()=>{
  let state='',focused=-1,scrolled=-1;
  const targets=Array.from({length:5},(_,index)=>({focus(){focused=index;},scrollIntoView(){scrolled=index;}}));
  const react={...React,useState:()=>[state,value=>{state=value;}],useRef:()=>({current:{querySelectorAll:()=>targets}})};
  const Album=createLoader({react})(fileURLToPath(new URL('src/components/sections/GallerySection.tsx',theme))).PhotoAlbum;
  const photos=Array.from({length:5},(_,index)=>({src:'/family/'+index+'.webp',alt:'Foto '+index})),opened=[],opener={};
  const find=(tree,match)=>{if(!tree||typeof tree!=='object')return null;if(match(tree))return tree;return React.Children.toArray(tree.props?.children).map(child=>find(child,match)).find(Boolean);};
  const renderAlbum=()=>Album({photos,locale:'id',openPhoto:(index,button)=>opened.push([index,button])});
  let tree=renderAlbum();find(tree,node=>node.props?.role==='tab'&&node.props['data-photo']===3).props.onClick();
  tree=renderAlbum();assert.equal(find(tree,node=>node.props?.motion==='album').props.src,'/family/3.webp');assert.equal(scrolled,3);
  find(tree,node=>node.props?.className==='co-album-zoom').props.onClick({currentTarget:opener});assert.deepEqual(opened,[[3,opener]]);
  find(tree,node=>node.props?.role==='tab'&&node.props['data-photo']===3).props.onKeyDown({key:'End',preventDefault(){},stopPropagation(){}});
  tree=renderAlbum();assert.equal(find(tree,node=>node.props?.motion==='album').props.src,'/family/4.webp');assert.equal(focused,4);
  photos.splice(1);tree=renderAlbum();assert.equal(find(tree,node=>node.props?.motion==='album').props.src,'/family/0.webp');
  assert.ok(!find(tree,node=>node.props?.role==='tablist'));
});

