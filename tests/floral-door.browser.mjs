import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const {Browser,sleep}=await import(pathToFileURL(process.env.RIMBA_CDP_HELPER||path.join(os.homedir(),'.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs')).href);
const reduced=process.argv.includes('--reduced');
const templateId=process.argv.find(arg=>arg.startsWith('--template='))?.split('=')[1]||'pavilion-romance';
assert.ok(['pavilion-romance','emerald-bloom-scroll'].includes(templateId),'choose a master with painted double doors');
const widths=process.argv.filter(arg=>/^--width=\d+$/.test(arg)).map(arg=>Number(arg.split('=')[1]));
if(!widths.length)widths.push(320,390,768,1440);
const output=`storage/framework/testing/${templateId==='emerald-bloom-scroll'?'emerald':'pavilion'}-door`;fs.mkdirSync(output,{recursive:true});
const browser=await Browser.launch({extraArgs:['--no-sandbox','--disable-gpu']});let failed=0;
try{
 for(const width of widths){
  const label=`${width}${reduced?'-reduced':''}`,issues=[];let result=null;
  const page=await browser.newPage({width,height:844,mobile:width<768,reducedMotion:reduced});
  const check=(condition,message)=>{if(!condition)issues.push(message);};
  try{
   await page.send('Page.navigate',{url:`http://127.0.0.1:8000/preview/${templateId}`});
   let ready=false;
   for(let attempt=0;attempt<100;attempt++){
    ready=await page.eval(()=>{const button=document.querySelector('[data-opening-button]');return button&&!button.disabled&&[...document.querySelectorAll('[data-door-leaf] img')].every(img=>img.complete&&img.naturalWidth>0);});
    if(ready)break;await sleep(200);
   }
   assert.ok(ready,'painted doors and renderer are ready');
   await page.eval(()=>document.querySelector('[data-opening-button]').scrollIntoView({block:'center',behavior:'instant'}));
   await sleep(80);
   const closed=await page.eval(()=>{
    const gate=document.querySelector('[data-floral-door]'),bounds=gate.getBoundingClientRect(),images=[...gate.querySelectorAll('img')];
    // Hit testing sees the actual painted crop, even though production artwork ignores pointers.
    const previous=images.map(img=>img.style.pointerEvents);images.forEach(img=>img.style.pointerEvents='auto');
    const hits=fraction=>document.elementsFromPoint(bounds.left+bounds.width*fraction,Math.max(0,bounds.top)+Math.min(80,bounds.height*.1)).filter(e=>images.includes(e)).map(img=>img.closest('[data-door-leaf]').dataset.doorLeaf);
    const result={left:hits(.25),right:hits(.75),width:bounds.width};images.forEach((img,index)=>img.style.pointerEvents=previous[index]);return result;
   });
   check(closed.left.length===1&&closed.left[0]==='left','left panel must not paint the right panel image');
   check(closed.right.length===1&&closed.right[0]==='right','right panel must not paint the left panel image');
   await page.screenshot({path:`${output}/${label}-closed.jpg`,quality:86});
   const phases=[];
   if(!reduced){
    await page.eval(async()=>{
     const opening=document.querySelector('[data-react-opening]');opening.dataset.state='leaving';
     await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
     window.__floralDoorAnimations=document.getAnimations().filter(a=>a.effect?.target?.closest?.('[data-react-opening]'));
     window.__floralDoorAnimations.forEach(a=>{a.pause();a.currentTime=0;});
    });
    for(const time of [425,850,1700]){
     const phase=await page.eval(time=>{
      window.__floralDoorAnimations.forEach(a=>a.currentTime=time);
      const opening=document.querySelector('[data-react-opening]');
      const leaves=[...opening.querySelectorAll('[data-door-leaf]')].map(leaf=>{
       const style=getComputedStyle(leaf),matrix=new DOMMatrixReadOnly(style.transform),origin=style.transformOrigin.split(' ').map(parseFloat);
       const hingeX=leaf.dataset.doorLeaf==='left'?0:leaf.offsetWidth,hingeY=leaf.offsetHeight/2;
       const hinge=new DOMPoint(hingeX-origin[0],hingeY-origin[1],0).matrixTransform(matrix);
       return {side:leaf.dataset.doorLeaf,angle:Math.atan2(-matrix.m13,matrix.m11)*180/Math.PI,hinge:Math.hypot(hinge.x+origin[0]-hingeX,hinge.y+origin[1]-hingeY,hinge.z)};
      });
      return {time,leaves,background:getComputedStyle(opening).backgroundColor};
     },time);phases.push(phase);
     check(phase.leaves.every(leaf=>Math.abs(leaf.angle)<90),'panels must stay front-facing throughout their swing');
     check(Math.abs(phase.leaves[0].angle+phase.leaves[1].angle)<.5,'both leaves must swing together symmetrically');
     check(phase.leaves.every(leaf=>Math.abs(leaf.hinge)<1),'outer hinges must remain fixed');
     check(phase.background==='rgba(0, 0, 0, 0)','the open gap must reveal the invitation instead of an opaque cover');
     await page.screenshot({path:`${output}/${label}-${time}ms.jpg`,quality:86});
    }
    // Reset the visual sampling before exercising the real button and handoff timers.
    await page.eval(async()=>{
     const opening=document.querySelector('[data-react-opening]'),nodes=[opening,...opening.querySelectorAll('[data-door-leaf],.pavilion-opening-stems,.emerald-opening-garden,.rimba-opening-copy')];
     nodes.forEach(node=>node.style.transition='none');delete opening.dataset.state;getComputedStyle(opening).opacity;
     window.__floralDoorAnimations.forEach(a=>a.cancel());nodes.forEach(node=>node.style.removeProperty('transition'));
     await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
    });
   }
   await page.eval(()=>{
    window.__floralDoorAudit={start:performance.now(),opens:[]};
    document.querySelector('[data-opening-button]').addEventListener('click',()=>window.__floralDoorAudit.start=performance.now(),{capture:true,once:true});
    const frame=document.querySelector('[data-react-frame]');
    frame.contentWindow.addEventListener('message',event=>{if(event.data?.type==='RIMBA_RENDERER_OPEN')window.__floralDoorAudit.opens.push(performance.now()-window.__floralDoorAudit.start);});
   });
   const button=await page.eval(()=>{const rect=document.querySelector('[data-opening-button]').getBoundingClientRect();return{x:rect.x+rect.width/2,y:rect.y+rect.height/2};});
   for(let click=0;click<2;click++)for(const type of ['mousePressed','mouseReleased'])await page.send('Input.dispatchMouseEvent',{type,...button,button:'left',clickCount:1});
   let hidden=false;
   for(let attempt=0;attempt<65;attempt++){hidden=await page.eval(()=>document.querySelector('[data-react-opening]').hidden);if(hidden)break;await sleep(50);}
   const audit=await page.eval(()=>window.__floralDoorAudit);
   check(hidden,'cover must finish and unlock the invitation');
   check(audit.opens.length===1,'repeated taps must hand off content exactly once');
   check(audit.opens[0]<700,'the hero must start while the doors are opening');
   check(page.consoleErrors.length===0,'no JavaScript exceptions');
   result={pass:issues.length===0,templateId,width,reduced,closed,phases,audit,issues};
   fs.writeFileSync(`${output}/${label}.json`,JSON.stringify(result,null,2));
   if(issues.length)throw Error([...new Set(issues)].join('; '));
   console.log(`PASS ${templateId} door ${label}`);
  }catch(error){failed++;fs.writeFileSync(`${output}/${label}.json`,JSON.stringify(result??{pass:false,templateId,width,reduced,error:error.message},null,2));console.log(`FAIL ${templateId} door ${label}: ${error.message}`);}
  finally{await page.close();}
 }
}finally{await browser.close();}
process.exit(failed?1:0);
