import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import {pathToFileURL} from 'node:url';
const {Browser,sleep}=await import(pathToFileURL(process.env.RIMBA_CDP_HELPER||path.join(os.homedir(),'.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs')).href);
import {shouldApplyMasterMotion} from '../resources/invitations/_shared/lib/master-motion-policy.mjs';
const args=process.argv.slice(2),reducedMotion=args.includes('--reduced'),lifecycle=args.includes('--lifecycle'),width=Number(args.find(a=>a.startsWith('--width='))?.split('=')[1]||390);
const definitions=[...fs.readFileSync('resources/js/build/build-renderers.mjs','utf8').matchAll(/^    '([^']+)': \{ path: '([^']+)'/gm)].map(m=>m[1]);
const keys=args.filter(a=>!a.startsWith('--'));if(!keys.length)keys.push(...definitions.filter(shouldApplyMasterMotion));
const output='storage/framework/testing/master-motion';fs.mkdirSync(output,{recursive:true});
const browser=await Browser.launch({extraArgs:['--no-sandbox','--disable-gpu']});let failed=0;
async function hostUnlistedMaster(page,key){
 await page.send('Page.navigate',{url:'http://127.0.0.1:8000/preview/forma-vow-scroll'});
 for(let i=0;i<100;i++){if(await page.eval(()=>{const b=document.querySelector('.rimba-opening-button');return !!b&&!b.disabled;}))break;await sleep(200);}
 const definition=[...fs.readFileSync('resources/js/build/build-renderers.mjs','utf8').matchAll(/^    '([^']+)': \{ path: '([^']+)'/gm)].find(m=>m[1]===key);
 const sample=JSON.parse(fs.readFileSync(`resources/invitations/themes/${definition[2]}/invitation.config.json`,'utf8'));
 function local(value){if(typeof value==='string')return value.replace(/^\/(images|audio|video)\//,`/assets/renderers/${key}/$1/`);if(Array.isArray(value))return value.map(local);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,local(v)]));return value;}
 await page.eval(({key,config})=>{
  const frame=document.querySelector('[data-react-frame]'),script=document.getElementById('rimba-renderer-config'),settings=JSON.parse(script.textContent);
  settings.config=config;settings.mode='catalog';settings.style={animation:null,decorations:true};settings.videoUrl=null;settings.testHarness=true;script.textContent=JSON.stringify(settings);
  window.addEventListener('message',event=>{if(event.source!==frame.contentWindow||event.origin!==location.origin||event.data?.channel!==settings.channel||event.data.type!=='RIMBA_RENDERER_READY')return;event.stopImmediatePropagation();frame.contentWindow.postMessage({type:'RIMBA_RENDERER_CONFIG',channel:settings.channel,config,mode:settings.mode,style:settings.style,videoUrl:null},location.origin);},true);
  const url=new URL(frame.src);url.pathname='/renderers/'+key;frame.src=url.href;
 },{key,config:local(sample)});
}
async function state(page){return page.eval(()=>{
 const d=document.querySelector('[data-react-frame]').contentDocument,r=d.querySelector('[data-master-contract]');
 const p=d.defaultView.__masterReader();
 const nodes=[...d.querySelectorAll('[data-slide-id]')],sections=nodes.length?nodes:[...d.querySelectorAll('section[id]')];
 const known=['cover','greeting','couple','video','lovestory','akad','resepsi','gallery','rsvp','gift','rundown','agenda','turut','closing','dresscode'];
 const ids=[...new Set(sections.map(e=>{const id=e.dataset.slideId||e.id;return known.find(k=>id===k||id.endsWith('-'+k));}).filter(Boolean))];
 const pending=[...r.querySelectorAll('*')].filter(e=>[...e.attributes].some(a=>/^data-.*(?:state|reveal)$/.test(a.name)&&a.value==='pending')).length;
 return{contract:r.dataset.masterContract,motion:r.dataset.masterMotion,reduced:r.dataset.masterReduced,width:p.clientWidth,scrollWidth:p.scrollWidth,sections:ids,pending,assets:r.querySelectorAll('[data-master-layer]').length,errors:[...r.querySelectorAll('[data-master-failure]')].map(e=>e.innerText)};
});}
async function configure(page,change){await page.eval(change=>{
 const f=document.querySelector('[data-react-frame]'),s=structuredClone(window.__masterOriginal);
 if(change.animation!==undefined)s.style={...s.style,animation:change.animation};
 for(const id of change.disabled||[])s.config.sections.enabled[id]=false;
 f.contentWindow.postMessage({type:'RIMBA_RENDERER_CONFIG',channel:new URL(f.src).searchParams.get('channel'),config:s.config,mode:s.mode,style:s.style,videoUrl:s.videoUrl},location.origin);
},change);await sleep(250);}
async function scrollTo(page,last){await page.eval(last=>{
 const d=document.querySelector('[data-react-frame]').contentDocument,p=d.defaultView.__masterReader();
 const sections=[...p.querySelectorAll('[data-slide-id]')];if(!sections.length)sections.push(...p.querySelectorAll('section[id]'));
 const target=last?sections.at(-1):sections[0];p.style.scrollBehavior='auto';target.scrollIntoView({block:'start',behavior:'instant'});
},last);await sleep(140);}
try{
 for(const key of keys){
  const label=`${key}-${width}${reducedMotion?'-reduced':''}`;
  const page=await browser.newPage({width,height:844,mobile:width<768,reducedMotion});
  try{
   await page.send('Page.navigate',{url:`http://127.0.0.1:8000/preview/${key}`});let ready=false;
   await sleep(200);
   if(await page.eval(()=>!document.querySelector('[data-react-frame]')&&document.body?.innerText.includes('Not Found')))await hostUnlistedMaster(page,key);
   for(let i=0;i<120;i++){ready=await page.eval(expected=>{const b=document.querySelector('.rimba-opening-button'),d=document.querySelector('[data-react-frame]')?.contentDocument;return Boolean(b&&!b.disabled&&d?.querySelector('[data-master-contract]')?.dataset.masterContract===expected&&d.querySelector('[data-scroll-reader],.content-scroll,.snap-container'));},key);if(ready)break;await sleep(250);}
   assert.ok(ready,'master ready behind the cover');
   await page.eval(()=>{window.__masterOriginal=JSON.parse(document.getElementById('rimba-renderer-config').textContent);const w=document.querySelector('[data-react-frame]').contentWindow;w.__masterReader=()=>[...w.document.querySelectorAll('[data-scroll-reader],.content-scroll,.snap-container')].find(e=>/^(auto|scroll)$/.test(w.getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight+1)||w.document.scrollingElement;});
   assert.equal((await state(page)).motion,'paused','artwork waits for tap');
   await page.eval(()=>document.querySelector('.rimba-opening-button').scrollIntoView({block:'center',behavior:'instant'}));await sleep(80);
   const button=await page.eval(()=>{const r=document.querySelector('.rimba-opening-button').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};});
   for(const type of ['mousePressed','mouseReleased'])await page.send('Input.dispatchMouseEvent',{type,...button,button:'left',clickCount:1});
   for(let i=0;i<60;i++){if(await page.eval(()=>document.querySelector('[data-react-frame]').contentDocument.documentElement.dataset.rimbaOpening!=='closed'))break;await sleep(100);}
   await sleep(reducedMotion?300:600);
   const first=await state(page);assert.equal(first.contract,key);assert.equal(first.width,first.scrollWidth,'reader has no horizontal overflow');
   if(reducedMotion)assert.equal(first.reduced,'true');else assert.equal(first.motion,'running');
   let ambientLifecycle=null;
   if(lifecycle&&!reducedMotion){
    ambientLifecycle=await page.eval(async()=>{
     const w=document.querySelector('[data-react-frame]').contentWindow,d=w.document,r=d.querySelector('[data-master-contract]'),wait=ms=>new Promise(resolve=>w.setTimeout(resolve,ms));
     const animation=r.getAnimations({subtree:true}).find(a=>a.effect.getTiming().iterations===Infinity&&a.playState==='running');
     if(!animation)return {available:false};
     d.dispatchEvent(new w.CustomEvent('invitation-video-play'));await wait(100);
     const paused=animation.playState==='paused',time=animation.currentTime;await wait(180);const held=animation.currentTime===time;
     d.dispatchEvent(new w.CustomEvent('invitation-video-stop'));await wait(120);
     const resumed=animation.playState==='running'&&animation.currentTime>=time;
     const dialog=d.createElement('dialog');r.append(dialog);dialog.showModal();await wait(100);const modalPaused=animation.playState==='paused';
     dialog.close();dialog.remove();await wait(120);
     return {available:true,paused,held,resumed,modalPaused,modalResumed:animation.playState==='running'};
    });
    assert.ok(ambientLifecycle.available&&ambientLifecycle.paused&&ambientLifecycle.held&&ambientLifecycle.resumed&&ambientLifecycle.modalPaused&&ambientLifecycle.modalResumed,'real ambient clock survives video and modal handoffs');
   }
   await page.eval(()=>{const w=document.querySelector('[data-react-frame]').contentWindow,cover=w.document.querySelector('[data-slide-id="cover"],section[id$="-cover"],section#cover');w.__masterCoverAssets=[...cover.querySelectorAll('[data-master-layer]')];});
   await scrollTo(page,true);const moved=await page.eval(()=>document.querySelector('[data-react-frame]').contentWindow.__masterReader().scrollTop);assert.ok(moved>0,'scroll is not blocked by artwork');
   await sleep(reducedMotion?100:800);await scrollTo(page,false);await sleep(reducedMotion?120:4200);
   assert.ok(await page.eval(()=>{const w=document.querySelector('[data-react-frame]').contentWindow;return w.__masterCoverAssets.every(e=>e.isConnected&&e.dataset.masterEntrance!=='pending');}),'return keeps asset identity and final entrance');
   await page.screenshot({path:`${output}/${label}-cover.jpg`,quality:83});
   const disabled=['video','gallery','lovestory'].filter(id=>first.sections.includes(id));
   await configure(page,{disabled,animation:false});
   // React section removal and the theme's reveal effect may settle on different frames.
   for(let attempt=0;attempt<20;attempt++){const value=await state(page);if(value.reduced==='true'&&value.pending===0)break;await sleep(100);}
   const off=await state(page);assert.equal(off.reduced,'true');assert.equal(off.pending,0,'disabled motion exposes pending content');
   assert.ok(disabled.every(id=>!off.sections.includes(id)),`disabled sections stay absent: ${disabled}`);
   await scrollTo(page,true);await page.screenshot({path:`${output}/${label}-static.jpg`,quality:83});
   if(!reducedMotion){
    await configure(page,{disabled,animation:true});await scrollTo(page,false);
    assert.ok(await page.eval(()=>{const w=document.querySelector('[data-react-frame]').contentWindow;return w.document.documentElement.dataset.rimbaAmbient==='on'&&w.__masterCoverAssets.every(e=>!e.isConnected||e.dataset.masterEntrance!=='pending');}),'restoring animation resumes ambient without replaying the cover');
   }
   // Exercise a real report UI without changing any files or submitting RSVP.
   const photo=await page.eval(()=>{const d=document.querySelector('[data-react-frame]').contentDocument,e=[...d.querySelectorAll('img[alt]')].find(e=>e.alt);if(!e)return false;e.dispatchEvent(new d.defaultView.Event('error'));return true;});
   if(photo){await sleep(180);assert.ok(await page.eval(()=>{const d=document.querySelector('[data-react-frame]').contentDocument;return !!d.querySelector('[data-master-failure] textarea')&&!d.querySelector('[data-master-failure] a[href*="wa.me"]');}),'media report has copy fallback without a fabricated WhatsApp number');}
   if(photo&&lifecycle){
    await page.eval(()=>{const w=document.querySelector('[data-react-frame]').contentWindow;Object.defineProperty(w.navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(new Error('test denied'))}});w.document.querySelector('[data-master-failure] button').click();});await sleep(100);
    assert.ok(await page.eval(()=>document.querySelector('[data-react-frame]').contentDocument.querySelector('[data-master-failure] details').open),'denied clipboard opens the manual report');
   }
   assert.deepEqual(page.consoleErrors,[],'no JavaScript exceptions');
   const result={pass:true,templateId:key,viewport:width,reducedMotion,ambientLifecycle,parentHarness:await page.eval(()=>Boolean(window.__masterOriginal.testHarness)),initial:first,disabledSections:disabled,static:off};
   fs.writeFileSync(`${output}/${label}.json`,JSON.stringify(result,null,2));console.log('PASS '+label+' assets='+first.assets+' sections='+first.sections.length);
  }catch(error){failed++;let diagnostics;try{diagnostics=await page.eval(()=>{const d=document.querySelector('[data-react-frame]').contentDocument;return{html:{...d.documentElement.dataset},hidden:d.hidden,dialogs:d.querySelectorAll('dialog[open]').length,videos:[...d.querySelectorAll('video')].map(e=>({paused:e.paused,autoplay:e.autoplay,loop:e.loop,muted:e.muted,src:e.src})),pending:[...d.querySelectorAll('*')].flatMap(e=>[...e.attributes].filter(a=>/^data-.*(?:state|reveal)$/.test(a.name)&&a.value==='pending').map(a=>({attribute:a.name,tag:e.tagName,className:e.getAttribute('class'),opacity:d.defaultView.getComputedStyle(e).opacity,decorative:!!e.closest('[aria-hidden=true]')}))).slice(0,12),contract:{...d.querySelector('[data-master-contract]')?.dataset}};});}catch{}fs.writeFileSync(`${output}/${label}.json`,JSON.stringify({pass:false,templateId:key,viewport:width,reducedMotion,error:error.message,diagnostics,consoleErrors:page.consoleErrors},null,2));try{await page.screenshot({path:`${output}/${label}-failed.jpg`,quality:85});}catch{}console.log('FAIL '+label+': '+error.message);}
  finally{await page.close();}
 }
}finally{await browser.close();}
// The CDP helper keeps child-process handles on Windows after Browser.close().
// Exit this CLI explicitly so its registered isolated-profile cleanup can finish.
process.exit(failed?1:0);
