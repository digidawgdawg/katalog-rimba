import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const require = createRequire(path.resolve("resources/js/build/package.json"));
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const framer = require('framer-motion');
const sourceRoot = fileURLToPath(new URL('../../', import.meta.url));
const cache = new Map();

function loadComponent(filename) {
    const full = path.join(sourceRoot, filename);
    if (cache.has(full)) return cache.get(full).exports;
    const code = ts.transpileModule(readFileSync(full, 'utf8'), {
        compilerOptions:{module:ts.ModuleKind.CommonJS, jsx:ts.JsxEmit.ReactJSX, esModuleInterop:true},
    }).outputText;
    const module = {exports:{}};
    cache.set(full, module);
    const localRequire = specifier => {
        if (specifier === 'framer-motion') return {
            ...framer, useInView:() => true, useReducedMotion:() => false,
            useScroll:() => ({scrollYProgress:framer.motionValue(0)}),
        };
        if (!specifier.startsWith('@/') && !specifier.startsWith('.')) return require(specifier);
        const base = specifier.startsWith('@/') ? path.join(sourceRoot, specifier.slice(2)) : path.resolve(path.dirname(full), specifier);
        for (const extension of ['', '.tsx', '.ts', '.mjs']) {
            try { return loadComponent(path.relative(sourceRoot, base + extension)); }
            catch (error) { if (error.code !== 'ENOENT') throw error; }
        }
        throw new Error(`Local component not found: ${specifier}`);
    };
    runInNewContext(code, {require:localRequire, module, exports:module.exports, process, console, URL});
    return module.exports;
}

const { RundownSection, InvitingSection, VideoSection } = loadComponent('components/sections/PersonalSections.tsx');
const { default:MotionProvider } = loadComponent('components/shared/MotionProvider.tsx');
const { default:CoupleSection } = loadComponent('components/sections/CoupleSection.tsx');
const { default:GallerySection } = loadComponent('components/sections/GallerySection.tsx');
const { default:DressCodeSection } = loadComponent('components/sections/DressCodeSection.tsx');
const render = (component, props, animation = true) => renderToStaticMarkup(
    React.createElement(MotionProvider, {animation}, React.createElement(component, props)),
);

test('video, rundown and inviting sections render the theme flowers around real customer content', () => {
    const cases = [
        [VideoSection, {src:'https://rimba.test/invitations/1/media/0'}, 'video'],
        [RundownSection, {rundown:{akad:[{time:'09:00', title:'Akad nikah'}], resepsi:[]}}, 'Akad nikah'],
        [InvitingSection, {people:[{name:'Keluarga Budi', note:'Keluarga mempelai'}]}, 'Keluarga Budi'],
    ];
    for (const [component, props, content] of cases) {
        const html = render(component, props);
        assert.match(html, /SakuraColumnL\.webp/);
        assert.match(html, /SakuraCornerR\.webp/);
        assert.match(html, /BungaJatuh1\.webp/);
        assert.ok(html.includes(content));
    }
});

test('the video keeps playback controls and no autoplay', () => {
    const html = render(VideoSection, {src:'https://rimba.test/video.mp4'});
    assert.match(html, /<video[^>]+controls=""/);
    assert.doesNotMatch(html, /autoPlay|autoplay/);
});

test('the album keeps every real photo and provides an empty state', () => {
    const gallery=Array.from({length:37},(_,index)=>({src:`/storage/our-${index}.webp`,alt:`Kenangan ${index}`}));
    const html=render(GallerySection,{gallery});
    for(const photo of gallery)assert.ok(html.includes(photo.src));
    assert.match(html,/Kenangan Kami/);assert.match(html,/37 kenangan/);
    assert.match(render(GallerySection,{gallery:[]}),/Foto kenangan akan segera hadir/);
});

test('dress code keeps customer copy and valid color names readable without invented colors', () => {
    const dressCode={theme:'Our <style>',description:'Our chosen fabrics',colors:[{hex:'#aabbcc',name:'Our blue'},{hex:'url(bad)',name:'Unsafe'}],avoid:['Neon <green>']};
    const html=render(DressCodeSection,{dressCode});
    assert.match(html,/Our &lt;style&gt;/);assert.match(html,/Our blue/);assert.match(html,/background-color:#aabbcc/i);assert.match(html,/Neon &lt;green&gt;/);
    assert.doesNotMatch(html,/url\(bad\)|Unsafe|<green>/);
    assert.equal(render(DressCodeSection,{dressCode:{theme:'',description:'',colors:[],avoid:[]}}),'');
});

test('portrait video metadata adapts the native frame without cropping the recording', () => {
    const tree = VideoSection({src:'https://rimba.test/portrait.mp4'});
    const video = React.Children.toArray(tree.props.children.props.children).find(child => child.props?.['aria-label'] === 'Video kenangan pasangan');
    const element = {videoWidth:1080, videoHeight:1920, style:{}};
    video.props.onLoadedMetadata({currentTarget:element});
    assert.equal(element.style.aspectRatio, '1080 / 1920');
    assert.equal(video.props.controls, true);
    assert.equal(video.props.autoPlay, undefined);
});

test('disabling motion retains the floral frame and pauses the falling flowers', () => {
    const html = render(InvitingSection, {people:[{name:'Keluarga Budi', note:''}]}, false);
    assert.match(html, /SakuraColumnL\.webp/);
    assert.match(html, /animation-play-state:paused/);
    assert.match(html, /hidden=""/);
});

test('empty optional sections do not leave a blank page or expose markup from customer text', () => {
    assert.equal(render(VideoSection, {src:''}), '');
    assert.equal(render(RundownSection, {rundown:{akad:[], resepsi:[]}}), '');
    assert.equal(render(InvitingSection, {people:[]}), '');
    const html = render(InvitingSection, {people:[{name:'<script>unsafe</script>', note:''}]});
    assert.ok(html.includes('&lt;script&gt;unsafe&lt;/script&gt;'));
    assert.doesNotMatch(html, /<script>unsafe/);
});

test('partner portraits and Instagram links stay separate from the invitation gallery', () => {
    const couple = {
        groom:{name:'Liber', fullName:'Liber Jaya', parents:'Bapak Budi', photo:'https://rimba.test/groom.png', instagram:'https://www.instagram.com/liber_jaya/'},
        bride:{name:'Sari', fullName:'Sari Dewi', parents:'Ibu Dewi', photo:'https://rimba.test/bride.png', instagram:'https://www.instagram.com/sari.dewi/'},
        hashtag:'', quote:'',
    };
    const html = render(CoupleSection, {couple});
    assert.match(html, /src="https:\/\/rimba.test\/groom.png"/);
    assert.match(html, /href="https:\/\/www.instagram.com\/sari.dewi\/"/);
    assert.ok(html.includes('@sari.dewi'));
    const gallery = Array.from({length:8}, (_, i) => ({src:`https://rimba.test/gallery-${i}.png`, alt:`Momen ${i}`}));
    const galleryHtml = render(GallerySection, {gallery});
    for (const photo of gallery) assert.ok(galleryHtml.includes(photo.src));
    assert.ok(!galleryHtml.includes(couple.bride.photo));
});
