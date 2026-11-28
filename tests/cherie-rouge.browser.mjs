import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {Browser,sleep} from '../../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';
const coverOnly=process.env.RIMBA_COVER_ONLY==='1';
const out=path.resolve('storage/framework/testing/cherie-rouge'+(coverOnly?'/envelope-motion':''));
fs.mkdirSync(out,{recursive:true});
const origin=process.env.RIMBA_REVIEW_ORIGIN||JSON.parse(fs.readFileSync(out+'/server.json','utf8').replace(/^\uFEFF/,'')).origin;
assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname));
process.env.TASTE_SKILL_TMP=out;
async function wait(page,fn){for(let n=0;n<200;n++){if(await page.eval(fn))return;await sleep(100)}throw Error('Preview did not reach expected state');}
async function section(page,id){await page.eval(id=>document.querySelector('[data-react-frame]').contentDocument.querySelector('[data-slide-id="'+id+'"]').scrollIntoView({behavior:'instant',block:'start'}),id);await sleep(7000);}
async function update(page,edit){await page.eval(edit=>{const s=JSON.parse(document.getElementById('rimba-renderer-config').textContent);document.querySelector('[data-react-frame]').contentWindow.postMessage({type:'RIMBA_RENDERER_CONFIG',channel:s.channel,config:{...s.config,...edit.config},mode:s.mode,style:{...s.style,...edit.style},videoUrl:s.videoUrl},s.origin)},edit);await sleep(300);}
const browser=await Browser.launch({extraArgs:['--no-sandbox','--disable-gpu']}),results=[];
try{
 for(const [width,height,reduced] of [[320,844,false],[390,844,false],[768,1024,false],[1440,900,false],[375,640,false],[390,844,true]]){
  const page=await browser.newPage({width,height,mobile:width<768,reducedMotion:reduced}),label=width+'-'+height+(reduced?'-reduced':'');
  try{
   await page.send('Page.navigate',{url:origin+'/preview/cherie-rouge-scroll?to=Nama+Tamu'});
   await wait(page,()=>!!document.querySelector('[data-opening-button]')&&!document.querySelector('[data-opening-button]').disabled);
   await sleep(reduced?200:4600);
   const opening=await page.eval(()=>{const c=document.querySelector('[data-cherie-opening]'),heading=c.querySelector('.cr-opening-heading'),welcome=c.querySelector('.cr-opening-welcome');return {width:c.clientWidth,scrollWidth:c.scrollWidth,headingBottom:heading.getBoundingClientRect().bottom,welcomeTop:welcome.getBoundingClientRect().top,paperHidden:getComputedStyle(document.querySelector('[data-cherie-letter-viewport]')).visibility==='hidden',art:c.querySelector('img').naturalWidth};});
   assert.ok(opening.art>0);assert.equal(opening.width,opening.scrollWidth);assert.ok(opening.welcomeTop>=opening.headingBottom-2);assert.equal(opening.paperHidden,true);
   await page.screenshot({path:out+'/opening-'+label+'.png'});
   if(width===375){await page.eval(()=>{for(const selector of ['.cr-opening-heading h1 span','.cr-opening-letter-names span']){const n=document.querySelectorAll(selector);n[0].textContent='Aluna Kirana Prameswari Widyastuti';n[1].textContent='Bima Adiputra Mahardika Kusuma';}});
    const long=await page.eval(()=>({bottom:document.querySelector('.cr-opening-heading').getBoundingClientRect().bottom,next:document.querySelector('.cr-opening-welcome').getBoundingClientRect().top}));assert.ok(long.next>long.bottom);}
   await page.eval(()=>document.querySelector('[data-opening-button]').scrollIntoView({behavior:'instant',block:'center'}));
   if(width===390&&!reduced){
    await page.send('Page.bringToFront');await page.send('Emulation.setFocusEmulationEnabled',{enabled:true});
    await page.eval(()=>document.querySelector('[data-opening-button]').focus());
    for(const type of ['rawKeyDown','char','keyUp'])await page.send('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13,...(type==='char'?{text:'\r',unmodifiedText:'\r'}:{})});
   }else if(width===320){
    const point=await page.eval(()=>{const r=document.querySelector('[data-cherie-envelope]').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height*.6};});
    await page.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await page.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else await page.eval(()=>document.querySelector('[data-opening-button]').click());
   if(coverOnly&&width===390&&!reduced){
    await sleep(1800);
    const handoff=await page.eval(()=>{const f=document.querySelector('[data-react-frame]');return{inert:f.inert,heroStarted:f.contentDocument.documentElement.dataset.rimbaOpening==='open',coverVisible:!document.querySelector('[data-react-opening]').hidden};});
    assert.equal(handoff.inert,true);assert.equal(handoff.heroStarted,true);assert.equal(handoff.coverVisible,true);
    await page.screenshot({path:out+'/overlap-live.png'});
   }
   await wait(page,()=>document.querySelector('[data-react-opening]').hidden);
   await sleep(reduced?200:7600);
   const hero=await page.eval(()=>{const f=document.querySelector('[data-react-frame]'),d=f.contentDocument,p=d.querySelector('[data-scroll-reader]'),cover=d.querySelector('[data-slide-id=cover]');return {sections:d.querySelectorAll('[data-slide-id]').length,width:p.clientWidth,scrollWidth:p.scrollWidth,visibleImages:[...d.querySelectorAll('.cr-cover-art img')].filter(i=>i.complete&&i.naturalWidth>0).length,alert:!!d.querySelector('[role=alert]'),inert:f.inert,atCover:f.contentWindow.location.hash==='#'+(cover.id||cover.dataset.slideId)&&p.scrollTop===0};});
   assert.equal(hero.sections,14);assert.equal(hero.width,hero.scrollWidth);assert.equal(hero.alert,false);assert.equal(hero.visibleImages,3);
   assert.equal(hero.inert,false);assert.equal(hero.atCover,true);
   await page.screenshot({path:out+'/hero-'+label+'.png'});
   if(width===390&&!reduced&&!coverOnly){
    for(const id of ['couple','lovestory','akad','resepsi','extras','dresscode','gallery','video','rsvp','gift','closing']){
     await section(page,id);await page.screenshot({path:out+'/'+id+'-'+label+'.png'});
     const geometry=await page.eval(id=>{const d=document.querySelector('[data-react-frame]').contentDocument,p=d.querySelector('[data-scroll-reader]'),s=d.querySelector('[data-slide-id="'+id+'"]');return{width:p.clientWidth,scrollWidth:p.scrollWidth,sectionWidth:s.clientWidth,broken:[...s.querySelectorAll('img')].filter(i=>i.complete&&!i.naturalWidth).length}},id);
     assert.equal(geometry.width,geometry.scrollWidth,id+' overflow');assert.equal(geometry.broken,0,id+' images');
    }
    await section(page,'gallery');
    const info=await page.eval(()=>{const d=document.querySelector('[data-react-frame]').contentDocument;return {originals:d.querySelectorAll('[data-cr-original]').length,loops:d.getAnimations().filter(a=>a.animationName==='cr-film-loop').map(a=>a.playState),top:d.querySelector('[data-scroll-reader]').scrollTop};});assert.equal(info.originals,6);assert.ok(info.loops.length===2);
    // Activate a clone after its originals have moved left; restored focus must be visible.
    await page.eval(()=>{const d=document.querySelector('[data-react-frame]').contentDocument,row=d.querySelector('.cr-film-row-0'),animation=d.getAnimations().find(a=>a.effect?.target===row.querySelector('.cr-film-strip'));if(animation)animation.currentTime=35000;row.querySelector('.cr-film-set[aria-hidden=true] button').click();});
    await wait(page,()=>document.querySelector('[data-react-frame]').contentDocument.querySelector('dialog').open);
    await page.screenshot({path:out+'/lightbox.png'});
    await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await wait(page,()=>!document.querySelector('[data-react-frame]').contentDocument.querySelector('dialog').open);
    const focus=await page.eval(()=>{const d=document.querySelector('[data-react-frame]').contentDocument,b=d.activeElement,r=b.getBoundingClientRect(),w=b.closest('.cr-film-window').getBoundingClientRect();return {target:b.hasAttribute('data-cr-original'),visible:r.right>w.left&&r.left<w.right,manual:b.closest('.cr-film-window').dataset.manual,top:d.querySelector('[data-scroll-reader]').scrollTop};});
    assert.equal(focus.target,true);assert.equal(focus.visible,true);assert.equal(focus.manual,'true');assert.equal(focus.top,info.top);
    const outsideRelease=await page.eval(()=>{const w=document.querySelector('[data-react-frame]').contentWindow,d=w.document,row=d.querySelector('.cr-film-row-1');row.dispatchEvent(new w.PointerEvent('pointerdown',{bubbles:true,pointerId:99,button:0,buttons:1}));d.body.dispatchEvent(new w.PointerEvent('pointerup',{bubbles:true,pointerId:99,button:0,buttons:0}));const button=row.querySelectorAll('[data-cr-original]')[2];button.focus({preventScroll:true});const r=button.getBoundingClientRect(),v=row.getBoundingClientRect();return{manual:row.dataset.manual,visible:r.right>v.left&&r.left<v.right};});
    assert.equal(outsideRelease.manual,'true');assert.equal(outsideRelease.visible,true);
    await update(page,{style:{animation:false}});
    const clones=await page.eval(()=>{const d=document.querySelector('[data-react-frame]').contentDocument;return [...d.querySelectorAll('.cr-film-set[aria-hidden=true]')].filter(n=>getComputedStyle(n).display!=='none').length;});assert.equal(clones,0);
    const base=await page.eval(()=>JSON.parse(document.getElementById('rimba-renderer-config').textContent).config.gallery);
    for(const count of [0,1,2,3,53]){await update(page,{config:{gallery:Array.from({length:count},(_,i)=>({...base[i%base.length],src:base[i%base.length].src+'#test-'+i}))},style:{animation:false}});const actual=await page.eval(()=>document.querySelector('[data-react-frame]').contentDocument.querySelectorAll('[data-cr-original]').length);assert.equal(actual,count);}
    await update(page,{style:{animation:false}});
    await section(page,'rsvp');
    await page.eval(()=>{const w=document.querySelector('[data-react-frame]').contentWindow,d=w.document,input=d.querySelector('#cr-name');Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(input,'Tamu Cherie');input.dispatchEvent(new w.Event('input',{bubbles:true}));input.dispatchEvent(new w.Event('change',{bubbles:true}));});
    await page.eval(()=>document.querySelector('[data-react-frame]').contentDocument.querySelector('.cr-rsvp form').requestSubmit());
    await wait(page,()=>document.querySelector('[data-react-frame]').contentDocument.querySelector('#cr-rsvp-feedback').textContent.includes('Simulasi berhasil'));
   }
   assert.deepEqual(page.consoleErrors,[]);results.push({label,pass:true,opening,hero});console.log('PASS '+label);
  }catch(error){results.push({label,pass:false,error:error.stack,console:page.consoleErrors});console.log('FAIL '+label+' '+error.stack);}finally{await page.close();}
 }
 // Use the actual cover composition for the 4:5 catalog thumbnail, with its own compact art direction.
 if(!coverOnly){const page=await browser.newPage({width:432,height:540});
 try{await page.goto(origin+'/assets/renderers/cherie-rouge-scroll/catalog-cover.html',{settleMs:1000});await page.eval(async()=>{await document.fonts.ready;const s=document.createElement('style');s.textContent='html,body,.app-shell,.content-scroll,.snap-container{width:432px!important;height:540px!important;min-height:540px!important}.cr-cover-static{height:540px!important;min-height:540px!important;padding:26px 35px!important;gap:12px!important}.cr-cover-static h1{font-size:42px!important}.cr-cover-static .cr-cover-art{height:245px!important}.cr-cover-title,.cr-cover>time{font-size:13px!important}';document.head.append(s);await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));});await page.screenshot({path:out+'/catalog-cover.png'});
  const runtime=createRequire(path.resolve('resources/js/build/package.json')),sharp=runtime('sharp');
  await sharp(out+'/catalog-cover.png').resize(1080,1350).jpeg({quality:91}).toFile('resources/invitations/themes/elegant/cherie-rouge-scroll/public/catalog-preview.jpg');
 }finally{await page.close();}}
}finally{await browser.close();fs.writeFileSync(out+'/browser-results.json',JSON.stringify(results,null,2));}
process.exit(results.some(r=>!r.pass)?1:0);
