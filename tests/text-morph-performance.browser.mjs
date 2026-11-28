import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Browser, sleep } from 'file:///C:/Users/Acer/.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';

const base = process.env.RIMBA_TEST_URL || 'http://127.0.0.1:8765';
const label = process.env.RIMBA_PROFILE_LABEL || 'after';
const out = 'storage/framework/testing/text-morph-performance';
fs.mkdirSync(out, { recursive: true });
process.env.CHROME_PATH ||= 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser = await Browser.launch({ extraArgs: ['--no-sandbox', '--disable-gpu-sandbox', '--in-process-gpu'] });
try {
    const page = await browser.newPage({ width: 1440, height: 1000 });
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    await page.send('Performance.enable');
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `
        window.motionProfile = { started: 0, active: 0, peak: 0, mutations: 0, longTasks: [], shifts: 0, shiftDetails: [] };
        const nativeAnimate = Element.prototype.animate;
        Element.prototype.animate = function(...args) {
            const animation = nativeAnimate.apply(this, args);
            if (this.localName === 'rimba-char') {
                const p = window.motionProfile; p.started++; p.active++; p.peak = Math.max(p.peak, p.active);
                animation.finished.then(() => p.active--, () => p.active--);
            }
            return animation;
        };
        new MutationObserver(records => window.motionProfile.mutations += records.length).observe(document, { childList: true, subtree: true });
        new PerformanceObserver(list => list.getEntries().forEach(e => window.motionProfile.longTasks.push(e.duration))).observe({ type: 'longtask', buffered: true });
        new PerformanceObserver(list => list.getEntries().forEach(e => { if (!e.hadRecentInput) { window.motionProfile.shifts += e.value; window.motionProfile.shiftDetails.push({time:e.startTime,value:e.value,sources:e.sources.map(s=>({tag:s.node?.tagName,id:s.node?.id,cls:s.node?.className,previous:s.previousRect.toJSON(),current:s.currentRect.toJSON()}))}); } })).observe({ type: 'layout-shift', buffered: true });
    ` });
    await page.goto(base + '/?motion-performance=' + label, { settleMs: 3000 });
    const pendingOpacity = await page.eval(() => getComputedStyle(document.querySelector('#benefit h2')).opacity);
    for (const selector of ['#benefit', '#process', '#package', '#faq']) {
        await page.eval(selector => document.querySelector(selector).scrollIntoView({ behavior: 'instant', block: 'start' }), selector);
        await sleep(3000);
    }
    const profile = await page.eval(() => ({ ...motionProfile,
        remaining: document.querySelectorAll('rimba-char').length,
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        resources: performance.getEntriesByType('resource').filter(r => r.encodedBodySize).sort((a,b) => b.encodedBodySize - a.encodedBodySize).slice(0,6).map(r => ({ name: new URL(r.name).pathname, bytes: r.encodedBodySize })),
    }));
    const metrics = (await page.send('Performance.getMetrics')).metrics;
    const timing = Object.fromEntries(metrics.filter(m => ['LayoutCount','RecalcStyleCount','LayoutDuration','RecalcStyleDuration','ScriptDuration','JSHeapUsedSize','Nodes'].includes(m.name)).map(m => [m.name,m.value]));
    const result = { label, pendingOpacity, ...profile, ...timing };
    fs.writeFileSync(`${out}/${label}.json`, JSON.stringify(result, null, 2));
    const { shiftDetails, ...summary } = result;
    console.log(JSON.stringify(summary));
    assert.equal(pendingOpacity, '0', 'Text must wait for its letter entrance instead of flashing first');
    assert.ok(profile.started > 1000, 'Per-letter effects are preserved during profiling');
    assert.ok(profile.peak <= 320, 'The homepage stays within the concurrent glyph budget');
    assert.equal(profile.remaining, 0, 'Temporary glyph nodes are released');
    assert.equal(profile.overflow, false);
    let mode = 'blocked';
    const held = [];
    browser.on(page.sessionId, 'Fetch.requestPaused', event => {
        if (mode === 'blocked') page.send('Fetch.failRequest', { requestId: event.requestId, errorReason: 'Failed' }).catch(() => {});
        else held.push(event.requestId);
    });
    await page.send('Network.enable');
    await page.send('Network.setCacheDisabled', { cacheDisabled: true });
    await page.send('Fetch.enable', { patterns: [{ urlPattern: '*assets/text-morph.js*', requestStage: 'Request' }] });
    await page.goto(base + '/?motion-script=blocked', { settleMs: 1500 });
    assert.equal(await page.eval(() => getComputedStyle(document.querySelector('h1')).opacity), '1', 'Blocked scripts leave native text readable');
    assert.equal(await page.eval(() => document.querySelectorAll('rimba-char').length), 0);
    mode = 'slow';
    await page.send('Page.navigate', { url: base + '/?motion-script=slow' });
    const deadline = Date.now() + 12000;
    while (Date.now() < deadline) {
        if (await page.eval(() => location.search === '?motion-script=slow' && document.readyState !== 'loading' && document.documentElement.dataset.textMorphBoot === 'expired')) break;
        await sleep(100);
    }
    assert.equal(await page.eval(() => document.documentElement.dataset.textMorphBoot), 'expired', 'Slow optional scripts cannot keep the page hidden');
    assert.ok(held.length > 0, 'The slow-script test holds a real request');
    assert.equal(await page.eval(() => getComputedStyle(document.querySelector('h1')).opacity), '1');
    assert.equal(await page.eval(() => document.querySelector('[data-site-loading]').hidden), true, 'Optional animations do not block page readiness');
    for (const requestId of held) await page.send('Fetch.continueRequest', { requestId });
    await sleep(500);
    assert.equal(await page.eval(() => document.querySelectorAll('rimba-char').length), 0, 'Late scripts do not restart an entrance after native text is shown');
    mode = 'fonts'; held.length = 0;
    await page.send('Fetch.enable', { patterns: [{ urlPattern: '*assets/fonts/*', requestStage: 'Request' }] });
    await page.send('Page.navigate', { url: base + '/?motion-fonts=slow' });
    const fontDeadline = Date.now() + 12000;
    while (Date.now() < fontDeadline) {
        if (await page.eval(() => location.search === '?motion-fonts=slow' && document.querySelector('h1')?.dataset.textMorphState === 'done' && document.documentElement.dataset.textMorphReady === undefined && document.fonts.status === 'loading')) break;
        await sleep(100);
    }
    assert.ok(held.length > 0, 'The font test holds real font requests');
    assert.equal(await page.eval(() => document.documentElement.dataset.textMorphReady), undefined, 'Late fonts use native text instead of unstable glyph positions');
    assert.equal(await page.eval(() => getComputedStyle(document.querySelector('h1')).opacity), '1');
    for (const requestId of held) await page.send('Fetch.continueRequest', { requestId });
    await sleep(500);
    assert.equal(await page.eval(() => document.querySelectorAll('rimba-char').length), 0);
    console.log(JSON.stringify({ recovery: 'blocked scripts, slow scripts and slow fonts passed' }));
} finally { await browser.close(); }
