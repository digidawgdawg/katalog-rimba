import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../public/assets/react-invitation.js', import.meta.url), 'utf8');

function harness(mode = 'public', responseStatus = 201, origin = 'http://127.0.0.1:3101', withOpening = false, options = {}) {
    const settings = { mode, channel: 'a'.repeat(40), origin, hostOrigin: 'http://127.0.0.1:8000', url: origin + '/rimba', config: { templateId: 'warm-narrative', couple: { bride: { name: 'Sari' } } }, rsvpEndpoint: mode === 'public' ? 'http://127.0.0.1:8000/u/sari/rsvp' : null };
    settings.style = { animation: options.animation, decorations: options.decorations ?? true };
    settings.coverMode = options.coverMode;
    if(options.templateId)settings.config.templateId=options.templateId;
    if(options.sections) settings.config.sections={order:options.sections,enabled:Object.fromEntries(options.sections.map(id=>[id,!(options.disabledSections??[]).includes(id)]))};
    const messages = [], requests = [], handlers = {};
    const timers = [], animationFrames=[];
    const child = { postMessage: (message, origin) => messages.push({ message: JSON.parse(JSON.stringify(message)), origin }) };
    const frameEvents={};
    const frame = { contentWindow: child, inert: withOpening, dataset:{}, style:{values:{},setProperty(key,value){this.values[key]=value;}}, addEventListener:(name,listener)=>frameEvents[name]=listener, removeAttribute(){}, focus(){} };
    const childEvents=[],scrollCalls=[];
    const pane={scrollTop:0,scrollHeight:8000,clientHeight:800,offsetTop:20,offsetParent:null,getBoundingClientRect:()=>({top:20}),scrollTo(value){scrollCalls.push(value);this.scrollTop=value.top;}};
    const sections=(options.nodes??['cover','greeting','couple']).map((entry,index)=>({id:typeof entry==='string'?entry:entry.id??'',dataset:typeof entry==='string'?{}:{slideId:entry.slideId},offsetTop:index*800,offsetParent:pane,getBoundingClientRect:()=>({top:index*800+20-pane.scrollTop+(options.entranceOffset??0)}),closest:()=>pane}));
    const childDocument={body:{},documentElement:{dataset:{rimbaOpening:'closed'}},querySelector:()=>pane,querySelectorAll:()=>sections,dispatchEvent:event=>childEvents.push(event.type)};
    if(options.childDocument) {
        frame.contentDocument=childDocument;
        child.CustomEvent=class{constructor(type){this.type=type;}};
        child.location={hash:options.hash??'',pathname:'/renderers/warm-narrative',search:'?channel=test'};
        child.history={replaceState(_state,_title,url){child.location.hash='#'+url.split('#')[1];}};
    }
    if(options.crossOrigin)Object.defineProperty(frame,'contentDocument',{get(){throw Error('Cross-origin frame');}});
    const loading = { hidden: false, dataset:{} }, status = {};
    let retryClick;
    const retry = { addEventListener(_type,handler) { retryClick=handler; } };
    let openClick;
    const openButton={disabled:true,addEventListener:(_type,handler)=>{openClick=handler;}};
    let effectsClick;
    const effectsButton={attributes:{},setAttribute(name,value){this.attributes[name]=value;},addEventListener:(_type,handler)=>{effectsClick=handler;}};
    const artNotice = { hidden: true };
    const remoteArt = { complete: !!options.failedArt, naturalWidth: options.failedArt ? 0 : 1024, hidden: false, addEventListener(type, handler) { this[type] = handler; } };
    const desktopRemoteArt = { ...remoteArt };
    const minimalistArt = { ...remoteArt };
    const elegantArt = { ...remoteArt };
    const doorImage={complete:!options.pendingDoor,naturalWidth:1086,addEventListener(type,handler){this[type]=handler;}};
    const opening={hasAttribute:name=>name==='data-letter-cover'&&!!options.letterCover,dataset:{openingScene:options.scene,doorArt:options.doorArt,openingStyle:options.openingStyle,adatCover:options.adatCover},inert:false,setAttribute(){},querySelectorAll:selector=>selector.includes('data-minimalist-cover-art')||selector.includes('data-elegant-cover-art')?[...(options.minimalistArt&&selector.includes('data-minimalist-cover-art')?[minimalistArt]:[]),...(options.elegantArt&&selector.includes('data-elegant-cover-art')?[elegantArt]:[])]:options.remoteArt?[remoteArt]:[],querySelector:selector=>({'[data-opening-button]':openButton,'[data-opening-art-notice]':artNotice,'[data-opening-effects]':options.effects?effectsButton:null,'[data-door-frame] img':options.doorArt?doorImage:null})[selector]??null};
    opening.listeners={};
    opening.addEventListener=(type,listener)=>opening.listeners[type]=listener;
    opening.removeEventListener=(type,listener)=>{if(opening.listeners[type]===listener)delete opening.listeners[type];};
    const desktopFields = Object.fromEntries(['bride','groom','title','date'].map(name => [name,{textContent:'',attributes:{},setAttribute(key,value){this.attributes[key]=value;},removeAttribute(key){delete this.attributes[key];}}]));
    const desktopPanels = [0,1].map(()=>({inert:withOpening,removeAttribute(){}}));
    const desktop={dataset:{revealed:withOpening?'false':'true'},addEventListener:(type,handler)=>{handlers['desktop-'+type]=handler;},style:{values:{},setProperty(key,value){this.values[key]=value;}},querySelector:selector=>desktopFields[selector.match(/data-desktop-field="([^"]+)"/)?.[1]],querySelectorAll:selector=>selector==='[data-desktop-remote-art]'?(options.remoteArt?[desktopRemoteArt]:[]):desktopPanels};
    const container = { dataset:{},style:{setProperty(){}},querySelector: (selector) => ({ '[data-react-frame]': frame, '[data-react-loading]': loading, '[data-react-status]': status, '[data-react-retry]': retry, '[data-react-opening]':withOpening?opening:null, '[data-invitation-desktop-layout]':options.desktop?desktop:null })[selector] };
    const parent = {};
    if(options.locale)settings.config.locale=options.locale;
    if(options.loadingText)settings.loadingText=options.loadingText;
    const motionMedia = {matches:!!options.reduced,addEventListener:(type,handler)=>{handlers['motion-'+type]=handler;}};
    const window = { parent, requestAnimationFrame:handler=>options.deferPaint?animationFrames.push(handler):handler(), matchMedia:()=>motionMedia,addEventListener: (type, handler) => { handlers[type] = handler; } };
    if(options.cherieMotion)window.RimbaCherieOpening=options.cherieMotion;
    if(options.vellumMotion)window.RimbaVellumOpening=options.vellumMotion;
    const document = { documentElement:{dataset:{}},hidden:false,addEventListener:(type,handler)=>{handlers[type]=handler;},querySelector: selector => selector === '[data-react-invitation]' ? container : { content: 'test-csrf' }, getElementById: () => ({ textContent: JSON.stringify(settings) }) };
    vm.runInNewContext(source, { window, document, JSON, Set, Object, setTimeout: (handler, delay) => { timers.push({ handler, delay }); return timers.length; }, clearTimeout() {}, AbortSignal,
        fetch: async (url, options) => { requests.push({ url, options }); return { status: responseStatus, json: async () => responseStatus === 422 ? { errors: { guests: ['Jumlah tamu tidak valid.'] } } : { message: 'Tersimpan.' } }; },
    });
    return { settings, document, messages, requests, loading, status, retry, retryClick:()=>retryClick?.(), parent, frame,frameEvents,container,opening,openButton,effectsButton,remoteArt,desktopRemoteArt,minimalistArt,elegantArt,artNotice,timers,animationFrames,desktop,desktopFields,desktopPanels,childDocument,childEvents,scrollCalls,doorImage,child,pane,wheel:event=>handlers['desktop-wheel']?.(event),toggleEffects:()=>effectsClick?.(),reduceMotion:value=>{motionMedia.matches=value;handlers['motion-change']?.({matches:value});},hide:()=>{document.hidden=true;handlers.visibilitychange?.();},open:()=>openClick?.(),send:(data, overrides = {})=>handlers.message({source:child,origin:settings.origin,data:{channel:settings.channel,...data},...overrides}) };
}

test('the shared branded loader stops immediately on a trusted render and retains its retry lifecycle',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true);
    assert.equal(app.loading.dataset.loadingState,'loading');
    app.timers.find(timer=>timer.delay===30000).handler();
    assert.equal(app.loading.dataset.loadingState,'error');
    assert.equal(app.retry.hidden,false);
    assert.match(app.status.textContent,/belum dapat dimuat/);
    app.retryClick();
    assert.equal(app.loading.dataset.loadingState,'loading');
    assert.equal(app.retry.hidden,true);
    await app.send({type:'RIMBA_RENDERER_RENDERED'},{origin:'https://untrusted.example'});
    assert.equal(app.loading.hidden,false);
    await app.send({type:'RIMBA_RENDERER_RENDERED'});
    assert.equal(app.loading.hidden,true);
    assert.equal(app.loading.dataset.loadingState,'ready');
    assert.equal(app.openButton.disabled,false);
});

test('the shared loader honors animation settings, tab visibility, locale and custom loading copy',async()=>{
    const app=harness('private',201,'http://127.0.0.1:8000',false,{animation:false,locale:'en',loadingText:'A moment for our story.'});
    assert.equal(app.loading.dataset.loadingMotion,'reduced');
    assert.equal(app.status.textContent,'A moment for our story.');
    app.hide();assert.equal(app.loading.dataset.loadingHidden,'true');
    app.timers.find(timer=>timer.delay===30000).handler();
    assert.match(app.status.textContent,/could not be loaded/);
    const live=harness('private',201,'http://127.0.0.1:8000',false);
    await live.send({type:'RIMBA_EDITOR_UPDATE',settings:{...live.settings,style:{animation:false}}},{source:live.parent,origin:live.settings.hostOrigin});
    assert.equal(live.loading.dataset.loadingMotion,'reduced');
});

function wheelEvent(overrides={}){
    return {deltaY:120,deltaX:0,deltaMode:0,ctrlKey:false,shiftKey:false,defaultPrevented:false,target:{closest:selector=>selector==='[data-desktop-panel]'?{scrollHeight:800,clientHeight:800,scrollTop:0}:null},preventDefault(){this.defaultPrevented=true;},...overrides};
}

test('Vellum opens its envelope once before handing off to the original stationery cover',async()=>{
    let settled=0;
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'vellum-vow-scroll',openingStyle:'vellum',childDocument:true,hash:'#vv-gallery',nodes:['vv-cover','vv-gallery'],sections:['cover','gallery'],vellumMotion:{prepare:()=>({revealDelay:1300,finishDelay:2700,settleDelay:2100,settle:()=>settled++})}});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
    assert.equal(app.frame.inert,true,'input stays locked while the letter leaves its envelope');
    assert.equal(app.messages.some(entry=>entry.message.type==='RIMBA_RENDERER_OPEN'),false);
    const handoff=app.timers.find(timer=>timer.delay===1300);assert.ok(handoff);handoff.handler();
    assert.equal(app.childDocument.documentElement.dataset.rimbaOpening,'open');
    assert.equal(app.child.location.hash,'#vv-cover');
    assert.equal(app.frame.inert,true);
    const settle=app.timers.find(timer=>timer.delay===2100);assert.ok(settle);settle.handler();assert.equal(settled,1);
    const finish=app.timers.find(timer=>timer.delay===2700);assert.ok(finish);finish.handler();app.open();
    assert.equal(app.opening.hidden,true);
    assert.equal(app.frame.inert,false);
    assert.equal(settled,1);
    assert.equal(app.messages.filter(entry=>entry.message.type==='RIMBA_RENDERER_OPEN').length,1);
});

test('Cherie draws its closed envelope letter out before handing off to the actual hero',async()=>{
    let prepared=0;
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'cherie-rouge-scroll',childDocument:true,nodes:['cr-cover','cr-gallery'],hash:'#cr-gallery',cherieMotion:{prepare(){prepared++;return{revealDelay:1050,finishDelay:3100};}}});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();app.open();
    assert.equal(prepared,1);
    assert.equal(app.frame.inert,true,'drawing the letter must not allow scrolling the reader early');
    assert.equal(app.messages.some(entry=>entry.message.type==='RIMBA_RENDERER_OPEN'),false);
    assert.equal(app.opening.hidden,undefined);
    const reveal=app.timers.find(timer=>timer.delay===1050);assert.ok(reveal);reveal.handler();
    assert.equal(app.frame.inert,true,'hero animation may start behind the paper while input stays locked');
    assert.equal(app.child.location.hash,'#cr-cover');
    assert.equal(app.messages.filter(entry=>entry.message.type==='RIMBA_RENDERER_OPEN').length,1);
    assert.notEqual(app.opening.hidden,true);
    const finish=app.timers.find(timer=>timer.delay===3100);assert.ok(finish);finish.handler();
    assert.equal(app.opening.hidden,true);
    assert.equal(app.frame.inert,false);
    assert.equal(app.messages.filter(entry=>entry.message.type==='RIMBA_RENDERER_OPEN').length,1);
});

test('Cherie preserves access when reduced motion is preferred or its optional geometry helper fails',async()=>{
    for(const options of [{reduced:true},{animation:false},{}, {cherieMotion:{prepare:()=>null}}, {cherieMotion:{prepare(){throw Error('Unavailable geometry');}}}]){
        const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'cherie-rouge-scroll',...options});
        await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
        assert.equal(app.opening.dataset.openingMotion,'reduced');
        assert.equal(app.messages.filter(entry=>entry.message.type==='RIMBA_RENDERER_OPEN').length,1);
        const finish=app.timers.find(timer=>timer.delay===180);assert.ok(finish);finish.handler();
        assert.equal(app.opening.hidden,true);
    }
});

test('enabling reduced motion during Cherie extraction completes the handoff once',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'cherie-rouge-scroll',cherieMotion:{prepare:()=>({revealDelay:1050,finishDelay:3100})}});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
    assert.equal(app.frame.inert,true);app.reduceMotion(true);
    assert.equal(app.frame.inert,false);assert.equal(app.opening.hidden,true);
    app.frame.focus=()=>assert.fail('a completed Cherie handoff must not steal focus when its old timer fires');
    app.timers.find(timer=>timer.delay===1050).handler();app.timers.find(timer=>timer.delay===3100).handler();
    assert.equal(app.messages.filter(entry=>entry.message.type==='RIMBA_RENDERER_OPEN').length,1);
});

test('Vellum reduced motion immediately exposes the reader with only a short cover fade',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'vellum-vow-scroll',openingStyle:'vellum',reduced:true});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
    assert.equal(app.messages.some(entry=>entry.message.type==='RIMBA_RENDERER_OPEN'),true);
    assert.equal(app.timers.some(timer=>timer.delay===450),false);
    const finish=app.timers.find(timer=>timer.delay===180);assert.ok(finish);finish.handler();assert.equal(app.opening.hidden,true);
});

test('Vellum stays accessible if paper geometry fails or reduced motion is enabled during extraction',async()=>{
    for(const vellumMotion of [undefined,{prepare:()=>null},{prepare(){throw Error('No geometry');}}]){
        const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'vellum-vow-scroll',vellumMotion});
        await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
        assert.equal(app.opening.dataset.openingMotion,'reduced');
        app.timers.find(timer=>timer.delay===180).handler();assert.equal(app.opening.hidden,true);
        assert.equal(app.frame.inert,false);
    }
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'vellum-vow-scroll',vellumMotion:{prepare:()=>({revealDelay:1300,finishDelay:2700})}});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();app.reduceMotion(true);
    assert.equal(app.opening.hidden,true);assert.equal(app.frame.inert,false);
    app.timers.find(timer=>timer.delay===1300).handler();app.timers.find(timer=>timer.delay===2700).handler();
    assert.equal(app.messages.filter(entry=>entry.message.type==='RIMBA_RENDERER_OPEN').length,1);
});

test('Jardin opens its gate once and hands off to the hero while the gate is still opening',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'jardin-reverie-scroll',openingStyle:'elegant',childDocument:true,hash:'#jr-gallery',nodes:['jr-cover','jr-gallery'],sections:['cover','gallery'],effects:true});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.toggleEffects();app.open();app.open();
    assert.equal(app.frame.inert,false);
    assert.equal(app.opening.dataset.state,'leaving');
    assert.equal(app.messages.some(entry=>entry.message.type==='RIMBA_RENDERER_OPEN'),false);
    const handoff=app.timers.filter(timer=>timer.delay===600);
    assert.equal(handoff.length,1);handoff[0].handler();
    assert.equal(app.childDocument.documentElement.dataset.rimbaOpening,'open');
    assert.equal(app.child.location.hash,'#jr-cover');
    assert.equal(app.scrollCalls.at(-1).top,0);
    assert.notEqual(app.opening.hidden,true);
    assert.equal(app.messages.find(entry=>entry.message.type==='RIMBA_RENDERER_OPEN').message.ambientEnabled,false);
    const finish=app.timers.filter(timer=>timer.delay===1450);
    assert.equal(finish.length,1);finish[0].handler();app.open();
    assert.equal(app.opening.hidden,true);
    assert.equal(app.messages.filter(entry=>entry.message.type==='RIMBA_RENDERER_OPEN').length,1);
});

test('Jardin reduced motion and disabled animation expose the hero without a gate travel delay',async()=>{
    for(const options of [{reduced:true},{animation:false}]){
        const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'jardin-reverie-scroll',openingStyle:'elegant',childDocument:true,...options});
        await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
        assert.equal(app.childDocument.documentElement.dataset.rimbaOpening,'open');
        assert.equal(app.messages.filter(entry=>entry.message.type==='RIMBA_RENDERER_OPEN').length,1);
        assert.equal(app.timers.some(timer=>timer.delay===600||timer.delay===1450),false);
        const finish=app.timers.find(timer=>timer.delay===180);assert.ok(finish);finish.handler();assert.equal(app.opening.hidden,true);
    }
});

test('lower package covers cannot enable decorative effects while their section handoff stays animated',async()=>{
    const app=harness('public',201,'http://127.0.0.1:8000',true,{decorations:false,effects:true,adatCover:'lentera-xi-scroll'});
    assert.equal(app.document.documentElement.dataset.rimbaDecorations,'off');
    app.toggleEffects();assert.equal(app.opening.dataset.ambient,'off');
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
    assert.equal(app.opening.dataset.openingMotion,'full');
    const handoff=app.messages.find(entry=>entry.message.type==='RIMBA_RENDERER_OPEN').message;
    assert.equal(handoff.ambientEnabled,false);assert.equal(handoff.motionFull,false);
});

test('live editor changes immediately update host decorative policy without closing the reader',async()=>{
    const app=harness('private',201,'http://127.0.0.1:8000',false,{decorations:true});
    assert.equal(app.document.documentElement.dataset.rimbaDecorations,'on');
    const next={...app.settings,style:{animation:true,decorations:false}};
    await app.send({type:'RIMBA_EDITOR_UPDATE',settings:next},{source:app.parent,origin:app.settings.hostOrigin});
    assert.equal(app.document.documentElement.dataset.rimbaDecorations,'off');
    assert.equal(app.messages.at(-1).message.style.animation,true);
    assert.equal(app.messages.at(-1).message.style.decorations,false);
    assert.equal(app.frame.inert,false);
});

test('Melayu desktop side panels relay wheel motion to the unlocked invitation reader',()=>{
    const app=harness('private',201,'http://127.0.0.1:8000',false,{desktop:true,childDocument:true,templateId:'melayu'});
    const pixel=wheelEvent();app.wheel(pixel);assert.equal(app.pane.scrollTop,120);assert.equal(pixel.defaultPrevented,true);
    app.wheel(wheelEvent({deltaY:3,deltaMode:1}));assert.equal(app.pane.scrollTop,168);
    app.wheel(wheelEvent({deltaY:1,deltaMode:2}));assert.equal(app.pane.scrollTop,968);
    app.wheel(wheelEvent({deltaY:-2000}));assert.equal(app.pane.scrollTop,0);
    const edge=wheelEvent({deltaY:-120});app.wheel(edge);assert.equal(edge.defaultPrevented,false);
});

test('desktop wheel forwarding preserves zoom, horizontal gestures, controls and independently scrollable side panels',()=>{
    const app=harness('private',201,'http://127.0.0.1:8000',false,{desktop:true,childDocument:true,templateId:'melayu'});
    const panel={scrollHeight:2000,clientHeight:800,scrollTop:0};
    const scrollingPanel=wheelEvent({target:{closest:selector=>selector==='[data-desktop-panel]'?panel:null}});
    const control=wheelEvent({target:{closest:selector=>selector==='[data-desktop-panel]'?{}:selector.startsWith('input')?{}:null}});
    for(const event of [wheelEvent({ctrlKey:true}),wheelEvent({shiftKey:true}),wheelEvent({deltaX:300}),scrollingPanel,control]){app.wheel(event);assert.equal(app.pane.scrollTop,0);assert.equal(event.defaultPrevented,false);}
    const other=harness('private',201,'http://127.0.0.1:8000',false,{desktop:true,childDocument:true});other.wheel(wheelEvent());assert.equal(other.pane.scrollTop,0);
});

test('a long side panel hands wheel scrolling back to the reader only at its own boundary',()=>{
    const app=harness('private',201,'http://127.0.0.1:8000',false,{desktop:true,childDocument:true,templateId:'melayu'});
    const panel={scrollHeight:2000,clientHeight:800,scrollTop:1200};
    const forward=wheelEvent({target:{closest:selector=>selector==='[data-desktop-panel]'?panel:null}});
    app.wheel(forward);assert.equal(app.pane.scrollTop,120);assert.equal(forward.defaultPrevented,true);
    const upward=wheelEvent({deltaY:-120,target:forward.target});app.wheel(upward);assert.equal(app.pane.scrollTop,120);assert.equal(upward.defaultPrevented,false);
});

test('wheel forwarding cannot open the cover and tolerates inaccessible external frames',()=>{
    const locked=harness('catalog',201,'http://127.0.0.1:8000',true,{desktop:true,childDocument:true,templateId:'melayu'});
    const event=wheelEvent();locked.wheel(event);assert.equal(locked.pane.scrollTop,0);assert.equal(event.defaultPrevented,false);
    const external=harness('private',201,'https://outside.test',false,{desktop:true,crossOrigin:true,templateId:'melayu'});
    assert.doesNotThrow(()=>external.wheel(wheelEvent()));
});

test('catalog wheel scrolling becomes available after the trusted Melayu cover has finished opening',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{desktop:true,childDocument:true,templateId:'melayu',openingStyle:'melayu'});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
    app.wheel(wheelEvent());assert.equal(app.pane.scrollTop,0);
    app.timers.find(timer=>timer.delay===260).handler();
    assert.equal(app.opening.hidden,true);app.wheel(wheelEvent());assert.equal(app.pane.scrollTop,120);
});

test('a failed minimalist cover photo falls back to typography without bypassing reader readiness',async()=>{
    for(const failedArt of [false,true]){
        const app=harness('catalog',201,'http://127.0.0.1:8000',true,{minimalistArt:true,failedArt});
        if(!failedArt){assert.equal(app.minimalistArt.hidden,false);app.minimalistArt.error();}
        assert.equal(app.minimalistArt.hidden,true);
        assert.equal(app.opening.dataset.coverHasArt,'false');
        assert.equal(app.openButton.disabled,true);
        await app.send({type:'RIMBA_RENDERER_RENDERED'});
        assert.equal(app.openButton.disabled,false);app.open();assert.equal(app.frame.inert,false);
    }
});

test('elegant portrait failures never prevent a trusted-ready cover from opening',async()=>{
    for(const failedArt of [false,true]){
        const app=harness('catalog',201,'http://127.0.0.1:8000',true,{openingStyle:'elegant',elegantArt:true,failedArt});
        if(!failedArt){app.elegantArt.error();}
        assert.equal(app.elegantArt.hidden,true);
        assert.equal(app.opening.dataset.coverHasArt,'false');
        assert.equal(app.openButton.disabled,true);
        await app.send({type:'RIMBA_RENDERER_RENDERED'});
        app.open(); assert.equal(app.frame.inert,false);
    }
});

test('elegant handoff is prompt, respects device and customer motion settings, and keeps the original cover',async()=>{
    for(const preferences of [{},{reduced:true},{animation:false}]){
        const app=harness('catalog',201,'http://127.0.0.1:8000',true,{openingStyle:'elegant',childDocument:true,hash:'#greeting',nodes:['before','cover','greeting'],sections:['cover','greeting','couple'],...preferences});
        assert.equal(app.opening.dataset.arrival,'pending');
        await app.send({type:'RIMBA_RENDERER_RENDERED'},{origin:'https://evil.test'});
        assert.equal(app.openButton.disabled,true);
        await app.send({type:'RIMBA_RENDERER_RENDERED'});
        assert.equal(app.opening.dataset.arrival,'ready');
        app.open();
        const reduced=preferences.reduced||preferences.animation===false;
        assert.equal(app.opening.dataset.openingMotion,reduced?'reduced':'full');
        assert.equal(app.frame.inert,false);
        assert.equal(app.childDocument.documentElement.dataset.rimbaOpening,'open');
        assert.deepEqual(app.childEvents,['invitation-open']);
        assert.equal(app.scrollCalls[0].top,800);
        assert.equal(app.child.location.hash,'#cover');
        const cleanup=app.timers.find(timer=>timer.delay===(reduced?180:260));
        assert.ok(cleanup,'cleanup matches the outgoing elegant transition');
        cleanup.handler(); assert.equal(app.opening.hidden,true);
        app.open(); assert.deepEqual(app.childEvents,['invitation-open'],'repeated clicks never restart the transition or audio');
    }
});

test('cover entrance begins only after trusted content is ready and waits separately for the door artwork',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{scene:'floral-gate',doorArt:'ornate',pendingDoor:true});
    assert.equal(app.opening.dataset.arrival,'pending');
    assert.equal(app.opening.dataset.doorReady,'pending');
    await app.send({type:'RIMBA_RENDERER_RENDERED'},{origin:'https://evil.test'});
    assert.equal(app.opening.dataset.arrival,'pending');
    await app.send({type:'RIMBA_RENDERER_RENDERED'});
    assert.equal(app.opening.dataset.arrival,'ready');
    assert.equal(app.openButton.disabled,false,'Decorative images never lock an otherwise ready invitation');
    assert.equal(app.opening.dataset.doorReady,'pending');
    app.doorImage.load();
    assert.equal(app.opening.dataset.doorReady,'ready');
});

test('ornate cover overlaps its departure with the original template cover and starts audio on the original click',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{scene:'floral-gate',doorArt:'ornate',childDocument:true,desktop:true,sections:['cover','greeting','couple']});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
    assert.deepEqual(app.childEvents,['invitation-open']);
    assert.equal(app.childDocument.documentElement.dataset.rimbaOpening,'closed');
    assert.equal(app.scrollCalls.length,0);
    assert.equal(app.messages.length,0);
    await app.send({type:'RIMBA_RENDERER_RENDERED'});
    assert.equal(app.messages.length,0,'Repeated ready messages cannot start the content behind the closed door');
    app.timers.find(timer=>timer.delay===620).handler();
    assert.equal(app.scrollCalls[0].top,0);
    assert.equal(app.scrollCalls[0].behavior,'instant');
    assert.equal(app.child.location.hash,'#cover');
    assert.equal(app.childDocument.documentElement.dataset.rimbaOpening,'open');
    assert.equal(app.desktop.dataset.revealed,'true');
    assert.notEqual(app.opening.hidden,true,'Content appears during the outgoing fade');
    assert.equal(app.messages[0].message.audioStarted,true);
    const count=app.messages.length;app.open();app.timers.at(-1).handler();
    assert.equal(app.messages.length,count);
    assert.equal(app.opening.hidden,true);
});

test('the first handoff opens the original prefixed cover even when a gallery deep link was present',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{scene:'floral-gate',doorArt:'ornate',childDocument:true,sections:['cover','greeting','gallery'],nodes:['rs-cover','rs-greeting','rs-gallery'],hash:'#rs-gallery'});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();app.timers.find(timer=>timer.delay===620).handler();
    assert.equal(app.scrollCalls[0].top,0);
    assert.equal(app.child.location.hash,'#rs-cover');
});

test('reduced motion reveals the original cover immediately while retaining the short outer fade',async()=>{
    for(const reduced of [{reduced:true},{animation:false}]) {
        const app=harness('catalog',201,'http://127.0.0.1:8000',true,{scene:'floral-gate',doorArt:'ornate',childDocument:true,...reduced,sections:['cover','greeting']});
        await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
        assert.equal(app.scrollCalls[0].top,0);
        assert.equal(app.child.location.hash,'#cover');
        assert.equal(app.messages[0].message.type,'RIMBA_RENDERER_OPEN');
        assert.equal(app.timers.at(-1).delay,180);
        assert.equal(app.timers.some(timer=>timer.delay===620),false);
    }
});

test('slide-engine masters select their cover rather than hero or greeting',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{scene:'floral-gate',doorArt:'ornate',childDocument:true,sections:['cover','hero','greeting'],disabledSections:['hero'],nodes:[{slideId:'cover'},{slideId:'hero'},{slideId:'greeting'}],hash:'#hero'});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();app.timers.find(timer=>timer.delay===620).handler();
    assert.equal(app.scrollCalls[0].top,0);
    assert.equal(app.child.location.hash,'#cover');
});

test('a missing decorative door image does not block entering a ready invitation',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{scene:'floral-gate',doorArt:'ornate',pendingDoor:true});
    app.doorImage.error();
    assert.equal(app.opening.dataset.doorReady,'ready');
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();app.timers.at(-1).handler();
    assert.equal(app.opening.hidden,true);
    assert.equal(app.messages.filter(item=>item.message.type==='RIMBA_RENDERER_OPEN').length,1);
});

test('separate-origin preview servers retain their opening handshake when DOM navigation is unavailable',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:3101',true,{scene:'floral-gate',doorArt:'ornate',crossOrigin:true});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();app.timers.at(-1).handler();
    assert.equal(app.opening.hidden,true);
    assert.equal(app.messages[0].origin,app.settings.origin);
    assert.equal(app.messages[0].message.type,'RIMBA_RENDERER_OPEN');
    assert.equal(app.messages[0].message.audioStarted,false);
});

test('a master with only its cover enabled still opens that cover',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{scene:'floral-gate',doorArt:'ornate',childDocument:true,sections:['cover','greeting'],disabledSections:['greeting']});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();app.timers.at(-1).handler();
    assert.equal(app.scrollCalls[0].top,0);
    assert.equal(app.child.location.hash,'#cover');
    assert.equal(app.opening.hidden,true);
});

test('a missing or disabled template cover never jumps to a different content section',async()=>{
    for(const configuration of [
        {nodes:['greeting','gallery']},
        {nodes:['cover','greeting','gallery'],disabledSections:['cover']},
    ]) {
        const app=harness('catalog',201,'http://127.0.0.1:8000',true,{scene:'floral-gate',doorArt:'ornate',childDocument:true,sections:['cover','greeting','gallery'],hash:'#gallery',...configuration});
        await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();app.timers.find(timer=>timer.delay===620).handler();
        assert.equal(app.scrollCalls.length,0);
        assert.equal(app.child.location.hash,'#gallery');
        assert.equal(app.childDocument.documentElement.dataset.rimbaOpening,'open');
        assert.equal(app.messages[0].message.type,'RIMBA_RENDERER_OPEN');
    }
});

test('template cover positioning uses layout offsets even when the cover follows another DOM section',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{scene:'floral-gate',doorArt:'ornate',childDocument:true,sections:['cover','greeting'],nodes:['greeting','cover'],entranceOffset:18});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();app.timers.find(timer=>timer.delay===620).handler();
    assert.equal(app.scrollCalls[0].top,800);
    assert.equal(app.child.location.hash,'#cover');
});

test('failed remote side-panel artwork is hidden without blocking the invitation', async () => {
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{desktop:true,remoteArt:true});
    app.desktopRemoteArt.error();
    assert.equal(app.desktopRemoteArt.hidden,true);
    await app.send({type:'RIMBA_RENDERER_RENDERED'});
    app.open();
    app.timers.at(-1).handler();
    assert.equal(app.desktop.dataset.revealed,'true');
    assert.equal(app.loading.hidden,true);

    const alreadyFailed=harness('private',201,'http://127.0.0.1:8000',false,{desktop:true,remoteArt:true,failedArt:true});
    assert.equal(alreadyFailed.desktopRemoteArt.hidden,true);
});

test('desktop panels reveal during the outgoing cover and stay inert until handoff', async () => {
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{desktop:true,scene:'floral-gate'});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});
    app.open();
    assert.equal(app.desktop.dataset.revealed,'false');
    assert.ok(app.desktopPanels.every(panel=>panel.inert));
    app.timers.find(timer=>timer.delay===620).handler();
    assert.equal(app.desktop.dataset.revealed,'true');
    assert.ok(app.desktopPanels.every(panel=>!panel.inert));
    assert.notEqual(app.opening.hidden,true);
});

test('private editor updates desktop names, date and safe appearance without reloading the reader', async () => {
    const app=harness('private',201,'http://127.0.0.1:8000',false,{desktop:true});
    const next={...app.settings,config:{templateId:'warm-narrative',couple:{bride:{name:'<img src=x onerror=alert(1)>'},groom:{name:'Arif'}},weddingDate:'2041-02-14',coverTitle:'Hari Bahagia'},style:{palette:{bg:'#F1F2F3',text:'#26332A',gold:'url(https://evil.test)'},fontFamily:'Georgia; color:red',animation:false}};
    await app.send({type:'RIMBA_EDITOR_UPDATE',settings:next},{source:app.parent,origin:app.settings.hostOrigin});
    assert.equal(app.desktopFields.bride.textContent,'<img src=x onerror=alert(1)>');
    assert.equal(app.desktopFields.bride.innerHTML,undefined);
    assert.equal(app.desktopFields.groom.textContent,'Arif');
    assert.equal(app.desktopFields.date.textContent,'14 Februari 2041');
    assert.equal(app.desktop.style.values['--desktop-bg'],'#F1F2F3');
    assert.equal(app.desktop.style.values['--desktop-accent'],'#346739');
    assert.equal(app.desktop.style.values['--desktop-heading'],"'Playfair Display SC', Georgia, serif");
    assert.equal(app.desktop.dataset.desktopMotion,'reduced');
    assert.equal(app.desktop.dataset.revealed,'true');
    assert.equal(app.frame.src,undefined);
    next.config.weddingDate='';
    await app.send({type:'RIMBA_EDITOR_UPDATE',settings:next},{source:app.parent,origin:app.settings.hostOrigin});
    assert.equal(app.desktopFields.date.textContent,'Tanggal akan diumumkan');
    assert.equal(app.desktopFields.date.attributes.datetime,undefined);
});

test('floral gates finish their first opening once while the reader unlocks immediately', async () => {
    for (const options of [{}, { reduced: true }, { animation: false }]) {
        const app = harness('catalog', 201, 'http://127.0.0.1:8000', true, { ...options, scene: 'floral-gate' });
        app.open();
        assert.equal(app.frame.inert, true);
        await app.send({ type: 'RIMBA_RENDERER_RENDERED' });
        app.open();
        assert.equal(app.frame.inert, false);
        const reduced = options.reduced || options.animation === false;
        assert.equal(app.opening.dataset.openingMotion, reduced ? 'reduced' : 'full');
        assert.equal(app.timers.at(-1).delay, reduced ? 180 : 1050);
        if(!reduced) app.timers.find(timer=>timer.delay===620).handler();
        assert.equal(app.messages.at(-1).message.type, 'RIMBA_RENDERER_OPEN');
        const count = app.messages.length;
        app.open();
        assert.equal(app.messages.length, count);
        app.timers.at(-1).handler();
        assert.equal(app.opening.hidden, true);
    }
});

test('failed original cover art is explained without preventing a ready invitation from opening', async () => {
    for (const failedArt of [false, true]) {
        const app = harness('catalog', 201, 'http://127.0.0.1:8000', true, { remoteArt: true, failedArt });
        if (!failedArt) {
            assert.equal(app.artNotice.hidden, true);
            app.remoteArt.error();
        }
        assert.equal(app.artNotice.hidden, false);
        assert.equal(app.remoteArt.hidden, true);
        await app.send({ type: 'RIMBA_RENDERER_RENDERED' });
        app.open();
        assert.equal(app.frame.inert, false);
        assert.ok(app.messages.some(({ message }) => message.type === 'RIMBA_RENDERER_OPEN'));
    }
});

test('pre-existing category covers wait for a click after trusted readiness and start audio on that gesture',async()=>{
    for(const mode of ['catalog','public']) {
        for(const openingStyle of ['minimalist','elegant','garden']) {
            const app=harness(mode,201,'http://127.0.0.1:8000',true,{coverMode:'existing',openingStyle,desktop:true,childDocument:true});
            await app.send({type:'RIMBA_RENDERER_RENDERED'},{origin:'https://evil.test'});
            assert.equal(app.openButton.disabled,true);assert.equal(app.frame.inert,true);
            await app.send({type:'RIMBA_RENDERER_RENDERED'});
            assert.equal(app.openButton.disabled,false);assert.equal(app.frame.inert,true);
            assert.equal(app.messages.length,0);assert.equal(app.childEvents.length,0);
            app.open();assert.equal(app.frame.inert,false);
            assert.equal(app.childEvents.filter(event=>event==='invitation-open').length,1);
            assert.equal(app.messages.at(-1).message.type,'RIMBA_RENDERER_OPEN');
            assert.equal(app.messages.at(-1).message.audioStarted,true);
            const count=app.messages.length;app.open();assert.equal(app.messages.length,count);
            app.timers.at(-1).handler();assert.equal(app.opening.hidden,true);
        }
    }
});

test('the Linen Letter minimalist cover hands off once to its own cover and preserves audio and reduced motion',async()=>{
    for(const reduced of [false,true]) {
        const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'linen-letter',openingStyle:'minimalist',reduced,childDocument:true,nodes:['greeting','cover','couple']});
        app.open();assert.equal(app.frame.inert,true);
        await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
        assert.equal(app.scrollCalls[0].top,800);assert.equal(app.childEvents.filter(event=>event==='invitation-open').length,1);
        assert.equal(app.opening.dataset.openingMotion,reduced?'reduced':'full');
        assert.equal(app.messages.at(-1).message.ambientEnabled,!reduced);
        const count=app.messages.length;app.open();assert.equal(app.messages.length,count);
        app.timers.at(-1).handler();assert.equal(app.opening.hidden,true);
    }
});

test('Celeste Amour keeps the reader locked through its envelope sequence and honors reduced motion',async()=>{
    for(const reduced of [false,true]) {
        const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'celeste-amour',openingStyle:'elegant',reduced,childDocument:true,nodes:['greeting','cover','couple']});
        app.open();assert.equal(app.frame.inert,true);
        await app.send({type:'RIMBA_RENDERER_RENDERED'},{origin:'https://evil.test'});assert.equal(app.openButton.disabled,true);
        await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
        assert.equal(app.frame.inert,true);
        if(!reduced){assert.equal(app.messages.some(item=>item.message.type==='RIMBA_RENDERER_OPEN'),false);app.timers.find(timer=>timer.delay===2400).handler();}
        assert.equal(app.scrollCalls[0].top,800);
        assert.equal(app.childEvents.filter(event=>event==='invitation-open').length,1);
        assert.equal(app.timers.at(-1).delay,reduced?180:4000);
        const count=app.messages.length;app.open();assert.equal(app.messages.length,count);
        app.timers.at(-1).handler();assert.equal(app.opening.hidden,true);assert.equal(app.frame.inert,false);
    }
});

test('Celeste follows the completed visual handoff while ignoring child transitions and keeps a bounded fallback',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'celeste-amour',openingStyle:'elegant',childDocument:true});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
    const finish=app.opening.listeners.transitionend;
    assert.equal(typeof finish,'function');
    finish({target:{},propertyName:'opacity'});finish({target:app.opening,propertyName:'transform'});
    assert.notEqual(app.opening.hidden,true);assert.equal(app.frame.inert,true);
    finish({target:app.opening,propertyName:'opacity'});
    assert.equal(app.opening.hidden,true);assert.equal(app.frame.inert,false);
    assert.equal(app.opening.listeners.transitionend,undefined);
    const count=app.messages.length;app.timers.find(timer=>timer.delay===4000).handler();
    assert.equal(app.messages.length,count);
});

test('Celeste finishes its handoff once when reduced motion is enabled during the flap opening',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'celeste-amour',openingStyle:'elegant',childDocument:true,nodes:['greeting','cover','couple']});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
    assert.equal(app.frame.inert,true);
    app.reduceMotion(true);
    assert.equal(app.opening.hidden,true);assert.equal(app.frame.inert,false);
    const count=app.messages.filter(item=>item.message.type==='RIMBA_RENDERER_OPEN').length;
    assert.equal(count,1);
    app.timers.find(timer=>timer.delay===2400).handler();
    app.timers.find(timer=>timer.delay===4000).handler();
    assert.equal(app.messages.filter(item=>item.message.type==='RIMBA_RENDERER_OPEN').length,count);
});

test('all six Adat covers preserve trusted readiness, opening audio and the cover scroll target',async()=>{
    for(const templateId of ['dayak','melayu','lentera-xi-scroll','warm-narrative','prada-melati','insang-kencana']) {
        const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId,adatCover:templateId,effects:true,childDocument:true,nodes:['greeting','cover','couple']});
        app.open();assert.equal(app.frame.inert,true);
        await app.send({type:'RIMBA_RENDERER_RENDERED',channel:'forged'});assert.equal(app.openButton.disabled,true);
        await app.send({type:'RIMBA_RENDERER_RENDERED'});
        app.toggleEffects();assert.equal(app.opening.dataset.ambient,'off');
        app.open();assert.equal(app.frame.inert,false);assert.equal(app.opening.inert,true);
        assert.equal(app.childEvents.filter(event=>event==='invitation-open').length,1);
        assert.equal(app.scrollCalls[0].top,800);
        assert.equal(app.messages.at(-1).message.ambientEnabled,false);
        assert.equal(app.timers.at(-1).delay,480);
        app.open();assert.equal(app.childEvents.filter(event=>event==='invitation-open').length,1);
        app.timers.at(-1).handler();assert.equal(app.opening.hidden,true);
    }
});

test('Adat motion follows device and disabled animation settings, including a live preference change',async()=>{
    for(const options of [{reduced:true},{animation:false}]) {
        const app=harness('catalog',201,'http://127.0.0.1:8000',true,{...options,adatCover:'dayak',effects:true});
        assert.equal(app.effectsButton.disabled,true);
        assert.equal(app.effectsButton.attributes['aria-pressed'],'false');
        app.toggleEffects();assert.equal(app.opening.dataset.ambient,'off');
        await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
        assert.equal(app.timers.at(-1).delay,180);
        assert.equal(app.opening.dataset.openingMotion,'reduced');
    }
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{adatCover:'melayu',effects:true});
    assert.equal(app.opening.dataset.ambient,'on');
    app.reduceMotion(true);assert.equal(app.opening.dataset.ambient,'off');assert.equal(app.effectsButton.disabled,true);
    app.reduceMotion(false);assert.equal(app.effectsButton.disabled,false);assert.equal(app.opening.dataset.ambient,'off');
    app.toggleEffects();assert.equal(app.opening.dataset.ambient,'on');
    app.hide();assert.equal(app.opening.dataset.ambientHidden,'true');
});

test('cover particles honor reduced motion, explicit opt-in, visibility and pause before opening',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{effects:true,reduced:true});
    assert.equal(app.effectsButton.attributes['aria-pressed'],'false');assert.equal(app.opening.dataset.ambient,'off');
    app.toggleEffects();assert.equal(app.effectsButton.attributes['aria-pressed'],'true');assert.equal(app.opening.dataset.motion,'full');
    app.hide();assert.equal(app.opening.dataset.ambientHidden,'true');
    app.toggleEffects();assert.equal(app.opening.dataset.ambient,'off');
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
    assert.equal(app.messages.at(-1).message.ambientEnabled,false);assert.equal(app.messages.at(-1).message.motionFull,false);
});

test('a cover opens only after the trusted renderer is ready and unlocks the iframe immediately',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true);
    app.open();assert.equal(app.frame.inert,true);assert.equal(app.messages.length,0);
    await app.send({type:'RIMBA_RENDERER_RENDERED'},{origin:'https://evil.test'});assert.equal(app.openButton.disabled,true);
    await app.send({type:'RIMBA_RENDERER_RENDERED'});assert.equal(app.openButton.disabled,false);
    app.open();assert.equal(app.frame.inert,false);assert.equal(app.opening.dataset.state,'leaving');assert.equal(app.opening.inert,true);
    assert.equal(app.messages.at(-1).message.type,'RIMBA_RENDERER_OPEN');
    const count=app.messages.length;app.open();assert.equal(app.messages.length,count);
});

test('a closed cover cannot persist an RSVP even if its renderer sends a submit message',async()=>{
    const app=harness('public',201,'http://127.0.0.1:8000',true);
    await app.send({type:'RIMBA_RENDERER_RENDERED'});
    const submission={type:'RIMBA_RSVP_SUBMIT',requestId:'before-open',data:{name:'Sahabat'}};
    await app.send(submission);assert.equal(app.requests.length,0);
    app.open();await app.send(submission);assert.equal(app.requests.length,1);
});

test('sends customer data only to the expected renderer after its handshake', async () => {
    const app = harness();
    await app.send({ type: 'RIMBA_RENDERER_READY' });
    assert.equal(app.messages[0].origin, app.settings.origin);
    assert.equal(app.messages[0].message.config.couple.bride.name, 'Sari');
    await app.send({ type: 'RIMBA_RENDERER_RENDERED' });
    assert.equal(app.loading.hidden, true);
});

test('rejects forged origins, other windows, and incorrect channels', async () => {
    const app = harness();
    await app.send({ type: 'RIMBA_RENDERER_READY' }, { origin: 'http://127.0.0.1:3101.evil.test' });
    await app.send({ type: 'RIMBA_RENDERER_READY' }, { source: {} });
    await app.send({ type: 'RIMBA_RENDERER_READY', channel: 'incorrect' });
    assert.equal(app.messages.length, 0);
    assert.equal(app.requests.length, 0);
});

test('a bundled renderer on the Laravel origin can complete the handshake and RSVP without a separate server', async () => {
    const app = harness('public', 201, 'http://127.0.0.1:8000');
    await app.send({ type: 'RIMBA_RENDERER_READY' });
    await app.send({ type: 'RIMBA_RENDERER_RENDERED' });
    assert.equal(app.loading.hidden, true);
    assert.equal(app.messages[0].origin, app.settings.hostOrigin);
    await app.send({ type: 'RIMBA_RSVP_SUBMIT', requestId: 'bundled', data: { name: 'Budi', attendance: 'yes', guests: 1 } });
    assert.equal(app.requests[0].url, app.settings.rsvpEndpoint);
    const before = app.messages.length;
    await app.send({ type: 'RIMBA_RENDERER_READY' }, { origin: 'http://127.0.0.1:3105' });
    await app.send({ type: 'RIMBA_RENDERER_READY' }, { source: {} });
    assert.equal(app.messages.length, before);
});

test('posts RSVP to the trusted Laravel route with CSRF and allowlisted fields', async () => {
    const app = harness();
    await app.send({ type: 'RIMBA_RSVP_SUBMIT', requestId: 'one', data: { name: 'Budi', attendance: 'yes', guests: 2, message: 'Selamat!', user_id: 99, endpoint: 'https://evil.test' } });
    assert.equal(app.requests[0].url, app.settings.rsvpEndpoint);
    assert.equal(app.requests[0].options.headers['X-CSRF-TOKEN'], 'test-csrf');
    assert.deepEqual(JSON.parse(app.requests[0].options.body), { name: 'Budi', attendance: 'yes', guests: 2, message: 'Selamat!' });
    assert.equal(app.messages[0].message.ok, true);
});

test('does not report success when Laravel rejects a response', async () => {
    const app = harness('public', 422);
    await app.send({ type: 'RIMBA_RSVP_SUBMIT', requestId: 'two', data: {} });
    assert.equal(app.messages[0].message.ok, false);
    assert.equal(app.messages[0].message.message, 'Jumlah tamu tidak valid.');
});

for (const mode of ['private', 'catalog']) {
    test(`${mode} preview cannot persist RSVP`, async () => {
        const app = harness(mode);
        await app.send({ type: 'RIMBA_RSVP_SUBMIT', requestId: 'three', data: {} });
        assert.equal(app.requests.length, 0);
        assert.equal(app.messages[0].message.ok, false);
    });
}

test('updates an existing private renderer without reloading it or accepting a different theme', async () => {
    const app = harness('private');
    const next = { ...app.settings, config: { templateId: 'warm-narrative', couple: { bride: { name: 'Nadia' } } } };
    await app.send({ type: 'RIMBA_EDITOR_UPDATE', settings: next }, { source: app.parent, origin: app.settings.hostOrigin });
    assert.equal(app.messages[0].message.config.couple.bride.name, 'Nadia');
    await app.send({ type: 'RIMBA_EDITOR_UPDATE', settings: { ...next, origin: 'https://evil.test' } }, { source: app.parent, origin: app.settings.hostOrigin });
    assert.equal(app.messages.length, 1);
});

test('Forma opens its editorial cover once before handing off to the reader',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'forma-vow-scroll',openingStyle:'forma',childDocument:true,hash:'#fv-gallery',nodes:['fv-cover','fv-gallery'],sections:['cover','gallery']});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
    assert.equal(app.frame.inert,false);
    assert.equal(app.messages.some(entry=>entry.message.type==='RIMBA_RENDERER_OPEN'),false);
    const handoff=app.timers.find(timer=>timer.delay===450);assert.ok(handoff);handoff.handler();
    assert.equal(app.childDocument.documentElement.dataset.rimbaOpening,'open');
    assert.equal(app.child.location.hash,'#fv-cover');
    const finish=app.timers.find(timer=>timer.delay===1100);assert.ok(finish);finish.handler();app.open();
    assert.equal(app.opening.hidden,true);
    assert.equal(app.messages.filter(entry=>entry.message.type==='RIMBA_RENDERER_OPEN').length,1);
});

test('Forma reduced motion immediately exposes the reader with only a short cover fade',async()=>{
    const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'forma-vow-scroll',openingStyle:'forma',reduced:true});
    await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
    assert.equal(app.messages.some(entry=>entry.message.type==='RIMBA_RENDERER_OPEN'),true);
    assert.equal(app.timers.some(timer=>timer.delay===450),false);
    const finish=app.timers.find(timer=>timer.delay===180);assert.ok(finish);finish.handler();assert.equal(app.opening.hidden,true);
});



test('the camera handoff waits for a render opportunity when the cover deadline fires during busy work',async()=>{
 const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'soft-bloom',scene:'floral-gate',deferPaint:true});
 await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();app.timers.find(t=>t.delay===1050).handler();
 assert.notEqual(app.opening.hidden,true,'a timer cannot remove the cover ahead of the render cycle');
 assert.equal(app.animationFrames.length,1);app.animationFrames.shift()();assert.equal(app.opening.hidden,true);
});

test('Soft Bloom reveals the hero as its garden dissolves instead of leaving an empty doorway',async()=>{
 const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'soft-bloom',scene:'floral-gate',childDocument:true,sections:['cover','greeting']});
 await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
 const handoff=app.timers.find(t=>t.delay===350);assert.ok(handoff,'hero is ready when the garden starts dissolving');
 assert.equal(app.messages.length,0);handoff.handler();assert.equal(app.childDocument.documentElement.dataset.rimbaOpening,'open');assert.notEqual(app.opening.hidden,true);
 app.timers.find(t=>t.delay===1050).handler();app.open();assert.equal(app.messages.length,1);
});

test('Pavilion opens both painted doors before hiding the overlay and hands audio off once',async()=>{
 const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'pavilion-romance',scene:'floral-gate',doorArt:'ornate',childDocument:true,sections:['cover','greeting']});
 await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();assert.deepEqual(app.childEvents,['invitation-open']);
 const handoff=app.timers.find(t=>t.delay===350);assert.ok(handoff,'the hero begins as the cover copy finishes fading, while the doors still swing');
 assert.equal(app.messages.length,0);handoff.handler();assert.equal(app.childDocument.documentElement.dataset.rimbaOpening,'open');assert.notEqual(app.opening.hidden,true);
 app.open();app.timers.find(t=>t.delay===1950).handler();assert.equal(app.opening.hidden,true);assert.equal(app.messages.length,1);
});

for(const preference of [{reduced:true},{animation:false}])test(`Pavilion skips the swing delay when motion is disabled (${JSON.stringify(preference)})`,async()=>{
 const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'pavilion-romance',scene:'floral-gate',doorArt:'ornate',childDocument:true,...preference});
 await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();app.open();
 assert.equal(app.opening.dataset.openingMotion,'reduced');assert.equal(app.messages.length,1);
 assert.equal(app.timers.some(t=>t.delay===350),false);assert.equal(app.childDocument.documentElement.dataset.rimbaOpening,'open');
 app.timers.find(t=>t.delay===180).handler();assert.equal(app.opening.hidden,true);assert.equal(app.messages.length,1);
});

for(const reduced of [false,true])test(`Emerald conservatory completes its slow doors and honors reduced motion (${reduced})`,async()=>{
 const app=harness('catalog',201,'http://127.0.0.1:8000',true,{templateId:'emerald-bloom-scroll',scene:'floral-gate',doorArt:'ornate',childDocument:true,sections:['cover','greeting'],reduced});
 await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();assert.deepEqual(app.childEvents,['invitation-open']);
 if(!reduced){const handoff=app.timers.find(t=>t.delay===180);assert.ok(handoff);handoff.handler();}
 assert.equal(app.childDocument.documentElement.dataset.rimbaOpening,'open');
 const finish=app.timers.find(t=>t.delay===(reduced?180:1950));assert.ok(finish);finish.handler();app.open();
 assert.equal(app.opening.hidden,true);assert.equal(app.messages.length,1);
});

const zoomCovers=[
 {templateId:'warm-narrative',scene:'floral-gate',finish:1050},
 {templateId:'soft-bloom',scene:'floral-gate',finish:1050},
 {templateId:'pavilion-romance',scene:'floral-gate',finish:1950},
 {templateId:'roseraie-scroll',scene:'floral-gate',finish:1050},
 {templateId:'emerald-bloom-scroll',scene:'floral-gate',finish:1950},
 {templateId:'celeste-amour',scene:'floral-gate',finish:3300},
 {templateId:'swan-reverie-scroll',openingStyle:'elegant',finish:1100},
 {templateId:'vellum-vow-scroll',openingStyle:'vellum',finish:2700,vellumMotion:{prepare:()=>({revealDelay:1300,finishDelay:2700})}},
 {templateId:'fleur-de-givre',openingStyle:'elegant',finish:700},
 {templateId:'jardin-soleil',openingStyle:'elegant',finish:700},
 {templateId:'bleuet-jardin-scroll',openingStyle:'elegant',finish:700},
];
for(const cover of zoomCovers)test(`${cover.templateId} blends its reader camera into the departing cover without restarting`,async()=>{
 const app=harness('catalog',201,'http://127.0.0.1:8000',true,cover);
 assert.equal(app.frame.dataset.contentMotion,undefined);
 await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
 assert.equal(app.frame.dataset.contentMotion,'prepared');assert.notEqual(app.opening.hidden,true);
 assert.equal(app.frame.style.values['--reader-camera-delay'],`${cover.templateId==='soft-bloom'?0:Math.max(0,cover.finish-560)}ms`,'browser schedules camera with the cover instead of waiting on a second JS timer');
 app.frameEvents.animationstart({target:app.frame,animationName:'unrelated'});assert.equal(app.frame.dataset.contentMotion,'prepared');
 app.frameEvents.animationstart({target:app.frame,animationName:'rimba-invitation-zoom'});assert.notEqual(app.opening.hidden,true);assert.equal(app.frame.dataset.contentMotion,'zoom');
 const finish=app.timers.find(t=>t.delay===(cover.templateId==='celeste-amour'?cover.finish+700:cover.finish));assert.ok(finish);finish.handler();
 assert.equal(app.opening.hidden,true);assert.equal(app.frame.dataset.contentMotion,'zoom');assert.equal(app.frame.inert,false);
 app.frameEvents.animationend({target:app.frame,animationName:'unrelated'});assert.equal(app.frame.dataset.contentMotion,'zoom');
 app.frameEvents.animationend({target:app.frame,animationName:'rimba-invitation-zoom'});
 assert.equal(app.frame.dataset.contentMotion,'complete');assert.equal(app.container.dataset.contentZoom,undefined);
 app.open();await app.send({type:'RIMBA_RENDERER_RENDERED'});
 app.frameEvents.animationstart({target:app.frame,animationName:'rimba-invitation-zoom'});
 assert.equal(app.frame.dataset.contentMotion,'complete','ready notifications and repeated taps never replay the zoom');
});

for(const preference of [{reduced:true},{animation:false}])test(`all requested readers skip zoom for disabled motion (${JSON.stringify(preference)})`,async()=>{
 for(const cover of zoomCovers){
  const app=harness('catalog',201,'http://127.0.0.1:8000',true,{...cover,...preference});
  await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
  assert.equal(app.frame.dataset.contentMotion,'complete',cover.templateId);
  app.timers.find(t=>t.delay===180)?.handler();assert.equal(app.frame.dataset.contentMotion,'complete');
 }
});

test('enabling reduced motion during reader preparation or zoom reveals full size and never replays',async()=>{
 for(const startCamera of [false,true]){
  const cover=zoomCovers[0],app=harness('catalog',201,'http://127.0.0.1:8000',true,cover);
  await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();const finish=app.timers.find(t=>t.delay===cover.finish);
  if(startCamera)app.frameEvents.animationstart({target:app.frame,animationName:'rimba-invitation-zoom'});app.reduceMotion(true);assert.equal(app.frame.dataset.contentMotion,'complete');
  finish.handler();app.reduceMotion(false);assert.equal(app.frame.dataset.contentMotion,'complete');
 }
});

test('Jardin Reverie, other masters and editor previews without an opening retain their existing reader',async()=>{
 for(const options of [{templateId:'jardin-reverie-scroll',scene:'floral-gate'},{templateId:'forma-vow-scroll'},{templateId:'noir-vow'}]){
  const app=harness('catalog',201,'http://127.0.0.1:8000',true,options);await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
  app.timers.filter(t=>t.delay<2000).forEach(t=>t.handler());assert.equal(app.frame.dataset.contentMotion,undefined);
 }
 const editor=harness('private',201,'http://127.0.0.1:8000',false,{templateId:'warm-narrative'});
 await editor.send({type:'RIMBA_RENDERER_RENDERED'});assert.equal(editor.frame.dataset.contentMotion,undefined);
});

test('the three refined floral covers reveal the hero during their own departure',async()=>{
 for(const cover of zoomCovers.slice(-3)){
  const app=harness('catalog',201,'http://127.0.0.1:8000',true,cover);await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();
  const handoff=app.timers.find(t=>t.delay===240);assert.ok(handoff,cover.templateId);assert.equal(app.messages.length,0);
  handoff.handler();assert.notEqual(app.opening.hidden,true);assert.equal(app.frame.dataset.contentMotion,'prepared');
  assert.equal(app.messages.filter(m=>m.message.type==='RIMBA_RENDERER_OPEN').length,1);
 }
});

test('a live editor animation switch cancels a prepared reader zoom and keeps the invitation readable',async()=>{
 const app=harness('private',201,'http://127.0.0.1:8000',true,{templateId:'warm-narrative',scene:'floral-gate'});
 await app.send({type:'RIMBA_RENDERER_RENDERED'});app.open();assert.equal(app.frame.dataset.contentMotion,'prepared');
 await app.send({type:'RIMBA_EDITOR_UPDATE',settings:{...app.settings,style:{animation:false,decorations:true}}},{source:app.parent,origin:app.settings.hostOrigin});
 assert.equal(app.frame.dataset.contentMotion,'complete');app.timers.find(t=>t.delay===1050).handler();assert.equal(app.frame.dataset.contentMotion,'complete');
});
