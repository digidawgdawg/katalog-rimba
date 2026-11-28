import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const root=path.resolve(import.meta.dirname,'..');
const runtime=createRequire(path.join(root,'resources/js/build/package.json'));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const themes=['elegant/sage-amour-scroll','elegant/olive-vow-scroll','elegant/sienna-tapestry','elegant/amour-lace-scroll','elegant/bleu-vow-scroll','floral/emerald-bloom-scroll','floral/roseraie-scroll','adat/lentera-xi-scroll','adat/dayak','minimalist/linen-letter','minimalist/linen-vow-scroll'];

function loadTheme(directory,overrides={}){
  const source=path.join(root,'resources/invitations/themes',directory),cache=new Map();
  function load(file){
    if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
    if(cache.has(file))return cache.get(file).exports;
    const module={exports:{}};cache.set(file,module);
    const result=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});
    function require(name){
      if(name in overrides)return overrides[name];
      if(name.startsWith('.')||name.startsWith('@/')){
        const base=name.startsWith('@/')?path.resolve(source,'src',name.slice(2)):path.resolve(path.dirname(file),name);
        const target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
        if(!target)throw Error('Missing module: '+name);
        return load(target);
      }
      return runtime(name);
    }
    vm.runInNewContext(result.outputText,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{RIMBA_BUNDLED_RENDERER:'1'}}},{filename:file});
    return module.exports;
  }
  const config=JSON.parse(fs.readFileSync(path.join(source,'invitation.config.json'),'utf8'));
  config.entitlements={...config.entitlements,customStyle:true,story:true,video:true,shipping:true};
  return {Master:load(path.join(source,'src/components/MasterInvitation.tsx')).default,config};
}

for(const directory of themes){
  test(`${path.basename(directory)} preserves section motion in the saved private preview and public invitation`,()=>{
    const {Master,config}=loadTheme(directory);
    for(const tier of ['kenangan','kisah','warisan'])for(const mode of ['private','public']){
      const decorations=tier==='warisan';
      config.entitlements.customStyle=decorations;
      config.entitlements.story=tier!=='kenangan';
      const render=animation=>renderToStaticMarkup(React.createElement(Master,{config,mode,guest:'Keluarga Uji',style:{animation,decorations:decorations&&animation!==false},submitResponse:async()=>{throw Error('Preview must not submit');}}));
      assert.match(render(true),/data-(?:animation|motion)="on"/,`${mode}: enabled animation must reach the reader`);
      assert.match(render(null),/data-(?:animation|motion)="on"/,`${mode}: device preference must remain available`);
      assert.match(render(false),/data-(?:animation|motion)="off"/,`${mode}: the saved off preference must be respected`);
      if(/emerald-bloom|lentera-xi/.test(directory))assert.match(render(true),new RegExp(`data-decoration-animation="${decorations?'on':'off'}"`),`${tier}: ambient motion must follow package rights`);
    }
  });
}

test('Ivory Bloom gives saved and public readers the same motion preference',()=>{
  const observed=[];
  const Scroll={__esModule:true,default:props=>{observed.push(props.animated);return null;}};
  const {Master,config}=loadTheme('minimalist/ivory-bloom-scroll',{'./ScrollExperience':Scroll});
  for(const mode of ['private','public'])for(const animation of [true,null,false]){
    const html=renderToStaticMarkup(React.createElement(Master,{config,mode,guest:'Tamu',style:{animation},submitResponse:async()=>{}}));
    assert.match(html,new RegExp(`data-animation="${animation===false?'off':'on'}"`));
  }
  assert.deepEqual(observed,[false,false,false,false,false,false],'The per-asset controller owns motion; the whole-section engine remains disabled');
});
