import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../public/assets/rimba.js', import.meta.url), 'utf8');
const storageKey = 'rimba.catalog-return';

function openCatalog({search = '', hash = '', navigation = 'navigate', storage = new Map(), storageBlocked = false, target = ''} = {}) {
    const handlers = new Map();
    const clicks = new Map();
    const scrolling = [];
    const focus = [];
    const links = ['cover-senandung', 'preview-senandung'].map(id => ({
        id,
        target,
        closest: () => ({id:'theme-senandung'}),
        addEventListener: (_, handler) => clicks.set(id, handler),
        focus: options => focus.push({id, ...options}),
    }));
    const document = {
        querySelector: selector => selector === '[data-catalog-page]' ? {querySelectorAll: query => query === '[data-catalog-preview]' ? links : []} : null,
        querySelectorAll: () => [],
        getElementById: id => links.find(link => link.id === id),
        addEventListener: () => {},
        documentElement: {dataset:{restoreLanguage:'false'}},
        fonts: {ready:Promise.resolve()},
    };
    const window = {
        scrollY:720,
        scrollTo: options => scrolling.push(options.top),
        matchMedia: () => ({matches:false, addEventListener: () => {}}),
        addEventListener: (event, handler) => {
            if (!handlers.has(event)) { handlers.set(event, []); }
            handlers.get(event).push(handler);
        },
    };
    const sessionStorage = {
        getItem: key => { if (storageBlocked) { throw new Error('Storage blocked'); } return storage.get(key) ?? null; },
        setItem: (key, value) => { if (storageBlocked) { throw new Error('Storage blocked'); } storage.set(key, value); },
    };

    runInNewContext(source, {
        document, window, sessionStorage, URLSearchParams,
        location:{pathname:'/katalog', search, hash},
        performance:{getEntriesByType: () => [{type:navigation}]},
        requestAnimationFrame: callback => callback(),
    });

    return {
        storage, scrolling, focus,
        click: (id = 'preview-senandung', options = {}) => clicks.get(id)({button:0, ...options}),
        show: async (persisted = false) => { for (const handler of handlers.get('pageshow') ?? []) { handler({persisted}); } await new Promise(setImmediate); },
    };
}

test('both the cover and preview action remember the reading position and focused control', () => {
    const catalog = openCatalog({search:'?kategori=Floral&page=2'});
    for (const id of ['cover-senandung', 'preview-senandung']) {
        catalog.click(id);
        const saved = JSON.parse(catalog.storage.get(storageKey));
        assert.equal(saved.url, '/katalog?kategori=Floral&page=2');
        assert.equal(saved.top, 720);
        assert.equal(saved.focusId, id);
        assert.equal(saved.themeId, 'theme-senandung');
    }
});

test('returning to the filtered catalog restores the reading position and keyboard focus', async () => {
    const previous = openCatalog({search:'?kategori=Floral&page=2'});
    previous.click();
    const returned = openCatalog({search:'?kategori=Floral&page=2', hash:'#theme-senandung', storage:previous.storage});
    await returned.show();
    assert.deepEqual(returned.scrolling, [720]);
    assert.deepEqual(returned.focus, [{id:'preview-senandung', preventScroll:true}]);
});

test('explicit all-category, first-page and language parameters do not lose the saved position', async () => {
    const previous = openCatalog({search:'?kategori=Semua&page=1&lang=id'});
    previous.click();
    const returned = openCatalog({hash:'#theme-senandung', storage:previous.storage});
    await returned.show();
    assert.deepEqual(returned.scrolling, [720]);
});

test('browser back restores the position while the back-forward cache keeps native restoration', async () => {
    const previous = openCatalog();
    previous.click();
    const returned = openCatalog({navigation:'back_forward', storage:previous.storage});
    await returned.show(true);
    assert.deepEqual(returned.scrolling, []);
    await returned.show();
    assert.deepEqual(returned.scrolling, [720]);
});

test('a new visit, another category, another page or another design does not restore an unrelated position', async () => {
    const previous = openCatalog({search:'?kategori=Floral&page=2'});
    previous.click();
    for (const destination of [
        {search:'?kategori=Floral&page=2'},
        {search:'?kategori=Minimalis&page=2', hash:'#theme-senandung'},
        {search:'?kategori=Floral&page=3', hash:'#theme-senandung'},
        {search:'?kategori=Floral&page=2', hash:'#theme-puspa'},
    ]) {
        const returned = openCatalog({...destination, storage:previous.storage});
        await returned.show();
        assert.deepEqual(returned.scrolling, []);
    }
});

test('expired or malformed saved state leaves native anchor navigation available', async () => {
    for (const saved of ['{broken', JSON.stringify({url:'/katalog', top:720, themeId:'theme-senandung', savedAt:Date.now() - 31 * 60000})]) {
        const returned = openCatalog({hash:'#theme-senandung', storage:new Map([[storageKey, saved]])});
        await returned.show();
        assert.deepEqual(returned.scrolling, []);
    }
});

test('blocked browser storage does not interrupt preview or return navigation', async () => {
    const catalog = openCatalog({hash:'#theme-senandung', storageBlocked:true});
    assert.doesNotThrow(() => catalog.click());
    await catalog.show();
    assert.deepEqual(catalog.scrolling, []);
});

test('opening a preview in another tab does not overwrite the current return position', () => {
    for (const modifier of [{ctrlKey:true}, {metaKey:true}, {shiftKey:true}, {button:1}]) {
        const catalog = openCatalog();
        catalog.click('preview-senandung', modifier);
        assert.equal(catalog.storage.has(storageKey), false);
    }
});

test('native new-tab preview links preserve the original catalog return state', () => {
    const saved = JSON.stringify({url:'/katalog', top:360, focusId:'preview-other', themeId:'theme-other', savedAt:Date.now()});
    const storage = new Map([[storageKey, saved]]);
    const catalog = openCatalog({target:'_blank', storage});

    for (const id of ['cover-senandung', 'preview-senandung']) {
        catalog.click(id);
        assert.equal(storage.get(storageKey), saved);
    }
    assert.deepEqual(catalog.scrolling, []);
});
