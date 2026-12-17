import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const root=path.resolve(import.meta.dirname,'..');
const runtime=createRequire(path.join(root,'resources/js/build/package.json'));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const definitions={
  'pinto-seulanga-scroll':'adat/pinto-seulanga-scroll',
  'clair-obscur-scroll':'minimalist/clair-obscur-scroll',
  'bleuet-jardin-scroll':'floral/bleuet-jardin-scroll',
  'perle-azure-scroll':'elegant/perle-azure-scroll',
  'maison-monochrome-scroll':'elegant/maison-monochrome-scroll',
  'villa-serene-scroll':'elegant/villa-serene-scroll',
  'timeless-romance':'elegant/timeless-romance',
  'flower-garden':'floral/flower-garden',
  'conte-fleuri-scroll':'floral/conte-fleuri-scroll',
  'orangerie-scroll':'floral/orangerie-scroll',
  'paon-bordeaux-scroll':'floral/paon-bordeaux-scroll',
  'salvia-scroll':'floral/salvia-scroll',
  'swan-reverie-scroll':'elegant/swan-reverie-scroll',
  'amour-lace-scroll':'elegant/amour-lace-scroll',
  'linen-vow-scroll':'minimalist/linen-vow-scroll',
  dayak:'adat/dayak',melayu:'adat/melayu','insang-kencana':'adat/insang-kencana','prada-melati':'adat/prada-melati','warm-narrative':'adat/warm-narrative','lentera-xi-scroll':'adat/lentera-xi-scroll',
  'soft-bloom':'floral/soft-bloom','pavilion-romance':'floral/pavilion-romance','roseraie-scroll':'floral/roseraie-scroll',
  'olive-vow-scroll':'elegant/olive-vow-scroll','sage-amour-scroll':'elegant/sage-amour-scroll','twilight-castle':'elegant/twilight-castle',
  'noir-vow':'minimalist/noir-vow','ivory-bloom-scroll':'minimalist/ivory-bloom-scroll','minimalis-burgundy':'minimalist/minimalis-burgundy','modern-editorial-slideshow':'minimalist/modern-editorial-slideshow',
};

function master(source,key){
  const cache=new Map();
  function load(file){
    if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
    if(cache.has(file))return cache.get(file).exports;
    const module={exports:{}};cache.set(file,module);
    const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
    function require(name){
      if(name==='next/image')return ({fill,priority,unoptimized,...props})=>React.createElement('img',props);
      if(name==='next/navigation')return {useSearchParams:()=>new URLSearchParams()};
      if(name.startsWith('.')||name.startsWith('@/')){
        const base=name.startsWith('@/')?path.join(source,'src',name.slice(2)):path.resolve(path.dirname(file),name);
        const target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
        if(!target)throw Error('Missing '+name);return load(target);
      }
      return runtime(name);
    }
    vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{RIMBA_BUNDLED_RENDERER:'1',NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/'+key}}},{filename:file});return module.exports;
  }
  const full=path.join(source,'src/components/MasterInvitation.tsx');
  return load(fs.existsSync(full)?full:path.join(source,'src/components/sections/ClosingSection.tsx')).default;
}

for(const [key,folder] of Object.entries(definitions)){
  test(`${key} finishes with an accessible logo and no visible attribution text in either language`,()=>{
    const source=path.join(root,'resources/invitations/themes',folder),Master=master(source,key);
    for(const locale of ['id','en']){
      const config=JSON.parse(fs.readFileSync(path.join(source,'invitation.config.json'),'utf8'));
      config.locale=locale;config.sections={...config.sections,order:['closing'],enabled:{...config.sections.enabled,closing:true}};
      const html=renderToStaticMarkup(React.createElement(Master,{config,couple:config.couple,closing:config.closing,gallery:config.gallery,mode:'private',guest:'Keluarga',submitResponse:async()=>{}}));
      const branding=html.match(/<(footer|div)\b[^>]*aria-label="Rimba Digital"[^>]*>(.*?)<\/\1>/s);
      assert.ok(branding,'Every master needs a logo footer');
      if(key==='warm-narrative'){
        assert.doesNotMatch(branding[0],/data-warm-reveal|data-warm-state/,'The footer stays visible at the bottom of the reader without waiting for an entrance trigger');
        assert.match(branding[2],/src="\/assets\/renderers\/warm-narrative\/icon\.png"/);
        assert.match(branding[2],/width="32" height="32"/);
      }
      assert.match(branding[2],/<(?:img|span)\b[^>]*(?:alt|aria-label)="Rimba Digital"/);
      assert.equal(branding[2].replace(/<[^>]*>/g,'').trim(),'','Attribution must contain only the logo');
      assert.doesNotMatch(html,/Dibuat oleh|Created by|Made by/);
      assert.ok(fs.existsSync(path.join(source,'public/icon.png')),'The footer logo ships with its renderer');
    }
  });
}
