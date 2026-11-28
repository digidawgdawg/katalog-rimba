import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';

const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'resources/invitations/themes/adat/insang-kencana');
const runtime=createRequire(path.join(root,'resources/js/build/package.json'));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const controller=fs.readFileSync(path.join(source,'src/lib/warisan-effects.ts'),'utf8');

class Node {
  constructor(){this.dataset={};this.events=new Map();this.tagName='DIV';this.rect={top:0,left:0,right:400,bottom:800,width:400,height:800};}
  addEventListener(type,fn){if(!this.events.has(type))this.events.set(type,new Set());this.events.get(type).add(fn);}
  removeEventListener(type,fn){this.events.get(type)?.delete(fn);if(!this.events.get(type)?.size)this.events.delete(type);}
  emit(type,target=this){this.events.get(type)?.forEach(fn=>fn({type,target}));}
  getBoundingClientRect(){return this.rect;}
}

function harness({enabled=true,opened=true,observers=true}={}){
  const shell=new Node(),pane=new Node(),section=new Node(),html=new Node(),document=new Node(),window=new Node();
  const callbacks=[],mutations=[];let modal=false;
  html.dataset.rimbaOpening=opened?'open':'closed';document.documentElement=html;document.hidden=false;
  shell.querySelector=selector=>selector==='[data-scroll-reader]'?pane:selector==='dialog[open]'&&modal?{}:null;
  shell.querySelectorAll=selector=>selector==='.master-slide'?[section]:[];
  shell.contains=target=>target.inside===true;
  class IO{constructor(fn){this.fn=fn;callbacks.push(this);}observe(){}disconnect(){this.disconnected=true;}emit(){this.fn([{isIntersecting:true,target:section}]);}}
  class MO{constructor(fn){this.fn=fn;mutations.push(this);}observe(target){this.target=target;}disconnect(){this.disconnected=true;}}
  const module={exports:{}};
  const code=ts.transpileModule(controller,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(code,{module,exports:module.exports,document,window,IntersectionObserver:observers?IO:undefined,MutationObserver:observers?MO:undefined,ResizeObserver:undefined});
  const cleanup=module.exports.installKencanaEffects(shell,enabled);
  return {shell,pane,section,html,document,window,callbacks,mutations,cleanup,policy:module.exports.warisanEffectsAllowed,setModal:value=>{modal=value;mutations.find(item=>item.target===shell)?.fn();}};
}

test('new gold effects require a real premium entitlement and respect private preview and owner disable',()=>{
  const app=harness();
  assert.equal(app.policy('catalog',true,null),true);assert.equal(app.policy('public',true,true),true);
  for(const [mode,premium,animation] of [['private',true,true],['public',false,true],['catalog',undefined,true],['public',true,false],['unknown',true,true]])assert.equal(app.policy(mode,premium,animation),false);
  app.cleanup();
});

test('the opening event alone never starts effects before the trusted cover state changes',()=>{
  const app=harness({opened:false});assert.equal(app.shell.dataset.ikEffects,'paused');
  app.document.emit('invitation-open');assert.equal(app.shell.dataset.ikEffects,'paused');
  app.html.dataset.rimbaOpening='open';app.mutations.find(item=>item.target===app.html).fn();assert.equal(app.shell.dataset.ikEffects,'running');app.cleanup();
});

test('hidden tabs, gallery dialogs and stale offscreen callbacks cannot run the overlay',()=>{
  const app=harness();assert.equal(app.shell.dataset.ikEffects,'running');
  app.document.hidden=true;app.document.emit('visibilitychange');assert.equal(app.shell.dataset.ikEffects,'paused');
  app.document.hidden=false;app.document.emit('visibilitychange');assert.equal(app.shell.dataset.ikEffects,'running');
  app.setModal(true);assert.equal(app.shell.dataset.ikEffects,'paused');app.setModal(false);assert.equal(app.shell.dataset.ikEffects,'running');
  app.section.rect={top:900,left:0,right:400,bottom:1700,width:400,height:800};app.callbacks[0].emit();assert.equal(app.shell.dataset.ikEffects,'paused');
  app.section.rect={top:0,left:0,right:400,bottom:800,width:400,height:800};app.callbacks[0].emit();assert.equal(app.shell.dataset.ikEffects,'running');app.cleanup();
});

test('native video play pauses decoration and errors or pauses resume it without affecting audio',()=>{
  const app=harness(),video={tagName:'VIDEO',inside:true},audio={tagName:'AUDIO',inside:true};
  app.shell.emit('play',audio);assert.equal(app.shell.dataset.ikEffects,'running');
  for(const event of ['pause','ended','error','emptied']){app.shell.emit('play',video);assert.equal(app.shell.dataset.ikEffects,'paused');app.shell.emit(event,video);assert.equal(app.shell.dataset.ikEffects,'running');}
  app.shell.emit('play',{tagName:'VIDEO',inside:false});assert.equal(app.shell.dataset.ikEffects,'running');app.cleanup();
});

test('disabled or unsupported motion stays static and cleanup blocks late callbacks',()=>{
  for(const options of [{enabled:false},{observers:false}]){const app=harness(options);assert.equal(app.shell.dataset.ikEffects,'paused');assert.equal(app.document.events.size,0);app.cleanup();assert.equal(app.shell.dataset.ikEffects,undefined);}
  const app=harness();app.cleanup();app.callbacks.forEach(observer=>observer.emit());app.mutations.forEach(observer=>observer.fn());
  assert.equal(app.shell.dataset.ikEffects,undefined);for(const node of [app.shell,app.document,app.window])assert.equal(node.events.size,0);
});

function loadComponent(globals={}){
  const cache=new Map();
  function load(file){
    if(cache.has(file))return cache.get(file).exports;
    const module={exports:{}};cache.set(file,module);
    const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
    function require(name){
      if(!name.startsWith('@/')&&!name.startsWith('.'))return runtime(name);
      const base=name.startsWith('@/')?path.join(source,'src',name.slice(2)):path.resolve(path.dirname(file),name);
      const target=[base,base+'.ts',base+'.tsx'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());if(!target)throw Error('Missing '+name);return load(target);
    }
    vm.runInNewContext(code,{module,exports:module.exports,require,process:{env:{NEXT_PUBLIC_THEME_ASSET_BASE:'/assets/renderers/insang-kencana/images'}},...globals},{filename:file});return module.exports;
  }
  return load(path.join(source,'src/components/shared/WarisanEffects.tsx')).default;
}

test('the premium layer uses self-hosted art, a pause control, and no pointer or data-entry surface',()=>{
  const Component=loadComponent();
  const render=props=>renderToStaticMarkup(React.createElement(Component,{shell:{current:null},mode:'catalog',premium:true,...props}));
  const html=render({});assert.match(html,/aria-hidden="true"/);assert.match(html,/Jeda efek emas/);assert.match(html,/aria-pressed="true"/);
  assert.equal((html.match(/class="ik-gold-petal"/g)||[]).length,8);assert.match(html,/\/assets\/renderers\/insang-kencana\/images\/kencana-pendant-v2.webp/);
  assert.doesNotMatch(html,/<form|<input|<iframe|src=""|https:\/\//);
  for(const props of [{premium:false},{premium:undefined},{mode:'private'},{animation:false}])assert.equal(render(props),'');
});

test('device reduced motion defaults to paused gold effects even when the owner enables animations',()=>{
  const Component=loadComponent({window:{matchMedia:()=>({matches:true})}});
  const html=renderToStaticMarkup(React.createElement(Component,{shell:{current:null},mode:'catalog',premium:true,animation:true}));
  assert.match(html,/Aktifkan efek emas/);
  assert.match(html,/aria-pressed="false"/);
  assert.doesNotMatch(html,/Jeda efek emas/);
});

test('generated delivery assets retain alpha, provenance and source integrity within a small budget',async()=>{
  const sharp=runtime('sharp');const manifest=JSON.parse(fs.readFileSync(path.join(source,'warisan-assets.manifest.json'),'utf8'));
  assert.equal(manifest.templateId,'insang-kencana');assert.equal(manifest.assets.length,2);let bytes=0;
  for(const asset of manifest.assets){
    const file=path.join(source,asset.path),original=path.join(source,asset.original);bytes+=fs.statSync(file).size;
    assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),asset.sha256);assert.equal(createHash('sha256').update(fs.readFileSync(original)).digest('hex'),asset.originalSha256);
    const meta=await sharp(file).metadata(),stats=await sharp(file).stats();assert.equal(meta.hasAlpha,true);assert.equal(stats.channels[3].min,0);assert.equal(asset.generation.tool,'image_gen (built-in)');assert.ok(asset.generation.prompt.length>100);
  }
  assert.ok(bytes<100_000,'The two added animation textures stay below 100 KB combined');
});

test('new keyframes use only compositor properties, allow explicit opt-in, and do not capture reading gestures',()=>{
  const postcss=runtime('postcss'),css=fs.readFileSync(path.join(source,'src/app/warisan-effects.css'),'utf8'),global=fs.readFileSync(path.join(source,'src/app/globals.css'),'utf8');
  postcss.parse(css).walkAtRules('keyframes',rule=>rule.walkDecls(declaration=>assert.ok(['transform','opacity'].includes(declaration.prop),declaration.prop)));
  assert.match(css,/pointer-events:none/);assert.match(css,/animation-play-state:paused/);assert.doesNotMatch(css,/transition\s*:\s*all|backdrop-filter|will-change/);
  assert.match(global,/:not\(\.ik-warisan-effects, \.ik-warisan-effects \*\)/);
  assert.doesNotMatch(controller,/preventDefault|requestAnimationFrame|setInterval/);
});
