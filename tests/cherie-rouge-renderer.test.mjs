import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const theme=new URL('../resources/invitations/themes/elegant/cherie-rouge-scroll/',import.meta.url);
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
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/cherie-rouge-scroll'}}},{filename:file});
  return module.exports;
}
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

test('Warisan has fourteen complete sections, safe links, media, RSVP and the R footer',()=>{
 for(const locale of ['id','en']){
  const html=render({...structuredClone(sample),locale});
  assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
  for(const id of sample.sections.order)assert.ok(html.includes('data-slide-id="'+id+'"'));
  for(const marker of ['calendar.google.com','maps','instagram.com','<form','<video','data-gallery-dialog','Rimba Digital'])assert.ok(html.includes(marker),marker);
  assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|aria-pressed/);
 }
});

test('every gallery image remains available with no extra accessible clone targets',()=>{
 for(const count of [0,1,2,3,5,53]){
  const config=structuredClone(sample);config.gallery=Array.from({length:count},(_,i)=>({src:'/images/photo-'+i+'.webp',alt:'Photo '+i}));
  const html=render(config);
  assert.equal((html.match(/data-cr-original=/g)||[]).length,count);
  if(!count)assert.ok(html.includes('Foto akan ditampilkan di sini.'));
  const clones=html.match(/<button[^>]*tabindex="-1"[^>]*aria-hidden="true"[^>]*>/g)||[];
  assert.ok(clones.every(tag=>!tag.includes('data-cr-original')));
 }
});

test('lower package rights and disabled sections remove advanced content',()=>{
 const config=structuredClone(sample);Object.assign(config.entitlements,{story:false,video:false,customMusic:false,customStyle:false,shipping:false});
 config.sections.enabled.couple=false;
 const html=render(config,{mode:'private'});
 for(const id of ['couple','lovestory','resepsi','dresscode','extras','video'])assert.ok(!html.includes('data-slide-id="'+id+'"'),id);
 assert.ok(!html.includes(config.giftShipping.address));assert.ok(!html.includes(config.rsvpDeadline));
});

test('customer media can remain empty without inheriting demo photographs or music',()=>{
 const config=structuredClone(sample);config.gallery=[];config.loveStory=[];config.music={src:'',file:''};config.couple.bride.photo='';config.couple.groom.photo='';config.sectionPhotos={};
 const html=render(config,{mode:'public',videoUrl:null});
 assert.doesNotMatch(html,/rouge-(?:bride|groom|demo)-v1|\/images\/rouge-demo-|<video|src=""/);
 assert.ok(!html.includes('data-slide-id="lovestory"'));
});

test('customer cover uses two transparent portraits in the master composition without changing profile or gallery photos',()=>{
 const config=structuredClone(sample);
 config.couple.bride.photo='/profiles/bride.jpg';config.couple.groom.photo='/profiles/groom.jpg';
 config.gallery=[{src:'/gallery/pair.jpg',alt:'Galeri'}];
 config.sectionPhotos={cover_bride:[{src:'/uploads/bride-cutout.webp'}],cover_groom:[{src:'/uploads/groom-cutout.webp'}]};
 const html=render(config,{mode:'public',videoUrl:null}),cover=html.split('data-slide-id="cover"')[1].split('data-slide-id=')[0];
 assert.match(cover,/class="cr-cover-bride"[^>]*src="\/uploads\/bride-cutout.webp"/);
 assert.match(cover,/class="cr-cover-groom"[^>]*src="\/uploads\/groom-cutout.webp"/);
 assert.doesNotMatch(cover,/cr-cover-photo|\/profiles\/|\/gallery\/|rouge-(?:bride|groom)-v1/);
 assert.ok(html.includes('/profiles/bride.jpg'));assert.ok(html.includes('/gallery/pair.jpg'));
});

test('an incomplete cover never borrows a demo or profile portrait and keeps an explicit legacy photo usable',()=>{
 const config=structuredClone(sample);config.sectionPhotos={cover_bride:[{src:'/uploads/bride-cutout.png'}]};
 const cover=()=>render(config,{mode:'private',videoUrl:null}).split('data-slide-id="cover"')[1].split('data-slide-id=')[0];
 assert.match(cover(),/cr-cover-bride/);assert.doesNotMatch(cover(),/cr-cover-groom|cr-cover-photo|rouge-(?:bride|groom)-v1/);
 config.sectionPhotos={};assert.match(cover(),/cr-cover-monogram/);assert.doesNotMatch(cover(),/cr-cover-photo/);
 config.sectionPhotos={cover:[{src:'/uploads/legacy-cover.jpg'}]};
 assert.match(cover(),/cr-cover-photo/);assert.ok(cover().includes('/uploads/legacy-cover.jpg'));
});

test('dress code is informational and retains safe name-only colours',()=>{
 const config=structuredClone(sample);config.dressCode.colors.push({hex:'invalid',name:'Warna pilihan keluarga'});
 const html=render(config),dress=html.split('data-slide-id="dresscode"')[1].split('data-slide-id=')[0];
 assert.ok(dress.includes('Warna pilihan keluarga'));assert.doesNotMatch(dress,/<button|aria-pressed|onClick|javascript:/);
});

test('dress code remains visible when only its theme or avoidance note is filled',()=>{
 for(const dressCode of [{theme:'Burgundy',description:'',colors:[],avoid:[]},{theme:'',description:'',colors:[],avoid:['Mohon hindari warna putih']}]){
  const config=structuredClone(sample);config.dressCode=dressCode;
  assert.ok(render(config).includes('data-slide-id="dresscode"'));
 }
});

test('untrusted text stays escaped and unsafe media and profile URLs are rejected',()=>{
 const config=structuredClone(sample);config.couple.bride.name='<script>alert(1)</script>';config.couple.bride.instagram='javascript:alert(1)';config.couple.bride.photo='javascript:alert(1)';config.events.akad.mapsUrl='javascript:alert(1)';config.gallery=[{src:'javascript:alert(1)',alt:'Unsafe'}];
 const html=render(config,{mode:'public',videoUrl:null});assert.ok(html.includes('&lt;script&gt;'));assert.doesNotMatch(html,/<script|(?:src|href)="javascript:|src=""/);
});

test('the data boundary rejects another template, malformed rights and invalid locale',()=>{
 const validate=load(fileURLToPath(new URL('src/lib/validate-config.ts',theme))).isInvitationConfig;
 assert.equal(validate(structuredClone(sample)),true);
 for(const edit of [{templateId:'other'},{locale:'xx'},{entitlements:{...sample.entitlements,photos:0}}])assert.equal(validate({...structuredClone(sample),...edit}),false);
});

test('calendar handles pending dates, midnight in event time zone and elapsed countdown',()=>{
 const {weddingCalendar}=load(fileURLToPath(new URL('../resources/invitations/_shared/lib/wedding-calendar.mjs',import.meta.url)));
 const {countdown}=load(fileURLToPath(new URL('src/lib/presentation.mjs',theme)));
 assert.equal(weddingCalendar('', 'id','Asia/Jakarta'),null);
 assert.equal(weddingCalendar('2028-09-23T18:30:00Z','id','Asia/Jakarta').day,24);
 assert.ok(countdown('2000-01-01T00:00:00Z').every(n=>n===0));
 const config=structuredClone(sample);config.weddingDate='';config.events.akad.startISO='';config.events.akad.endISO='';assert.doesNotThrow(()=>render(config));
});

