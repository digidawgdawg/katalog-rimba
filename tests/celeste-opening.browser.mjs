import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {Browser, sleep} from '../../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';

const directory = path.resolve('storage/framework/testing/celeste-opening');
const publicRoot = path.resolve('public');
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.otf':'font/otf','.wav':'audio/wav','.webm':'video/webm'};
let origin;
const server = http.createServer((request, response) => {
    if (!['GET','HEAD'].includes(request.method)) {response.writeHead(405).end();return;}
    const pathname = new URL(request.url, 'http://localhost').pathname;
    const fixture = pathname === '/fixture/preview' ? 'preview.html' : pathname === '/fixture/reduced' ? 'reduced.html' : pathname === '/fixture/long-names' ? 'long-names.html' : /^\/(renderers\/[\w-]+|desain\/\d+\/renderer)$/.test(pathname) ? 'renderer.html' : null;
    const file = fixture ? path.join(directory, fixture) : path.resolve(publicRoot, '.'+decodeURIComponent(pathname));
    if ((!fixture && !file.startsWith(publicRoot+path.sep)) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {response.writeHead(404).end();return;}
    let body = fs.readFileSync(file);
    if (fixture) body = Buffer.from(body.toString('utf8')
        .replace(/https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?=[/"\\])/g, origin)
        .replace(/https?:\\\/\\\/(?:localhost|127\.0\.0\.1)(?::\d+)?/g, origin.replaceAll('/','\\/')));
    response.writeHead(200, {'Content-Type':mime[path.extname(file)] || 'application/octet-stream','Cache-Control':'no-store'});
    response.end(request.method === 'HEAD' ? undefined : body);
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
origin = 'http://127.0.0.1:'+server.address().port;
process.env.CHROME_PATH ||= 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
let browser;
const results = [], errors = [];
async function waitFor(page, predicate, label) {
    for (let attempt=0;attempt<100;attempt++) {if(await page.eval(predicate))return;await sleep(100);}
    throw Error('Timed out: '+label);
}
try {
    browser = await Browser.launch({extraArgs:['--no-sandbox','--disable-gpu']});
    for (const {width,height,fixture,reduced} of [
        {width:390,height:844,fixture:'preview',reduced:false},
        {width:1440,height:950,fixture:'preview',reduced:false},
        {width:320,height:740,fixture:'long-names',reduced:false},
        {width:320,height:740,fixture:'reduced',reduced:true},
    ]) {
        const captureKey=fixture+'-'+width;
        const page = await browser.newPage({width,height,mobile:width<768,reducedMotion:reduced});
        browser.on(page.sessionId,'Runtime.exceptionThrown',event=>errors.push(event.exceptionDetails.text));
        await page.goto(origin+'/fixture/'+fixture,{settleMs:600});
        await waitFor(page,()=>{const b=document.querySelector('[data-opening-button]');return b&&!b.disabled;},'trusted renderer ready');
        await page.eval(()=>document.fonts.ready.then(()=>true));
        const before = await page.eval(()=>{
            const envelope=document.querySelector('.celeste-envelope').getBoundingClientRect();
            const opening=document.querySelector('[data-react-opening]');
            const button=document.querySelector('[data-opening-button]').getBoundingClientRect();
            return {aspect:envelope.width/envelope.height,overflow:document.documentElement.scrollWidth>innerWidth+1,heading:opening.querySelector('h1').textContent,buttonWidth:button.width,flap:getComputedStyle(document.querySelector('.celeste-envelope-flap-leaf')).transform,letterTop:document.querySelector('.celeste-envelope-letter').getBoundingClientRect().top};
        });
        assert.ok(Math.abs(before.aspect-1.5)<.02,'Envelope retains its stationery proportions');
        assert.equal(before.overflow,false);assert.ok(before.buttonWidth>=44);assert.ok(before.heading.trim());
        if(fixture!=='preview')assert.match(before.heading,/Amelia Putri Maharani[\s\S]*Adrian Pratama Wijaya/,'Both full names remain readable in the opening heading');
        await page.screenshot({path:path.join(directory,'closed-'+captureKey+'.png')});
        const target = await page.eval(()=>{
            const art=document.querySelector('.celeste-opening-seal-art');art.scrollIntoView({block:'center',behavior:'instant'});
            const r=art.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
        });
        const started = Date.now();
        for(const type of ['mousePressed','mouseReleased'])await page.send('Input.dispatchMouseEvent',{type,...target,button:'left',clickCount:1});
        if(!reduced) {
            await sleep(550);
            const hinge = await page.eval(()=>({flap:getComputedStyle(document.querySelector('.celeste-envelope-flap-leaf')).transform,locked:document.querySelector('[data-react-frame]').inert}));
            assert.notEqual(hinge.flap,before.flap);assert.equal(hinge.locked,true);
            await page.screenshot({path:path.join(directory,'flap-'+captureKey+'.png')});
            await sleep(850);
            assert.ok(await page.eval(()=>document.querySelector('.celeste-envelope-letter').getBoundingClientRect().top)<before.letterTop,'Letter rises after the flap opens');
            await page.screenshot({path:path.join(directory,'letter-'+captureKey+'.png')});
            await sleep(Math.max(0,2350-(Date.now()-started)));
            await waitFor(page,()=>document.querySelector('.celeste-envelope-pocket').getAnimations().some(animation=>animation.animationName==='celeste-envelope-fade'&&animation.currentTime>=2350),'envelope extraction reaches its visual handoff');
            const extraction = await page.eval(()=>{
                const opacity = element => {
                    let result = 1;
                    for(let node=element;node;node=node.parentElement)result*=Number(getComputedStyle(node).opacity);
                    return result;
                };
                return {letter:opacity(document.querySelector('.celeste-envelope-letter')),pocket:opacity(document.querySelector('.celeste-envelope-pocket')),clocks:document.querySelector('.celeste-envelope-pocket').getAnimations().map(animation=>({name:animation.animationName,time:animation.currentTime}))};
            });
            assert.ok(extraction.letter>.75,'The extracted letter stays visible after the envelope leaves');
            assert.ok(extraction.pocket<extraction.letter-.3,'The envelope departs independently from its letter: '+JSON.stringify(extraction));
            assert.ok(await page.eval(()=>{
                const letter=document.querySelector('.celeste-envelope-letter'),box=letter.getBoundingClientRect();
                return [...letter.querySelectorAll('span')].every(node=>{const text=node.getBoundingClientRect();return text.top>=box.top-1&&text.bottom<=box.bottom+1;});
            }),'All decorative letter text stays inside the paper, including long customer names');
            await page.screenshot({path:path.join(directory,'extracted-'+captureKey+'.png')});
        }
        await waitFor(page,()=>document.querySelector('[data-react-opening]').hidden,'cover completes');
        assert.equal(await page.eval(()=>document.querySelector('[data-react-frame]').inert),false);
        const handoff=await page.eval(()=>{
            const doc=document.querySelector('[data-react-frame]').contentDocument;
            const opacity=element=>{let value=1;for(let node=element;node;node=node.parentElement)value*=Number(getComputedStyle(node).opacity);return value;};
            const name=doc.querySelector('.ca-hero h1 span'),photo=doc.querySelector('.ca-cover-photo img');
            return {name:opacity(name),photo:photo?opacity(photo):1};
        });
        assert.ok(handoff.name>.5&&handoff.photo>.45,'The names and photo are visible when the letter hands off to the hero');
        await page.screenshot({path:path.join(directory,'opened-'+captureKey+'.png')});
        results.push({width,height,fixture,reduced,...before,passed:true});
        console.log(JSON.stringify({width,fixture,reduced,passed:true}));
        await page.close();
    }
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(directory,'browser-results.json'),JSON.stringify({results,errors},null,2));
} finally {
    await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
}
