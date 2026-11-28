import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const runtime=createRequire(path.resolve('resources/js/build/package.json'));
const ts=runtime('typescript');
const file=path.resolve('resources/invitations/themes/adat/melayu/src/lib/motion-controller.ts');
const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;

function harness({level='full',rich=true,opened=true,observer=true,mutation=true,size=true}={}){
  const listeners=new Map(),frames=new Map(),observers=[],mutations=[],resizes=[];let sequence=0,modal=false;
  function emitter(){const events=new Map();return {events,addEventListener:(type,fn)=>events.set(type,fn),removeEventListener:(type,fn)=>{if(events.get(type)===fn)events.delete(type);},emit:(type,event={})=>events.get(type)?.(event)};}
  function node(rect,parent=null){const attrs=new Map(),styles=new Map(),events=emitter();return {rect,parent,dataset:{},style:{setProperty:(key,value)=>styles.set(key,value),removeProperty:key=>styles.delete(key),getPropertyValue:key=>styles.get(key)??'',styles},...events,getBoundingClientRect(){return this.rect;},getAttribute:key=>attrs.get(key)??null,hasAttribute:key=>attrs.has(key),setAttribute(key,value){attrs.set(key,value);if(key.startsWith('data-'))this.dataset[key.slice(5).replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())]=value;},removeAttribute(key){attrs.delete(key);if(key.startsWith('data-'))delete this.dataset[key.slice(5).replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())];},matches:()=>false,closest(selector){return selector==='.master-slide'?(this.section??this.parent?.section??this.parent):selector==='[data-ml-reveal]'?this:null;},querySelectorAll:()=>[]};}
  const pane=node({top:0,bottom:size?800:0,left:0,right:size?400:0,width:size?400:0,height:size?800:0});
  const first=node({top:0,bottom:700,left:0,right:400,width:400,height:700}),second=node({top:1000,bottom:1800,left:0,right:400,width:400,height:800});first.section=first;second.section=second;
  const heading=node({top:240,bottom:290,left:40,right:360,width:320,height:50},first),next=node({top:1100,bottom:1150,left:40,right:360,width:320,height:50},second);
  const canopy=node({top:0,bottom:180,left:0,right:250,width:250,height:180},first);
  heading.setAttribute('data-ml-reveal','heading');next.setAttribute('data-ml-reveal','heading');canopy.setAttribute('data-ml-reveal','canopy');
  const layer=node({top:0,bottom:180,left:0,right:250,width:250,height:180},first);layer.setAttribute('data-ml-depth','canopy');
  first.querySelectorAll=()=>[layer];const targets=[heading,next,canopy],sections=[first,second],layers=[layer];
  const shell=node(pane.rect);shell.contains=target=>target.scope===shell;shell.querySelector=selector=>selector==='[data-scroll-reader]'?pane:selector==='dialog[open]'&&modal?{}:null;
  shell.querySelectorAll=selector=>selector==='.master-slide'?sections:selector==='[data-ml-reveal]'?targets:selector==='[data-ml-depth]'?layers:[];
  const html={dataset:{rimbaOpening:opened?'open':'closed',rimbaAmbient:'off'}};
  const document={hidden:false,documentElement:html,...emitter()};const window=emitter();
  class IO{constructor(callback,options){this.callback=callback;this.options=options;this.observed=new Set();this.disconnected=false;observers.push(this);}observe(target){this.observed.add(target);}unobserve(target){this.observed.delete(target);}disconnect(){this.disconnected=true;this.observed.clear();}emit(entries){this.callback(entries.map(([target,isIntersecting])=>({target,isIntersecting})));}}
  class MO{constructor(callback){this.callback=callback;mutations.push(this);}observe(target,options){this.target=target;this.options=options;}disconnect(){this.disconnected=true;}}
  class RO{constructor(callback){this.callback=callback;resizes.push(this);}observe(){}disconnect(){this.disconnected=true;}}
  const module={exports:{}};
  vm.runInNewContext(code,{module,exports:module.exports,document,window,IntersectionObserver:observer?IO:undefined,MutationObserver:mutation?MO:undefined,ResizeObserver:RO,requestAnimationFrame:fn=>{const id=++sequence;frames.set(id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id)});
  const cleanup=module.exports.installMelayuMotion(shell,{level,rich});
  const flush=()=>{const current=[...frames.entries()];frames.clear();current.forEach(([,fn])=>fn());};
  const mutate=target=>mutations.filter(m=>m.target===target&&!m.disconnected).forEach(m=>m.callback([]));
  return{shell,pane,first,second,heading,next,canopy,layer,targets,sections,document,window,html,frames,observers,mutations,resizes,cleanup,flush,mutate,setModal:value=>{modal=value;mutate(shell);},policy:module.exports.motionLevel};
}

test('motion policy honors the device by default and requires an explicit full preview choice',()=>{
  const app=harness({level:'off'}),policy=app.policy;
  assert.equal(policy('catalog',true,true,null),'reduced');assert.equal(policy('catalog',true,true,'full'),'full');
  assert.equal(policy('catalog',true,false,'reduced'),'reduced');assert.equal(policy('private',true,false,'full'),'full');assert.equal(policy('private',true,true,null),'reduced');assert.equal(policy('private',false,false,null),'off');assert.equal(policy('public',false,false,'full'),'off');app.cleanup();
  assert.equal(policy('public',true,true,'full'),'reduced');
});

test('cover timing cannot consume entrances; opening after the original click reveals visible independent leaves',()=>{
  const app=harness({opened:false});assert.equal(app.heading.getAttribute('data-ml-reveal-state'),null);assert.equal(app.shell.dataset.mlAmbient,'paused');
  app.document.emit('invitation-open');assert.equal(app.heading.getAttribute('data-ml-reveal-state'),null);
  app.html.dataset.rimbaOpening='open';app.mutate(app.html);assert.equal(app.heading.getAttribute('data-ml-reveal-state'),'pending');
  app.flush();assert.equal(app.heading.getAttribute('data-ml-reveal-state'),'shown');assert.equal(app.next.getAttribute('data-ml-reveal-state'),'pending');assert.equal(app.shell.dataset.mlAmbient,'running');
  assert.equal(app.html.dataset.rimbaAmbient,'off','local catalog consent does not rewrite the shared parent preference');app.cleanup();
});

test('stale intersection callbacks never complete an offscreen or section-clipped ornament',()=>{
  const app=harness();app.flush();const leaf=app.observers.find(o=>o.observed.has(app.next));leaf.emit([[app.next,true]]);assert.equal(app.next.getAttribute('data-ml-reveal-state'),'pending');
  app.canopy.setAttribute('data-ml-reveal-state','pending');
  const later=app.next;later.section=app.second;later.rect={top:100,bottom:200,left:0,right:100,width:100,height:100};leaf.emit([[later,true]]);assert.equal(later.getAttribute('data-ml-reveal-state'),'pending','section clipping wins over a decorative rectangle overlapping the reader');
  app.second.rect={...app.second.rect,top:0,bottom:800};leaf.emit([[later,true]]);assert.equal(later.getAttribute('data-ml-reveal-state'),'shown');app.cleanup();
});

test('hidden-tab callbacks stay pending and the visibility recheck finishes them without requiring more scrolling',()=>{
  const app=harness();app.flush();app.document.hidden=true;app.document.emit('visibilitychange');app.second.rect={...app.second.rect,top:0,bottom:800};app.next.rect={...app.next.rect,top:200,bottom:250};
  const leaf=app.observers.find(o=>o.observed.has(app.next));leaf.emit([[app.next,true]]);assert.equal(app.next.getAttribute('data-ml-reveal-state'),'pending');assert.equal(app.shell.dataset.mlAmbient,'paused');
  app.document.hidden=false;app.document.emit('visibilitychange');app.flush();assert.equal(app.next.getAttribute('data-ml-reveal-state'),'shown');app.cleanup();
});

test('motion keyframes animate only compositor properties and keep reduced motion opacity-only',()=>{
  const postcss=runtime('postcss'),css=fs.readFileSync(path.join(path.dirname(file),'../app/motion.css'),'utf8');
  const ast=postcss.parse(css);let animations=0;
  ast.walkAtRules('keyframes',rule=>{animations++;rule.walkDecls(declaration=>assert.ok(['transform','opacity'].includes(declaration.prop),declaration.prop));});
  assert.ok(animations>=6);assert.match(css,/data-ml-motion=reduced/);assert.doesNotMatch(css,/transition\s*:\s*all|will-change/);
  const fade=ast.nodes.find(node=>node.type==='atrule'&&node.name==='keyframes'&&node.params==='ml-fade-enter');
  fade.walkDecls(declaration=>assert.equal(declaration.prop,'opacity'));
});

test('Warisan ambient pauses for lightboxes and foreground video and resumes after their closing signals',()=>{
  const app=harness();app.flush();assert.equal(app.shell.dataset.mlAmbient,'running');app.setModal(true);assert.equal(app.shell.dataset.mlAmbient,'paused');assert.equal(app.shell.dataset.mlPaused,'true');
  app.setModal(false);app.flush();assert.equal(app.shell.dataset.mlAmbient,'running');app.document.emit('invitation-video-play');assert.equal(app.shell.dataset.mlAmbient,'paused');
  app.document.emit('invitation-video-stop');app.flush();assert.equal(app.shell.dataset.mlAmbient,'running');
  const basic=harness({rich:false});basic.flush();assert.equal(basic.shell.dataset.mlAmbient,'paused');assert.equal(basic.heading.getAttribute('data-ml-reveal-state'),'shown');basic.cleanup();app.cleanup();
});

test('failed or emptied foreground video releases the pause while unrelated image failures do not',()=>{
  const app=harness();app.flush();const video={tagName:'VIDEO',scope:app.shell};
  for(const type of ['error','emptied','ended','pause']){app.shell.emit('play',{target:video});assert.equal(app.shell.dataset.mlAmbient,'paused');app.shell.emit('error',{target:{tagName:'IMG',scope:app.shell}});assert.equal(app.shell.dataset.mlAmbient,'paused');app.shell.emit(type,{target:video});app.flush();assert.equal(app.shell.dataset.mlAmbient,'running');}
  app.cleanup();
});

test('offscreen scenes cannot run ambient effects, and scroll depth stays bounded without an idle frame loop',()=>{
  const app=harness();app.flush();assert.equal(app.frames.size,0);app.pane.emit('scroll');app.pane.emit('scroll');assert.equal(app.frames.size,1);app.flush();assert.equal(app.frames.size,0);
  const transform=app.layer.style.getPropertyValue('transform');assert.match(transform,/translate3d/);assert.ok(Math.abs(Number(transform.match(/,([\d.-]+)px/)[1]))<=12);
  app.first.rect={...app.first.rect,top:-900,bottom:-200};const scenes=app.observers.find(o=>o.options.threshold===0&&o.options.rootMargin===undefined);scenes.emit([[app.first,true],[app.second,false]]);
  assert.equal(app.shell.dataset.mlAmbient,'paused');assert.equal(app.layer.style.getPropertyValue('transform'),'');app.cleanup();
});

test('missing observers, zero-size roots, and disabled motion fail open with readable static content',()=>{
  for(const options of [{observer:false},{mutation:false},{size:false},{level:'off'}]){const app=harness(options);assert.equal(app.shell.dataset.mlMotion,'off');assert.equal(app.heading.getAttribute('data-ml-reveal-state'),null);assert.equal(app.shell.dataset.mlAmbient,'paused');assert.equal(app.frames.size,0);app.cleanup();}
  const reduced=harness({level:'reduced'});reduced.flush();assert.equal(reduced.heading.getAttribute('data-ml-reveal-state'),'shown');assert.equal(reduced.shell.dataset.mlAmbient,'paused');reduced.cleanup();
});

test('cleanup cancels queued work and late callbacks cannot rearm motion',()=>{
  const app=harness();const callbacks=[...app.observers];assert.ok(app.frames.size>0);app.cleanup();assert.equal(app.frames.size,0);assert.equal(app.heading.getAttribute('data-ml-reveal-state'),null);assert.equal(app.shell.events.size,0);assert.equal(app.pane.events.size,0);assert.equal(app.document.events.size,0);assert.equal(app.window.events.size,0);
  callbacks.forEach(observer=>observer.emit([[app.heading,true],[app.first,true]]));assert.equal(app.heading.getAttribute('data-ml-reveal-state'),null);assert.equal(app.shell.dataset.mlAmbient,undefined);assert.equal(app.frames.size,0);
});

test('keyboard focus bypasses the ceremonial entrance immediately and cleanup removes the override',()=>{
  const app=harness();app.flush();
  assert.equal(app.next.getAttribute('data-ml-reveal-state'),'pending');
  app.shell.emit('focusin',{target:app.next});
  assert.equal(app.next.getAttribute('data-ml-reveal-state'),'shown');assert.equal(app.next.getAttribute('data-ml-focus'),'instant');
  const css=fs.readFileSync(path.join(path.dirname(file),'../app/motion.css'),'utf8');
  assert.match(css,/\[data-ml-focus=instant\][^{]*\{[^}]*animation:none!important/);
  app.cleanup();assert.equal(app.next.getAttribute('data-ml-focus'),null);
  const closed=harness({opened:false});closed.shell.emit('focusin',{target:closed.heading});assert.equal(closed.heading.getAttribute('data-ml-focus'),null);closed.cleanup();
});
