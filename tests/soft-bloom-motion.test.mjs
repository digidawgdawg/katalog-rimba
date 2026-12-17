import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';

const source = path.resolve('resources/invitations/themes/floral/soft-bloom/src/lib');
const motion = await import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(fs.readFileSync(path.join(source, 'scene-motion.ts'), 'utf8'))).toString('base64'));

test('Soft Bloom gives each scene a bounded entrance and caps stagger so content never waits behind a long sequence', () => {
    const scenes = ['cover','greeting','couple','lovestory','akad','resepsi','dresscode','gallery','video','rsvp','gift','rundown','turut','closing'];
    const profiles = new Set();
    for (const scene of scenes) {
        const recipe = motion.sceneEntrance(scene, 20);
        assert.ok(recipe.options.duration >= 1000 && recipe.options.duration <= 1400);
        assert.equal(recipe.options.delay, 195);
        assert.equal(recipe.options.easing, motion.SCENE_EASE);
        assert.deepEqual(Object.keys(recipe.keyframes[0]), ['opacity', 'transform']);
        assert.notEqual(recipe.keyframes[0].transform, recipe.keyframes[1].transform);
        profiles.add(recipe.keyframes[0].transform);
    }
    assert.ok(profiles.size > 8, 'scenes use distinct compositions');
    const mirrored = motion.sceneEntrance('couple', 0, 'portrait', 'matrix(-1, 0, 0, 1, 0, 0)');
    assert.ok(mirrored.keyframes.every(frame => frame.transform.includes('matrix(-1, 0, 0, 1, 0, 0)')));
    assert.match(motion.sceneEntrance('greeting', 0, 'tr').keyframes[0].transform, /translate3d\(28px, -30px/);
    assert.match(motion.sceneEntrance('greeting', 0, 'bl').keyframes[0].transform, /translate3d\(-28px, 24px/);
});

test('Soft Bloom scroll depth stays within background overscan and foreground layers move in the opposite direction', () => {
    assert.equal(motion.sceneDrift(-10000, 600, 800, 'background'), 24);
    assert.equal(motion.sceneDrift(10000, 600, 800, 'background'), -24);
    assert.equal(motion.sceneDrift(100, 600, 800, 'background'), 0);
    assert.ok(motion.sceneDrift(600, 600, 800, 'background') < 0);
    assert.ok(motion.sceneDrift(600, 600, 800, 'passage') > 0);
    assert.ok(Number.isFinite(motion.sceneDrift(0, 0, 0, 'background')));
});

test('floral and landscape reveals stay unhurried yet brief without extending the sequence delay', () => {
    assert.equal(motion.sceneEntrance('dresscode', 50, 'arch').options.duration, 1400);
    assert.equal(motion.sceneEntrance('cover', 50, 'landscape').options.duration, 1500);
    assert.equal(motion.sceneEntrance('dresscode', 50, 'arch').options.delay, 195);
});

function harness({ reduced = false, open = false, supported = true, visible = false } = {}) {
    const listeners = new Map(), windowListeners = new Map(), frames = new Map(), observers = [], animations = [];
    let nextFrame = 0, mutate;
    const root = { dataset: { rimbaOpening: open ? 'open' : 'closed' } };
    const layer = { dataset: { sceneParallax: 'background' }, style: { transform: '' }, isConnected: true };
    const node = { dataset: {}, nodeType: 1, isConnected: true, getBoundingClientRect: () => ({ top: visible ? 100 : 1200, bottom: visible ? 140 : 1240 }), matches: () => false, contains: () => false, closest: selector => selector === 'section[id]' ? section : null, animate(keyframes, options) {
        let reject;
        const animation = { keyframes, options, canceled: 0, paused: 0, played: 0, finished: new Promise((resolve, fail) => { reject = fail; }), cancel() { this.canceled++; reject(new Error('canceled')); }, pause() { this.paused++; }, play() { this.played++; } };
        animations.push(animation); return animation;
    } };
    const children = [node];
    const section = { id: 'couple', dataset: {}, isConnected: true, getBoundingClientRect: () => ({ top: 600, height: 600 }), querySelector: () => ({ children }), querySelectorAll: selector => selector === '[data-scene-parallax]' ? [layer] : [], previousElementSibling: null };
    const host = { querySelectorAll: selector => selector === '.snap-section[id]' ? [section] : [], addEventListener() {}, removeEventListener() {} };
    const document = { documentElement: root, timeline: { currentTime: 1234 }, hidden: false, activeElement: null, querySelector: () => host, addEventListener: (name, callback) => listeners.set(name, callback), removeEventListener: name => listeners.delete(name) };
    class Observer { constructor(callback) { this.callback = callback; this.nodes = new Set(); this.disconnected = false; observers.push(this); } observe(node) { this.nodes.add(node); } unobserve(node) { this.nodes.delete(node); } disconnect() { this.disconnected = true; } }
    class Element {}
    if (supported) Element.prototype.animate = () => {};
    const code = stripTypeScriptTypes(fs.readFileSync(path.join(source, 'scene-motion-runtime.ts'), 'utf8')).replace('import { sceneDrift, sceneEntrance } from "./scene-motion";', '').replace('export function installSceneMotion', 'function installSceneMotion') + '\nthis.install = installSceneMotion;';
    const context = { ...motion, document, Element, IntersectionObserver: Observer, MutationObserver: class { constructor(callback) { mutate = callback; } observe() {} disconnect() {} }, window: { innerHeight: 800, addEventListener: (name, callback) => windowListeners.set(name, callback), removeEventListener: name => windowListeners.delete(name) }, getComputedStyle: () => ({ transform: 'none' }), requestAnimationFrame: callback => { frames.set(++nextFrame, callback); return nextFrame; }, cancelAnimationFrame: id => frames.delete(id) };
    vm.runInNewContext(code, context);
    const cleanup = context.install({ reduce: reduced, initiallyOpen: false, seen: new WeakSet() });
    return { root, node, section, layer, document, listeners, windowListeners, observers, animations, frames, cleanup, mutate, children };
}

test('Soft Bloom waits for the opening bridge and starts even when audio suppresses invitation-open', () => {
    const h = harness();
    assert.equal(h.root.dataset.sbChoreography, undefined);
    assert.equal(h.observers[0].nodes.size, 0);
    h.listeners.get('invitation-open')();
    assert.equal(h.root.dataset.sbChoreography, undefined, 'the early audio event must not start integrated choreography behind the cover');
    h.root.dataset.rimbaOpening = 'open'; h.listeners.get('rimba-ambient-change')();
    assert.equal(h.root.dataset.sbChoreography, 'on');
    assert.ok(h.observers[0].nodes.has(h.node));
    h.cleanup();
    assert.equal(h.listeners.size, 0); assert.equal(h.windowListeners.size, 0); assert.equal(h.frames.size, 0);
    assert.ok(h.observers.every(observer => observer.disconnected));
});

test('Soft Bloom entrances run once, stop on focus and cancel cleanly during live-preview cleanup', async () => {
    const h = harness({ open: true });
    h.observers[0].callback([{ target: h.node, isIntersecting: true }]);
    h.observers[0].callback([{ target: h.node, isIntersecting: true }]);
    assert.equal(h.animations.length, 1);
    h.document.hidden = true; h.listeners.get('visibilitychange')(); assert.equal(h.animations[0].paused, 1);
    assert.equal(h.root.dataset.sbHidden, 'true');
    h.document.hidden = false; h.listeners.get('visibilitychange')(); assert.equal(h.animations[0].played, 1);
    assert.equal(h.root.dataset.sbHidden, 'false');
    h.observers[1].callback([{ target: h.section, isIntersecting: false }]);
    assert.equal(h.section.dataset.inview, 'false');
    h.observers[1].callback([{ target: h.section, isIntersecting: true }]);
    assert.equal(h.section.dataset.inview, 'true');
    h.node.contains = () => true; h.listeners.get('focusin')({ target: {} });
    assert.equal(h.animations[0].canceled, 1); assert.equal(h.node.dataset.sceneStatus, 'complete');
    h.cleanup(); await Promise.resolve(); await Promise.resolve();
    assert.equal(h.layer.style.transform, '');
});

test('Soft Bloom leaves content readable for reduced motion, keyboard navigation and unsupported browsers', () => {
    for (const options of [{ open: true, reduced: true }, { open: true, supported: false }]) {
        const h = harness(options);
        assert.equal(h.node.dataset.sceneStatus, 'complete'); assert.equal(h.animations.length, 0); h.cleanup();
    }
    const h = harness({ open: true }); h.listeners.get('keydown')({ key: 'PageDown' });
    h.observers[0].callback([{ target: h.node, isIntersecting: true }]);
    assert.equal(h.animations.length, 0); assert.equal(h.node.dataset.sceneStatus, 'complete'); h.cleanup();
});

test('Soft Bloom discovers added live-preview elements and releases removed targets without restarting existing content', () => {
    const h = harness({ open: true });
    const added = { ...h.node, dataset: {} }; h.children.push(added);
    h.mutate([{ addedNodes: [added], removedNodes: [] }]);
    for (const [id, run] of Array.from(h.frames)) { h.frames.delete(id); run(); }
    assert.ok(h.observers[0].nodes.has(added));
    h.node.isConnected = false; h.children.shift();
    h.mutate([{ addedNodes: [], removedNodes: [h.node] }]);
    for (const [id, run] of Array.from(h.frames)) { h.frames.delete(id); run(); }
    assert.equal(h.observers[0].nodes.has(h.node), false);
    assert.ok(h.observers[0].nodes.has(added)); assert.equal(h.animations.length, 0); h.cleanup();
});

test('Soft Bloom starts an already visible cover before a delayed observer callback and synchronizes its animation clock', () => {
    const h = harness({ open: true, visible: true });
    assert.equal(h.animations.length, 1);
    assert.equal(h.animations[0].startTime, 1234);
    assert.equal(h.node.dataset.sceneStatus, 'entering');
    h.observers[0].callback([{ target: h.node, isIntersecting: true }]);
    assert.equal(h.animations.length, 1);
    h.cleanup();
    const camera = motion.sceneEntrance('cover', 0, 'landscape');
    assert.match(camera.keyframes[0].transform, /scale\(1.08\)/);
    assert.equal(camera.options.duration, 1500);
});
