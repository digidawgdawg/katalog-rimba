import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {Browser,sleep} from '../../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';

const origin=new URL(process.env.RIMBA_MARKETING_ORIGIN??'http://127.0.0.1:8000');
assert.ok(/^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)$/.test(origin.hostname),'Use a local review server');
const out=path.resolve('storage/framework/testing/marketing-refinement');fs.mkdirSync(out,{recursive:true});process.env.TASTE_SKILL_TMP=out;
const browser=await Browser.launch({extraArgs:['--no-sandbox','--disable-gpu']}),results=[];
async function wait(page,predicate){for(let attempt=0;attempt<250;attempt++){if(await page.eval(predicate))return;await sleep(100);}const state=await page.eval(()=>({url:location.href,title:document.title,fonts:document.fonts.status,loadingFonts:[...document.fonts].filter(f=>f.status==='loading').map(f=>({family:f.family,weight:f.weight})),header:!!document.querySelector('.site-header')}));throw Error('Marketing interface did not become ready: '+JSON.stringify(state));}
async function settled(page){await wait(page,()=>document.fonts.status==='loaded'&&!!document.querySelector('.site-header'));await sleep(1700);}
async function click(page,selector){const point=await page.eval(selector=>{const node=document.querySelector(selector);node.scrollIntoView({block:'nearest',behavior:'instant'});const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(!node.contains(document.elementFromPoint(x,y)))throw Error('Control covered: '+selector);return{x,y};},selector);for(const type of ['mousePressed','mouseReleased'])await page.send('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1});await sleep(100);}
async function pressFeedback(page,mobile,reduced=false,selector='.nav-account'){
 const point=await page.eval(selector=>{const a=document.querySelector(selector);a.scrollIntoView({block:'nearest',behavior:'instant'});const r=a.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};},selector);
 if(mobile)await page.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...point,id:1}]});else{await page.send('Input.dispatchMouseEvent',{type:'mouseMoved',...point});await page.send('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',buttons:1,clickCount:1});}
 await sleep(90);const press=await page.eval(selector=>{const a=document.querySelector(selector),style=getComputedStyle(a);return{scale:new DOMMatrixReadOnly(style.transform).a,active:a.matches(':active'),pressed:a.hasAttribute('data-ui-pressed'),reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,duration:style.transitionDuration};},selector),scale=press.scale;
 if(mobile)await page.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});else{await page.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1,buttons:1});await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:1,y:1,button:'left',buttons:0,clickCount:1});}
 assert.ok(reduced?Math.abs(scale-1)<.001:scale<.995&&scale>.96,'Press feedback respects the motion preference: '+JSON.stringify({mobile,...press}));await sleep(180);
 const released=await page.eval(selector=>{const a=document.querySelector(selector);return{scale:new DOMMatrixReadOnly(getComputedStyle(a).transform).a,active:a.matches(':active'),pressed:a.hasAttribute('data-ui-pressed')};},selector);assert.ok(Math.abs(released.scale-1)<.001&&!released.pressed,'A cancelled press releases its visual state: '+JSON.stringify({selector,mobile,...released}));
}
try{
 const widths=(process.env.RIMBA_MARKETING_WIDTHS??'1440,768,390,320').split(',').map(Number);
 assert.ok(widths.length&&widths.every(width=>[1440,768,390,320].includes(width)),'Use supported review widths');
 for(const width of widths){
  const height=width===390?844:width===320?740:900;
  const page=await browser.newPage({width,height,mobile:width<768,reducedMotion:false});
  try{
   await page.goto(new URL('/?lang=id',origin).href,{timeoutMs:60000,settleMs:300});await settled(page);
   const hero=await page.eval(()=>{const h=document.querySelector('.hero-copy h1').getBoundingClientRect(),d=document.querySelector('.hero-description').getBoundingClientRect(),overlay=getComputedStyle(document.querySelector('.photo-hero'),'::before');return{actions:document.querySelectorAll('.hero-actions a,.skip-link').length,headingBottom:h.bottom,descriptionTop:d.top,photoCount:document.querySelectorAll('.hero-photo img').length,overflow:document.documentElement.scrollWidth>innerWidth,font:document.fonts.check('16px Mazzard')&&document.fonts.check('16px "Playfair Display SC"'),overlayShift:new DOMMatrixReadOnly(overlay.transform).m41};});
   assert.equal(hero.actions,0);assert.equal(hero.overflow,false);assert.equal(hero.font,true);assert.equal(hero.overlayShift,0,'The divider entrance must not shift the full hero veil');
   assert.equal(hero.photoCount,1,'The opening keeps one clear photograph');assert.ok(hero.descriptionTop-hero.headingBottom>=40,'The headline and next action have separate visual space');
   await page.screenshot({path:out+'/home-'+width+'.jpg',format:'jpeg',quality:87});
   await pressFeedback(page,width<768);
   await page.eval(()=>document.querySelector('#process').scrollIntoView({block:'start',behavior:'instant'}));await sleep(150);
   const motion=await page.eval(()=>document.getAnimations().filter(a=>a.animationName?.startsWith('rimba-')&&a.playState==='running').map(a=>({name:a.animationName,delay:a.effect.getTiming().delay,duration:a.effect.getTiming().duration})));
   assert.ok(motion.length>=2,'Sections reveal their parts, not a single flat block');assert.ok(new Set(motion.map(a=>a.delay)).size>1,'Entrances have a stagger');
   assert.ok(motion.some(a=>a.name==='rimba-path-enter'),'Process steps have their own motion instead of repeating the title entrance');
   assert.ok(new Set(motion.filter(a=>a.name==='rimba-path-enter').map(a=>a.delay)).size>=4,'Process rows and their descriptions keep a readable sequence');
   await sleep(1800);await page.screenshot({path:out+'/process-'+width+'.jpg',format:'jpeg',quality:85});
   await page.eval(()=>document.querySelector('#package').scrollIntoView({block:'start',behavior:'instant'}));await sleep(1800);
   const packages=await page.eval(()=>{const track=document.querySelector('[data-package-carousel]'),cards=[...track.querySelectorAll('.package-card')];return{count:cards.length,prices:cards.map(c=>c.querySelector('.price').getBoundingClientRect().top),actions:cards.map(c=>c.querySelector('.package-offer-actions').getBoundingClientRect().top),commonHeight:document.querySelector('.package-common').getBoundingClientRect().height,expanded:!track.querySelector('details'),overflow:document.documentElement.scrollWidth>innerWidth};});
   assert.equal(packages.count,3);assert.equal(packages.expanded,true);assert.equal(packages.overflow,false);
   if(width>=768)assert.ok(Math.max(...packages.actions)-Math.min(...packages.actions)<2,'Desktop package actions align');
   await page.screenshot({path:out+'/package-'+width+'.jpg',format:'jpeg',quality:87});
   if(width===1440)await pressFeedback(page,false,false,'[data-package-carousel] .package-offer-actions .button');
   if(width<768){
    await click(page,'[data-package-target="2"]');
    await wait(page,()=>document.querySelector('[data-package-target="2"]').getAttribute('aria-pressed')==='true');
    assert.equal(await page.eval(()=>document.querySelector('[data-package-position]').textContent),'3 / 3');
    await sleep(250);const indicator=await page.eval(()=>{const line=document.querySelector('.package-current-indicator').getBoundingClientRect(),button=document.querySelector('[data-package-target="2"]').getBoundingClientRect();return{left:line.left-button.left,right:line.right-button.right};});assert.ok(Math.abs(indicator.left)<2&&Math.abs(indicator.right)<2,'The moving package marker follows the selected label');
    await page.eval(()=>document.querySelector('[data-package-target="0"]').focus());
    for(const type of ['keyDown','keyUp'])await page.send('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,...(type==='keyDown'?{text:'\r',unmodifiedText:'\r'}:{})});
    await wait(page,()=>document.querySelector('[data-package-target="0"]').getAttribute('aria-pressed')==='true');
    await page.eval(()=>document.querySelector('[data-package-carousel]').scrollIntoView({block:'center',behavior:'instant'}));
    const point=await page.eval(()=>{const r=document.querySelector('[data-package-carousel]').getBoundingClientRect();return{x:r.left+r.width/2,y:Math.min(innerHeight-100,Math.max(110,r.top+80))};});
    await page.send('Input.dispatchMouseEvent',{type:'mouseWheel',...point,deltaX:280,deltaY:0});await sleep(500);
    assert.ok(await page.eval(()=>document.querySelector('[data-package-carousel]').scrollLeft>100),'Native horizontal scrolling remains available');
    await page.eval(()=>document.querySelector('[data-package-carousel]').scrollTo({left:0,behavior:'instant'}));await sleep(150);
    const swipe=await page.eval(()=>{const r=document.querySelector('[data-package-carousel]').getBoundingClientRect();return{x:r.left+r.width*.82,y:Math.min(innerHeight-100,Math.max(110,r.top+80)),travel:r.width*.6};});await page.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:swipe.x,y:swipe.y,id:1}]});for(let step=1;step<=8;step++){await page.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:swipe.x-swipe.travel*step/8,y:swipe.y,id:1}]});await sleep(20);}await page.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(page,()=>document.querySelector('[data-package-carousel]').scrollLeft>100);
    await page.eval(()=>scrollTo({top:0,behavior:'instant'}));await click(page,'[data-menu-toggle]');assert.equal(await page.eval(()=>document.querySelector('[data-menu-toggle]').getAttribute('aria-expanded')),'true');
    await page.eval(()=>{const a=document.querySelector('#main-nav').getAnimations()[0];if(a){a.pause();a.currentTime=75;}});await page.screenshot({path:out+'/menu-mid-'+width+'.jpg',format:'jpeg',quality:87});
    const menuFocus=await page.eval(()=>{const link=document.querySelector('#main-nav a');link.focus();return{focused:document.activeElement===link,opacity:getComputedStyle(link).opacity,surfaceOpacity:getComputedStyle(document.querySelector('#main-nav')).opacity};});assert.equal(menuFocus.focused,true);assert.equal(menuFocus.opacity,'1','A focused menu label never waits invisibly for its animation');assert.equal(menuFocus.surfaceOpacity,'1','The focused menu surface stays visible after the entrance is cancelled');
    const closing=await page.eval(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return{expanded:document.querySelector('[data-menu-toggle]').getAttribute('aria-expanded'),retained:document.querySelector('#main-nav').classList.contains('is-open'),inert:document.querySelector('#main-nav').inert};});
    assert.equal(closing.expanded,'false');assert.equal(closing.retained,true,'The mobile menu stays mounted for its exit');assert.equal(closing.inert,true,'Closing menu links are not focusable');
    await wait(page,()=>!document.querySelector('#main-nav').classList.contains('is-open'));
    const reopened=await page.eval(()=>{const button=document.querySelector('[data-menu-toggle]');button.click();button.click();button.click();return{expanded:button.getAttribute('aria-expanded'),inert:document.querySelector('#main-nav').inert};});assert.equal(reopened.expanded,'true');assert.equal(reopened.inert,false);await wait(page,()=>{const menu=document.querySelector('#main-nav');return getComputedStyle(menu).opacity==='1'&&menu.getAnimations().length===0&&[...menu.querySelectorAll('a')].every(a=>getComputedStyle(a).opacity==='1');});const menuRest=await page.eval(()=>{const menu=document.querySelector('#main-nav');return{opacity:getComputedStyle(menu).opacity,classes:menu.className,visibility:document.visibilityState,animations:menu.getAnimations().map(a=>({time:a.currentTime,state:a.playState,rate:a.playbackRate,duration:a.effect.getTiming().duration,frames:a.effect.getKeyframes()}))};});assert.equal(menuRest.opacity,'1',JSON.stringify(menuRest));
    for(const type of ['mousePressed','mouseReleased'])await page.send('Input.dispatchMouseEvent',{type,x:5,y:height-20,button:'left',clickCount:1});await wait(page,()=>!document.querySelector('#main-nav').classList.contains('is-open'));
   }
   await page.eval(()=>document.querySelector('#faq').scrollIntoView({block:'start',behavior:'instant'}));await sleep(400);
   const disclosure=await page.eval(()=>{const button=document.querySelector('[data-faq-toggle]'),panel=document.getElementById(button.getAttribute('aria-controls'));button.click();const opening=panel.getAnimations()[0];if(!opening)throw Error('FAQ entrance is missing');opening.pause();opening.currentTime=opening.effect.getTiming().duration*.45;const before=panel.getBoundingClientRect().height;button.click();const after=panel.getBoundingClientRect().height;return{before,after,expanded:button.getAttribute('aria-expanded')};});
   assert.ok(Math.abs(disclosure.before-disclosure.after)<2,'Reversing a FAQ continues from its visible height');assert.equal(disclosure.expanded,'false');
   await wait(page,()=>document.querySelector('[data-faq-panel]').hidden);
   await page.eval(()=>document.querySelector('[data-faq-toggle]').focus());for(const type of ['keyDown','keyUp'])await page.send('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,...(type==='keyDown'?{text:'\r',unmodifiedText:'\r'}:{})});
   await wait(page,()=>document.querySelector('[data-faq-toggle]').getAttribute('aria-expanded')==='true'&&document.querySelector('[data-faq-panel]').closest('details').open);await sleep(450);
   await page.screenshot({path:out+'/faq-'+width+'.jpg',format:'jpeg',quality:87});
   await page.goto(new URL('/katalog?lang=id',origin).href,{timeoutMs:60000,settleMs:300});await settled(page);
   await wait(page,()=>[...document.querySelectorAll('.theme-card:nth-child(-n+4) .catalog-thumbnail')].every(i=>i.complete&&i.naturalWidth>0));
   const catalog=await page.eval(()=>{const cards=[...document.querySelectorAll('.theme-card')],first=cards[0].getBoundingClientRect();return{columns:cards.filter(c=>Math.abs(c.getBoundingClientRect().top-first.top)<2).length,overflow:document.documentElement.scrollWidth>innerWidth,images:cards.map(c=>({src:c.querySelector('img').currentSrc,width:c.querySelector('img').getAttribute('width'),height:c.querySelector('img').getAttribute('height')})),previewSeparate:cards.every(c=>c.querySelector('[data-catalog-preview]').target==='_blank')};});
   assert.equal(catalog.overflow,false);assert.equal(catalog.previewSeparate,true);if(width===1440)assert.equal(catalog.columns,4);if(width<768)assert.equal(catalog.columns,2);
   assert.ok(catalog.images.every(i=>i.src&&new URL(i.src).origin===origin.origin&&i.width==='1080'&&i.height==='1350'),'Catalog previews keep the configured local image source and portrait dimensions');
   await page.screenshot({path:out+'/catalog-'+width+'.jpg',format:'jpeg',quality:87});
   assert.deepEqual(page.consoleErrors,[]);results.push({width,hero,packages,catalog,motion,passed:true});
  }finally{await page.close();}
 }
 for(const mode of process.env.RIMBA_MARKETING_WIDTHS?[]:['reduced-motion','without-javascript','english']){
  const page=await browser.newPage({width:390,height:900,mobile:true,reducedMotion:mode==='reduced-motion'});
  try{
   if(mode==='without-javascript')await page.send('Emulation.setScriptExecutionDisabled',{value:true});
   await page.goto(new URL(mode==='english'?'/en':'/?lang=id',origin).href,{timeoutMs:60000,settleMs:500});await settled(page);
   const state=await page.eval(()=>({heroAction:!!document.querySelector('.hero-actions a'),language:document.documentElement.lang,hero:document.querySelector('.hero-copy').textContent,footer:document.querySelector('.footer-introduction p').textContent,motions:document.getAnimations().filter(a=>a.animationName?.startsWith('rimba-')&&a.playState==='running').length}));
   assert.equal(state.heroAction,false);if(mode==='reduced-motion')assert.equal(state.motions,0);
   if(mode==='english'){assert.equal(state.language,'en');assert.ok(state.hero.includes('Rooted in love'));assert.ok(state.footer.includes('A space for your story.'));}
   if(mode==='reduced-motion'){
    await pressFeedback(page,true,true);
    const reduced=await page.eval(()=>{document.querySelector('[data-menu-toggle]').click();document.querySelector('[data-faq-toggle]').click();const menu=document.querySelector('#main-nav'),panel=document.querySelector('[data-faq-panel]');return{menuFrames:menu.getAnimations()[0].effect.getKeyframes(),faqFrames:panel.getAnimations()[0]?.effect.getKeyframes() ?? [],faqOpen:panel.closest('details').open};});const transforms=reduced.menuFrames.map(frame=>frame.transform).filter(value=>value!==undefined);assert.ok(transforms.length>=2&&transforms.every(value=>value==='none'),'Reduced-motion menus only fade');assert.ok(reduced.faqFrames.every(frame=>frame.height===undefined),'Reduced-motion FAQs do not animate height');assert.equal(reduced.faqOpen,true,'Reduced-motion FAQs remain usable');await sleep(250);await page.eval(()=>document.querySelector('[data-menu-toggle]').click());await sleep(250);
   }
   await page.screenshot({path:out+'/'+mode+'.jpg',format:'jpeg',quality:85});results.push({mode,...state,passed:true});
  }finally{await page.close();}
 }
 const report=process.env.RIMBA_MARKETING_WIDTHS?'browser-results-'+widths.join('-')+'.json':'browser-results.json';
 fs.writeFileSync(out+'/'+report,JSON.stringify(results,null,2));console.log(JSON.stringify(results.map(({width,mode,passed})=>({width,mode,passed}))));
}finally{await browser.close();}
process.exit(0);
