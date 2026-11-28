import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Browser, sleep } from 'file:///C:/Users/Acer/.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';

const base = process.env.RIMBA_TEST_URL || 'http://127.0.0.1:8765';
const out = 'storage/screenshots/text-morph-all';
fs.mkdirSync(out, { recursive: true });
process.env.CHROME_PATH ||= 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser = await Browser.launch({ extraArgs: ['--no-sandbox', '--disable-gpu-sandbox', '--in-process-gpu'] });
const errors = [], results = [];
const inspect = page => page.eval(() => ({
    ready: document.documentElement.dataset.textMorphReady,
    overflow: document.documentElement.scrollWidth > innerWidth + 1,
    pauseButtons: document.querySelectorAll('[data-text-morph-toggle]').length,
    heading: document.querySelector('h1').textContent,
    headingChildren: document.querySelector('h1').children.length,
    animated: document.querySelectorAll('[data-text-morph-state="done"]').length,
    running: document.querySelectorAll('[data-text-morph-state="running"]').length,
}));
async function waitFor(page, condition, label) {
    const deadline = Date.now() + 8000;
    while (Date.now() < deadline) {
        if (await page.eval(condition)) return;
        await sleep(100);
    }
    assert.fail('Timed out waiting for ' + label);
}
async function sampleMotion(page, expected) {
    const sample = await page.eval(async expected => {
        const paragraph = document.createElement('p');
        paragraph.id = 'motion-test-copy';
        paragraph.textContent = 'Kisah Anda, bersama Rimba.';
        paragraph.style.cssText = 'position:fixed;left:20px;bottom:20px;z-index:999;background:white;color:#23472b;padding:12px';
        const read = () => ({ text: paragraph.textContent, characters: paragraph.querySelectorAll('rimba-char').length, state: paragraph.dataset.textMorphState,
            originalFill: paragraph.querySelector('rimba-text') ? getComputedStyle(paragraph.querySelector('rimba-text')).webkitTextFillColor : null,
            inkFill: paragraph.querySelector('rimba-char') ? getComputedStyle(paragraph.querySelector('rimba-char')).webkitTextFillColor : null,
            animations: paragraph.getAnimations({ subtree: true }).map(animation => ({ delay: animation.effect.getTiming().delay, duration: animation.effect.getTiming().duration, frames: animation.effect.getKeyframes().map(frame => ({ filter: frame.filter, transform: frame.transform })) })) });
        const result = new Promise(resolve => {
            const watcher = new MutationObserver(() => {
                if (!['running', 'done'].includes(paragraph.dataset.textMorphState)) return;
                clearTimeout(timer); watcher.disconnect(); resolve(read());
            });
            const timer = setTimeout(() => { watcher.disconnect(); resolve(read()); }, expected ? 5000 : 300);
            watcher.observe(paragraph, { attributes: true, attributeFilter: ['data-text-morph-state'] });
        });
        document.body.append(paragraph);
        return await result;
    }, expected);
    assert.equal(sample.text, 'Kisah Anda, bersama Rimba.');
    assert.equal(sample.animations.length > 0, expected, 'New visible text follows the motion preference');
    if (expected) {
        assert.ok(sample.characters > 10, 'Each letter gets its own visible animation');
        assert.equal(sample.originalFill, 'rgba(0, 0, 0, 0)', 'Global text-fill rules cannot expose the original text during the entrance');
        assert.notEqual(sample.inkFill, 'rgba(0, 0, 0, 0)', 'Animated letters keep the original color');
        assert.ok(new Set(sample.animations.map(animation => animation.delay)).size > 5, 'Letters enter at distinct times');
        assert.ok(sample.animations[0].frames[0].transform.startsWith('translateY('));
        assert.ok(!sample.animations[0].frames[0].filter, 'Body letters avoid costly blur effects');
        assert.ok(await page.eval(() => {
            window.dispatchEvent(new Event('resize'));
            return document.querySelector('#motion-test-copy').getAnimations({ subtree: true }).length > 0;
        }), 'An unchanged viewport width does not cut off the letter sequence');
    } else assert.equal(sample.characters, 0, 'Reduced motion keeps the original text');
    if (expected) await waitFor(page, () => document.querySelector('#motion-test-copy').dataset.textMorphState === 'done', 'letter animation cleanup');
    assert.equal(await page.eval(() => document.querySelector('#motion-test-copy').getAnimations().length), 0);
    assert.equal(await page.eval(() => document.querySelector('#motion-test-copy').children.length), 0, 'Original text nodes are restored');
    await page.eval(() => document.querySelector('#motion-test-copy').remove());
}
try {
    const page = await browser.newPage({ width: 390, height: 950, mobile: true });
    browser.on(page.sessionId, 'Runtime.exceptionThrown', e => errors.push(e.exceptionDetails.text));
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    await page.goto(base + '/?letter-smoke=1', { settleMs: 1000 });
    await sampleMotion(page, true);
    for (const width of [320, 390, 1440]) {
        await page.setViewport({ width, height: 950, mobile: width < 700 });
        await page.goto(`${base}/?motion-all=${width}`, { settleMs: 1600 });
        await page.eval(() => document.fonts.ready.then(() => true));
        await waitFor(page, () => ['.hero-copy h1', '.hero-description'].every(selector => document.querySelector(selector).dataset.textMorphState === 'done'), 'hero text motion');
        const info = await inspect(page);
        assert.equal(info.ready, 'true'); assert.equal(info.pauseButtons, 0); assert.equal(info.overflow, false);
        assert.equal(info.headingChildren, 0, 'The original heading stays intact');
        assert.ok(info.animated >= 3, 'Heading, body and controls are covered');
        await page.screenshot({ path: `${out}/home-${width}.png` });
        await page.eval(() => document.querySelector('#benefit').scrollIntoView({ behavior: 'instant', block: 'start' }));
        await waitFor(page, () => ['#benefit h2', '#benefit p'].every(selector => document.querySelector(selector).dataset.textMorphState === 'done'), 'benefit letter motion');
        assert.equal(await page.eval(() => document.querySelector('#benefit h2').dataset.textMorphState), 'done');
        assert.equal(await page.eval(() => document.querySelector('#benefit p').dataset.textMorphState), 'done');
        await page.eval(() => scrollTo(0, 0)); await sleep(100);
        assert.equal(await page.eval(() => document.querySelector('h1').getAnimations().length), 0, 'Headings do not replay');
        assert.equal((await inspect(page)).heading, info.heading, 'Copy does not rotate');
        results.push({ width, ...info });
        console.log(JSON.stringify({ width, passed: true }));
    }
    await page.eval(() => {
        const question = document.querySelector('[data-faq-item]');
        question.scrollIntoView({ behavior: 'instant', block: 'center' });
        question.querySelector('summary').click();
    });
    await waitFor(page, () => document.querySelector('[data-faq-item] p').dataset.textMorphState === 'done', 'FAQ letter motion');
    assert.equal(await page.eval(() => document.querySelector('[data-faq-item] p').dataset.textMorphState), 'done', 'FAQ answers animate when expanded');
    await page.setViewport({ width: 390, height: 950, mobile: true });
    for (const route of ['/katalog', '/login', '/en']) {
        await page.goto(base + route, { settleMs: 1500 });
        await waitFor(page, () => document.querySelector('h1').dataset.textMorphState === 'done', route + ' heading');
        assert.equal((await inspect(page)).pauseButtons, 0);
        assert.equal((await inspect(page)).overflow, false);
        assert.equal(await page.eval(() => document.querySelector('h1').dataset.textMorphState), 'done', route);
        if (route === '/login') {
            await page.eval(() => {
                const field = document.querySelector('input[type="email"]');
                field.value = 'qa@example.test'; field.focus();
                window.getSelection().selectAllChildren(document.querySelector('h1'));
            });
            assert.equal(await page.eval(() => document.querySelector('input[type="email"]').value), 'qa@example.test');
            assert.ok(await page.eval(() => getSelection().toString().length > 0));
        }
    }
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await page.goto(`${base}/?reduced=all`, { settleMs: 500 });
    assert.equal((await inspect(page)).running, 0);
    await sampleMotion(page, false);
    await page.screenshot({ path: `${out}/home-390-reduced.png` });
    await page.send('Emulation.setScriptExecutionDisabled', { value: true });
    await page.goto(`${base}/?native=all`, { settleMs: 500 });
    assert.equal(await page.eval(() => getComputedStyle(document.querySelector('h1')).opacity), '1');
    assert.equal((await inspect(page)).pauseButtons, 0);
    assert.equal((await inspect(page)).headingChildren, 0);
    await page.send('Emulation.setScriptExecutionDisabled', { value: false });
    assert.deepEqual(errors, []);
    fs.writeFileSync(`${out}/results.json`, JSON.stringify({ results, errors, checks: ['all text roles', 'responsive layout', 'copy preserved', 'no pause control', 'plays once', 'new content', 'FAQ', 'catalog', 'login inputs', 'text selection', 'English', 'reduced motion', 'no JavaScript'] }, null, 2));
    console.log(JSON.stringify({ passed: true, viewports: results.length, errors }));
} finally { await browser.close(); }
