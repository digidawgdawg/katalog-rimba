import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {Browser,sleep}=await import(pathToFileURL(path.join(os.homedir(),'.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs')).href);
const before=process.argv.includes('--before'),smoke=process.argv.includes('--smoke');
const only=process.argv.find(arg=>arg.startsWith('--only='))?.slice(7).split(',');
const output='storage/framework/testing/admin-workspace/'+(before?'before':'after');fs.mkdirSync(output,{recursive:true});
const sections=before?['overview','orders','content','themes']:['overview','orders','customers','reviews','themes','plans','music','content','contacts','payments','attention','queue','create','edit','import','import-error','empty','moderation','verification'];
const browser=await Browser.launch({extraArgs:['--disable-gpu','--no-sandbox']});let failures=0;
async function waitFor(page,fn){for(let n=0;n<90;n++){if(await page.eval(fn))return;await sleep(100)}throw Error('Admin page not ready')}
async function click(page,selector){const p=await page.eval(selector=>{const el=document.querySelector(selector);el.scrollIntoView({block:'nearest',behavior:'instant'});const r=el.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}},selector);for(const type of ['mousePressed','mouseReleased'])await page.send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});await sleep(60)}
try{
 for(const width of before?[1440,390]:smoke?[1440,390]:[1440,768,390,320]){
  for(const section of sections.filter(s=>(!only||only.includes(s))&&(!smoke||['overview','orders','content','themes'].includes(s)))){
   const page=await browser.newPage({width,height:900,mobile:width<768}),problems=[],writes=[],requests=[];
   const editor=['create','edit','import','import-error'].includes(section);
   const fixture=editor?`storage/screenshots/taste-admin-themes/after/${section}.html`:`storage/screenshots/admin-${section}-fixture.html`;
   const source=fs.readFileSync(fixture,'utf8').replaceAll('http://localhost:8000','http://127.0.0.1:8000');
   const stop=browser.on(page.sessionId,'Fetch.requestPaused',event=>{(async()=>{requests.push(event.request.url);if(event.request.method!=='GET')writes.push(event.request.url);const body=new URL(event.request.url).pathname.includes('/preview')?fs.readFileSync('storage/screenshots/taste-admin-themes/after/preview.html','utf8').replaceAll('http://localhost:8000','http://127.0.0.1:8000'):source;await page.send('Fetch.fulfillRequest',{requestId:event.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/html; charset=utf-8'}],body:Buffer.from(body).toString('base64')})})().catch(e=>problems.push(e.message))});
   let layout;
   try{
    await page.send('Fetch.enable',{patterns:[{urlPattern:'http://127.0.0.1:8000/__admin-review/*'},{urlPattern:'http://127.0.0.1:8000/admin*'}]});
    await page.send('Page.navigate',{url:'http://127.0.0.1:8000/__admin-review/'+section});
    await waitFor(page,()=>!!document.querySelector('[data-admin-shell]')&&!document.querySelector('[data-admin-menu-toggle]').hidden=== (innerWidth<1024));
    await page.eval(()=>document.fonts.ready.then(()=>true));await sleep(250);await page.eval(()=>window.scrollTo({top:0,behavior:'instant'}));
    layout=await page.eval(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,h1:document.querySelector('h1')?.textContent,headingTop:document.querySelector('h1')?.getBoundingClientRect().top,font:getComputedStyle(document.querySelector('h1')).fontFamily,tableOverflow:[...document.querySelectorAll('.table-wrap')].map(el=>el.scrollWidth-el.clientWidth),navigationHidden:document.querySelector('[data-admin-navigation]').hidden}));
    await page.screenshot({path:`${output}/${section}-${width}.jpg`,quality:85});
    if(!before&&width===1440&&['overview','orders','themes','content'].includes(section)){
     const html=await page.eval(()=>{
      const copy=document.documentElement.cloneNode(true);copy.querySelectorAll('script,link[rel=stylesheet],link[rel=modulepreload]').forEach(el=>el.remove());
      const style=document.createElement('style');style.textContent=[...document.styleSheets].map(sheet=>{try{return [...sheet.cssRules].map(rule=>rule.cssText).join('\n').replace(/url\(["']?([^"')]+)["']?\)/g,(_match,url)=>'url("'+new URL(url,sheet.href||document.baseURI).href+'")')}catch{return ''}}).join('\n');copy.querySelector('head').append(style);return '<!doctype html>'+copy.outerHTML;
     });
     fs.writeFileSync(`${output}/${section}-inspection.html`,html.replace(/http:\/\/(?:localhost|127\.0\.0\.1):8000\/(assets|build|storage)\//g,'/public/$1/'));
    }
    if(!before){
     assert.equal(layout.overflow,0,'page must not scroll horizontally');assert.equal(layout.navigationHidden,width<1024);
     assert.equal(await page.eval(()=>document.querySelectorAll('h1').length),1);
     assert.ok(layout.headingTop<250,'page title is visible without passing a large menu');
     assert.ok(layout.tableOverflow.every(value=>value<=1),'mobile rows fit without a horizontal table scroller');
     if(width<1024){await click(page,'[data-admin-menu-toggle]');assert.equal(await page.eval(()=>document.querySelector('[data-admin-navigation]').hidden),false);await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});assert.equal(await page.eval(()=>document.querySelector('[data-admin-navigation]').hidden),true)}
     if(['overview','attention'].includes(section))assert.ok(await page.eval(()=>!!document.querySelector('[data-admin-attention]')),'overview prioritizes work requiring attention');
     if(section==='queue'){await click(page,'.admin-payment-review>summary');assert.equal(await page.eval(()=>document.documentElement.scrollWidth-innerWidth),0);await click(page,'.admin-payment-reject>summary');assert.ok(await page.eval(()=>document.querySelector('[name=review_note]').getBoundingClientRect().width>180));await page.screenshot({path:`${output}/${section}-${width}-expanded.jpg`,quality:85})}
     if(section==='plans'){await click(page,'#plans .admin-disclosure>summary');assert.ok(await page.eval(()=>document.querySelector('#plans .admin-disclosure').open));assert.equal(await page.eval(()=>document.documentElement.scrollWidth-innerWidth),0)}
     if(section==='plans'){
      const protectedEdits=await page.eval(()=>{
       const forms=[...document.querySelectorAll('details[name=plan-editor] form')];
       for(const [n,form] of forms.slice(0,2).entries()){const field=form.querySelector('[name=name]');field.value='Perubahan paket '+n;field.dispatchEvent(new Event('input',{bubbles:true}))}
       const confirm=window.confirm;window.confirm=()=>false;try{forms[0].requestSubmit()}finally{window.confirm=confirm}
       return {notPending:forms[0].dataset.submitting!=='true',buttonEnabled:!forms[0].querySelector('[type=submit]').disabled,values:forms.slice(0,2).map(form=>form.querySelector('[name=name]').value)};
      });
      assert.ok(protectedEdits.notPending&&protectedEdits.buttonEnabled,'declining to discard another form stops submission before the pending state');assert.deepEqual(protectedEdits.values,['Perubahan paket 0','Perubahan paket 1']);
     }
     if(section==='themes'){
      assert.ok(await page.eval(()=>[...document.querySelectorAll('.theme-library-filters [name]')].every(field=>field.getBoundingClientRect().height>0)),'all design filters are visible without opening another control');
      assert.equal(await page.eval(()=>document.querySelectorAll('.theme-library-row .theme-delete-control').length),0,'deletion stays on the editor, away from routine browsing');
     }
     if(section==='edit'){
      await click(page,'.theme-delete-control>summary');
      assert.ok(await page.eval(()=>{const r=document.querySelector('.theme-delete-control[open] .theme-delete-panel').getBoundingClientRect();return r.left>=16&&r.right<=innerWidth-16}),'delete confirmation stays inside the page gutters');
      assert.equal(await page.eval(()=>getComputedStyle(document.querySelector('.theme-delete-control[open] .theme-delete-button')).backgroundColor),'rgb(152, 61, 50)','permanent deletion has a distinct danger state');
      await page.screenshot({path:`${output}/${section}-${width}-delete.jpg`,quality:85});
      await click(page,'.theme-delete-control[open]>summary');assert.equal(await page.eval(()=>document.querySelector('.theme-delete-panel').getBoundingClientRect().height),0);
     }
     if(section==='content'&&width<900){assert.ok(await page.eval(()=>document.querySelector('.content-section-picker').getBoundingClientRect().height<100),'content navigation is one compact control');await page.eval(()=>{const select=document.querySelector('.content-section-picker select');select.value='faq';select.dispatchEvent(new Event('change',{bubbles:true}))});for(let n=0;n<30&&!requests.some(url=>url.includes('bagian=faq'));n++)await sleep(100);assert.ok(requests.some(url=>url.includes('bagian=faq')),'choosing a section performs the actual GET navigation without another click')}
     assert.deepEqual(page.consoleErrors,[]);assert.deepEqual(problems,[]);assert.deepEqual(writes,[]);
    }
    fs.writeFileSync(`${output}/${section}-${width}.json`,JSON.stringify({pass:true,layout},null,2));console.log(`PASS ${section} ${width}`);
   }catch(error){failures++;fs.writeFileSync(`${output}/${section}-${width}.json`,JSON.stringify({pass:false,error:error.message,layout,consoleErrors:page.consoleErrors,problems},null,2));console.log(`FAIL ${section} ${width}: ${error.message}`)}finally{stop();await page.close()}
  }
 }
}finally{await browser.close()}
process.exit(failures?1:0);
