import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {Browser,sleep} from '../../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';
const origin=process.env.RIMBA_REVIEW_ORIGIN||'http://127.0.0.1:8000';
assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname));
const out=path.resolve('storage/framework/testing/invitation-colors');fs.mkdirSync(out,{recursive:true});process.env.TASTE_SKILL_TMP=out;
const customColors={bg:'#faf1f3',surface:'#ead8dd',text:'#35232b',accent:'#9c4361',floral:'#b8587b',frame:'#936e35'};
const style={customColors,palette:{...customColors,gold:customColors.accent,textMuted:'#66535b',textDim:'#6b585f',goldLight:'#ad6580',goldDim:customColors.accent,goldDeep:'#853952',border:customColors.frame}};
const customerOnly=process.env.RIMBA_COLOR_CUSTOMER_ONLY==='1';
const publicRoot=path.resolve('public');
const contentTypes={'.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.otf':'font/otf'};
const server=http.createServer((req,res)=>{
 res.setHeader('Content-Type','text/html;charset=utf-8');
 if(req.method!=='GET'){res.writeHead(405);res.end('Read-only browser fixture');return;}
 const pathname=new URL(req.url,'http://127.0.0.1').pathname;
 if(/^\/(?:assets|build)\//.test(pathname)){
  const file=path.resolve(publicRoot,'.'+decodeURIComponent(pathname));
  if(!file.startsWith(publicRoot+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',contentTypes[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));return;
 }
 if(pathname==='/customer/editor-host'){res.end('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><iframe id="editor-preview" title="Live editor test" src="/customer/editor" style="width:100%;height:100vh;border:0"></iframe></body></html>');return;}
 const customer=pathname.match(/^\/customer\/(frame\/)?(published|preview|editor|original|changes)$/);
 if(customer){
  const mode=customer[2],fixture=JSON.parse(fs.readFileSync(out+'/customer-'+mode+'.json','utf8'));
  let html=customer[1]?fixture.frame:fixture.html;
  html=html.replaceAll('http://localhost:8000',editorOrigin).replaceAll('http://127.0.0.1:8000',editorOrigin);
  if(!customer[1]){
   const settings=structuredClone(fixture.settings);settings.origin=editorOrigin;settings.hostOrigin=editorOrigin;settings.url=editorOrigin+'/customer/frame/'+mode+'?channel='+settings.channel;
   if(settings.rsvpEndpoint)settings.rsvpEndpoint=editorOrigin+'/fixture-read-only-rsvp';
   html=html.replace(/(id="rimba-renderer-config"[^>]*>)[\s\S]*?(<\/script>)/,(_,start,end)=>start+JSON.stringify(settings).replaceAll('<','\\u003c')+end);
   html=html.replace(/(<iframe\b[^>]*\bdata-react-frame\b[^>]*\bsrc=")[^"]*"/,(_,start)=>start+settings.url+'"');
  }
  res.end(html);return;
 }
 if(req.url==='/background'){
  res.end(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script src="${origin}/assets/invitation-colors.js" defer></script><style>*{box-sizing:border-box}body{margin:0}.master-shell{position:relative;width:390px;height:844px;overflow:hidden;background:#fbf7ee;color:#372e26}.scene{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.copy{position:relative;padding:220px 30px 20px;text-align:center;z-index:2}h1{font:36px Georgia}.photo-frame{display:inline-block;border:2px solid #ae8950;padding:6px}.photo-frame img{width:130px;height:170px;object-fit:cover}.paper-overlay{position:absolute;inset:0;background:radial-gradient(ellipse,rgba(250,247,242,.64),rgba(250,247,242,0) 75%);pointer-events:none}.flower{position:absolute;width:120px;right:-25px;bottom:55px}</style></head><body><main class="master-shell"><img id="scene" class="scene" src="${origin}/assets/renderers/warm-narrative/images/refresh/warm-portal-v2.webp" data-rimba-color-role="bg" alt=""><div class="paper-overlay"></div><div class="copy"><h1>Warm Narrative</h1><div class="photo-frame"><img id="portrait" src="${origin}/assets/renderers/jardin-reverie-scroll/images/demo-bride.webp" alt="Foto mempelai"></div></div><img class="flower" src="${origin}/assets/renderers/jardin-reverie-scroll/images/jardin-peony-v3.webp" alt=""></main></body></html>`);return;
 }
 res.end(fs.readFileSync(out+'/editor.html','utf8').replaceAll('http://127.0.0.1:8000',origin));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const editorOrigin='http://127.0.0.1:'+server.address().port;
const browser=await Browser.launch({extraArgs:['--no-sandbox','--disable-gpu']}),results=[];
async function wait(page,fn){for(let n=0;n<180;n++){if(await page.eval(fn))return;await sleep(150)}throw Error('Color preview did not become ready');}
try{
 for(const mode of ['published','preview','editor','original']){
  const fixture=JSON.parse(fs.readFileSync(out+'/customer-'+mode+'.json','utf8'));
  const page=await browser.newPage({width:390,height:844,mobile:true});
  try{
   await page.send('Page.navigate',{url:editorOrigin+'/customer/'+mode},90000);
   await wait(page,()=>document.querySelector('[data-react-loading]')?.hidden===true);
   const initial=await page.eval(()=>{const frame=document.querySelector('[data-react-frame]'),doc=frame.contentDocument,settings=JSON.parse(document.getElementById('rimba-renderer-config').textContent);return{cover:!!document.querySelector('[data-react-opening]'),openingState:doc.documentElement.dataset.rimbaOpening,canCustomize:settings.config.entitlements.customStyle,settings:settings.style.customColors,background:doc.documentElement.style.getPropertyValue('--bg'),flowers:doc.querySelectorAll('img[data-rimba-color-applied=floral]').length,backgrounds:doc.querySelectorAll('img[data-rimba-color-applied=bg]').length,mode:settings.mode,rsvp:settings.rsvpEndpoint,markers:doc.querySelectorAll('[data-rimba-color-applied]').length};});
   assert.equal(initial.cover,mode!=='editor');assert.equal(initial.mode,mode==='preview'||mode==='editor'?'private':'public');assert.equal(initial.canCustomize,true);
   if(mode==='original'){assert.equal(initial.settings,null);assert.equal(initial.markers,0);}else{assert.deepEqual(initial.settings,fixture.settings.style.customColors);assert.equal(initial.background,fixture.settings.style.customColors.bg);assert.ok(initial.flowers>0);assert.ok(initial.backgrounds>0);}
   if(mode==='editor'){assert.equal(initial.openingState,'bypass');assert.equal(initial.rsvp,null);}else{
    assert.equal(initial.openingState,'closed');await sleep(4500);
    await wait(page,()=>!document.querySelector('[data-react-opening]').getAnimations({subtree:true}).some(animation=>animation.effect?.getTiming().iterations!==Infinity&&animation.playState!=='finished'));
    await page.screenshot({path:out+'/customer-'+mode+'-cover.png',format:'png'});
    await page.eval(()=>document.querySelector('[data-opening-button]').click());
    await wait(page,()=>document.querySelector('[data-react-opening]').hidden===true);
    await wait(page,()=>document.querySelector('[data-react-frame]').contentDocument.documentElement.dataset.rimbaOpening==='open');
   }
   await sleep(5000);await page.screenshot({path:out+'/customer-'+mode+'-inside.png',format:'png'});
   assert.deepEqual(page.consoleErrors,[]);results.push({kind:'customer-lifecycle',variant:mode,...initial,rsvp:initial.rsvp!==null,passed:true});
  }finally{await page.close();}
 }
 {
  const fixture=JSON.parse(fs.readFileSync(out+'/customer-changes.json','utf8'));
  const page=await browser.newPage({width:390,height:844,mobile:true});
  try{
   await page.send('Page.navigate',{url:editorOrigin+'/customer/editor-host'},90000);
   await wait(page,()=>document.getElementById('editor-preview')?.contentDocument?.querySelector('[data-react-loading]')?.hidden===true);
   const before=await page.eval(()=>{const host=document.getElementById('editor-preview'),frame=host.contentDocument.querySelector('[data-react-frame]');frame.contentDocument.__liveColorIdentity='same-reader';return {src:frame.src,opening:!!host.contentDocument.querySelector('[data-react-opening]')};});
   assert.equal(before.opening,false);
   const next=structuredClone(fixture.settings);next.origin=editorOrigin;next.hostOrigin=editorOrigin;next.rsvpEndpoint=null;
   await page.eval(settings=>{const host=document.getElementById('editor-preview'),current=JSON.parse(host.contentDocument.getElementById('rimba-renderer-config').textContent);host.contentWindow.postMessage({type:'RIMBA_EDITOR_UPDATE',channel:current.channel,settings},location.origin);},next);
   await wait(page,()=>document.getElementById('editor-preview').contentDocument.querySelector('[data-react-frame]').contentDocument.documentElement.style.getPropertyValue('--bg')==='#d9e4ca');
   const after=await page.eval(()=>{const host=document.getElementById('editor-preview'),frame=host.contentDocument.querySelector('[data-react-frame]'),doc=frame.contentDocument;return {src:frame.src,identity:doc.__liveColorIdentity,bg:doc.documentElement.style.getPropertyValue('--bg'),filter:doc.getElementById('rimba-custom-floral').querySelector('feColorMatrix').getAttribute('values')};});
   assert.equal(after.src,before.src);assert.equal(after.identity,'same-reader');assert.equal(after.bg,fixture.settings.style.customColors.bg);
   const expectedFilter=await page.eval(color=>document.getElementById('editor-preview').contentWindow.RimbaInvitationColors.toneMatrix(color),fixture.settings.style.customColors.floral);
   assert.equal(after.filter,expectedFilter);await sleep(4500);await page.screenshot({path:out+'/customer-live-changes.png',format:'png'});
   assert.deepEqual(page.consoleErrors,[]);results.push({kind:'customer-live-update',readerReloaded:false,bg:after.bg,flowerColor:fixture.settings.style.customColors.floral,passed:true});
  }finally{await page.close();}
 }
 if(!customerOnly){
 {
  const page=await browser.newPage({width:390,height:844,mobile:true});
  try{
   await page.goto(editorOrigin+'/background',{settleMs:200});
   await page.eval(async()=>{await Promise.all([...document.images].map(image=>image.decode()));await document.fonts.ready;});
   const original=await page.eval(()=>({gradient:getComputedStyle(document.querySelector('.paper-overlay')).backgroundImage,photo:getComputedStyle(document.querySelector('#portrait')).filter,source:document.querySelector('#scene').src}));
   await page.screenshot({path:out+'/warm-background-original.png',format:'png'});
   await page.eval(style=>{window.colorController=window.RimbaInvitationColors.mount(document);window.colorController.update({...style,customColors:{...style.customColors,bg:'#b8d7e5',surface:'#b6ccd6'}});},style);
   const changed=await page.eval(()=>({role:document.querySelector('#scene').getAttribute('data-rimba-color-applied'),filter:getComputedStyle(document.querySelector('#scene')).filter,gradient:getComputedStyle(document.querySelector('.paper-overlay')).backgroundImage,photo:getComputedStyle(document.querySelector('#portrait')).filter}));
   assert.equal(changed.role,'bg');assert.match(changed.filter,/rimba-custom-bg/);assert.notEqual(changed.gradient,original.gradient);assert.equal(changed.photo,original.photo);
   await page.screenshot({path:out+'/warm-background-custom.png',format:'png'});
   assert.notDeepEqual(fs.readFileSync(out+'/warm-background-custom.png'),fs.readFileSync(out+'/warm-background-original.png'));
   await page.eval(()=>window.colorController.update({}));
   const restored=await page.eval(()=>({gradient:getComputedStyle(document.querySelector('.paper-overlay')).backgroundImage,photo:getComputedStyle(document.querySelector('#portrait')).filter,source:document.querySelector('#scene').src,filter:getComputedStyle(document.querySelector('#scene')).filter,markers:document.querySelectorAll('[data-rimba-color-applied]').length}));
   assert.equal(restored.filter,'none');assert.equal(restored.markers,0);assert.equal(restored.source,original.source);assert.equal(restored.gradient,original.gradient);
   await page.screenshot({path:out+'/warm-background-restored.png',format:'png'});
   assert.deepEqual(fs.readFileSync(out+'/warm-background-restored.png'),fs.readFileSync(out+'/warm-background-original.png'));
   results.push({kind:'background-pixels',originalRestoredExactly:true,photoUnchanged:true,passed:true});
  }finally{await page.close();}
 }
 for(const width of [320,390,1440]){
  const page=await browser.newPage({width,height:1000,mobile:width<768});
  try{
   await page.goto(editorOrigin,{settleMs:300});
   await page.eval(()=>{document.querySelector('#style').open=true;});
   assert.equal(await page.eval(()=>document.querySelector('[data-theme-color-options]').disabled),true);
   await page.eval(()=>document.querySelector('[data-theme-colors-toggle]').click());
   assert.equal(await page.eval(()=>document.querySelector('[data-theme-color-options]').disabled),false);
   await page.eval(()=>document.querySelector('[name=theme_palette][value=rose]').click());
   assert.equal(await page.eval(()=>document.querySelector('[data-theme-color=floral]').value),'#88515f');
   await page.eval(()=>{const input=document.querySelector('[data-theme-color=floral]');input.value='#b8587b';input.dispatchEvent(new Event('input',{bubbles:true}));});
   assert.equal(await page.eval(()=>document.querySelector('[data-theme-color=floral]').parentElement.querySelector('output').value),'#B8587B');
   const active=await page.eval(()=>{const data=new FormData(document.querySelector('form'));return {values:data.getAll('theme_colors_enabled'),floral:data.get('theme_colors[floral]'),overflow:document.documentElement.scrollWidth>innerWidth};});
   assert.equal(active.floral,'#b8587b');assert.deepEqual(active.values,['0','1']);assert.equal(active.overflow,false);
   await page.screenshot({path:out+'/editor-'+width+'.png',format:'png',fullPage:true});
   await page.eval(()=>document.querySelector('[data-theme-colors-toggle]').click());
   const off=await page.eval(()=>{const data=new FormData(document.querySelector('form'));return {values:data.getAll('theme_colors_enabled'),floral:data.get('theme_colors[floral]'),retained:document.querySelector('[data-theme-color=floral]').value};});
   assert.deepEqual(off.values,['0']);assert.equal(off.floral,null);assert.equal(off.retained,'#b8587b');
   await page.eval(()=>{document.querySelector('[data-theme-colors-toggle]').click();document.querySelector('[name=theme_palette][value=original]').click();});
   assert.equal(await page.eval(()=>document.querySelector('[data-theme-colors-toggle]').checked),false);
   assert.deepEqual(page.consoleErrors,[]);results.push({kind:'editor',width,passed:true});
  }finally{await page.close();}
 }
 for(const template of ['jardin-reverie-scroll','warm-narrative','noir-vow']){
  const page=await browser.newPage({width:390,height:844,mobile:true});
  try{
   await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`(() => { const observer=new MutationObserver(()=>{const node=document.getElementById('rimba-renderer-config');if(!node||!node.textContent)return;try{const data=JSON.parse(node.textContent);observer.disconnect();data.style={...data.style,...${JSON.stringify(style)}};node.textContent=JSON.stringify(data);}catch{}});observer.observe(document,{childList:true,subtree:true});})();`});
   await page.send('Page.navigate',{url:origin+'/preview/'+template+'?to=Nama+Tamu'},90000);
   await wait(page,()=>{const d=document.querySelector('[data-react-frame]')?.contentDocument;return d?.documentElement?.style.getPropertyValue('--bg')==='#faf1f3'&&document.querySelector('[data-opening-button]')?.disabled===false;});
   const state=await page.eval(()=>{
    const frame=document.querySelector('[data-react-frame]'),doc=frame.contentDocument;
    const backdrops=[...doc.querySelectorAll('[data-warm-scene] img[data-rimba-color-role=bg]')];
    return {host:document.querySelectorAll('[data-rimba-color-applied]').length,hostSurface:document.querySelector('.rimba-opening-copy')?getComputedStyle(document.querySelector('.rimba-opening-copy')).backgroundColor:null,floral:doc.querySelectorAll('[data-rimba-color-applied=floral]').length,frames:doc.querySelectorAll('[data-rimba-color-applied=frame]').length,backgrounds:doc.querySelectorAll('img[data-rimba-color-applied=bg]').length,warmBackdrops:backdrops.length,warmBackdropsColored:backdrops.every(image=>image.getAttribute('data-rimba-color-applied')==='bg'),photoTint:[...doc.querySelectorAll('img[alt]:not([alt=""])')].filter(n=>n.hasAttribute('data-rimba-color-applied')).length,overflow:document.documentElement.scrollWidth>innerWidth,bg:getComputedStyle(doc.querySelector('.master-shell')||doc.documentElement).getPropertyValue('--bg').trim()};
   });
   assert.equal(state.photoTint,0);assert.equal(state.overflow,false);assert.equal(state.bg,customColors.bg);
   if(template==='warm-narrative'){assert.ok(state.warmBackdrops>=10);assert.equal(state.warmBackdropsColored,true);assert.ok(state.frames>0);assert.ok(state.host>0);assert.equal(state.hostSurface,'rgba(234, 216, 221, 0.91)');}
   if(template==='warm-narrative'){
    const attire=await page.eval(()=>{const doc=document.querySelector('[data-react-frame]').contentDocument,paper=doc.querySelector('.warm-dresscode-paper'),computed=getComputedStyle(paper),config=JSON.parse(document.getElementById('rimba-renderer-config').textContent).config;return {paper:computed.backgroundColor+' '+computed.backgroundImage,colors:[...doc.querySelectorAll('#dresscode .warm-fabric-swatch')].map(node=>getComputedStyle(node).backgroundColor),expected:config.dressCode.colors.map(({hex})=>'rgb('+[1,3,5].map(offset=>parseInt(hex.slice(offset,offset+2),16)).join(', ')+')')};});
    assert.match(attire.paper,/234, 216, 221/);assert.deepEqual(attire.colors,attire.expected);
   }
   await sleep(6500);
   await page.screenshot({path:out+'/'+template+'-cover.png',format:'png'});
   await page.eval(()=>document.querySelector('[data-opening-button]').click());
   await wait(page,()=>document.querySelector('[data-react-opening]').hidden);
   await sleep(5500);
   await page.screenshot({path:out+'/'+template+'-inside.png',format:'png'});
   const lifecycle=await page.eval(style=>{
    const d=document.querySelector('[data-react-frame]').contentDocument;
    const test=d.createElement('div');test.innerHTML='<div class="master-shell"><img id="color-flower" src="/assets/renderers/jardin-reverie-scroll/images/jardin-peony-v3.webp" alt=""><img id="color-photo" src="/photos/rose.jpg" alt="Foto pasangan"><span class="photo-frame" style="border:1px solid #aaaaaa"></span><svg class="heart-line" aria-hidden="true"></svg></div>';
    d.body.append(test);const main=test.querySelector('div');main.style.setProperty('--bg','#ffffff');
    const controller=window.RimbaInvitationColors.mount(d);controller.update(style);
    const active={bg:main.style.getPropertyValue('--bg'),flower:test.querySelector('#color-flower').getAttribute('data-rimba-color-applied'),photo:test.querySelector('#color-photo').getAttribute('data-rimba-color-applied')};
    main.style.removeProperty('--bg');controller.update({});
    const disabled={bg:main.style.getPropertyValue('--bg'),flower:test.querySelector('#color-flower').style.filter,markers:test.querySelectorAll('[data-rimba-color-applied]').length,border:test.querySelector('.photo-frame').style.borderColor};
    controller.destroy();test.remove();return {active,disabled};
   },style);
   assert.equal(lifecycle.active.bg,customColors.bg);assert.equal(lifecycle.active.flower,'floral');assert.equal(lifecycle.active.photo,null);assert.equal(lifecycle.disabled.bg,'');assert.equal(lifecycle.disabled.flower,'');assert.equal(lifecycle.disabled.markers,0);assert.equal(lifecycle.disabled.border,'rgb(170, 170, 170)');
   assert.deepEqual(page.consoleErrors,[]);results.push({kind:'template',template,...state,passed:true});
  }finally{await page.close();}
 }
 }
 fs.writeFileSync(out+(customerOnly?'/customer-browser-results.json':'/browser-results.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results));
}catch(error){console.error(error);process.exitCode=1;}finally{server.closeAllConnections();server.close();await browser.close();}
process.exit(process.exitCode||0);
