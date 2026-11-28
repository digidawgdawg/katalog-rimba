import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {Browser,sleep} from '../../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';

const out=path.resolve('storage/framework/testing/customer-review'),root=path.resolve('public');
process.env.TASTE_SKILL_TMP=out;
const types={'.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf'};
let origin;
const server=http.createServer((req,res)=>{
 if(req.method!=='GET'){res.writeHead(405);res.end();return;}
 const pathname=new URL(req.url,'http://127.0.0.1').pathname,fixture=pathname.match(/^\/fixture\/(eligible|existing|demo|expired)$/);
 if(fixture){res.setHeader('Content-Type','text/html;charset=utf-8');res.end(fs.readFileSync(out+'/'+fixture[1]+'.html','utf8').replaceAll('http://localhost:8000',origin).replaceAll('http://127.0.0.1:8000',origin));return;}
 const file=path.resolve(root,'.'+decodeURIComponent(pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',types[path.extname(file)]??'application/octet-stream');res.end(fs.readFileSync(file));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
const browser=await Browser.launch({extraArgs:['--no-sandbox','--disable-gpu']}),results=[];
try{
 for(const variant of ['eligible','existing','demo','expired']){
  for(const width of [320,390,1440]){
   const page=await browser.newPage({width,height:900,mobile:width<768});
   try{
    await page.goto(origin+'/fixture/'+variant,{settleMs:500});
    const initial=await page.eval(()=>{
     const link=document.querySelector('[data-customer-review-trigger]'),r=link.getBoundingClientRect();
     return {label:link.textContent,visible:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth,height:r.height,hiddenAncestor:!!link.closest('details:not([open])'),overflow:document.documentElement.scrollWidth>innerWidth};
    });
    assert.equal(initial.visible,true);assert.equal(initial.hiddenAncestor,false);assert.equal(initial.overflow,false);assert.ok(initial.height>=44);
    if(variant==='eligible')await page.screenshot({path:out+'/entry-'+width+'.png',format:'png'});
    await page.eval(()=>document.querySelector('[data-customer-review-trigger]').focus());
    await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    await sleep(550);
    const target=await page.eval(()=>{
     const section=document.getElementById('review'),r=section.querySelector('h2').getBoundingClientRect();
     return {hash:location.hash,headingVisible:r.top>=0&&r.bottom<=innerHeight,form:!!section.querySelector('form'),rating:!!section.querySelector('[name=rating]')};
    });
    assert.equal(target.hash,'#review');assert.equal(target.headingVisible,true);assert.equal(target.form,variant!=='demo');assert.equal(target.rating,variant!=='demo');
    if(variant==='existing'){
     await page.eval(()=>document.querySelector('.customer-review-editor').open=true);
     assert.equal(await page.eval(()=>document.querySelector('[name=rating]').value),'4');
    }
    await page.screenshot({path:out+'/'+variant+'-'+width+'.png',format:'png'});
    assert.deepEqual(page.consoleErrors,[]);results.push({variant,width,...initial,...target,passed:true});
   }finally{await page.close();}
  }
 }
 fs.writeFileSync(out+'/browser-results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));
}finally{
 await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
}
process.exit(0);
