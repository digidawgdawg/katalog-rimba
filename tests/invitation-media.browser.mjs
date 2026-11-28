import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {Browser,sleep} from '../../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';

const out=path.resolve('storage/framework/testing/invitation-media'),publicRoot=path.resolve('public');
process.env.TASTE_SKILL_TMP=out;
const photo=fs.readFileSync(publicRoot+'/assets/hero-couple.webp');
const types={'.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.otf':'font/otf','.mp4':'video/mp4','.mp3':'audio/mpeg'};
const records=new Map();let origin;
const server=http.createServer((req,res)=>{
 if(req.method!=='GET'){res.writeHead(405);res.end();return;}
 const url=new URL(req.url,'http://127.0.0.1'),pathname=url.pathname;
 if(/^\/invitations\/\d+\/media\/\d+$/.test(pathname)){
  const run=records.get(url.searchParams.get('case')),request={path:pathname,start:Date.now()-(run?.start??Date.now())};run?.requests.push(request);
  setTimeout(()=>{request.end=Date.now()-(run?.start??Date.now());res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'private, no-cache'});res.end(photo);},120);return;
 }
 if(/^\/(assets|build)\//.test(pathname)){
  const file=path.resolve(publicRoot,'.'+decodeURIComponent(pathname));
  if(!file.startsWith(publicRoot+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',types[path.extname(file)]??'application/octet-stream');res.end(fs.readFileSync(file));return;
 }
 const match=pathname.match(/^\/(case|frame)\/([a-z0-9-]+)$/);
 if(!match){res.writeHead(404);res.end();return;}
 const [,kind,key]=match,fixture=JSON.parse(fs.readFileSync(out+'/'+key+'.json','utf8'));
 let html=kind==='frame'?fixture.frame:fixture.html;
 html=html.replaceAll('http://localhost:8000',origin).replaceAll('http://127.0.0.1:8000',origin);
 if(kind==='case'){
  const settings=JSON.parse(JSON.stringify(fixture.settings,(_,value)=>{
   if(typeof value!=='string')return value;
   const normalized=value.replaceAll('http://localhost:8000',origin).replaceAll('http://127.0.0.1:8000',origin);
   if(!/\/invitations\/\d+\/media\/\d+$/.test(normalized))return normalized;
   return normalized+'?case='+encodeURIComponent(url.searchParams.get('case'));
  }));
  settings.origin=origin;settings.hostOrigin=origin;settings.rsvpEndpoint=null;
  settings.url=origin+'/frame/'+key+'?channel='+settings.channel+'&case='+encodeURIComponent(url.searchParams.get('case'))+'&legacy='+url.searchParams.get('legacy');
  html=html.replace(/(id="rimba-renderer-config"[^>]*>)[\s\S]*?(<\/script>)/,(_,start,end)=>start+JSON.stringify(settings).replaceAll('<','\\u003c')+end);
  html=html.replace(/(<iframe\b[^>]*\bdata-react-frame\b[^>]*\bsrc=")[^"]*"/,(_,start)=>start+settings.url.replaceAll('&','&amp;')+'"');
 }else if(url.searchParams.get('legacy')==='1')html=html.replace(/<script\b[^>]*data-invitation-media[^>]*><\/script>/,'');
 res.setHeader('Content-Type','text/html;charset=utf-8');res.end(html);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
const browser=await Browser.launch({extraArgs:['--no-sandbox','--disable-gpu']}),results=[];
async function wait(page,fn){for(let n=0;n<180;n++){if(await page.eval(fn))return;await sleep(100);}throw Error('Customer media did not become ready');}
try{
 for(const key of ['warm-narrative','noir-vow','prada-melati','jardin-reverie-scroll','sienna-tapestry']){
  for(const legacy of key==='warm-narrative'?[true,false]:[false]){
   const repetitions=key==='warm-narrative'?3:1;
   for(let repetition=0;repetition<repetitions;repetition++){
    const label=key+'-'+(legacy?'before':'after')+'-'+repetition,record={start:Date.now(),requests:[]};records.set(label,record);
    const page=await browser.newPage({width:390,height:844,mobile:true});
    try{
     await page.send('Network.enable');await page.send('Network.setCacheDisabled',{cacheDisabled:true});
     await page.send('Page.navigate',{url:origin+'/case/'+key+'?case='+label+'&legacy='+(legacy?'1':'0')},90000);
     await wait(page,()=>document.querySelector('[data-react-loading]')?.hidden===true);
     await sleep(2000);
     const beforeOpen=record.requests.filter(request=>request.end!==undefined).length;
     if(!legacy){
      assert.ok(record.requests.some(request=>request.path.endsWith('/media/0')),'bride photo must start behind the cover');
      assert.ok(record.requests.some(request=>request.path.endsWith('/media/1')),'groom photo must start behind the cover');
      assert.ok(beforeOpen>=2,'customer portraits must finish before opening');
      assert.ok(record.requests.length<6,'the cover must not eagerly download the entire album');
     }
     const openedAt=Date.now();await page.eval(()=>document.querySelector('[data-opening-button]').click());
     await wait(page,()=>document.querySelector('[data-react-opening]')?.hidden===true);
     await page.eval(()=>{const d=document.querySelector('[data-react-frame]').contentDocument;d.querySelector('img[src*="/media/0"]')?.scrollIntoView({block:'center',behavior:'instant'});});
     await wait(page,()=>{const image=document.querySelector('[data-react-frame]').contentDocument.querySelector('img[src*="/media/0"]');return image?.complete&&image.naturalWidth>0;});
     const photoReadyAfterOpenMs=Date.now()-openedAt;
     const state=await page.eval(()=>{const d=document.querySelector('[data-react-frame]').contentDocument,image=d.querySelector('img[src*="/media/0"]');return{loaded:image.complete,source:image.src,overflow:document.documentElement.scrollWidth>innerWidth,motion:d.documentElement.dataset.rimbaOpening};});
     assert.equal(state.overflow,false);assert.equal(state.motion,'open');assert.deepEqual(page.consoleErrors,[]);
     if(!legacy&&repetition===0){await sleep(8000);await page.screenshot({path:out+'/'+key+'-photo-section.png',format:'png'});}
     results.push({key,legacy,repetition,beforeOpen,photoReadyAfterOpenMs,requests:record.requests,passed:true});
    }finally{await page.close();}
   }
  }
 }
 fs.writeFileSync(out+'/browser-results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));
}finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
process.exit(0);
