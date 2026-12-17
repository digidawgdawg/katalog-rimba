import {motionCharacter, orderPaintedAssets, resolveMotionTiming, revealPlaybackRate, shouldApplyMasterMotion} from './master-motion-policy.mjs';
import {prepareRuleAssets} from './ornament-rule-assets.mjs';

const histories = new WeakMap();
const interactive = 'dialog,input,select,textarea,[role="status"],[role="alert"],[data-master-failure]';
const sceneSelector = '[data-slide-id],section';
const assetSelector = 'img,svg[aria-hidden="true"],video,iframe,h1,h2,h3,h4,p,blockquote,figcaption,time,a,button,summary,span,small,strong,em,b,li,dt,dd,[class*="program-copy"],[class*="timeline-copy"],[data-dress-swatch],[data-motion-letter],[data-motion-asset],[data-motion-draw-trace],[data-motion-rule]';
const sourceOf = element => element.sourceElement ?? element;
const textTags = new Set(['H1','H2','H3','H4','P','BLOCKQUOTE','FIGCAPTION','TIME','SPAN','EM','SMALL','STRONG','B','LI','DT','DD']);
const foregroundVideo = video => video?.tagName === 'VIDEO' && (!video.muted || !video.loop || video.controls) && video.getAttribute?.('aria-hidden') !== 'true';
// Warm Narrative and Jardin hand their block reveals to this engine (see master-motion.css); the rest are not reveals.
const sharedStates = new Set(['data-warm-state','data-jr-state','data-motion-state','data-photo-state','data-film-state','data-reader-state']);
const themeRevealStates = /^(?:pending|shown|entered|complete|instant)$/;
// data-reveal, data-sg-state, data-ml-reveal-state, data-rs-stage…; rundown ink follows the shared line clock instead.
const themeRevealAttribute = name => /^data-(?:[a-z]+-){0,2}(?:state|stage|reveal)$/.test(name) && !name.startsWith('data-master-') && !sharedStates.has(name);
const IMAGE_WAIT = 1200;
const DIVIDER_RATIO = 3;
const botanicalIdentity = /flower|bloom|botan|leaf|sakura|foliage|petal|bunga|sprig|branch|stem|floral|rose|posy|bouquet/i;

/** A block the template reveals itself (state attribute or inline motion style) keeps a single entrance. */
function ownedByTemplate(element, root) {
    for (let node = sourceOf(element); node && node !== root; node = node.parentElement) {
        for (const attribute of node.attributes ?? []) if (themeRevealAttribute(attribute.name) && themeRevealStates.test(attribute.value)) return true;
        const inline = node.style?.opacity;
        if (inline !== undefined && inline !== '' && Number(inline) < 1) return true;
    }
    return false;
}

/** Entrances retain independent opacity/translate/clip/scale; theme transforms stay intact. */
export function mountMasterMotion(root, {templateId, readPolicy = () => ({}), opening = false}, host = window) {
    if (!shouldApplyMasterMotion(templateId)) return {update() {}, destroy() {}};
    const doc = root.ownerDocument, media = host.matchMedia('(prefers-reduced-motion: reduce)');
    const character = motionCharacter(templateId), governed = new WeakSet(), blockRates = new WeakMap();
    const history = histories.get(root) ?? {assets:new WeakSet()};
    histories.set(root, history);
    const scenes = new Map(), assets = new Map(), observers = new Map(), paused = new Set(), ownLoops = new Set();
    let frame = null, settle = null, disposed = false, videoPlaying = false, refreshNeeded = false;
    const enabled = () => readPolicy().animation !== false && (!media.matches || readPolicy().animation === true || doc.documentElement.dataset.rimbaMotion === 'full' || opening && root.dataset.motion === 'full');
    const active = motionEnabled => motionEnabled && !doc.hidden && !videoPlaying && (opening ? !root.hidden && root.dataset.state !== 'leaving' && root.dataset.arrival !== 'pending' : doc.documentElement.dataset.rimbaOpening !== 'closed') && !doc.querySelector('dialog[open]');
    const animationOwner = animation => animation.effect?.target?.element ?? animation.effect?.target;
    const sceneOf = element => {const scene = element.closest?.('.jr-person,.jr-story article,.warm-person,.warm-story-letter,[data-motion-scene],'+sceneSelector);return scene && root.contains(scene) ? scene : root;};
    const cssPaused = element => host.getComputedStyle(element).animationPlayState.split(',').every(value => value.trim() === 'paused');
    const visibleAsset = (record, measurements = new Map()) => {
        const measure = element => {if (!measurements.has(element)) measurements.set(element, element.sourceElement ? element.getBoundingClientRect(measure(element.sourceElement)) : element.getBoundingClientRect());return measurements.get(element);};
        const rect = measure(record.visibilityElement ?? record.element), pane = scenes.get(record.scene)?.pane;
        const viewport = pane ? measure(pane) : {top:0,left:0,bottom:host.innerHeight ?? doc.documentElement.clientHeight ?? 10000,right:host.innerWidth ?? 10000};
        return rect.bottom > viewport.top && rect.top < viewport.bottom && (rect.right === undefined || rect.right > (viewport.left ?? 0)) && (rect.left === undefined || rect.left < (viewport.right ?? 10000));
    };

    function lineState(record, playback) {
        if (record.kind !== 'line') return;
        record.element.dataset.masterPlayback = playback;
        doc.dispatchEvent(new host.CustomEvent('rimba-line-motion-change', {detail:{element:sourceOf(record.element),state:record.element.dataset.masterEntrance,playback,duration:record.timing.duration,delay:Number(record.element.dataset.masterDelay) || 0}}));
    }
    function finishEntrance(record) {
        record.entry?.cancel();record.entry = null;
        history.assets.add(record.element);record.element.dataset.masterEntrance = 'complete';
        lineState(record, 'paused');
    }
    /** Photos and artwork wait (briefly) for their pixels so they never pop in halfway through an entrance. */
    function imageReady(record) {
        const image = record.element;
        if (record.ready || image.tagName !== 'IMG' || image.complete !== false) return true;
        if (!record.waiting) {
            const loaded = event => {
                image.removeEventListener?.('load', loaded);image.removeEventListener?.('error', loaded);host.clearTimeout(record.waiting);
                if (!record.ready) {record.ready = true;schedule();return;}
                // Pixels arriving after the entrance started develop from a soft blur instead of popping in.
                delete image.dataset.masterLoading;
                if (event?.type !== 'error' && enabled() && typeof image.animate === 'function' && host.getComputedStyle(image).filter === 'none') image.animate([{filter:'blur(6px)'}, {filter:'blur(0px)'}], {duration:520, easing:'cubic-bezier(.22,1,.36,1)'}).id = 'rimba-master-develop';
            };
            const waited = () => {if (record.ready) return;record.ready = true;image.dataset.masterLoading = 'true';schedule();};
            image.addEventListener?.('load', loaded);image.addEventListener?.('error', loaded);
            record.waiting = host.setTimeout(waited, IMAGE_WAIT);
        }
        return false;
    }
    function startScene(scene, running, measurements) {
        const state = scenes.get(scene);
        if (!state?.visible || !running) return;
        const candidates = [...state.assets].filter(record => !history.assets.has(record.element) && visibleAsset(record, measurements));
        const entering = [];
        for (const record of candidates) {
            if (record.kind !== 'line' && ownedByTemplate(record.element, root)) {finishEntrance(record);continue;}
            if (imageReady(record)) entering.push(record);
        }
        for (const [index, record] of entering.entries()) {
            history.assets.add(record.element);
            record.started = true;
            const delay = Math.round(index * Math.min(record.timing.stagger, record.timing.maxDelay / Math.max(1, entering.length - 1)));
            record.element.dataset.masterDelay = String(delay);
            record.element.dataset.masterEntrance = 'shown';
            try {
                record.entry = record.element.animate(record.keyframes, {duration:record.timing.duration, delay, easing:record.kind === 'line' ? 'linear' : record.timing.ease, fill:'both'});
            } catch (error) {
                if (!record.element.sourceElement) throw error;
                finishEntrance(record);continue;
            }
            record.entry.id = 'rimba-master-enter';
            record.entry.onfinish = () => finishEntrance(record);
            lineState(record, 'running');
        }
    }
    function sync() {
        if (disposed) return;
        const motionEnabled = enabled(), running = active(motionEnabled), measurements = new Map();
        const ornamentsRunning = running && doc.documentElement.dataset.rimbaDecorations !== 'off' && doc.documentElement.dataset.rimbaAmbient !== 'off' && root.dataset.ambient !== 'off';
        root.dataset.masterMotion = running ? 'running' : 'paused';
        root.dataset.masterReduced = motionEnabled ? 'false' : 'true';
        for (const scene of scenes.keys()) startScene(scene, running, measurements);
        if (!motionEnabled) for (const record of assets.values()) if (!history.assets.has(record.element) || record.entry) finishEntrance(record);
        for (const record of assets.values()) {
            if (!record.entry || !record.started) continue;
            const onScreen = (scenes.get(record.scene)?.visible ?? true) && visibleAsset(record, measurements);
            // Copy and artwork that leave the screen settle in their final state; only drawn ink keeps its clock.
            if (running && !onScreen && record.kind !== 'line') {finishEntrance(record);continue;}
            const visible = running && onScreen;
            if (!visible && record.entry.playState === 'running') {record.entry.pause();lineState(record, 'paused');}
            else if (visible && record.entry.playState === 'paused') {record.entry.play();lineState(record, 'running');}
        }
        // Ambient and entrance clocks are independent; pausing never seeks either timeline.
        const current = new Set(root.getAnimations?.({subtree:true}) ?? []);
        for (const animation of current) {
            const timing = animation.effect?.getTiming();
            if (timing?.iterations !== Infinity) {governTempo(animation, timing);continue;}
            const target = animationOwner(animation);
            if (!target?.closest || !root.contains(target)) continue;
            const scene = sceneOf(target), state = scenes.get(scene);
            const visible = ornamentsRunning && (state?.visible ?? true) && visibleAsset({element:target,scene}, measurements);
            if (!visible && animation.playState === 'running') { animation.pause();paused.add(animation); }
            else if (visible && paused.has(animation) && !cssPaused(target)) { if (animation.playState === 'paused') animation.play();paused.delete(animation); }
        }
        for (const animation of paused) if (!current.has(animation)) paused.delete(animation);
    }
    /**
     * A template's own block reveal keeps its choreography but plays within the category's tempo.
     * Every animation of one block shares one rate, so dots stay on their line; a block that draws ink
     * (stroke-dashoffset) keeps its authored pace.
     */
    function governTempo(animation, timing) {
        if (!timing || governed.has(animation)) return;
        governed.add(animation);
        if (opening || animation.id?.startsWith('rimba-master') || animation.playState === 'finished') return;
        const target = animationOwner(animation);
        if (!target?.closest || !root.contains(target) || target.closest('[data-motion-authored],[data-motion-draw-trace],svg mask')) return;
        let owner = null;
        for (let node = target; node && node !== root && !owner; node = node.parentElement) {
            for (const attribute of node.attributes ?? []) {
                if (/-rundown$|^data-drawing$/.test(attribute.name)) return;
                if (themeRevealAttribute(attribute.name) && themeRevealStates.test(attribute.value)) owner = node;
            }
        }
        if (!owner) return;
        let rate = blockRates.get(owner);
        if (rate === undefined) {
            const block = (owner.getAnimations?.({subtree:true}) ?? [animation]).filter(item => !item.id?.startsWith('rimba-master') && item.effect?.getTiming?.().iterations !== Infinity);
            const ink = block.some(item => item.effect?.getKeyframes?.().some(frame => 'strokeDashoffset' in frame));
            const longest = block.reduce((total, item) => {const value = item.effect.getTiming();return Math.max(total, (Number(value.duration) || 0) + (Number(value.delay) || 0));}, 0);
            rate = ink ? 1 : revealPlaybackRate(longest, 0, character.revealCap);
            blockRates.set(owner, rate);
        }
        if (rate === 1) return;
        if (typeof animation.updatePlaybackRate === 'function') animation.updatePlaybackRate(rate);else animation.playbackRate = rate;
    }
    function schedule() {
        if (!disposed && frame === null) frame = host.requestAnimationFrame(() => {frame = null;if (refreshNeeded) {refreshNeeded = false;refresh();} else sync();});
    }
    function scheduleRefresh() {refreshNeeded = true;schedule();}
    function observeScene(scene) {
        if (scenes.has(scene)) return;
        scenes.set(scene, {visible:false, assets:new Set()});
        if (scene === root) {scenes.get(scene).visible = true;return;}
        let pane = null;
        for (let parent = scene.parentElement; parent && parent !== root; parent = parent.parentElement) {
            if (parent.hasAttribute('data-scroll-reader') || /^(?:auto|scroll)$/.test(host.getComputedStyle(parent).overflowY)) {pane = parent;break;}
        }
        scenes.get(scene).pane = pane;
        if (typeof host.IntersectionObserver === 'undefined') { scenes.get(scene).visible = true;return; }
        if (!observers.has(pane)) {
            const observer = new host.IntersectionObserver(entries => {
                for (const entry of entries) {
                    const state = scenes.get(entry.target);
                    if (state) state.visible = entry.isIntersecting;
                }
                root.querySelectorAll('video').forEach(video => {
                    if (foregroundVideo(video) && !video.paused && scenes.get(sceneOf(video))?.visible === false) {
                        video.pause();doc.dispatchEvent(new host.CustomEvent('invitation-video-stop'));
                    }
                });
                schedule();
            }, {root:pane, threshold:0, rootMargin:'0px 0px -12% 0px'});
            observers.set(pane, observer);
        }
        observers.get(pane).observe(scene);
    }
    function refresh() {
        if (disposed) return;
        refreshNeeded = false;
        root.querySelectorAll('[data-master-static-line]').forEach(element => element.removeAttribute('data-master-static-line'));
        root.querySelectorAll('[data-slide-id],section').forEach(observeScene);
        const styles = new Map(), styleOf = element => {
            if (!styles.has(element)) styles.set(element, host.getComputedStyle(sourceOf(element)));
            return styles.get(element);
        };
        const candidates = [];
        const rules = prepareRuleAssets(root, host);
        [...new Set([...root.querySelectorAll(assetSelector), ...rules])].forEach((element, index) => {
            if (assets.has(element) || element.closest(interactive) || element.closest('[data-master-failure]')) return;
            if (sourceOf(element).closest('[data-motion-authored]')) return;
            const line = element.hasAttribute('data-motion-draw-trace') || element.hasAttribute('data-motion-rule');
            const control = element.closest('button,summary,a,[data-dress-swatch]');
            if (control && control !== element) return;
            if (element.closest('form') && element.tagName !== 'BUTTON' && !line) return;
            if (element.hidden || element.getAttribute('aria-live')) return;
            if (element.tagName?.toLowerCase() === 'svg' && element.querySelector('[data-motion-draw-trace],[data-motion-line-static],mask path')) return;
            const directText = [...(element.childNodes ?? [])].some(node => node.nodeType === 3 && node.textContent?.trim());
            const text = !line && (textTags.has(element.tagName) || /(?:program|timeline)-copy/.test(element.getAttribute('class') ?? ''));
            if (text && (!element.textContent?.trim() || element.querySelector('h1,h2,h3,h4,p,blockquote,figcaption,time,[data-motion-letter]') || !directText && element.querySelector('span,em,small,strong,b'))) return;
            if (['SPAN','EM','SMALL','STRONG','B'].includes(element.tagName) && textTags.has(element.parentElement?.tagName) && [...(element.parentElement.childNodes ?? [])].some(node => node.nodeType === 3 && node.textContent?.trim())) return;
            if (element.closest('svg') && element.tagName !== 'svg' && !line) return;
            const visibilityElement = line ? element.ownerSVGElement ?? element : element;
            const bounds = visibilityElement.getBoundingClientRect();
            if (bounds.width <= 0 || bounds.height <= 0) return;
            const scene = sceneOf(element);observeScene(scene);
            const path = [];
            for (let node = sourceOf(element); node && node !== root; node = node.parentElement) {
                const style = styleOf(node);
                if (style.zIndex !== 'auto' || style.transform !== 'none' || style.opacity !== '1' || style.isolation === 'isolate') path.unshift(Number(style.zIndex) || 0);
            }
            candidates.push({element, scene, path, index, visibilityElement, line, text, bounds});
        });
        const orders = new Map();
        for (const record of assets.values()) orders.set(record.scene, (orders.get(record.scene) ?? 0) + 1);
        for (const candidate of orderPaintedAssets(candidates)) {
            const {element, scene} = candidate, style = styleOf(element);
            const rank = orders.get(scene) ?? 0;orders.set(scene, rank + 1);
            const photo = element.tagName === 'IMG' && Boolean(element.getAttribute('alt'));
            const kind = candidate.line ? 'line' : ['A','BUTTON','SUMMARY'].includes(element.tagName) ? 'link' : ['VIDEO','IFRAME'].includes(element.tagName) ? 'video' : candidate.text || element.hasAttribute('data-motion-letter') ? 'text' : photo ? 'photo' : 'ornament';
            const variables = Object.fromEntries(Array.from(style).filter(name => name.startsWith('--')).map(name => [name, style.getPropertyValue(name).trim()]));
            const timing = resolveMotionTiming(variables, kind, character);
            const wholeBotanical = templateId === 'roseraie-scroll' && element.closest('[data-rs-botanical]');
            const rule = element.hasAttribute('data-motion-rule');
            const initial = kind === 'line' ? rule ? {clipPath:element.getAttribute('data-motion-rule-axis') === 'y' ? 'inset(0 0 100% 0)' : 'inset(0 100% 0 0)'} : {strokeDashoffset:'1'} : {opacity:0};
            const final = kind === 'line' ? rule ? {clipPath:'inset(0)'} : {strokeDashoffset:'0'} : {opacity:Number(style.opacity) || 1};
            const identity = `${element.getAttribute('src') ?? ''} ${element.getAttribute('class') ?? ''}`;
            if (kind !== 'line') {
                const bounds = candidate.bounds;
                const divider = character.divider && kind === 'ornament' && style.clipPath === 'none' && bounds.width >= bounds.height * DIVIDER_RATIO && bounds.height <= 160;
                const botanical = !wholeBotanical && character.botanical && kind === 'ornament' && botanicalIdentity.test(identity);
                const rise = divider ? {} : botanical ? character.botanical : character.rise[kind] ?? {};
                if (rise.translate && !wholeBotanical && style.translate === 'none') {initial.translate = `0 ${rise.translate}`;final.translate = '0 0';}
                if ((rise.scale || wholeBotanical) && style.scale === 'none') {initial.scale = wholeBotanical ? '.975' : rise.scale;final.scale = '1';}
                if (rise.rotate && style.rotate === 'none') {initial.rotate = rise.rotate;final.rotate = '0deg';}
                // Origin is discrete; it holds only while the stem unfurls and the motion ends at identity.
                if (rise.origin) {initial.transformOrigin = rise.origin;final.transformOrigin = rise.origin;}
                // A symmetric motif opens from its centre, like cloth unrolled from the middle.
                if (divider) {initial.clipPath = 'inset(0 50% 0 50%)';final.clipPath = 'inset(0 0% 0 0%)';}
                // Blur only when the element has no filter of its own; video stays sharp for its controls.
                if (rise.blur && (!style.filter || style.filter === 'none')) {initial.filter = `blur(${rise.blur})`;final.filter = 'blur(0px)';}
            }
            const record = {element, scene, entry:null, started:false, timing, kind, visibilityElement:candidate.visibilityElement, keyframes:[initial,final]};
            assets.set(element, record);scenes.get(scene).assets.add(record);
            element.dataset.masterLayer = String(rank);element.dataset.masterDuration = String(timing.duration);
            element.dataset.masterAssetKind = kind;
            const playingMedia = kind === 'video' && (videoPlaying || element.paused === false && foregroundVideo(element) || element.tagName === 'IFRAME' && /[?&]autoplay=1(?:&|$)/.test(element.getAttribute('src') || ''));
            if (!enabled() || history.assets.has(element) || playingMedia || typeof element.animate !== 'function') finishEntrance(record);
            else {element.dataset.masterEntrance = 'pending';lineState(record, 'paused');}
            if (kind === 'ornament' && /flower|bloom|botan|leaf|sakura|foliage|petal|bunga|sprig|branch/i.test(identity) && style.rotate === 'none' && typeof element.animate === 'function') {
                let moving = false;
                for (let node = element; node && node !== scene; node = node.parentElement) if (node.getAnimations?.().some(animation => animation.effect?.getTiming().iterations === Infinity)) {moving = true;break;}
                if (!moving) {
                    const loop = element.animate([{rotate:'0deg'},{rotate:'-.9deg'},{rotate:'.9deg'},{rotate:'0deg'}], {duration:8000, iterations:Infinity, easing:'cubic-bezier(.45,0,.55,1)'});
                    loop.id = 'rimba-master-ambient';
                    ownLoops.add(loop);
                }
            }
        }
        for (const [element, record] of assets) if (!root.contains(sourceOf(element))) {record.entry?.cancel();scenes.get(record.scene)?.assets.delete(record);assets.delete(element);}
        for (const animation of ownLoops) if (!root.contains(animationOwner(animation))) {animation.cancel();ownLoops.delete(animation);paused.delete(animation);}
        for (const [scene] of scenes) if (scene !== root && !root.contains(scene)) {observers.forEach(observer => observer.unobserve(scene));scenes.delete(scene);}
        sync();
        doc.dispatchEvent(new host.CustomEvent('rimba-motion-assets-change'));
    }
    const mutation = typeof host.MutationObserver === 'undefined' ? null : new host.MutationObserver(scheduleRefresh);
    mutation?.observe(root, {childList:true, subtree:true});
    const gate = typeof host.MutationObserver === 'undefined' ? null : new host.MutationObserver(schedule);
    gate?.observe(doc.documentElement, {attributes:true, attributeFilter:['data-rimba-opening','data-rimba-decorations','data-rimba-ambient','data-rimba-motion']});
    gate?.observe(root, {attributes:true, subtree:true, attributeFilter:['open','data-arrival','data-state','data-ambient','data-motion','hidden']});
    const play = () => {videoPlaying = true;for (const record of assets.values()) if (record.kind === 'video' && visibleAsset(record)) finishEntrance(record);schedule();}, stop = () => {videoPlaying = false;schedule();};
    const revealInteraction = event => {
        if (event.defaultPrevented) return;
        const control = event.target?.closest?.('button,a[href],summary,[role="button"],video,audio');
        if (!control || !root.contains(control) || control.matches?.('[disabled],[aria-disabled="true"]')) return;
        for (const record of assets.values()) if (record.element === control || control.contains(sourceOf(record.element))) finishEntrance(record);
    };
    const revealKeyboardFocus = event => {if (event.target?.matches?.(':focus-visible')) revealInteraction(event);};
    const nativePlay = event => {if (foregroundVideo(event.target)) {revealInteraction(event);doc.dispatchEvent(new host.CustomEvent('invitation-video-play'));}};
    const nativeStop = event => {if (foregroundVideo(event.target)) doc.dispatchEvent(new host.CustomEvent('invitation-video-stop'));};
    const events = [['visibilitychange',schedule],['invitation-video-play',play],['invitation-video-stop',stop],['rimba-ambient-change',schedule]];
    events.forEach(([name, listener]) => doc.addEventListener(name, listener));
    root.addEventListener('load', scheduleRefresh, true);root.addEventListener('animationstart', schedule, true);root.addEventListener('transitionrun', schedule, true);media.addEventListener('change', scheduleRefresh);
    root.addEventListener('play',nativePlay,true);root.addEventListener('pause',nativeStop,true);root.addEventListener('ended',nativeStop,true);
    root.addEventListener('focusin',revealKeyboardFocus,true);root.addEventListener('click',revealInteraction);
    root.addEventListener('scroll',schedule,true);
    refresh();
    // Theme hooks may create their CSS/WAAPI loops in the effect immediately after ours.
    settle = host.setTimeout(schedule, 100);
    return {
        update:refresh,
        destroy() {
            disposed = true;mutation?.disconnect();gate?.disconnect();observers.forEach(observer => observer.disconnect());
            if (frame !== null) host.cancelAnimationFrame(frame);host.clearTimeout(settle);
            events.forEach(([name, listener]) => doc.removeEventListener(name, listener));
            root.removeEventListener('load',scheduleRefresh,true);root.removeEventListener('animationstart',schedule,true);root.removeEventListener('transitionrun',schedule,true);media.removeEventListener('change',scheduleRefresh);
            root.removeEventListener('play',nativePlay,true);root.removeEventListener('pause',nativeStop,true);root.removeEventListener('ended',nativeStop,true);
            root.removeEventListener('focusin',revealKeyboardFocus,true);root.removeEventListener('click',revealInteraction);
            root.removeEventListener('scroll',schedule,true);
            for (const record of assets.values()) {if (record.waiting) host.clearTimeout(record.waiting);delete record.element.dataset.masterLoading;record.entry?.cancel();delete record.element.dataset.masterEntrance;delete record.element.dataset.masterLayer;delete record.element.dataset.masterDuration;delete record.element.dataset.masterAssetKind;delete record.element.dataset.masterDelay;delete record.element.dataset.masterPlayback;}
            ownLoops.forEach(animation => animation.cancel());
            paused.forEach(animation => {if (!ownLoops.has(animation) && animation.playState === 'paused') animation.play();});
            delete root.dataset.masterMotion;delete root.dataset.masterReduced;
        },
    };
}
