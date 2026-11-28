import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('public/assets/invitation-media.js','utf8');
function harness({observer=true}={}){
 const events=new Map(),observers=[],mutations=[],images=[],timers=new Map(),frames=new Map();let serial=0;
 const parent={},root={contains:()=>true},native=[];
 const document={referrer:'https://rimba.test/u/example',documentElement:root,currentScript:{dataset:{template:'warm-narrative'}},querySelectorAll:()=>native,addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
 const window={parent,document,location:{origin:'https://rimba.test',href:'https://rimba.test/renderers/warm-narrative?channel='+'a'.repeat(40),search:'?channel='+'a'.repeat(40)},Image:class{constructor(){images.push(this);}decode(){this.decoded=true;return Promise.resolve();}},getComputedStyle:()=>({overflowY:'visible',overflowX:'visible'}),addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name),setTimeout:fn=>{timers.set(++serial,fn);return serial;},clearTimeout:id=>timers.delete(id),requestAnimationFrame:fn=>{frames.set(++serial,fn);return serial;},cancelAnimationFrame:id=>frames.delete(id),MutationObserver:class{constructor(fn){this.fn=fn;mutations.push(this);}observe(){}disconnect(){this.disconnected=true;}},IntersectionObserver:observer?class{constructor(fn,options){this.fn=fn;this.options=options;this.targets=new Set();observers.push(this);}observe(node){this.targets.add(node);}unobserve(node){this.targets.delete(node);}disconnect(){this.disconnected=true;}}:undefined};
 vm.runInNewContext(source,{window,document,URL,URLSearchParams,Map,Set,Promise});
 function photo(src='/invitations/1/media/0'){const node={tagName:'IMG',src,loading:'lazy',complete:false,fetchPriority:'auto',parentElement:root,getAttribute:name=>name==='src'?node.src:null,closest:()=>null};native.push(node);return node;}
 const send=(config,overrides={})=>events.get('message')?.({source:parent,origin:window.location.origin,data:{type:'RIMBA_RENDERER_CONFIG',mode:'public',channel:'a'.repeat(40),config:{templateId:'warm-narrative',sections:{enabled:{}},...config}},...overrides});
 const flush=()=>{const callbacks=[...frames.values()];frames.clear();callbacks.forEach(fn=>fn());};
 return {window,document,events,observers,mutations,images,timers,frames,photo,send,flush};
}

test('customer cover and portraits start loading behind the cover, before their lazy elements exist',()=>{
 const h=harness();h.send({sectionPhotos:{cover:[{src:'/invitations/1/media/3'}]},couple:{bride:{photo:'/invitations/1/media/0'},groom:{photo:'/invitations/1/media/1'}},gallery:[{src:'/invitations/1/media/2'}]});
 assert.deepEqual(h.images.map(image=>image.src),[3,0,1].map(id=>'https://rimba.test/invitations/1/media/'+id));
 assert.ok(h.images.every(image=>image.fetchPriority==='high'&&image.decoding==='async'));
});

test('priming is deduplicated, bounded and never downloads the whole gallery',()=>{
 const h=harness();const config={gallery:Array.from({length:1000},(_,i)=>({src:'/invitations/1/media/'+i})),couple:{bride:{photo:'/invitations/1/media/0'}}};h.send(config);h.send(config);
 assert.equal(h.images.length,1);
});

test('edited photos in an earlier section take priority over a distant gallery fallback',()=>{
 const h=harness();h.send({sections:{order:['cover','couple','lovestory','gallery'],enabled:{}},sectionPhotos:{lovestory:[{src:'/invitations/1/media/1'}]},couple:{bride:{photo:'/invitations/1/media/3'},groom:{photo:'/invitations/1/media/2'}},gallery:[{src:'/invitations/1/media/4'}]});
 assert.deepEqual(h.images.map(image=>image.src),[3,2,1].map(index=>'https://rimba.test/invitations/1/media/'+index));
});

test('untrusted messages and unsafe or cross-origin image sources cannot initiate requests',()=>{
 const h=harness();const config={gallery:[{src:'/invitations/1/media/0'}]};
 for(const overrides of [{origin:'https://evil.test'},{source:{}},{data:{type:'RIMBA_RENDERER_CONFIG',channel:'wrong',mode:'public',config}}])h.send(config,overrides);
 for(const src of ['javascript:alert(1)','data:image/png;base64,AA','https://evil.test/invitations/1/media/0','/admin/notifications/feed','https://u:p@rimba.test/invitations/1/media/0'])h.send({gallery:[{src}]});
 assert.equal(h.images.length,0);
});

test('disabled sections do not preload their customer portraits',()=>{
 const h=harness();h.send({sections:{enabled:{cover:false,couple:false,gallery:false}},sectionPhotos:{cover:[{src:'/invitations/1/media/3'}]},couple:{bride:{photo:'/invitations/1/media/0'}},gallery:[{src:'/invitations/1/media/1'}]});assert.equal(h.images.length,0);
});

test('lookahead starts nearby photos while distant photos retain native lazy loading',()=>{
 const h=harness(),near=h.photo(),far=h.photo('/invitations/1/media/1');h.mutations[0].fn([]);h.flush();
 const observer=h.observers.find(item=>item.targets.has(near));assert.ok(observer.options.rootMargin.includes('100%'));
 observer.fn([{target:near,isIntersecting:true},{target:far,isIntersecting:false}]);
 assert.equal(near.loading,'eager');assert.equal(near.fetchPriority,'high');assert.equal(far.loading,'lazy');
 assert.equal(near.src,'/invitations/1/media/0');
});

test('an updated image source is observed again without overwriting source, crop or motion',()=>{
 const h=harness(),image=h.photo();h.mutations[0].fn([]);h.flush();h.observers[0].fn([{target:image,isIntersecting:true}]);
 image.src='/invitations/1/media/5';image.loading='lazy';h.mutations[0].fn([{type:'attributes',target:image}]);h.flush();
 assert.ok(h.observers.some(observer=>observer.targets.has(image)));assert.equal(image.src,'/invitations/1/media/5');
});

test('missing IntersectionObserver preserves native lazy loading rather than eagerly downloading every image',()=>{
 const h=harness({observer:false}),image=h.photo();h.mutations[0].fn([]);h.flush();assert.equal(image.loading,'lazy');
 h.send({gallery:[{src:image.src}]});assert.equal(h.images.length,1);
});

test('offscreen horizontal gallery containers are not treated as visible reader viewports',()=>{
 const h=harness(),image=h.photo();const strip={parentElement:h.document.documentElement,scrollHeight:200,clientHeight:200};
 image.parentElement=strip;h.window.getComputedStyle=()=>({overflowY:'auto',overflowX:'auto'});
 h.mutations[0].fn([]);h.flush();assert.equal(h.observers[0].options.root,null);
});

test('rapid changes have at most three active priming jobs and failures or timeouts release their slots',()=>{
 const h=harness();for(let index=0;index<30;index++)h.send({gallery:[{src:'/invitations/1/media/'+index}]});
 assert.equal(h.images.length,3);assert.equal(h.timers.size,3);h.images[0].onerror();assert.equal(h.images.length,4);assert.equal(h.timers.size,3);
 [...h.timers.values()][0]();assert.equal(h.images.length,5);assert.equal(h.timers.size,3);
});

test('removing a photo releases its observer instead of retaining the detached image',()=>{
 const h=harness(),image=h.photo();h.mutations[0].fn([]);h.flush();const observer=h.observers[0];
 h.document.documentElement.contains=()=>false;h.document.querySelectorAll=()=>[];h.mutations[0].fn([]);h.flush();assert.equal(observer.targets.has(image),false);
});

test('success decodes a primed image and page exit disconnects observers and timers',async()=>{
 const h=harness();h.send({gallery:[{src:'/invitations/1/media/0'}]});h.images[0].onload();await Promise.resolve();assert.equal(h.images[0].decoded,true);
 h.events.get('pagehide')({persisted:false});assert.ok(h.mutations.every(observer=>observer.disconnected));assert.equal(h.timers.size,0);assert.equal(h.events.has('message'),false);
});
