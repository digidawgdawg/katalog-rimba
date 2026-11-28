import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const source=path.resolve('resources/invitations/themes/adat/warm-narrative');
const runtime=createRequire(path.resolve('resources/js/build/package.json'));
const React=runtime('react'),ts=runtime('typescript'),{renderToStaticMarkup}=runtime('react-dom/server');
const loaded=new Map();
function loadThemeModule(name){
  if(loaded.has(name))return loaded.get(name);
  const file=path.join(source,'src',name.replace(/^@\//,'')),resolved=['.ts','.tsx'].map(ext=>file+ext).find(fs.existsSync);
  const module={exports:{}};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(resolved,'utf8'),{fileName:resolved,compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{module,exports:module.exports,require:dependency=>dependency.startsWith('@/')?loadThemeModule(dependency):runtime(dependency)});
  loaded.set(name,module.exports);return module.exports;
}
function find(tree,match){if(!tree||typeof tree!=='object')return null;if(match(tree))return tree;return React.Children.toArray(tree.props?.children).map(child=>find(child,match)).find(Boolean)??null;}
function harness(props={},transport=async()=>{throw Error('Demo must not call fetch');}){
  const states=[],refs=[],effects=[],pending=[];let stateIndex=0,refIndex=0,effectIndex=0;
  const fakeReact={...React,useEffect:(fn,deps)=>{const index=effectIndex++,previous=effects[index];if(!previous||deps.some((value,i)=>!Object.is(value,previous[i])))pending.push(fn);effects[index]=deps;},useState:initial=>{const index=stateIndex++;if(!(index in states))states[index]=initial;return [states[index],value=>{states[index]=typeof value==='function'?value(states[index]):value;}];},useRef:initial=>{const index=refIndex++;return refs[index]??(refs[index]={current:initial});}};
  const module={exports:{}},code=ts.transpileModule(fs.readFileSync(path.join(source,'src/components/sections/RSVPSection.tsx'),'utf8'),{fileName:'RSVPSection.tsx',compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  vm.runInNewContext(code,{module,exports:module.exports,fetch:transport,require:name=>{if(name==='react')return fakeReact;if(name.includes('FailureReport'))return loadThemeModule(name);if(name.includes('DemoOrLiveRSVP'))return props=>props.children;if(name.includes('ParallaxScene')||name.includes('BotanicalCorners'))return ()=>null;if(name.includes('sceneFrame'))return {sceneFrame:()=>[]};if(name.includes('/assets'))return {ASSET_BASE:'/images'};return runtime(name);}});
  const Component=module.exports.default;
  const api={tree:null,render(){stateIndex=0;refIndex=0;effectIndex=0;api.tree=Component(props);return api.tree;},flushEffects(){pending.splice(0).forEach(fn=>fn());},field:name=>find(api.tree,node=>node.props?.name===name),change(name,value){const field=api.field(name);assert.ok(field,'Missing real field '+name);field.props.onChange({target:{value}});api.render();},submit(){const form=find(api.tree,node=>node.type==='form');assert.ok(form);return form.props.onSubmit({preventDefault(){}});},html(){return renderToStaticMarkup(api.tree);}};
  api.render();return api;
}
function fill(h,attendance='yes',guests='2'){h.change('name','  Tamu Rimba  ');h.change('attendance',attendance);if(attendance==='yes')h.change('guests',guests);h.change('message','Selamat berbahagia');}

test('demo uses the designed native form and records only a clearly local simulation',async()=>{
  const h=harness();let html=h.html();assert.match(html,/warm-rsvp-paper/);assert.match(html,/Simulasi/);assert.match(html,/Konfirmasi Kehadiran/);
  const name=h.field('name');assert.equal(name.props.required,true);assert.equal(name.props.maxLength,100);assert.equal(name.props.autoComplete,'name');
  assert.ok(find(h.tree,node=>node.type==='label'&&node.props.htmlFor===name.props.id));
  assert.ok(find(h.tree,node=>node.type==='fieldset'&&find(node,child=>child.type==='legend'&&child.props.children==='Kehadiran')));
  assert.equal(h.field('attendance').props.type,'radio');assert.equal(h.field('message').props.maxLength,1000);assert.equal(h.field('message').props.rows,3);
  assert.doesNotMatch(html,/data-prevent-snap|max-height:100svh|overflow-y-auto|DemoOrLiveRSVP/);
  fill(h);await h.submit();h.render();html=h.html();assert.match(html,/role="status"/);assert.match(html,/Simulasi berhasil/);assert.match(html,/tidak disimpan/);assert.doesNotMatch(html,/telah kami terima/);
});
test('callback works without a slug, trims the name and waits for acceptance with one in-flight request',async()=>{
  let resolve,calls=0,payload;const pending=new Promise(done=>{resolve=done;});
  const h=harness({submitResponse:async data=>{calls++;payload=data;await pending;}});fill(h,'yes','10');
  const first=h.submit(),second=h.submit();assert.equal(calls,1);assert.equal(payload.name,'Tamu Rimba');assert.equal(payload.guests,10);h.render();assert.ok(find(h.tree,node=>node.type==='fieldset'&&node.props.disabled));assert.doesNotMatch(h.html(),/telah kami terima/);
  resolve();await first;await second;await h.submit();assert.equal(calls,1);h.render();assert.match(h.html(),/10 tamu/);assert.match(h.html(),/role="status"/);
});
test('declining sends one guest and success does not promise to welcome someone who cannot attend',async()=>{
  let payload;const h=harness({slug:'saved',submitResponse:async data=>{payload=data;}});fill(h,'yes','5');h.change('attendance','no');assert.equal(h.field('guests'),null);await h.submit();h.render();assert.equal(payload.attendance,'no');assert.equal(payload.guests,1);assert.match(h.html(),/belum dapat hadir/);assert.doesNotMatch(h.html(),/menantikan kehadiran/);
});
test('whitespace, missing attendance, excessive lengths and guest bounds are associated with fields',async()=>{
  let calls=0;const h=harness({submitResponse:async()=>{calls++;}});h.change('name','   ');await h.submit();h.render();assert.equal(calls,0);assert.equal(h.field('name').props['aria-invalid'],true);assert.ok(h.field('name').props['aria-describedby']);assert.match(h.html(),/role="alert"/);
  h.change('name','a'.repeat(101));h.change('attendance','yes');h.change('guests','11');h.change('message','a'.repeat(1001));await h.submit();h.render();assert.equal(calls,0);assert.equal(h.field('message').props['aria-invalid'],true);assert.equal(h.field('guests').props['aria-invalid'],true);
  h.change('guests','0');await h.submit();h.render();assert.equal(calls,0);fill(h,'yes','1');await h.submit();assert.equal(calls,1);
});
test('HTTP accepts only 201, retains entered fields after JSON or HTML failure and permits retry',async()=>{
  const replies=[{status:422,json:async()=>({message:'Nama perlu diperiksa',errors:{name:['Nama perlu diperiksa']}})},{status:503,json:async()=>{throw Error('HTML');}},{status:201,json:async()=>{throw Error('No JSON');}}];let requests=0;
  const h=harness({slug:'saved'},async(url,options)=>{assert.equal(url,'/api/rsvp');assert.equal(JSON.parse(options.body).slug,'saved');return replies[requests++];});fill(h);
  await h.submit();h.render();assert.match(h.html(),/Nama perlu diperiksa/);assert.equal(h.field('name').props.value,'  Tamu Rimba  ');assert.equal(h.field('message').props.value,'Selamat berbahagia');
  await h.submit();h.render();assert.match(h.html(),/belum tersimpan/);assert.equal(h.field('message').props.value,'Selamat berbahagia');await h.submit();h.render();assert.match(h.html(),/telah kami terima/);assert.equal(requests,3);
});
test('network and callback rejection preserve values and leave a usable retry',async()=>{
  const h=harness({slug:'saved'},async()=>{throw Error('network');});fill(h);await h.submit();h.render();assert.match(h.html(),/jaringan|koneksi/i);assert.equal(h.field('name').props.value,'  Tamu Rimba  ');assert.equal(find(h.tree,node=>node.type==='button'&&node.props.type==='submit').props.disabled,false);
  let attempts=0;const callback=harness({submitResponse:async()=>{if(++attempts===1)throw Error('Belum tersimpan. Coba kembali.');}});fill(callback);await callback.submit();callback.render();assert.match(callback.html(),/Coba kembali/);await callback.submit();callback.render();assert.match(callback.html(),/telah kami terima/);
  const empty=harness({submitResponse:async()=>{throw Error('');}});fill(empty);await empty.submit();empty.render();assert.match(empty.html(),/Konfirmasi belum tersimpan/);
});
test('operational failures offer a report without a fabricated phone, validation and demo do not',async()=>{
  const h=harness({submitResponse:async()=>{throw Error('Gagal menyimpan.');}});
  await h.submit();h.render();assert.doesNotMatch(h.html(),/Salin laporan/);
  fill(h);await h.submit();h.render();const html=h.html();
  assert.match(html,/Salin laporan/);assert.match(html,/WARM_RSVP/);assert.doesNotMatch(html,/wa.me|Laporkan via WhatsApp/);
  assert.doesNotMatch(html.match(/<textarea[^>]*readOnly[^>]*>.*?<\/textarea>/s)?.[0]??'',/Tamu Rimba|Selamat berbahagia/);
  const report=loadThemeModule('@/components/shared/FailureReport').default;
  const configured=renderToStaticMarkup(React.createElement(report,{section:'rsvp',kind:'response',whatsapp:'+6281234567890'}));
  assert.match(configured,/https:\/\/wa.me\/6281234567890/);assert.match(configured,/noopener noreferrer/);
});

test('touch controls and typing stay stable without adding per-field motion or nested scrolling',()=>{
  const h=harness();fill(h);assert.equal(React.Children.count(h.field('guests').props.children),10);
  assert.equal(h.field('name').props['data-warm-reveal'],undefined);assert.equal(h.field('message').props['data-warm-reveal'],undefined);assert.equal(find(h.tree,node=>node.type==='form').props['data-warm-reveal'],undefined);
  assert.equal(h.field('attendance').props.checked,true);
  const css=fs.readFileSync(path.join(source,'src/app/globals.css'),'utf8');assert.match(css,/\.warm-rsvp-field :is\(input,select,textarea\)[^}]*min-height:48px[^}]*font-size:16px/);assert.match(css,/\.warm-rsvp-submit[^}]*min-height:48px/);
  assert.doesNotMatch(h.html(),/max-height:100svh|overflow-y-auto|data-prevent-snap/);
});
test('feedback focuses after commit, ordinary typing does not refocus it, and invalid fields keep direct focus',async()=>{
  let focused=0,scrolled=0,invalidFocused=0;
  const h=harness({slug:'saved'},async()=>{throw Error('network');});fill(h);await h.submit();h.render();
  const alert=find(h.tree,node=>node.props?.role==='alert');alert.props.ref.current={focus:options=>{assert.equal(options.preventScroll,true);focused++;},scrollIntoView:options=>{assert.equal(options.behavior,'instant');scrolled++;}};
  assert.equal(focused,0);h.flushEffects();assert.equal(focused,1);assert.equal(scrolled,1);
  h.change('message','Ucapan diperbaiki');h.flushEffects();assert.equal(focused,1);
  h.change('name','   ');find(h.tree,node=>node.type==='form').props.ref.current={querySelector:()=>({focus(){invalidFocused++;}})};
  await h.submit();h.render();h.flushEffects();assert.equal(invalidFocused,1);assert.equal(focused,1);
  const demo=harness();fill(demo);await demo.submit();demo.render();find(demo.tree,node=>node.props?.role==='status').props.ref.current={focus(){focused++;},scrollIntoView(){scrolled++;}};demo.flushEffects();assert.equal(focused,2);assert.equal(scrolled,2);
});
