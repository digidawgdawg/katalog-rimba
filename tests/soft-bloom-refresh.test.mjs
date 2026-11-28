import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const rq=createRequire(path.resolve('resources/js/build/package.json'));
const ts=rq('typescript'),React=rq('react'),{renderToStaticMarkup}=rq('react-dom/server');
const root=path.resolve('resources/invitations/themes/floral/soft-bloom/src'),cache=new Map();
function component(file){
 const full=path.join(root,file);if(cache.has(full))return cache.get(full).exports;
 const code=ts.transpileModule(fs.readFileSync(full,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,module={exports:{}};cache.set(full,module);
 function local(specifier){
  if(!specifier.startsWith('.')&&!specifier.startsWith('@/'))return rq(specifier);
  const base=specifier.startsWith('@/')?path.join(root,specifier.slice(2)):path.resolve(path.dirname(full),specifier);
  for(const ext of ['', '.tsx','.ts','.mjs']){try{return component(path.relative(root,base+ext))}catch(error){if(error.code!=='ENOENT')throw error}}
  throw new Error('Missing local module '+specifier);
 }
 vm.runInNewContext(code,{module,exports:module.exports,require:local,process,URL});return module.exports;
}
const DressCode=component('components/sections/DressCodeSection.tsx').default;
const render=dressCode=>renderToStaticMarkup(React.createElement(DressCode,{dressCode}));
test('attire keeps customer copy, safe swatches and color names while escaping supplied markup',()=>{
 const html=render({theme:'Garden <party>',description:'Busana pilihan keluarga',colors:[{hex:'#C9B8DA',name:'Lilac <soft>'},{hex:'red;display:none',name:'Unsafe'}],avoid:['Merah menyala','  ']});
 assert.match(html,/Garden &lt;party&gt;/);assert.match(html,/Busana pilihan keluarga/);assert.match(html,/Lilac &lt;soft&gt;/);assert.match(html,/#C9B8DA/);assert.match(html,/Merah menyala/);assert.doesNotMatch(html,/Unsafe|red;display:none/);assert.match(html,/aria-labelledby="dresscode-title"/);
});
test('empty optional attire leaves no blank section and valid content does not invent a palette',()=>{
 assert.equal(render({theme:' ',description:'',colors:[],avoid:[]}), '');
 const html=render({theme:'Busana bebas rapi',description:'',colors:[],avoid:[]});assert.match(html,/Busana bebas rapi/);assert.doesNotMatch(html,/Pilihan warna busana|Mohon hindari|#C9B8DA/);
});
test('each generated flower remains a separate accessible decorative layer',()=>{
 const BloomStems=component('components/shared/BloomStems.tsx').default,html=renderToStaticMarkup(React.createElement(BloomStems));
 const images=[...html.matchAll(/<img[^>]+src="([^"]+)"[^>]*>/g)];assert.equal(images.length,4);assert.equal(new Set(images.map(image=>image[1])).size,4);assert.ok(images.every(image=>image[0].includes('alt=""')&&image[1].includes('/refresh/soft-')));assert.match(html,/aria-hidden="true"/);
});
