import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {Browser,sleep}=await import(pathToFileURL(process.env.RIMBA_CDP_HELPER||path.join(os.homedir(),'.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs')).href);
const output='storage/framework/testing/customer-workspace';fs.mkdirSync(output,{recursive:true});
const fixture=file=>fs.readFileSync('storage/screenshots/'+file,'utf8').replaceAll('http://localhost:8000','http://127.0.0.1:8000');
const saved=fixture('live-preview/saved.html'),preview=fixture('live-preview/preview.html');
const browser=await Browser.launch({extraArgs:['--no-sandbox','--disable-gpu']});let failures=0;
async function waitFor(page,fn){for(let n=0;n<70;n++){if(await page.eval(fn))return;await sleep(100)}throw Error('Timed out waiting for workspace');}
async function click(page,selector){const p=await page.eval(selector=>{const el=document.querySelector(selector);if(!el)throw Error('Missing '+selector);el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});const r=el.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}},selector);for(const type of ['mousePressed','mouseReleased'])await page.send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});await sleep(60);}
async function group(page,id){await click(page,'.editor-section-group>a[href="#'+id+'"]'+(id==='couple'?',.editor-section-group>a[href="#greeting"]':''));}
try{
 for(const [width,height,kind] of [[1440,900,'editor'],[768,900,'editor'],[390,844,'editor'],[320,700,'editor'],[390,700,'editor'],[390,844,'basic'],[390,844,'published'],[1440,900,'master'],[390,844,'master'],[1440,900,'dashboard'],[390,844,'dashboard'],[390,844,'empty']]){
  if(process.argv.includes('--smoke')&&!(kind==='editor'&&[390,1440].includes(width)&&height>=844))continue;
  const label=`${kind}-${width}-${height}`,page=await browser.newPage({width,height,mobile:width<768}),posts=[];
  const source=kind==='dashboard'?'customer-dashboard-incomplete-fixture.html':kind==='empty'?'dashboard-empty-fixture.html':kind==='published'?'live-preview/editor.html':kind==='master'?'customer-editor-master-fixture.html':kind==='basic'?'customer-editor-15-fixture.html':'customer-editor-unlimited-fixture.html';
  const html=fixture(source);const problems=[];let layout;
  const stop=browser.on(page.sessionId,'Fetch.requestPaused',event=>{(async()=>{
   const request=event.request,url=new URL(request.url);let body=html,status=200;
   if(url.pathname.startsWith('/invitations/')){
    if(url.pathname.includes('/preview')){
     body=request.method==='POST'?preview:saved;
     if(request.method==='POST')posts.push({kind:'preview',body:request.postData});
    }else if(request.method!=='GET'){posts.push({kind:'save',body:request.postData});body='<p>Save request captured by the isolated browser test.</p>'}
    else body=html;
   }else if(request.method!=='GET'&&request.method!=='HEAD'){status=403;body='Read-only browser fixture'}
   await page.send('Fetch.fulfillRequest',{requestId:event.requestId,responseCode:status,responseHeaders:[{name:'Content-Type',value:'text/html; charset=utf-8'}],body:Buffer.from(body).toString('base64')});
  })().catch(e=>problems.push(e.message))});
  try{
   await page.send('Fetch.enable',{patterns:[{urlPattern:'http://127.0.0.1:8000/__workspace-test/*'},{urlPattern:'http://127.0.0.1:8000/invitations/*'}]});
   await page.send('Page.navigate',{url:`http://127.0.0.1:8000/__workspace-test/${label}`});
   const editing=!['dashboard','empty'].includes(kind);
   await waitFor(page,editing?()=>!!document.querySelector('.is-sectioned'):()=>!!document.querySelector('.customer-dashboard'));
   await sleep(900);
   layout=await page.eval(()=>{
    const field=document.querySelector('[name=bride]'),r=field?.getBoundingClientRect(),nav=[...document.querySelectorAll('.editor-section-group>a')];
    return {overflow:document.documentElement.scrollWidth-innerWidth,firstFieldTop:r?.top,firstFieldHeight:r?.height,groups:nav.map(el=>({label:el.textContent,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height})),activeGroup:document.querySelector('[data-invitation-editor]')?.dataset.activeGroup,bodyFont:getComputedStyle(document.body).fontFamily};
   });
   assert.equal(layout.overflow,0,'page never scrolls horizontally');
   await page.screenshot({path:`${output}/${label}.jpg`,quality:88});
   if(width===1440&&['editor','dashboard'].includes(kind)){
    const snapshot=await page.eval(()=>{
     const capture=doc=>{
      const copy=doc.documentElement.cloneNode(true);
      copy.querySelectorAll('script,link[rel=stylesheet],link[rel=modulepreload]').forEach(el=>el.remove());
      const css=[...doc.styleSheets].map(sheet=>{try{return [...sheet.cssRules].map(rule=>rule.cssText).join('\n').replace(/url\(["']?([^"')]+)["']?\)/g,(_match,url)=>'url("'+new URL(url,sheet.href||doc.baseURI).href+'")')}catch{return ''}}).join('\n');
      const style=doc.createElement('style');style.textContent=css;copy.querySelector('head').append(style);
      [...doc.querySelectorAll('iframe')].forEach((frame,n)=>{const target=copy.querySelectorAll('iframe')[n];if(frame.contentDocument?.documentElement){target.removeAttribute('src');target.srcdoc=capture(frame.contentDocument)}});
      return '<!doctype html>'+copy.outerHTML;
     };
     return capture(document);
    });
    fs.writeFileSync(`${output}/${kind}-inspection.html`,snapshot.replace(/http:\/\/(?:127\.0\.0\.1|localhost):8000\/(assets|build|storage)\//g,'/public/$1/'));
   }
   if(editing){
    assert.equal(layout.groups.length,4);assert.equal(layout.activeGroup,'data');
    assert.ok(layout.firstFieldTop<Math.min(410,height*.6),'a real data field is visible near the top on first entry');assert.ok(layout.firstFieldHeight>=44);
    assert.ok(layout.groups.every(g=>g.width>=44&&g.height>=44));
    assert.ok(await page.eval(()=>(document.querySelector('#couple')||document.querySelector('#greeting')).open&&document.querySelector('#event').open&&!document.querySelector('#event').hidden),'names and event are editable without switching sections');
    await page.eval(()=>{const input=document.querySelector('[name=bride]');input.value='Nadia';input.dispatchEvent(new Event('input',{bubbles:true}));const groom=document.querySelector('[name=groom]');groom.value='Raka';groom.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.equal(await page.eval(()=>document.querySelector('[data-editor-save-status]').dataset.state),'unsaved');
    await group(page,'gallery');assert.equal(await page.eval(()=>document.querySelector('[data-invitation-editor]').dataset.activeGroup),'media');
    assert.equal(await page.eval(()=>document.querySelectorAll('[data-gallery-slot]').length),1);
    await page.screenshot({path:`${output}/${label}-photos.jpg`,quality:86});
    await page.eval(()=>{const transfer=new DataTransfer(),bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII='),c=>c.charCodeAt(0));for(let n=1;n<=3;n++)transfer.items.add(new File([bytes],`photo-${n}.png`,{type:'image/png'}));const batch=document.querySelector('[data-gallery-batch]');batch.files=transfer.files;batch.dispatchEvent(new Event('change',{bubbles:true}));});
    assert.equal(await page.eval(()=>document.querySelectorAll('[data-gallery-preview]').length),3);
    await page.screenshot({path:`${output}/${label}-selected-photos.jpg`,quality:86});
    await group(page,'couple');
    assert.equal(await page.eval(()=>document.querySelector('[name=bride]').value),'Nadia');
    assert.equal(await page.eval(()=>[...new FormData(document.querySelector('[data-invitation-form]'))].filter(([,v])=>v instanceof File&&v.name).length),3,'group switching preserves actual selected File objects');
    if(width<1200){await click(page,'[data-editor-tab=preview]');assert.ok(await page.eval(()=>document.querySelector('.show-preview')&&document.querySelector('[data-live-invitation-preview]').getBoundingClientRect().width>0));await click(page,'[data-editor-tab=settings]');assert.equal(await page.eval(()=>document.querySelector('[name=bride]').value),'Nadia');}
    await waitFor(page,()=>{try{return /Nadia/.test(document.querySelector('[data-live-invitation-preview] iframe').contentDocument.body.textContent)}catch{return false}});
    assert.ok(posts.some(p=>p.kind==='preview'&&new URLSearchParams(p.body).get('bride')==='Nadia'));
    await page.eval(()=>{location.hash='template'});await waitFor(page,()=>!!document.querySelector('#template').open&&!document.querySelector('#template').hidden);
    assert.equal(await page.eval(()=>document.querySelector('[data-invitation-editor]').dataset.activeGroup),'appearance');
    await page.eval(()=>{location.hash='publication'});await waitFor(page,()=>!!document.querySelector('#publication').open&&!document.querySelector('#publication').hidden);
    if(kind!=='published')assert.ok(await page.eval(()=>document.querySelector('[data-editor-publish-form]').hidden&&!document.querySelector('[data-editor-publish-unsaved]').hidden&&document.querySelector('[data-editor-publish-unsaved] button').form===document.querySelector('[data-invitation-form]')),'unsaved fields and photos must be saved through the original form before publication');
    await page.screenshot({path:`${output}/${label}-publication.jpg`,quality:86});
    await group(page,'couple');
    await page.eval(()=>{const input=document.querySelector('[name=bride]');input.value='';document.querySelector('[data-invitation-form]').checkValidity()});
    assert.ok(await page.eval(()=>{const profile=document.querySelector('#couple')||document.querySelector('#greeting');return profile.open&&!profile.hidden}));
    await page.eval(()=>{const disclosure=(document.querySelector('#couple')||document.querySelector('#greeting')).querySelector('.editor-visibility-options');if(disclosure){disclosure.open=true;const input=disclosure.querySelector('input[type=checkbox]');input.checked=false;disclosure.scrollIntoView({block:'center',behavior:'instant'})}});
    assert.equal(await page.eval(()=>document.documentElement.scrollWidth-innerWidth),0,'visibility switch text stays within the mobile screen');
    await page.eval(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
    await group(page,'gallery');
    const headingPosition=await page.eval(()=>({top:document.querySelector('#gallery>summary').getBoundingClientRect().top,navBottom:document.querySelector('[data-editor-section-nav]').getBoundingClientRect().bottom}));
    assert.ok(headingPosition.top>=headingPosition.navBottom-1,'switching groups after a long scroll keeps the heading below the sticky navigation: '+JSON.stringify(headingPosition));
    assert.equal(posts.filter(p=>p.kind==='save').length,0,'preview and navigation never persist or publish changes');
   }else if(kind==='dashboard'){
    assert.ok(await page.eval(()=>document.querySelector('.customer-invitation-actions>.button').getAttribute('href').endsWith('#event')),'dashboard resumes the missing event data');
    assert.equal(await page.eval(()=>Number(document.querySelector('progress').value)),2);
    assert.equal(await page.eval(()=>document.querySelector('.customer-invitation-info').open),false);
   }else assert.ok(await page.eval(()=>!!document.querySelector('.empty-state .button')));
   assert.deepEqual(page.consoleErrors,[]);assert.deepEqual(problems,[]);
   fs.writeFileSync(`${output}/${label}.json`,JSON.stringify({pass:true,kind,width,height,layout,previewRequests:posts.filter(p=>p.kind==='preview').length},null,2));console.log(`PASS ${label}`);
  }catch(error){failures++;fs.writeFileSync(`${output}/${label}.json`,JSON.stringify({pass:false,error:error.message,layout,consoleErrors:page.consoleErrors,problems},null,2));console.log(`FAIL ${label}: ${error.message}`)}finally{stop();await page.close()}
 }
}finally{await browser.close()}
process.exit(failures?1:0);
