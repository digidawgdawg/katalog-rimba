import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const source=path.resolve('resources/invitations/themes/adat/prada-melati');
const runtime=createRequire(path.resolve('resources/js/build/package.json'));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const modules=new Map();
function load(file){
  if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
  if(modules.has(file))return modules.get(file).exports;
  const module={exports:{}};modules.set(file,module);
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
  function require(name){
    if(name==='next/navigation')return {useSearchParams:()=>new URLSearchParams()};
    if(name==='next/image')return {__esModule:true,default:({fill,priority,unoptimized,...props})=>React.createElement('img',props)};
    if(!name.startsWith('.')&&!name.startsWith('@/'))return runtime(name);
    const base=name.startsWith('@/')?path.join(source,'src',name.slice(2)):path.resolve(path.dirname(file),name);
    const target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
    if(!target)throw Error('Missing '+name);return load(target);
  }
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{RIMBA_BUNDLED_RENDERER:'1',NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/prada-melati'}}},{filename:file});
  return module.exports;
}
const DressCode=load(path.join(source,'src/components/sections/DressCodeSection.tsx')).default;
const Master=load(path.join(source,'src/components/MasterInvitation.tsx')).default;
const sample=JSON.parse(fs.readFileSync(path.join(source,'invitation.config.json'),'utf8'));
const render=dressCode=>renderToStaticMarkup(React.createElement(DressCode,{dressCode}));

test('dresscode preserves customer copy and all named colours without displaying technical hex codes',()=>{
  const dressCode={theme:'Batik <keluarga>',description:'Kenakan batik & kebaya kesayangan.',
    colors:Array.from({length:9},(_,i)=>({hex:i%2?'#C9A227':'#abc',name:`Warna pilihan ${i+1}`})),avoid:['Putih polos','Neon <terang>']};
  const html=render(dressCode);
  assert.match(html,/Batik &lt;keluarga&gt;/);
  assert.match(html,/Kenakan batik &amp; kebaya kesayangan/);
  assert.match(html,/<ul[^>]+aria-label="Pilihan warna busana"/);
  assert.equal((html.match(/class="pm-dresscode-colour"/g)||[]).length,9);
  for(const colour of dressCode.colors)assert.ok(html.includes(colour.name));
  assert.match(html,/Neon &lt;terang&gt;/);
  assert.doesNotMatch(html,/>\s*#(?:C9A227|abc)\s*</);
  assert.doesNotMatch(html,/data-prada-state="pending"|<button|<a\b/);
});

test('invalid colour strings cannot trigger external requests or become a CSS background',()=>{
  const html=render({...sample.dressCode,colors:[{name:'Pilihan aman',hex:'url(https://tracker.invalid/pixel)'},{name:'Merah',hex:'#ff0000'}]});
  assert.doesNotMatch(html,/tracker\.invalid|background:url/);
  assert.match(html,/Warna belum tersedia/);
  assert.match(html,/--pm-fabric:#ff0000/);
});

test('empty optional dresscode content omits empty groups and retains a readable heading',()=>{
  const html=render({theme:'',description:'',colors:[{name:' ',hex:''}],avoid:[' ','']});
  assert.match(html,/>Dress Code<\/h2>/);
  assert.doesNotMatch(html,/class="pm-dresscode-palette"|class="pm-dresscode-avoid"|class="pm-intro"/);
});

test('all enabled invitation sections have an entrance while RSVP controls stay outside reveal targets',()=>{
  const config=structuredClone(sample);
  config.sections.order.splice(config.sections.order.indexOf('gallery')+1,0,'video');
  config.sections.enabled.video=true;
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',videoUrl:'/film.mp4'}));
  const sections=[...html.matchAll(/<section\b[^>]*class="[^"]*master-slide[^"]*"[^>]*>/g)];
  assert.equal(sections.length,14);
  sections.forEach((section,index)=>assert.match(html.slice(section.index,sections[index+1]?.index??html.length),/data-prada-reveal=/));
  const form=html.match(/<form\b[^>]*>[\s\S]*?<\/form>/)?.[0];
  assert.ok(form);
  assert.doesNotMatch(form,/data-prada-reveal|data-prada-state/);
  assert.doesNotMatch(html,/data-prada-state="pending"/);
});
