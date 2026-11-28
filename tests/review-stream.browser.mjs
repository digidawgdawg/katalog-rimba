import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Browser, sleep } from '../../.agents/skills/design-taste-frontend/scripts/lib/cdp.mjs';

const origin = new URL(process.env.RIMBA_MARKETING_ORIGIN ?? 'http://127.0.0.1:8013');
assert.ok(/^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)$/.test(origin.hostname));
const out = path.resolve('storage/framework/testing/review-stream');
process.env.TASTE_SKILL_TMP = out;
const results = [];
let browser;
async function ready(page, predicate) {
    for (let attempt = 0; attempt < 160; attempt++) {
        if (await page.eval(predicate)) return;
        await sleep(100);
    }
    throw new Error('Review stream did not reach the expected state');
}
try {
    for (const scenario of [
        { width: 1440 }, { width: 768 }, { width: 390 }, { width: 320 },
        { width: 390, reducedMotion: true }, { width: 390, noScript: true },
        { width: 390, variant: 'single' }, { width: 390, variant: 'empty' },
    ]) {
        browser = await Browser.launch({ extraArgs: ['--no-sandbox', '--disable-gpu'] });
        const page = await browser.newPage({ ...scenario, height: 900, mobile: scenario.width < 768 });
        let stage = 'fixture';
        try {
            if (scenario.noScript) await page.send('Emulation.setScriptExecutionDisabled', { value: true });
            await page.send('Page.bringToFront');
            await page.goto(new URL('/robots.txt', origin).href, { timeoutMs: 15000, settleMs: 0 });
            const html = fs.readFileSync(path.join(out, `${scenario.variant ?? 'multiple'}.html`), 'utf8').replaceAll('http://localhost:8000', origin.origin);
            const { frameTree } = await page.send('Page.getFrameTree');
            await page.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html });
            await ready(page, () => document.fonts.status === 'loaded' && !!document.querySelector('#review'));
            if (!scenario.noScript && scenario.variant !== 'empty') await ready(page, () => document.querySelector('[data-review-stream]').dataset.reviewReady === 'true');
            await page.eval(() => document.querySelector('#review').scrollIntoView({ block: 'center', behavior: 'instant' }));
            await sleep(1600);
            stage = 'layout';
            const state = await page.eval(() => {
                const section = document.querySelector('#review'), viewport = section.querySelector('[data-review-stream]');
                const cards = [...section.querySelectorAll('[data-review-card]')];
                const luminance = color => color.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
                const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
                const heading = section.querySelector('h2'), intro = heading.closest('.wm-reviews-intro').getBoundingClientRect();
                const content = section.querySelector('.wm-reviews-stage, .wm-reviews-empty').getBoundingClientRect();
                return {
                    count: cards.length, copies: section.querySelectorAll('[data-review-copy]').length,
                    copiesHidden: [...section.querySelectorAll('[data-review-copy]')].every(c => c.inert && c.getAttribute('aria-hidden') === 'true'),
                    enhanced: viewport?.classList.contains('is-enhanced') ?? false,
                    overflow: document.documentElement.scrollWidth > innerWidth || cards.some(c => c.scrollWidth > c.clientWidth),
                    layout: innerWidth >= 768 ? content.left >= intro.right : content.top >= intro.bottom,
                    headingFont: getComputedStyle(heading).fontFamily,
                    cards: cards.map(c => {
                        const background = getComputedStyle(c).backgroundColor, name = c.querySelector('strong'), quote = c.querySelector('blockquote p'), stars = c.querySelector('.review-stars');
                        return { name: name.textContent, quote: quote.textContent, nameSize: parseFloat(getComputedStyle(name).fontSize), quoteSize: parseFloat(getComputedStyle(quote).fontSize), nameWeight: +getComputedStyle(name).fontWeight, font: getComputedStyle(name).fontFamily,
                            edgeContrast: contrast(getComputedStyle(c).borderTopColor, background),
                            nameContrast: contrast(getComputedStyle(name).color, background), quoteContrast: contrast(getComputedStyle(quote).color, background), starsContrast: contrast(getComputedStyle(stars).color, background),
                            order: name.getBoundingClientRect().top < stars.getBoundingClientRect().top && stars.getBoundingClientRect().top < quote.getBoundingClientRect().top,
                            unclamped: getComputedStyle(quote).webkitLineClamp === 'none',
                        };
                    }),
                    controls: !!section.querySelector('button,[data-review-controls],[data-review-position]'),
                    section: { x: 0, y: section.getBoundingClientRect().top + scrollY, width: innerWidth, height: Math.ceil(section.getBoundingClientRect().height), scale: 1 },
                };
            });
            const expected = scenario.variant === 'empty' ? 0 : scenario.variant === 'single' ? 1 : 3;
            assert.equal(state.count, expected);
            assert.equal(state.overflow, false);
            assert.equal(state.layout, true);
            assert.match(state.headingFont, /Playfair Display SC/);
            assert.equal(state.controls, false);
            assert.ok(state.cards.every(c => c.nameSize / c.quoteSize >= 1.1 && c.nameWeight >= 600 && /Mazzard/.test(c.font) && c.edgeContrast >= 3 && c.nameContrast >= 4.5 && c.quoteContrast >= 4.5 && c.starsContrast >= 4.5 && c.order && c.unclamped), JSON.stringify(state.cards));
            const loops = expected > 1 && !scenario.reducedMotion && !scenario.noScript;
            assert.equal(state.enhanced, loops);
            assert.equal(state.copies > 0, loops);
            assert.equal(state.copiesHidden, true);
            if (loops && scenario.width === 1440) {
                stage = 'autoplay';
                await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
                await page.eval(() => { document.activeElement.blur(); document.querySelector('[data-review-stream]').scrollTop = 0; });
                await ready(page, () => document.querySelector('[data-review-stream]').scrollTop > 80);
                stage = 'hover pause';
                const point = await page.eval(() => { const r = document.querySelector('[data-review-stream]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
                await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
                const hovered = await page.eval(() => ({ hover: document.querySelector('[data-review-stream]').matches(':hover'), capable: matchMedia('(hover: hover) and (pointer: fine)').matches }));
                assert.ok(hovered.hover && hovered.capable, JSON.stringify(hovered));
                await page.eval(() => { document.querySelector('[data-review-stream]').scrollTop = 0; });
                await sleep(3800);
                const hoverTop = await page.eval(() => document.querySelector('[data-review-stream]').scrollTop);
                assert.ok(hoverTop < 1, `Hover pause position: ${hoverTop}`);
                stage = 'keyboard pause';
                await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
                await page.eval(() => document.querySelector('[data-review-stream]').focus());
                await sleep(3800);
                assert.ok(await page.eval(() => document.querySelector('[data-review-stream]').scrollTop < 1));
                stage = 'offscreen pause';
                await page.eval(() => { document.activeElement.blur(); scrollTo({ top: 0, behavior: 'instant' }); });
                await sleep(3800);
                assert.ok(await page.eval(() => document.querySelector('[data-review-stream]').scrollTop < 1));
                stage = 'loop seam';
                await page.eval(() => {
                    const v = document.querySelector('[data-review-stream]'), track = v.querySelector('[data-review-track]');
                    v.scrollIntoView({ block: 'center', behavior: 'instant' });
                    v.scrollTop = track.querySelector('[data-review-copy]').offsetTop - track.querySelector('[data-review-card]').offsetTop - 5;
                });
                await sleep(200);
                await ready(page, () => document.querySelector('[data-review-stream]').scrollTop < 5);
            }
            if (loops && scenario.width === 390) {
                stage = 'native touch scroll';
                await page.eval(() => { document.querySelector('[data-review-stream]').scrollTop = 0; });
                const point = await page.eval(() => { const r = document.querySelector('[data-review-stream]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .7 }; });
                await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...point, id: 1 }] });
                for (let step = 1; step <= 8; step++) {
                    await page.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x, y: point.y - step * 15, id: 1 }] });
                    await sleep(20);
                }
                await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                await ready(page, () => document.querySelector('[data-review-stream]').scrollTop > 40);
            }
            stage = 'screenshot';
            if (loops) await page.eval(() => { const v = document.querySelector('[data-review-stream]'); document.activeElement.blur(); v.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch' })); v.scrollTop = 0; });
            assert.equal(page.consoleErrors.length, 0, JSON.stringify(page.consoleErrors));
            const name = `${scenario.width}${scenario.variant ? `-${scenario.variant}` : scenario.reducedMotion ? '-reduced' : scenario.noScript ? '-no-js' : ''}`;
            const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 88, captureBeyondViewport: true, clip: state.section });
            fs.writeFileSync(path.join(out, `${name}.jpg`), Buffer.from(data, 'base64'));
            results.push({ scenario, ...state });
            fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2));
            process.stdout.write(`PASS ${name}\n`);
        } catch (error) {
            throw new Error(`Review ${JSON.stringify(scenario)} at ${stage}: ${error.message}`, { cause: error });
        } finally {
            await page.close(); await browser.close(); browser = null;
        }
    }
} finally {
    await browser?.close();
}
