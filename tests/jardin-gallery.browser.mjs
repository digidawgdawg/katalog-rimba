import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {Browser,sleep}=await import(pathToFileURL(process.env.RIMBA_CDP_HELPER||path.join(os.homedir(),'.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs')).href);
const origin=new URL(process.env.RIMBA_REVIEW_ORIGIN||'http://127.0.0.1:8000');
assert.ok(['127.0.0.1','localhost'].includes(origin.hostname),'Only a local review server may be used');
const output='storage/framework/testing/jardin-gallery';
fs.mkdirSync(output,{recursive:true});
process.env.TASTE_SKILL_TMP=path.resolve(output);
const browser=await Browser.launch({extraArgs:['--no-sandbox','--disable-gpu']});
let failed=0;
async function waitFor(page,fn){for(let n=0;n<100;n++){if(await page.eval(fn))return;await sleep(100)}throw Error('Timed out waiting for gallery');}
async function state(page){return page.eval(()=>{
 const d=document.querySelector('[data-react-frame]').contentDocument,g=d.querySelector('.jr-gallery'),track=g.querySelector('.jr-album-track'),first=track?.children[0],second=track?.children[1];
 const index=first&&second?Math.max(0,Math.min(track.children.length-1,Math.round((track.scrollLeft+track.clientWidth/2-first.offsetLeft-first.clientWidth/2)/(second.offsetLeft-first.offsetLeft)))):0;
 return {index,top:d.querySelector('[data-scroll-reader]').scrollTop,left:track?.scrollLeft??0,photos:g.querySelectorAll('[data-photo]').length,src:track?.children[index]?.querySelector('img')?.getAttribute('src'),text:g.textContent,error:!!g.querySelector('.jr-album-error'),dialog:!!g.querySelector('dialog[open]')};
});}
async function point(page,selector){return page.eval(selector=>{
 const f=document.querySelector('[data-react-frame]'),el=f.contentDocument.querySelector(selector);
 if(!el)throw Error('Missing '+selector);
 const a=el.getBoundingClientRect(),b=f.getBoundingClientRect();
 return{x:b.left+a.left+a.width/2,y:b.top+a.top+a.height/2};
},selector);}
async function click(page,selector){
 const p=await point(page,selector);
 for(const type of ['mousePressed','mouseReleased'])await page.send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
 await sleep(80);
}
async function key(page,key,code){for(const type of ['keyDown','keyUp'])await page.send('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:code,...(type==='keyDown'&&key==='Enter'?{text:'\r',unmodifiedText:'\r'}:{})});await sleep(60);}
async function focusTrack(page){await page.eval(()=>document.querySelector('[data-react-frame]').contentDocument.querySelector('.jr-album-track').focus({preventScroll:true}));}
async function update(page,{photos,locale='id'}){
 await page.eval(({photos,locale})=>{const settings=JSON.parse(document.getElementById('rimba-renderer-config').textContent);document.querySelector('[data-react-frame]').contentWindow.postMessage({type:'RIMBA_RENDERER_CONFIG',channel:settings.channel,config:{...settings.config,gallery:photos,locale},style:settings.style,mode:settings.mode,videoUrl:settings.videoUrl},settings.origin)},{photos,locale});
 await sleep(250);
}
try{
 for(const [width,height,reduced] of [[320,900,false],[390,900,false],[768,900,false],[1440,900,false],[390,700,false],[390,900,true]].filter(([w,h,r])=>!process.env.RIMBA_GALLERY_VIEWPORT||process.env.RIMBA_GALLERY_VIEWPORT===w+'-'+h+(r?'-reduced':''))){
  const label=width+'-'+height+(reduced?'-reduced':''),page=await browser.newPage({width,height,mobile:width<768,reducedMotion:reduced});
  try{
   await page.send('Page.navigate',{url:new URL('/preview/jardin-reverie-scroll',origin).href});
   await waitFor(page,()=>{const b=document.querySelector('[data-opening-button]');return !!b&&!b.disabled});
   await page.eval(()=>document.querySelector('[data-opening-button]').click());
   await waitFor(page,()=>document.querySelector('[data-react-opening]').hidden);
   await page.eval(()=>document.querySelector('[data-react-frame]').contentDocument.querySelector('[data-slide-id=gallery]').scrollIntoView({behavior:'instant',block:'start'}));
   await waitFor(page,()=>{const img=document.querySelector('[data-react-frame]').contentDocument.querySelector('.jr-album-zoom img');return img?.complete&&img.naturalWidth>0});
   await sleep(reduced?300:6500);
   const layout=await page.eval(()=>{
    const f=document.querySelector('[data-react-frame]'),d=f.contentDocument,g=d.querySelector('.jr-gallery'),track=g.querySelector('.jr-album-track'),print=track.children[0],r=print.getBoundingClientRect();
    const pane=d.querySelector('[data-scroll-reader]');
    return {width:g.clientWidth,readerWidth:pane.clientWidth,readerScrollWidth:pane.scrollWidth,printWidth:print.clientWidth,printLeft:r.left,printRight:g.clientWidth-r.right,photoTop:r.top,headingBottom:g.querySelector('h2').getBoundingClientRect().bottom,photoAspect:g.querySelector('.jr-album-zoom').clientWidth/g.querySelector('.jr-album-zoom').clientHeight,trackHeight:track.clientHeight,floralLayers:g.querySelectorAll('[data-jr-layer]').length,extraControls:g.querySelectorAll('.jr-album-nav-button,[role=tablist]').length,describedBy:track.getAttribute('aria-describedby'),broken:[...g.querySelectorAll('img')].filter(i=>i.complete&&!i.naturalWidth).length};
   });
   await page.screenshot({path:output+'/after-'+label+'.jpg',quality:88});
   assert.equal(layout.readerWidth,layout.readerScrollWidth,'album does not overflow the reader');
   assert.ok(Math.abs(layout.printLeft-layout.printRight)<12,'large print has balanced margins');
   assert.ok(layout.photoTop-layout.headingBottom<65,'photo follows its heading');
   assert.ok(Math.abs(layout.photoAspect-.8)<.01,'portrait prints keep a 4:5 crop');
   assert.ok(layout.printWidth>Math.min(layout.width,560)*.7,'photos remain large within the album');
   assert.ok(layout.floralLayers>=3);assert.equal(layout.extraControls,0);assert.equal(layout.broken,0);
   assert.equal(layout.describedBy,'jr-album-guide jr-album-position');
   const initial=await state(page);assert.equal(initial.index,0);assert.equal(initial.photos,5);
   await focusTrack(page);const top=initial.top;
   await key(page,'ArrowRight',39);assert.equal((await state(page)).index,1);
   await key(page,'ArrowRight',39);assert.equal((await state(page)).index,2);
   await key(page,'End',35);assert.equal((await state(page)).index,4);
   assert.equal((await state(page)).top,top,'keyboard travel leaves vertical reader position unchanged');
   const openingSrc=(await state(page)).src;
   await key(page,'Enter',13);await waitFor(page,()=>document.querySelector('[data-react-frame]').contentDocument.querySelector('dialog').open);
   assert.equal(await page.eval(()=>document.querySelector('[data-react-frame]').contentDocument.querySelector('dialog [data-gallery-image] img').getAttribute('src')),openingSrc);
   await key(page,'ArrowRight',39);
   assert.notEqual(await page.eval(()=>document.querySelector('[data-react-frame]').contentDocument.querySelector('dialog [data-gallery-image] img').getAttribute('src')),openingSrc);
   if(width===390&&height===900&&!reduced)await page.screenshot({path:output+'/lightbox.jpg',quality:88});
   await key(page,'Escape',27);await waitFor(page,()=>!document.querySelector('[data-react-frame]').contentDocument.querySelector('dialog').open);
   assert.ok(await page.eval(()=>document.querySelector('[data-react-frame]').contentDocument.activeElement.matches('.jr-album-zoom')),'lightbox restores focus');
   await focusTrack(page);await key(page,'Home',36);assert.equal((await state(page)).index,0);
   await key(page,'ArrowLeft',37);assert.equal((await state(page)).index,0,'first photo is a stable keyboard boundary');
   if(width===390&&height===900&&!reduced){
    // Real mouse drag must move the album without opening a photograph.
    const p=await point(page,'.jr-album-track'),albumTop=(await state(page)).top;
    await page.send('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',buttons:1,clickCount:1});
    for(let step=1;step<=6;step++)await page.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:p.x-step*25,y:p.y,button:'left',buttons:1});
    await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x-150,y:p.y,button:'left',buttons:0,clickCount:1});await sleep(350);
    assert.ok((await state(page)).left>0,'mouse drag scrolls large prints');assert.equal((await state(page)).dialog,false,'drag release does not enlarge');
    await focusTrack(page);await key(page,'Home',36);
    const t=await point(page,'.jr-album-track');
    await page.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:t.x+65,y:t.y}]});
    for(let step=1;step<=6;step++){await page.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:t.x+65-step*30,y:t.y}]});await sleep(30)}
    await page.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(350);
    assert.ok((await state(page)).left>0,'native touch swipe scrolls large prints');assert.equal((await state(page)).top,albumTop,'horizontal swipe leaves reader position unchanged');
    await focusTrack(page);await key(page,'Home',36);await click(page,'.jr-album-zoom');
    await waitFor(page,()=>document.querySelector('[data-react-frame]').contentDocument.querySelector('dialog').open);
    await key(page,'Escape',27);
    await page.eval(()=>document.querySelector('[data-react-frame]').contentDocument.querySelector('.jr-album-zoom img').dispatchEvent(new Event('error')));
    await waitFor(page,()=>!!document.querySelector('[data-react-frame]').contentDocument.querySelector('.jr-album-error'));
    await page.screenshot({path:output+'/image-error.jpg',quality:86});
    await click(page,'.jr-album-error button');await waitFor(page,()=>{const img=document.querySelector('[data-react-frame]').contentDocument.querySelector('.jr-album-zoom img');return img?.complete&&img.naturalWidth>0});assert.equal((await state(page)).error,false);
    assert.ok(await page.eval(()=>document.querySelector('[data-react-frame]').contentDocument.activeElement.matches('.jr-album-track')),'retry keeps focus in the album');
    await page.eval(()=>{const d=document.querySelector('[data-react-frame]').contentDocument;d.querySelectorAll('.jr-album-zoom img')[1].dispatchEvent(new Event('error'));d.querySelector('.jr-album-zoom').focus({preventScroll:true});});
    await waitFor(page,()=>!!document.querySelector('[data-react-frame]').contentDocument.querySelector('.jr-album-error'));
    await key(page,'ArrowRight',39);
    assert.ok(await page.eval(()=>document.querySelector('[data-react-frame]').contentDocument.activeElement.matches('.jr-album-error button')),'arrow travel focuses recovery instead of the previous photo');
    await key(page,'Enter',13);await waitFor(page,()=>!document.querySelector('[data-react-frame]').contentDocument.querySelector('.jr-album-error'));
    assert.equal((await state(page)).dialog,false,'keyboard recovery does not open a preceding photo');
    const photos=await page.eval(()=>JSON.parse(document.getElementById('rimba-renderer-config').textContent).config.gallery);
    await update(page,{photos:photos.slice(0,2),locale:'en'});assert.equal((await state(page)).photos,2);
    await focusTrack(page);await key(page,'Home',36);assert.ok((await state(page)).text.includes('Photo 1 of 2'));
    await key(page,'End',35);assert.equal((await state(page)).index,1);
    const many=Array.from({length:53},(_,i)=>({src:photos[i%photos.length].src+'#album-'+i,alt:'Gallery photo '+(i+1)}));
    await update(page,{photos:many});assert.equal((await state(page)).photos,53);
    await focusTrack(page);const updatedTop=(await state(page)).top;
    await key(page,'End',35);assert.equal((await state(page)).index,52);
    assert.equal((await state(page)).top,updatedTop,'keyboard travel in a long album leaves reader position unchanged');assert.ok((await state(page)).left>0);
    await update(page,{photos:[photos[0],{src:'javascript:alert(1)',alt:'Unsafe'}]});assert.equal((await state(page)).photos,1);
    await focusTrack(page);await key(page,'Home',36);assert.ok((await state(page)).text.includes('Sentuh foto untuk melihat utuh.'));
    await update(page,{photos:[]});assert.equal((await state(page)).photos,0);assert.ok((await state(page)).text.includes('Foto akan ditampilkan di sini.'));
    await update(page,{photos});
   }
   assert.deepEqual(page.consoleErrors,[]);
   fs.writeFileSync(output+'/'+label+'.json',JSON.stringify({pass:true,width,height,reduced,layout,final:await state(page)},null,2));console.log('PASS '+label);
  }catch(error){failed++;fs.writeFileSync(output+'/'+label+'.json',JSON.stringify({pass:false,error:error.stack,consoleErrors:page.consoleErrors,state:await state(page)},null,2));console.log('FAIL '+label+': '+error.stack)}finally{await page.close()}
 }
}finally{await browser.close()}
process.exit(failed?1:0);
