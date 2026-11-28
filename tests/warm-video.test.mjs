import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const runtime=createRequire(path.resolve('resources/js/build/package.json'));
const ts=runtime('typescript'),filename='resources/invitations/themes/adat/warm-narrative/src/components/shared/WarmFilmPlayer.tsx';
function harness({native=true,observation=true}={}){
  const listeners=new Map(),events=[],observers=[],cleanups=[],reader={};
  const video={paused:false,pauses:0,pause(){this.pauses++;this.paused=true},closest:s=>s==='.snap-container'?reader:null};
  const document={hidden:false,addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name),dispatchEvent:event=>events.push(event.type)};
  const react={...runtime('react'),useRef:()=>({current:native?video:null}),useEffect:fn=>{const clean=fn();if(clean)cleanups.push(clean)}};
  const module={exports:{}};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(filename,'utf8'),{fileName:filename,compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,{module,exports:module.exports,require:name=>name==='react'?react:name==='react/jsx-runtime'?runtime(name):{default:()=>null,__esModule:true},document,CustomEvent:class{constructor(type){this.type=type}},IntersectionObserver:observation?class{constructor(callback,options){this.callback=callback;this.options=options;observers.push(this)}observe(node){this.node=node}disconnect(){this.disconnected=true}}:undefined});
  const props={src:'/our-film.webm',controls:true,playsInline:true,onLoadedMetadata:()=>{},onPlay:()=>events.push('customer-play'),onPause:()=>events.push('customer-pause')};
  const tree=module.exports.default(props);return{tree,props,video,reader,document,listeners,events,observers,cleanup:()=>cleanups.forEach(fn=>fn())};
}
test('the native film pauses outside its reader and releases observers and listeners',()=>{const h=harness();assert.equal(h.observers[0].options.root,h.reader);assert.equal(h.observers[0].node,h.video);h.observers[0].callback([{isIntersecting:false}]);assert.equal(h.video.pauses,1);h.video.paused=false;h.document.hidden=true;h.listeners.get('visibilitychange')();assert.equal(h.video.pauses,2);h.cleanup();assert.equal(h.listeners.size,0);assert.equal(h.observers[0].disconnected,true)});
test('native playback hands off music while retaining controls, metadata and customer callbacks',()=>{const h=harness();h.tree.props.onPlay({});h.tree.props.onPause({});assert.deepEqual(h.events,['invitation-video-play','customer-play','invitation-video-stop','customer-pause']);assert.equal(h.tree.props.controls,true);assert.equal(h.tree.props.autoPlay,undefined);assert.equal(h.tree.props.onLoadedMetadata,h.props.onLoadedMetadata);h.cleanup()});
test('YouTube keeps its shared lifecycle and native playback tolerates a missing observer',()=>{const remote=harness({native:false});assert.equal(remote.observers.length,0);assert.equal(remote.listeners.size,0);remote.cleanup();const fallback=harness({observation:false});fallback.document.hidden=true;fallback.listeners.get('visibilitychange')();assert.equal(fallback.video.paused,true);fallback.cleanup()});

test('ended, failed and detached native films release scenery without dropping customer handlers',()=>{
  const h=harness();let ended=0,failed=0;
  h.props.onEnded=()=>ended++;h.props.onError=()=>failed++;
  h.tree.props.onEnded({});h.tree.props.onError({});
  assert.equal(ended,1);assert.equal(failed,1);assert.deepEqual(h.events,['invitation-video-stop','invitation-video-stop']);
  h.tree.props.onPlay({});h.cleanup();assert.equal(h.events.at(-1),'invitation-video-stop');
});
