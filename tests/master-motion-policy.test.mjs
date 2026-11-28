import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldApplyMasterMotion,orderPaintedAssets,resolveMotionTiming,buildMasterFailureReport,masterWhatsappUrl} from '../resources/invitations/_shared/lib/master-motion-policy.mjs';

test('all master categories, including Warm Narrative and Jardin, share the updated motion contract',()=>{
  assert.equal(shouldApplyMasterMotion('warm-narrative'),true);
  assert.equal(shouldApplyMasterMotion('jardin-reverie-scroll'),true);
  for(const id of ['twilight-castle','forma-vow-scroll','soft-bloom','nusa-pranaya'])assert.equal(shouldApplyMasterMotion(id),true);
  assert.equal(shouldApplyMasterMotion('../invalid'),false);
});
test('artwork follows painted stacking contexts, then stable source order',()=>{
  const input=[{id:'front',path:[0,5,0],index:0},{id:'world',path:[0,0,99],index:1},{id:'middle-b',path:[0,2],index:3},{id:'middle-a',path:[0,2],index:2}];
  assert.deepEqual(orderPaintedAssets(input).map(x=>x.id),['world','middle-a','middle-b','front']);assert.equal(input[0].id,'front');
});
test('entrances are slower than template tokens and keep a distinct per-asset stagger',()=>{
  const properties={'--vs-type-time':'2600ms','--vs-photo-time':'3.2s','--vs-ease':'cubic-bezier(.16,1,.3,1)'};
  assert.equal(resolveMotionTiming(properties,'ornament').duration,4200);
  assert.equal(resolveMotionTiming(properties,'photo').duration,4000);
  assert.equal(resolveMotionTiming(properties,'photo').ease,'cubic-bezier(.16,1,.3,1)');
  assert.equal(resolveMotionTiming({'--lp-duration':'1800ms','--lp-photo-duration':'2400ms'},'ornament').duration,4200);
  assert.equal(resolveMotionTiming(properties,'text').duration,3250);
  assert.equal(resolveMotionTiming(properties,'text').stagger,240);
  assert.equal(resolveMotionTiming({'--xx-type-time':'5000ms'},'text').duration,6250);
});
test('failure drafts contain only template, known section, code and timestamp; no invented destination',()=>{
  const report=buildMasterFailureReport('forma-vow-scroll','fv-rsvp','rsvp','2026-11-16T10:00:00Z');
  assert.match(report,/forma-vow-scroll/);assert.match(report,/Bagian: rsvp/);assert.match(report,/RIMBA_RSVP/);
  assert.doesNotMatch(buildMasterFailureReport('<script>','private-token','media','today'),/script|private-token/);
  for(const number of [undefined,'','08123456789','62?text=evil'])assert.equal(masterWhatsappUrl(number,report),null);
  assert.equal(new URL(masterWhatsappUrl('+62 812-3456-7890',report)).searchParams.get('text'),report);
});

test('Roseraie follows the floral masters without borrowing the gallery loop clock',()=>{
  const properties={'--rs-enter-duration':'1650ms','--rs-photo-duration':'44s'};
  for(const kind of ['text','link','photo','video','ornament']){
    const timing=resolveMotionTiming(properties,kind,'roseraie-scroll');
    if(kind!=='link')assert.equal(timing.duration,resolveMotionTiming({},kind,'sage-amour-scroll').duration);
    assert.ok(timing.duration<=4200,`${kind} must not inherit the 44-second gallery loop`);
    assert.equal(timing.stagger,120);
    assert.equal(timing.maxDelay,720);
  }
  assert.equal(resolveMotionTiming(properties,'ornament','sage-amour-scroll').duration,4200);
  assert.equal(resolveMotionTiming(properties,'line','roseraie-scroll').duration,4200);
});
