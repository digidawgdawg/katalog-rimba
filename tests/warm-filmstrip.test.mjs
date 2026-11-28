import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const runtime=createRequire(path.resolve('resources/js/build/package.json'));
const source=path.resolve('resources/invitations/themes/adat/warm-narrative');
function harness(enabled=true,count=3){
  const events=new Map(),documentEvents=new Map(),mutations=[],observers=[],animations=[],clones=[],timers=new Map();let timerId=0;
  const reader={},attributes=new Map([['data-rimba-opening','closed']]);
  const document={hidden:false,documentElement:{getAttribute:key=>attributes.get(key)},addEventListener:(name,fn)=>documentEvents.set(name,fn),removeEventListener:name=>documentEvents.delete(name)};
  const rows=[0,1].map(index=>{
    const track={style:{},animate:(frames,options)=>{const animation={frames,options,playState:'running',play(){this.playState='running';},pause(){this.playState='paused';},cancel(){this.playState='idle';}};animations.push(animation);return animation;}};
    const copies=[{hidden:true},{hidden:true}];clones.push(...copies);
    const group={getBoundingClientRect:()=>({width:600}),children:Array.from({length:count},()=>({}))};
    return {scrollLeft:0,clientWidth:360,track,group,copies,index,querySelector:selector=>selector.includes('track')?track:group,querySelectorAll:()=>copies,closest(){return this;},contains:target=>target===this,setPointerCapture(){},hasPointerCapture:()=>false,releasePointerCapture(){}};
  });
  const root={getAttribute:()=>null,setAttribute(){},removeAttribute(){},closest:()=>reader,querySelectorAll:()=>rows,addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name),contains:()=>false};
  const module={exports:{}};
  const ts=runtime('typescript'),code=ts.transpileModule(fs.readFileSync(path.join(source,'src/lib/filmstrip-motion.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(code,{setTimeout:(fn,ms)=>{assert.equal(ms,1200);timers.set(++timerId,fn);return timerId;},clearTimeout:id=>timers.delete(id),module,exports:module.exports,document,matchMedia:()=>({matches:true}),getComputedStyle:()=>({transform:'matrix(1, 0, 0, 1, -90, 0)'}),IntersectionObserver:class{constructor(callback,options){this.callback=callback;this.options=options;observers.push(this);}observe(){}disconnect(){this.disconnected=true;}},MutationObserver:class{constructor(callback){this.callback=callback;mutations.push(this);}observe(){}disconnect(){this.disconnected=true;}},ResizeObserver:class{observe(){}disconnect(){}}});
  const controller=module.exports.attachFilmstripMotion(root,enabled);
  return {events,documentEvents,mutations,observers,animations,rows,clones,reader,attributes,document,controller,timers,idle(){const pending=Array.from(timers.values());timers.clear();pending.forEach(fn=>fn());},enter(){observers[0].callback([{isIntersecting:true}]);},open(){attributes.set('data-rimba-opening','open');mutations[0].callback();}};
}
test('gallery starts in its reader after gate handoff, top row before the opposing lower row',()=>{
  const h=harness();assert.equal(h.observers[0].options.root,h.reader);h.enter();assert.equal(h.animations.length,0);h.open();
  assert.equal(h.animations.length,2);assert.equal(h.animations[0].options.delay,0);assert.equal(h.animations[1].options.delay,1200);
  assert.equal(h.animations[0].options.duration,600/15*1000);assert.notDeepEqual(h.animations[0].frames,h.animations[1].frames);h.controller.destroy();
});
test('visibility, viewport and modal pause existing animations without resetting progress',()=>{
  const h=harness();h.open();h.enter();const first=h.animations[0];h.controller.setModalOpen(true);assert.equal(first.playState,'paused');h.controller.setModalOpen(false);assert.equal(first.playState,'running');
  h.document.hidden=true;h.documentEvents.get('visibilitychange')();assert.equal(first.playState,'paused');h.document.hidden=false;h.documentEvents.get('visibilitychange')();assert.equal(first.playState,'running');
  h.observers[0].callback([{isIntersecting:false}]);assert.equal(first.playState,'paused');assert.equal(h.animations.length,2);h.controller.destroy();assert.ok(h.animations.every(animation=>animation.playState==='idle'));assert.equal(h.events.size,0);assert.equal(h.documentEvents.size,0);assert.ok(h.mutations.every(observer=>observer.disconnected));
});
test('native gestures resume automatically after scroll idle without resetting the visible offset',()=>{
  const h=harness();h.open();h.enter();const first=h.animations[0];
  h.events.get('pointerdown')({target:{closest:()=>h.rows[0]},pointerType:'touch',clientX:100,clientY:100,pointerId:1});assert.equal(h.rows[0].scrollLeft,90);assert.equal(first.playState,'idle');
  h.events.get('pointermove')({clientX:98,clientY:160,pointerType:'touch',preventDefault(){throw Error('Vertical scroll must remain native');}});
  h.events.get('pointerup')();assert.equal(h.timers.size,1);h.events.get('scroll')();assert.equal(h.timers.size,1);h.idle();
  assert.equal(h.animations.length,4);assert.match(h.animations[2].frames[0].transform,/-90px/);assert.equal(h.animations[3].options.delay,0);
  h.events.get('scroll')();assert.equal(h.timers.size,0);assert.equal(h.animations[2].playState,'running');h.controller.destroy();
});

test('disabled motion keeps rows static without clones or observers',()=>{
  const h=harness(false);assert.equal(h.animations.length,0);assert.equal(h.observers.length,0);assert.ok(h.clones.every(copy=>copy.hidden));h.controller.destroy();
});
test('a single oversized photo remains static and never reveals loop copies',()=>{
  const h=harness(true,1);h.open();h.enter();assert.equal(h.animations.length,0);assert.ok(h.clones.every(copy=>copy.hidden));h.controller.destroy();
});
test('reduced motion retains mouse drag and suppresses the click after dragging',()=>{
  const h=harness(false);let prevented=0,stopped=0;
  h.events.get('pointerdown')({target:{closest:()=>h.rows[0]},pointerType:'mouse',button:0,clientX:100,clientY:100,pointerId:2});
  h.events.get('pointermove')({clientX:40,clientY:102,preventDefault(){prevented++;}});
  assert.equal(h.rows[0].scrollLeft,60);assert.equal(prevented,1);
  h.events.get('pointerup')();
  h.events.get('click')({preventDefault(){prevented++;},stopPropagation(){stopped++;}});
  assert.equal(prevented,2);assert.equal(stopped,1);assert.equal(h.animations.length,0);
  h.events.get('pointerdown')({target:{closest:()=>h.rows[0]},pointerType:'touch',clientX:100,clientY:100,pointerId:3});
  h.events.get('pointermove')({clientX:40,clientY:102});h.events.get('pointerup')();
  h.events.get('pointerdown')({target:{closest:()=>null},pointerType:'mouse',button:0});
  h.events.get('click')({preventDefault(){throw Error('A following click must work');},stopPropagation(){}});
  h.controller.destroy();
});
test('keyboard focus pauses until focus leaves while pointer and modal restoration resume automatically',()=>{
  const h=harness();h.open();h.enter();
  const button={closest:()=>h.rows[0],matches:()=>true,offsetLeft:420,offsetWidth:100};
  h.events.get('focusin')({target:button});assert.equal(h.rows[0].scrollLeft,290);h.idle();assert.equal(h.animations.length,2);
  h.events.get('focusout')({relatedTarget:null});h.idle();assert.equal(h.animations.length,4);
  h.controller.setModalOpen(true);assert.equal(h.animations[2].playState,'paused');
  h.documentEvents.get('pointerdown')();h.events.get('focusin')({target:{...button,matches:selector=>selector==='[data-photo]'}});
  h.controller.setModalOpen(false);h.idle();assert.equal(h.animations.at(-1).playState,'running');
  h.events.get('pointerenter')();assert.equal(h.animations.at(-1).playState,'paused');h.events.get('pointerleave')();assert.equal(h.animations.at(-1).playState,'running');h.controller.destroy();
});

test('destroy clears idle timers and stale callbacks cannot restart the detached gallery',()=>{
  const h=harness();h.open();h.enter();h.events.get('pointerdown')({target:{closest:()=>h.rows[0]},pointerType:'touch',clientX:0,clientY:0,pointerId:1});h.events.get('pointerup')();
  const callback=Array.from(h.timers.values())[0];h.controller.destroy();assert.equal(h.timers.size,0);callback();assert.equal(h.animations.length,2);assert.equal(h.events.size,0);assert.equal(h.documentEvents.size,0);
});
test('a mouse release outside the gallery resumes after idle and ignores a different pointer',()=>{
  const h=harness();h.open();h.enter();
  h.events.get('pointerdown')({target:{closest:()=>h.rows[0]},pointerType:'mouse',button:0,clientX:50,clientY:50,pointerId:8});
  h.documentEvents.get('pointerup')({pointerId:99});assert.equal(h.timers.size,0);
  h.documentEvents.get('pointerup')({pointerId:8});assert.equal(h.timers.size,1);h.idle();assert.equal(h.animations.length,4);h.controller.destroy();
});
