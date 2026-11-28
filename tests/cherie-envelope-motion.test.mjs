import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('resources/invitations/themes/elegant/cherie-rouge-scroll/public/opening.js','utf8');
function setup(width,height,paperHeight=330,scrollTop=0){
 const window={};vm.runInNewContext(source,{window});
 const values={},letter={style:{},getBoundingClientRect:()=>({width:Math.min(300,width*.76),height:paperHeight})},viewport={style:{}};
 const envelope={getBoundingClientRect:()=>({top:height*.42,bottom:height*.42+width*.5})};
 const opening={clientWidth:width,clientHeight:height,scrollTop,style:{setProperty:(key,value)=>values[key]=value},getBoundingClientRect:()=>({top:0}),querySelector:selector=>({'[data-cherie-envelope]':envelope,'[data-cherie-letter-viewport]':viewport,'[data-cherie-letter]':letter})[selector]};
 return{api:window.RimbaCherieOpening,opening,values,letter,viewport};
}

test('the extracted letter fits the viewport and its final paper plane covers every edge',()=>{
 for(const [width,height,paperHeight] of [[320,640,300],[390,844,330],[396,861,330],[768,1024,330],[375,640,780]]){
  const app=setup(width,height,paperHeight),timing=app.api.prepare(app.opening);
  assert.ok(timing.revealDelay<timing.finishDelay);
  assert.ok(Object.values(app.values).every(value=>Number.isFinite(parseFloat(value))));
  const cardWidth=Math.min(300,width*.76),lift=Number(app.values['--cr-lift-scale']),fill=Number(app.values['--cr-fill-scale']);
  assert.ok(cardWidth*lift<=width*.82+.01);assert.ok(paperHeight*lift<=height*.62+.01);
  assert.ok(cardWidth*fill>=width);assert.ok(paperHeight*fill>=height);
  const finalCenter=parseFloat(app.letter.style.top)+paperHeight/2+parseFloat(app.values['--cr-fill-y']);
  assert.ok(Math.abs(finalCenter-height/2)<.01);
  const combinedTravel=parseFloat(app.values['--cr-lift-y'])+parseFloat(app.values['--cr-approach-y']);
  assert.ok(Math.abs(combinedTravel-parseFloat(app.values['--cr-fill-y']))<.01,'overlapping extraction and approach must land at the same viewport centre');
 }
});

test('a scrolled cover anchors the paper stage to the visible viewport',()=>{
 const app=setup(375,640,780,240);app.api.prepare(app.opening);
 assert.equal(app.viewport.style.top,'240px');assert.equal(app.viewport.style.height,'640px');
});

test('missing or zero-sized artwork falls back without invalid animation coordinates',()=>{
 const app=setup(0,640);assert.equal(app.api.prepare(app.opening),null);
 assert.equal(app.api.prepare(null),null);assert.equal(Object.keys(app.values).length,0);
});
