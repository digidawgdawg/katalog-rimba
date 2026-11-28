import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';

const text=readFileSync(new URL('../resources/invitations/_shared/lib/section-photos.ts',import.meta.url),'utf8');
const {withSectionPhotos}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(text)).toString('base64'));
const config=()=>({templateId:'roseraie-scroll',gallery:[{src:'/gallery.jpg'}],loveStory:[{image:'/gallery.jpg'}],couple:{bride:{photo:'/bride.jpg'},groom:{photo:'/groom.jpg'}},sectionPhotos:{closing:[{src:'/closing.jpg'}],lovestory:[{src:'/story.jpg'}],cover_bride:[{src:'/cover-bride.jpg'}]}});

test('section photos reach their own section without changing gallery or other sections',()=>{
    const source=config(), closing=withSectionPhotos(source,'closing'), story=withSectionPhotos(source,'lovestory');
    assert.equal(closing.gallery[0].src,'/closing.jpg');
    assert.equal(story.loveStory[0].image,'/story.jpg');
    assert.equal(source.gallery[0].src,'/gallery.jpg');
    assert.equal(source.loveStory[0].image,'/gallery.jpg');
    assert.equal(withSectionPhotos(source,'gallery'),source);
});

test('Pavilion cover portraits can differ from the profile portraits',()=>{
    const source=config(), cover=withSectionPhotos(source,'cover');
    assert.equal(cover.couple.bride.photo,'/cover-bride.jpg');
    assert.equal(source.couple.bride.photo,'/bride.jpg');
    assert.equal(cover.couple.groom,source.couple.groom);
});

test('a photo assigned to chapter two does not replace the images of other chapters',()=>{
    const source=config();
    source.storyPhotosAssigned=true;
    source.loveStory=[{image:''},{image:'/chapter-two.jpg'}];
    source.sectionPhotos.lovestory=[{src:'/chapter-two.jpg'}];
    const rendered=withSectionPhotos(source,'lovestory');
    assert.equal(rendered.loveStory[0].image,'');
    assert.equal(rendered.loveStory[1].image,'/chapter-two.jpg');
    assert.equal(rendered.gallery[0].src,'/chapter-two.jpg');
});

test('missing photo choices keep the original composition and unsafe sources cannot override it',()=>{
    const source=config();
    source.sectionPhotos.closing=[{src:'javascript:alert(1)'},{src:'//evil.test/pic.jpg'}];
    assert.equal(withSectionPhotos(source,'closing'),source);
    delete source.sectionPhotos;
    assert.equal(withSectionPhotos(source,'closing'),source);
});
