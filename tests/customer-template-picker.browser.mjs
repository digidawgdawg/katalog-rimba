import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {Browser,sleep} from '../../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';

const output=path.resolve('storage/framework/testing/template-picker'),publicRoot=path.resolve('public');
process.env.TASTE_SKILL_TMP=output;
const posts=[],types={'.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.otf':'font/otf'};
let origin;
const fixture=name=>fs.readFileSync(output+'/'+name+'.html','utf8').replaceAll('http://localhost:8000',origin).replaceAll('http://127.0.0.1:8000',origin);
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1'),pathname=url.pathname;
 if(req.method==='POST'){
  if(!/^\/invitations\/\d+(?:\/template|\/preview)?$/.test(pathname)){res.writeHead(405);res.end();return;}
  let body='';for await(const chunk of req)body+=chunk;
  posts.push({path:pathname,body});
  if(!pathname.endsWith('/preview')&&!pathname.endsWith('/template')){res.writeHead(303,{Location:'/editor'});res.end();return;}
  res.setHeader('Content-Type','text/html;charset=utf-8');
  res.end(pathname.endsWith('/preview')?'<main>Read-only live preview fixture</main>':pathname.endsWith('/template')?'<main>Template change request captured by the isolated test</main>':fixture('editor'));return;
 }
 if(req.method!=='GET'){res.writeHead(405);res.end();return;}
 if(['/editor','/before'].includes(pathname)){res.setHeader('Content-Type','text/html;charset=utf-8');res.end(fixture(pathname==='/before'?'before':'editor'));return;}
 if(/^\/(invitations\/\d+\/preview|preview\/)/.test(pathname)){res.setHeader('Content-Type','text/html');res.end('<main>Read-only invitation preview fixture</main>');return;}
 let file=path.resolve(publicRoot,'.'+decodeURIComponent(pathname));
 if(pathname.startsWith('/build/assets/app-')&&pathname.endsWith('.js')&&!fs.existsSync(file)){
  const manifest=JSON.parse(fs.readFileSync(publicRoot+'/build/manifest.json','utf8'));file=path.join(publicRoot,'build',manifest['resources/js/app.js'].file);
 }
 if(!file.startsWith(publicRoot+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',types[path.extname(file)]??'application/octet-stream');res.end(fs.readFileSync(file));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
if(process.argv.includes('--serve')){console.log(origin+'/editor#template');await new Promise(()=>{});}
const browser=await Browser.launch({extraArgs:['--no-sandbox','--disable-gpu']}),results=[];
async function wait(page,fn){for(let n=0;n<150;n++){if(await page.eval(fn))return;await sleep(100);}throw Error('Template picker did not become ready');}
async function click(page,selector){const point=await page.eval(selector=>{const node=document.querySelector(selector);if(!node)throw Error('Missing '+selector);node.scrollIntoView({block:'nearest',behavior:'instant'});const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);if(!node.contains(hit))throw Error(`${selector} is covered by ${hit?.tagName}.${hit?.className} at ${x},${y} (${innerWidth}px)`);return{x,y};},selector);for(const type of ['mousePressed','mouseReleased'])await page.send('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1});await sleep(100);}
try{
 if(process.argv.includes('--baseline')){
  for(const width of [1440,390]){const page=await browser.newPage({width,height:1000,mobile:width<768});await page.goto(origin+'/before#template',{settleMs:800});await page.screenshot({path:output+'/before-'+width+'.png',format:'png'});await page.close();}
 }else{
  const widths=(process.argv.find(arg=>arg.startsWith('--widths='))?.split('=')[1]??'1440,768,390,320').split(',').map(Number);
  for(const width of widths){
   const page=await browser.newPage({width,height:1000,mobile:width<768}),dialogs=[],opened=[];
   const offDialog=browser.on(page.sessionId,'Page.javascriptDialogOpening',event=>dialogs.push(event.type));
   const offOpen=browser.on(page.sessionId,'Page.windowOpen',event=>opened.push(event));
   try{
    await page.goto(origin+'/editor#template',{settleMs:300});
    await wait(page,()=>document.querySelector('[data-template-form]')?.dataset.templateGuarded==='true'&&document.querySelector('[data-invitation-editor]')?.dataset.activeSection==='template');
    const start=await page.eval(()=>{
     const picker=document.querySelector('.template-picker'),cards=[...picker.querySelectorAll('[data-template-card]:not([hidden])')],rects=cards.map(card=>card.getBoundingClientRect());
     document.querySelector('[name=bride]').__identity='unchanged-field';
     return{visible:cards.length,total:picker.querySelectorAll('[data-template-card]').length,columns:rects.filter(r=>Math.abs(r.top-rects[0].top)<2).length,overflow:document.documentElement.scrollWidth>innerWidth,disabled:picker.querySelector('[data-template-apply]').disabled,checked:picker.querySelectorAll('[data-template-choice]:checked').length,previewHidden:getComputedStyle(document.querySelector('.editor-preview')).display==='none'};
    });
    await page.screenshot({path:output+'/after-'+width+'.png',format:'png'});
    assert.equal(start.visible,12);assert.ok(start.total>12);assert.equal(start.disabled,true);assert.equal(start.checked,1);assert.equal(start.overflow,false);assert.equal(start.previewHidden,true);assert.equal(start.columns,width>=1200?4:width>=701?3:2);
    await click(page,'[data-template-more]');assert.equal(await page.eval(()=>document.querySelectorAll('[data-template-card]:not([hidden])').length),24);
    await page.eval(()=>{const category=document.querySelector('[data-template-category]');category.value=category.options[1].value;category.dispatchEvent(new Event('change',{bubbles:true}));});
    assert.equal(await page.eval(()=>[...document.querySelectorAll('[data-template-card]:not([hidden])')].every(card=>card.dataset.category===document.querySelector('[data-template-category]').value)),true);
    await page.eval(()=>{const search=document.querySelector('[data-template-search]');search.value='does-not-exist';search.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.equal(await page.eval(()=>document.querySelector('[data-template-empty]').hidden),false);
    await click(page,'.template-result-line [data-template-reset]');
    const next=await page.eval(()=>{const radio=[...document.querySelectorAll('[data-template-choice]')].find(node=>node.value!==document.querySelector('.template-picker').dataset.currentId);return{id:radio.id,value:radio.value};});
    await click(page,'label[for="'+next.id+'"] .template-choice-info');
    assert.equal(await page.eval(()=>document.querySelector('[data-template-apply]').disabled),false);
    const chosen=await page.eval(()=>document.querySelector('[data-template-choice]:checked').value);assert.equal(chosen,next.value);
    await click(page,'[data-template-cancel]');
    assert.equal(await page.eval(()=>document.querySelector('[data-template-choice]:checked').value===document.querySelector('.template-picker').dataset.currentId),true);
    assert.equal(await page.eval(()=>document.querySelector('[data-template-apply]').disabled),true);
    await click(page,'label[for="'+next.id+'"] .template-choice-info');
    await click(page,'[data-template-card]:has(input:checked) .template-choice-preview');
    assert.ok(opened.at(-1)?.url.includes('/preview/'));assert.equal(await page.eval(()=>document.querySelector('[data-template-choice]:checked').value),chosen);
    await page.eval(()=>document.querySelector('[data-template-search]').focus());
    await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    assert.equal(posts.some(post=>post.path.endsWith('/template')),false);
    await page.eval(()=>{location.hash='couple';});await wait(page,()=>!document.querySelector('[data-invitation-form]').hidden&&getComputedStyle(document.querySelector('[data-invitation-form]')).display!=='none');
    await page.eval(()=>{const field=document.querySelector('[name=bride]');field.value='Nadia Pelanggan';field.dispatchEvent(new Event('input',{bubbles:true}));location.hash='template';});
    await wait(page,()=>document.querySelector('[data-invitation-editor]').dataset.activeSection==='template');
    await click(page,'[data-template-apply]');
    assert.equal(await page.eval(()=>document.querySelector('[data-template-unsaved]').hidden),false);
    assert.equal(posts.some(post=>post.path.endsWith('/template')),false);assert.deepEqual(dialogs,[]);
    assert.equal(await page.eval(()=>document.querySelector('[name=bride]').value),'Nadia Pelanggan');
    assert.equal(await page.eval(()=>document.querySelector('[name=bride]').__identity),'unchanged-field');
    await page.screenshot({path:output+'/unsaved-'+width+'.png',format:'png'});
    await click(page,'[data-template-unsaved] button');await wait(page,()=>document.querySelector('[data-template-form]')?.dataset.templateGuarded==='true'&&!document.querySelector('[data-template-unsaved]')?.matches(':not([hidden])'));
    assert.ok(posts.some(post=>/^\/invitations\/\d+$/.test(post.path)&&post.body.includes('Nadia Pelanggan')));
    assert.equal(await page.eval(()=>document.querySelector('[data-template-choice]:checked').value),chosen);
    await click(page,'[data-template-apply]');await wait(page,()=>document.body?.textContent.includes('Template change request captured'));
    const applied=posts.filter(post=>post.path.endsWith('/template')).at(-1);assert.equal(new URLSearchParams(applied.body).get('theme_id'),chosen);assert.equal(new URLSearchParams(applied.body).has('bride'),false);
    assert.deepEqual(page.consoleErrors,[]);results.push({width,...start,searchAndCategory:true,cancelRestoresCurrent:true,previewSeparate:true,unsavedProtected:true,pendingChoiceRetained:true,applyExplicit:true,passed:true});posts.length=0;
   }finally{offDialog();offOpen();await page.close();}
  }
  fs.writeFileSync(output+'/browser-results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));
 }
}finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
process.exit(0);
