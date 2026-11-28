import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../public/assets/rimba.js', import.meta.url), 'utf8');

function openHome({ reduced = false, supported = true } = {}) {
    const observers = [], listeners = new Set(), events=new Map(),windowEvents=new Map(),section = {};
    const nodes = ['heading', 'copy', 'review'].map(kind => {
        const classes = new Set();
        let starts = 0;
        return { kind, classes, get starts() { return starts; },
            style: { setProperty: () => {} }, closest: () => section,contains:target=>target===kind,
            matches: selector => kind === 'heading' ? selector.includes('.section-heading') : kind === 'review' && selector.includes('.review-stage'),
            classList: { add: (...values) => values.forEach(value => { if (!classes.has(value)) starts++; classes.add(value); }), remove: (...values) => values.forEach(value => classes.delete(value)) },
        };
    });
    class Observer {
        constructor(callback, options) { this.callback = callback; this.options = options; this.observed = new Set(); observers.push(this); }
        observe(node) { this.observed.add(node); }
        unobserve(node) { this.observed.delete(node); }
        disconnect() { this.observed.clear(); }
        emit(node, visible, ratio = .5) { this.callback([{ target: node, isIntersecting: visible, intersectionRatio: visible ? ratio : 0 }]); }
    }
    const preference = { matches: reduced, addEventListener: (_, listener) => listeners.add(listener) };
    const document = { querySelector: selector => selector === '.photo-hero' ? {} : null,
        querySelectorAll: selector => selector.includes('.hero-copy') ? nodes : [], addEventListener: (name,fn)=>events.set(name,fn), documentElement: { dataset: { restoreLanguage: 'false' } } };
    const window = { matchMedia: query => query.includes('prefers-reduced-motion') ? preference : { matches: false, addEventListener: () => {} }, addEventListener: (name,fn)=>{const previous=windowEvents.get(name);windowEvents.set(name,event=>{previous?.(event);fn(event);});}, ...(supported ? { IntersectionObserver: Observer } : {}) };
    runInNewContext(source, { document, window, IntersectionObserver: Observer, URLSearchParams });
    return { nodes, observers,events,windowEvents, entry: () => observers.findLast(observer => observer.options.rootMargin?.startsWith('-72px')),
        reduce: value => { preference.matches = value; listeners.forEach(listener => listener()); } };
}

test('brief exits caused by an entrance transform do not reset or restart the section', () => {
    const home = openHome(), item = home.nodes[0], observer = home.entry();
    observer.emit(item, true);
    assert.equal(item.starts, 1);
    observer.emit(item, false);
    assert.ok(item.classes.has('rimba-heading-entered'), 'Crossing the entrance boundary must not snap the section back');
    observer.emit(item, true);
    assert.equal(item.starts, 1, 'An active entrance must not be restarted');
});

test('homepage entrances play once even after a section is left and revisited', () => {
    const home = openHome(), item = home.nodes[1];
    home.entry().emit(item, true);
    assert.equal(item.starts, 1);
    home.entry().emit(item, false);
    assert.equal(item.classes.size, 1);
    home.entry().emit(item, true);
    assert.equal(item.starts, 1, 'Returning to an already read section must keep it steady');
    assert.equal(home.entry().observed.has(item),false);
});

test('reduced motion cancels entrances and restoring it keeps already seen sections still', () => {
    const home = openHome(), item = home.nodes[0], entry = home.entry();
    entry.emit(item, true);
    home.reduce(true);
    entry.emit(item, true);
    assert.equal(item.classes.size, 0);
    assert.ok(home.observers.every(observer => observer.observed.size === 0));
    home.reduce(false);
    assert.equal(home.entry().observed.has(item),false);
    assert.ok(home.entry().observed.has(home.nodes[1]));
});

test('keyboard reading, focused controls and restored history never wait for a section entrance',()=>{
    const home=openHome(),entry=home.entry();entry.emit(home.nodes[0],true);
    home.events.get('focusin')({target:'copy'});entry.emit(home.nodes[1],true);assert.equal(home.nodes[1].starts,0);
    home.events.get('keydown')({key:'Tab'});entry.emit(home.nodes[2],true);assert.ok(home.nodes.every(node=>node.classes.size===0));
    home.reduce(true);home.reduce(false);assert.ok(home.observers.every(observer=>observer.observed.size===0));
    const restored=openHome(),old=restored.entry();old.emit(restored.nodes[0],true);restored.windowEvents.get('pageshow')({persisted:true});old.emit(restored.nodes[1],true);assert.ok(restored.nodes.every(node=>node.classes.size===0));
});

test('missing observers and a reduced-motion preference leave homepage content visible', () => {
    for (const options of [{ supported: false }, { reduced: true }]) {
        const home = openHome(options);
        assert.equal(home.observers.length, 0);
        assert.ok(home.nodes.every(node => node.classes.size === 0));
    }
});
