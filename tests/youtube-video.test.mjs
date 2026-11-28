import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {youtubeVideoId,youtubeWatchUrl,youtubeEmbedUrl} from '../resources/invitations/_shared/lib/youtube-video.mjs';
const runtime=createRequire(path.resolve('resources/js/build/package.json'));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
function loader(overrides={},globals={}){const cache=new Map();return function load(file){if(cache.has(file))return cache.get(file).exports;const module={exports:{}};cache.set(file,module);const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  const require=name=>{if(name in overrides)return overrides[name];if(!name.startsWith('.'))return runtime(name);const base=path.resolve(path.dirname(file),name),target=[base,base+'.ts',base+'.tsx',base+'.mjs'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());if(!target)throw Error('Missing '+name);return load(target);};
  vm.runInNewContext(source,{module,exports:module.exports,require,URL,console,...globals});return module.exports;};}
const load=loader();
const Video=load(path.resolve('resources/invitations/_shared/components/InvitationVideo.tsx')).default;
for(const url of ['https://youtu.be/M7lc1UVf-VE?si=abc','https://www.youtube.com/watch?v=M7lc1UVf-VE&t=20','https://m.youtube.com/shorts/M7lc1UVf-VE','https://www.youtube-nocookie.com/embed/M7lc1UVf-VE'])test(`normalizes ${url}`,()=>{assert.equal(youtubeVideoId(url),'M7lc1UVf-VE');assert.equal(youtubeWatchUrl(url),'https://www.youtube.com/watch?v=M7lc1UVf-VE');assert.equal(new URL(youtubeEmbedUrl(url)).hostname,'www.youtube-nocookie.com');});
test('active schemes, forged hosts, credentials, playlists and malformed IDs cannot create a frame',()=>{for(const value of ['javascript:alert(1)','https://youtube.com.evil.test/watch?v=M7lc1UVf-VE','https://youtube.com@evil.test/watch?v=M7lc1UVf-VE','http://youtu.be/M7lc1UVf-VE','https://youtube.com:444/embed/M7lc1UVf-VE','https://youtube.com/playlist?list=test','https://youtube.com/watch?v[]=M7lc1UVf-VE','https://youtube.com/watch?v=x',''])assert.equal(youtubeEmbedUrl(value),'');});
test('a YouTube invitation uses a click-to-play poster and canonical fallback without a native video source or early third-party frame',()=>{const html=renderToStaticMarkup(React.createElement(Video,{src:'https://youtu.be/M7lc1UVf-VE',poster:'/customer/poster.jpg',controls:true}));assert.match(html,/data-youtube-video="M7lc1UVf-VE"/);assert.match(html,/Putar video prewedding/);assert.match(html,/customer\/poster.jpg/);assert.match(html,/https:\/\/www.youtube.com\/watch\?v=M7lc1UVf-VE/);assert.doesNotMatch(html,/<iframe|<video|src=""/);});
test('local demo and legacy files retain native controls, source and poster',()=>{const html=renderToStaticMarkup(React.createElement(Video,{src:'/customer/legacy.webm',poster:'/customer/poster.jpg',controls:true,playsInline:true}));assert.match(html,/<video[^>]*src="\/customer\/legacy.webm"/);assert.match(html,/controls=""/);assert.doesNotMatch(html,/data-youtube-video|<iframe/);});

test('empty and unsafe sources never render an empty video element',()=>{
  for(const src of ['',undefined,'javascript:alert(1)','//evil.test/film.mp4'])assert.equal(renderToStaticMarkup(React.createElement(Video,{src})), '');
});

function find(tree,predicate){if(!tree||typeof tree!=='object')return; if(predicate(tree))return tree;return React.Children.toArray(tree.props?.children).map(child=>find(child,predicate)).find(Boolean);}

test('click loads only the trusted player, signals music pause, and offscreen or hidden playback is unloaded',()=>{
  const states=[],refs=[],effects=[],events=[],listeners=new Map();let cursor=0,refCursor=0,observer,cleanup;
  const pane={},node={closest(selector){return selector==='[lang]'?{getAttribute:()=> 'en'}:pane;}};
  const hooks={...React,useState(initial){const index=cursor++;if(!(index in states))states[index]=initial;return[states[index],value=>{states[index]=value;}];},useRef(initial){const index=refCursor++;return refs[index]??(refs[index]={current:index===0?node:initial});},useEffect(effect){effects.push(effect);}};
  const document={hidden:false,dispatchEvent(event){events.push(event.type);},addEventListener(type,fn){listeners.set(type,fn);},removeEventListener(type,fn){assert.equal(listeners.get(type),fn);listeners.delete(type);}};
  class IO{constructor(callback,options){this.callback=callback;this.options=options;observer=this;}observe(target){assert.equal(target,node);}disconnect(){this.disconnected=true;}}
  const component=loader({react:hooks},{document,IntersectionObserver:IO,CustomEvent:class{constructor(type){this.type=type;}}})(path.resolve('resources/invitations/_shared/components/InvitationVideo.tsx')).default;
  const render=()=>{cursor=0;refCursor=0;return component.render({src:'https://youtu.be/M7lc1UVf-VE'},null);};
  let tree=render();assert.equal(find(tree,x=>x.type==='iframe'),undefined);cleanup=effects[0]();assert.equal(observer.options.root,pane);
  tree=render();find(tree,x=>x.type==='button').props.onClick();assert.equal(events.at(-1),'invitation-video-play');
  const frame=find(render(),x=>x.type==='iframe');assert.equal(frame.props.src,'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0&playsinline=1&autoplay=1');assert.equal(frame.props.allowFullScreen,true);assert.equal(frame.props.referrerPolicy,'strict-origin-when-cross-origin');
  observer.callback([{isIntersecting:false}]);assert.equal(events.at(-1),'invitation-video-stop');assert.equal(find(render(),x=>x.type==='iframe'),undefined);
  find(render(),x=>x.type==='button').props.onClick();document.hidden=true;listeners.get('visibilitychange')();assert.equal(find(render(),x=>x.type==='iframe'),undefined);
  cleanup();assert.equal(observer.disconnected,true);assert.equal(listeners.size,0);
});

for(const theme of ['adat/warm-narrative','minimalist/noir-vow','elegant/twilight-castle','adat/insang-kencana','adat/prada-melati'])test(`${theme} pauses background music when the YouTube player starts and releases its listener`,()=>{
  const effects=[],listeners=new Map();let pauses=0;
  const hooks={...React,useState:initial=>[initial,()=>{}],useRef:()=>({current:null}),useEffect:effect=>effects.push(effect)};
  class Audio{play(){return Promise.resolve();}pause(){pauses++;}addEventListener(){}removeEventListener(){}}
  const document={addEventListener(type,fn){listeners.set(type,fn);},removeEventListener(type,fn){assert.equal(listeners.get(type),fn);listeners.delete(type);}};
  const component=loader({react:hooks,'../../../../../../_shared/lib/useInvitationReducedMotion':{useDecorativeReducedMotion:()=>true},'framer-motion':{motion:{div:'div'},m:{div:'div'},AnimatePresence:'div',useReducedMotion:()=>true},'@/lib/invitation-media':{invitationMusic:value=>'/music/'+value,invitationPhoto:value=>'/photos/'+value}},{Audio,document,process:{env:{}},setTimeout:()=>1,clearTimeout:()=>{}})(path.resolve(`resources/invitations/themes/${theme}/src/components/${theme.endsWith('prada-melati')?'':'shared/'}MusicPlayer.tsx`)).default;
  component({music:{src:'/music/demo.mp3'},src:'/music/demo.mp3'});const cleanup=effects[0]();listeners.get('invitation-video-play')();assert.equal(pauses,1);cleanup();assert.equal(pauses,2);assert.equal(listeners.size,0);
});
