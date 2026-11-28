import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire, stripTypeScriptTypes } from 'node:module';

const root = path.resolve(import.meta.dirname, '..');
const runtime = createRequire(path.join(root, 'resources/js/build/package.json'));
const ts = runtime('typescript');
const React = runtime('react');
const { renderToStaticMarkup } = runtime('react-dom/server');

test('renderer compilation rejects malformed TSX instead of publishing a partial invitation', () => {
    const require = createRequire(import.meta.url);
    const loader = require('../resources/js/renderer/renderer-typescript-loader.cjs');
    const context = { resourcePath: 'BrokenInvitation.tsx', getOptions: () => ({ typescriptPath: runtime.resolve('typescript') }) };
    assert.throws(() => loader.call(context, 'export default function Invitation(){return <div>{true && <span>Test</span></div>;}'), /expected/i);
});

function themeModule(key, overrides = {}, globals = {}) {
    const source = path.join(root, 'resources/invitations/themes/floral', key);
    const cache = new Map();
    function load(file) {
        if (cache.has(file)) return cache.get(file).exports;
        const module = { exports: {} };
        cache.set(file, module);
        const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
        function require(name) {
            if (name in overrides) return overrides[name];
            if (name === 'next/navigation') return { useSearchParams: () => new URLSearchParams('to=Tamu+Floral') };
            if (name === 'next/image') return ({ fill, priority, unoptimized, quality, ...props }) => React.createElement('img', props);
            if (name.startsWith('@/') || name.startsWith('.')) {
                const base = name.startsWith('@/') ? path.join(source, 'src', name.slice(2)) : path.resolve(path.dirname(file), name);
                const target = [base, base + '.ts', base + '.tsx', base + '.mjs'].find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
                if (!target) throw Error('Missing module: ' + name);
                return load(target);
            }
            return runtime(name);
        }
        vm.runInNewContext(code, { module, exports: module.exports, require, URL, URLSearchParams, process: { env: {} }, Error, console, ...globals }, { filename: file });
        return module.exports;
    }
    return { source, load };
}

test('both floral masters respect the video switch independently of the couple section', () => {
    for (const key of ['soft-bloom', 'pavilion-romance']) {
        const {source,load}=themeModule(key);
        const Experience=load(path.join(source,'src/components/shared/InvitationExperience.tsx')).default;
        const config=JSON.parse(fs.readFileSync(path.join(source,'invitation.config.json')));
        config.sections.enabled.video=false;
        const render=()=>renderToStaticMarkup(React.createElement(Experience,{config,videoUrl:'/films/customer.webm',integrated:true}));
        assert.doesNotMatch(render(),/<section[^>]*id="video"/);
        config.sections.enabled.video=true;config.sections.enabled.couple=false;
        const html=render();assert.equal((html.match(/<section[^>]*id="video"/g)||[]).length,1);
        assert.doesNotMatch(html,/<section[^>]*id="couple"/);
    }
});

test('Pavilion Romance keeps each valid photo exactly once across two framed rows', () => {
    const { source, load } = themeModule('pavilion-romance');
    const Gallery = load(path.join(source, 'src/components/sections/GallerySection.tsx')).default;
    const gallery = [
        { src: 'javascript:alert(1)', alt: 'Unsafe' },
        ...Array.from({ length: 7 }, (_, index) => ({ src: index === 0 ? 'invitations/pasangan/Pasangan.webp' : `/invitations/9/media/${index}`, alt: `Memory ${index}` })),
    ];
    const html = renderToStaticMarkup(React.createElement(Gallery, { gallery }));
    assert.equal((html.match(/data-gallery-row=/g) ?? []).length, 2);
    assert.equal((html.match(/data-photo=/g) ?? []).length, 7);
    assert.equal((html.match(/pavilion-botanical-spray pavilion-bloom-(?:bottom|top)/g) ?? []).length, 14);
    assert.match(html,/refresh-v2\/rose-ivory.webp/);
    assert.match(html, /https:\/\/assets-invitations.rimba.io\/invitations\/pasangan\/Pasangan.webp/);
    assert.doesNotMatch(html, /javascript:|Perbesar foto 8/);
    for (let index = 0; index < 7; index++) assert.equal((html.match(new RegExp(`data-photo="${index}"`, 'g')) ?? []).length, 1);
});

test('Pavilion published galleries retain same-origin customer photos on a local network without accepting other HTTP origins', () => {
    for (const origin of ['http://192.168.1.24:8000', 'http://rimba.test:8000', 'http://[fd00::24]:8000']) {
        const { source, load } = themeModule('pavilion-romance', {}, {window:{location:{origin}}});
        const Gallery = load(path.join(source, 'src/components/sections/GallerySection.tsx')).default;
        const photos = [1, 2, 3].map(index => ({src:`${origin}/invitations/9/media/${index}`, alt:`Customer ${index}`}));
        const gallery = [...photos, ...['http://other.test/photo.jpg', 'http://127.0.0.1:8000/private.jpg', `${origin.replace(':8000', ':8001')}/photo.jpg`, 'https://user:password@other.test/photo.jpg', 'javascript:alert(1)', '//other.test/photo.jpg'].map(src => ({src, alt:'Rejected photo'}))];
        const html = renderToStaticMarkup(React.createElement(Gallery, {gallery}));
        assert.equal((html.match(/data-photo=/g) ?? []).length, photos.length, origin);
        for (const photo of photos) assert.ok(html.includes(`src="${photo.src}"`), photo.src);
        assert.doesNotMatch(html, /Rejected photo|Foto akan ditampilkan di sini/);
    }
});

test('Pavilion Romance preserves empty and sparse galleries and story copy without photos', () => {
    const { source, load } = themeModule('pavilion-romance');
    const Gallery = load(path.join(source, 'src/components/sections/GallerySection.tsx')).default;
    for (const count of [0, 1, 2]) {
        const html = renderToStaticMarkup(React.createElement(Gallery, { gallery: Array.from({ length: count }, (_, index) => ({ src: `/photos/${index}`, alt: 'Memory' })) }));
        assert.equal((html.match(/data-photo=/g) ?? []).length, count);
        assert.doesNotMatch(html, /pavilion-motion-toggle/);
        if (!count) assert.match(html, /Foto akan ditampilkan di sini/);
    }
    const Story = load(path.join(source, 'src/components/sections/LoveStorySection.tsx')).default;
    const html = renderToStaticMarkup(React.createElement(Story, { loveStory: [{ chapter: 'Awal Cerita', year: '2026', description: 'Kisah milik pelanggan.', image: '' }] }));
    assert.match(html, /Kisah milik pelanggan/);
    assert.match(html, /Awal Cerita/);
    assert.doesNotMatch(html, /src=""|pavilion-story-photo/);
});

test('Pavilion Romance removes photo enlargement chrome and follows the four-frame wireframe rhythm', () => {
    const { source, load } = themeModule('pavilion-romance');
    const Gallery = load(path.join(source, 'src/components/sections/GallerySection.tsx')).default;
    const html = renderToStaticMarkup(React.createElement(Gallery, { gallery: Array.from({length:8},(_,index)=>({src:`/photos/${index}`,alt:`Foto ${index}`})) }));
    assert.doesNotMatch(html, /pavilion-photo-expand|Ketuk foto untuk memperbesar/);
    assert.deepEqual(Array.from(html.matchAll(/data-wide="(true|false)"/g), match => match[1]), ['true','false','false','true','false','true','true','false']);
    assert.match(html, /data-gallery-dialog/);
});

test('Pavilion Romance video has a floral poster, native controls, and safe media sources', () => {
    const { source, load } = themeModule('pavilion-romance');
    const Video = load(path.join(source, 'src/components/sections/VideoSection.tsx')).default;
    const html = renderToStaticMarkup(React.createElement(Video, { src:'/films/customer.webm', poster:'/photos/customer.webp', names:'Nadia & Arif' }));
    assert.match(html, /Cerita dalam gerak/);
    assert.match(html, /poster="\/photos\/customer.webp"/);
    assert.match(html, /controls=""/);
    assert.match(html, /refresh-v2\/rose-ivory.webp/);
    assert.match(html, /Nadia &amp; Arif/);
    assert.doesNotMatch(html, /autoplay|muted=""/);
    const unsafe = renderToStaticMarkup(React.createElement(Video, { src:'javascript:alert(1)', poster:'javascript:bad', names:'Nadia & Arif' }));
    assert.doesNotMatch(unsafe, /<video|javascript:/);
    const Experience = load(path.join(source, 'src/components/shared/InvitationExperience.tsx')).default;
    const config = JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json')));
    config.sectionPhotos = {video:[{src:'/video/poster.webp',alt:'Poster pilihan pelanggan'}]};
    const experience = renderToStaticMarkup(React.createElement(Experience, {config,videoUrl:'/films/customer.webm',integrated:true}));
    assert.match(experience, /poster="\/video\/poster.webp"/);
});

for (const key of ['soft-bloom', 'pavilion-romance']) {
    test(`${key}: lower packages never render falling petals even with explicit full motion`, () => {
        const motion = runtime('framer-motion');
        for(const allowed of [false,true]){
            const {source,load}=themeModule(key,{}, {document:{documentElement:{dataset:{rimbaDecorations:allowed?'on':'off'}}}});
            const Flowers=load(path.join(source,'src/components/shared/FallingFlowers.tsx')).default;
            const html=renderToStaticMarkup(React.createElement(motion.MotionConfig,{reducedMotion:'never'},React.createElement(Flowers,{count:3})));
            assert.equal(html.includes('pf_0'),allowed);
        }
    });
    test(`${key}: catalog music without optional cover art does not crash the invitation`, () => {
        const { source, load } = themeModule(key);
        const Experience = load(path.join(source, 'src/components/shared/InvitationExperience.tsx')).default;
        const config = JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json')));
        config.music = { src: '/assets/demo/audio/wedding.wav', title: 'Wedding', artist: 'Rimba' };
        const html = renderToStaticMarkup(React.createElement(Experience, { config, integrated: true }));
        assert.ok(html.includes(config.couple.bride.name));
        assert.ok(html.includes(config.couple.groom.name));
        assert.doesNotMatch(html, /src=""/);
    });

    test(`${key}: customer animation preference controls original falling petals even on a reduced-motion device`, () => {
        const motion = runtime('framer-motion');
        const { source, load } = themeModule(key, { 'framer-motion': { ...motion, useReducedMotion: () => true } });
        const Flowers = load(path.join(source, 'src/components/shared/FallingFlowers.tsx')).default;
        for (const [preference, expected] of [['never', true], ['always', false], ['user', false]]) {
            const html = renderToStaticMarkup(React.createElement(motion.MotionConfig, { reducedMotion: preference }, React.createElement(Flowers, { count: 3 })));
            assert.equal(html.includes('pf_0'), expected);
        }
    });

    test(`${key}: original layout renders edited content, guest name, portraits and premium video without empty image sources`, () => {
        const { source, load } = themeModule(key);
        const Experience = load(path.join(source, 'src/components/shared/InvitationExperience.tsx')).default;
        const config = JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json')));
        config.coverTitle = 'Perayaan Nadia dan Arif';
        config.greeting = { heading: 'Salam Keluarga', text: 'Pesan salam pelanggan.' };
        config.closing = { heading: 'Sampai Berjumpa', text: 'Pesan penutup pelanggan.', source: 'Keluarga Kami' };
        config.couple.bride = { ...config.couple.bride, name: 'Nadia', instagram: '@nadia.putri', photo: '' };
        config.couple.groom = { ...config.couple.groom, name: 'Arif', photo: '' };
        config.events.akad.embedUrl = '';
        config.events.resepsi.embedUrl = '';
        config.music = { src: '', file: '' };
        config.loveStory = config.loveStory.map(chapter => ({ ...chapter, image: '' }));
        config.rsvp = undefined;
        const html = renderToStaticMarkup(React.createElement(Experience, { config, initiallyOpen: true, integrated: true, videoUrl: '/invitations/1/media/2' }));
        for (const text of ['Perayaan Nadia dan Arif', 'Salam Keluarga', 'Pesan salam pelanggan.', 'Sampai Berjumpa', 'Pesan penutup pelanggan.', 'Tamu Floral', 'https://www.instagram.com/nadia.putri/', '/invitations/1/media/2']) assert.ok(html.includes(text), text);
        assert.equal(/src=""/.test(html), false, "No empty source");
        assert.equal(/src="https:\/\/assets-invitations\.rimba\.io\/"/.test(html), false, "No CDN root request for missing portraits or story photos");
        assert.doesNotMatch(html, /Ketuk untuk membuka undangan/);
    });

    test(`${key}: RSVP waits for Laravel acknowledgement and surfaces a failed save`, async () => {
        for (const rejected of [false, true]) {
            const changes = [];
            const values = ['Tamu Floral', 'hadir', 2, 'Selamat!', false, false, ''];
            let index = 0;
            const fakeReact = { ...React, useRef: () => ({ current: null }), useState: () => {
                const current = index++;
                return [values[current], value => changes.push([current, value])];
            } };
            const { source, load } = themeModule(key, { react: fakeReact, 'framer-motion': { motion: { p: 'p', div: 'div', form: 'form' }, useInView: () => true } });
            const RSVP = load(path.join(source, 'src/components/sections/RSVPSection.tsx')).default;
            const submissions = [];
            const tree = RSVP({ submitResponse: async data => {
                submissions.push(data);
                if (rejected) throw new Error('Penyimpanan ditolak Laravel.');
            } });
            function findForm(node) {
                if (node?.type === 'form') return node;
                return React.Children.toArray(node?.props?.children).map(findForm).find(Boolean);
            }
            await findForm(tree).props.onSubmit({ preventDefault() {} });
            assert.equal(submissions.length, 1);
            assert.equal(submissions[0].attendance, 'yes');
            assert.equal(submissions[0].guests, 2);
            assert.equal(changes.some(([state, value]) => state === 4 && value === true), !rejected);
            assert.equal(changes.some(([state, value]) => state === 6 && value === 'Penyimpanan ditolak Laravel.'), rejected);
        }
    });
}

test('Floral theme styling changes surfaces, accent and decorative washes together and rejects CSS injection', async () => {
    const source = fs.readFileSync(path.join(root, 'resources/js/renderer/floral-appearance.ts'), 'utf8');
    const { appearanceVariables } = await import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
    const result = appearanceVariables({ palette: { bg: '#eff4ee', surface: '#dee8dc', gold: '#346739' }, fontFamily: 'Georgia, serif' });
    assert.equal(result['--bg'], '#eff4ee');
    assert.equal(result['--wash-1'], '#eff4ee');
    assert.equal(result['--wash-2'], '#dee8dc');
    assert.equal(result['--accent'], '#346739');
    assert.equal(result['--font-display'], 'Georgia, serif');
    assert.deepEqual(appearanceVariables({ palette: { bg: 'url(https://evil.example)' }, fontFamily: 'bad; color:red' }), {});
    assert.deepEqual(appearanceVariables({}), {});
});

test('Soft Bloom renders the two-row wireframe with unique, enlargeable photos and real floral frames', () => {
    const { source, load } = themeModule('soft-bloom');
    const Gallery = load(path.join(source, 'src/components/sections/GallerySection.tsx')).default;
    const photos = Array.from({ length: 8 }, (_, index) => ({ src: `/invitations/9/media/${index + 1}`, alt: `Kenangan ${index + 1}` }));
    const html = renderToStaticMarkup(React.createElement(Gallery, { gallery: photos }));
    assert.equal((html.match(/data-bloom-row=/g) ?? []).length, 2);
    assert.equal((html.match(/data-bloom-photo=/g) ?? []).length, 8);
    for (const photo of photos) assert.equal(html.split(`src="${photo.src}"`).length - 1, 1);
    assert.ok(html.includes('SudutBunga2.webp'));
    assert.ok(html.includes('SudutBunga.webp'));
    assert.ok(html.includes('Perbesar foto 8'));
    assert.doesNotMatch(html, /sb-photo-enlarge|sb-gallery-pause|Jeda gerak foto|Lanjutkan gerak foto/);
    assert.ok(html.includes('data-gallery-dialog'));
    assert.doesNotMatch(html, /data-gallery-track/);
});

test('Soft Bloom separates corner mirroring from entrance, scroll depth and ambient sway', () => {
    const { source, load } = themeModule('soft-bloom');
    const Decor = load(path.join(source, 'src/components/shared/SectionDecor.tsx')).default;
    const corner = renderToStaticMarkup(React.createElement(Decor, { corners: ['tr'] }));
    assert.match(corner, /sb-bloom-corner-tr/);
    assert.match(corner, /data-scene-parallax="corner"/);
    assert.match(corner, /data-scene-decor="tr"/);
    assert.equal([...corner.matchAll(/class="ambient-anim"/g)].length, 4);
    const Seam = load(path.join(source, 'src/components/shared/SectionSeam.tsx')).default;
    const html = renderToStaticMarkup(React.createElement(Seam, { index: 1, to: 'couple' }));
    assert.match(html, /data-next-scene="couple"/);
    assert.match(html, /PassageFleuri.webp/);
});

test('Soft Bloom keeps a sparse gallery usable and never substitutes demo photos for an empty gallery', () => {
    const { source, load } = themeModule('soft-bloom');
    const Gallery = load(path.join(source, 'src/components/sections/GallerySection.tsx')).default;
    const one = renderToStaticMarkup(React.createElement(Gallery, { gallery: [{ src: '/invitations/9/media/1', alt: 'Foto pribadi' }] }));
    assert.equal((one.match(/data-bloom-photo=/g) ?? []).length, 1);
    assert.equal((one.match(/data-bloom-row=/g) ?? []).length, 1);
    const empty = renderToStaticMarkup(React.createElement(Gallery, { gallery: [] }));
    assert.ok(empty.includes('Foto akan ditampilkan di sini.'));
    assert.doesNotMatch(empty, /data-bloom-photo=|demo-couple/);
});

test('Soft Bloom starts its first row before the second and bounds movement after tab suspension', () => {
    const { source, load } = themeModule('soft-bloom');
    const { galleryRows, advanceGalleryRow } = load(path.join(source, 'src/lib/gallery-motion.ts'));
    const rows = galleryRows(7);
    assert.deepEqual(Array.from(rows.flat()), [0, 1, 2, 3, 4, 5, 6]);
    assert.equal(rows.length, 2);
    assert.ok(advanceGalleryRow(0, 1, 300, 40, 500, 0).position > 0);
    assert.equal(advanceGalleryRow(0, 1, 300, 40, 500, 1).position, 0);
    assert.ok(advanceGalleryRow(0, 1, 300, 40, 950, 1).position > 0);
    const resumed = advanceGalleryRow(100, 1, 300, 60000, 1000, 0);
    assert.ok(resumed.position > 100 && resumed.position <= 100.8);
    assert.equal(advanceGalleryRow(300, 1, 300, 40, 1000, 0).direction, -1);
    assert.equal(advanceGalleryRow(0, -1, 300, 40, 1000, 0).direction, 1);
    assert.equal(advanceGalleryRow(0, 1, 0, 40, 1000, 0).position, 0);
    assert.equal(advanceGalleryRow(50, 1, 300, 40, 4800, 0).position, 50, 'motion ends without needing a visible resume control');
});

test('Soft Bloom story preserves chapter order, readable copy and safe optional photos without empty frames', () => {
    const { source, load } = themeModule('soft-bloom');
    const Story = load(path.join(source, 'src/components/sections/LoveStorySection.tsx')).default;
    const chapters = [
        { chapter: 'Pertemuan pertama', year: '2020', description: 'Cerita pertama milik pelanggan.', image: '/photos/story.webp' },
        { chapter: 'Memilih bersama', year: '2026', description: 'Narasi panjang '.repeat(45), image: '' },
        { chapter: 'Selamanya', year: '', description: 'Penutup kisah.', image: 'javascript:alert(1)' },
    ];
    const html = renderToStaticMarkup(React.createElement(Story, { loveStory: chapters }));
    assert.match(html, /<ol[^>]*sb-story-timeline/);
    assert.equal((html.match(/data-story-chapter=/g) ?? []).length, 3);
    assert.equal((html.match(/class="sb-story-photo"/g) ?? []).length, 1);
    assert.match(html, /src="\/photos\/story.webp"/);
    assert.ok(html.indexOf('Pertemuan pertama') < html.indexOf('Memilih bersama'));
    for (const chapter of chapters) assert.ok(html.includes(chapter.description));
    assert.doesNotMatch(html, /javascript:|src=""|class="avatar"/);
    assert.equal(renderToStaticMarkup(React.createElement(Story, { loveStory: [] })), '');
});

test('Soft Bloom video keeps native playback, a customer poster and safe media links', () => {
    const { source, load } = themeModule('soft-bloom');
    const Video = load(path.join(source, 'src/components/sections/VideoSection.tsx')).default;
    const html = renderToStaticMarkup(React.createElement(Video, { src: '/films/customer.webm', poster: '/photos/poster.webp', names: 'Nadia & Arif' }));
    assert.match(html, /sb-video-mat/);
    assert.match(html, /poster="\/photos\/poster.webp"/);
    assert.match(html, /controls=""/);
    assert.match(html, /playsInline=""/);
    assert.match(html, /preload="metadata"/);
    assert.doesNotMatch(html, /autoPlay|loop=""/);
    assert.equal(renderToStaticMarkup(React.createElement(Video, { src: 'javascript:alert(1)', names: 'Nadia & Arif' })), '');
    const noPoster = renderToStaticMarkup(React.createElement(Video, { src: '/films/customer.webm', poster: 'javascript:bad', names: 'Nadia & Arif' }));
    assert.doesNotMatch(noPoster, /poster=|javascript:/);
    const Experience = load(path.join(source, 'src/components/shared/InvitationExperience.tsx')).default;
    const config = JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json')));
    config.sectionPhotos = { video: [{ src: '/photos/video-only.webp', alt: 'Poster pilihan' }] };
    const experience = renderToStaticMarkup(React.createElement(Experience, { config, videoUrl: '/films/customer.webm', integrated: true }));
    assert.match(experience, /poster="\/photos\/video-only.webp"/);
});

test('Soft Bloom video pauses when hidden, preserves portrait proportions and releases its observers', () => {
    const effects = [], refs = [], changes = [], listeners = new Map(), dispatched = [];
    let observer, paused = 0, disconnected = false;
    const document = { hidden: false, addEventListener: (name, listener) => listeners.set(name, listener), removeEventListener: name => listeners.delete(name), dispatchEvent: event => dispatched.push(event.type) };
    const { source, load } = themeModule('soft-bloom', {
        react: { ...React, useEffect: effect => effects.push(effect), useRef: value => { const ref = { current: value }; refs.push(ref); return ref; }, useState: value => [value, next => changes.push(next)] },
        '../../../../../../_shared/lib/useInvitationReducedMotion': { useInvitationReducedMotion: () => false },
    }, { document, IntersectionObserver: class { constructor(callback) { observer = callback; } observe() {} disconnect() { disconnected = true; } }, CustomEvent: class { constructor(type) { this.type = type; } } });
    const Video = load(path.join(source, 'src/components/sections/VideoSection.tsx')).default;
    const tree = Video({ src: '/films/customer.webm', names: 'Nadia & Arif' });
    function find(node, type) {
        if (node?.type === type) return node;
        return React.Children.toArray(node?.props?.children).map(child => find(child, type)).find(Boolean);
    }
    const video = find(tree, load(path.join(root, 'resources/invitations/_shared/components/InvitationVideo.tsx')).default);
    assert.ok(video, 'the section passes native playback events to the shared video player');
    refs[0].current = { pause() { paused++; } };
    const cleanup = effects[0]();
    observer([{ isIntersecting: true }]); assert.equal(paused, 0);
    observer([{ isIntersecting: false }]); assert.equal(paused, 1);
    document.hidden = true; listeners.get('visibilitychange')(); assert.equal(paused, 2);
    const portrait = { videoWidth: 720, videoHeight: 1280, style: {} };
    video.props.onLoadedMetadata({ currentTarget: portrait }); assert.equal(portrait.style.aspectRatio, '720 / 1280');
    video.props.onPlay(); assert.deepEqual(dispatched, ['invitation-video-play']);
    video.props.onError(); assert.equal(changes.at(-1), true);
    cleanup(); assert.equal(listeners.size, 0); assert.equal(disconnected, true); assert.equal(paused, 3);
});

test('Soft Bloom indexes only validated photos so enlargement selects the correct original', () => {
    const { source, load } = themeModule('soft-bloom');
    const Gallery = load(path.join(source, 'src/components/sections/GallerySection.tsx')).default;
    const html = renderToStaticMarkup(React.createElement(Gallery, { gallery: [{ src: 'javascript:alert(1)', alt: 'unsafe' }, { src: '/invitations/9/media/2', alt: 'Kenangan' }] }));
    assert.equal((html.match(/data-bloom-photo=/g) ?? []).length, 1);
    assert.ok(html.includes('Perbesar foto 1'));
    assert.doesNotMatch(html, /javascript:|Perbesar foto 2/);
});

test('Soft Bloom supports desktop dragging without opening a photo and leaves touch scrolling native', () => {
    const changes = [];
    const fakeReact = { ...React, useEffect() {}, useState: value => [value, next => changes.push(next)], useRef: value => ({ current: value }) };
    const { source, load } = themeModule('soft-bloom', { react: fakeReact, '../../../../../../_shared/lib/useInvitationReducedMotion': { useDecorativeReducedMotion: () => false } });
    const Gallery = load(path.join(source, 'src/components/shared/BloomPhotoGallery.tsx')).default;
    const photos = Array.from({ length: 8 }, (_, index) => ({ src: `/photos/${index}`, alt: 'Kenangan' }));
    const custom = Gallery({ photos }).props.renderGallery({ photos, openPhoto() { throw Error('Dragging must not open a photo'); }, isOpen: false });
    const tree = custom.type(custom.props);
    const stage = React.Children.toArray(tree.props.children)[0];
    const row = React.Children.toArray(stage.props.children)[0];
    const captures = new Set();
    const node = { scrollLeft: 20, setPointerCapture: id => captures.add(id), hasPointerCapture: id => captures.has(id), releasePointerCapture: id => captures.delete(id) };
    let prevented = 0, stopped = 0;
    const event = { currentTarget: node, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, pointerId: 1, clientX: 150, clientY: 20, preventDefault() { prevented++; }, stopPropagation() { stopped++; } };
    row.props.onPointerDown(event);
    row.props.onPointerMove({ ...event, clientX: 40, clientY: 25 });
    assert.equal(node.scrollLeft, 130);
    row.props.onPointerUp(); row.props.onClickCapture(event);
    assert.equal(captures.size, 0); assert.equal(prevented, 2); assert.equal(stopped, 1);
    const touch = { ...event, pointerType: 'touch', preventDefault() { throw Error('Touch scrolling must remain native'); } };
    row.props.onPointerDown(touch); row.props.onPointerMove({ ...touch, clientX: 10 }); row.props.onPointerUp(); row.props.onClickCapture(touch);
    assert.equal(node.scrollLeft, 130);
    assert.ok(changes.every(value => value === true));
    row.props.onPointerDown(event);
    row.props.onPointerMove({ ...event, buttons: 0, clientX: 10 });
    assert.equal(node.scrollLeft, 130, 'releasing outside the row must not leave an active drag');
    assert.equal(captures.size, 0);
});


test('Pavilion dress code preserves customer wording, filters unsafe colors and supports selecting a named swatch',()=>{
 const data={theme:'Garden <script>party</script>',description:'Busana pilihan keluarga.',colors:[{hex:'#A9B99A',name:'Sage keluarga'},{hex:'#D5AFB1',name:'Blush'},{hex:'url(javascript:bad)',name:'Unsafe'}],avoid:['Putih pengantin']};
 const {source,load}=themeModule('pavilion-romance');const Dress=load(path.join(source,'src/components/sections/DressCodeSection.tsx')).default;
 const html=renderToStaticMarkup(React.createElement(Dress,{dressCode:data}));assert.match(html,/Garden &lt;script&gt;party&lt;\/script&gt;/);assert.match(html,/Busana pilihan keluarga/);assert.match(html,/Sage keluarga/);assert.match(html,/Putih pengantin/);assert.doesNotMatch(html,/Unsafe|javascript:|<script/);assert.equal((html.match(/aria-pressed="false"/g)??[]).length,2);
 const changed=[],fake={...React,useState:initial=>[initial,value=>changed.push(value)]},interactive=themeModule('pavilion-romance',{react:fake});const tree=interactive.load(path.join(interactive.source,'src/components/sections/DressCodeSection.tsx')).default({dressCode:data});
 function find(node){if(!node||typeof node!=='object')return null;if(node.type==='button')return node;return React.Children.toArray(node.props?.children).map(find).find(Boolean);}
 find(tree).props.onClick();assert.deepEqual(changed,['#A9B99A']);
 const empty=renderToStaticMarkup(React.createElement(Dress,{dressCode:{theme:'',description:'',colors:[],avoid:[]}}));assert.doesNotMatch(empty,/Mohon hindari|role="group"|Sentuh warna/);
});

test('Pavilion botanicals use five distinct local stems with separate timing instead of a flattened bouquet',()=>{
 const {source,load}=themeModule('pavilion-romance');const Spray=load(path.join(source,'src/components/shared/BotanicalSpray.tsx')).default;const html=renderToStaticMarkup(React.createElement(Spray));
 const stems=[...html.matchAll(/data-stem="([^"]+)"/g)].map(x=>x[1]);assert.deepEqual(stems,['eucalyptus','delphinium','rose-ivory','sweet-pea','rose-blush']);assert.equal(new Set([...html.matchAll(/--stem-duration:([^;"]+)/g)].map(x=>x[1])).size,5);assert.doesNotMatch(html,/SwayRoseCluster|assets-themes/);
});

function pavilionReveal(reduced=false,opening='open'){
 const effects=[],events=new Map(),focusEvents=new Map();let disconnects=0;
 const target={textContent:'Customer text',className:'copy',classList:{contains:()=>false},dataset:{},style:{setProperty(){},removeProperty(){}},matches:()=>false,getAttribute:()=>null,querySelector:()=>null,getBoundingClientRect:()=>({top:1200}),contains:()=>false};
 const scope={dataset:{},children:[target],querySelector:()=>null};const pane={getBoundingClientRect:()=>({bottom:844})};const shell={dataset:{},querySelector:()=>pane,querySelectorAll:()=>[scope],addEventListener:(n,f)=>focusEvents.set(n,f),removeEventListener:n=>focusEvents.delete(n)};
 const document={documentElement:{dataset:{rimbaOpening:opening}},querySelector:()=>shell,addEventListener:(n,f)=>events.set(n,f),removeEventListener:n=>events.delete(n)};
 const fake={...React,useRef:initial=>({current:initial}),useEffect:fn=>effects.push(fn)};
 const mod=themeModule('pavilion-romance',{react:fake,'../../../../../../_shared/lib/useInvitationReducedMotion':{useInvitationReducedMotion:()=>reduced}},{document,innerHeight:844,getComputedStyle:()=>({overflowY:'auto'}),IntersectionObserver:class{constructor(callback,options){this.callback=callback;this.options=options;}observe(){}unobserve(){}disconnect(){disconnects++;}}});
 mod.load(path.join(mod.source,'src/components/shared/RevealController.tsx')).default({sectionKey:'greeting,dresscode'});const cleanup=effects[0]();return{document,target,shell,events,focusEvents,cleanup,disconnected:()=>disconnects};
}

test('Pavilion reveals wait for opening and keyboard or focus cannot leave customer content hidden',()=>{
 const h=pavilionReveal(false,'closed');assert.equal(h.target.dataset.pavilionState,undefined);h.document.documentElement.dataset.rimbaOpening='open';h.events.get('rimba-ambient-change')();assert.equal(h.target.dataset.pavilionState,'pending');
 for(const key of ['ArrowDown','ArrowUp',' ','PageDown','Tab']){h.events.get('rimba-ambient-change')();h.events.get('keydown')({key});assert.equal(h.target.dataset.pavilionState,undefined);}
 h.events.get('rimba-ambient-change')();h.target.contains=()=>true;h.focusEvents.get('focusin')({target:{}});assert.equal(h.target.dataset.pavilionState,undefined);h.cleanup();assert.equal(h.events.size,0);assert.equal(h.focusEvents.size,0);assert.ok(h.disconnected()>0);
 const reduced=pavilionReveal(true);assert.equal(reduced.shell.dataset.pavilionMotion,'off');assert.equal(reduced.target.dataset.pavilionState,undefined);reduced.cleanup();
});
