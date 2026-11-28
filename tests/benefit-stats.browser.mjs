import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Browser, sleep } from '../../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';

const origin = new URL(process.env.RIMBA_MARKETING_ORIGIN ?? 'http://127.0.0.1:8013');
assert.ok(/^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)$/.test(origin.hostname));
const out = path.resolve('storage/framework/testing/benefit-stats');
fs.mkdirSync(out, { recursive: true });
process.env.TASTE_SKILL_TMP = out;
process.env.CHROME_PATH ||= 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
let browser;
const results = [];

async function ready(page, predicate) {
    for (let attempt = 0; attempt < 200; attempt++) {
        if (await page.eval(predicate)) return;
        await sleep(100);
    }
    throw new Error('Benefit section did not become ready');
}

try {
    browser = await Browser.launch({ extraArgs: ['--no-sandbox', '--disable-gpu-sandbox', '--in-process-gpu'] });
    const page = await browser.newPage({ width: 1440, height: 900 });
    for (const scenario of [
        { width: 1440, english: true },
        { width: 1440 }, { width: 768 }, { width: 390 }, { width: 320 },
        { width: 390, reducedMotion: true }, { width: 390, noScript: true },
    ]) {
        await page.setViewport({ width: scenario.width, height: 900, mobile: scenario.width < 768 });
        let stage = 'navigation';
        try {
            await page.send('Emulation.setScriptExecutionDisabled', { value: !!scenario.noScript });
            await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: scenario.reducedMotion ? 'reduce' : 'no-preference' }] });
            await page.send('Page.bringToFront');
            await page.goto(new URL(scenario.english ? '/en' : '/?lang=id', origin).href, { timeoutMs: 60000, settleMs: 200 });
            stage = 'fonts and content';
            await ready(page, () => document.fonts.status === 'loaded' && !!document.querySelector('.benefit-stat'));
            stage = 'section entrances';
            for (let index = 0; index < 3; index++) {
                await page.eval(index => document.querySelectorAll('.benefit-stat')[index].scrollIntoView({ block: 'center', behavior: 'instant' }), index);
                await sleep(150);
            }
            await page.eval(() => document.querySelector('#benefit').scrollIntoView({ block: 'start', behavior: 'instant' }));
            await sleep(150);
            await ready(page, () => !document.querySelector('#benefit [data-text-morph-state="running"]'));
            stage = 'layout and contrast';
            const state = await page.eval(() => {
                const section = document.querySelector('#benefit'), cards = [...section.querySelectorAll('article')];
                const luminance = color => {
                    const channels = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
                    return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
                };
                const contrast = (front, back) => { const a = luminance(front), b = luminance(back); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
                return {
                    columns: cards.filter(c => Math.abs(c.getBoundingClientRect().top - cards[0].getBoundingClientRect().top) < 2).length,
                    overflow: document.documentElement.scrollWidth > innerWidth,
                    headingAlign: getComputedStyle(section.querySelector('h2')).textAlign,
                    headingFont: getComputedStyle(section.querySelector('h2')).fontFamily,
                    descriptions: cards.map(card => {
                        const text = card.querySelector('.benefit-stat-description'), style = getComputedStyle(text);
                        return { contrast: contrast(style.color, getComputedStyle(card).backgroundColor), overflow: card.scrollWidth > card.clientWidth, opacity: +style.opacity, text: text.textContent.trim(), font: style.fontFamily };
                    }),
                    values: cards.map(c => c.querySelector('.benefit-stat-value').textContent.trim()),
                    badges: cards.map(c => { const s = getComputedStyle(c.querySelector('.benefit-stat-badge')); return contrast(s.color, getComputedStyle(c).backgroundColor); }),
                    shape: cards.map(c => getComputedStyle(c).borderRadius),
                    interactiveCards: cards.some(c => c.matches('a,button,[tabindex]') || c.querySelector('a,button')),
                    section: { x: 0, y: section.getBoundingClientRect().top + scrollY, width: innerWidth, height: Math.ceil(section.getBoundingClientRect().height), scale: 1 },
                };
            });
            assert.equal(state.columns, scenario.width >= 768 ? 3 : 1);
            assert.equal(state.overflow, false);
            assert.equal(state.headingAlign, 'left');
            assert.match(state.headingFont, /Playfair Display SC/);
            assert.ok(state.descriptions.every(d => d.contrast >= 4.5 && !d.overflow && d.opacity === 1 && d.text && /Mazzard/.test(d.font)), JSON.stringify(state));
            assert.ok(state.badges.every(contrast => contrast >= 4.5), JSON.stringify(state.badges));
            assert.ok(state.shape.every(radius => radius === '0px'));
            assert.equal(state.interactiveCards, false, 'Benefits are readable content rather than extra customer actions');
            assert.deepEqual(state.values, scenario.english ? ['Your way', '1 link', 'RSVP'] : ['Mandiri', '1 tautan', 'RSVP']);
            if (scenario.width === 1440 && !scenario.english) {
                stage = 'hover';
                await page.eval(() => document.querySelector('.benefit-stat').scrollIntoView({ block: 'center', behavior: 'instant' }));
                const point = await page.eval(() => { const r = document.querySelector('.benefit-stat').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
                await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
                const hover = await page.eval(() => {
                    const card = document.querySelector('.benefit-stat');
                    return {
                        sideAccent: getComputedStyle(card, '::before').content,
                        iconAngle: new DOMMatrixReadOnly(getComputedStyle(card.querySelector('svg')).transform).b,
                        loops: card.getAnimations({ subtree: true }).some(a => a.effect.getTiming().iterations === Infinity),
                    };
                });
                assert.equal(hover.sideAccent, 'none', 'The paper panel has no decorative side stripe');
                assert.equal(hover.iconAngle, 0, 'Content icons remain steady');
                assert.equal(hover.loops, false, 'Decorative motion does not run continuously');
                await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
            }
            if (scenario.reducedMotion) {
                assert.equal(await page.eval(() => getComputedStyle(document.querySelector('.benefit-stat'), '::before').transitionDuration), '0s');
            }
            assert.equal(page.consoleErrors.length, 0, JSON.stringify(page.consoleErrors));
            const name = `${scenario.width}${scenario.reducedMotion ? '-reduced' : scenario.noScript ? '-no-js' : scenario.english ? '-en' : ''}`;
            stage = 'screenshot';
            const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 88, captureBeyondViewport: true, clip: state.section });
            fs.writeFileSync(path.join(out, `${name}.jpg`), Buffer.from(data, 'base64'));
            results.push({ scenario, ...state });
            fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2));
            process.stdout.write(`PASS ${name}\n`);
        } catch (error) {
            throw new Error(`Benefit ${JSON.stringify(scenario)} at ${stage}: ${error.message}`, { cause: error });
        }
    }
    fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2));
} finally {
    await browser?.close();
}
