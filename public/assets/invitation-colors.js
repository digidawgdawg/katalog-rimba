(() => {
    'use strict';
    const keys = ['bg', 'surface', 'text', 'accent', 'floral', 'frame'];
    const hex = value => typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value);
    const floral = /flower|floral|bloom|bunga|bouquet|petal|peony|rose|melati|sprig|wisteria|hydrangea|vine|leaf|leaves|botanical|blossom|orchid|fleur|foliage|sakura|floret|garland|mawar|anggrek|lily|lotus/i;
    const frame = /frame|bingkai|border|lace|ornament|divider|filigree|heart|love-line|rule|pinto|songket|gate|gerbang|arch|column|pillar/i;
    const background = /background|backdrop|landscape|scenery|parchment|paper|texture|tekstur|portal|(?:^|[-_])bg(?:[-_.]|$)|bg\.[a-z]+$/i;
    const fabric = /curtain|drape|tirai|gorden|fabric|cloth|velvet|veil/i;
    const protectedMedia = /logo|rimba-mark|favicon|qr[-_]?code|qris|portrait|demo-(?:bride|groom|couple|photo)|(?:^|[-_])(?:photo|gallery)(?:[-_.]|$)/i;

    function colorValues(style) {
        const colors = style?.customColors;
        if (!colors || typeof colors !== 'object' || Array.isArray(colors)) return {};
        return Object.fromEntries(keys.filter(key => hex(colors[key])).map(key => [key, colors[key]]));
    }

    /** Decorative media only: portraits, brands, QR codes and interactive icons keep their colors. */
    function assetRole(element, backgroundSource = null) {
        if ((!['IMG', 'svg', 'SVG'].includes(element.tagName) && backgroundSource === null) || element.closest('[data-rimba-color-defs],button,a,input,[data-dress-code-display],[data-dress-swatch],[class*="swatch"],[class*="palette"],[class*="brand"],[class*="logo"]')) return null;
        const source = backgroundSource ?? element.getAttribute('src') ?? '';
        const filename = source.split('?')[0].split('/').pop() || '';
        const portraitFrame = /(?:portrait|photo).*frame|frame.*(?:portrait|photo)/i.test(filename);
        if (/\/invitations\/.*\/media|^blob:|^data:/i.test(source) || (protectedMedia.test(filename) && !portraitFrame)) return null;
        const explicit = element.getAttribute('data-rimba-color-role');
        if (['bg','surface','floral','frame','accent'].includes(explicit)) return explicit;
        if (element.tagName === 'IMG' && element.getAttribute('alt') !== '') return null;
        if (background.test(filename)) return 'bg';
        if (fabric.test(filename)) return 'surface';
        if (frame.test(filename)) return 'frame';
        if (floral.test(filename)) return 'floral';
        if (element.closest('[data-warm-reveal="backdrop"]')) return 'bg';
        let parent = element;
        for (let depth = 0; parent && depth < 4; depth++, parent = parent.parentElement) {
            const name = typeof parent.className === 'string' ? parent.className : parent.getAttribute('class') || '';
            if (/photo|portrait|gallery|video|dresscode|dress-code|swatch|brand|logo/i.test(name) && depth === 0) return null;
            if (depth === 0 && background.test(name)) return 'bg';
            if (fabric.test(name)) return 'surface';
            if (floral.test(name)) return 'floral';
            if (frame.test(name)) return 'frame';
        }
        return null;
    }

    /** Luminance mapping retains transparency, highlights and shadows. */
    function toneMatrix(color, role = 'floral') {
        if (!hex(color)) return null;
        const slope = role === 'bg' ? .65 : .8, anchor = role === 'bg' ? .85 : .5;
        return [1, 3, 5].map(offset => [.2126 * slope, .7152 * slope, .0722 * slope, 0, parseInt(color.slice(offset, offset + 2), 16) / 255 - slope * anchor]).flat().concat([0, 0, 0, 1, 0]).join(' ');
    }

    function tintGradient(value, color) {
        if (!hex(color) || /url\(/i.test(value)) return value;
        const rgb = [1,3,5].map(offset => parseInt(color.slice(offset,offset+2),16));
        return value.replace(/rgba?\(([^)]+)\)/gi, (_, components) => {
            const parts = components.trim().split(/[\s,/]+/);
            return `rgba(${rgb.join(', ')}, ${parts[3] ?? '1'})`;
        });
    }

    function mount(doc) {
        let current = {}, observer, queued = false, defs, generation = 0;
        const originals = new Map(), styledAssets = new Set(), view = doc.defaultView;
        const remember = (element, property, value) => {
            if (element.style.getPropertyValue(property).trim() === value) return;
            if (!originals.has(element)) originals.set(element, new Map());
            const properties = originals.get(element);
            if (!properties.has(property)) properties.set(property, [element.style.getPropertyValue(property), element.style.getPropertyPriority(property), '']);
            element.style.setProperty(property, value, 'important');
            properties.get(property)[2] = element.style.getPropertyValue(property);
        };
        const restore = () => {
            for (const [element, properties] of originals) for (const [property, [value, priority, applied]] of properties) {
                if (element.style.getPropertyValue(property) !== applied || element.style.getPropertyPriority(property) !== 'important') continue;
                if (value) element.style.setProperty(property, value, priority);
                else element.style.removeProperty(property);
            }
            for (const element of styledAssets) element.removeAttribute('data-rimba-color-applied');
            originals.clear(); styledAssets.clear(); defs?.remove(); defs = null;
        };
        const filters = colors => {
            const ns = 'http://www.w3.org/2000/svg', svg = doc.createElementNS(ns, 'svg');
            svg.setAttribute('data-rimba-color-defs', ''); svg.setAttribute('aria-hidden', 'true');
            svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
            svg.style.position = 'absolute'; svg.style.pointerEvents = 'none';
            const definitions = doc.createElementNS(ns, 'defs');
            for (const role of ['bg', 'surface', 'floral', 'frame', 'accent']) if (colors[role]) {
                const filter = doc.createElementNS(ns, 'filter'); filter.id = 'rimba-custom-' + role;
                for (const [key, value] of Object.entries({x:'-50%',y:'-50%',width:'200%',height:'200%','color-interpolation-filters':'sRGB'})) filter.setAttribute(key, value);
                const matrix = doc.createElementNS(ns, 'feColorMatrix');
                matrix.setAttribute('type', 'matrix'); matrix.setAttribute('values', toneMatrix(colors[role],role));
                filter.append(matrix); definitions.append(filter);
            }
            svg.append(definitions); doc.body.append(svg); defs = svg;
        };
        const apply = () => {
            queued = false; restore();
            const colors = colorValues(current);
            if (!Object.keys(colors).length) return;
            filters(colors);
            const aliases = {
                bg:['--bg','--invite-bg','--opening-bg','--desktop-bg','--adat-paper'], surface:['--surface','--invite-panel','--rimba-surface'],
                text:['--text','--ink','--invite-color','--opening-ink','--desktop-ink','--adat-ink'],
                accent:['--accent','--gold','--workspace-accent','--opening-accent','--desktop-accent','--adat-gold','--rimba-button-bg'],
                frame:['--border','--line','--rimba-frame'], floral:['--rimba-floral'],
            };
            const roots = new Set([doc.documentElement, ...doc.querySelectorAll('.master-shell,.app-shell,.invitation,[data-react-opening],[data-invitation-desktop-layout]')]);
            const paletteAliases = {surface2:['--surface2','--surface-2'],textMuted:['--textMuted','--text-muted','--rimba-muted'],textDim:['--textDim','--text-dim'],goldLight:['--goldLight','--gold-light','--accent-soft'],goldDim:['--goldDim','--gold-dim'],goldDeep:['--goldDeep','--gold-deep']};
            for (const root of roots) for (const [key, properties] of Object.entries(paletteAliases)) if (hex(current.palette?.[key])) for (const property of properties) remember(root, property, current.palette[key]);
            for (const root of roots) for (const [key, properties] of Object.entries(aliases)) if (colors[key]) for (const property of properties) remember(root, property, colors[key]);
            if (colors.surface) {
                const rgb = [1,3,5].map(offset => parseInt(colors.surface.slice(offset,offset+2),16));
                for (const root of roots) remember(root,'--rimba-opening-surface',`rgba(${rgb.join(', ')}, 0.91)`);
            }
            const decorations = [], borders = [], backgrounds = [], shadows = [];
            for (const element of doc.querySelectorAll('img,svg')) {
                const role = assetRole(element);
                if (!role || !colors[role]) continue;
                decorations.push({element,role,previous:view.getComputedStyle(element).filter});
            }
            for (const element of doc.querySelectorAll('[data-rimba-color-role],[style*="background"],[class*="background"],[class*="backdrop"],[class*="paper"],[class*="panel"],[class*="card"],[class*="sheet"],.snap-section')) {
                if (['IMG','SVG','svg','VIDEO','IFRAME'].includes(element.tagName) || element.closest('button,a,input,[data-dress-code-display],[data-dress-swatch],[class*="swatch"],[class*="palette"]')) continue;
                const computed = view.getComputedStyle(element), image = computed.backgroundImage;
                const solid = !image || image === 'none';
                if (solid && ['transparent','rgba(0, 0, 0, 0)'].includes(computed.backgroundColor)) continue;
                const source = image.match(/url\(["']?([^"')]+)["']?\)/i)?.[1] ?? '';
                if (/\/invitations\/.*\/media|^blob:|^data:|demo-(?:bride|groom|couple|photo)/i.test(source) || /photo|portrait|gallery/i.test(element.className) && !/frame|border|ornament/i.test(element.className) && !element.hasAttribute('data-rimba-color-role')) continue;
                const detectedRole = assetRole(element,source);
                if (source && detectedRole === null && protectedMedia.test(source.split('?')[0].split('/').pop() || '')) continue;
                const surface = /paper|panel|card|sheet/i.test(element.className) && !/overlay|background|backdrop/i.test(element.className);
                const declaredRole = element.getAttribute('data-rimba-color-role');
                const role = computed.backgroundClip === 'text' ? 'accent' : ['bg','surface','floral','frame','accent'].includes(declaredRole) ? detectedRole : surface ? 'surface' : detectedRole ?? 'bg';
                if (source && colors[role] && element.childElementCount === 0 && !element.textContent.trim()) {
                    decorations.push({element,role,previous:computed.filter});
                    continue;
                }
                if (colors[role]) backgrounds.push({element,image,role,hasImage:source !== '',solid});
            }
            if (colors.bg) for (const element of doc.querySelectorAll('[style*="text-shadow"]')) {
                const shadow = view.getComputedStyle(element).textShadow;
                if (/rgba?\(250,\s*247,\s*242[,)]/.test(shadow)) shadows.push({element,value:tintGradient(shadow,colors.bg)});
            }
            if (colors.frame) for (const element of doc.querySelectorAll('[data-rimba-color-role="frame"],[class*="frame"],[class*="portrait"],[style*="border"]')) {
                if (['IMG','SVG','svg'].includes(element.tagName) || element.closest('button,a,[data-dress-code-display],[data-dress-swatch],[class*="swatch"],[class*="palette"]')) continue;
                const computed = view.getComputedStyle(element);
                borders.push({element,border:computed.borderTopStyle !== 'none' || computed.borderBottomStyle !== 'none',outline:computed.outlineStyle !== 'none'});
            }
            for (const {element,role,previous} of decorations) {
                remember(element, 'filter', `url("#rimba-custom-${role}")${previous && previous !== 'none' ? ' ' + previous : ''}`);
                element.setAttribute('data-rimba-color-applied', role); styledAssets.add(element);
            }
            for (const {element,border,outline} of borders) {
                if (border) remember(element, 'border-color', colors.frame);
                if (outline) remember(element, 'outline-color', colors.frame);
            }
            for (const {element,image,role,hasImage,solid} of backgrounds) {
                if (solid) remember(element,'background-color',colors[role]);
                else if (hasImage) {
                    remember(element,'background-color',colors[role]);
                    remember(element,'background-blend-mode','multiply');
                } else remember(element,'background-image',tintGradient(image,colors[role]));
                element.setAttribute('data-rimba-color-applied',role); styledAssets.add(element);
            }
            for (const {element,value} of shadows) remember(element,'text-shadow',value);
        };
        const observe = () => observer?.observe(doc.body, {childList:true,subtree:true,attributes:true,attributeFilter:['src']});
        return {
            update(style) {
                generation++; queued = false; current = style || {}; observer?.disconnect(); apply();
                if (!Object.keys(colorValues(current)).length || !view.MutationObserver) return;
                observer = new view.MutationObserver(records => {
                    if (queued || !records.some(record => record.type === 'attributes' || [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1 && !node.hasAttribute('data-rimba-color-defs')))) return;
                    queued = true;
                    const revision = generation;
                    view.requestAnimationFrame(() => { if (revision !== generation) return; observer?.disconnect(); apply(); observe(); });
                });
                observe();
            },
            destroy() { generation++; current = {}; observer?.disconnect(); observer = null; restore(); },
        };
    }

    window.RimbaInvitationColors = {mount, colorValues, assetRole, toneMatrix, tintGradient};
    const initial = document.getElementById('rimba-colors-config');
    if (initial) {
        try { const controller = mount(document); controller.update(JSON.parse(initial.textContent)); window.addEventListener('pagehide', () => controller.destroy(), {once:true}); } catch { /* Optional colors never prevent opening the invitation. */ }
    }
})();
