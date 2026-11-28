import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../public/assets/catalog-covers.js', import.meta.url), 'utf8');
function catalog(observerSupported = true) {
    const covers = [156, 282].map(clientWidth => ({ clientWidth, querySelector: () => null, style: { setProperty(name, value) { this[name] = value; } } }));
    let callback;
    const observed = [];
    const listeners = {};
    const window = { addEventListener: (name, handler) => { listeners[name] = handler; } };
    if (observerSupported) window.ResizeObserver = class {
        constructor(handler) { callback = handler; }
        observe(cover) { observed.push(cover); }
    };
    vm.runInNewContext(source, { document: { querySelectorAll: () => covers }, window });
    return { covers, observed, listeners, resized: (target, width) => callback([{ target, contentRect: { width } }]) };
}

test('static covers scale the entire 390 by 844 composition to mobile and desktop card widths', () => {
    const page = catalog();
    assert.equal(page.covers[0].style['--catalog-cover-scale'], '0.4');
    assert.equal(Number(page.covers[1].style['--catalog-cover-scale']) * 390, 282);
    assert.equal(page.observed.length, 2);
    page.resized(page.covers[0], 195);
    assert.equal(page.covers[0].style['--catalog-cover-scale'], '0.5');
});

test('hidden cards retain their last valid scale and browsers without ResizeObserver still resize covers', () => {
    const page = catalog();
    page.resized(page.covers[0], 0);
    page.resized(page.covers[0], Number.NaN);
    assert.equal(page.covers[0].style['--catalog-cover-scale'], '0.4');
    const older = catalog(false);
    older.covers[0].clientWidth = 195;
    older.listeners.resize();
    assert.equal(older.covers[0].style['--catalog-cover-scale'], '0.5');
});

test('a failed original image shows a useful note while loaded or pending images keep it hidden', () => {
    const status = { hidden: true };
    const image = { complete: false, naturalWidth: 0 };
    let onLoad;
    const frame = { contentDocument: { images: [image] }, addEventListener: (_, handler) => { onLoad = handler; } };
    const cover = { clientWidth: 195, style: { setProperty() {} }, querySelector: () => frame, closest: () => ({ querySelector: () => status }) };
    vm.runInNewContext(source, { document: { querySelectorAll: () => [cover] }, window: { addEventListener() {} } });
    assert.equal(status.hidden, true);
    image.complete = true;
    onLoad();
    assert.equal(status.hidden, false);
    image.naturalWidth = 1024;
    onLoad();
    assert.equal(status.hidden, true);
});
