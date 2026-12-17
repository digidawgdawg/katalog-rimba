import test from 'node:test';
import assert from 'node:assert/strict';
import {mountMasterMotion} from '../resources/invitations/_shared/lib/master-motion.mjs';

function harness({reduced=false,animation=null,templateId='bleuet-jardin-scroll',content=false,gallerySize=0,opening=false,line=false,appearance={},botanical=false,authored=false,frontSource=null,frontBounds=null}={}){
 const timers=[],frames=new Map(),observers=[],mutations=[],events=new Map(),nativeEvents=new Map(),records=[],metrics={rects:new Map(),dialogs:0,scans:0};let serial=0;
 const document={hidden:false,documentElement:{dataset:{rimbaOpening:'closed',rimbaDecorations:'on'}},querySelector:()=>{metrics.dialogs++;return null;},dispatchEvent:event=>events.get(event.type)?.(event),addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
 function element(name,parent=null){
  const e={name,tagName:'IMG',parentElement:parent,ownerDocument:document,dataset:{},attributes:[],
   getBoundingClientRect:()=>{metrics.rects.set(name,(metrics.rects.get(name)??0)+1);return{top:0,bottom:800,width:390,height:800};},getAttribute:()=>null,setAttribute(){},hasAttribute:()=>false,querySelector:()=>null,
   contains(target){for(let node=target;node;node=node.parentElement)if(node===e)return true;return false;},
   focusVisible:true,matches(selector){return selector===':focus-visible'&&this.focusVisible;},
   closest(selector){
    if(botanical&&e===front&&selector==='[data-rs-botanical]')return e;
    for(let node=e;node;node=node.parentElement){
     if(authored&&node===scene&&selector==='[data-motion-authored]')return node;
     if(node.tagName==='BUTTON'&&selector.includes('button')||node.tagName==='A'&&/(?:^|,)a(?:\[href\])?(?:,|$)/.test(selector)||node.tagName==='VIDEO'&&selector.includes('video'))return node;
    }
    return selector.includes('[data-slide-id]')?scene:null;
   },
   getAnimations:()=>records.filter(a=>a.effect.target===e&&a.playState!=='idle'),
   animate(keyframes,options){const a={id:'',keyframes,options,currentTime:0,playState:'running',plays:0,pauses:0,effect:{target:e,getTiming:()=>({iterations:options.iterations??1}),updateTiming(value){Object.assign(options,value);}},pause(){this.playState='paused';this.pauses++;},play(){this.playState='running';this.plays++;},cancel(){this.playState='idle';}};records.push(a);return a;},
  };return e;
 }
 const root=element('root'),pane=element('pane',root),scene=element('scene',pane),back=element('back',scene),front=element('front',scene);
 const heading=element('heading',scene),link=element('link',scene),video=element('video',scene),button=element('button',scene);
 const trace=element('trace',scene),art=element('line-art',scene);
 trace.tagName='path';trace.hasAttribute=name=>name==='data-motion-draw-trace';trace.ownerSVGElement=art;
 if(frontSource)front.getAttribute=name=>name==='src'?frontSource:null;
 if(frontBounds)front.getBoundingClientRect=()=>frontBounds;
 heading.tagName='H1';heading.textContent='Alya & Raka';link.tagName='A';link.textContent='Lihat lokasi';video.tagName='VIDEO';video.controls=true;
 button.tagName='BUTTON';button.textContent='Kirim ucapan';const buttonClosest=button.closest;button.closest=selector=>selector==='form'?{tagName:'FORM'}:buttonClosest(selector);
 let scroll=0;
 const gallery=Array.from({length:gallerySize},(_,i)=>{const item=element('gallery-'+i,scene);item.getBoundingClientRect=()=>({top:i*120-scroll,bottom:i*120+110-scroll,width:110,height:110});return item;});
 pane.hasAttribute=name=>name==='data-scroll-reader';
 root.querySelectorAll=selector=>{if(selector.startsWith('img'))metrics.scans++;return selector==='[data-slide-id],section'?[scene]:selector.startsWith('img')?[...(content?[front,heading,link,video,back,...(selector.includes('button')?[button]:[])]:[front,back]),...gallery,...(line&&selector.includes('data-motion-draw-trace')?[trace]:[])]:[];};
 root.contains=e=>[root,pane,scene,back,front,heading,link,video,button,trace,art,...gallery].includes(e);
 root.getAnimations=()=>records.filter(a=>a.playState!=='idle');root.addEventListener=(name,fn)=>nativeEvents.set(name,fn);root.removeEventListener=name=>nativeEvents.delete(name);
 const media={matches:reduced,addEventListener(){},removeEventListener(){}};
 const style=e=>({0:'--xx-type-time',length:1,zIndex:e===front?'3':e===back?'0':'auto',transform:'none',opacity:'1',isolation:'auto',overflowY:e===pane?'auto':'visible',translate:'none',scale:'none',rotate:'none',clipPath:'none',objectFit:'cover',animationPlayState:'running',getPropertyValue:name=>name==='--xx-type-time'?'2600ms':'',...(e===front?appearance:{})});
 const host={document,CustomEvent:class{constructor(type,options={}){this.type=type;this.detail=options.detail;}},matchMedia:()=>media,getComputedStyle:style,requestAnimationFrame:fn=>{const id=++serial;frames.set(id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id),setTimeout:fn=>{timers.push(fn);return timers.length;},clearTimeout(){},
  IntersectionObserver:class{constructor(callback,options){this.callback=callback;this.options=options;this.targets=new Set();observers.push(this);}observe(e){this.targets.add(e);}unobserve(e){this.targets.delete(e);}disconnect(){this.disconnected=true;}},
  MutationObserver:class{constructor(callback){this.callback=callback;mutations.push(this);}observe(){}disconnect(){this.disconnected=true;}},
 };
 const policy={animation},idle=back.animate([{rotate:'-1deg'},{rotate:'1deg'}],{duration:9000,iterations:Infinity});idle.currentTime=321;
 const controller=mountMasterMotion(root,{templateId,readPolicy:()=>policy,opening},host);
 const flush=()=>{for(const fn of [...frames.values()])fn();frames.clear();};
 return{timers,root,scene,back,front,heading,link,video,button,trace,gallery,idle,controller,document,events,nativeEvents,records,observers,mutations,policy,metrics,flush,
  enter(visible=true){observers[0].callback([{target:scene,isIntersecting:visible}]);flush();},
  open(){document.documentElement.dataset.rimbaOpening='open';mutations[1].callback([]);flush();},
  scrollTo(value){scroll=value;nativeEvents.get('scroll')();flush();},
 };
}
test('Roseraie bounds the complete entrance queue even with many visible assets',()=>{
 const h=harness({templateId:'roseraie-scroll',content:true,gallerySize:50});h.enter();h.open();
 const entries=h.records.filter(animation=>animation.id==='rimba-master-enter');
 assert.ok(entries.length>8);
 for(const entry of entries){
  assert.ok(entry.options.duration<=1600);
  assert.ok(entry.options.delay<=480);
 }
 h.controller.destroy();
});

test('Roseraie flowers arrive as whole stems while other artwork rises softly, never through a cutting mask',()=>{
 for(const templateId of ['roseraie-scroll','sage-amour-scroll']){
  const h=harness({templateId,botanical:true});h.enter();h.open();
  const entry=h.records.find(a=>a.id==='rimba-master-enter'&&a.effect.target===h.front);
  if(templateId==='roseraie-scroll'){
   assert.ok(entry.keyframes.every(frame=>!('clipPath' in frame)));
   assert.equal(entry.keyframes[0].scale,'.975');
   assert.ok(entry.keyframes.every(frame=>!('transform' in frame)));
   assert.ok(entry.keyframes.every(frame=>!('translate' in frame)));
  }else{
   assert.ok(entry.keyframes.every(frame=>!('clipPath' in frame)));
   assert.deepEqual(entry.keyframes,[{opacity:0,scale:'.985'},{opacity:1,scale:'1'}],'elegant artwork settles in place');
  }
  h.controller.destroy();
 }
});

test('invalid template identifiers return without reading or mutating the DOM',()=>{
 const forbidden=new Proxy({},{get(){throw Error('Excluded DOM was accessed');}});
 for(const templateId of ['', '../invalid']){const controller=mountMasterMotion(forbidden,{templateId},forbidden);controller.update();controller.destroy();}
});

test('performance: a thousand offscreen photos do not allocate a thousand animation clocks',t=>{
 const h=harness({gallerySize:1000});
 const initial=h.records.filter(a=>a.id==='rimba-master-enter').length;
 h.enter();h.open();
 const visible=h.records.filter(a=>a.id==='rimba-master-enter').length;
 t.diagnostic(JSON.stringify({initialEntranceClocks:initial,entranceClocksAfterOpening:visible}));
 assert.equal(initial,0);assert.ok(visible<=10);assert.equal(h.gallery[900].dataset.masterEntrance,'pending');
 h.scrollTo(108000);assert.equal(h.gallery[900].dataset.masterEntrance,'shown');h.controller.destroy();
});

test('performance: each scroll frame measures the reader and shared ornament bounds once',t=>{
 const h=harness({gallerySize:1000});h.enter();h.open();h.metrics.rects.clear();h.metrics.dialogs=0;
 h.scrollTo(0);
 t.diagnostic(JSON.stringify({viewportReads:h.metrics.rects.get('pane'),backAssetReads:h.metrics.rects.get('back'),dialogQueries:h.metrics.dialogs}));
 assert.equal(h.metrics.rects.get('pane'),1);assert.equal(h.metrics.rects.get('back'),1);assert.equal(h.metrics.dialogs,1);h.controller.destroy();
});

test('full motion lifts copy, artwork, controls and video softly and keeps drawn ink',()=>{
 const h=harness({content:true,line:true});h.enter();h.open();
 const entrance=element=>h.records.find(a=>a.id==='rimba-master-enter'&&a.effect.target===element);
 assert.deepEqual(entrance(h.heading).keyframes,[{opacity:0,translate:'0 12px',filter:'blur(3px)'},{opacity:1,translate:'0 0',filter:'blur(0px)'}]);
 for(const element of [h.back,h.front])assert.deepEqual(entrance(element).keyframes,[{opacity:0,translate:'0 8px',scale:'.96'},{opacity:1,translate:'0 0',scale:'1'}]);
 assert.deepEqual(entrance(h.video).keyframes,[{opacity:0,translate:'0 10px',scale:'.985'},{opacity:1,translate:'0 0',scale:'1'}]);
 for(const element of [h.link,h.button])assert.deepEqual(entrance(element).keyframes,[{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}]);
 for(const element of [h.heading,h.back,h.front,h.video,h.link,h.button]){
  assert.ok(entrance(element).keyframes.every(frame=>!('clipPath' in frame)),'no mask cuts letters or artwork mid-entrance');
  assert.ok(entrance(element).options.duration>=600&&entrance(element).options.duration<=1600);
 }
 assert.deepEqual(entrance(h.trace).keyframes,[{strokeDashoffset:'1'},{strokeDashoffset:'0'}]);h.controller.destroy();
});

test('an authored scene retains its own entrance without receiving a second hidden queue',()=>{
 const h=harness({content:true,authored:true});h.enter();h.open();
 assert.equal(h.records.some(animation=>animation.id==='rimba-master-enter'),false);
 for(const element of [h.heading,h.front,h.back])assert.equal(element.dataset.masterEntrance,undefined);
 assert.equal(h.idle.playState,'running','authored ambient motion still follows visibility');
 h.controller.destroy();
});

test('authored masks keep a gentle scale entrance without overwriting theme transforms',()=>{
 const h=harness({appearance:{clipPath:'ellipse(45% 48%)',transform:'matrix(-1,0,0,1,0,0)'}});h.enter();h.open();
 const entry=h.records.find(a=>a.id==='rimba-master-enter'&&a.effect.target===h.front);
 assert.deepEqual(entry.keyframes,[{opacity:0,translate:'0 8px',scale:'.96'},{opacity:1,translate:'0 0',scale:'1'}]);
 assert.ok(entry.keyframes.every(frame=>!('transform' in frame)&&!('clipPath' in frame)));h.controller.destroy();
});

test('allocation stays deferred but every photo receives its full entrance when scrolled into view',()=>{
 const h=harness({gallerySize:1000});h.enter();h.open();
 for(let index=0;index<1000;index+=7){
  h.scrollTo(index*120);
  for(const entry of h.records.filter(a=>a.id==='rimba-master-enter'&&a.playState!=='idle'))entry.onfinish();
 }
 assert.ok(h.gallery.every(photo=>photo.dataset.masterEntrance==='complete'));
 const photos=h.records.filter(a=>a.id==='rimba-master-enter'&&h.gallery.includes(a.effect.target));
 assert.equal(photos.length,1000);
 assert.ok(photos.every(entry=>!('clipPath' in entry.keyframes[0])&&entry.options.duration<=1600));h.controller.destroy();
});

test('performance: rapid DOM updates share one scheduled refresh',()=>{
 const h=harness();h.metrics.scans=0;
 h.mutations[0].callback([]);h.mutations[0].callback([]);h.mutations[0].callback([]);
 assert.equal(h.metrics.scans,0);h.flush();assert.equal(h.metrics.scans,1);h.controller.destroy();
});

test('performance: a direct policy update consumes an already queued DOM refresh',()=>{
 const h=harness();h.metrics.scans=0;h.mutations[0].callback([]);
 h.controller.update();assert.equal(h.metrics.scans,1);
 h.flush();assert.equal(h.metrics.scans,1);h.controller.destroy();
});

test('ornamental ink draws its path without a whole-art fade and resumes without restarting',()=>{
 const h=harness({line:true});h.enter();h.open();
 const drawing=h.records.find(a=>a.effect.target===h.trace&&a.id==='rimba-master-enter');
 assert.deepEqual(drawing.keyframes,[{strokeDashoffset:'1'},{strokeDashoffset:'0'}]);
 const ornament=h.records.find(a=>a.effect.target===h.front&&a.id==='rimba-master-enter');
 assert.ok(drawing.options.duration<=1400&&ornament.options.duration<=1600);
 assert.equal(drawing.options.easing,'linear','rundown dots are timed against a constant ink pace');
 assert.equal(Number(h.trace.dataset.masterDelay),drawing.options.delay);
 assert.equal(h.trace.dataset.masterPlayback,'running');drawing.currentTime=1200;
 h.enter(false);assert.equal(drawing.playState,'paused');
 assert.equal(h.trace.dataset.masterPlayback,'paused');
 h.enter();assert.equal(drawing.playState,'running');assert.equal(drawing.currentTime,1200);
 assert.equal(h.trace.dataset.masterPlayback,'running');
 drawing.onfinish();h.enter(false);h.enter();
 assert.equal(h.trace.dataset.masterEntrance,'complete');
 assert.equal(h.records.filter(a=>a.effect.target===h.trace).length,1);
 h.controller.destroy();
 const reduced=harness({line:true,animation:false});
 assert.equal(reduced.trace.dataset.masterEntrance,'complete');
 assert.ok(!reduced.records.some(a=>a.effect.target===reduced.trace));reduced.controller.destroy();
});
test('a scene waits for the opening tap, starts assets back to front and settles entrances that leave the screen',()=>{
 const h=harness();h.enter();assert.equal(h.back.dataset.masterEntrance,'pending');assert.equal(h.root.dataset.masterMotion,'paused');
 h.open();assert.equal(h.back.dataset.masterEntrance,'shown');assert.equal(h.front.dataset.masterEntrance,'shown');
 const entrance=h.records.filter(a=>a.id==='rimba-master-enter');assert.equal(entrance.length,2);
 const back=entrance.find(a=>a.effect.target===h.back),front=entrance.find(a=>a.effect.target===h.front);
 assert.equal(back.options.duration,1300);assert.equal(back.options.delay,0);assert.equal(front.options.delay,70);
 assert.ok(entrance.every(a=>!a.keyframes[0].scale||Number(a.keyframes[0].scale)<=1),'Full-width artwork never grows beyond the reader during its entrance');
 assert.ok(entrance.every(a=>!('transform' in a.keyframes[0])),'The theme retains ownership of anchor flips and camera transforms');
 assert.equal(back.keyframes[0].opacity,0,'A pending asset must be concealed until its own turn');
 h.enter(false);assert.equal(back.playState,'idle');assert.equal(h.back.dataset.masterEntrance,'complete','no half-revealed asset waits off screen');
 h.enter();assert.equal(h.records.filter(a=>a.id==='rimba-master-enter').length,2,'returning never replays');h.controller.destroy();
});

test('text, links and foreground videos join the same ordered asset sequence',()=>{
 for(const templateId of ['bleuet-jardin-scroll','warm-narrative','jardin-reverie-scroll']){
  const h=harness({templateId,content:true});h.enter();h.open();
  for(const element of [h.back,h.heading,h.link,h.video,h.front,h.button])assert.equal(element.dataset.masterEntrance,'shown',templateId+': '+element.name);
  const entries=h.records.filter(a=>a.id==='rimba-master-enter');
  assert.equal(entries.length,6);assert.equal(new Set(entries.map(a=>a.options.delay)).size,6);
  h.nativeEvents.get('focusin')({target:h.link});
  assert.equal(h.link.dataset.masterEntrance,'complete');
  h.controller.destroy();
 }
});

test('a hidden tab pauses finite appearances without losing their elapsed time',()=>{
 const h=harness();h.enter();h.open();const entry=h.records.find(a=>a.id==='rimba-master-enter');entry.currentTime=980;
 h.document.hidden=true;h.events.get('visibilitychange')();h.flush();assert.equal(entry.playState,'paused');
 h.document.hidden=false;h.events.get('visibilitychange')();h.flush();assert.equal(entry.playState,'running');assert.equal(entry.currentTime,980);
 h.controller.destroy();
});

test('an unlimited gallery starts only visible assets and the next visible batch has no twenty-second queue',()=>{
 const h=harness({gallerySize:100});h.enter();h.open();
 assert.equal(h.gallery[0].dataset.masterEntrance,'shown');assert.equal(h.gallery[90].dataset.masterEntrance,'pending');
 h.scrollTo(10800);assert.equal(h.gallery[90].dataset.masterEntrance,'shown');
 const late=h.records.find(a=>a.id==='rimba-master-enter'&&a.effect.target===h.gallery[90]);
 assert.ok(late.options.delay<=480);assert.equal(h.gallery[0].dataset.masterEntrance,'complete');
 h.controller.destroy();
});

test('focusing a gallery control also reveals its child photo immediately',()=>{
 const h=harness();h.enter();h.open();
 h.button.contains=element=>element===h.front||element===h.button;
 h.nativeEvents.get('focusin')({target:h.button});
 assert.equal(h.front.dataset.masterEntrance,'complete');h.controller.destroy();
});

test('touching the section, reader background or text never skips entrances or future gallery batches',()=>{
 for(const target of ['scene','root','heading']){
  const h=harness({content:true,gallerySize:100});h.enter();h.open();
  const entrance=h.records.find(a=>a.effect.target===h.back&&a.id==='rimba-master-enter');entrance.currentTime=630;
  h.nativeEvents.get('pointerdown')?.({target:h[target],pointerType:'touch'});
  h.nativeEvents.get('pointercancel')?.({target:h[target],pointerType:'touch'});
  h.nativeEvents.get('click')?.({target:h[target]});
  assert.equal(h.back.dataset.masterEntrance,'shown',target);
  assert.equal(h.heading.dataset.masterEntrance,'shown',target+': heading');
  assert.equal(entrance.currentTime,630);assert.equal(entrance.playState,'running');
  assert.equal(h.gallery[90].dataset.masterEntrance,'pending');
  h.scrollTo(10800);assert.equal(h.gallery[90].dataset.masterEntrance,'shown');h.controller.destroy();
 }
});

test('touch focus and a swipe starting on a real button leave the entrance clock intact',()=>{
 const h=harness({content:true});h.enter();h.open();h.button.focusVisible=false;
 h.nativeEvents.get('pointerdown')?.({target:h.button,pointerType:'touch'});
 h.nativeEvents.get('focusin')({target:h.button});
 h.nativeEvents.get('pointercancel')?.({target:h.button,pointerType:'touch'});
 assert.equal(h.button.dataset.masterEntrance,'shown');
 assert.equal(h.back.dataset.masterEntrance,'shown');h.controller.destroy();
});

test('only an activated control or keyboard focus reveals that control and its contents',()=>{
 const h=harness({content:true});h.enter();h.open();
 h.nativeEvents.get('focusin')({target:h.scene});
 assert.equal(h.back.dataset.masterEntrance,'shown');
 h.nativeEvents.get('click')?.({target:h.button,defaultPrevented:true});
 assert.equal(h.button.dataset.masterEntrance,'shown');
 const icon={parentElement:h.button,closest:selector=>h.button.closest(selector)};
 h.nativeEvents.get('click')?.({target:icon,defaultPrevented:false});
 assert.equal(h.button.dataset.masterEntrance,'complete');
 assert.equal(h.back.dataset.masterEntrance,'shown');assert.equal(h.heading.dataset.masterEntrance,'shown');
 h.nativeEvents.get('focusin')({target:h.link});assert.equal(h.link.dataset.masterEntrance,'complete');
 h.controller.destroy();assert.equal(h.nativeEvents.size,0);
});

test('native cover assets can enter before the reader opens and stop during the outgoing gate',()=>{
 const h=harness({opening:true});h.enter();assert.equal(h.back.dataset.masterEntrance,'shown');
 h.root.dataset.state='leaving';h.controller.update();assert.equal(h.records.find(a=>a.id==='rimba-master-enter').playState,'paused');
 h.controller.destroy();
});

test('playing a foreground film exposes the player immediately while decorative entrances pause',()=>{
 const h=harness({content:true});h.enter();h.open();
 h.events.get('invitation-video-play')();h.flush();
 assert.equal(h.video.dataset.masterEntrance,'complete');
 assert.equal(h.records.find(a=>a.effect.target===h.back&&a.id==='rimba-master-enter').playState,'paused');
 h.controller.destroy();
});
test('ambient pause preserves time through viewport, video and visibility changes; revisiting creates no new entrance',()=>{
 const h=harness();h.enter();h.open();assert.equal(h.idle.playState,'running');h.enter(false);assert.equal(h.idle.playState,'paused');assert.equal(h.idle.currentTime,321);
 h.enter();assert.equal(h.idle.playState,'running');assert.equal(h.idle.currentTime,321);
 h.events.get('invitation-video-play')();h.flush();assert.equal(h.idle.playState,'paused');
 h.events.get('invitation-video-stop')();h.flush();assert.equal(h.idle.playState,'running');
 h.document.hidden=true;h.events.get('visibilitychange')();h.flush();assert.equal(h.idle.playState,'paused');
 h.document.hidden=false;h.events.get('visibilitychange')();h.flush();assert.equal(h.records.filter(a=>a.id==='rimba-master-enter').length,2);
 h.controller.destroy();assert.equal(h.events.size,0);assert.ok(h.observers.every(o=>o.disconnected));
});
test('disabled motion exposes assets immediately and enabling later never replays their entrance',()=>{
 const h=harness({animation:false});assert.equal(h.root.dataset.masterReduced,'true');assert.equal(h.back.dataset.masterEntrance,'complete');
 h.policy.animation=true;h.open();h.enter();h.controller.update();assert.equal(h.records.filter(a=>a.id==='rimba-master-enter').length,0);h.controller.destroy();
});

test('a deliberate full-motion cover choice overrides the device while an explicit disabled setting still wins',()=>{
 const h=harness({reduced:true});h.enter();h.open();assert.equal(h.root.dataset.masterReduced,'true');
 h.document.documentElement.dataset.rimbaMotion='full';h.controller.update();assert.equal(h.root.dataset.masterReduced,'false');
 h.policy.animation=false;h.controller.update();assert.equal(h.root.dataset.masterReduced,'true');h.controller.destroy();
});

test('background music never masquerades as foreground video or pauses scene motion',()=>{
 const h=harness();h.enter();h.open();
 h.nativeEvents.get('play')({target:{tagName:'AUDIO'}});h.flush();assert.equal(h.root.dataset.masterMotion,'running');
 h.nativeEvents.get('play')({target:{tagName:'VIDEO',muted:true,loop:true,controls:false}});h.flush();assert.equal(h.root.dataset.masterMotion,'running');
 h.nativeEvents.get('play')({target:{tagName:'VIDEO'}});h.flush();assert.equal(h.root.dataset.masterMotion,'paused');
 h.nativeEvents.get('pause')({target:{tagName:'AUDIO'}});h.flush();assert.equal(h.root.dataset.masterMotion,'paused');
 h.nativeEvents.get('pause')({target:{tagName:'VIDEO',muted:true,loop:true,controls:false}});h.flush();assert.equal(h.root.dataset.masterMotion,'paused');
 h.nativeEvents.get('ended')({target:{tagName:'VIDEO'}});h.flush();assert.equal(h.root.dataset.masterMotion,'running');h.controller.destroy();
});

test('a block the template reveals itself receives no second entrance from the shared engine',()=>{
 for(const [name,value] of [['data-sg-state','pending'],['data-ml-reveal-state','shown'],['data-garden-state','entered']]){
  const h=harness({content:true});h.scene.attributes=[{name,value}];h.enter();h.open();
  assert.equal(h.records.some(a=>a.id==='rimba-master-enter'),false,name);
  assert.ok([h.heading,h.back,h.front].every(element=>element.dataset.masterEntrance==='complete'),name+' exposes its copy to the theme');
  h.controller.destroy();
 }
 const shared=harness({content:true});shared.scene.attributes=[{name:'data-warm-state',value:'pending'},{name:'data-motion-state',value:'running'}];shared.enter();shared.open();
 assert.equal(shared.heading.dataset.masterEntrance,'shown','Warm Narrative hands its reveal to the shared engine');shared.controller.destroy();
 const framer=harness();framer.front.style={opacity:'0'};framer.enter();framer.open();
 assert.equal(framer.front.dataset.masterEntrance,'complete','inline motion styles keep their own entrance');
 assert.equal(framer.back.dataset.masterEntrance,'shown');framer.controller.destroy();
});

test('an image that is still loading waits for its pixels before its entrance starts',()=>{
 const h=harness(),listeners=new Map();
 h.front.complete=false;h.front.addEventListener=(name,fn)=>listeners.set(name,fn);h.front.removeEventListener=name=>listeners.delete(name);
 h.enter();h.open();
 assert.equal(h.back.dataset.masterEntrance,'shown');assert.equal(h.front.dataset.masterEntrance,'pending');
 assert.ok(!h.records.some(a=>a.id==='rimba-master-enter'&&a.effect.target===h.front));
 listeners.get('load')();h.flush();
 const entry=h.records.find(a=>a.id==='rimba-master-enter'&&a.effect.target===h.front);
 assert.equal(h.front.dataset.masterEntrance,'shown');assert.equal(entry.options.delay,0,'a late image starts at once instead of joining the old queue');
 assert.equal(listeners.size,0);h.controller.destroy();
});

test('each category moves in its own character',()=>{
 const entrance=(h,element)=>h.records.find(a=>a.id==='rimba-master-enter'&&a.effect.target===element);
 const floral=harness({templateId:'pavilion-romance',frontSource:'/images/rose-stem.webp'});floral.enter();floral.open();
 assert.deepEqual(entrance(floral,floral.front).keyframes,[{opacity:0,translate:'0 6px',scale:'.92',rotate:'-3deg',transformOrigin:'50% 100%'},{opacity:1,translate:'0 0',scale:'1',rotate:'0deg',transformOrigin:'50% 100%'}],'flowers unfurl from their stem');
 floral.controller.destroy();
 const adat=harness({templateId:'dayak',frontBounds:{top:0,bottom:40,width:320,height:40}});adat.enter();adat.open();
 assert.deepEqual(entrance(adat,adat.front).keyframes,[{opacity:0,clipPath:'inset(0 50% 0 50%)'},{opacity:1,clipPath:'inset(0 0% 0 0%)'}],'a wide motif opens from its centre');
 assert.deepEqual(entrance(adat,adat.back).keyframes,[{opacity:0,translate:'0 6px',scale:'.97'},{opacity:1,translate:'0 0',scale:'1'}]);
 adat.controller.destroy();
 const minimal=harness({templateId:'noir-vow',content:true});minimal.enter();minimal.open();
 assert.deepEqual(entrance(minimal,minimal.heading).keyframes,[{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],'minimalist copy has no blur');
 assert.deepEqual(entrance(minimal,minimal.back).keyframes,[{opacity:0},{opacity:1}]);
 assert.ok(entrance(minimal,minimal.heading).options.duration<entrance(adat,adat.back).options.duration);
 minimal.controller.destroy();
 const elegant=harness({templateId:'sage-amour-scroll',content:true});elegant.enter();elegant.open();
 assert.deepEqual(entrance(elegant,elegant.heading).keyframes[0],{opacity:0,translate:'0 8px',filter:'blur(5px)'});elegant.controller.destroy();
});

test('a template block reveal keeps its choreography but plays within the category tempo',()=>{
 const h=harness({templateId:'melayu'});h.enter();h.open();
 const rates=new Map();
 const reveal=(name,attributes,duration,delay=0)=>{const target={name,tagName:'DIV',attributes,parentElement:h.scene,closest:()=>null};const animation={id:'',playState:'running',playbackRate:1,effect:{target,getTiming:()=>({iterations:1,duration,delay})},updatePlaybackRate(rate){rates.set(name,rate);}};h.records.push(animation);return target;};
 const heading=reveal('heading',[{name:'data-ml-reveal-state',value:'shown'}],3400,200);
 reveal('quick',[{name:'data-reveal',value:'shown'}],900);
 reveal('rundown',[{name:'data-bv-rundown',value:'drawing'},{name:'data-reveal',value:'shown'}],3000);
 reveal('free',[],3000);
 const contains=h.root.contains;h.root.contains=element=>['heading','quick','rundown','free'].includes(element?.name)||contains(element);
 h.scrollTo(0);
 assert.equal(rates.get('heading'),3600/1500,'adat reveals fit in 1.5s, delay included');
 assert.ok(!rates.has('quick'),'short reveals keep their tempo');
 assert.ok(!rates.has('rundown'),'rundown ink follows the shared line clock');
 assert.ok(!rates.has('free'),'motion outside a reveal (ambient, dialogs) is untouched');
 h.scrollTo(0);assert.equal(rates.size,1,'each animation is governed once');
 assert.ok(heading);h.controller.destroy();
});

test('a photo still loading after the wait enters on a quiet tint and develops when its pixels arrive',()=>{
 const h=harness(),listeners=new Map();
 h.front.complete=false;h.front.addEventListener=(name,fn)=>listeners.set(name,fn);h.front.removeEventListener=name=>listeners.delete(name);
 h.enter();h.open();assert.equal(h.front.dataset.masterEntrance,'pending');
 h.timers.at(-1)();h.flush();
 assert.equal(h.front.dataset.masterEntrance,'shown','the entrance no longer waits for a slow network');
 assert.equal(h.front.dataset.masterLoading,'true');
 listeners.get('load')({type:'load'});
 assert.equal(h.front.dataset.masterLoading,undefined);assert.equal(listeners.size,0);
 h.controller.destroy();
});

test('one block reveal shares one tempo, and a block that draws ink keeps its authored pace',()=>{
 const h=harness({templateId:'sage-amour-scroll'});h.enter();h.open();
 const rates=new Map(),animation=(name,target,duration,delay=0,keyframes=[{opacity:0},{opacity:1}])=>{const item={id:'',playState:'running',playbackRate:1,effect:{target,getTiming:()=>({iterations:1,duration,delay}),getKeyframes:()=>keyframes},updatePlaybackRate(rate){rates.set(name,rate);}};h.records.push(item);return item;};
 const block=(name,attributes)=>{const node={name,tagName:'DIV',attributes,parentElement:h.scene,closest:()=>null,animations:[]};node.getAnimations=()=>node.animations;return node;};
 const timeline=block('timeline',[{name:'data-sr-state',value:'shown'}]),dot={name:'dot',tagName:'SPAN',attributes:[],parentElement:timeline,closest:()=>null};
 timeline.animations=[animation('line',timeline,2600),animation('dot',dot,360,2000)];
 const ink=block('ink',[{name:'data-sr-state',value:'shown'}]);
 ink.animations=[animation('stroke',ink,3600,0,[{strokeDashoffset:'1'},{strokeDashoffset:'0'}]),animation('stroke-dot',ink,360,3000)];
 const contains=h.root.contains;h.root.contains=element=>['timeline','dot','ink'].includes(element?.name)||contains(element);
 h.scrollTo(0);
 assert.equal(rates.get('line'),2600/1300);assert.equal(rates.get('dot'),2600/1300,'dots keep their place on the line');
 assert.ok(!rates.has('stroke')&&!rates.has('stroke-dot'),'drawn ink keeps its own pace');
 h.controller.destroy();
});
