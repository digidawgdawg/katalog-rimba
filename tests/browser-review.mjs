import { mkdir, readFile, writeFile } from 'node:fs/promises';

const origin = process.env.RIMBA_REVIEW_ORIGIN ?? 'http://127.0.0.1:8000';
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)) {
    throw new Error('Browser review is restricted to the local Rimba server.');
}
const target = await fetch('http://127.0.0.1:9224/json/new?about:blank', { method: 'PUT' }).then(response => response.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.addEventListener('open', resolve); socket.addEventListener('error', reject); });
const pending = new Map();
const exceptions = [];
const resourceFailures = [];
const canceledRequests = [];
const resourceUrls = new Map();
let sequence = 0;
socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
        const { resolve, reject, timeout } = pending.get(message.id);
        clearTimeout(timeout);
        pending.delete(message.id);
        if (message.error) { reject(new Error(message.error.message)); } else { resolve(message.result); }
    }
    if (message.method === 'Runtime.exceptionThrown') { exceptions.push(message.params.exceptionDetails.text); }
    if (message.method === 'Network.requestWillBeSent') { resourceUrls.set(message.params.requestId, message.params.request.url); }
    if (message.method === 'Network.loadingFailed') { const failure = {url:resourceUrls.get(message.params.requestId),error:message.params.errorText}; if (message.params.canceled) { canceledRequests.push(failure); } else { resourceFailures.push(failure); } }
});
function call(method, params = {}) {
    return new Promise((resolve, reject) => {
        const id = ++sequence;
        const timeout = setTimeout(() => { pending.delete(id); reject(new Error(`${method} timed out`)); }, 15000);
        pending.set(id, { resolve, reject, timeout });
        socket.send(JSON.stringify({ id, method, params }));
    });
}
async function footerContrast() {
    const measured = await call('Runtime.evaluate', {
        expression:`(() => { const footer=document.querySelector('.site-footer'); const text=document.querySelector('.footer-content'); return footer && text ? [getComputedStyle(text).color, getComputedStyle(footer).backgroundColor] : null; })()`,
        returnByValue:true,
    });
    if (!measured.result.value) { return null; }
    const luminance = color => color.match(/[\d.]+/g).slice(0,3).map(Number).map(value => value/255).map(value => value <= .04045 ? value/12.92 : ((value+.055)/1.055)**2.4).reduce((sum,value,index) => sum+value*[.2126,.7152,.0722][index],0);
    const [first, second] = measured.result.value.map(luminance);
    return (Math.max(first,second)+.05)/(Math.min(first,second)+.05);
}
await call('Page.enable');
await call('Runtime.enable');
await call('Network.enable');
await call('Network.setExtraHTTPHeaders', { headers: { 'Accept-Language': 'id-ID,id;q=0.9' } });
await mkdir('storage/screenshots', { recursive: true });
const results = [];
const interactions = [];
const catalogChecks = [];
const offerChecks = [];
const motionChecks = [];
const menuChecks = [];
for (const [name, path, width, height = 900] of [
    ['home-desktop', '/?lang=id', 1440], ['home-mobile', '/', 390], ['home-small', '/', 320], ['home-tablet', '/', 768],
    ['catalog-desktop', '/katalog', 1440], ['catalog-mobile', '/katalog', 390], ['catalog-small', '/katalog', 320],
    ['login-mobile', '/login', 390], ['admin-login-desktop', '/admin/login', 1440],
    ['admin-login-mobile', '/admin/login', 390], ['preview-mobile', '/preview/senandung', 390],
    ['home-english-mobile', '/en', 390], ['home-landscape', '/', 844, 390],
]) {
    await call('Page.navigate', {url:'about:blank'});
    await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 768 });
    await call('Page.navigate', { url: origin + path });
    for (let attempt = 0; attempt < 25; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 200));
        const ready = await call('Runtime.evaluate', { expression: 'document.readyState === "complete" && location.href === ' + JSON.stringify(new URL(origin + path).href), returnByValue: true });
        if (ready.result.value === true) { break; }
    }
    await call('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => true)', awaitPromise: true, returnByValue: true });
    await call('Runtime.evaluate', {
        expression: `(async () => { for (let top = 0; top < document.documentElement.scrollHeight; top += 650) { scrollTo({top, behavior:'instant'}); await new Promise(resolve => setTimeout(resolve, 70)); } await Promise.all([...document.images].map(image => image.decode().catch(() => {}))); scrollTo({top:0, behavior:'instant'}); await new Promise(resolve => setTimeout(resolve, 550)); })()`,
        awaitPromise: true,
    });
    const measured = await call('Runtime.evaluate', {
        expression: `JSON.stringify({ title: document.title, overflow: document.documentElement.scrollWidth > innerWidth, width: innerWidth, contentWidth: document.documentElement.scrollWidth, heading: document.querySelector('h1')?.textContent, packageIndicator:document.querySelector('[data-package-position]')?.textContent ?? null, heroImageLoaded:!document.querySelector('.hero-photo img') || (document.querySelector('.hero-photo img').complete && document.querySelector('.hero-photo img').naturalWidth > 0), mazzardLoaded: [...document.fonts].some(face => face.family.replaceAll('"', '') === 'Mazzard' && face.status === 'loaded'), playfairLoaded: [...document.fonts].some(face => face.family.replaceAll('"', '') === 'Playfair Display SC' && face.status === 'loaded'), overflowingElements: [...document.querySelectorAll('body *')].filter(el => { const r = el.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).slice(0, 12).map(el => ({ tag: el.tagName, class: el.className })) })`,
        returnByValue: true,
    });
    results.push({ name, ...JSON.parse(measured.result.value), footerContrast:await footerContrast() });
    if (name.startsWith('catalog-')) {
        const check = await call('Runtime.evaluate', {
            expression:`(() => {
                const page = document.querySelector('[data-catalog-page]');
                const grid = page.querySelector('.theme-grid');
                const cards = [...grid.querySelectorAll('.theme-card')];
                const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
                const primary = cards.map(card => card.querySelector('.preview-link'));
                return JSON.stringify({
                    catalogClearTitle:page.querySelector('h1').textContent.trim() === 'Katalog Undangan',
                    catalogResponsiveColumns:columns === (innerWidth < 1024 ? 2 : 4),
                    catalogRealCovers:cards.length > 0 && cards.length <= 8 && cards.every(card => { const image = card.querySelector('.catalog-thumbnail'); return image?.complete && image.naturalWidth > 0; }),
                    catalogSquareCovers:cards.every(card => { const bounds = card.querySelector('.theme-card-cover').getBoundingClientRect(); return Math.abs(bounds.width - bounds.height) < 1; }),
                    catalogDescriptionsAbsent:cards.every(card => !card.querySelector('.theme-description')),
                    catalogConsistentPreview:cards.every((card,index) => { const cover = card.querySelector('.theme-card-cover'); return cover.href === primary[index].href && !cover.target && !primary[index].target; }),
                    catalogPreviewPrimary:primary.every(link => !['rgba(0, 0, 0, 0)', 'transparent'].includes(getComputedStyle(link).backgroundColor) && link.textContent.includes('Lihat Undangan')),
                    catalogChoiceSecondary:cards.every(card => { const link = card.querySelector('.choose-design'); return getComputedStyle(link).backgroundColor === 'rgba(0, 0, 0, 0)' && new URL(link.href).searchParams.get('tema') === card.id.replace('theme-',''); }),
                    catalogActionsReachable:cards.every(card => [...card.querySelectorAll('.theme-card-actions a')].every(link => { const bounds = link.getBoundingClientRect(); return bounds.height >= 44 && bounds.left >= 0 && bounds.right <= innerWidth; })),
                });
            })()`, returnByValue:true,
        });
        catalogChecks.push({name,width,...JSON.parse(check.result.value)});
    }
    if (name.startsWith('home-')) {
        const catalogCheck = await call('Runtime.evaluate', {
            expression:`(() => {
                const section = document.querySelector('#catalog');
                const heading = section.querySelector('h2');
                const description = section.querySelector('.catalog-introduction > p');
                const action = section.querySelector('.catalog-action');
                const headingBounds = heading.getBoundingClientRect();
                const actionBounds = action.getBoundingClientRect();
                const descriptionBounds = description.getBoundingClientRect();
                const viewport = document.documentElement.clientWidth;
                const inside = bounds => bounds.left >= 0 && bounds.right <= viewport;
                return JSON.stringify({
                    catalogIntroOnly:section.querySelectorAll('a').length === 1 && !section.querySelector('.theme-card, .theme-grid, img, [data-home-grid]'),
                    catalogDestination:new URL(action.href).pathname === '/katalog',
                    catalogHeadingCentered:Math.abs((headingBounds.left + headingBounds.right)/2 - viewport/2) < 1,
                    catalogTitleFits:Math.round(headingBounds.height/parseFloat(getComputedStyle(heading).lineHeight)) <= 2,
                    catalogTextReadable:parseFloat(getComputedStyle(description).fontSize) >= 16,
                    catalogActionTouchable:actionBounds.height >= 44 && actionBounds.width >= 44,
                    catalogContained:inside(headingBounds) && inside(descriptionBounds) && inside(actionBounds),
                    catalogComposition:innerWidth < 768 ? actionBounds.top >= descriptionBounds.bottom : actionBounds.left >= descriptionBounds.right,
                });
            })()`, returnByValue:true,
        });
        catalogChecks.push({name, width, ...JSON.parse(catalogCheck.result.value)});
        const offerCheck = await call('Runtime.evaluate', {
            expression:`(() => {
                const process = document.querySelector('#process .process-grid');
                const steps = [...process.children];
                const cards = [...document.querySelectorAll('#package .package-card')];
                const rows = cards.map(card => [...card.querySelectorAll('.package-facts > div')]);
                const labels = rows.map(items => items.map(item => item.querySelector('dt').textContent));
                const buttons = cards.map(card => card.querySelector('.package-offer-actions > a'));
                const aligned = elements => elements.every(element => Math.abs(element.getBoundingClientRect().top - elements[0].getBoundingClientRect().top) < 1);
                const common = document.querySelector('#package .package-common');
                const readable = element => {
                    const style = getComputedStyle(element);
                    return style.display !== 'none' && style.visibility === 'visible' && element.getBoundingClientRect().height > 0;
                };
                return JSON.stringify({
                    processOrdered:process.tagName === 'OL' && steps.length === 3 && steps.every(item => item.tagName === 'LI'),
                    processSimpleNumbers:getComputedStyle(process).listStyleType === 'decimal' && !process.querySelector('.step-number'),
                    packageComparable:rows.every(items => items.length === 2) && labels.every(items => JSON.stringify(items) === JSON.stringify(labels[0])),
                    packageAdvantagesVisible:cards.every(card => { const items = [...card.querySelectorAll('.package-advantages li, .package-included-note')]; return items.length > 0 && items.every(readable); }),
                    packageSharedFeaturesVisible:!!common && readable(common) && [...common.querySelectorAll('li')].every(readable),
                    packageNoDisclosure:!document.querySelector('#package details, #package summary'),
                    packageBenefitsUntruncated:cards.every(card => [...card.querySelectorAll('.package-advantages, .package-advantages ul, .package-advantages li')].every(element => { const style = getComputedStyle(element); return style.maxHeight === 'none' && !['hidden','clip','scroll','auto'].includes(style.overflowY) && (!style.webkitLineClamp || style.webkitLineClamp === 'none'); })),
                    packageSummaryPositive:cards.every(card => !/Tidak termasuk|Not included/.test(card.querySelector('.package-facts').textContent + card.querySelector('.package-advantages').textContent)),
                    packageRowsAligned:innerWidth < 768 || rows[0].every((_, index) => aligned(rows.map(items => items[index]))),
                    packageActionAfterBenefits:cards.every((card,index) => buttons[index].getBoundingClientRect().top >= card.querySelector('.package-advantages').getBoundingClientRect().bottom),
                });
            })()`, returnByValue:true,
        });
        offerChecks.push({name, width, ...JSON.parse(offerCheck.result.value)});
    }
    if (name === 'home-desktop' || name === 'home-mobile') {
        const scrollToOffer = async () => {
            await call('Runtime.evaluate', {expression:"document.querySelector('#package .package-card').scrollIntoView({block:'center',behavior:'instant'})"});
            const deadline = Date.now() + 1200;
            let state;
            do {
                await new Promise(resolve => setTimeout(resolve, 50));
                state = await readMotion();
            } while ((!state.running || state.start === null) && Date.now() < deadline);
            return state;
        };
        const readMotion = async () => {
            const state = await call('Runtime.evaluate', {
                expression:`(() => {
                    const card = document.querySelector('#package .package-card');
                    const style = getComputedStyle(card);
                    const animation = card.getAnimations().find(item => item.animationName === 'rimba-section-pop');
                    return {running:animation?.playState === 'running', start:animation?.startTime ?? null, duration:animation?.effect.getTiming().duration ?? null, visible:style.visibility === 'visible' && Number(style.opacity) > 0, still:card.getAnimations().length === 0 && style.transform === 'none' && Number(style.opacity) === 1};
                })()`, returnByValue:true,
            });
            return state.result.value;
        };
        const first = await scrollToOffer();
        await new Promise(resolve => setTimeout(resolve, 800));
        await call('Runtime.evaluate', {expression:"scrollTo({top:0,behavior:'instant'})"});
        await new Promise(resolve => setTimeout(resolve, 150));
        const replay = await scrollToOffer();
        await call('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion',value:'reduce'}]});
        await new Promise(resolve => setTimeout(resolve, 120));
        const reduced = await readMotion();
        await call('Emulation.setEmulatedMedia', {features:[]});
        await call('Runtime.evaluate', {expression:"scrollTo({top:0,behavior:'instant'})"});
        await new Promise(resolve => setTimeout(resolve, 900));
        motionChecks.push({width, entranceRuns:first.running && first.duration === 850, contentVisible:first.visible && replay.visible && reduced.visible, entranceReplays:replay.running && replay.start > first.start, reducedMotionStopsEntrance:reduced.still});
    }
    const shot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    await writeFile(`storage/screenshots/${name}.png`, Buffer.from(shot.data, 'base64'));
    const menuCheck = await call('Runtime.evaluate', {
        expression:`(async () => {
            const toggle = document.querySelector('[data-menu-toggle]');
            if (!toggle || getComputedStyle(toggle).display === 'none') { return null; }
            const nav = document.getElementById(toggle.getAttribute('aria-controls'));
            toggle.click();
            await Promise.all(nav.getAnimations().map(animation => animation.finished.catch(() => {})));
            const bounds = nav.getBoundingClientRect();
            const control = toggle.getBoundingClientRect();
            const header = toggle.closest('.site-header');
            const links = [...nav.querySelectorAll('a')];
            const checks = {
                menuCompact:bounds.height < innerHeight * .65 && bounds.bottom < innerHeight - 40,
                menuBelowHeader:Math.abs(bounds.top - header.getBoundingClientRect().bottom) < 1,
                menuLinksVisible:links.length === 4 && links.every(link => { const r = link.getBoundingClientRect(); return r.left >= 0 && r.right <= document.documentElement.clientWidth && r.top >= bounds.top && r.bottom <= Math.min(bounds.bottom,innerHeight) && document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('a') === link; }),
                menuCloseReachable:document.elementFromPoint(control.left+control.width/2,control.top+control.height/2)?.closest('button') === toggle,
                menuCloseIcon:toggle.querySelectorAll('svg path').length === 2 && [...toggle.querySelectorAll('svg path')].every(path => getComputedStyle(path).transform !== 'none'),
                menuScrollUnlocked:getComputedStyle(document.body).overflow !== 'hidden',
                menuHeaderReadable:getComputedStyle(header).backgroundColor === 'rgb(255, 255, 255)' && getComputedStyle(toggle).color === 'rgb(52, 103, 57)',
            };
            return JSON.stringify(checks);
        })()`, awaitPromise:true, returnByValue:true,
    });
    if (menuCheck.result.value) {
        const openMenu = await call('Page.captureScreenshot', {format:'png'});
        await writeFile(`storage/screenshots/menu-${name}.png`,Buffer.from(openMenu.data,'base64'));
        const dismissal = await call('Runtime.evaluate', {
            expression:`(async () => {
                const toggle = document.querySelector('[data-menu-toggle]');
                const closed = () => toggle.getAttribute('aria-expanded') === 'false' && !document.body.classList.contains('menu-open');
                document.querySelector('main').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
                const outsideCloses = closed();
                toggle.click();
                document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
                const escapeCloses = closed() && document.activeElement === toggle;
                toggle.click(); toggle.click();
                const toggleCloses = closed();
                toggle.blur();
                return JSON.stringify({outsideCloses,escapeCloses,toggleCloses});
            })()`, awaitPromise:true, returnByValue:true,
        });
        menuChecks.push({name,width,height,...JSON.parse(menuCheck.result.value),...JSON.parse(dismissal.result.value)});
    }
    if (name === 'home-mobile' || name === 'home-english-mobile') {
        const carouselCheck = await call('Runtime.evaluate', {
            expression: `(async () => {
                const grid = document.querySelector('#package .package-grid');
                const cards = [...grid.querySelectorAll('.package-card')];
                const rects = cards.map(card => card.getBoundingClientRect());
                const packagesWithinViewport = rects.every(rect => rect.left >= 0 && rect.right <= innerWidth && rect.height > 0);
                const packagesStacked = rects.every((rect, index) => index === 0 || rect.top >= rects[index - 1].bottom);
                const noPackageCarousel = grid.scrollWidth === grid.clientWidth && !document.querySelector('[data-package-next]');
                const checkoutLinks = cards.map(card => new URL(card.querySelector('.package-offer-actions > a').href));
                const correctCheckoutLinks = checkoutLinks.every(link => link.pathname === '/checkout') && new Set(checkoutLinks.map(link => link.searchParams.get('paket'))).size === 3;
                const benefitsOpen = !grid.querySelector('details, summary') && cards.every(card => card.querySelector('.package-advantages li, .package-included-note'));
                const toggle = document.querySelector('[data-menu-toggle]'); toggle.click();
                const menuOpened = toggle.getAttribute('aria-expanded') === 'true';
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
                const faq = document.querySelector('[data-faq-toggle]'); faq.click();
                await new Promise(resolve => setTimeout(resolve, 300));
                const faqOpened = faq.getAttribute('aria-expanded') === 'true' && !document.getElementById(faq.getAttribute('aria-controls')).hidden;
                faq.click();
                const catalogIntroOnly = !document.querySelector('[data-home-grid]') && !!document.querySelector('#catalog a[href$="/katalog"]');
                const review = document.querySelector('[data-review-carousel]');
                const reviewFrameAligned = !review || (() => {
                    const stage = review.querySelector('.review-stage');
                    const card = review.querySelector('[data-review-card].is-active');
                    const bounds = stage.getBoundingClientRect();
                    const padding = parseFloat(getComputedStyle(stage).paddingLeft);
                    const content = card.getBoundingClientRect();
                    return Math.abs(content.left - bounds.left - padding) < 1 && Math.abs(content.right - bounds.right + padding) < 1;
                })();
                let reviewControlsWorked = true;
                if (review && review.querySelectorAll('[data-review-card]').length > 1) {
                    const active = () => review.querySelector('[data-review-card].is-active');
                    const first = active();
                    review.dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowRight', bubbles:true}));
                    const advanced = active();
                    review.dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowLeft', bubbles:true}));
                    reviewControlsWorked = first !== advanced && active() === first && !review.querySelector('button, [data-review-position]');
                }
                grid.scrollIntoView({ block: 'start', behavior: 'instant' });
                return JSON.stringify({ packagesWithinViewport, packagesStacked, noPackageCarousel, correctCheckoutLinks, catalogIntroOnly, reviewFrameAligned, reviewControlsWorked, faqOpened, packageCount: cards.length, benefitsOpen, menuOpened, menuClosed: toggle.getAttribute('aria-expanded') === 'false' });
            })()`,
            awaitPromise: true,
            returnByValue: true,
        });
        interactions.push(JSON.parse(carouselCheck.result.value));
        const carouselScreenshot = await call('Page.captureScreenshot', { format: 'png' });
        await writeFile('storage/screenshots/packages-mobile.png', Buffer.from(carouselScreenshot.data, 'base64'));
    }
}
const customerInteractions = [];
if (process.env.RIMBA_VISUAL_FIXTURES === '1') {
    for (const fixture of ['checkout', 'checkout-errors', 'dashboard', 'dashboard-empty', 'home-reviews']) {
        const html = (await readFile(`storage/screenshots/${fixture}-fixture.html`, 'utf8')).replaceAll('http://localhost:8000', origin);
        for (const width of [1440, 390, 320]) {
            await call('Page.navigate', {url:origin + '/robots.txt'});
            await new Promise(resolve => setTimeout(resolve, 250));
            await call('Emulation.setDeviceMetricsOverride', {width, height:900, deviceScaleFactor:1, mobile:width < 768});
            const {frameTree} = await call('Page.getFrameTree');
            await call('Page.setDocumentContent', {frameId:frameTree.frame.id, html});
            await new Promise(resolve => setTimeout(resolve, 450));
            await call('Runtime.evaluate', {expression:'document.fonts.ready.then(() => true)', awaitPromise:true});
            await call('Runtime.evaluate', {expression:'Promise.all([...document.images].filter(img => img.loading !== "lazy").map(img => img.decode().catch(() => {})))', awaitPromise:true});
            const measured = await call('Runtime.evaluate', {
                expression:`JSON.stringify({title:document.title, heading:document.querySelector('h1')?.textContent,packageIndicator:document.querySelector('[data-package-position]')?.textContent ?? null,heroImageLoaded:!document.querySelector('.hero-photo img') || (document.querySelector('.hero-photo img').complete && document.querySelector('.hero-photo img').naturalWidth > 0), overflow:document.documentElement.scrollWidth > innerWidth, mazzardLoaded:[...document.fonts].some(face => face.family.replaceAll('"','') === 'Mazzard' && face.status === 'loaded'), playfairLoaded:[...document.fonts].some(face => face.family.replaceAll('"','') === 'Playfair Display SC' && face.status === 'loaded')})`,
                returnByValue:true,
            });
            results.push({name:fixture + '-' + width, source:'isolated HTTP test fixture', ...JSON.parse(measured.result.value), footerContrast:await footerContrast()});
            const shot = await call('Page.captureScreenshot', {format:'png', captureBeyondViewport:true});
            await writeFile(`storage/screenshots/${fixture}-${width}.png`, Buffer.from(shot.data, 'base64'));
            if (fixture === 'home-reviews') {
                await call('Runtime.evaluate', {expression:"document.querySelector('#review').scrollIntoView({block:'center',behavior:'instant'})"});
                await new Promise(resolve => setTimeout(resolve, 600));
                const reviewLayout = await call('Runtime.evaluate', {
                    expression:`(() => {
                        const section = document.querySelector('#review');
                        const stage = section.querySelector('.review-stage');
                        const card = section.querySelector('[data-review-card].is-active');
                        const quote = card.querySelector('blockquote');
                        const caption = card.querySelector('figcaption');
                        const rect = stage.getBoundingClientRect();
                        const withinStage = element => { const bounds = element.getBoundingClientRect(); return bounds.left >= rect.left && bounds.right <= rect.right && bounds.top >= rect.top && bounds.bottom <= rect.bottom; };
                        const luminance = color => color.match(/[\\d.]+/g).slice(0,3).map(Number).map(value => value/255).map(value => value <= .04045 ? value/12.92 : ((value+.055)/1.055)**2.4).reduce((sum,value,index) => sum+value*[.2126,.7152,.0722][index],0);
                        const contrast = (a,b) => { const x = luminance(a), y = luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
                        const background = getComputedStyle(stage).backgroundColor;
                        const rating = card.querySelector('.review-stars > span');
                        const cards = [...section.querySelectorAll('[data-review-card]')];
                        const quoteRect = quote.getBoundingClientRect(), captionRect = caption.getBoundingClientRect();
                        return JSON.stringify({
                            reviewContained:withinStage(quote) && withinStage(caption),
                            reviewComposition:innerWidth < 768 ? captionRect.top >= quoteRect.bottom : captionRect.right <= quoteRect.left,
                            reviewPalette:background === 'rgb(35, 71, 43)' && getComputedStyle(document.body).backgroundColor === 'rgb(250, 249, 246)',
                            reviewTextContrast:contrast(getComputedStyle(quote).color, background) >= 4.5,
                            reviewRatingContrast:!rating || contrast(getComputedStyle(rating).color, background) >= 3,
                            reviewNavigationRemoved:!section.querySelector('button, [data-review-position], [data-review-controls]'),
                            reviewStarsOnly:cards.filter(item => item.querySelector('.review-stars')).every(item => /^[★☆]+$/.test(item.querySelector('.review-stars').textContent.trim())),
                            reviewRatingsTruthful:cards[0].querySelector('.review-stars').getAttribute('aria-label').includes('5') && cards[1].querySelector('.review-stars').getAttribute('aria-label').includes('4') && !cards[2].querySelector('.review-stars'),
                            reviewInactiveHidden:cards.filter(item => item !== card).every(item => item.inert && item.getAttribute('aria-hidden') === 'true' && getComputedStyle(item).visibility === 'hidden'),
                        });
                    })()`, returnByValue:true,
                });
                customerInteractions.push({width, ...JSON.parse(reviewLayout.result.value)});
                const reviewShot = await call('Page.captureScreenshot', {format:'png'});
                await writeFile('storage/screenshots/reviews-' + width + '.png', Buffer.from(reviewShot.data,'base64'));
                if (width === 390) {
                    const pointer = await call('Runtime.evaluate', {expression:"(()=>{const r=document.querySelector('.review-stage').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()",returnByValue:true});
                    await call('Input.dispatchMouseEvent', {type:'mouseMoved', ...pointer.result.value});
                    await call('Input.dispatchMouseEvent', {type:'mousePressed',button:'left',clickCount:1,...pointer.result.value});
                    await call('Input.dispatchMouseEvent', {type:'mouseReleased',button:'left',clickCount:1,...pointer.result.value});
                    const readReview = async () => {
                        const state = await call('Runtime.evaluate', {expression:"(()=>{const cards=[...document.querySelectorAll('[data-review-card]')];return {index:cards.findIndex(card=>card.classList.contains('is-active')),count:cards.length}})()",returnByValue:true});
                        return state.result.value;
                    };
                    const initial = await readReview();
                    let previous = initial.index;
                    let loopsInOrder = true;
                    for (let step = 1; step <= initial.count + 1; step++) {
                        const deadline = Date.now() + 6000;
                        let current = previous;
                        while (Date.now() < deadline && current === previous) {
                            await new Promise(resolve => setTimeout(resolve, 100));
                            current = (await readReview()).index;
                        }
                        loopsInOrder &&= current === (initial.index + step) % initial.count;
                        previous = current;
                    }
                    const advanced = await readReview();
                    await call('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion',value:'reduce'}]});
                    await new Promise(resolve => setTimeout(resolve, 3900));
                    const reduced = await readReview();
                    customerInteractions.push({reviewAutoplay:initial.index !== advanced.index, reviewLoopsInOrder:loopsInOrder, reviewLoopsWithPointerInside:loopsInOrder, reducedMotionStopsRotation:advanced.index === reduced.index});
                    await call('Emulation.setEmulatedMedia', {features:[]});
                }
            }
            if (fixture === 'checkout') {
                const check = await call('Runtime.evaluate', {
                    expression:`(() => {
                        const plan = document.querySelector('[data-plan-select]');
                        plan.selectedIndex = plan.options.length - 1; plan.dispatchEvent(new Event('change'));
                        const summaryUpdated = document.querySelector('[data-summary-plan]').textContent === 'Warisan' && document.querySelector('[data-summary-photos]').textContent.includes('Tanpa batas');
                        const theme = document.querySelector('[data-theme-select]');
                        theme.selectedIndex = 0; theme.dispatchEvent(new Event('change'));
                        const themeUpdated = document.querySelector('[data-summary-theme]').textContent === theme.selectedOptions[0].dataset.name;
                        const unknown = document.querySelector('[data-undetermined]'); unknown.click();
                        const dateDisabled = document.querySelector('[data-event-date]').disabled;
                        const form = document.querySelector('[data-submit-once]');
                        form.dispatchEvent(new Event('submit', {bubbles:true, cancelable:true}));
                        const pending = form.querySelector('[type="submit"]').disabled && form.getAttribute('aria-busy') === 'true';
                        const duplicate = new Event('submit', {bubbles:true, cancelable:true}); form.dispatchEvent(duplicate);
                        const duplicateBlocked = duplicate.defaultPrevented;
                        window.dispatchEvent(new PageTransitionEvent('pageshow', {persisted:true}));
                        const restored = !form.querySelector('[type="submit"]').disabled && !form.hasAttribute('aria-busy');
                        const summary = document.querySelector('.order-summary').getBoundingClientRect();
                        const fields = document.querySelector('.form-panel').getBoundingClientRect();
                        const mobileSummaryFirst = innerWidth >= 768 || summary.top < fields.top;
                        return JSON.stringify({summaryUpdated, themeUpdated, dateDisabled, pending, duplicateBlocked, restored, mobileSummaryFirst});
                    })()`, returnByValue:true,
                });
                customerInteractions.push({width, ...JSON.parse(check.result.value)});
            }
        }
    }
}
const report = { results, interactions, catalogChecks, offerChecks, motionChecks, menuChecks, customerInteractions, exceptions, resourceFailures, canceledRequests };
await writeFile('storage/screenshots/browser-results.json', JSON.stringify(report, null, 2));
socket.close();
await fetch(`http://127.0.0.1:9224/json/close/${target.id}`);
console.log(JSON.stringify(report, null, 2));
if (exceptions.length || resourceFailures.length || results.some(result => result.overflow || !result.heading || !result.mazzardLoaded || !result.playfairLoaded) || interactions.some(result => !result.packagesWithinViewport || !result.packagesStacked || !result.noPackageCarousel || !result.correctCheckoutLinks || !result.catalogIntroOnly || !result.reviewFrameAligned || !result.reviewControlsWorked || !result.faqOpened || result.packageCount !== 3 || !result.benefitsOpen || !result.menuOpened || !result.menuClosed)) { process.exitCode = 1; }
if (customerInteractions.some(result => Object.entries(result).some(([key, value]) => key !== 'width' && value !== true))) { process.exitCode = 1; }
if (catalogChecks.some(result => Object.entries(result).some(([key, value]) => !['name', 'width'].includes(key) && value !== true))) { process.exitCode = 1; }
if (offerChecks.some(result => Object.entries(result).some(([key, value]) => !['name', 'width'].includes(key) && value !== true))) { process.exitCode = 1; }
if (motionChecks.some(result => Object.entries(result).some(([key, value]) => key !== 'width' && value !== true))) { process.exitCode = 1; }
if (menuChecks.some(result => Object.entries(result).some(([key, value]) => !['name','width','height'].includes(key) && value !== true))) { process.exitCode = 1; }
if (results.some(result => result.footerContrast !== null && result.footerContrast < 4.5)) { process.exitCode = 1; }

if (results.some(result => result.heroImageLoaded !== true)) { process.exitCode = 1; }

if (results.some(result => result.packageIndicator !== null && !/^\d+ \/ \d+$/.test(result.packageIndicator))) { process.exitCode = 1; }
