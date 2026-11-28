import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const runtime=createRequire(path.resolve('resources/js/build/package.json'));
const ts=runtime('typescript');
const code=ts.transpileModule(fs.readFileSync('resources/invitations/_shared/lib/opening-bridge.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;

function harness(referrer='https://rimba.test/preview/roseraie-scroll',templateId='roseraie-scroll'){
  const parent={},listeners={},events=[],root={dataset:{}},module={exports:{}};
  const window={parent,addEventListener:(type,fn)=>listeners[type]=fn,removeEventListener:type=>delete listeners[type]};
  const document={referrer,hidden:false,documentElement:root,dispatchEvent:event=>events.push(event.type),addEventListener:(type,fn)=>listeners[type]=fn,removeEventListener:type=>delete listeners[type]};
  vm.runInNewContext(code,{module,exports:module.exports,window,document,location:{origin:'https://rimba.test',search:'?channel='+'a'.repeat(40)},URL,URLSearchParams,CustomEvent:class{constructor(type){this.type=type;}}});
  const cleanup=module.exports.installOpeningBridge(templateId);
  const send=(data,override={})=>listeners.message?.({source:parent,origin:'https://rimba.test',data:{channel:'a'.repeat(40),...data},...override});
  return{root,events,listeners,document,cleanup,send};
}
const config=mode=>({type:'RIMBA_RENDERER_CONFIG',mode,config:{templateId:'roseraie-scroll'}});

test('opening requires a validated parent, channel and matching configured template',()=>{
  const app=harness();
  app.send({type:'RIMBA_RENDERER_OPEN'});assert.equal(app.root.dataset.rimbaOpening,'closed');
  app.send(config('catalog'),{origin:'https://evil.test'});app.send({type:'RIMBA_RENDERER_OPEN'});assert.equal(app.events.length,0);
  app.send(config('catalog'));
  for(const override of [{origin:'https://evil.test'},{source:{}}])app.send({type:'RIMBA_RENDERER_OPEN'},override);
  app.send({type:'RIMBA_RENDERER_OPEN',channel:'wrong'});assert.equal(app.root.dataset.rimbaOpening,'closed');
  app.send({type:'RIMBA_RENDERER_OPEN',ambientEnabled:false,motionFull:true});
  assert.equal(app.root.dataset.rimbaOpening,'open');assert.equal(app.root.dataset.rimbaAmbient,'off');assert.equal(app.root.dataset.rimbaMotion,'full');
  assert.deepEqual(app.events,['rimba-ambient-change','invitation-open']);
  app.send({type:'RIMBA_RENDERER_OPEN'});assert.equal(app.events.length,2);
  app.document.hidden=true;app.listeners.visibilitychange();assert.equal(app.root.dataset.rimbaHidden,'true');
  app.cleanup();assert.equal(Object.keys(app.listeners).length,0);
});

test('private editors bypass the cover; public invitations cannot force catalog motion overrides',()=>{
  const privateApp=harness();privateApp.send(config('private'));assert.equal(privateApp.root.dataset.rimbaOpening,'bypass');privateApp.send({type:'RIMBA_RENDERER_OPEN'});assert.equal(privateApp.events.length,0);
  const publicApp=harness();publicApp.send({...config('public'),style:{animation:false}});publicApp.send({type:'RIMBA_RENDERER_OPEN',motionFull:true,audioStarted:true});
  assert.equal(publicApp.root.dataset.rimbaOpeningMotion,'off');assert.equal(publicApp.root.dataset.rimbaMotion,undefined);assert.deepEqual(publicApp.events,['rimba-ambient-change']);
});

test('a private Warm full preview waits for its actual cover without enabling public RSVP mode',()=>{
  const app=harness('https://rimba.test/invitations/8/preview','warm-narrative');
  app.send({type:'RIMBA_RENDERER_CONFIG',mode:'private',hasOpening:true,config:{templateId:'warm-narrative'},style:{animation:true,decorations:true}});
  assert.equal(app.root.dataset.rimbaOpening,'closed');
  app.send({type:'RIMBA_RENDERER_OPEN',audioStarted:true,ambientEnabled:true});
  assert.equal(app.root.dataset.rimbaOpening,'open');
  assert.deepEqual(app.events,['rimba-ambient-change']);
  app.send({type:'RIMBA_RENDERER_CONFIG',mode:'private',hasOpening:true,config:{templateId:'warm-narrative'},style:{animation:true,decorations:true}});
  assert.equal(app.root.dataset.rimbaOpening,'open');
});

test('an explicitly absent cover releases a public reader instead of leaving its motion locked',()=>{
  const app=harness();
  app.send({...config('public'),hasOpening:false});
  assert.equal(app.root.dataset.rimbaOpening,'bypass');
  app.send({type:'RIMBA_RENDERER_OPEN'});
  assert.equal(app.events.length,0);
});

test('an external embedding origin cannot install opening controls',()=>{
  const app=harness('https://evil.test/frame');assert.equal(app.listeners.message,undefined);assert.equal(app.root.dataset.rimbaOpening,undefined);
});

test('lower packages can open sections but cannot enable decorative motion',()=>{
  for(const mode of ['private','public']){
    const app=harness();
    app.send({...config(mode),style:{animation:true,decorations:false}});
    assert.equal(app.root.dataset.rimbaOpeningMotion,'on');
    app.send({type:'RIMBA_RENDERER_OPEN',ambientEnabled:true,motionFull:true});
    assert.equal(app.root.dataset.rimbaOpening,mode==='private'?'bypass':'open');
    assert.equal(app.root.dataset.rimbaDecorations,'off');
    assert.equal(app.root.dataset.rimbaAmbient,'off');
  }
});

test('Warisan decorations follow trusted settings, including updates and motion disabled',()=>{
  const app=harness();
  app.send({...config('private'),style:{animation:true,decorations:true}});
  assert.equal(app.root.dataset.rimbaDecorations,'on');
  app.send({...config('private'),style:{animation:false,decorations:true}});
  assert.equal(app.root.dataset.rimbaDecorations,'off');
  assert.equal(app.root.dataset.rimbaOpeningMotion,'off');
  app.send({...config('private'),style:{animation:true,decorations:false}},{origin:'https://evil.test'});
  assert.equal(app.root.dataset.rimbaOpeningMotion,'off');
  app.cleanup();assert.equal(app.root.dataset.rimbaDecorations,undefined);
});

test('restoring master decorations resumes ambient after opening without overriding a guest pause',()=>{
  const app=harness();
  const settings=animation=>({...config('catalog'),style:{animation,decorations:true}});
  app.send(settings(true));
  assert.notEqual(app.root.dataset.rimbaAmbient,'on','cover must still gate ambient');
  app.send({type:'RIMBA_RENDERER_OPEN',ambientEnabled:true});
  app.send(settings(false));assert.equal(app.root.dataset.rimbaAmbient,'off');
  app.send(settings(true));assert.equal(app.root.dataset.rimbaAmbient,'on');
  app.root.dataset.rimbaAmbient='off';
  app.send(settings(false));app.send(settings(true));
  assert.equal(app.root.dataset.rimbaAmbient,'off','explicit guest pause survives configuration');
});

test('ambient restoration leaves excluded masters on their existing opening behavior',()=>{
  for(const templateId of ['warm-narrative','jardin-reverie-scroll']){
    const app=harness(undefined,templateId);
    const settings=animation=>({type:'RIMBA_RENDERER_CONFIG',mode:'catalog',config:{templateId},style:{animation,decorations:true}});
    app.send(settings(true));app.send({type:'RIMBA_RENDERER_OPEN',ambientEnabled:true});
    app.send(settings(false));app.send(settings(true));
    assert.equal(app.root.dataset.rimbaAmbient,'off');
  }
});
