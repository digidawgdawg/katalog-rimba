let overrides = Object.create(null);
export function setInvitationTextOverrides(value) {
    const next = Object.create(null);
    if (value && typeof value === 'object' && !Array.isArray(value)) {
        for (const [original, replacement] of Object.entries(value)) {
            if (typeof replacement === 'string' && replacement.trim() && replacement.length <= 1500) next[original] = replacement;
        }
    }
    overrides = next;
}
export function invitationText(value) {
    return typeof value === 'string' && Object.hasOwn(overrides, value) ? overrides[value] : value;
}
export function editableHostProps(type, props) {
    if (!props || ['script', 'style'].includes(type)) return props;
    const next = {...props};
    if (Array.isArray(next.children)) next.children = next.children.map(invitationText);
    else next.children = invitationText(next.children);
    for (const key of ['title', 'placeholder', 'aria-label', 'alt']) if (typeof next[key] === 'string') next[key] = invitationText(next[key]);
    return next;
}
