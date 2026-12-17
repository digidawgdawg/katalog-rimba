import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/floral/flower-garden/',import.meta.url);
const {visibleConfig,visibleSections}=await import(new URL('src/lib/presentation.mjs',theme));
const sample=JSON.parse(fs.readFileSync(new URL('invitation.config.json',theme),'utf8'));
const runtime=createRequire(new URL('../resources/js/build/package.json',import.meta.url));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const display=staticDressCodeRuntime(React,runtime('react/jsx-runtime'));
const modules=new Map();
function load(file){
  if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
  if(modules.has(file))return modules.get(file).exports;
  const module={exports:{}};modules.set(file,module);
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
  function require(name){
    if(name==='react/jsx-runtime')return display;
    if(!name.startsWith('.'))return runtime(name);
    const base=path.resolve(path.dirname(file),name),target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
    if(!target)throw Error('Missing '+name);return load(target);
  }
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/flower-garden'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

test('Flower Garden exposes all fourteen Warisan sections, without capping the gallery',()=>{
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

const kit=['fg-sky','fg-mountains','fg-lake-bridge','fg-gate','fg-gazebo','fg-birdbath','fg-grass','fg-hedge','fg-lakeshore','fg-tree-oak','fg-tree-cypress','fg-tree-faded','fg-tree-blossom','fg-tree-saplings','fg-cover-mist',
  'fg-bouquet-left','fg-bouquet-right','fg-peony-cluster','fg-tulips','fg-hollyhock','fg-stem-lavender','fg-stem-cosmos','fg-stem-delphinium','fg-stem-iris','fg-stem-foxglove','fg-garland-blossom','fg-garland-peony','fg-garland-wild','fg-peony','fg-leaf-sprig',
  'fg-swan-1','fg-swan-2','fg-hummingbird','fg-butterfly-pink','fg-butterfly-lilac','fg-flock','fg-bird-1','fg-bird-2','fg-bird-3','fg-bird-4',
  'fg-frame-oval-mauve','fg-frame-oval-ivory','fg-frame-event','fg-frame-filigree','fg-frame-quote','fg-divider-ribbon','fg-linen'];

test('the rendered garden kit ships locally with the master, its demo media included',()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8'));
  for(const name of kit){
    assert.ok(fs.statSync(new URL(`public/images/${name}.webp`,theme)).size>1000,name);
    assert.ok(manifest.assets[`images/${name}.webp`]?.source.startsWith('assets/flower-garden/'),name);
  }
  assert.ok(fs.statSync(new URL('public/opening.css',theme)).size>1000);
  assert.match(sample.music.src,/\/flower-garden\/audio\//);
  assert.match(sample.demoVideo,/\/flower-garden\/video\//);
  for(const media of [sample.music.src,sample.demoVideo,...sample.gallery.map(photo=>photo.src)])assert.ok(fs.existsSync(new URL('public/'+media.replace('/assets/renderers/flower-garden/',''),theme)),media);
});

test('all sections render in both languages with framed photos, real interactions and no foreign media',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`),id);
    for(const art of ['fg-frame-oval-mauve','fg-frame-oval-ivory','fg-frame-quote','fg-frame-filigree','fg-gazebo','fg-birdbath','fg-lake-bridge','fg-hummingbird','fg-divider-ribbon'])assert.match(html,new RegExp(art+'\\.webp'),art);
    assert.equal((html.match(/fg-frame-event\.webp/g)||[]).length,2);
    assert.match(html.split('data-slide-id="closing"')[1],/fg-birdbath\.webp/);
    assert.match(html,/data-gallery-navigation="gestures"/);assert.match(html,/<video[^>]*controls=""/);
    assert.match(html,/<form/);assert.match(html,/<input[^>]*type="radio"/);assert.match(html,/calendar\.google\.com/);
    assert.match(html,/instagram\.com\/nara.contoh/);assert.match(html,/class="fg-countdown"/);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!flower-garden)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|fg-demo-|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered and lower-package sections cannot leak into the reader',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  assert.equal((render(c).match(/data-photo="/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

test('the cover follows the customer photo and collapses an empty or unsafe photo area',()=>{
  const Cover=load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme))).default;
  for(const heroSrc of ['',undefined,'javascript:alert(1)']){
    const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc,locale:'id'}));
    assert.match(html,/data-has-photo="false"/);assert.doesNotMatch(html,/src=""|javascript:/);
  }
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc:'/customer/cover.webp',locale:'id'}));
  assert.match(html,/data-has-photo="true"/);assert.match(html,/src="\/customer\/cover.webp"/);assert.match(html,/fg-frame-oval-mauve\.webp/);
});

test('Warisan keeps the garden alive while lower tiers keep entrances without ambient motion',()=>{
  const premium=render(structuredClone(sample));
  assert.match(premium,/data-ambient="on"/);assert.match(premium,/data-motion-authored/);
  const content=structuredClone(sample);content.entitlements.customStyle=false;
  const basic=render(content);
  assert.match(basic,/data-animation="on"/);assert.match(basic,/data-ambient="off"/);
  const still=render(structuredClone(sample),{style:{animation:false}});
  assert.match(still,/data-animation="off"/);
  const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8');
  for(const rule of [/\[data-ambient=on\] \.fg-sway>img\{animation:fg-goyang/,/\[data-ambient=on\] \.fg-bird\{animation:fg-fly/,/\[data-ambient=on\] \.fg-butterfly img\{animation:fg-flap/,/@keyframes fg-goyang\{from\{rotate:-3deg\}to\{rotate:3deg\}\}/])assert.match(css,rule);
});

test('the swallow flaps through its four wing poses in the order 1-2-3-4-3-2',()=>{
  const html=render(structuredClone(sample));
  assert.match(html,/fg-wing-1[^>]*fg-bird-1\.webp[\s\S]*fg-wing-2[^>]*fg-bird-2\.webp[\s\S]*fg-wing-3[^>]*fg-bird-3\.webp[\s\S]*fg-wing-4[^>]*fg-bird-4\.webp/);
  const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8');
  const visible=frame=>{const body=css.match(new RegExp(`@keyframes fg-wing-${frame}\\{(.*?)\\}\\}`))[1];return [0,16.66,33.33,50,66.66,83.33].map(at=>{let value=0;for(const [,stops,opacity] of body.matchAll(/([\d.,%]+)\{opacity:(\d)/g))for(const stop of stops.split(','))if(parseFloat(stop)<=at)value=+opacity;return value;});};
  const order=[0,1,2,3,4,5].map(step=>[1,2,3,4].find(frame=>visible(frame)[step]===1));
  assert.deepEqual(order,[1,2,3,4,3,2]);
});

test('every reveal uses a known choreography so no element can stay hidden',()=>{
  const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8'),html=render(structuredClone(sample));
  const kinds=new Set([...html.matchAll(/data-fg-reveal="([^"]+)"/g)].map(match=>match[1]));
  assert.ok(kinds.size>10);
  for(const kind of kinds)assert.ok(css.includes(`[data-fg-reveal=${kind}]`),kind);
  assert.match(css,/prefers-reduced-motion:reduce/);
  assert.match(css,/\[data-animation=off\] \[data-fg-state\]\{opacity:1!important/);
});

test('attire keeps custom guidance and offers safe named references without extra keyboard stops',()=>{
  const content=structuredClone(sample);content.dressCode={theme:'Soft <ivory>',description:'Busana pilihan keluarga.',colors:[{name:'Ivory',hex:'#EFE6D6'},{name:'Mocha keluarga',hex:'#6F5B45'},{name:'Unsafe',hex:'url(javascript:alert(1))'}],avoid:['Neon']};
  const Dress=load(fileURLToPath(new URL('src/components/sections/DressCodeSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Dress,{config:content,locale:'en'}));
  for(const text of ['Soft &lt;ivory&gt;','Busana pilihan keluarga.','Mocha keluarga','Neon'])assert.ok(html.includes(text),text);
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,2);assert.match(html,/role="group"/);assert.doesNotMatch(html,/<button|aria-pressed|Unsafe|javascript:/);
});

test('each nonempty ceremony lists its moments on the dotted rail without changing saved events',()=>{
  const content=structuredClone(sample);content.events.akad.title='Upacara <keluarga>';content.rundown={akad:[{time:'Pagi hari',title:'Doa & restu'},{time:'',title:'Ramah tamah'}],resepsi:[]};
  const Rundown=load(fileURLToPath(new URL('src/components/sections/RundownSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Rundown,{config:content,locale:'id'}));
  assert.match(html,/Upacara &lt;keluarga&gt;/);assert.match(html,/Pagi hari/);assert.match(html,/Doa &amp; restu/);
  assert.equal((html.match(/class="fg-itinerary"/g)||[]).length,1);assert.equal((html.match(/<li/g)||[]).length,2);
});

test('the reception keeps its own heading when the ceremony is hidden',()=>{
  const solo=structuredClone(sample);solo.sections.enabled.akad=false;
  const html=render(solo);
  assert.match(html,/fg-agenda-second fg-agenda-solo/);assert.doesNotMatch(html,/class="fg-countdown"/);
});

test('the opening scene ships with the master and slides away like the reference top cover',()=>{
  const css=fs.readFileSync(new URL('public/opening.css',theme),'utf8');
  assert.match(css,/\[data-state=leaving\]\{transform:translate3d\(0,-120%,0\)/);
  assert.match(css,/transition:transform 1\.8s var\(--fgo-ease\)/);
  assert.match(css,/--fgo-ease:cubic-bezier\(\.23,\.56,\.38,\.78\)/);
  assert.match(css,/prefers-reduced-motion:reduce/);
  const blade=fs.readFileSync(new URL('../resources/views/components/flower-garden-opening-scene.blade.php',import.meta.url),'utf8');
  for(const art of ['fg-mountains','fg-lake-bridge','fg-gate','fg-swan-1','fg-swan-2','fg-flock','fg-bird-'])assert.ok(blade.includes(art),art);
  assert.match(blade,/data-opening-button disabled/);
});
