import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {motionCharacter as motionCharacterFor,motionCategory,revealPlaybackRate,shouldApplyMasterMotion,orderPaintedAssets,resolveMotionTiming,buildMasterFailureReport,masterWhatsappUrl} from '../resources/invitations/_shared/lib/master-motion-policy.mjs';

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
test('entrances stay short and borrow only part of each template tempo',()=>{
  const properties={'--vs-type-time':'2600ms','--vs-photo-time':'3.2s','--vs-ease':'cubic-bezier(.16,1,.3,1)'};
  assert.equal(resolveMotionTiming(properties,'ornament').duration,1300);
  assert.equal(resolveMotionTiming(properties,'photo').duration,1300);
  assert.equal(resolveMotionTiming(properties,'photo').ease,'cubic-bezier(.16,1,.3,1)');
  assert.equal(resolveMotionTiming({'--lp-duration':'1800ms','--lp-photo-duration':'2400ms'},'ornament').duration,1100);
  assert.equal(resolveMotionTiming(properties,'text').duration,900);
  assert.equal(resolveMotionTiming({'--xx-type-time':'1400ms'},'text').duration,700);
  assert.equal(resolveMotionTiming({},'text').duration,780);
  assert.equal(resolveMotionTiming(properties,'text').stagger,70);
  assert.equal(resolveMotionTiming({'--xx-stagger':'400ms'},'text').stagger,90);
  assert.equal(resolveMotionTiming({'--xx-type-time':'5000ms'},'text').duration,900);
});
test('failure drafts contain only template, known section, code and timestamp; no invented destination',()=>{
  const report=buildMasterFailureReport('forma-vow-scroll','fv-rsvp','rsvp','2026-11-16T10:00:00Z');
  assert.match(report,/forma-vow-scroll/);assert.match(report,/Bagian: rsvp/);assert.match(report,/RIMBA_RSVP/);
  assert.doesNotMatch(buildMasterFailureReport('<script>','private-token','media','today'),/script|private-token/);
  for(const number of [undefined,'','08123456789','62?text=evil'])assert.equal(masterWhatsappUrl(number,report),null);
  assert.equal(new URL(masterWhatsappUrl('+62 812-3456-7890',report)).searchParams.get('text'),report);
});

test('looping template clocks such as the Roseraie gallery never stretch an entrance',()=>{
  const properties={'--rs-enter-duration':'1650ms','--rs-photo-duration':'44s'};
  for(const kind of ['text','link','photo','video','ornament','line']){
    const timing=resolveMotionTiming(properties,kind);
    assert.ok(timing.duration<=1600,`${kind} must not inherit the 44-second gallery loop`);
    assert.ok(timing.stagger<=90);
    assert.equal(timing.maxDelay,480);
  }
});

test('every built master belongs to the category of its source folder',()=>{
  const definitions=[...fs.readFileSync('resources/js/build/build-renderers.mjs','utf8').matchAll(/^    '([^']+)': \{ path: '([a-z]+)\//gm)];
  assert.ok(definitions.length>=43);
  for(const [,id,category] of definitions)assert.equal(motionCategory(id),category,id);
});
test('category tempo keeps minimalist brisk, adat unhurried and lines at one speed',()=>{
  const timing=(id,kind)=>resolveMotionTiming({},kind,motionCharacterFor(id));
  assert.ok(timing('noir-vow','text').duration<timing('sage-amour-scroll','text').duration);
  assert.ok(timing('sage-amour-scroll','text').duration<timing('dayak','text').duration);
  assert.equal(timing('noir-vow','line').duration,timing('dayak','line').duration);
  assert.equal(revealPlaybackRate(900,0,1000),1);assert.equal(revealPlaybackRate(3000,600,1200),3);
});
