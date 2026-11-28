import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const runtime=createRequire(path.resolve('resources/js/build/package.json'));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const source=path.resolve('resources/invitations/themes/elegant/twilight-castle');
const example=()=>JSON.parse(fs.readFileSync(path.join(source,'invitation.config.json'),'utf8'));

function modules(overrides={},globals={}){
  const cache=new Map();
  function load(file){
    if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
    if(cache.has(file))return cache.get(file).exports;
    const module={exports:{}};cache.set(file,module);
    const result=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});
    function require(name){
      if(name in overrides)return overrides[name];
      if(name==='next/navigation')return {useSearchParams:()=>new URLSearchParams('to=Keluarga+Tercinta')};
      if(name==='next/image')return {__esModule:true,default:({priority,...props})=>React.createElement('img',props)};
      if(name.startsWith('.')||name.startsWith('@/')){
        const base=name.startsWith('@/')?path.join(source,'src',name.slice(2)):path.resolve(path.dirname(file),name);
        const target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
        if(!target)throw Error('Missing module: '+name);
        return load(target);
      }
      return runtime(name);
    }
    vm.runInNewContext(result.outputText,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{RIMBA_BUNDLED_RENDERER:'1'}},...globals},{filename:file});
    return module.exports;
  }
  return {load:relative=>load(path.join(source,'src',relative))};
}

function assertIndependentLeaves(html){
  const stack=[],voids=new Set(['img','input','br','hr','meta','link','source','wbr','area','base','col','embed','param','track']);
  for(const match of html.matchAll(/<(\/?)([a-z][\w-]*)\b([^>]*)>/gi)){
    const [,closing,tag,attributes]=match;
    if(closing){while(stack.length){if(stack.pop().tag===tag)break;}continue;}
    const animated=/\bdata-twilight-reveal=/.test(attributes);
    if(animated){assert.equal(stack.some(node=>node.animated),false,'a narrative leaf must never move inside another moving leaf');assert.ok(!['article','section'].includes(tag),'reading containers must stay static');}
    if(!voids.has(tag)&&!attributes.endsWith('/'))stack.push({tag,animated});
  }
}

function find(tree,predicate){
  if(!tree||typeof tree!=='object')return null;
  if(predicate(tree))return tree;
  return React.Children.toArray(tree.props?.children).map(child=>find(child,predicate)).find(Boolean);
}

test('dress code preserves customer guidance and presents only valid named colors as fabric swatches',()=>{
  const Dress=modules().load('components/sections/DressCodeSection.tsx').default;
  const html=renderToStaticMarkup(React.createElement(Dress,{dressCode:{theme:'Evening <Royal>',description:'Busana pilihan keluarga.',colors:[{hex:'#342747',name:'Plum'},{hex:'url(evil)',name:'Invalid'}],avoid:['Putih pengantin']}}));
  assert.match(html,/Evening &lt;Royal&gt;/);assert.match(html,/Busana pilihan keluarga/);assert.match(html,/Putih pengantin/);assert.match(html,/Plum/);
  assert.doesNotMatch(html,/url\(evil\)|Invalid|line-through/);assert.match(html,/twilight-fabric-swatch/);assertIndependentLeaves(html);
});

test('the royal itinerary keeps arbitrary saved times and wording without inventing an empty ceremony',()=>{
  const Rundown=modules().load('components/sections/RundownSection.tsx').default;
  const html=renderToStaticMarkup(React.createElement(Rundown,{rundown:{akad:[],resepsi:[{time:'18.45',title:'Prosesi keluarga <istimewa>'},{time:'',title:'Doa penutup'}]}}));
  assert.match(html,/18.45/);assert.match(html,/Prosesi keluarga &lt;istimewa&gt;/);assert.match(html,/Doa penutup/);
  assert.doesNotMatch(html,/Akad Nikah|08.00/);assert.match(html,/<ol/);assertIndependentLeaves(html);
});

test('the film section supports saved native videos, an empty state and a trusted YouTube player',()=>{
  const Film=modules().load('components/sections/VideoSection.tsx').default;
  const video=renderToStaticMarkup(React.createElement(Film,{src:'/invitations/7/media/film.webm',poster:'/invitations/7/media/poster.webp'}));
  assert.match(video,/controls=""/);assert.match(video,/poster="\/invitations\/7\/media\/poster.webp"/);assert.doesNotMatch(video,/autoplay|autoPlay|loop=""/);assertIndependentLeaves(video);
  assert.match(renderToStaticMarkup(React.createElement(Film,{})),/Video akan hadir/);
  const youtube=renderToStaticMarkup(React.createElement(Film,{src:'https://youtu.be/dQw4w9WgXcQ'}));
  assert.match(youtube,/data-youtube-video=/);assert.doesNotMatch(youtube,/<iframe/);
});

test('the gate completes its zoom at the end of the sticky hold and has a short reduced-motion path',()=>{
  for(const reduced of [false,true]){
    let options;
    const framer=runtime('framer-motion');
    const Gate=modules({react:{...React,useRef:()=>({current:null}),useContext:()=>null},'framer-motion':{...framer,useScroll:value=>{options=value;return{scrollYProgress:0};},useTransform:(_progress,_input,output)=>output[0]},'./MotionProvider':{useThemeReducedMotion:()=>reduced}}).load('components/shared/RoyalGate.tsx').default;
    const config=example(),tree=Gate({couple:config.couple,weddingDate:config.weddingDate,master:true});
    assert.equal(Array.from(options.offset).join(','),'start start,end end');
    assert.equal(tree.props.style.height,reduced?'100cqh':'220cqh');
    const bridge=find(tree,node=>node.props?.className==='twilight-gate-bridge');assert.ok(bridge);
    assert.equal(bridge.props.style.opacity,reduced?1:0);
  }
});

test('the film poster updates when saved gallery data changes in an existing reader',()=>{
  const Master=modules({react:{...React,useEffect(){}}}).load('components/MasterInvitation.tsx').default;
  const config=example(),tree=Master({config,mode:'private'}),reader=find(tree,node=>typeof node.props?.renderSlide==='function');
  const film=reader.props.renderSlide({id:'video',title:'Film'}),same={...film.props},changed={...same,config:{...config,gallery:[{src:'/new-poster.webp',alt:'New photo'}]}};
  assert.equal(film.type.compare(film.props,same),true);assert.equal(film.type.compare(film.props,changed),false);
});

test('royal portraits retain saved names, family details, photos and Instagram without moving ancestors',()=>{
  const Couple=modules().load('components/sections/CoupleSection.tsx').default,config=example();
  config.couple.groom={name:'Arga',fullName:'Arga <Wijaya>',parents:'Putra keluarga Wijaya.',photo:'/invitations/7/media/groom.webp',instagram:'@arga.wijaya'};
  config.couple.bride={name:'Nara',fullName:'Nara Adelia',parents:'Putri keluarga Adelia.',photo:'https://example.test/bride.webp',instagram:'https://evil.test/not-instagram'};
  config.couple.quote='Cerita keluarga kami.';
  const html=renderToStaticMarkup(React.createElement(Couple,{couple:config.couple}));
  assert.match(html,/Arga &lt;Wijaya&gt;/);assert.match(html,/Nara Adelia/);
  assert.match(html,/Putra keluarga Wijaya/);assert.match(html,/Putri keluarga Adelia/);assert.match(html,/Cerita keluarga kami/);
  assert.match(html,/src="\/invitations\/7\/media\/groom.webp"/);assert.match(html,/src="https:\/\/example.test\/bride.webp"/);
  assert.match(html,/href="https:\/\/www.instagram.com\/arga.wijaya\/"/);assert.doesNotMatch(html,/evil.test/);
  assert.equal((html.match(/data-twilight-reveal="portrait"/g)??[]).length,2);
  assert.doesNotMatch(html,/src=""|<h1\b/);assertIndependentLeaves(html);
  config.couple.groom.photo='';config.couple.bride.photo='javascript:bad';
  const empty=renderToStaticMarkup(React.createElement(Couple,{couple:config.couple}));
  assert.doesNotMatch(empty,/javascript:|src=""|demo-couple|undefined/);assert.match(empty,/Nara Adelia/);
});

test('chapter folio displays every saved chapter, preserves local photos and remains useful without photos',()=>{
  const Story=modules().load('components/sections/LoveStorySection.tsx').default;
  assert.equal(renderToStaticMarkup(React.createElement(Story,{loveStory:[]})),'');
  const chapters=[
    {chapter:'Pertemuan kami',year:'2019',description:'Awal cerita <milik kami>.',image:'/invitations/7/media/story.webp'},
    {chapter:'Hari yang dipilih',year:'Musim yang baru',description:'Narasi panjang. '.repeat(80),image:''},
    {chapter:'Bersama selamanya',year:'2027',description:'Pesan dari editor.',image:'javascript:bad'},
  ];
  const html=renderToStaticMarkup(React.createElement(Story,{loveStory:chapters}));
  for(const chapter of chapters){assert.ok(html.includes(chapter.chapter));assert.ok(html.includes(chapter.year));}
  assert.match(html,/Awal cerita &lt;milik kami&gt;/);assert.match(html,/Narasi panjang/);assert.match(html,/Pesan dari editor/);
  assert.match(html,/src="\/invitations\/7\/media\/story.webp"/);
  assert.equal((html.match(/data-twilight-reveal="chapter-photo"/g)??[]).length,1);
  assert.doesNotMatch(html,/javascript:|src=""|<h1\b/);assertIndependentLeaves(html);
});

test('royal media accepts saved and legacy photo paths while rejecting active or ambiguous URLs',()=>{
  const {safeRoyalPhoto}=modules().load('lib/royal-photo.ts');
  assert.equal(safeRoyalPhoto('/invitations/7/media/photo.webp'),'/invitations/7/media/photo.webp');
  assert.equal(safeRoyalPhoto('https://example.test/photo.webp'),'https://example.test/photo.webp');
  assert.equal(safeRoyalPhoto('wedding/chapter.webp'),'https://assets-invitations.rimba.io/wedding/chapter.webp');
  for(const url of ['',null,{},'javascript:alert(1)','data:image/svg+xml,bad','//evil.test/photo.webp','/\\evil.test/photo.webp','https://user:pass@example.test/photo.webp','http://insecure.example/photo.webp'])assert.equal(safeRoyalPhoto(url),undefined,String(url));
});

test('failed portraits show initials and failed story mats collapse; changed sources receive fresh photo state',()=>{
  let failed=false;
  const fakeReact={...React,useState:()=>[failed,value=>{failed=value;} ]};
  const m=modules({react:fakeReact}),config=example();
  config.couple.groom.fullName='Arga Wijaya';config.couple.groom.photo='/saved/old.webp';
  const Couple=m.load('components/sections/CoupleSection.tsx').default;
  function portrait(){
    const person=find(Couple({couple:config.couple}),node=>node.props?.person===config.couple.groom);
    return find(person.type(person.props),node=>typeof node.type==='function'&&node.props?.name==='Arga Wijaya');
  }
  const old=portrait(),image=old.type(old.props);
  assert.equal(image.type,'img');image.props.onError();
  const initials=old.type(old.props);assert.equal(initials.props.role,'img');assert.equal(initials.props.children,'AW');
  config.couple.groom.photo='/saved/new.webp';const updated=portrait();assert.notEqual(updated.key,old.key);
  failed=false;assert.equal(updated.type(updated.props).props.src,'/saved/new.webp');

  const Story=m.load('components/sections/LoveStorySection.tsx').default;
  const chapter={chapter:'Bab pertama',year:'2020',description:'Narasi tetap tersedia.',image:'/saved/story-old.webp'};
  const photo=find(Story({loveStory:[chapter]}),node=>typeof node.type==='function'&&node.props?.title==='Bab pertama');
  find(photo.type(photo.props),node=>node.type==='img').props.onError();
  assert.equal(photo.type(photo.props),null);
  chapter.image='/saved/story-new.webp';
  const replacement=find(Story({loveStory:[chapter]}),node=>typeof node.type==='function'&&node.props?.title==='Bab pertama');
  assert.notEqual(replacement.key,photo.key);failed=false;
  assert.equal(find(replacement.type(replacement.props),node=>node.type==='img').props.src,'/saved/story-new.webp');
});

test('a story image stays compact while loading and exposes its frame only after a successful load',()=>{
  const values=[false,false];let index=0;
  const fakeReact={...React,useState:()=>{const slot=index++;return[values[slot],value=>{values[slot]=value;}];}};
  const Story=modules({react:fakeReact}).load('components/sections/LoveStorySection.tsx').default;
  const photo=find(Story({loveStory:[{chapter:'Cerita kami',year:'2026',description:'Sebuah kenangan.',image:'/saved/story.webp'}]}),node=>typeof node.type==='function'&&node.props?.title==='Cerita kami');
  const pending=photo.type(photo.props);assert.equal(pending.props['data-photo-state'],'loading');
  find(pending,node=>node.type==='img').props.onLoad();index=0;
  const loaded=photo.type(photo.props);assert.equal(loaded.props['data-photo-state'],'ready');
  find(loaded,node=>node.type==='img').props.onError();index=0;assert.equal(photo.type(photo.props),null);
});

test('production master mounts royal motion with preview settings and omits empty story wrappers without mutating data',()=>{
  const m=modules({react:{...React,useEffect(){}}}),Master=m.load('components/MasterInvitation.tsx').default,Controller=m.load('components/shared/RoyalRevealController.tsx').default;
  const config=example();config.loveStory=[];config.sections.enabled.lovestory=true;
  const tree=Master({config,mode:'private',style:{animation:false}});
  const controller=find(tree,node=>node.type===Controller);
  assert.equal(controller.props.mode,'private');assert.equal(controller.props.animation,false);
  const reader=find(tree,node=>typeof node.props?.renderSlide==='function');
  assert.equal(reader.props.config.sections.enabled.lovestory,false);
  assert.equal(config.sections.enabled.lovestory,true,'the persisted configuration is untouched');
  config.loveStory=[{chapter:'Terisi',year:'2027',description:'Cerita kami.',image:''}];
  const full=Master({config,mode:'public'});
  assert.equal(find(full,node=>typeof node.props?.renderSlide==='function').props.config,config);
});

function revealHarness({mode='catalog',animation,opening='closed',reduced=false,missingIntersection=false,missingMutation=false}={}){
  const events=new Map(),mediaEvents=new Map(),observers=[],mutations=[];let effect,hidden=false;
  class Element{
    constructor(role){this.nodeType=1;this.dataset={};this.attributes=new Map();this.children=[];this.parentElement=null;this.effects=[];this.rect={top:100,bottom:220,left:0,right:300};if(role)this.setAttribute('data-twilight-reveal',role);}
    setAttribute(name,value=''){this.attributes.set(name,value);if(name.startsWith('data-'))this.dataset[name.slice(5).replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())]=value;}
    removeAttribute(name){this.attributes.delete(name);if(name.startsWith('data-'))delete this.dataset[name.slice(5).replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())];}
    hasAttribute(name){return this.attributes.has(name);}
    contains(node){while(node){if(node===this)return true;node=node.parentElement;}return false;}
    querySelectorAll(){return this.children.flatMap(child=>[...(child.hasAttribute('data-twilight-reveal')?[child]:[]),...child.querySelectorAll()]);}
    querySelector(selector){if(this===root&&selector==='[data-scroll-reader]')return pane;return this.querySelectorAll()[0]??null;}
    getAnimations(){return this.effects;}
    getBoundingClientRect(){return this.rect;}
    addEventListener(name,callback){events.set(name,callback);}
    removeEventListener(name){events.delete(name);}
  }
  const root=new Element(),pane=new Element(),html={dataset:{rimbaOpening:opening}};
  pane.rect={top:0,bottom:600,left:0,right:320};
  const append=(parent,node)=>{parent.children.push(node);node.parentElement=parent;return node;};
  const portrait=append(root,new Element('portrait')),copy=append(root,new Element('copy')),input=append(copy,new Element());
  const media={matches:reduced,addEventListener:(name,fn)=>mediaEvents.set(name,fn),removeEventListener:name=>mediaEvents.delete(name)};
  class IO{constructor(callback,options){this.callback=callback;this.options=options;this.observed=new Set();this.calls=0;observers.push(this);}observe(node){this.observed.add(node);this.calls++;}unobserve(node){this.observed.delete(node);}disconnect(){this.disconnected=true;this.observed.clear();}}
  class MO{constructor(callback){this.callback=callback;mutations.push(this);}observe(){}disconnect(){this.disconnected=true;}}
  const document={documentElement:html,querySelector:()=>root,get hidden(){return hidden;},addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
  const Controller=modules({react:{...React,useEffect:fn=>{effect=fn;}}},{document,window:{matchMedia:()=>media,innerHeight:600,innerWidth:320},IntersectionObserver:missingIntersection?undefined:IO,MutationObserver:missingMutation?undefined:MO}).load('components/shared/RoyalRevealController.tsx').default;
  Controller({mode,animation});const cleanup=effect();
  return {root,pane,portrait,copy,input,html,media,mediaEvents,events,observers,mutations,append,Element,cleanup,restart:options=>{Controller({mode,animation,...options});return effect();},setHidden:value=>{hidden=value;events.get('visibilitychange')?.();}};
}

test('switching to a saved preview re-arms unreached leaves instead of permanently disabling their transitions',()=>{
  const h=revealHarness({opening:'open'});h.cleanup();
  assert.equal(h.copy.dataset.twilightInstant,undefined);
  const cleanup=h.restart({mode:'private',animation:true}),observer=h.observers.at(-1);
  assert.equal(h.copy.hasAttribute('data-twilight-pending'),true);
  observer.callback([{target:h.copy,isIntersecting:true}]);
  assert.equal(h.copy.dataset.twilightShown,'true');assert.equal(h.copy.dataset.twilightInstant,undefined);cleanup();
});

test('royal entrances queue reached leaves behind the opening and reveal them only once in the actual reader',()=>{
  const h=revealHarness(),io=h.observers[0];
  assert.equal(io.options.root,h.pane);assert.equal(io.options.threshold,.12);
  assert.equal(h.portrait.hasAttribute('data-twilight-pending'),true);
  io.callback([{target:h.portrait,isIntersecting:true}]);
  assert.equal(h.portrait.dataset.twilightShown,undefined);
  h.html.dataset.rimbaOpening='open';h.mutations[1].callback([]);
  assert.equal(h.portrait.dataset.twilightShown,'true');assert.equal(h.portrait.hasAttribute('data-twilight-pending'),false);
  assert.equal(io.observed.has(h.portrait),false);
  const count=io.calls;
  h.mutations[0].callback([{addedNodes:[{nodeType:3}],removedNodes:[]}]);
  assert.equal(io.calls,count,'ordinary changing text never re-registers a leaf');
  const newPhoto=h.append(h.root,new h.Element('chapter-photo'));
  h.mutations[0].callback([{addedNodes:[newPhoto],removedNodes:[]}]);
  assert.equal(io.calls,count+1);assert.equal(h.portrait.hasAttribute('data-twilight-pending'),false);
  h.root.children=h.root.children.filter(node=>node!==newPhoto);newPhoto.parentElement=null;
  h.mutations[0].callback([{addedNodes:[],removedNodes:[newPhoto]}]);
  assert.equal(io.observed.has(newPhoto),false);
  h.cleanup();assert.equal(io.disconnected,true);assert.equal(h.events.size,0);assert.equal(h.mediaEvents.size,0);
  assert.ok(h.mutations.every(observer=>observer.disconnected));
});

test('royal focus cancels movement immediately; hidden tabs pause active effects and resume or settle safely',()=>{
  const h=revealHarness({opening:'open'}),io=h.observers[0];
  const effect={playState:'running',pauses:0,plays:0,cancels:0,pause(){this.playState='paused';this.pauses++;},play(){this.playState='running';this.plays++;},cancel(){this.playState='idle';this.cancels++;}};
  h.portrait.effects=[effect];io.callback([{target:h.portrait,isIntersecting:true}]);
  h.setHidden(true);assert.equal(effect.pauses,1);
  h.setHidden(false);assert.equal(effect.plays,1);
  h.copy.effects=[effect];h.events.get('focusin')({target:h.input});
  assert.equal(h.copy.dataset.twilightInstant,'true');assert.equal(h.copy.hasAttribute('data-twilight-pending'),false);assert.ok(effect.cancels>0);
  h.media.matches=true;h.mediaEvents.get('change')();
  assert.equal(h.portrait.dataset.twilightInstant,'true');h.cleanup();
});

test('returning a deep-linked reader to its cover never consumes a queued offscreen portrait entrance',()=>{
  const h=revealHarness(),io=h.observers[0];
  io.callback([{target:h.portrait,isIntersecting:true}]);
  h.portrait.rect={top:900,bottom:1200,left:0,right:300};
  h.html.dataset.rimbaOpening='open';h.mutations[1].callback([]);
  assert.equal(h.portrait.dataset.twilightShown,undefined);
  assert.equal(io.observed.has(h.portrait),true);
  io.callback([{target:h.portrait,isIntersecting:false}]);
  h.portrait.rect={top:100,bottom:400,left:0,right:300};io.callback([{target:h.portrait,isIntersecting:true}]);
  assert.equal(h.portrait.dataset.twilightShown,'true');h.cleanup();
});

test('a long story remains readable when less than twelve percent of its copy fits in the mobile viewport',()=>{
  const h=revealHarness(),io=h.observers[0];
  h.copy.rect={top:100,bottom:7100,left:0,right:280};
  io.callback([{target:h.copy,isIntersecting:true}]);
  h.html.dataset.rimbaOpening='open';h.mutations[1].callback([]);
  assert.equal(h.copy.dataset.twilightShown,'true');h.cleanup();
});

test('a saved private preview reveals its royal leaves with the same motion as a public reader',()=>{
  const h=revealHarness({mode:'private',opening:'bypass'});
  assert.equal(h.portrait.hasAttribute('data-twilight-pending'),true);
  h.observers[0].callback([{target:h.portrait,isIntersecting:true}]);
  assert.equal(h.portrait.dataset.twilightShown,'true');
  assert.equal(h.portrait.dataset.twilightInstant,undefined);
  assert.equal(h.copy.hasAttribute('data-twilight-pending'),true);
  h.cleanup();
});

test('reduced or unsupported environments always show complete royal content without motion',()=>{
  for(const options of [{animation:false},{animation:true,reduced:true},{missingIntersection:true},{missingMutation:true}]){
    const h=revealHarness(options);
    for(const node of [h.portrait,h.copy]){assert.equal(node.dataset.twilightShown,'true');assert.equal(node.dataset.twilightInstant,'true');assert.equal(node.hasAttribute('data-twilight-pending'),false);}
    h.cleanup();
  }
});
