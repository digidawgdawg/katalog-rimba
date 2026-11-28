import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const runtime=createRequire(path.resolve('resources/js/build/package.json'));
const ts=runtime('typescript'),file=path.resolve('resources/invitations/_shared/lib/useSectionEntrance.ts');
const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
function harness({opened=false,openingState,reduced=false,enabled=true,prefix='lv'}={}){
  const observers=[],mutations=[],frames=new Map();let sequence=0,cleanup,modal=false;
  const emitter=()=>{const events=new Map();return {events,addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name),emit:name=>events.get(name)?.()};};
  function element(top){return {dataset:{},rect:{top,bottom:top+140,width:320,height:140},getBoundingClientRect(){return this.rect;},setAttribute(name,value){if(name===`data-${prefix}-state`)this.dataset[`${prefix}State`]=value;},removeAttribute(name){if(name===`data-${prefix}-state`)delete this.dataset[`${prefix}State`];}};}
  const first=element(120),next=element(1000),elements=[first,next];
  const pane={getBoundingClientRect:()=>({top:0,bottom:800,width:390,height:800}),querySelectorAll:()=>elements};
  const root={dataset:{},querySelector:selector=>selector==='[data-scroll-reader]'?pane:modal?{}:null};
  const document={hidden:false,documentElement:{dataset:{rimbaOpening:openingState??(opened?'open':'closed')}},...emitter()},media={matches:reduced,...emitter()};
  const module={exports:{}};
  vm.runInNewContext(code,{module,exports:module.exports,require:name=>{assert.equal(name,'react');return {useEffect:fn=>{cleanup=fn();}};},document,matchMedia:()=>media,
    requestAnimationFrame:fn=>{const id=++sequence;frames.set(id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id),
    IntersectionObserver:class{constructor(callback,options){this.callback=callback;this.options=options;this.observed=new Set();observers.push(this);}observe(node){this.observed.add(node);}unobserve(node){this.observed.delete(node);}disconnect(){this.disconnected=true;this.observed.clear();}},
    MutationObserver:class{constructor(callback){this.callback=callback;mutations.push(this);}observe(){}disconnect(){this.disconnected=true;}}
  });
  module.exports.useSectionEntrance({current:root},enabled,'test',prefix);
  return {root,document,media,first,next,frames,observers,mutations,cleanup:()=>cleanup?.(),remount(){cleanup?.();module.exports.useSectionEntrance({current:root},enabled,'edited',prefix);},flush(){for(let i=0;i<3&&frames.size;i++){const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn());}},open(){document.documentElement.dataset.rimbaOpening='open';mutations.forEach(observer=>observer.callback());},setModal(value){modal=value;mutations.forEach(observer=>observer.callback());},enter(){observers.at(-1)?.callback([{target:next,isIntersecting:true}]);}};
}

test('cover and section entrances wait for the opening handoff and a painted initial state',()=>{
  const h=harness();assert.equal(h.first.dataset.lvState,'pending');assert.equal(h.root.dataset.motionState,'paused');h.flush();assert.equal(h.first.dataset.lvState,'pending');
  h.open();assert.equal(h.first.dataset.lvState,'pending');h.flush();assert.equal(h.first.dataset.lvState,'shown');assert.equal(h.next.dataset.lvState,'pending');h.cleanup();
});

test('a saved preview that bypasses the cover still reveals sections as they enter',()=>{
  for(const prefix of ['lv','al','sr','vs','mm','pa','bj','co','ps','prada','mb','ib','ol','au']){
    const h=harness({openingState:'bypass',prefix});h.flush();
    assert.equal(h.root.dataset.motionState,'running');assert.equal(h.first.dataset[`${prefix}State`],'shown');
    h.next.rect={top:400,bottom:540,width:320,height:140};h.enter();h.flush();
    assert.equal(h.next.dataset[`${prefix}State`],'shown');h.cleanup();
  }
});

test('an entrance waits until the section is sufficiently inside the reader instead of firing at its bottom edge',()=>{
  const h=harness({opened:true});h.flush();
  h.next.rect={top:780,bottom:920,width:320,height:140};h.enter();h.flush();assert.equal(h.next.dataset.lvState,'pending');
  h.next.rect={top:600,bottom:740,width:320,height:140};h.enter();h.flush();assert.equal(h.next.dataset.lvState,'shown');h.cleanup();
});

test('hidden tabs, dialogs, and video do not consume an unseen section entrance',()=>{
  const h=harness({opened:true});h.flush();h.next.rect={top:400,bottom:540,width:320,height:140};
  h.document.hidden=true;h.document.emit('visibilitychange');h.enter();h.flush();assert.equal(h.next.dataset.lvState,'pending');
  h.document.hidden=false;h.document.emit('visibilitychange');h.setModal(true);h.flush();assert.equal(h.next.dataset.lvState,'pending');
  h.setModal(false);h.document.emit('invitation-video-play');h.flush();assert.equal(h.next.dataset.lvState,'pending');
  h.document.emit('invitation-video-stop');h.flush();assert.equal(h.next.dataset.lvState,'shown');h.cleanup();
});

test('reduced or disabled motion remains readable and cleanup releases observers, frames and listeners',()=>{
  for(const options of [{reduced:true},{enabled:false},{opened:true}]){
    const h=harness(options);
    if(options.reduced||options.enabled===false){assert.equal(h.first.dataset.lvState,undefined);assert.equal(h.next.dataset.lvState,undefined);assert.equal(h.frames.size,0);}
    h.cleanup();assert.equal(h.frames.size,0);assert.equal(h.document.events.size,0);assert.equal(h.media.events.size,0);
    assert.equal(h.first.dataset.lvState,undefined);assert.equal(h.root.dataset.motionState,undefined);
    assert.ok(h.observers.every(observer=>observer.disconnected));assert.ok(h.mutations.every(observer=>observer.disconnected));
  }
});

test('Amour Lace uses its own reveal attributes and releases them independently of Linen Vow',()=>{
  const h=harness({opened:true,prefix:'al'});assert.equal(h.first.dataset.alState,'pending');
  assert.equal(h.first.dataset.lvState,undefined);h.flush();assert.equal(h.first.dataset.alState,'shown');
  h.cleanup();assert.equal(h.first.dataset.alState,undefined);assert.equal(h.next.dataset.alState,undefined);
});

test('live edits and device motion changes never replay a completed entrance',()=>{
  const h=harness({opened:true});h.flush();assert.equal(h.first.dataset.lvState,'shown');
  h.remount();h.flush();assert.notEqual(h.first.dataset.lvState,'pending');
  assert.notEqual(h.first.dataset.lvState,'shown','A reattached CSS animation must remain in its static final state');
  assert.equal(h.next.dataset.lvState,'pending');
  h.media.matches=true;h.media.emit('change');h.media.matches=false;h.media.emit('change');h.flush();
  assert.notEqual(h.first.dataset.lvState,'pending');h.cleanup();
});
