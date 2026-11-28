import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const file=readFileSync(new URL('../public/assets/rimba.js',import.meta.url),'utf8');
const source=file.slice(file.indexOf('const faqAnimations ='),file.indexOf('const siteHeader ='));
function mount({reduced=false,supported=true}={}){
 const animations=[],listeners=[],focus={index:null};
 const preference={matches:reduced,addEventListener(type,fn){listeners.push(fn);}};
 const items=[0,1,2].map(index=>{
  const attributes=new Map(),events={};
  const item={open:false,dataset:{},removeAttribute(name){assert.equal(name,'name');this.enhanced=true;}};
  const button={setAttribute:(k,v)=>attributes.set(k,v),getAttribute:k=>attributes.get(k),addEventListener:(k,fn)=>{events[k]=fn;},focus(){focus.index=index;}};
  const panel={inert:false,style:{},scrollHeight:180,getBoundingClientRect:()=>({height:item.open?180:0})};
  if(supported)panel.animate=(frames,timing)=>{
   let finish;const finished=new Promise(resolve=>{finish=resolve;});
   const animation={frames,timing,finished,cancelled:false,cancel(){this.cancelled=true;},finish};
   animations.push(animation);return animation;
  };
  item.querySelector=s=>s==='[data-faq-toggle]'?button:panel;
  item.button=button;item.panel=panel;item.events=events;return item;
 });
 const root={querySelectorAll:()=>items};
 runInNewContext(source,{document:{timeline:{currentTime:500},querySelectorAll:s=>s==='[data-faq-accordion]'?[root]:items},window:{getComputedStyle:()=>({opacity:'1'})},uiMotion:{disclosure:350,soft:'ease'},uiReducedMotion:preference});
 return{items,animations,focus,async click(index){let prevented=false;items[index].events.click({preventDefault(){prevented=true;}});assert.equal(prevented,true);await Promise.resolve();},key(index,key){items[index].events.keydown({key,preventDefault(){}});},async finish(){animations.forEach(a=>a.finish());await Promise.resolve();await Promise.resolve();},reduce(){preference.matches=true;listeners.forEach(fn=>fn());}};
}
test('native details are enhanced without hiding the question or answer markup',async()=>{const app=mount();assert.equal(app.items[0].button.getAttribute('aria-expanded'),'false');await app.click(0);assert.equal(app.items[0].open,true);assert.equal(app.items[0].button.getAttribute('aria-expanded'),'true');assert.equal(app.items[0].panel.inert,false);assert.equal(app.animations[0].frames[1].height,'180px');await app.finish();assert.equal(app.items[0].open,true);});
test('opening another question collapses the previous answer and keeps only one expanded trigger',async()=>{const app=mount();await app.click(0);await app.finish();await app.click(1);assert.equal(app.items[0].button.getAttribute('aria-expanded'),'false');assert.equal(app.items[0].panel.inert,true);assert.equal(app.items[1].button.getAttribute('aria-expanded'),'true');await app.finish();assert.equal(app.items[0].open,false);assert.equal(app.items[1].open,true);});
test('rapid reverse clicks cancel stale animations and settle to the latest requested state',async()=>{const app=mount();await app.click(0);const first=app.animations[0];await app.click(0);assert.equal(first.cancelled,true);await app.finish();assert.equal(app.items[0].open,false);assert.equal(app.items[0].panel.inert,false);await app.click(0);await app.click(0);await app.click(0);await app.finish();assert.equal(app.items[0].open,true);});
test('arrow keys and Home/End move focus without unexpectedly opening an answer',()=>{const app=mount();app.key(0,'ArrowUp');assert.equal(app.focus.index,2);app.key(2,'ArrowDown');assert.equal(app.focus.index,0);app.key(1,'End');assert.equal(app.focus.index,2);app.key(1,'Home');assert.equal(app.focus.index,0);assert.ok(app.items.every(item=>!item.open));});
test('reduced motion and unsupported animation APIs still open and close immediately',async()=>{for(const options of [{reduced:true},{supported:false}]){const app=mount(options);await app.click(0);assert.equal(app.items[0].open,true);await app.click(0);assert.equal(app.items[0].open,false);assert.equal(app.animations.length,0);}});
test('switching to reduced motion during a transition preserves the final answer state',async()=>{const app=mount();await app.click(0);app.reduce();assert.equal(app.animations[0].cancelled,true);assert.equal(app.items[0].open,true);assert.equal(app.items[0].panel.inert,false);await app.finish();assert.equal(app.items[0].open,true);});
