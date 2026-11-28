import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const source=path.resolve('resources/invitations/themes/adat/warm-narrative');
const require=createRequire(path.resolve('resources/js/build/package.json'));
function harness(enabled=true,closed=true,available=true){
  const observers=[],mutations=[],listeners=new Map();
  function element(kind='rise'){
    const attributes=new Map([['data-warm-reveal',kind]]);
    return {style:{setProperty(){},removeProperty(){}},getAttribute:key=>attributes.get(key)??null,setAttribute:(key,value)=>attributes.set(key,value),removeAttribute:key=>attributes.delete(key),hasAttribute:key=>attributes.has(key),attributes,querySelectorAll:()=>[],getBoundingClientRect:()=>({top:100,bottom:200})};
  }
  const targets=[element('left'),element('letter')];
  const root={...element(),querySelector:()=>null,querySelectorAll:()=>targets,contains:target=>targets.includes(target),addEventListener:(key,fn)=>listeners.set(key,fn),removeEventListener:key=>listeners.delete(key),getBoundingClientRect:()=>({top:0,bottom:800})};
  const html=element();html.setAttribute('data-rimba-opening',closed?'closed':'bypass');
  const document={documentElement:html,hidden:false,addEventListener:(key,fn)=>listeners.set(key,fn),removeEventListener:key=>listeners.delete(key)};
  const module={exports:{}};
  const ts=require('typescript');
  const code=ts.transpileModule(fs.readFileSync(path.join(source,'src/lib/narrative-motion.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(code,{module,exports:module.exports,document,IntersectionObserver:available?class{constructor(callback,options){this.callback=callback;this.options=options;this.observed=new Set();observers.push(this);}observe(target){this.observed.add(target);}unobserve(target){this.observed.delete(target);}disconnect(){this.disconnected=true;}}:undefined,MutationObserver:class{constructor(callback){this.callback=callback;mutations.push(this);}observe(){}disconnect(){this.disconnected=true;}},requestAnimationFrame:fn=>{fn();return 1;},cancelAnimationFrame(){}});
  const cleanup=module.exports.attachNarrativeMotion(root,enabled);
  return {targets,root,html,document,observers,mutations,listeners,cleanup,element,attach:()=>module.exports.attachNarrativeMotion(root,enabled)};
}
test('reveals use the reader viewport and wait for the opening handoff',()=>{
  const h=harness();const observer=h.observers[0];
  assert.equal(observer.options.root,h.root);assert.equal(observer.options.rootMargin,'0px 0px -12% 0px');
  observer.callback([{target:h.targets[0],isIntersecting:true}]);
  assert.equal(h.targets[0].getAttribute('data-warm-state'),'pending');
  h.html.setAttribute('data-rimba-opening','open');h.mutations[0].callback([]);
  assert.equal(h.targets[0].getAttribute('data-warm-state'),'shown');h.cleanup();
});
test('private bypass reveals once, preserves edits and cleans all observers',()=>{
  const h=harness(true,false);const observer=h.observers[0],target=h.targets[0];
  observer.callback([{target,isIntersecting:true}]);
  assert.equal(target.getAttribute('data-warm-state'),'shown');
  observer.callback([{target,isIntersecting:false}]);h.mutations[1].callback([]);
  assert.equal(target.getAttribute('data-warm-state'),'shown');
  assert.equal(observer.observed.has(target),false);
  h.cleanup();assert.ok(h.observers.every(item=>item.disconnected));assert.ok(h.mutations.every(item=>item.disconnected));assert.equal(h.listeners.size,0);
  assert.equal(target.getAttribute('data-warm-state'),null);
});
test('disabled motion remains readable with no observation or movement',()=>{
  const h=harness(false);assert.equal(h.observers.length,0);
  assert.ok(h.targets.every(target=>target.getAttribute('data-warm-state')===null));h.cleanup();
});
test('hidden documents pause ambient work and resume without replay',()=>{
  const h=harness(true,false);h.observers[0].callback([{target:h.targets[0],isIntersecting:true}]);
  h.document.hidden=true;h.listeners.get('visibilitychange')();assert.equal(h.root.getAttribute('data-warm-running'),'false');
  h.document.hidden=false;h.listeners.get('visibilitychange')();assert.equal(h.root.getAttribute('data-warm-running'),'true');assert.equal(h.targets[0].getAttribute('data-warm-state'),'shown');h.cleanup();
});
test('reinserted content keeps its completed entrance and focused controls are immediately shown',()=>{
  const h=harness(true,false),target=h.targets[0];
  h.listeners.get('focusin')({target:{closest:()=>target}});
  assert.equal(target.getAttribute('data-warm-state'),'shown');
  h.targets.shift();h.mutations[1].callback([]);h.targets.push(target);h.mutations[1].callback([]);
  assert.equal(target.getAttribute('data-warm-state'),'shown');assert.equal(h.observers[0].observed.has(target),false);h.cleanup();
});
test('older browsers fail open and newly inserted content uses the same observer',()=>{
  const fallback=harness(true,false,false);assert.equal(fallback.observers.length,0);assert.equal(fallback.targets[0].getAttribute('data-warm-state'),null);fallback.cleanup();
  const h=harness(true,false),added=h.element('row');h.targets.push(added);h.mutations[1].callback([]);
  assert.equal(h.observers.length,1);assert.ok(h.observers[0].observed.has(added));h.observers[0].callback([{target:added,isIntersecting:true}]);assert.equal(added.getAttribute('data-warm-state'),'shown');h.cleanup();
});
test('motion policy keeps explicit full opt-in and local botanicals render without a CDN',()=>{
  const css=fs.readFileSync(path.join(source,'src/app/globals.css'),'utf8');
  assert.match(css,/html:not\(\[data-invitation-motion="full"\]\) \.snap-container/);
  assert.doesNotMatch(css,/data-invitation-motion="(?:enabled|disabled)"/);
  const component=fs.readFileSync(path.join(source,'src/components/shared/NarrativeBotanicals.tsx'),'utf8');
  assert.match(component,/NEXT_PUBLIC_RENDERER_BASE/);assert.match(component,/!end &&/);
  for(const name of ['sakura-branch.svg','sakura-seam.svg']){
    assert.ok(component.includes(name));const svg=fs.readFileSync(path.join(source,'public/images/motion',name),'utf8');assert.match(svg,/<svg[^>]+viewBox=/);assert.match(svg,/<path/);assert.doesNotMatch(svg,/<image|https?:\/\/(?!www.w3.org)/);
  }
});

test('changing motion preferences does not replay an entrance already seen in the same reader',()=>{
  const h=harness(true,false),target=h.targets[0];h.observers[0].callback([{target,isIntersecting:true}]);h.cleanup();
  const stop=h.attach();
  assert.equal(target.getAttribute('data-warm-state'),'instant');
  assert.equal(h.observers.at(-1).observed.has(target),false);stop();
});

test('video playback and open dialogs suspend scenery while preserving completed entrances',()=>{
  const h=harness(true,false),target=h.targets[0];h.observers[0].callback([{target,isIntersecting:true}]);
  h.listeners.get('invitation-video-play')();assert.equal(h.root.getAttribute('data-warm-running'),'false');
  h.listeners.get('invitation-video-stop')();assert.equal(h.root.getAttribute('data-warm-running'),'true');
  h.root.querySelector=()=>({});h.mutations[0].callback([]);assert.equal(h.root.getAttribute('data-warm-running'),'false');
  h.root.querySelector=()=>null;h.mutations[0].callback([]);assert.equal(target.getAttribute('data-warm-state'),'shown');h.cleanup();
});

test('ambient assets pause outside the viewport and resume without replacing their animation',()=>{
  const h=harness(true,false),target=h.targets[0];target.setAttribute('data-warm-ambient','');h.mutations[1].callback([]);
  h.observers[0].callback([{target,isIntersecting:true}]);assert.equal(target.getAttribute('data-warm-active'),'true');
  h.observers[0].callback([{target,isIntersecting:false}]);assert.equal(target.getAttribute('data-warm-active'),'false');
  h.observers[0].callback([{target,isIntersecting:true}]);assert.equal(target.getAttribute('data-warm-active'),'true');
  assert.equal(target.getAttribute('data-warm-state'),'shown');h.cleanup();
});

test('choreography orders assets by their painted depth with a unique start for each layer',()=>{
  const ts=require('typescript'),module={exports:{}};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.join(source,'src/components/shared/sceneFrame.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module,exports:module.exports});
  const {orderNarrativeLayers}=module.exports;
  const layers=[{src:'front',zIndex:4},{src:'world',zIndex:0},{src:'middle',zIndex:2},{src:'middle-b',zIndex:2}];
  const ordered=orderNarrativeLayers(layers);
  assert.deepEqual(Array.from(ordered,x=>x.layer.src),['world','middle','middle-b','front']);
  assert.ok(ordered.every((item,i)=>i===0||item.delay>ordered[i-1].delay));
  assert.equal(layers[0].src,'front','Ordering must not mutate a section definition');
  const overhang=orderNarrativeLayers([{src:'front-seam',zIndex:1,overhang:true,box:{}},{src:'back-corner',zIndex:4,box:{}}]);
  assert.deepEqual(Array.from(overhang,x=>x.layer.src),['back-corner','front-seam']);
  assert.equal(overhang[1].order-overhang[0].order,4,'Reserve the three local botanical layers before the unclipped seam');
});

test('a scene starts its entire layer sequence from one entry, even when foreground corners are below the fold',()=>{
  const h=harness(),scene=h.element();scene.removeAttribute('data-warm-reveal');scene.setAttribute('data-warm-scene','true');
  h.targets.forEach((element,index)=>element.setAttribute('data-warm-layer',String(index)));
  const layers=[...h.targets];scene.querySelectorAll=()=>layers;h.targets.push(scene);h.mutations[1].callback([]);
  h.observers[0].callback([{target:scene,isIntersecting:true}]);
  assert.ok(layers.every(element=>element.getAttribute('data-warm-state')==='pending'));
  h.html.setAttribute('data-rimba-opening','open');h.mutations[0].callback([]);
  assert.ok(layers.every(element=>element.getAttribute('data-warm-state')==='shown'));
  assert.equal(scene.getAttribute('data-warm-state'),null);h.cleanup();
});

test('a live edit can add artwork to a completed scene without hiding it or replaying the scene',()=>{
  const h=harness(true,false),scene=h.element();scene.removeAttribute('data-warm-reveal');scene.setAttribute('data-warm-scene','true');scene.querySelectorAll=()=>[];
  h.targets.push(scene);h.mutations[1].callback([]);h.observers[0].callback([{target:scene,isIntersecting:true}]);
  const added=h.element('ornament-left');added.setAttribute('data-warm-layer','4');added.closest=()=>scene;
  h.targets.push(added);h.mutations[1].callback([]);assert.equal(added.getAttribute('data-warm-state'),'instant');h.cleanup();
});

