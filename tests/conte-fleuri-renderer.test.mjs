import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/floral/conte-fleuri-scroll/',import.meta.url);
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
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/conte-fleuri-scroll'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

const {revealDelays,REVEAL}=load(fileURLToPath(new URL('src/lib/useStoryMotion.ts',theme)));
const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8');

test('Conte Fleuri exposes all fourteen Warisan sections, without capping the gallery',()=>{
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

const painted=['cf-cover-garden','cf-willow','cf-bluebell','cf-hydrangea','cf-climbing-rose','cf-peony-rose','cf-ribbon-bow','cf-rose-garland','cf-gazebo','cf-hanging-blossom','cf-swan-1','cf-swan-2',
  'cf-stem-delphinium','cf-stem-foxglove','cf-stem-cosmos','cf-stem-lavender','cf-stem-iris','cf-hollyhock','cf-bouquet-left','cf-bouquet-right','cf-peony','cf-peony-cluster','cf-tulips','cf-rose','cf-rose-corner',
  'cf-garland-peony','cf-garland-blossom','cf-garland-wild','cf-leaf-sprig','cf-butterfly-pink','cf-butterfly-lilac'];
const drawn=['cf-corner','cf-crest','cf-cut-frame','cf-cut-mask','cf-mirror','cf-scallop-frame','cf-divider','cf-crown-pattern','cf-castle','cf-curtain','cf-valance','cf-scroll-corner','cf-satin','cf-rococo-corner'];

test('Conte Fleuri ships original paintings and drawn ornaments with matching asset metadata',async()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8'));
  const sharp=runtime('sharp');
  for(const name of painted){
    const key=`images/${name}.webp`;
    const file=fs.readFileSync(new URL(`public/${key}`,theme));
    const asset=manifest.assets[key];
    const image=sharp(file);
    const {format,width,height}=await image.metadata();
    assert.match(asset?.source??'',/^Original ImageGen illustration for Conte Fleuri\b/,name);
    assert.equal(file.length,asset.bytes,name);
    assert.equal(createHash('sha256').update(file).digest('hex'),asset.sha256,name);
    assert.deepEqual([format,width,height],['webp',asset.width,asset.height],name);
    assert.equal((await image.stats()).isOpaque,name==='cf-cover-garden',name);
  }
  for(const name of drawn){
    const svg=fs.readFileSync(new URL(`public/images/${name}.svg`,theme),'utf8');
    assert.match(svg,/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox=/,name);assert.doesNotMatch(svg,/<script|href=|katsudoto/i,name);
    assert.ok(manifest.assets[`images/${name}.svg`],name);
  }
  assert.doesNotMatch(JSON.stringify(manifest.assets),/katsudoto\.id|cdn\.katsudoto/i);
  for(const media of [sample.music.src,sample.demoVideo,...sample.gallery.map(photo=>photo.src)])assert.ok(fs.existsSync(new URL('public/'+media.replace('/assets/renderers/conte-fleuri-scroll/',''),theme)),media);
});

test('all sections render in both languages with framed photos, real interactions and no foreign media',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`),id);
    for(const art of ['cf-mirror\\.svg','cf-scallop-frame\\.svg','cf-cut-frame\\.svg','cf-crest\\.svg','cf-curtain\\.svg','cf-castle\\.svg','cf-satin\\.svg','cf-rococo-corner\\.svg','cf-gazebo\\.webp'])assert.match(html,new RegExp(art),art);
    assert.match(css,/cf-cover-garden\.webp/);
    for(const [label,pattern] of [['calendar',/class="cf-calendar"/],['wedding day',/aria-current="date"/],['countdown',/class="cf-countdown"/],['gallery buttons',/data-gallery-navigation="buttons"/],['video',/<video[^>]*controls=""/],['bank accordion',/<details class="cf-account"/],
      ['form',/<form/],['radio',/<input[^>]*type="radio"/],['calendar link',/calendar\.google\.com/],['instagram',/instagram\.com\/aruna.contoh/]])assert.match(html,pattern,label);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|katsudoto|\/assets\/renderers\/(?!conte-fleuri-scroll)/i);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|cf-demo-|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered and lower-package sections cannot leak into the reader',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  assert.equal((render(c).match(/data-photo="/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

test('the cover follows the customer photo and shows the initial when the photo is missing or unsafe',()=>{
  const Cover=load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme))).default;
  for(const heroSrc of ['',undefined,'javascript:alert(1)']){
    const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc,locale:'id'}));
    assert.match(html,/data-has-photo="false"/);assert.match(html,/cf-photo-fallback/);assert.doesNotMatch(html,/src=""|javascript:/);
  }
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc:'/customer/cover.webp',locale:'id'}));
  assert.match(html,/data-has-photo="true"/);assert.match(html,/src="\/customer\/cover.webp"/);assert.match(html,/cf-mirror\.svg/);
});

test('the cover enters in stages: garden, mirror, crest, plaque, then ornaments 240ms apart',()=>{
  const html=render(structuredClone(sample)),cover=html.split('data-slide-id="greeting"')[0];
  const at=[...cover.matchAll(/data-cf-at="(\d+)"/g)].map(match=>Number(match[1]));
  assert.deepEqual(at.slice(0,2),[0,1300]);
  assert.ok(cover.includes('data-cf-reveal="settle" data-cf-at="0"'));
  const ornaments=[...cover.matchAll(/data-cf-reveal="[a-z]+" data-cf-at="(\d+)" data-cf-role="ornament"/g)].map(match=>Number(match[1])).sort((a,b)=>a-b);
  assert.equal(ornaments.length,9);ornaments.forEach((value,index)=>assert.equal(value,1300+index*240));
});

test('each card opens copy first, then its ornaments, with the reference stagger and caps',()=>{
  const delays=(...args)=>[...revealDelays(...args)];
  assert.deepEqual(delays(['content','content','ornament','ornament']),[0,160,380,540]);
  assert.deepEqual(delays(['content','ornament','content'],true),[300,0,460]);
  const many=delays(Array.from({length:12},(_,i)=>i<8?'content':'ornament'));
  assert.equal(Math.max(...many.slice(0,8)),REVEAL.firstCap);
  assert.equal(many[8],REVEAL.leadCap+REVEAL.gap);
  assert.ok(Math.max(...many)<=REVEAL.leadCap+REVEAL.gap+REVEAL.secondCap);
});

test('every reveal pose is styled, motion respects reduced motion and the animation switch',()=>{
  const html=render(structuredClone(sample));
  const kinds=new Set([...html.matchAll(/data-cf-reveal="([^"]+)"/g)].map(match=>match[1]));
  assert.ok(kinds.size>=7);
  for(const kind of kinds)assert.ok(css.includes(`[data-cf-reveal=${kind}][data-cf-state=pending]`),kind);
  assert.match(css,/transition:opacity 1\.6s var\(--cf-ease\)/);assert.match(css,/--cf-ease:cubic-bezier\(\.22,1,\.36,1\)/);
  assert.match(css,/\[data-cf-role=ornament\]\{transition-duration:1\.8s\}/);
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)/);
  assert.match(css,/\[data-animation=off\] \[data-cf-state\]\{opacity:1!important/);
  assert.match(html,/data-motion-authored/);
});

test('Warisan keeps the garden swaying while lower tiers and private previews stay still',()=>{
  const premium=render(structuredClone(sample));
  assert.match(premium,/data-ambient="on"/);
  const content=structuredClone(sample);content.entitlements.customStyle=false;
  assert.match(render(content),/data-ambient="off"/);
  assert.match(render(structuredClone(sample),{mode:'private'}),/data-ambient="off"/);
  assert.match(render(structuredClone(sample),{style:{animation:false}}),/data-animation="off"/);
  for(const rule of [/@keyframes cf-sway-left\{from\{rotate:-2\.8deg\}to\{rotate:2\.2deg\}\}/,/\[data-ambient=on\] \.cf-butterfly img\{animation:cf-flap/,/\[data-cf-visible=false\] :is\(\.cf-sway>img/])assert.match(css,rule);
});

test('attire keeps custom guidance and offers safe named references without extra keyboard stops',()=>{
  const content=structuredClone(sample);content.dressCode={theme:'Soft <ivory>',description:'Busana pilihan keluarga.',colors:[{name:'Ivory',hex:'#EFE6D6'},{name:'Mocha keluarga',hex:'#6F5B45'},{name:'Unsafe',hex:'url(javascript:alert(1))'}],avoid:['Neon']};
  const Dress=load(fileURLToPath(new URL('src/components/sections/DressCodeSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Dress,{config:content,locale:'en'}));
  for(const text of ['Soft &lt;ivory&gt;','Busana pilihan keluarga.','Mocha keluarga','Neon'])assert.ok(html.includes(text),text);
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,2);assert.match(html,/role="group"/);assert.doesNotMatch(html,/<button|aria-pressed|Unsafe|javascript:/);
});

test('the reception keeps its own heading when the ceremony is hidden',()=>{
  const solo=structuredClone(sample);solo.sections.enabled.akad=false;
  const html=render(solo);
  assert.match(html,/cf-agenda-second cf-agenda-solo/);assert.doesNotMatch(html,/class="cf-countdown"/);
});

test('the opening assembles in two stages and lifts away like a curtain',()=>{
  const opening=fs.readFileSync(new URL('public/opening.css',theme),'utf8');
  assert.match(opening,/\[data-state=leaving\]\{transform:translate3d\(0,-120%,0\)/);
  assert.match(opening,/transition:transform 1\.8s var\(--cfo-lift\)/);
  assert.match(opening,/--cfo-lift:cubic-bezier\(\.23,\.56,\.38,\.78\)/);
  for(const [layer,delay] of [['cfo-window','0ms'],['cfo-frame-art','250ms'],['cfo-heading','500ms'],['cfo-corner','1000ms'],['cfo-details','2100ms']])assert.match(opening,new RegExp(`\\.${layer}\\{animation:cfo-[a-z]+ 1\\.6s var\\(--cfo-ease\\) ${delay}`),layer);
  assert.match(opening,/prefers-reduced-motion:reduce/);
  const blade=fs.readFileSync(new URL('../resources/views/components/conte-fleuri-opening-scene.blade.php',import.meta.url),'utf8');
  for(const art of ['cf-corner.svg','cf-cut-frame.svg','cf-bouquet-left','cf-bouquet-right','cf-butterfly-pink'])assert.ok(blade.includes(art),art);
  assert.match(blade,/data-opening-button disabled/);assert.match(blade,/\{\{ \$fleuriPhoto \}\}/);
});
