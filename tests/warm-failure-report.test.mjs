import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const runtime=createRequire(path.resolve('resources/js/build/package.json'));
const ts=runtime('typescript'),module={exports:{}};
const file='resources/invitations/themes/adat/warm-narrative/src/lib/failure-report.ts';
vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module,exports:module.exports});
const {buildFailureReport,whatsappReportUrl}=module.exports;
const sectionModule={exports:{}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('resources/invitations/themes/adat/warm-narrative/src/lib/narrative-sections.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module:sectionModule,exports:sectionModule.exports});
const {visibleNarrativeSections}=sectionModule.exports;

test('deferred or malformed developer numbers never create a WhatsApp destination',()=>{
  for(const number of [undefined,'','081234567890','+62?text=evil','https://wa.me/123','123','0'.repeat(16)]) assert.equal(whatsappReportUrl(number,'laporan'),null);
});
test('a configured international number opens an encoded draft with no automatic send',()=>{
  const report='Warm Narrative\nGagal & coba lagi';
  const url=new URL(whatsappReportUrl('+62 812-3456-7890',report));
  assert.equal(url.origin,'https://wa.me');assert.equal(url.pathname,'/6281234567890');assert.equal(url.searchParams.get('text'),report);
});
test('diagnostics use known sections and codes without copying RSVP entries or arbitrary error text',()=>{
  const report=buildFailureReport('rsvp','response','2026-11-16T08:00:00.000Z');
  assert.match(report,/Warm Narrative/);assert.match(report,/Bagian: rsvp/);assert.match(report,/WARM_RSVP/);assert.match(report,/2026-11-16/);
  const unknown=buildFailureReport('guest-secret@example.com','<script>secret</script>','2026-11-16');
  assert.doesNotMatch(unknown,/guest-secret|script|example.com/);assert.match(unknown,/WARM_RENDER/);
});

test('disabled sections stay absent, including video, with no duplicate or empty film sections',()=>{
  const sections={order:['cover','couple','gallery','rundown','closing','gallery'],enabled:{cover:true,couple:false,gallery:true,rundown:false,closing:true,video:false}};
  assert.deepEqual(Array.from(visibleNarrativeSections(sections,'film.mp4')),['cover','gallery','closing']);
  sections.enabled.video=true;
  assert.deepEqual(Array.from(visibleNarrativeSections(sections,'film.mp4')),['cover','gallery','video','closing']);
  assert.deepEqual(Array.from(visibleNarrativeSections(sections,'')),['cover','gallery','closing']);
  sections.order.splice(1,0,'video');
  assert.equal(visibleNarrativeSections(sections,'film.mp4').filter(id=>id==='video').length,1);
});
