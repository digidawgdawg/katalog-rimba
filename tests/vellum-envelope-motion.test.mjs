import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('public/assets/vellum-opening.js','utf8');
function setup(width,height,paperHeight=320,scrollTop=0){
 const window={};vm.runInNewContext(source,{window});
 const values={},paperWidth=Math.min(280,width*.76);
 const letter={style:{},getBoundingClientRect:()=>({width:paperWidth,height:paperHeight})},viewport={style:{}};
 const envelope={getBoundingClientRect:()=>({width:width-48,top:height*.42,bottom:height*.42+(width-48)*.684})};
 const opening={clientWidth:width,clientHeight:height,scrollTop,style:{setProperty:(key,value)=>values[key]=value},getBoundingClientRect:()=>({top:0}),querySelector:selector=>({'[data-vellum-envelope]':envelope,'[data-vellum-letter-viewport]':viewport,'[data-vellum-letter]':letter})[selector]};
 return{api:window.RimbaVellumOpening,opening,values,letter,viewport,paperWidth};
}
test('the extracted paper fits short screens and expands to cover every edge without a centre jump',()=>{
 for(const [width,height,paperHeight] of [[320,568,300],[390,844,320],[396,861,320],[768,1024,320],[320,640,650]]){
  const app=setup(width,height,paperHeight),timing=app.api.prepare(app.opening);
  assert.ok(timing.revealDelay<timing.finishDelay);
  assert.ok(Object.values(app.values).every(value=>Number.isFinite(parseFloat(value))));
  const scale=Number(app.values['--vv-letter-scale']),fill=Number(app.values['--vv-letter-fill']);
  assert.ok(app.paperWidth*scale<=width-48);assert.ok(paperHeight*scale<=height*.62+.01);
  assert.ok(app.paperWidth*fill>=width);assert.ok(paperHeight*fill>=height);
  const finalCenter=parseFloat(app.letter.style.top)+paperHeight/2+parseFloat(app.values['--vv-letter-lift'])+parseFloat(app.values['--vv-letter-approach']);
  assert.ok(Math.abs(finalCenter-height/2)<.01);
 }
});
test('a scrolled opening pins the extraction to the current viewport',()=>{
 const app=setup(320,640,650,180);app.api.prepare(app.opening);
 assert.equal(app.viewport.style.top,'180px');assert.equal(app.viewport.style.height,'640px');
});
test('missing or zero sized paper uses the safe short handoff',()=>{
 const app=setup(0,640);assert.equal(app.api.prepare(app.opening),null);
 assert.equal(app.api.prepare(null),null);assert.equal(Object.keys(app.values).length,0);
});
test('the paper handoff completes only hero entrances, keeping ambient and later section motion intact',()=>{
 const app=setup(390,844),finished=[];
 const hero={getAnimations:()=>[{id:'rimba-master-enter',finish:()=>finished.push('hero')},{id:'rimba-master-ambient',finish:()=>finished.push('ambient')}]};
 app.opening.ownerDocument={querySelector:selector=>{assert.equal(selector,'[data-react-frame]');return{contentDocument:{querySelector:selector=>{assert.equal(selector,'#vv-cover');return hero}}}}};
 const sequence=app.api.prepare(app.opening);sequence.settle();assert.deepEqual(finished,['hero']);
});
