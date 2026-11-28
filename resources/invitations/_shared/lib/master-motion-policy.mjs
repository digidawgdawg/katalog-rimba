export const MASTER_MOTION_EXCLUSIONS = [];
export const shouldApplyMasterMotion = id => typeof id === 'string' && /^[a-z][a-z0-9-]+$/.test(id) && !MASTER_MOTION_EXCLUSIONS.includes(id);

/** Compare stacking contexts lexicographically; a child's z-index cannot escape its parent. */
export function orderPaintedAssets(assets) {
    return [...assets].sort((a, b) => {
        for (let i = 0; i < Math.max(a.path.length, b.path.length); i++) {
            const difference = (a.path[i] ?? 0) - (b.path[i] ?? 0);
            if (difference) return difference;
        }
        return a.index - b.index;
    });
}

export function resolveMotionTiming(properties, kind = 'ornament', templateId) {
    const entries = Object.entries(properties);
    const time = value => /^\d*\.?\d+(?:ms|s)$/.test(value?.trim()) ? parseFloat(value) * (value.trim().endsWith('ms') ? 1 : 1000) : 0;
    const find = pattern => entries.find(([key, value]) => pattern.test(key) && time(value) > 0)?.[1];
    const preferred = kind === 'photo' || kind === 'video' ? /-photo-(?:time|duration)$/ : kind === 'text' || kind === 'link' ? /-(?:type|copy)-(?:time|duration)$/ : /-ornament-(?:time|duration)$/;
    // 720ms is the existing shared elegant-copy preset, used only without a template token.
    const original = time(find(preferred) ?? find(/-(?:reveal|type|copy)-(?:time|duration)$/) ?? find(/-(?:elegant|[a-z]{2})-duration$/)) || 720;
    const minimum = kind === 'text' || kind === 'link' ? 2800 : kind === 'photo' || kind === 'video' ? 3400 : 4200;
    const duration = Math.max(minimum, original * 1.25);
    const ease = entries.find(([key, value]) => /-(?:reveal-)?ease$/.test(key) && /^(?:cubic-bezier\([\d., -]+\)|ease(?:-in|-out|-in-out)?|linear)$/.test(value.trim()))?.[1] || 'cubic-bezier(.22,1,.36,1)';
    // Roseraie's 44s photo token controls the gallery loop, not an entrance.
    // Match the other floral masters while bounding the queue separately from ambient loops.
    if (templateId === 'roseraie-scroll' && kind !== 'line') {
        const durations = {text:2800, link:300, photo:3400, video:3400, ornament:4200};
        return {duration:durations[kind] ?? 4200, ease, stagger:120, maxDelay:720};
    }
    return {duration, ease, stagger:Math.max(240, time(find(/-stagger(?:-time|-duration)?$/)) * 1.35)};
}

const sections = ['cover','greeting','couple','video','lovestory','akad','resepsi','dresscode','gallery','rsvp','gift','rundown','agenda','turut','closing'];
export function masterSectionId(value) {
    return sections.find(id => value === id || value?.endsWith('-' + id)) ?? 'undangan';
}
export function buildMasterFailureReport(templateId, section, kind, time = new Date().toISOString()) {
    const template = /^[a-z][a-z0-9-]{0,79}$/.test(templateId) ? templateId : 'undangan';
    const code = kind === 'rsvp' ? 'RIMBA_RSVP' : kind === 'media' ? 'RIMBA_MEDIA' : 'RIMBA_RENDER';
    return `Laporan gangguan undangan\nTemplate: ${template}\nBagian: ${masterSectionId(section)}\nKode: ${code}\nWaktu: ${time}`;
}
export function masterWhatsappUrl(number, report) {
    if (typeof number !== 'string') return null;
    const digits = number.replace(/[ ()-]/g, '').replace(/^\+/, '');
    return /^[1-9]\d{7,14}$/.test(digits) ? `https://wa.me/${digits}?text=${encodeURIComponent(report)}` : null;
}
