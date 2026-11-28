const hex = value => typeof value === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value.trim());
const hasSample = value => Array.isArray(value) ? value.some(hasSample) : value?.props ? hex(value.props.color) || Object.entries(value.props.style ?? {}).some(([key, color]) => /background|^--/i.test(key) && hex(color)) || /(?:fabric|cloth|swatch|ribbon)/i.test(value.props.className ?? '') || hasSample(value.props.children) : false;
const paletteLabel = value => typeof value === 'string' && /^(?:Pilih warna busana|Choose (?:a dress code color|an? (?:attire|outfit) colou?r)|Choose your shade)$/.test(value) ? value.startsWith('Pilih') ? 'Palet warna busana' : 'Dress code palette' : value;

/** Convert the old palette action to a display element before React attaches event handlers. */
export function dressSwatchElement(type, props, {cloneElement, isValidElement}) {
    if (!props) return {type, props};
    if (props.role === 'status' && /(?:attire|dress|palette|atelier)-(?:selection|feedback|status)/.test(props.className ?? '')) return {type:null, props:null};
    props = {...props, children:paletteLabel(props.children), ...(props['aria-label'] ? {'aria-label':paletteLabel(props['aria-label'])} : {})};
    if (type !== 'button' || !Object.hasOwn(props, 'aria-pressed') || !hasSample({props})) return {type, props};
    const next = Object.fromEntries(Object.entries(props).filter(([name]) => !/^on[A-Z]/.test(name) && !['type','disabled','tabIndex','aria-pressed','aria-label','role','name','value','title'].includes(name)));
    const prune = value => {
        if (hex(value)) return null;
        if (Array.isArray(value)) return value.map((child,index) => {
            const next = prune(child);
            return isValidElement(next) && next.key === null ? cloneElement(next, {key:'rimba-swatch-'+index}) : next;
        });
        if (!isValidElement(value)) return value;
        if (hex(value.props.children)) return null;
        if (/(?:^|[-_ ])(?:check|selected|selection)(?:$|[-_ ])/i.test(value.props.className ?? '')) return null;
        if (value.type === 'svg' && /^(?:0 0 (?:18 18|20 20))$/.test(value.props.viewBox ?? '')) return null;
        if (value.type === 'i' && value.props.children === '\u2713') return null;
        return cloneElement(value, {}, prune(value.props.children));
    };
    next.children = prune(props.children);
    next['data-dress-swatch'] = 'true';
    return {type:'div', props:next};
}

/** Both tags share the same theme-owned sizing while templates migrate to static swatches. */
export function dressCodeStyles(css) {
    return css.replace(/([^{}]+)\{/g, (match, selector) => /swatch|palette|attire|dresscode/i.test(selector) && !selector.trim().startsWith('@') ? selector.replace(/\bbutton\b/g, ':is(button,[data-dress-swatch])')+'{' : match);
}
