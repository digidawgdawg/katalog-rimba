document.querySelectorAll('[data-dismiss-notification]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => button.closest('[data-notification]')?.remove());
});
document.querySelectorAll('[data-notification][data-auto-dismiss]').forEach(notification => {
    if (Number(notification.dataset.autoDismiss) === 5000) {
        window.setTimeout(() => notification.remove(), 5000);
    }
});

const toggle = document.querySelector('[data-menu-toggle]');
const siteUiSurface = document.querySelector('.photo-hero') ?? document.querySelector('[data-catalog-page]');
const siteUiTokens = siteUiSurface ? window.getComputedStyle?.(document.documentElement) : null;
const uiDuration = name => Number.parseFloat(siteUiTokens?.getPropertyValue(name) || '') || 0;
const uiMotion = {
    menu: uiDuration('--rimba-ui-menu'),
    fade: uiDuration('--rimba-ui-fade'),
    disclosure: uiDuration('--rimba-ui-disclosure'),
    soft: siteUiTokens?.getPropertyValue('--rimba-ui-ease-soft').trim() || 'linear',
};
const uiReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
if (siteUiSurface && uiMotion.menu) {
    let pressedControl;
    const releasePress = () => { pressedControl?.node.removeAttribute('data-ui-pressed'); pressedControl = null; };
    document.querySelectorAll('.photo-hero .button, #package .button, #catalog .button, .catalog-page .filter, .catalog-page .preview-link, .catalog-page .theme-card-cover, .package-navigation button, .minimal-header .menu-toggle, .minimal-header .nav-account').forEach(node => {
        node.addEventListener('pointerdown', event => {
            if (!event.isPrimary || event.button !== 0 || node.matches(':disabled, [aria-disabled="true"]')) { return; }
            releasePress();
            pressedControl = {node, pointerId:event.pointerId, x:event.clientX, y:event.clientY};
            node.setAttribute('data-ui-pressed', '');
        }, {passive:true});
        node.addEventListener('pointerleave', event => { if (event.pointerType !== 'touch' && pressedControl?.node === node) { releasePress(); } });
        node.addEventListener('keydown', event => {
            if (!['Enter', ' '].includes(event.key) || event.repeat || node.matches(':disabled, [aria-disabled="true"]')) { return; }
            releasePress();
            pressedControl = {node, key:event.key};
            node.setAttribute('data-ui-pressed', '');
        });
        node.addEventListener('blur', () => { if (pressedControl?.node === node) { releasePress(); } });
    });
    document.addEventListener('pointermove', event => {
        if (pressedControl?.pointerId === event.pointerId && Math.hypot(event.clientX - pressedControl.x, event.clientY - pressedControl.y) > 10) { releasePress(); }
    }, {passive:true});
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => document.addEventListener(type, event => { if (pressedControl?.pointerId === event.pointerId) { releasePress(); } }, {passive:true}));
    document.addEventListener('keyup', event => { if (pressedControl?.key === event.key) { releasePress(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { releasePress(); } });
    window.addEventListener('blur', releasePress);
    window.addEventListener('pagehide', releasePress);
}
let menuAnimation;
let menuContentAnimations = [];
const setMenu = (opening, immediate = false) => {
    if (!toggle) { return; }
    const menu = document.getElementById('main-nav');
    if (!menu) { return; }
    const wasVisible = menu.classList.contains('is-open');
    const previous = wasVisible && uiMotion.menu ? window.getComputedStyle(menu) : null;
    const from = previous ? {opacity:previous.opacity, transform:previous.transform} : {opacity:0, transform:uiReducedMotion.matches ? 'none' : 'scale(.9)'};
    const links = [...menu.querySelectorAll('a')];
    const linkOpacity = links.map(link => wasVisible && uiMotion.menu ? window.getComputedStyle(link).opacity : 0);
    menuAnimation?.cancel();
    menuContentAnimations.forEach(animation => animation.cancel());
    menuContentAnimations = [];
    menuAnimation = null;
    toggle.setAttribute('aria-expanded', String(opening));
    const settle = () => {
        menu.classList.toggle('is-open', opening);
        document.body.classList.toggle('menu-open', opening);
        menu.inert = false;
    };
    if (immediate || !uiMotion.menu || !menu.animate || window.matchMedia('(min-width: 1024px)').matches || (!opening && !wasVisible)) { settle(); return; }
    menu.classList.add('is-open');
    document.body.classList.add('menu-open');
    menu.inert = !opening;
    const trigger = toggle.getBoundingClientRect();
    menu.style.transformOrigin = `${trigger.left + trigger.width / 2 - menu.getBoundingClientRect().left}px 0px`;
    const timing = {duration:uiReducedMotion.matches ? uiMotion.fade : uiMotion.menu, easing:uiMotion.soft, fill:'both'};
    const startTime = document.timeline?.currentTime;
    const to = {opacity:opening ? 1 : 0, transform:opening || uiReducedMotion.matches ? 'none' : 'scale(.9)'};
    const animation = menu.animate([from, {opacity:opening ? 1 : from.opacity, offset:.5}, to], timing);
    if (Number.isFinite(startTime)) { animation.startTime = startTime; }
    menuContentAnimations = links.map((link, index) => {
        const content = link.animate([{opacity:linkOpacity[index]}, {opacity:opening ? linkOpacity[index] : 0, offset:.5}, {opacity:opening ? 1 : 0}], timing);
        if (Number.isFinite(startTime)) { content.startTime = startTime; }
        content.finished.catch(() => {});
        return content;
    });
    menuAnimation = animation;
    animation.finished.then(() => {
        if (menuAnimation !== animation) { return; }
        menuAnimation = null;
        settle();
        animation.cancel();
        menuContentAnimations.forEach(content => content.cancel());
        menuContentAnimations = [];
    }).catch(() => {});
};
const closeMenu = () => setMenu(false);
toggle?.addEventListener('click', () => {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
});
document.querySelectorAll('#main-nav a').forEach(link => link.addEventListener('click', () => {
    closeMenu();
}));
document.addEventListener('keydown', event => {
    if (toggle?.getAttribute('aria-expanded') !== 'true') { return; }
    if (event.key === 'Escape') { closeMenu(); toggle.focus(); }
});
document.addEventListener('pointerdown', event => {
    if (toggle?.getAttribute('aria-expanded') === 'true' && !toggle.closest('.site-header').contains(event.target)) { closeMenu(); }
});
document.addEventListener('focusin', event => {
    if (toggle?.getAttribute('aria-expanded') !== 'true') { return; }
    if (!toggle.closest('.site-header').contains(event.target)) { closeMenu(); }
    else if (document.getElementById('main-nav')?.contains(event.target)) { setMenu(true, true); }
});
window.matchMedia('(min-width: 1024px)').addEventListener('change', () => setMenu(false, true));
uiReducedMotion.addEventListener('change', () => setMenu(toggle?.getAttribute('aria-expanded') === 'true', true));
window.addEventListener('pageshow', event => { if (event.persisted) { setMenu(false, true); } });
const catalogPage = document.querySelector('[data-catalog-page]');
document.querySelectorAll('[data-content-repeat]').forEach(editor => {
    const items = editor.querySelector('[data-content-items]');
    const add = editor.querySelector('[data-content-add]');
    const template = editor.querySelector('[data-content-template]');
    const empty = editor.querySelector('[data-content-empty]');
    const minimum = Number(editor.dataset.min) || 0;
    const maximum = Number(editor.dataset.max) || 10;
    const updateItems = () => {
        const rows = [...items.children];
        rows.forEach((row, index) => {
            row.querySelectorAll('[name],[id],[for],[aria-describedby]').forEach(field => {
                for (const attribute of ['name', 'id', 'for', 'aria-describedby']) {
                    const value = field.getAttribute(attribute);
                    if (value === null) { continue; }
                    field.setAttribute(attribute, value
                        .replace(/content\[(faq|reviews)\]\[(?:\d+|__INDEX__)\]/g, 'content[$1][' + index + ']')
                        .replace(/content-(faq|reviews)-(?:\d+|__INDEX__)-/g, 'content-$1-' + index + '-'));
                }
            });
            const remove = row.querySelector('[data-content-remove]');
            remove.hidden = false;
            remove.disabled = rows.length <= minimum;
        });
        add.hidden = false;
        add.disabled = rows.length >= maximum;
        empty.hidden = rows.length > 0;
    };
    add.addEventListener('click', () => {
        if (items.children.length >= maximum) { return; }
        const row = template.content.firstElementChild.cloneNode(true);
        items.append(row);
        updateItems();
        row.open = true;
        row.querySelector('input,textarea,select')?.focus();
    });
    editor.addEventListener('click', event => {
        const remove = event.target.closest('[data-content-remove]');
        if (!remove || items.children.length <= minimum) { return; }
        const row = remove.closest('[data-content-item]');
        if (!row || row.parentElement !== items) { return; }
        event.preventDefault();
        const next = row.nextElementSibling ?? row.previousElementSibling;
        row.remove();
        updateItems();
        if (next) { next.querySelector('summary')?.focus(); } else { add.focus(); }
    });
    editor.addEventListener('input', event => {
        const titleField = editor.dataset.group === 'faq' ? 'question' : 'name';
        if (!event.target.name?.endsWith('[' + titleField + ']')) { return; }
        const row = event.target.closest('[data-content-item]');
        if (row) { row.querySelector('[data-content-item-title]').textContent = event.target.value.trim().slice(0,80) || editor.dataset.emptyTitle; }
    });
    updateItems();
});
const adminShell = document.querySelector('[data-admin-shell]');
if (adminShell) {
    const menu = adminShell.querySelector('[data-admin-menu-toggle]');
    const navigation = adminShell.querySelector('[data-admin-navigation]');
    const desktop = window.matchMedia('(min-width: 1024px)');
    const showAdminMenu = expanded => {
        navigation.hidden = !expanded;
        menu.setAttribute('aria-expanded', String(expanded));
        menu.querySelector('span').textContent = expanded ? '−' : '+';
    };
    const configureAdminMenu = () => {
        menu.hidden = desktop.matches;
        showAdminMenu(desktop.matches);
    };
    menu.addEventListener('click', () => showAdminMenu(menu.getAttribute('aria-expanded') !== 'true'));
    adminShell.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !desktop.matches && !navigation.hidden) { showAdminMenu(false); menu.focus(); }
    });
    desktop.addEventListener('change', configureAdminMenu);
    window.addEventListener('pageshow', configureAdminMenu);
    configureAdminMenu();
}
document.querySelector('[data-admin-content-form]')?.addEventListener('invalid', event => {
    let section = event.target.closest('details');
    while (section) { section.removeAttribute('name'); section.open = true; section = section.parentElement?.closest('details'); }
}, true);
if (catalogPage) {
    const storageKey = 'rimba.catalog-return';
    const parameters = new URLSearchParams(location.search);
    const canonicalQuery = new URLSearchParams();
    if (parameters.get('kategori') && parameters.get('kategori') !== 'Semua') { canonicalQuery.set('kategori', parameters.get('kategori')); }
    if (Number(parameters.get('page')) > 1) { canonicalQuery.set('page', String(Number(parameters.get('page')))); }
    const catalogUrl = location.pathname + (canonicalQuery.size ? '?' + canonicalQuery : '');
    catalogPage.querySelectorAll('[data-catalog-preview]').forEach(link => link.addEventListener('click', event => {
        if ((link.target && link.target !== '_self') || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) { return; }
        try {
            sessionStorage.setItem(storageKey, JSON.stringify({url:catalogUrl, top:window.scrollY, focusId:link.id, themeId:link.closest('.theme-card').id, savedAt:Date.now()}));
        } catch { /* The return link still anchors to the selected design without browser storage. */ }
    }));
    const restoreCatalogPosition = () => {
        const backNavigation = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
        if (!location.hash.startsWith('#theme-') && !backNavigation) { return; }
        try {
            const saved = JSON.parse(sessionStorage.getItem(storageKey));
            if (!saved || saved.url !== catalogUrl || !Number.isFinite(saved.top) || saved.top < 0 || !Number.isFinite(saved.savedAt) || Date.now() - saved.savedAt > 30 * 60 * 1000) { return; }
            if (location.hash && location.hash !== '#' + saved.themeId) { return; }
            Promise.resolve(document.fonts?.ready).then(() => requestAnimationFrame(() => {
                document.getElementById(saved.focusId)?.focus({preventScroll:true});
                window.scrollTo({top:saved.top, behavior:'instant'});
            }));
        } catch { /* Native history and the selected design anchor remain available. */ }
    };
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motionItems = [...catalogPage.querySelectorAll(document.documentElement.dataset.textMorphSite === undefined ? '.page-heading h1, .page-heading > p, .filters, .theme-card, .catalog-pagination' : '.theme-card')];
    const enteredItems = new WeakSet();
    const motionClasses = ['catalog-intro-entered', 'catalog-filters-entered', 'catalog-card-entered'];
    let returningToCatalog = location.hash.startsWith('#theme-') || performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
    let motionBypassed = false;
    let catalogObserver;
    const stopCatalogMotion = () => {
        catalogObserver?.disconnect();
        motionItems.forEach(item => item.classList.remove(...motionClasses));
    };
    const configureCatalogMotion = () => {
        stopCatalogMotion();
        if (motionPreference.matches || returningToCatalog || motionBypassed || !('IntersectionObserver' in window)) { return; }
        catalogObserver = new IntersectionObserver(entries => {
            if (motionPreference.matches || returningToCatalog || motionBypassed) { return; }
            let cardPosition = 0;
            entries.forEach(entry => {
                if (!entry.isIntersecting || entry.intersectionRatio < .08 || enteredItems.has(entry.target)) { return; }
                const item = entry.target;
                const isCard = item.matches('.theme-card');
                const delay = isCard ? Math.min(cardPosition++ * 70, 140) : Math.min(motionItems.indexOf(item) * 70, 140);
                item.style.setProperty('--catalog-enter-delay', delay + 'ms');
                item.classList.add(isCard ? 'catalog-card-entered' : item.matches('.filters') ? 'catalog-filters-entered' : 'catalog-intro-entered');
                enteredItems.add(item);
                catalogObserver.unobserve(item);
            });
        }, {threshold:.08, rootMargin:'0px 0px -24px 0px'});
        motionItems.filter(item => !enteredItems.has(item)).forEach(item => catalogObserver.observe(item));
    };
    configureCatalogMotion();
    motionPreference.addEventListener('change', configureCatalogMotion);
    document.addEventListener('keydown', event => {
        if (motionBypassed || !['Tab','ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)) { return; }
        motionBypassed = true;
        motionItems.forEach(item => enteredItems.add(item));
        stopCatalogMotion();
    });
    document.addEventListener('focusin', event => {
        motionItems.filter(item => item.contains(event.target)).forEach(item => {
            enteredItems.add(item); item.classList.remove(...motionClasses); catalogObserver?.unobserve(item);
        });
    });
    window.addEventListener('pageshow', event => {
        if (event.persisted) { returningToCatalog = true; stopCatalogMotion(); } else { restoreCatalogPosition(); }
    });
}

document.querySelector('[data-print]')?.addEventListener('click', () => window.print());
const faqAnimations = new WeakMap();
const setFaqState = (item, opening, motion = true) => {
    const button = item.querySelector('[data-faq-toggle]');
    const panel = item.querySelector('[data-faq-panel]');
    if (!button || !panel) return;
    const height = item.open ? panel.getBoundingClientRect().height : 0;
    const opacity = item.open ? window.getComputedStyle(panel).opacity : 0;
    faqAnimations.get(panel)?.cancel();
    faqAnimations.delete(panel);
    button.setAttribute('aria-expanded', String(opening));
    item.dataset.state = opening ? 'open' : 'closed';
    if (opening) item.open = true;
    panel.inert = !opening;
    const settle = () => { item.open = opening; panel.inert = false; panel.style.overflow = ''; };
    if (!motion || uiReducedMotion.matches || !uiMotion.disclosure || !panel.animate) { settle(); return; }
    panel.style.overflow = 'hidden';
    const frames = [{height:`${height}px`, opacity}, {height:opening ? `${panel.scrollHeight}px` : '0px', opacity:opening ? 1 : 0}];
    const animation = panel.animate(frames, {duration:uiMotion.disclosure, easing:uiMotion.soft, fill:'both'});
    if (Number.isFinite(document.timeline?.currentTime)) { animation.startTime = document.timeline.currentTime; }
    faqAnimations.set(panel, animation);
    animation.finished.then(() => {
        if (faqAnimations.get(panel) !== animation) { return; }
        faqAnimations.delete(panel);
        settle();
        animation.cancel();
    }).catch(() => {});
};
document.querySelectorAll('[data-faq-accordion]').forEach(accordion => {
    const items = [...accordion.querySelectorAll('[data-faq-item]')];
    const buttons = items.map(item => item.querySelector('[data-faq-toggle]'));
    items.forEach((item, index) => {
        // Native grouping works without JS; enhanced grouping allows both panels to animate.
        item.removeAttribute('name');
        const button = buttons[index];
        button.setAttribute('aria-expanded', String(item.open));
        button.addEventListener('click', event => {
            event.preventDefault();
            const opening = button.getAttribute('aria-expanded') !== 'true';
            if (opening) items.forEach(other => {
                if (other !== item && other.querySelector('[data-faq-toggle]').getAttribute('aria-expanded') === 'true') setFaqState(other, false);
            });
            setFaqState(item, opening);
        });
        button.addEventListener('keydown', event => {
            const destinations = {ArrowDown:(index + 1) % buttons.length, ArrowUp:(index - 1 + buttons.length) % buttons.length, Home:0, End:buttons.length - 1};
            if (!(event.key in destinations)) return;
            event.preventDefault();
            buttons[destinations[event.key]].focus();
        });
    });
});
uiReducedMotion.addEventListener('change', () => document.querySelectorAll('[data-faq-item]').forEach(item => {
    setFaqState(item, item.querySelector('[data-faq-toggle]').getAttribute('aria-expanded') === 'true', false);
}));

const siteHeader = document.querySelector('.site-header');
if (siteHeader) {
    const updateHeader = () => siteHeader.classList.toggle('is-over-hero', !!document.querySelector('.design-hero') && scrollY < 40);
    window.addEventListener('scroll', updateHeader, {passive: true});
    updateHeader();
    const sections = [...document.querySelectorAll('main > section[id]')];
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => entries.forEach(entry => {
            if (entry.isIntersecting) {
                siteHeader.querySelectorAll('a[href*="#"]').forEach(link => {
                    if (new URL(link.href).hash === '#' + entry.target.id) { link.setAttribute('aria-current', 'location'); } else { link.removeAttribute('aria-current'); }
                });
            }
        }), {rootMargin: '-80px 0px -60% 0px'});
        sections.forEach(section => observer.observe(section));
    }
}
document.querySelectorAll('[data-site-language]').forEach(link => link.addEventListener('click', () => {
    try { localStorage.setItem('rimba-language', link.dataset.siteLanguage); } catch {}
}));
if (document.documentElement.dataset.restoreLanguage === 'true') {
    try {
        const saved = localStorage.getItem('rimba-language');
        if (['id', 'en'].includes(saved) && saved !== document.documentElement.lang) {
            const destination = new URL(location.href);
            destination.searchParams.set('lang', saved);
            location.replace(destination);
        }
    } catch {}
}
document.querySelector('[data-open-invitation]')?.addEventListener('click', () => {
    const audio = document.querySelector('[data-invitation-audio]');
    if (audio) { audio.play().catch(() => {}); }
});
const countdown = document.querySelector('[data-countdown]');
if (countdown) {
    const updateCountdown = () => {
        const remaining = new Date(countdown.dataset.date).getTime() - Date.now();
        if (!Number.isFinite(remaining)) { countdown.hidden = true; return; }
        if (remaining <= 0) { countdown.textContent = countdown.dataset.today; return; }
        const days = Math.floor(remaining / 86400000);
        const hours = Math.floor(remaining / 3600000) % 24;
        const minutes = Math.floor(remaining / 60000) % 60;
        countdown.textContent = `${days} ${countdown.dataset.days} · ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    };
    updateCountdown();
    window.setInterval(updateCountdown, 60000);
}
const loading = document.querySelector('[data-personal-loading]');
if (loading && document.fonts.status === 'loading') {
    loading.hidden = false;
    document.fonts.ready.finally(() => { loading.hidden = true; });
    window.setTimeout(() => { loading.hidden = true; }, 1500);
}
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); reveal.unobserve(entry.target); }
    }), { threshold: 0.05 });
    document.querySelectorAll('.invitation[data-animation="true"] .invitation-section > *, .invitation[data-animation="true"] .invitation-cover-copy > *').forEach(section => {
        section.classList.add('reveal-section'); reveal.observe(section);
    });
}
if (document.querySelector('.photo-hero') && document.documentElement.dataset.textMorphSite === undefined) {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const entranceItems = [...document.querySelectorAll('.hero-copy > *, .photo-hero ~ section .section-heading > *, .benefit-points article > *, #process .process-item h3, #process .process-item p, #review .review-stage, #catalog .catalog-introduction > *, #package .package-common, #package .package-offer-heading, #package .package-facts, #package .package-advantages, #faq .faq-item')];
    const entranceClasses = ['rimba-heading-entered', 'rimba-copy-entered', 'rimba-process-entered', 'rimba-statement-entered', 'rimba-control-entered'];
    const entranceDelays = new WeakMap();
    const sectionCounts = new Map();
    const groupCounts = new Map();
    entranceItems.forEach(item => {
        const section = item.closest('section');
        const rank = sectionCounts.get(section) ?? 0;
        sectionCounts.set(section, rank + 1);
        const group = item.closest('.benefit-points article, .process-item, .package-card');
        const groupRank = group?.parentElement ? [...group.parentElement.children].indexOf(group) : -1;
        const memberRank = groupCounts.get(group) ?? 0;
        groupCounts.set(group, memberRank + 1);
        entranceDelays.set(item, groupRank < 0 ? Math.min(rank * 65, 260) : Math.min(100 + groupRank * 80 + memberRank * 55, 360));
    });
    const seenEntrances = new WeakSet();
    let entranceObserver;
    let motionBypassed = false;
    const stopSectionMotion = () => {
        entranceObserver?.disconnect();
        entranceItems.forEach(item => item.classList.remove(...entranceClasses));
    };
    const configureSectionMotion = () => {
        stopSectionMotion();
        if (motionPreference.matches || motionBypassed || !('IntersectionObserver' in window)) { return; }
        entranceObserver = new IntersectionObserver(entries => entries.forEach(entry => {
            if (motionPreference.matches || motionBypassed) { return; }
            const item = entry.target;
            if (!entry.isIntersecting || entry.intersectionRatio < .08 || seenEntrances.has(item)) { return; }
            const isHeading = item.matches('.section-heading, .hero-copy, h1, h2, h3, .eyebrow');
            const section = item.closest('section');
            const delay = entranceDelays.get(item);
            item.style.setProperty('--rimba-enter-delay', `${delay}ms`);
            item.style.setProperty('--rimba-enter-x', item.matches('.benefit-points p') ? '10px' : '0px');
            seenEntrances.add(item);
            section?.classList?.add('rimba-section-entered');
            item.classList.add(item.matches('a, button, .hero-actions, #faq .faq-item') ? 'rimba-control-entered' : item.matches('#process .process-item h3, #process .process-item p') ? 'rimba-process-entered' : isHeading ? 'rimba-heading-entered' : item.matches('.review-stage') ? 'rimba-statement-entered' : 'rimba-copy-entered');
            entranceObserver.unobserve(item);
        }), {threshold:[0, .08], rootMargin:'-72px 0px -24px 0px'});
        entranceItems.filter(item => !seenEntrances.has(item)).forEach(item => entranceObserver.observe(item));
    };
    configureSectionMotion();
    motionPreference.addEventListener('change', configureSectionMotion);
    document.addEventListener('keydown', event => {
        if (motionBypassed || !['Tab','ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)) { return; }
        motionBypassed = true;
        entranceItems.forEach(item => seenEntrances.add(item));
        stopSectionMotion();
    });
    document.addEventListener('focusin', event => {
        entranceItems.filter(item => item.contains(event.target)).forEach(item => {
            seenEntrances.add(item); item.classList.remove(...entranceClasses); entranceObserver?.unobserve(item);
        });
    });
    window.addEventListener('pageshow', event => {
        if (event.persisted) { motionBypassed = true; stopSectionMotion(); }
    });
}
const packageCarousel = document.querySelector('[data-package-carousel]');
if (packageCarousel) {
    const navigation = document.querySelector('[data-package-navigation]');
    const cards = [...packageCarousel.querySelectorAll('.package-card')];
    if (navigation && cards.length > 1) {
        const buttons = [...navigation.querySelectorAll('[data-package-target]')];
        const position = navigation.querySelector('[data-package-position]');
        const indicatorList = navigation.querySelector('div');
        const indicator = indicatorList ? document.createElement('span') : null;
        if (indicator) {
            indicator.className = 'package-current-indicator';
            indicator.setAttribute('aria-hidden', 'true');
            indicatorList.append(indicator);
            navigation.setAttribute('data-package-indicator-ready', '');
        }
        let active = -1, queued = false;
        const updatePosition = () => {
            queued = false;
            const edge = packageCarousel.getBoundingClientRect().left;
            const distances = cards.map(card => Math.abs(card.getBoundingClientRect().left - edge));
            const index = distances.indexOf(Math.min(...distances));
            if (indicator) {
                const transform = `translateX(${buttons[index].offsetLeft}px) scaleX(${buttons[index].offsetWidth})`;
                if (indicator.style.transform !== transform) { indicator.style.transform = transform; }
            }
            if (index === active) { return; }
            active = index;
            buttons.forEach((button, number) => button.setAttribute('aria-pressed', String(number === active)));
            position.textContent = `${active + 1} / ${cards.length}`;
        };
        const schedulePosition = () => { if (!queued) { queued = true; window.requestAnimationFrame(updatePosition); } };
        buttons.forEach((button, index) => button.addEventListener('click', event => {
            const offset = cards[index].getBoundingClientRect().left - packageCarousel.getBoundingClientRect().left + packageCarousel.scrollLeft;
            packageCarousel.scrollTo({left:offset, behavior:event.detail === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
            schedulePosition();
        }));
        packageCarousel.addEventListener('scroll', schedulePosition, {passive:true});
        window.addEventListener('resize', schedulePosition, {passive:true});
        navigation.hidden = false;
        updatePosition();
        document.fonts?.ready?.then(schedulePosition);
    }
}
const dateUnknown = document.querySelector('[data-undetermined]');
function updateEventDate() {
    const date = document.querySelector('[data-event-date]');
    if (date && dateUnknown) { date.disabled = dateUnknown.checked; date.required = !dateUnknown.checked; }
}
dateUnknown?.addEventListener('change', updateEventDate);
updateEventDate();
const planSelect = document.querySelector('[data-plan-select]');
const updateCheckoutSummary = () => {
    const option = planSelect?.selectedOptions[0];
    if (!option) { return; }
    const total = document.querySelector('[data-checkout-total]');
    if (total) { total.textContent = option.dataset.price; }
    for (const [selector, value] of [['[data-summary-plan]', option.dataset.name], ['[data-summary-duration]', option.dataset.duration], ['[data-summary-photos]', option.dataset.photos]]) {
        const output = document.querySelector(selector);
        if (output) { output.textContent = value; }
    }
};
planSelect?.addEventListener('change', updateCheckoutSummary);
updateCheckoutSummary();
const themeSelect = document.querySelector('[data-theme-select]');
themeSelect?.addEventListener('change', () => {
    const output = document.querySelector('[data-summary-theme]');
    if (output) { output.textContent = themeSelect.selectedOptions[0].dataset.name; }
});
document.querySelectorAll('[data-password-toggle]').forEach(button => {
    const field = document.getElementById(button.getAttribute('aria-controls'));
    if (!field || field.type !== 'password') { return; }
    const setPasswordVisibility = visible => {
        field.type = visible ? 'text' : 'password';
        button.textContent = visible ? button.dataset.hideLabel : button.dataset.showLabel;
        button.setAttribute('aria-label', visible ? button.dataset.hideDescription : button.dataset.showDescription);
    };
    button.hidden = false;
    button.addEventListener('click', () => setPasswordVisibility(field.type === 'password'));
    window.addEventListener('pagehide', () => setPasswordVisibility(false));
});

const submitOnceForms = new WeakMap();
function bindSubmitOnceForms(scope = document) {
    scope.querySelectorAll('[data-submit-once]').forEach(form => {
        if (submitOnceForms.has(form)) return;
        const button = form.querySelector('[type="submit"]:not([form])');
        if (!button) return;
        const label = button.querySelector('[data-submit-label]');
        if (!label) return;
        const originalLabel = label.textContent;
        submitOnceForms.set(form, {button, label, originalLabel});
        form.addEventListener('submit', event => {
            if (event.defaultPrevented) { return; }
            if (form.dataset.submitting === 'true') { event.preventDefault(); return; }
            form.dataset.submitting = 'true';
            form.setAttribute('aria-busy', 'true');
            button.disabled = true;
            label.textContent = form.dataset.pendingLabel;
        });
    });
}
bindSubmitOnceForms();
document.addEventListener('rimba-admin-fragment-updated', event => bindSubmitOnceForms(event.target));
window.addEventListener('pageshow', () => {
    document.querySelectorAll('[data-submit-once]').forEach(form => {
        const state = submitOnceForms.get(form);
        if (!state) return;
        const {button, label, originalLabel} = state;
        form.dataset.submitting = 'false';
        form.removeAttribute('aria-busy');
        if (form.dataset.templateGuarded !== 'true') { button.disabled = false; }
        label.textContent = originalLabel;
    });
    updateCheckoutSummary();
});
const payment = document.querySelector('[data-payment-status]');
if (payment) {
    const feedback = document.querySelector('[data-payment-feedback]');
    const art = document.querySelector('[data-payment-art]');
    const poll = async () => {
        if (document.hidden) { window.setTimeout(poll, 10000); return; }
        try {
            const response = await fetch(payment.dataset.statusUrl, { headers: { Accept: 'application/json' }, cache: 'no-store' });
            if (response.status === 401 || response.status === 403) {
                if (art) art.dataset.connection = 'offline';
                if (feedback) { feedback.textContent = 'Sesi Anda berakhir. Masuk kembali untuk melihat status pembayaran.'; }
                return;
            }
            if (!response.ok) { throw new Error('Status unavailable'); }
            const data = await response.json();
            if (art) {
                art.dataset.connection = 'online';
                if (['pending', 'preview', 'awaiting_confirmation', 'payment_rejected', 'paid', 'failed', 'expired', 'refunded'].includes(data.status)) {
                    // A paid badge needs the same access confirmation as the redirect.
                    art.dataset.state = data.status === 'paid' && !data.redirect_url ? 'pending' : data.status;
                }
            }
            if (data.status === 'paid' && data.redirect_url) { window.location.assign(payment.dataset.dashboardUrl); return; }
            if (['expired', 'failed', 'refunded', 'payment_rejected'].includes(data.status) && data.status !== payment.dataset.currentStatus) { window.location.reload(); return; }
            if (feedback) { feedback.textContent = data.message || 'Status diperiksa otomatis. Setelah pembayaran berhasil, Anda akan diarahkan ke dashboard.'; }
        } catch {
            if (art) art.dataset.connection = 'offline';
            if (feedback) { feedback.textContent = 'Koneksi pemeriksaan status terputus. Kami akan mencoba lagi otomatis. Anda juga dapat memperbarui halaman pembayaran.'; }
        }
        window.setTimeout(poll, 10000);
    };
    window.setTimeout(poll, 10000);
    const help = document.querySelector('[data-payment-help]');
    if (help) {
        const key = 'rimba-help-' + window.location.pathname;
        window.setTimeout(() => {
            try { if (!sessionStorage.getItem(key)) { help.showModal(); sessionStorage.setItem(key, '1'); } } catch { /* Assistance remains available through the link. */ }
        }, 90000);
    }
}
const invitationEditor = document.querySelector('[data-invitation-editor]');
if (invitationEditor) {
    const detailsForm = invitationEditor.querySelector('[data-invitation-form]');
    let unsavedChanges = invitationEditor.dataset.editorUnsaved === 'true';
    const openLinkedSection = () => {
        let id;
        try { id = decodeURIComponent(window.location.hash.slice(1)); } catch { return; }
        const section = document.getElementById(id);
        if (section && invitationEditor.contains(section) && section.matches('[data-invitation-section]')) {
            section.open = true;
        }
    };
    invitationEditor.classList.add('is-enhanced');
    invitationEditor.querySelector('[data-editor-tabs]').hidden = false;
    if (invitationEditor.dataset.editorErrors !== 'true') { openLinkedSection(); }
    window.addEventListener('hashchange', openLinkedSection);
    detailsForm.addEventListener('input', () => { unsavedChanges = true; });
    detailsForm.addEventListener('change', () => { unsavedChanges = true; });
    detailsForm.addEventListener('invalid', event => {
        const section = event.target.closest('[data-invitation-section]');
        if (section) { section.removeAttribute('name'); section.open = true; }
        invitationEditor.querySelector('.editor-layout').classList.remove('show-preview');
        invitationEditor.querySelectorAll('[data-editor-tab]').forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.editorTab === 'settings')));
    }, true);
    invitationEditor.addEventListener('submit', event => {
        if (event.target?.dataset?.templateGuarded === 'true') { return; }
        if (event.target !== detailsForm && unsavedChanges && !window.confirm('Ada perubahan isi yang belum disimpan. Lanjutkan tanpa menyimpan?')) {
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }
        if (event.target !== detailsForm) { unsavedChanges = false; }
    }, true);
    detailsForm.addEventListener('submit', event => {
        if (!event.defaultPrevented) { unsavedChanges = false; }
    });
    window.addEventListener('beforeunload', event => {
        if (unsavedChanges) { event.preventDefault(); event.returnValue = ''; }
    });
}
document.querySelectorAll('[data-editor-tab]').forEach(button => button.addEventListener('click', () => {
    const preview = button.dataset.editorTab === 'preview';
    document.querySelector('.editor-layout')?.classList.toggle('show-preview', preview);
    document.querySelectorAll('[data-editor-tab]').forEach(tab => tab.setAttribute('aria-pressed', String(tab === button)));
}));

document.querySelectorAll('[data-template-upload]').forEach(control => {
    const input = control.querySelector('[data-template-file]');
    const picker = control.querySelector('[data-template-picker]');
    const name = control.querySelector('[data-template-name]');
    const choose = control.querySelector('[data-template-choose]');
    const feedback = control.querySelector('[data-template-selection]');
    if (!input || !picker || !name || !choose || !feedback) { return; }
    const updateSelection = () => {
        const file = input.files?.[0];
        name.textContent = file?.name ?? 'Belum ada file dipilih';
        choose.textContent = file ? 'Ganti File ZIP' : 'Pilih File ZIP';
        feedback.hidden = !file;
        if (file) {
            const unit = file.size >= 1048576 ? 'MB' : 'KB';
            const size = new Intl.NumberFormat('id-ID', {maximumFractionDigits:1}).format(file.size / (unit === 'MB' ? 1048576 : 1024));
            feedback.textContent = `Ukuran file: ${size} ${unit}.`;
        } else {
            feedback.textContent = '';
        }
    };
    control.dataset.enhanced = 'true';
    picker.hidden = false;
    input.addEventListener('change', updateSelection);
    window.addEventListener('pageshow', updateSelection);
    updateSelection();
});

document.querySelectorAll('[data-theme-form]').forEach(form => {
    const name = form.querySelector('[data-theme-name]');
    const slug = form.querySelector('[data-theme-slug]');
    if (form.hasAttribute('data-theme-new') && name && slug) {
        let manuallyEdited = slug.value.length > 0;
        slug.addEventListener('input', () => { manuallyEdited = true; });
        name.addEventListener('input', () => {
            if (!manuallyEdited) {
                slug.value = name.value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/g, '');
            }
        });
    }
    const design = form.querySelector('[data-theme-design]');
    const cover = document.querySelector('[data-theme-cover]');
    const updateCover = () => {
        const source = design?.selectedOptions[0]?.dataset.cover;
        if (cover && source) { cover.src = source; }
    };
    if (design && cover) {
        design.addEventListener('change', updateCover);
        updateCover();
    }
});
