import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {Browser, sleep} = await import(pathToFileURL(process.env.RIMBA_CDP_HELPER || path.join(os.homedir(), '.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs')).href);
const directory = 'storage/framework/testing/editor-usability';
fs.mkdirSync(directory, {recursive: true});
const fixture = name => fs.readFileSync(`storage/framework/testing/${name}-refreshed.html`, 'utf8').replaceAll('http://localhost:8000', 'http://127.0.0.1:8000');
const browser = await Browser.launch({extraArgs: process.env.RIMBA_BROWSER_DISABLE_GPU === '1' ? ['--disable-gpu'] : []});
const results = [];
try {
    for (const kind of ['dashboard', 'editor']) for (const width of [1440, 768, 390, 320]) {
        const page = await browser.newPage({width, height: 900, mobile: width < 768});
        const stop = browser.on(page.sessionId, 'Fetch.requestPaused', event => {
            const preview = event.request.url.includes('/invitations/');
            page.send('Fetch.fulfillRequest', {requestId: event.requestId, responseCode: 200, responseHeaders: [{name: 'Content-Type', value: 'text/html; charset=utf-8'}], body: Buffer.from(fixture(preview ? 'preview' : kind)).toString('base64')}).catch(() => {});
        });
        try {
            await page.send('Fetch.enable', {patterns: [{urlPattern: 'http://127.0.0.1:8000/__editor-usability/*'}, {urlPattern: 'http://127.0.0.1:8000/invitations/*'}]});
            await page.send('Page.navigate', {url: `http://127.0.0.1:8000/__editor-usability/${kind}-${width}`});
            for (let step = 0; step < 80; step++) {if (await page.eval(kind => !!document.querySelector(kind === 'editor' ? '.is-sectioned' : '[data-customer-section-menu]'), kind)) break; await sleep(100);}
            await sleep(300);
            const layout = await page.eval(() => ({overflow: document.documentElement.scrollWidth - innerWidth, tiles: getComputedStyle(document.querySelector('.customer-section-grid') || document.body).gridTemplateColumns, visible: [...document.querySelectorAll('[data-invitation-section]')].filter(el => !el.hidden).length, highlighted: document.querySelectorAll('.editor-section-group>a[aria-current=page]').length}));
            assert.equal(layout.overflow, 0, `${kind} at ${width}px overflows`);
            if (kind === 'dashboard') assert.equal(layout.tiles.split(' ').length, width === 1440 ? 4 : width === 768 ? 3 : 2);
            if (kind === 'editor') {
                assert.equal(layout.visible, 1); assert.equal(layout.highlighted, 1);
                const result = await page.eval(() => {
                    const picker = document.querySelector('[data-editor-section-picker]');
                    const choose = id => {picker.value = id; picker.dispatchEvent(new Event('change', {bubbles: true}));};
                    choose('couple'); const bride = document.querySelector('[name=bride]'); bride.value = 'Nadia'; bride.dispatchEvent(new Event('input', {bubbles:true}));
                    choose('gallery'); const file = new File(['fixture'], 'photo.jpg', {type: 'image/jpeg'}); const transfer = new DataTransfer(); transfer.items.add(file);
                    const upload = document.querySelector('#gallery input[type=file][name]'); upload.files = transfer.files;
                    choose('closing'); const copy = document.querySelector('[name=closing_heading]'); copy.value = 'Sampai berjumpa'; copy.dispatchEvent(new Event('input', {bubbles:true}));
                    document.querySelector('[data-restore-copy="' + copy.id + '"]').click();
                    choose('share'); const guestForm = document.querySelector('[data-guest-action]'); const event = new Event('submit', {bubbles:true, cancelable:true}); guestForm.dispatchEvent(event);
                    return {bride: bride.value, file: upload.files[0]?.name, restored: copy.value, active: document.querySelector('[data-invitation-editor]').dataset.activeSection, unsaved: document.querySelector('[data-editor-save-status]').dataset.state, preventedGuestReload: event.defaultPrevented, notice: !document.querySelector('[data-editor-share-unsaved]').hidden};
                });
                assert.deepEqual(result, {bride:'Nadia', file:'photo.jpg', restored:'', active:'share', unsaved:'unsaved', preventedGuestReload:true, notice:true});
                await page.eval(() => {const picker = document.querySelector('[data-editor-section-picker]'); picker.value = 'event'; picker.dispatchEvent(new Event('change', {bubbles:true}));});
            }
            await page.screenshot({path: `${directory}/${kind}-${width}.png`});
            results.push({kind, width, ...layout});
        } finally {stop(); await page.close();}
    }
    fs.writeFileSync(`${directory}/results.json`, JSON.stringify(results, null, 2));
    console.log(JSON.stringify({passed: results.length, results}));
} finally {await browser.close();}
