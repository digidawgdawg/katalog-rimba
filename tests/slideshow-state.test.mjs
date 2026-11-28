import test from 'node:test';
import assert from 'node:assert/strict';
import { enabledSlides, moveSlide, keyIntent, swipeIntent, slideFromHash, structuralShare } from '../resources/invitations/_shared/lib/slideshow-state.mjs';

const manifest = {slides:[{id:'cover', title:'Pembuka'}, {id:'couple', title:'Mempelai'}, {id:'video', title:'Film'}, {id:'gallery', title:'Galeri'}, {id:'rsvp', title:'RSVP'}]};

test('only manifest slides enabled by Laravel are navigable and video needs a permitted URL', () => {
    const config = {sections:{order:['cover','couple','gallery','rsvp','unknown'], enabled:{cover:true, couple:true, gallery:false, rsvp:true, unknown:true}}};
    assert.deepEqual(enabledSlides(manifest, config, null).map(slide => slide.id), ['cover','couple','rsvp']);
    assert.deepEqual(enabledSlides(manifest, config, '/invitations/1/media/0').map(slide => slide.id), ['cover','couple','video','rsvp']);
});

test('slide navigation is bounded and Home/End use the actual permitted slide count', () => {
    assert.equal(moveSlide(0, 'previous', 5), 0);
    assert.equal(moveSlide(4, 'next', 5), 4);
    assert.equal(moveSlide(1, 'last', 5), 4);
    assert.equal(moveSlide(4, 'first', 5), 0);
    assert.equal(moveSlide(0, 'next', 0), 0);
});

test('video respects an explicit position and disabled flag without leaving a navigation gap', () => {
    const config = {sections:{order:['cover','couple','gallery','video','rsvp'],enabled:{cover:true,couple:true,gallery:false,video:true,rsvp:true}}};
    assert.deepEqual(enabledSlides(manifest,config,'/video').map(slide=>slide.id),['cover','couple','video','rsvp']);
    config.sections.order=['cover','video','couple','rsvp'];
    assert.deepEqual(enabledSlides(manifest,config,'/video').map(slide=>slide.id),['cover','video','couple','rsvp']);
    config.sections.enabled.video=false;
    assert.deepEqual(enabledSlides(manifest,config,'/video').map(slide=>slide.id),['cover','couple','rsvp']);
});

test('removing the couple keeps an enabled film after the cover, while excluded Jardin keeps its prior fallback',()=>{
    const config={sections:{order:['cover','couple','gallery','rsvp'],enabled:{cover:true,couple:false,gallery:true,rsvp:true,video:true}}};
    assert.deepEqual(enabledSlides(manifest,config,'/film.mp4').map(s=>s.id),['cover','video','gallery','rsvp']);
    assert.deepEqual(enabledSlides({...manifest,templateId:'jardin-reverie-scroll'},config,'/film.mp4').map(s=>s.id),['video','cover','gallery','rsvp']);
});

test('keyboard navigation does not steal input, map, video, or modal interactions', () => {
    const interactive = {closest:() => ({})};
    for (const key of ['ArrowLeft','ArrowRight','PageDown','Home','End']) assert.equal(keyIntent({key, target:interactive}), null);
    assert.equal(keyIntent({key:'ArrowRight', target:{closest:() => null}}), 'next');
    assert.equal(keyIntent({key:'ArrowLeft', ctrlKey:true}), null);
    assert.equal(keyIntent({key:'PageUp', defaultPrevented:true}), null);
});

test('swipes need a clear gesture on the chosen axis and vertical content scrolling is preserved', () => {
    assert.equal(swipeIntent({x:120,y:20}, {x:40,y:25}, 'horizontal'), 'next');
    assert.equal(swipeIntent({x:40,y:20}, {x:120,y:25}, 'horizontal'), 'previous');
    assert.equal(swipeIntent({x:40,y:20}, {x:55,y:120}, 'horizontal'), null);
    assert.equal(swipeIntent({x:40,y:20}, {x:41,y:120}, 'vertical', true), null);
});

test('deep links can only select a known permitted slide ID', () => {
    const ids = ['cover','gallery','rsvp'];
    assert.equal(slideFromHash('#slide=gallery', ids), 'gallery');
    for (const hash of ['#slide=<script>', '#slide=unknown', '#slide=gallery&to=private', '#slide=../gallery']) assert.equal(slideFromHash(hash, ids), null);
});

test('live edits retain unchanged sections by reference instead of rebuilding the whole deck', () => {
    const before = {couple:{bride:{name:'Sari'}, groom:{name:'Liber'}}, gallery:[{src:'photo.webp'}], sections:{order:['cover','gallery']}};
    const after = structuralShare(before, {...structuredClone(before), couple:{bride:{name:'Nadia'}, groom:{name:'Liber'}}});
    assert.notEqual(after, before);
    assert.equal(after.gallery, before.gallery);
    assert.equal(after.couple.groom, before.couple.groom);
    assert.equal(after.sections, before.sections);
    assert.equal(after.couple.bride.name, 'Nadia');
});
