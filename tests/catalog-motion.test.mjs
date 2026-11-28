import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../public/assets/rimba.js', import.meta.url), 'utf8');

function openCatalog({reduced = false, observersSupported = true, returning = false} = {}) {
    const preferences = new Set(),events=new Map();
    const observers = [];
    const nodes = ['title', 'description', 'filters', 'card', 'card', 'card'].map(kind => {
        const classes = new Set();
        return {
            kind, classes,contains:target=>target===kind,
            style:{setProperty: () => {}},
            matches: selector => kind === 'card' ? selector.includes('.theme-card') : kind === 'filters' && selector.includes('.filters'),
            classList:{add: (...names) => names.forEach(name => classes.add(name)), remove: (...names) => names.forEach(name => classes.delete(name))},
        };
    });
    const preference = {matches:reduced, addEventListener: (_, handler) => preferences.add(handler)};
    class Observer {
        constructor(callback) { this.callback = callback; this.observed = new Set(); observers.push(this); }
        observe(node) { this.observed.add(node); }
        unobserve(node) { this.observed.delete(node); }
        disconnect() { this.observed.clear(); }
        enter(node, ratio = .5) { this.callback([{target:node, isIntersecting:true, intersectionRatio:ratio}]); }
    }
    const catalog = {querySelectorAll: selector => selector === '[data-catalog-preview]' ? [] : nodes};
    const document = {
        querySelector: selector => selector === '[data-catalog-page]' ? catalog : null,
        querySelectorAll: () => [], addEventListener: (name,fn)=>events.set(name,fn),
        documentElement:{dataset:{restoreLanguage:'false'}},
    };
    const window = {
        matchMedia: query => query.includes('prefers-reduced-motion') ? preference : {matches:false, addEventListener: () => {}},
        addEventListener: () => {},
        ...(observersSupported ? {IntersectionObserver:Observer} : {}),
    };
    runInNewContext(source, {
        document, window, IntersectionObserver:Observer, URLSearchParams,
        location:{pathname:'/katalog', search:'', hash:returning ? '#theme-senandung' : ''},
        performance:{getEntriesByType: () => [{type:'navigate'}]},
    });

    return {
        nodes, observers,events,
        observer:() => observers.find(observer => observer.observed.has(nodes[0])),
        reduce: matches => { preference.matches = matches; preferences.forEach(handler => handler()); },
    };
}

test('catalog parts animate when visible, with a separate treatment for filters and cards', () => {
    const catalog = openCatalog();
    const observer = catalog.observer();
    assert.ok(observer, 'Catalog elements should be observed');
    assert.ok(catalog.nodes.every(node => node.classes.size === 0), 'Content has no hidden or pending state');
    for (const node of catalog.nodes) { observer.enter(node); }
    assert.ok(catalog.nodes[0].classes.has('catalog-intro-entered'));
    assert.ok(catalog.nodes[2].classes.has('catalog-filters-entered'));
    assert.ok(catalog.nodes[3].classes.has('catalog-card-entered'));
    assert.equal(observer.observed.size, 0, 'Completed entrances do not replay while browsing');
});

test('brief edge intersections do not start a card entrance', () => {
    const catalog = openCatalog();
    const observer = catalog.observer();
    assert.ok(observer);
    observer.enter(catalog.nodes[3], .01);
    assert.equal(catalog.nodes[3].classes.size, 0);
    assert.ok(observer.observed.has(catalog.nodes[3]));
});

test('reduced motion leaves the catalog readable without starting entrances', () => {
    const catalog = openCatalog({reduced:true});
    assert.equal(catalog.observer(), undefined);
    assert.ok(catalog.nodes.every(node => node.classes.size === 0));
});

test('changing reduced motion cancels entrances and disconnects observers', () => {
    const catalog = openCatalog();
    const observer = catalog.observer();
    assert.ok(observer);
    observer.enter(catalog.nodes[3]);
    catalog.reduce(true);
    observer.enter(catalog.nodes[4]);
    assert.ok(catalog.nodes.every(node => node.classes.size === 0));
    assert.ok(catalog.observers.every(item => item.observed.size === 0));
    catalog.reduce(false);
    const resumed = catalog.observer();
    assert.ok(resumed);
    assert.equal(resumed.observed.has(catalog.nodes[3]), false, 'Already-seen cards stay still');
});

test('browsers without IntersectionObserver keep every catalog item readable', () => {
    const catalog = openCatalog({observersSupported:false});
    assert.equal(catalog.observer(), undefined);
    assert.ok(catalog.nodes.every(node => node.classes.size === 0));
});

test('returning from preview keeps the restored design and controls still', () => {
    const catalog = openCatalog({returning:true});
    assert.equal(catalog.observer(), undefined);
    assert.ok(catalog.nodes.every(node => node.classes.size === 0));
});

test('catalog keyboard navigation and focused controls cancel decorative movement immediately',()=>{
    const catalog=openCatalog(),observer=catalog.observer();observer.enter(catalog.nodes[0]);
    catalog.events.get('focusin')({target:'card'});observer.enter(catalog.nodes[3]);assert.equal(catalog.nodes[3].classes.size,0);
    catalog.events.get('keydown')({key:'ArrowDown'});observer.enter(catalog.nodes[1]);assert.ok(catalog.nodes.every(node=>node.classes.size===0));
    catalog.reduce(true);catalog.reduce(false);assert.equal(catalog.observer(),undefined);
});
