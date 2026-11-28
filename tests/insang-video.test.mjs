import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'resources/invitations/themes/adat/insang-kencana');
const runtime=createRequire(path.join(root,'resources/js/build/package.json'));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
function modules(overrides={},globals={}){
  const cache=new Map();
  function load(file){
    if(cache.has(file))return cache.get(file).exports;
    const module={exports:{}};cache.set(file,module);
    const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
    const require=name=>{
      if(name in overrides)return overrides[name];
      if(!name.startsWith('.')&&!name.startsWith('@/'))return runtime(name);
      const base=name.startsWith('@/')?path.join(source,'src',name.slice(2)):path.resolve(path.dirname(file),name);
      const target=[base,base+'.ts',base+'.tsx',base+'.mjs'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
      if(!target)throw Error('Missing '+name);return load(target);
    };
    vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,process:{env:{}},...globals},{filename:file});return module.exports;
  }
  return {load,component:()=>load(path.join(source,'src/components/sections/VideoSection.tsx')).default};
}
const render=props=>renderToStaticMarkup(React.createElement(modules().component(),{src:'/media/film.mp4',names:'Nadia & Fikri',...props}));
function find(tree,match){
  if(!tree||typeof tree!=='object')return null;
  if(match(tree))return tree;
  return React.Children.toArray(tree.props?.children).map(child=>find(child,match)).find(Boolean);
}

test('Insang cinema keeps native accessible playback, names and the saved poster without autoplay',()=>{
  const html=render({poster:'/media/poster.webp'});
  assert.match(html,/id="video"/);assert.match(html,/Kisah dalam Gerak/);assert.match(html,/Nadia &amp; Fikri/);
  assert.match(html,/<video[^>]*src="\/media\/film.mp4"/);assert.match(html,/poster="\/media\/poster.webp"/);
  assert.match(html,/controls=""/);assert.match(html,/playsInline=""/);assert.match(html,/preload="metadata"/);
  assert.match(html,/aria-label="Video kenangan Nadia &amp; Fikri"/);assert.doesNotMatch(html,/autoPlay|autoplay|loop=""|src=""|iframe/);
});

test('empty or unsafe video sources omit the whole section and unsafe posters are never requested',()=>{
  for(const src of [null,undefined,'','  ','javascript:alert(1)','//evil.test/movie.mp4','https://user:password@example.test/video.mp4'])assert.equal(render({src}),'');
  for(const poster of ['',undefined,'javascript:bad','//evil.test/poster.webp'])assert.doesNotMatch(render({poster}),/poster=|javascript:|evil\.test|src=""/);
});

test('video errors expose retry and changing the source clears the old failure without losing playback controls',()=>{
  let failure=null;
  const fakeReact={...React,useEffect:()=>{},useState:()=>[failure,value=>{failure=value;}],useRef:()=>({current:{load(){loads++;}}})};
  let loads=0;
  const Video=modules({react:fakeReact}).component();
  const props={src:'/film.mp4',names:'A & B'};
  const first=Video(props),video=find(first,node=>(node.type==='video'||node.type?.render?.name==='InvitationVideo'));video.props.onError();
  const failed=Video(props),alert=find(failed,node=>node.props?.role==='alert');assert.ok(alert);
  const retry=find(alert,node=>node.type==='button');retry.props.onClick();assert.equal(loads,1);assert.equal(failure,null);
  video.props.onError();assert.equal(find(Video({...props,src:'/new-film.mp4'}),node=>node.props?.role==='alert'),undefined);
  const native=find(first,node=>(node.type==='video'||node.type?.render?.name==='InvitationVideo'));native.props.onLoadedMetadata({currentTarget:{videoWidth:1080,videoHeight:1920,style:{setProperty(name,value){assert.equal(name,'aspect-ratio');assert.equal(value,'1080 / 1920');}}}});
});

test('playback pauses outside its reader, on hidden tabs and cleanup; listeners and observer are released',()=>{
  let hidden=false,pauses=0,observer,listener;
  const pane={},node={pause(){pauses++;},closest(){return pane;}};
  const document={get hidden(){return hidden;},addEventListener(type,fn){assert.equal(type,'visibilitychange');listener=fn;},removeEventListener(type,fn){assert.equal(fn,listener);listener=null;}};
  class IO{constructor(callback,options){this.callback=callback;this.options=options;observer=this;}observe(target){assert.equal(target,node);}disconnect(){this.disconnected=true;}}
  const {installKencanaVideo}=modules({}, {document,IntersectionObserver:IO}).load(path.join(source,'src/components/sections/VideoSection.tsx'));
  const cleanup=installKencanaVideo(node);assert.equal(observer.options.root,pane);
  observer.callback([{isIntersecting:false}]);assert.equal(pauses,1);
  hidden=true;listener();assert.equal(pauses,2);hidden=false;listener();assert.equal(pauses,2);
  cleanup();assert.equal(pauses,3);assert.equal(observer.disconnected,true);assert.equal(listener,null);
});

test('the video mapping keeps its own poster separate from the invitation gallery',()=>{
  const overrides={};
  const mapping=fs.readFileSync(path.join(source,'src/components/RenderSection.tsx'),'utf8');
  for(const [,name] of mapping.matchAll(/from "(@\/components\/[^"]+)"/g)){if(!name.endsWith('/VideoSection'))overrides[name]=()=>null;}
  const {renderSection}=modules(overrides).load(path.join(source,'src/components/RenderSection.tsx'));
  const config=JSON.parse(fs.readFileSync(path.join(source,'invitation.config.json')));
  config.sectionPhotos={video:[{src:'/video-section-poster.webp',alt:'Our film'}]};config.gallery=[{src:'/unrelated-gallery.webp',alt:'Gallery'}];
  const html=renderToStaticMarkup(renderSection('video',config,{videoUrl:'/saved-video.mp4'}));
  assert.match(html,/poster="\/video-section-poster.webp"/);assert.match(html,/src="\/saved-video.mp4"/);assert.doesNotMatch(html,/unrelated-gallery/);
});
