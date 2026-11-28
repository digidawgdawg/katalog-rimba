import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const theme=new URL('../resources/invitations/themes/elegant/maison-monochrome-scroll/',import.meta.url);
const {visibleConfig,visibleSections}=await import(new URL('src/lib/presentation.mjs',theme));
const sample=JSON.parse(fs.readFileSync(new URL('invitation.config.json',theme),'utf8'));
const runtime=createRequire(new URL('../resources/js/build/package.json',import.meta.url));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const modules=new Map();
function load(file,overrides={},cache=modules){
  if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
  if(cache.has(file))return cache.get(file).exports;
  const module={exports:{}};cache.set(file,module);
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
  function require(name){
    if(name in overrides)return overrides[name];
    if(!name.startsWith('.'))return runtime(name);
    const base=path.resolve(path.dirname(file),name),target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
    if(!target)throw Error('Missing '+name);return load(target,overrides,cache);
  }
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/maison-monochrome-scroll'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

test('Maison program preserves session names and customer order without blank schedule rows',()=>{
  const config=structuredClone(sample);
  config.events.akad.title='Upacara <keluarga>';config.events.resepsi.title='Jamuan keluarga';
  config.rundown={akad:[{time:'09.00',title:'Pembukaan <kami>'},{time:'',title:'Doa keluarga'},{time:'10.00',title:' '}],resepsi:[{time:'12.30',title:'Perayaan bersama'}]};
  const Program=load(fileURLToPath(new URL('src/components/sections/AgendaSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Program,{config,locale:'id'}));
  assert.match(html,/mm-program-list/);assert.match(html,/Upacara &lt;keluarga&gt;/);assert.match(html,/Pembukaan &lt;kami&gt;/);
  assert.match(html,/Jamuan keluarga/);assert.equal((html.match(/class="mm-program-row"/g)||[]).length,3);
  assert.ok(html.indexOf('Pembukaan')<html.indexOf('Doa keluarga'));assert.doesNotMatch(html,/>10\.00<|mm-timeline-mark/);
});

test('Maison attire selects named safe colors and uses only explicitly assigned outfit references',()=>{
  const config=structuredClone(sample),changes=[];
  config.dressCode={theme:'Pilihan <keluarga>',description:'Busana nyaman untuk kami.',colors:[{name:'Noir keluarga',hex:'#191A17'},{name:'Unsafe',hex:'url(bad)'}],avoid:[]};
  const react={...React,useState:()=>['#191A17',value=>changes.push(value)]};
  const Dress=load(fileURLToPath(new URL('src/components/sections/DressCodeSection.tsx',theme)),{react},new Map()).default;
  const tree=Dress({config,locale:'id'}),html=renderToStaticMarkup(tree);
  assert.match(html,/mm-attire-card/);assert.match(html,/Pilihan &lt;keluarga&gt;/);assert.match(html,/Busana nyaman untuk kami/);
  assert.doesNotMatch(html,/Unsafe|url\(bad\)|Mohon hindari|mm-look-strip|maison-couple-v1/);
  const find=node=>node&&typeof node==='object'?(node.type==='button'&&node.props['aria-pressed']?node:React.Children.toArray(node.props?.children).map(find).find(Boolean)):undefined;
  find(tree).props.onClick();assert.deepEqual(changes,['#191A17']);assert.match(html,/role="status"[^>]*aria-live="polite"/);
  config.sectionPhotos={dresscode:[{src:'/customer/outfit.webp',alt:'Referensi busana kami'}]};
  assert.match(renderToStaticMarkup(React.createElement(Dress,{config,locale:'id'})),/src="\/customer\/outfit.webp"/);
});

test('Maison Monochrome exposes all fourteen Warisan sections, without capping the gallery',()=>{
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
  for(const name of ['maison-couple-v1','maison-detail-v1','maison-venue-v1','maison-paper-v1','maison-bride-v1','maison-groom-v1','maison-rose-v1']){
    assert.ok(fs.statSync(new URL(`public/images/${name}.webp`,theme)).size>1000);
  }
  assert.match(sample.music.src,/\/maison-monochrome-scroll\/audio\//);
  assert.match(sample.demoVideo,/\/maison-monochrome-scroll\/video\//);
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
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!maison-monochrome-scroll)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|maison-couple-v1|maison-bride-v1|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered and lower-package sections cannot leak into the reader',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  assert.equal((render(c).match(/data-photo="/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

test('Maison Monochrome keeps the invitation unobstructed without preview settings or floating play controls',()=>{
  for(const mode of ['catalog','private','public']){
    const html=render(structuredClone(sample),{mode});
    assert.doesNotMatch(html,/mm-preview-tools|mm-tools|mm-icon-button|Tampilan contoh|Preview appearance/);
    assert.match(html,/<video[^>]*controls=""/,'Video playback remains available in its own section');
    assert.match(html,/<audio[^>]*maison-notes\.wav/,'Music still follows the invitation opening gesture');
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
  }
});



test('Maison Monochrome renders monochrome photography, postage edges, program sessions and guest details',()=>{
  const html=render(structuredClone(sample));
  assert.match(html,/maison-venue-v1\.webp/);assert.match(html,/maison-detail-v1\.webp/);assert.match(html,/class="mm-program-list"/);assert.match(html,/mm-location-card/);assert.match(html,/mm-program-time/);assert.match(html,/mm-stamp-bar/);assert.match(html,/mm-cityline/);assert.match(html,/Transportasi/);assert.match(html,/Black tie &amp; soft neutrals/);assert.doesNotMatch(html,/maison-frame|maison-lake|maison-gate|mm-wedding-week/);
  assert.match(html,/Mohon konfirmasi sebelum/);
});

test('the cover follows the customer photo and collapses an empty or unsafe photo area',()=>{
  const Cover=load(path.resolve(new URL('src/components/sections/CoverSection.tsx',theme).pathname.replace(/^\/([A-Za-z]:)/,'$1'))).default;
  for(const heroSrc of ['',undefined,'javascript:alert(1)']){
    const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc,locale:'id'}));
    assert.match(html,/data-has-photo="false"/);assert.doesNotMatch(html,/mm-cover-image|<img|src=""/);assert.match(html,/\u2193/);
  }
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc:'/customer/cover.webp',locale:'id'}));
  assert.match(html,/data-has-photo="true"/);assert.match(html,/src="\/customer\/cover.webp"/);
});

test('guest details are optional, escaped and never granted by customer flags on a lower package',()=>{
 const config=structuredClone(sample);config.guestInfo={transport:'<script>unsafe</script>',accommodation:'Hotel pilihan keluarga',note:''};
 let html=render(config);assert.match(html,/&lt;script&gt;unsafe&lt;\/script&gt;/);assert.doesNotMatch(html,/<script/);
 config.entitlements.customStyle=false;html=render(config);assert.doesNotMatch(html,/Hotel pilihan keluarga|mm-guest-details/);
 config.entitlements.customStyle=true;config.guestInfo={transport:'',accommodation:'',note:''};assert.doesNotMatch(render(config),/mm-guest-details/);
});

test('the renderer boundary accepts optional guest details and rejects malformed or oversized values',()=>{
 const {isInvitationConfig}=load(path.resolve('resources/invitations/themes/elegant/maison-monochrome-scroll/src/lib/validate-config.ts'));
 assert.equal(isInvitationConfig(sample),true);
 for(const guestInfo of [null,[],{transport:3,accommodation:''},{transport:'',accommodation:[]},{transport:'',accommodation:'',note:{}},{transport:'x'.repeat(1001),accommodation:''}])assert.equal(isInvitationConfig({...structuredClone(sample),guestInfo}),false);
 const config=structuredClone(sample);delete config.guestInfo;assert.equal(isInvitationConfig(config),true);
});
