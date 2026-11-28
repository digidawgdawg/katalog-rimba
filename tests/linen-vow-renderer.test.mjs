import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const theme=new URL('../resources/invitations/themes/minimalist/linen-vow-scroll/',import.meta.url);
const {visibleConfig,visibleSections}=await import(new URL('src/lib/presentation.mjs',theme));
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
    if(!target)throw Error('Missing '+name);return load(target);
  }
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/linen-vow-scroll'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

test('Linen Vow exposes all fourteen Warisan sections, without capping the gallery',()=>{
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
  for(const name of ['linen-paper-v1','cocoa-ribbon-v1','linen-couple-v1','linen-moment-v1','linen-bride-v1','linen-groom-v1']){
    assert.ok(fs.statSync(new URL(`public/images/${name}.webp`,theme)).size>1000);
  }
  assert.match(sample.music.src,/\/linen-vow-scroll\/audio\//);
  assert.match(sample.demoVideo,/\/linen-vow-scroll\/video\//);
});

test('all Warisan sections render in both languages with real interactions and no broken media sources',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`));
    assert.match(html,/data-scroll-reader/);assert.match(html,/data-gallery-navigation="gestures"/);
    assert.match(html,/<video[^>]*controls=""/);assert.match(html,/<form/);
    assert.match(html,/<input[^>]*type="radio"/);assert.match(html,/calendar\.google\.com/);
    assert.match(html,/instagram\.com\/nadya.contoh/);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!linen-vow-scroll)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|linen-couple-v1|linen-bride-v1|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered and lower-package sections cannot leak into the reader',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  assert.equal((render(c).match(/data-photo="/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

test('Linen Vow keeps the invitation unobstructed without preview settings or floating play controls',()=>{
  for(const mode of ['catalog','private','public']){
    const html=render(structuredClone(sample),{mode});
    assert.doesNotMatch(html,/lv-preview-tools|lv-tools|lv-icon-button|Tampilan contoh|Preview appearance/);
    assert.match(html,/<video[^>]*controls=""/,'Video playback remains available in its own section');
    assert.match(html,/<audio[^>]*linen-notes\.wav/,'Music still follows the invitation opening gesture');
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
  }
});
