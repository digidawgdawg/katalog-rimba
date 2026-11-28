import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/assets/site-states.js',import.meta.url),'utf8');
function mount({motion=false,reduced=false}={}){
 const timers=new Map(),events={},windowEvents={},observers=[],root={dataset:{},lang:'id',hasAttribute:name=>name==='data-site-shell'||(motion&&name==='data-text-morph-site')};let next=0,resolveFonts;
 const fonts=new Promise(resolve=>{resolveFonts=resolve;});
 const label={textContent:'Memuat halaman Anda…'},dismiss={hidden:true,addEventListener(type,fn){this[type]=fn;}},loader={hidden:true};
 const document={documentElement:root,readyState:'loading',hidden:false,fonts:{ready:fonts},addEventListener(type,fn){events[type]=fn;},dispatchEvent(event){events[event.type]?.(event);},querySelector:s=>s==='[data-site-loading]'?loader:s==='[data-dismiss-site-loading]'?dismiss:label,querySelectorAll:()=>[]};
 const window={location:new URL('https://rimba.test/catalog'),setTimeout(fn,delay){timers.set(++next,{fn,delay});return next;},clearTimeout(id){timers.delete(id);},addEventListener(type,fn){windowEvents[type]=fn;}};
 window.MutationObserver=class{constructor(callback){this.callback=callback;observers.push(this);}observe(){}disconnect(){this.disconnected=true;}};
 window.matchMedia=()=>({matches:reduced});
 window.IntersectionObserver=class{observe(){}disconnect(){}};
 const Element=class{animate(){}};
 runInNewContext(source,{document,window,URL,Promise,queueMicrotask,Element,Event,IntersectionObserver:window.IntersectionObserver});
 return {root,loader,dismiss,label,timers,events,windowEvents,resolveFonts,parsed(){observers.forEach(observer=>{if(!observer.disconnected)observer.callback();});},ready(){events.DOMContentLoaded();},async click(href,options={}){const link={href,target:'',hasAttribute:key=>options[key]===true,...options};const event={button:0,target:{closest:()=>link},defaultPrevented:false,...options};events.click(event);await Promise.resolve();},async submit(options={}){events.submit({target:{method:'post',target:'',dataset:{pendingLabel:'Mengirim konfirmasi…'},hasAttribute:()=>false},defaultPrevented:false,...options});await Promise.resolve();}};
}
test('initial loading ends as soon as critical fonts are ready, with no minimum wait',async()=>{const app=mount();assert.equal(app.root.dataset.sitePhase,'initial');app.ready();assert.equal(app.loader.hidden,false);app.resolveFonts();await new Promise(resolve=>setImmediate(resolve));assert.equal(app.root.dataset.sitePhase,undefined);assert.equal(app.loader.hidden,true);});
test('a streamed document reveals the loader before DOMContentLoaded without overriding hidden semantics',()=>{const app=mount();app.parsed();assert.equal(app.loader.hidden,false);assert.equal(app.root.dataset.sitePhase,'initial');});
test('initial safety deadline clears the screen even before DOMContentLoaded',()=>{const app=mount();[...app.timers.values()].find(t=>t.delay===8000).fn();assert.equal(app.root.dataset.sitePhase,undefined);app.parsed();app.ready();assert.equal(app.loader.hidden,true);});
test('navigation respects local fragments, downloads, external links, modifiers and cancelled handlers',async()=>{const app=mount();app.ready();app.windowEvents.pageshow();for(const [href,opts]of [['https://rimba.test/catalog#photos',{}],['https://rimba.test/file',{download:true}],['https://other.test/',{}],['https://rimba.test/checkout',{ctrlKey:true}],['https://rimba.test/checkout',{target:'_blank'}],['https://rimba.test/checkout',{defaultPrevented:true}]]){await app.click(href,opts);assert.equal(app.loader.hidden,true,href);}await app.click('https://rimba.test/checkout');assert.equal(app.root.dataset.sitePhase,'navigation');assert.equal(app.loader.hidden,false);app.windowEvents.pageshow();assert.equal(app.loader.hidden,true);});
test('accepted forms show the actual action, while prevented forms never trigger loading',async()=>{const app=mount();app.ready();app.windowEvents.pageshow();await app.submit({defaultPrevented:true});assert.equal(app.loader.hidden,true);await app.submit();assert.equal(app.root.dataset.sitePhase,'submission');assert.equal(app.label.textContent,'Mengirim konfirmasi…');[...app.timers.values()].find(t=>t.delay===12000).fn();assert.match(app.label.textContent,/Periksa status pesanan/);assert.equal(app.dismiss.hidden,false);app.dismiss.click();assert.equal(app.loader.hidden,true);});
test('cancelled navigation and a restored page remove stale indicators',async()=>{const app=mount();app.ready();await app.click('https://rimba.test/dashboard');app.windowEvents.focus();assert.equal(app.loader.hidden,true);await app.submit();app.windowEvents.pageshow();assert.equal(app.loader.hidden,true);});

test('text bootstrap protects first paint and releases its deadline when the controller is ready',()=>{
 const app=mount({motion:true});assert.equal(app.root.dataset.textMorphBoot,'loading');
 assert.ok([...app.timers.values()].some(timer=>timer.delay===2500));
 app.events['rimba:text-ready']();assert.equal(app.root.dataset.textMorphBoot,undefined);
 assert.ok(![...app.timers.values()].some(timer=>timer.delay===2500));
});
test('failed or missing animation scripts fail open to native text',()=>{
 for(const failure of ['timeout','resource']){
  const app=mount({motion:true});app.root.dataset.textMorphReady='true';
  if(failure==='timeout')[...app.timers.values()].find(timer=>timer.delay===2500).fn();
  else app.windowEvents.error({target:{src:'https://rimba.test/assets/text-morph.js?v=1'}});
  assert.equal(app.root.dataset.textMorphBoot,'expired');assert.equal(app.root.dataset.textMorphReady,undefined);
 }
});
test('reduced motion and pages without text effects never hide text at startup',()=>{
 for(const options of [{motion:true,reduced:true},{motion:false}]){
  const app=mount(options);assert.equal(app.root.dataset.textMorphBoot,undefined);
  assert.ok(![...app.timers.values()].some(timer=>timer.delay===2500));
 }
});
