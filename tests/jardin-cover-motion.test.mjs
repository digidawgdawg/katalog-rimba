import test from 'node:test';
import assert from 'node:assert/strict';
import {gardenJourneyFrame,observeGardenJourney} from '../resources/invitations/themes/floral/jardin-reverie-scroll/src/lib/cover-motion.mjs';

test('the garden journey passes through the foreground while the world approaches more slowly',()=>{
  const start=gardenJourneyFrame(0),middle=gardenJourneyFrame(.5),end=gardenJourneyFrame(1);
  assert.equal(start.world,1);assert.equal(start.front,1);assert.equal(start.copy,1);assert.equal(start.bridge,0);
  assert.ok(middle.front>middle.world&&middle.world>1);
  assert.ok(middle.frontOpacity>0&&middle.frontOpacity<=1);
  assert.equal(end.frontOpacity,0);assert.equal(end.copy,0);assert.equal(end.bridge,1);
  assert.deepEqual(gardenJourneyFrame(-3),start);assert.deepEqual(gardenJourneyFrame(3),end);
});

function harness({enabled=true,decorations=true,reduced=false,opened=true,height=1000}={}){
  const listeners=new Map(),frames=new Map(),mutations=[];let id=0;
  const style=()=>{const values=new Map();return {values,setProperty:(k,v)=>values.set(k,v),removeProperty:k=>values.delete(k)};};
  const world={style:style()},front={style:style()},copy={style:style()},bridge={style:style()},stage={getBoundingClientRect:()=>({height})};
  const journey={dataset:{},style:style(),top:0,getBoundingClientRect(){return {top:this.top,bottom:this.top+height+960};},querySelector:s=>({'[data-jr-gate-stage]':stage,'[data-jr-gate-world]':world,'[data-jr-gate-copy]':copy,'[data-jr-gate-bridge]':bridge}[s]),querySelectorAll:()=>[front]};
  const media={matches:reduced,addEventListener:(k,f)=>listeners.set('media:'+k,f),removeEventListener:k=>listeners.delete('media:'+k)};
  const view={matchMedia:()=>media,requestAnimationFrame:f=>{frames.set(++id,f);return id;},cancelAnimationFrame:k=>frames.delete(k),addEventListener:(k,f)=>listeners.set('view:'+k,f),removeEventListener:k=>listeners.delete('view:'+k),MutationObserver:class{constructor(f){this.callback=f;mutations.push(this);}observe(){}disconnect(){this.disconnected=true;}}};
  const doc={hidden:false,defaultView:view,documentElement:{dataset:{rimbaOpening:opened?'open':'closed'}},addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k)};
  const pane={getBoundingClientRect:()=>({top:0,bottom:800,height:800}),addEventListener:(k,f)=>listeners.set('pane:'+k,f),removeEventListener:k=>listeners.delete('pane:'+k)};
  const shell={ownerDocument:doc,dataset:{},querySelector:s=>s==='[data-scroll-reader]'?pane:s==='[data-jr-gate]'?journey:null};
  const cleanup=observeGardenJourney(shell,{enabled,decorations});
  const flush=()=>{const batch=[...frames.values()];frames.clear();batch.forEach(f=>f());};
  return {journey,world,front,copy,bridge,media,doc,shell,listeners,frames,mutations,cleanup,flush};
}

test('a tall cover is readable before the pinned journey begins and scroll writes share one frame',()=>{
  const app=harness();app.flush();
  app.journey.top=-150;app.listeners.get('pane:scroll')();app.flush();
  assert.equal(app.world.style.values.get('transform'),'scale(1)');
  app.journey.top=-680;
  for(let i=0;i<5;i++)app.listeners.get('pane:scroll')();
  assert.equal(app.frames.size,1);app.flush();
  assert.ok(parseFloat(app.front.style.values.get('transform').slice(6))>1);
  assert.equal(app.journey.style.values.get('--jr-gate-pin-top'),'-200px');
  app.cleanup();assert.equal(app.listeners.size,0);assert.equal(app.frames.size,0);
  assert.equal(app.journey.style.values.size,0);assert.equal(app.front.style.values.size,0);
});

test('reduced motion, editor flags and the native ambient pause remove the scroll runway',()=>{
  for(const options of [{reduced:true},{enabled:false},{decorations:false}]){
    const app=harness(options);app.flush();
    assert.notEqual(app.journey.dataset.gateMotion,'on');assert.equal(app.journey.style.values.size,0);assert.equal(app.world.style.values.size,0);app.cleanup();
  }
  const app=harness();app.flush();app.doc.documentElement.dataset.rimbaAmbient='off';app.mutations[0].callback();
  assert.notEqual(app.journey.dataset.gateMotion,'on');assert.equal(app.world.style.values.size,0);
  app.doc.documentElement.dataset.rimbaAmbient='on';app.mutations[0].callback();app.flush();
  assert.equal(app.journey.dataset.gateMotion,'on');
  app.media.matches=true;app.listeners.get('media:change')();assert.equal(app.journey.style.values.size,0);app.cleanup();
});

test('the opener, hidden tabs and video playback suspend camera movement',()=>{
  const app=harness({opened:false});app.flush();assert.equal(app.frames.size,0);
  app.doc.documentElement.dataset.rimbaOpening='open';app.listeners.get('invitation-open')();app.flush();
  const previous=app.world.style.values.get('transform');
  app.doc.hidden=true;app.listeners.get('visibilitychange')();app.journey.top=-600;app.listeners.get('pane:scroll')();app.flush();
  assert.equal(app.world.style.values.get('transform'),previous);
  app.doc.hidden=false;app.listeners.get('visibilitychange')();app.flush();assert.notEqual(app.world.style.values.get('transform'),previous);
  app.listeners.get('invitation-video-play')();app.journey.top=-800;app.listeners.get('pane:scroll')();assert.equal(app.frames.size,0);
  app.listeners.get('invitation-video-stop')();app.flush();app.cleanup();
});
