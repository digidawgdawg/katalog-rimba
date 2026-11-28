import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const theme=new URL('../resources/invitations/themes/elegant/amour-lace-scroll/',import.meta.url);
const {visibleConfig,visibleSections,weddingWeek}=await import(new URL('src/lib/presentation.mjs',theme));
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
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/amour-lace-scroll'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

test('Amour Lace exposes all fourteen Warisan sections, without capping the gallery',()=>{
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
  for(const name of ['amour-paper-v1','amour-lace-v1','amour-estate-v1','amour-couple-v1','amour-moment-v1','amour-bride-v1','amour-groom-v1']){
    assert.ok(fs.statSync(new URL(`public/images/${name}.webp`,theme)).size>1000);
  }
  assert.match(sample.music.src,/\/amour-lace-scroll\/audio\//);
  assert.match(sample.demoVideo,/\/amour-lace-scroll\/video\//);
});

test('all Warisan sections render in both languages with real interactions and no broken media sources',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`));
    assert.match(html,/data-scroll-reader/);assert.match(html,/data-gallery-navigation="gestures"/);
    assert.match(html,/<video[^>]*controls=""/);assert.match(html,/<form/);
    assert.match(html,/<input[^>]*type="radio"/);assert.match(html,/calendar\.google\.com/);
    assert.match(html,/instagram\.com\/alya.contoh/);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!amour-lace-scroll)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|amour-couple-v1|amour-bride-v1|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered and lower-package sections cannot leak into the reader',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  assert.equal((render(c).match(/data-photo="/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

test('Amour Lace keeps the invitation unobstructed without preview settings or floating play controls',()=>{
  for(const mode of ['catalog','private','public']){
    const html=render(structuredClone(sample),{mode});
    assert.doesNotMatch(html,/al-preview-tools|al-tools|al-icon-button|Tampilan contoh|Preview appearance/);
    assert.match(html,/<video[^>]*controls=""/,'Video playback remains available in its own section');
    assert.match(html,/<audio[^>]*amour-notes\.wav/,'Music still follows the invitation opening gesture');
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
  }
});

test('the wedding week marks the Jakarta date across year boundaries and translates only date labels',()=>{
  const id=weddingWeek('2027-12-31T18:00:00Z','id'),en=weddingWeek('2027-12-31T18:00:00Z','en');
  assert.equal(id.days.length,7);
  assert.equal(id.days.find(day=>day.selected).iso,'2028-01-01');
  assert.equal(id.days.filter(day=>day.selected).length,1);
  assert.equal(id.days[0].iso,'2027-12-27');
  assert.match(id.month,/Januari 2028/i);assert.match(en.month,/January 2028/);
  assert.equal(weddingWeek(''),null);assert.equal(weddingWeek('not-a-date'),null);
});

test('Amour Lace renders its lace, estate engraving, ribbon dresscode and wedding-day marker',()=>{
  const html=render(structuredClone(sample));
  assert.match(html,/amour-lace-v1\.webp/);assert.match(html,/amour-estate-v1\.webp/);
  assert.match(html,/class="al-winding-agenda"/);assert.match(html,/aria-current="date"/);
  assert.match(html,/al-wedding-week/);assert.doesNotMatch(html,/cocoa-ribbon|linen-paper|<iframe/);
  assert.match(html,/Mohon konfirmasi sebelum/);assert.match(html,/<time dateTime="2027-11-14"|<time datetime="2027-11-14"/);
});

test('only heart-shaped threads and rundown lines draw, including the gift section, while title rules stay static',()=>{
  const RenderSection=load(fileURLToPath(new URL('src/components/RenderSection.tsx',theme))).default;
  const config=structuredClone(sample),voids=new Set(['img','input','br','hr','source','wbr']);
  const section=id=>renderToStaticMarkup(React.createElement(RenderSection,{id,config,locale:'id',mode:'catalog',guest:'Keluarga',submitResponse:async()=>{}}));
  for(const id of ['cover','greeting','akad','resepsi','rundown','turut','gift']){
    const html=section(id);assert.match(html,/data-al-reveal="draw"/,id);assert.match(html,/<path[^>]*pathLength="1"/);
    const stack=[];
    for(const match of html.matchAll(/<(\/?)([a-z][\w-]*)\b([^>]*)>/gi)){
      const [,closing,tag,attributes]=match;
      if(closing){while(stack.length){if(stack.pop().tag===tag)break;}continue;}
      const animated=/\bdata-al-reveal=/.test(attributes);
      if(animated)assert.equal(stack.some(node=>node.animated),false,id+': a line and its heading must not animate inside each other');
      if(/data-al-reveal="draw"/.test(attributes)){assert.equal(tag,'svg');assert.match(attributes,/class="al-(thread|agenda-line)"/);assert.match(attributes,/aria-hidden="true"/);}
      if(/class="al-(rule|cover-divider)"/.test(attributes)){assert.equal(animated,false);assert.equal(stack.some(node=>node.animated),false,id+': title separators remain stationary');}
      if(!voids.has(tag)&&!attributes.trimEnd().endsWith('/'))stack.push({tag,animated});
    }
  }
  const rundown=section('rundown');
  assert.equal((rundown.match(/class="al-agenda-line"/g)||[]).length,['akad','resepsi'].filter(group=>config.rundown[group].length).length);
  assert.match(rundown,/<div class="al-agenda-track"><svg[^>]*class="al-agenda-line"[^>]*>.*?<\/svg><ol class="al-winding-agenda">/);
  assert.match(section('gift'),/<svg class="al-thread"[^>]*data-al-reveal="draw"/);
});

test('the rundown uses one continuous trace for any edited row count, including odd counts',()=>{
  const {AgendaLine}=load(fileURLToPath(new URL('src/components/Stationery.tsx',theme)));
  assert.equal(renderToStaticMarkup(React.createElement(AgendaLine,{rows:0})),'');
  for(const rows of [1,2,3,17]){
    const html=renderToStaticMarkup(React.createElement(AgendaLine,{rows}));
    assert.equal((html.match(/<path\b/g)||[]).length,1);assert.match(html,/pathLength="1"/);
    assert.ok(html.includes(`viewBox="0 0 44 ${rows*120}"`));
    const pathData=html.match(/\bd="([^"]+)"/)[1];
    assert.equal((pathData.match(/[CS]/g)||[]).length,rows);assert.ok(pathData.endsWith(`22 ${rows*120}`));
    assert.match(html,/preserveAspectRatio="none"/);
  }
});

test('ink is drawn along its path without slide transforms and remains fully visible with reduced motion',()=>{
  const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8'),ast=runtime('postcss').parse(css);
  const drawing=[];ast.walkAtRules('keyframes',rule=>{if(rule.params==='al-ink-draw')rule.walkDecls(declaration=>drawing.push([declaration.prop,declaration.value]));});
  assert.deepEqual(drawing,[['stroke-dashoffset','1'],['stroke-dashoffset','0']]);
  assert.doesNotMatch(css,/line-left|line-right|translate3d\(-?58px/);
  let stationary=false,reduced=false;
  ast.walkRules(rule=>{
    assert.ok(!rule.selectors?.includes('.al-winding-agenda li::after'),'rundown dot markers must not be recreated');
    if(rule.selector==='.al-master[data-animation=on] [data-al-reveal=draw][data-al-state]')stationary=rule.nodes.some(node=>node.prop==='transform'&&node.value==='none')&&rule.nodes.some(node=>node.prop==='transition'&&node.value==='none')&&rule.nodes.some(node=>node.prop==='opacity'&&node.value==='1');
    if(rule.parent.type==='atrule'&&rule.parent.name==='media'&&rule.parent.params==='(prefers-reduced-motion:reduce)'&&rule.selector==='.al-master .al-ink-stroke')reduced=rule.nodes.some(node=>node.prop==='stroke-dashoffset'&&node.value==='0'&&node.important);
  });
  assert.equal(stationary,true);assert.equal(reduced,true);
});
