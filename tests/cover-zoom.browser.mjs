import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {Browser,sleep}=await import(pathToFileURL(process.env.RIMBA_CDP_HELPER||path.join(os.homedir(),'.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs')).href);
const targets=['warm-narrative','soft-bloom','pavilion-romance','roseraie-scroll','emerald-bloom-scroll','celeste-amour','swan-reverie-scroll','vellum-vow-scroll','fleur-de-givre','jardin-soleil','bleuet-jardin-scroll'];
const refined=targets.slice(-3),args=process.argv.slice(2),reduced=args.includes('--reduced'),changeMotion=args.includes('--change-motion');
const film=args.includes('--film'),natural=film||args.includes('--natural');
const width=Number(args.find(arg=>arg.startsWith('--width='))?.split('=')[1]||390),keys=args.filter(arg=>!arg.startsWith('--'));
if(!keys.length)keys.push(...targets);
const output='storage/framework/testing/cover-zoom';fs.mkdirSync(output,{recursive:true});
const browser=await Browser.launch({extraArgs:['--no-sandbox','--disable-gpu']});let failed=0;
async function zoomState(page){return page.eval(()=>{
 const frame=document.querySelector('[data-react-frame]'),style=getComputedStyle(frame);
 return {phase:frame.dataset.contentMotion,scale:style.scale==='none'?1:Number(style.scale),hidden:document.querySelector('[data-react-opening]').hidden,audit:window.__zoomAudit};
});}
async function readerTop(page){return page.eval(()=>{
 const w=document.querySelector('[data-react-frame]').contentWindow,d=w.document;
 return ([...d.querySelectorAll('[data-scroll-reader],.content-scroll,.snap-container')].find(e=>/^(auto|scroll)$/.test(w.getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight+1)||d.scrollingElement).scrollTop;
});}
try{
 for(const key of keys){
  const page=await browser.newPage({width,height:844,mobile:width<768,reducedMotion:reduced}),label=`${key}-${width}${reduced?'-reduced':''}${changeMotion?'-motion-change':''}${natural?'-natural':''}`;
  const filmFrames=[];let stopFilm=null;
  try{
   await page.send('Page.navigate',{url:`http://127.0.0.1:8000/preview/${key}`});let ready=false;
   for(let attempt=0;attempt<100;attempt++){ready=await page.eval(()=>{const button=document.querySelector('[data-opening-button]');return !!button&&!button.disabled;});if(ready)break;await sleep(200);}
   assert.ok(ready,'cover waits for a ready renderer');await sleep(350);
   const layout=await page.eval(()=>{
    const opening=document.querySelector('[data-react-opening]'),button=opening.querySelector('[data-opening-button]'),rect=button.getBoundingClientRect();
    return {height:opening.clientHeight,scrollHeight:opening.scrollHeight,width:opening.clientWidth,scrollWidth:opening.scrollWidth,buttonHeight:rect.height,buttonBottom:rect.bottom,viewport:innerHeight};
   });
   await page.screenshot({path:`${output}/${label}-cover.jpg`,quality:86});
   assert.equal((await zoomState(page)).phase,undefined,'reader never zooms behind a closed cover');
   await page.eval(natural=>{
    const frame=document.querySelector('[data-react-frame]');window.__zoomAudit={starts:0,hiddenAtStart:null};
    frame.addEventListener('animationstart',event=>{
     if(event.target!==frame||event.animationName!=='rimba-invitation-zoom')return;
     window.__zoomAudit.starts++;window.__zoomAudit.hiddenAtStart=document.querySelector('[data-react-opening]').hidden;
     const animation=frame.getAnimations().find(a=>a.animationName==='rimba-invitation-zoom');
     window.__zoomAudit.duration=animation.effect.getTiming().duration;
     if(natural){
      window.__zoomAudit.samples=[];
      const sample=()=>{
       const rect=frame.getBoundingClientRect(),parent=frame.parentElement.getBoundingClientRect(),style=getComputedStyle(frame);
       const scale=style.scale==='none'?1:Number(style.scale);
       window.__zoomAudit.samples.push({scale,fullBleed:rect.left<=parent.left+1&&rect.right>=parent.right-1&&rect.top<=parent.top+1&&rect.bottom>=parent.bottom-1});
       if(frame.dataset.contentMotion!=='complete')requestAnimationFrame(sample);
      };sample();
     }else{animation.pause();animation.currentTime=animation.effect.getTiming().delay;}
     window.__readerZoom=animation;
    });
    document.querySelector('[data-opening-button]').scrollIntoView({block:'center',behavior:'instant'});
   },natural);await sleep(80);
   if(film){
    stopFilm=browser.on(page.sessionId,'Page.screencastFrame',event=>{
     page.send('Page.screencastFrameAck',{sessionId:event.sessionId}).catch(()=>{});
     if(filmFrames.length>=60)return;
     const filename=`${label}-film-${String(filmFrames.length).padStart(3,'0')}.jpg`;
     fs.writeFileSync(`${output}/${filename}`,Buffer.from(event.data,'base64'));
     filmFrames.push({filename,timestamp:event.metadata.timestamp});
    });
    await page.send('Page.startScreencast',{format:'jpeg',quality:72,maxWidth:768,maxHeight:844,everyNthFrame:5});
   }
   const button=await page.eval(()=>{const rect=document.querySelector('[data-opening-button]').getBoundingClientRect();return{x:rect.x+rect.width/2,y:rect.y+rect.height/2};});
   for(const type of ['mousePressed','mouseReleased'])await page.send('Input.dispatchMouseEvent',{type,...button,button:'left',clickCount:1});
   const expectsZoom=targets.includes(key)&&!reduced;
   for(let attempt=0;attempt<80;attempt++){const state=await zoomState(page);if(state.hidden&&(!expectsZoom||(natural?state.phase==='complete':state.audit.starts===1)))break;await sleep(100);}
   const start=await zoomState(page);assert.ok(start.hidden,'cover completes its departure');
   let wheelDuringZoom=null;
   if(expectsZoom&&natural){
    assert.equal(start.phase,'complete');assert.equal(start.audit.starts,1);assert.equal(start.audit.hiddenAtStart,false);
    assert.equal(start.audit.duration,800,'the camera settles without a second long intro');
    const samples=start.audit.samples;assert.ok(samples.length>=2);
    assert.ok(samples.every(s=>s.fullBleed&&s.scale>=.999&&s.scale<=1.05),'every real animation frame fills the viewport');
    assert.ok(samples.every((s,index)=>index===0||s.scale<=samples[index-1].scale+.0001),'natural playback never contracts and expands in two directions');
    assert.equal(start.scale,1);await page.screenshot({path:`${output}/${label}-complete.jpg`,quality:86});
   }else if(expectsZoom){
    assert.equal(start.phase,'zoom');assert.equal(start.audit.starts,1);assert.equal(start.audit.hiddenAtStart,false,'camera overlaps the cover instead of starting a second effect afterward');assert.ok(start.scale>1&&start.scale<=1.05,'camera uses a subtle full-bleed overscan');
    const coverage=await page.eval(()=>{const frame=document.querySelector('[data-react-frame]'),a=frame.getBoundingClientRect(),b=frame.parentElement.getBoundingClientRect();return a.left<=b.left+1&&a.right>=b.right-1&&a.top<=b.top+1&&a.bottom>=b.bottom-1;});
    assert.ok(coverage,'reader fills the viewport throughout the transition, without exposed borders');
    await page.screenshot({path:`${output}/${label}-zoom-start.jpg`,quality:84});
    await page.eval(()=>{window.__readerZoom.currentTime=window.__readerZoom.effect.getTiming().delay+200;});const middle=await zoomState(page);
    assert.ok(middle.scale<start.scale&&middle.scale>=1,'camera settles smoothly into its final full-size frame');
    await page.screenshot({path:`${output}/${label}-zoom-mid.jpg`,quality:84});
    const beforeWheel=await readerTop(page);await page.wheel(300);await sleep(180);wheelDuringZoom=(await readerTop(page))-beforeWheel;
    assert.ok(wheelDuringZoom>0,'a real wheel gesture scrolls the invitation while zoom is still running');
    if(changeMotion)await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    else await page.eval(()=>window.__readerZoom.finish());
    for(let attempt=0;attempt<30;attempt++){if((await zoomState(page)).phase==='complete')break;await sleep(100);}
    assert.equal((await zoomState(page)).phase,'complete');
    if(changeMotion)await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
   }else{
    assert.equal(start.audit.starts,0,'reduced motion and other masters have no camera animation');assert.equal(start.scale,1);
   }
   const scroll=await page.eval(()=>{
    const w=document.querySelector('[data-react-frame]').contentWindow,d=w.document;
    const reader=[...d.querySelectorAll('[data-scroll-reader],.content-scroll,.snap-container')].find(e=>/^(auto|scroll)$/.test(w.getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight+1)||d.scrollingElement;
    reader.style.scrollBehavior='auto';reader.scrollTop=reader.clientHeight;
    document.querySelector('[data-opening-button]').click();return {top:reader.scrollTop,width:reader.clientWidth,scrollWidth:reader.scrollWidth};
   });
   assert.ok(scroll.top>0,'reader scroll remains usable');assert.equal(scroll.width,scroll.scrollWidth,'no horizontal overflow');
   await sleep(120);assert.equal((await zoomState(page)).audit.starts,expectsZoom?1:0,'scroll and repeated taps never replay zoom');
   if(refined.includes(key)){
    assert.ok(layout.scrollWidth<=layout.width+1,'cover has no horizontal overflow');
    assert.ok(layout.scrollHeight<=layout.height+1,'normal cover copy fits its viewport');
    assert.ok(layout.buttonHeight>=44&&layout.buttonBottom<=layout.viewport,'open control stays visible and touchable');
   }
   assert.deepEqual(page.consoleErrors,[],'no JavaScript exceptions');
   fs.writeFileSync(`${output}/${label}.json`,JSON.stringify({pass:true,key,width,reduced,changeMotion,natural,filmFrames,layout,start,final:await zoomState(page),wheelDuringZoom,scroll},null,2));console.log(`PASS ${label}`);
  }catch(error){failed++;fs.writeFileSync(`${output}/${label}.json`,JSON.stringify({pass:false,key,width,reduced,changeMotion,natural,filmFrames,error:error.message,consoleErrors:page.consoleErrors},null,2));console.log(`FAIL ${label}: ${error.message}`);}
  finally{if(stopFilm){await page.send('Page.stopScreencast').catch(()=>{});stopFilm();}await page.close();}
 }
}finally{await browser.close();}
process.exit(failed?1:0);
