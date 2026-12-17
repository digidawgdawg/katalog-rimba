import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createAdminPoller, canRefreshAdminFragment} from '../public/assets/admin-notifications.js';

const settle=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
function clock(){
 let now=0,id=0;const tasks=new Map();
 return {set(fn,delay){tasks.set(++id,{fn,at:now+delay});return id;},clear(key){tasks.delete(key);},advance(ms){now+=ms;for(const [key,value] of [...tasks])if(value.at<=now){tasks.delete(key);value.fn();}},next(){return Math.min(...[...tasks.values()].map(x=>x.at-now));},size(){return tasks.size;}};
}
function harness(options={}){
 const timer=clock(),received=[],errors=[];let calls=0;
 const poller=createAdminPoller({request:async signal=>{calls++;return options.request?options.request(signal):calls;},receive:value=>received.push(value),onError:err=>errors.push(err),visible:options.visible??(()=>true),setTimer:timer.set,clearTimer:timer.clear});
 return {timer,poller,received,errors,calls:()=>calls};
}

test('polls immediately and every five seconds with only one request in flight',async()=>{
 let resolve;const h=harness({request:()=>new Promise(done=>{resolve=done;})});
 h.poller.start();h.poller.start();h.timer.advance(5000);await settle();assert.equal(h.calls(),1);
 resolve('first');await settle();assert.deepEqual(h.received,['first']);assert.equal(h.timer.next(),5000);
 h.timer.advance(4999);assert.equal(h.calls(),1);h.timer.advance(1);assert.equal(h.calls(),2);h.poller.stop();
});

test('hidden tabs make no requests and resuming updates immediately',async()=>{
 let visible=false;const h=harness({visible:()=>visible});h.poller.start();await settle();assert.equal(h.calls(),0);assert.equal(h.timer.size(),0);
 visible=true;h.poller.resume();await settle();assert.equal(h.calls(),1);h.poller.pause();h.timer.advance(60000);await settle();assert.equal(h.calls(),1);h.poller.stop();
});

test('a paused request is aborted and its late response cannot overwrite the resumed dashboard',async()=>{
 let finish,signal;const h=harness({request:value=>{signal=value;return new Promise(done=>{finish=done;});}});
 h.poller.start();h.poller.pause();assert.equal(signal.aborted,true);h.poller.resume();assert.equal(h.calls(),1);
 finish('stale');await settle();assert.deepEqual(h.received,[]);assert.equal(h.calls(),2);h.poller.stop();
});

test('network failures back off and a successful response restores the five second interval',async()=>{
 let failed=true;const h=harness({request:async()=>{if(failed)throw Error('offline');return 'recovered';}});
 h.poller.start();await settle();assert.equal(h.errors.length,1);assert.equal(h.timer.next(),10000);
 h.timer.advance(10000);await settle();assert.equal(h.timer.next(),20000);
 failed=false;h.timer.advance(20000);await settle();assert.deepEqual(h.received,['recovered']);assert.equal(h.timer.next(),5000);h.poller.stop();
});

test('an expired or revoked admin session stops polling without navigating away from a form',async()=>{
 for(const status of [401,403,419]){
  const h=harness({request:async()=>{throw Object.assign(Error('expired'),{status});}});h.poller.start();await settle();
  assert.equal(h.errors[0].status,status);assert.equal(h.timer.size(),0);h.timer.advance(60000);h.poller.resume();await settle();assert.equal(h.calls(),1);
 }
});

test('a stalled fetch times out, and stopping releases every timer and aborts the request',async()=>{
 const h=harness({request:signal=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Object.assign(Error('timeout'),{name:'AbortError'}))))});
 h.poller.start();h.timer.advance(10000);await settle();assert.equal(h.errors.length,1);assert.equal(h.timer.next(),10000);
 h.timer.advance(10000);h.poller.stop();await settle();assert.equal(h.timer.size(),0);assert.equal(h.received.length,0);
});

test('live updates preserve dirty forms, focus and open review details but can update a quiet list',()=>{
 const target={contains:value=>value==='focused',querySelector:selector=>selector==='details[open]'?null:null};
 assert.equal(canRefreshAdminFragment(target,{dataset:{}},'focused'),false);
 assert.equal(canRefreshAdminFragment(target,{dataset:{unsaved:'true'}},null),false);
 assert.equal(canRefreshAdminFragment({...target,querySelector:()=>({open:true})},{dataset:{}},null),false);
 assert.equal(canRefreshAdminFragment(target,{dataset:{}},null),true);
});

test('newly polled payment forms gain duplicate-submit protection exactly once and reset after browser back',()=>{
 const documentEvents=new Map(),windowEvents=new Map(),submits=[];
 const register=map=>(key,fn)=>map.set(key,[...(map.get(key)??[]),fn]);
 const label={textContent:'Setujui Pembayaran'},button={disabled:false,querySelector:()=>label},attributes=new Map();
 const form={dataset:{pendingLabel:'Menyetujui…'},querySelector:()=>button,addEventListener:(key,fn)=>{if(key==='submit')submits.push(fn);},setAttribute:(key,value)=>attributes.set(key,value),removeAttribute:key=>attributes.delete(key)};
 let forms=[];
 runInNewContext(fs.readFileSync(new URL('../public/assets/rimba.js',import.meta.url),'utf8'),{
  document:{querySelector:()=>null,querySelectorAll:selector=>selector==='[data-submit-once]'?forms:[],getElementById:()=>null,addEventListener:register(documentEvents),documentElement:{dataset:{restoreLanguage:'false'}}},
  window:{addEventListener:register(windowEvents),matchMedia:()=>({matches:false,addEventListener(){}})},
 });
 forms=[form];const target={querySelectorAll:()=>forms};
 for(let i=0;i<2;i++)documentEvents.get('rimba-admin-fragment-updated').forEach(fn=>fn({target}));
 assert.equal(submits.length,1);
 submits[0]({defaultPrevented:false});assert.equal(button.disabled,true);assert.equal(label.textContent,'Menyetujui…');assert.equal(attributes.get('aria-busy'),'true');
 let blocked=false;submits[0]({defaultPrevented:false,preventDefault(){blocked=true;}});assert.equal(blocked,true);
 windowEvents.get('pageshow').forEach(fn=>fn({persisted:true}));assert.equal(button.disabled,false);assert.equal(label.textContent,'Setujui Pembayaran');assert.equal(attributes.has('aria-busy'),false);
});

test('dirty-state protection also tracks forms inserted after page load',()=>{
 const events=new Map(),windowEvents=new Map();
 const register=map=>(key,fn)=>map.set(key,[...(map.get(key)??[]),fn]);
 const form={matches:()=>true},workspace={dataset:{},contains:target=>target===form,addEventListener:register(events)};
 runInNewContext(fs.readFileSync(new URL('../public/assets/admin-workspace.js',import.meta.url),'utf8'),{
  document:{querySelectorAll:selector=>selector==='.admin-workspace'?[workspace]:[],addEventListener(){}},window:{addEventListener:register(windowEvents),confirm:()=>true},
 });
 events.get('input').forEach(fn=>fn({target:{closest:()=>form}}));assert.equal(workspace.dataset.unsaved,'true');
 let protectedInput=false;windowEvents.get('beforeunload').forEach(fn=>fn({preventDefault(){protectedInput=true;}}));assert.equal(protectedInput,true);
 events.get('submit').forEach(fn=>fn({target:form,defaultPrevented:false}));assert.equal(workspace.dataset.unsaved,'false');
});
