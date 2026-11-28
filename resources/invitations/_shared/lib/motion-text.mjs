const textOf = value => typeof value === 'string' || typeof value === 'number' ? String(value) : Array.isArray(value) ? value.map(textOf).join('') : value?.props ? textOf(value.props.children) : '';

export function motionWords(value) {
    const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, {granularity:'grapheme'}) : null;
    return String(value).split(/(\s+)/u).map(word => !word.trim() ? word : /[\p{Script=Arabic}\p{Script=Devanagari}\p{Script=Thai}]/u.test(word) ? [word] : segmenter ? [...segmenter.segment(word)].map(item => item.segment) : Array.from(word));
}

/** Split authored heading text in React's own tree, preserving updates, names and accessible reading order. */
export function motionHeadingProps(type, props, {jsx, cloneElement, isValidElement}) {
    const tag = typeof type === 'string' ? type : type?.[Symbol.for('motionComponentSymbol')];
    if (!['h1','h2'].includes(tag) || !props || props['data-motion-typography']) return props;
    const label = textOf(props.children);
    if (!label.trim()) return props;
    function split(value, path = 'text') {
        if (typeof value === 'string' || typeof value === 'number') {
            return motionWords(value).map((word, index) => {
                if (typeof word === 'string') return word;
                return jsx('rimba-word', {style:{display:'inline-block',maxWidth:'100%'}, children:word.map((letter, position) => jsx('rimba-letter', {'data-motion-letter':'', 'aria-hidden':true, style:{display:'inline-block',whiteSpace:'pre'}, children:letter}, path+'-'+index+'-'+position))}, path+'-'+index);
            });
        }
        if (Array.isArray(value)) return value.map((child, index) => split(child, path+'-'+index));
        if (isValidElement(value) && ['span','em','strong','i','b'].includes(value.type)) return cloneElement(value, {}, split(value.props.children, path+'-child'));
        return value;
    }
    return {...props, 'aria-label':props['aria-label'] || label, 'data-motion-typography':'true', children:split(props.children)};
}
