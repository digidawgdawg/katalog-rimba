import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {pathToFileURL} from 'node:url';

const {Browser, sleep} = await import(pathToFileURL(path.join(os.homedir(), '.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs')).href);
const directory = path.resolve('storage/framework/testing/invitation-text-scope');
const publicRoot = path.resolve('public');
const fixtures = new Map(['home', 'master', 'published', 'native', 'native-reader'].map(name => ['/scope/'+name, name+'.html']));
const types = {'.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4'};
let origin;
const server = http.createServer((request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) {response.writeHead(405).end(); return;}
    const pathname = new URL(request.url, 'http://localhost').pathname;
    const fixture = fixtures.get(pathname) || (/^\/(?:renderers\/[\w-]+|desain\/\d+\/renderer)$/.test(pathname) ? 'renderer.html' : pathname.startsWith('/u/') ? 'native-reader.html' : null);
    const file = fixture ? path.join(directory, fixture) : path.resolve(publicRoot, '.'+decodeURIComponent(pathname));
    if (!fixture && !file.startsWith(publicRoot+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {response.writeHead(404).end(); return;}
    let body = fs.readFileSync(file);
    if (fixture) body = Buffer.from(body.toString('utf8')
        .replace(/https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?=[/"\\])/g, origin)
        .replace(/https?:\\\/\\\/(?:localhost|127\.0\.0\.1)(?::\d+)?/g, origin.replaceAll('/', '\\/')));
    response.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store'});
    response.end(request.method === 'HEAD' ? undefined : body);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
origin = 'http://127.0.0.1:'+server.address().port;
process.env.CHROME_PATH ||= 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
let browser;
const results = [], errors = [];
try {
    browser = await Browser.launch({extraArgs: ['--no-sandbox', '--disable-gpu-sandbox', '--in-process-gpu']});
    const page = await browser.newPage({width: 390, height: 844, mobile: true});
    browser.on(page.sessionId, 'Runtime.exceptionThrown', event => errors.push(event.exceptionDetails.text));
    for (const width of [390, 1440]) {
        await page.setViewport({width, height: 900, mobile: width < 700});
        for (const name of ['master', 'published', 'native', 'native-reader']) {
            await page.goto(origin+'/scope/'+name, {settleMs: 1400});
            if (['master', 'published'].includes(name)) {
                let ready = false;
                for (let attempt = 0; attempt < 80; attempt++) {
                    ready = await page.eval(() => {
                        const button = document.querySelector('[data-opening-button]');
                        return !!document.querySelector('[data-react-frame]')?.contentDocument?.querySelector('[data-master-contract]') && !!button && !button.disabled;
                    });
                    if (ready) break;
                    await sleep(100);
                }
                assert.ok(ready, name+' renderer mounted');
            }
            const state = await page.eval(() => {
                const documents = [document, ...[...document.querySelectorAll('iframe')].map(frame => frame.contentDocument).filter(Boolean)];
                return documents.map(doc => ({
                    enabled: doc.documentElement.hasAttribute('data-text-morph-site'),
                    boot: doc.documentElement.dataset.textMorphBoot || null,
                    effects: doc.querySelectorAll('rimba-letter,rimba-char,rimba-text,[data-motion-typography],[data-text-morph-state]').length,
                    assets: doc.querySelectorAll('script[src*="text-morph.js"],link[href*="text-morph.css"]').length,
                }));
            });
            state.forEach(doc => assert.deepEqual(doc, {enabled: false, boot: null, effects: 0, assets: 0}, name+' '+width));
            if (name === 'master') {
                const target = await page.eval(() => {
                    const button = document.querySelector('[data-opening-button]');
                    button.scrollIntoView({block: 'center', behavior: 'instant'});
                    const box = button.getBoundingClientRect();
                    return {x: box.x+box.width/2, y: box.y+box.height/2};
                });
                for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', {type, ...target, button: 'left', clickCount: 1});
                for (let attempt = 0; attempt < 100; attempt++) {
                    if (await page.eval(() => document.querySelector('[data-react-frame]').contentDocument.documentElement.dataset.rimbaOpening === 'open')) break;
                    await sleep(100);
                }
                assert.equal(await page.eval(() => document.querySelector('[data-react-frame]').contentDocument.documentElement.dataset.rimbaOpening), 'open', 'Theme opens normally');
            }
            await page.screenshot({path: path.join(directory, name+'-'+width+'.png')});
            results.push({name, width, documents: state});
            console.log(JSON.stringify({name, width, passed: true}));
        }
    }
    await page.goto(origin+'/scope/home', {settleMs: 1800});
    let homeAnimated = false;
    for (let attempt = 0; attempt < 60; attempt++) {
        homeAnimated = await page.eval(() => document.querySelector('h1')?.dataset.textMorphState === 'done');
        if (homeAnimated) break;
        await sleep(100);
    }
    assert.ok(homeAnimated, 'Website homepage still has its text animation');
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(directory, 'browser-results.json'), JSON.stringify({results, homeAnimated, errors}, null, 2));
    console.log(JSON.stringify({passed: true, invitationScenarios: results.length, homeAnimated, errors}));
} finally {
    await browser?.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
}
