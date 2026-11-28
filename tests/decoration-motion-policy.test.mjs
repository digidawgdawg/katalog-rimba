import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../public/assets/invitation-motion-policy.js',import.meta.url),'utf8');
const animation=(iterations,state='running')=>({
  effect:{getTiming:()=>({iterations})},playState:state,pauses:0,plays:0,playbackRate:1,currentTime:480,
  updatePlaybackRate(value){this.playbackRate=value;},
  pause(){this.pauses++;this.playState='paused';},play(){this.plays++;this.playState='running';},
});

test('ongoing assets move faster without accelerating appearances, seeking, or multiplying the rate on every scan',()=>{
 const app=harness(true),flower=animation(Infinity),entrance=animation(1);
 app.animations.push(flower,entrance);app.flush();
 assert.equal(flower.playbackRate,1.5);assert.equal(flower.currentTime,480);assert.equal(entrance.playbackRate,1);
 app.observer.callback();app.flush();assert.equal(flower.playbackRate,1.5);
 app.update(false);app.flush();assert.equal(flower.playState,'paused');
 app.update(true);app.flush();assert.equal(flower.playbackRate,1.5);assert.equal(flower.currentTime,480);
});
function harness(allowed=false){
  const root={dataset:{rimbaDecorations:allowed?'on':'off'}},animations=[],events=new Map(),frames=new Map();
  let nextFrame=0,observer;
  const document={documentElement:root,getAnimations:()=>animations,addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
  const window={addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
  vm.runInNewContext(source,{document,window,Set,MutationObserver:class{
    constructor(callback){this.callback=callback;observer=this;}
    observe(){}disconnect(){this.disconnected=true;}
  },requestAnimationFrame:fn=>{frames.set(++nextFrame,fn);return nextFrame;},cancelAnimationFrame:id=>frames.delete(id)});
  return{root,animations,events,observer,frames,flush(){const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn());},update(value){root.dataset.rimbaDecorations=value?'on':'off';observer.callback();}};
}

test('Kenangan and Kisah stop continuous ornaments while finite section entrances keep running',()=>{
  const app=harness(),leaf=animation(Infinity),section=animation(1),stagger=animation(3),manual=animation(Infinity,'paused');
  app.animations.push(leaf,section,stagger,manual);app.flush();
  assert.equal(leaf.playState,'paused');assert.equal(leaf.pauses,1);
  for(const finite of [section,stagger]){assert.equal(finite.playState,'running');assert.equal(finite.pauses,0);}
  assert.equal(manual.pauses,0);
  app.update(true);app.flush();
  assert.equal(leaf.playState,'running');assert.equal(leaf.plays,1);
  assert.equal(manual.playState,'paused');assert.equal(manual.plays,0);
});

test('later sections and restarted CSS loops receive the same policy without duplicating scans',()=>{
  const app=harness();app.flush();
  const later=animation(Infinity);app.animations.push(later);
  app.observer.callback();app.events.get('animationstart')();assert.equal(app.frames.size,1);
  app.flush();assert.equal(later.playState,'paused');
  later.play();app.events.get('animationstart')();app.flush();assert.equal(later.playState,'paused');
  assert.equal(later.pauses,2);
});

test('Warisan keeps ornamental motion and live changes stop it without restarting canceled effects',()=>{
  const app=harness(true),leaf=animation(Infinity),section=animation(1);app.animations.push(leaf,section);app.flush();
  assert.equal(leaf.pauses,0);app.update(false);app.flush();assert.equal(leaf.playState,'paused');
  leaf.playState='idle';app.update(true);app.flush();assert.equal(leaf.plays,0);
  assert.equal(section.pauses,0);
});

test('page cleanup releases only owned pauses, removes listeners and cancels pending work',()=>{
  const app=harness(),leaf=animation(Infinity);app.animations.push(leaf);app.flush();app.observer.callback();
  app.events.get('pagehide')();assert.equal(app.frames.size,0);assert.equal(app.events.size,0);
  assert.equal(app.observer.disconnected,true);assert.equal(leaf.plays,1);
});

test('back-forward cache preserves the package policy when a visitor returns to the invitation',()=>{
  const app=harness(),leaf=animation(Infinity);app.animations.push(leaf);app.flush();
  app.events.get('pagehide')({persisted:true});
  assert.equal(leaf.playState,'paused');assert.equal(app.observer.disconnected,undefined);
  assert.equal(app.events.has('animationstart'),true);
  app.update(true);app.flush();assert.equal(leaf.playState,'running');
});
