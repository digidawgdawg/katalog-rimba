import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const root=path.resolve(import.meta.dirname,'..');
const runtime=createRequire(path.join(root,'resources/js/build/package.json'));
const React=runtime('react'),ts=runtime('typescript');

function album({reduced=false,animation='on'}={}) {
 const refs=[],opened=[],scrolls=[],focused=[],cache=new Map(),captured=new Set(),attributes=new Map();
 const hooks={...React,useRef:value=>{const ref={current:value};refs.push(ref);return ref;},useState:value=>[value,()=>{}]};
 function load(file){
  if(cache.has(file))return cache.get(file).exports;
  const module={exports:{}};cache.set(file,module);
  const require=name=>{
   if(name==='react')return hooks;
   if(!name.startsWith('.'))return runtime(name);
   const target=path.resolve(path.dirname(file),name);
   const filename=[target,target+'.tsx',target+'.ts',target+'.mjs'].find(item=>fs.existsSync(item)&&fs.statSync(item).isFile());
   if(!filename)throw Error('Missing '+name);return load(filename);
  };
  const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  vm.runInNewContext(source,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{}}});return module.exports;
 }
 const component=load(path.join(root,'resources/invitations/themes/floral/jardin-reverie-scroll/src/components/sections/GallerySection.tsx')).PhotoAlbum;
 const photos=[0,1,2].map(index=>({src:'/photos/'+index+'.jpg',alt:'Foto '+index}));
 const tree=component({photos,locale:'id',openPhoto:(...args)=>opened.push(args)});
 const track=React.Children.toArray(tree.props.children).find(item=>item.type==='ul');
 const buttons=photos.map((_,index)=>({index,focus:()=>focused.push(index)}));
 const node={scrollLeft:0,clientWidth:320,children:photos.map((_,index)=>({offsetLeft:28+index*282,clientWidth:264,querySelector:()=>buttons[index]})),
  setAttribute:(key,value)=>attributes.set(key,value),removeAttribute:key=>attributes.delete(key),setPointerCapture:id=>captured.add(id),hasPointerCapture:id=>captured.has(id),releasePointerCapture:id=>captured.delete(id),
  ownerDocument:{defaultView:{matchMedia:()=>({matches:reduced})}},closest:()=>({getAttribute:()=>animation}),scrollTo(options){scrolls.push(options);this.scrollLeft=options.left;}};
 refs[0].current=node;
 const event=overrides=>({currentTarget:node,target:node,pointerType:'mouse',pointerId:1,isPrimary:true,button:0,buttons:1,clientX:200,clientY:50,prevented:false,stopped:false,preventDefault(){this.prevented=true;},stopPropagation(){this.stopped=true;},...overrides});
 return {track,node,buttons,opened,scrolls,focused,captured,attributes,event};
}

test('mouse dragging scrolls the album, releases capture and does not enlarge a photograph accidentally',()=>{
 const h=album();h.track.props.onPointerDown(h.event());
 const move=h.event({clientX:80});h.track.props.onPointerMove(move);
 assert.equal(h.node.scrollLeft,120);assert.equal(move.prevented,true);assert.equal(h.captured.size,1);
 h.track.props.onPointerUp();assert.equal(h.captured.size,0);assert.equal(h.attributes.has('data-album-dragging'),false);
 const click=h.event();h.track.props.onClickCapture(click);assert.equal(click.prevented,true);assert.equal(click.stopped,true);assert.equal(h.opened.length,0);
 const tap=h.event();h.track.props.onClickCapture(tap);assert.equal(tap.prevented,false);
});

test('touch swipes and vertical pointer movements stay native and never cancel reader scrolling',()=>{
 const h=album();const touch=h.event({pointerType:'touch'});
 h.track.props.onPointerDown(touch);h.track.props.onPointerMove(h.event({pointerType:'touch',clientX:20}));h.track.props.onPointerUp();
 assert.equal(h.node.scrollLeft,0);assert.equal(h.captured.size,0);assert.equal(touch.prevented,false);
 h.track.props.onPointerDown(h.event());const vertical=h.event({clientX:198,clientY:150});h.track.props.onPointerMove(vertical);
 assert.equal(vertical.prevented,false);assert.equal(h.node.scrollLeft,0);
});

test('keyboard movement centers the correct photo, supports first/last, and Enter enlarges the visible print',()=>{
 const h=album();const right=h.event({key:'ArrowRight'});h.track.props.onKeyDown(right);
 assert.equal(right.prevented,true);assert.equal(right.stopped,true);assert.equal(h.scrolls.at(-1).left,282);
 h.track.props.onKeyDown(h.event({key:'End',target:h.buttons[1]}));assert.equal(h.scrolls.at(-1).left,564);assert.equal(h.focused.at(-1),2);
 h.track.props.onKeyDown(h.event({key:'Enter'}));assert.equal(h.opened[0][0],2);assert.equal(h.opened[0][1],h.buttons[2]);
 h.track.props.onKeyDown(h.event({key:'Home'}));assert.equal(h.scrolls.at(-1).left,0);
});

test('keyboard travel settles immediately regardless of decoration settings so quick keys never lose a step',()=>{
 for(const options of [{reduced:true},{animation:'off'}]){
  const h=album(options);h.track.props.onKeyDown(h.event({key:'ArrowRight'}));assert.equal(h.scrolls[0].behavior,'instant');
 }
 const h=album();
 h.track.props.onKeyDown(h.event({key:'ArrowRight'}));h.track.props.onKeyDown(h.event({key:'ArrowRight'}));
 assert.equal(h.scrolls[0].behavior,'instant');assert.equal(h.scrolls[1].left,564);
 h.track.props.onKeyDown(h.event({key:'Enter'}));assert.equal(h.opened[0][0],2);
});

test('a released mouse button and cancellation clear dragging so the next touch remains clickable',()=>{
 const h=album();h.track.props.onPointerDown(h.event());h.track.props.onPointerMove(h.event({clientX:80}));
 h.track.props.onPointerMove(h.event({buttons:0}));assert.equal(h.captured.size,0);
 h.track.props.onPointerCancel();h.track.props.onPointerDown(h.event({pointerType:'touch'}));
 const tap=h.event({pointerType:'touch'});h.track.props.onClickCapture(tap);assert.equal(tap.prevented,false);
});

test('keyboard travel focuses a failed print recovery button and falls back to the track when needed',()=>{
 const h=album(),focuses=[];
 const retry={focus:options=>focuses.push(['retry',options.preventScroll])};
 h.node.children[1].querySelector=selector=>selector.includes('.jr-album-error')?retry:null;
 h.track.props.onKeyDown(h.event({key:'ArrowRight',target:h.buttons[0]}));
 assert.equal(focuses[0][0],'retry');assert.equal(focuses[0][1],true);assert.equal(h.node.scrollLeft,282);
 h.node.children[2].querySelector=()=>null;h.node.focus=options=>focuses.push(['track',options.preventScroll]);
 h.track.props.onKeyDown(h.event({key:'ArrowRight',target:retry}));
 assert.equal(focuses[1][0],'track');assert.equal(focuses[1][1],true);assert.equal(h.node.scrollLeft,564);
});

test('retry restores focus to the album before replacing the failed-photo control',()=>{
 const h=album(),item=React.Children.toArray(h.track.props.children)[0].props.children;
 const failed=item.type({...item.props,photo:{src:'',alt:'Unavailable photo'}});
 const retry=React.Children.toArray(failed.props.children).find(node=>node.type==='button'),focuses=[];
 h.node.focus=options=>focuses.push(options.preventScroll);
 retry.props.onClick({currentTarget:{closest:selector=>selector==='.jr-album-track'?h.node:null}});
 assert.deepEqual(focuses,[true]);
});
