import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';

const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'resources/invitations/themes/adat/insang-kencana');
const runtime=createRequire(path.join(root,'resources/js/build/package.json'));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
function modules(overrides={},globals={}) {
  const cache=new Map();
  function load(file) {
    if(cache.has(file))return cache.get(file).exports;
    if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file));
    const module={exports:{}};cache.set(file,module);
    const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
    const require=name=>{
      if(name in overrides)return overrides[name];
      if(!name.startsWith('.')&&!name.startsWith('@/'))return runtime(name);
      const base=name.startsWith('@/')?path.join(source,'src',name.slice(2)):path.resolve(path.dirname(file),name);
      const target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
      if(!target)throw Error('Missing '+name);return load(target);
    };
    vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,process:{env:{}},...globals},{filename:file});return module.exports;
  }
  return {load,section:name=>load(path.join(source,'src/components/sections/'+name+'Section.tsx')).default};
}
const render=(name,props)=>renderToStaticMarkup(React.createElement(modules().section(name),props));

test('the dress composition preserves names and descriptions while rejecting unsafe swatch values',()=>{
  const html=render('DressCode',{dressCode:{theme:'Tenun & Kebaya',description:'Busana pilihan keluarga',colors:[{name:'Zamrud',hex:'#173D29'},{name:'Emas',hex:'url(https://bad.test/x)'}],avoid:['Putih']}});
  assert.match(html,/Tenun &amp; Kebaya/);assert.match(html,/Busana pilihan keluarga/);assert.match(html,/#173D29/);assert.match(html,/Zamrud/);assert.match(html,/Putih/);assert.doesNotMatch(html,/bad\.test/);assert.match(html,/kencana-fabric-v2.webp/);
});

test('ceremonial schedule and family invitation keep custom content and omit empty sessions',()=>{
  const schedule=render('Rundown',{rundown:{akad:[{time:'08.15 WIB',title:'Doa keluarga'}],resepsi:[]}});
  assert.match(schedule,/<ol/);assert.match(schedule,/08.15 WIB/);assert.match(schedule,/Doa keluarga/);assert.doesNotMatch(schedule,/>Resepsi</);
  const family=render('TurutMengundang',{turutMengundang:[{name:'Keluarga <Hadi>',note:'Orang tua mempelai'}]});
  assert.match(family,/Keluarga &lt;Hadi&gt;/);assert.match(family,/Orang tua mempelai/);assert.equal(render('TurutMengundang',{turutMengundang:[]}), '');
});

test('event details preserve custom titles, validate links and mount no map before interaction',()=>{
  const event={title:'Pemberkatan Keluarga',day:'Minggu',date:'24 Januari 2027',time:'09.00 - selesai',venue:'Rumah Hadi',address:'Jalan Kenangan 8',startISO:'2027-01-24T02:00:00Z',endISO:'2027-01-24T04:00:00Z',mapsUrl:'https://maps.google.com/?q=Pontianak',embedUrl:'https://www.google.com/maps/embed?pb=test'};
  const props={couple:{groom:{name:'Hadi'},bride:{name:'Nadia'}},event,index:0,sectionId:'akad'};
  const html=render('Event',props);assert.match(html,/Pemberkatan Keluarga/);assert.match(html,/24 Januari 2027/);assert.match(html,/Rumah Hadi/);assert.match(html,/Buka peta/);assert.match(html,/calendar.google.com/);assert.doesNotMatch(html,/<iframe/);
  const unsafe=render('Event',{...props,event:{...event,mapsUrl:'javascript:bad',embedUrl:'https://bad.test/maps/embed'}});
  assert.doesNotMatch(unsafe,/javascript:|bad\.test|Buka peta/);
  for(const embedUrl of ['/maps/embed','https://www.google.com.evil.test/maps/embed','//www.google.com/maps/embed']) {
    const invalid=render('Event',{...props,event:{...event,embedUrl}});
    assert.doesNotMatch(invalid,/Buka peta|<iframe/);
  }
});

test('RSVP has labeled controls, explicit preview status and no private submission',()=>{
  const catalog=render('RSVP',{mode:'catalog'});assert.match(catalog,/Simulasi RSVP/);assert.match(catalog,/htmlFor=|for="ik-rsvp-name"/);assert.match(catalog,/<fieldset/);assert.match(catalog,/type="radio"/);assert.match(catalog,/maxLength="100"/);
  const privateHtml=render('RSVP',{mode:'private'});assert.match(privateHtml,/Pratinjau/);assert.match(privateHtml,/<button[^>]*type="submit"[^>]*disabled/);
});

test('each generated ornament has alpha, retained provenance and correct delivery hash',async()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(source,'refinement-assets.manifest.json'))),sharp=runtime('sharp');
  assert.equal(manifest.assets.length,5);let total=0;
  for(const art of manifest.assets){
    const file=path.join(source,art.path);total+=fs.statSync(file).size;
    assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),art.sha256);
    assert.equal((await sharp(file).metadata()).hasAlpha,true);
    assert.equal((await sharp(file).stats()).channels[3].min,0);
    assert.ok(art.generation.prompt.length>100);
  }
  assert.ok(total<500_000);
});

function find(tree,match) {
  if(!tree||typeof tree!=='object')return undefined;
  if(match(tree))return tree;
  return React.Children.toArray(tree.props?.children).map(child=>find(child,match)).find(Boolean);
}
test('live RSVP prevents duplicate sends, preserves input after failure and waits for confirmed success',async()=>{
  const states=[],refs=[];let stateIndex=0,refIndex=0,resolve,reject,calls=0,payload;
  const fakeReact={...React,useEffect:()=>{},useState:initial=>{const index=stateIndex++;if(!(index in states))states[index]=initial;return [states[index],value=>states[index]=value];},useRef:initial=>refs[refIndex++]??(refs[refIndex-1]={current:initial})};
  const Component=modules({react:fakeReact}).section('RSVP');
  const submitResponse=data=>{calls++;payload=data;return new Promise((yes,no)=>{resolve=yes;reject=no;});};
  const draw=()=>{stateIndex=0;refIndex=0;return Component({mode:'public',submitResponse});};
  const field=(tree,id)=>find(tree,node=>node.props?.id===id);
  let tree=draw();field(tree,'ik-rsvp-name').props.onChange({target:{value:'  Nadia  '}});
  find(tree,node=>node.type==='input'&&node.props.value==='yes').props.onChange();
  tree=draw();field(tree,'ik-rsvp-guests').props.onChange({target:{value:'2'}});
  field(tree,'ik-rsvp-message').props.onChange({target:{value:'  Selamat!  '}});
  tree=draw();const submit=find(tree,node=>node.type==='form').props.onSubmit;
  const first=submit({preventDefault(){}});await submit({preventDefault(){}});assert.equal(calls,1);
  assert.deepEqual(JSON.parse(JSON.stringify(payload)),{name:'Nadia',attendance:'yes',guests:2,message:'Selamat!'});
  assert.equal(find(draw(),node=>node.type==='form').props['aria-busy'],true);
  reject(new Error('Koneksi terputus'));await first;tree=draw();
  assert.equal(field(tree,'ik-rsvp-name').props.value,'  Nadia  ');assert.ok(find(tree,node=>node.props?.role==='alert'));
  const retry=find(tree,node=>node.type==='form').props.onSubmit({preventDefault(){}});assert.equal(calls,2);resolve();await retry;
  tree=draw();assert.equal(find(tree,node=>node.type==='form'),undefined);assert.ok(find(tree,node=>node.props?.role==='status'));
});

function motionHarness({opened=false,reduced=false,animation='full'}={}) {
  const targets=[0,1].map(()=>({dataset:{},parentElement:{closest:()=>null},style:{setProperty(){},removeProperty(){}},removeAttribute(name){if(name==='data-kencana-state')delete this.dataset.kencanaState;},getAnimations:()=>[]}));
  const html={dataset:{rimbaOpening:opened?'open':'closed'}},media={matches:reduced,addEventListener(type,fn){this.listener=fn;},removeEventListener(){this.listener=null;}};
  let observer,mutation,focus;
  const shell={getAttribute:()=>animation};
  const node={closest:()=>shell,querySelectorAll:()=>targets,contains:target=>targets.includes(target),addEventListener(type,fn){focus=fn;},removeEventListener(){focus=null;}};
  class IO{constructor(callback,options){this.callback=callback;this.options=options;this.seen=new Set();observer=this;}observe(target){this.seen.add(target);}unobserve(target){this.seen.delete(target);}disconnect(){this.seen.clear();}}
  class MO{constructor(callback){this.callback=callback;mutation=this;}observe(){}disconnect(){this.disconnected=true;}}
  const {installKencanaMotion}=modules({}, {IntersectionObserver:IO,MutationObserver:MO,matchMedia:()=>media,document:{documentElement:html}}).load(path.join(source,'src/lib/kencana-motion.ts'));
  const reader={},cleanup=installKencanaMotion(node,reader);
  return {targets,observer,mutation,media,html,reader,cleanup,open(){html.dataset.rimbaOpening='open';mutation.callback();},setAnimation(value){animation=value;mutation.callback();},focus(index){focus({target:{closest:()=>targets[index]}});}};
}
test('finite section transitions wait for the opening and remain available without ambient decoration',()=>{
  const app=motionHarness();assert.equal(app.observer.options.root,app.reader);assert.equal(app.observer.seen.size,0);assert.equal(app.targets[0].dataset.kencanaState,'pending');
  app.observer.callback([{target:app.targets[0],isIntersecting:true}]);assert.equal(app.targets[0].dataset.kencanaState,'pending');
  app.open();assert.equal(app.observer.seen.size,2);app.observer.callback([{target:app.targets[0],isIntersecting:true}]);assert.equal(app.targets[0].dataset.kencanaState,'shown');
  app.focus(1);assert.equal(app.targets[1].dataset.kencanaState,undefined);app.cleanup();assert.equal(app.mutation.disconnected,true);assert.equal(app.media.listener,null);
  app.observer.callback([{target:app.targets[0],isIntersecting:true}]);assert.equal(app.targets[0].dataset.kencanaState,undefined);
});
test('owner animation settings and reduced motion keep content visible and re-arm unseen sections after re-enabling',()=>{
  const app=motionHarness({opened:true});app.setAnimation('off');assert.equal(app.targets[0].dataset.kencanaState,undefined);
  app.setAnimation('full');assert.equal(app.targets[0].dataset.kencanaState,'pending');
  app.media.matches=true;app.media.listener();assert.equal(app.targets[0].dataset.kencanaState,undefined);
  app.media.matches=false;app.media.listener();assert.equal(app.observer.seen.size,2);app.cleanup();
  const reduced=motionHarness({opened:true,reduced:true});assert.equal(reduced.targets[0].dataset.kencanaState,undefined);assert.equal(reduced.observer.seen.size,0);reduced.cleanup();
});
