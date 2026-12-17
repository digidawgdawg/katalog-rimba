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

/** Entrance budgets per asset kind: [shortest, usual, longest] in milliseconds, before a category's tempo. */
const ENTRANCE_BUDGETS = {text:[680, 780, 900], link:[620, 700, 820], photo:[950, 1100, 1300], video:[950, 1100, 1300], ornament:[1100, 1350, 1600], line:[1000, 1200, 1400]};
export const ENTRANCE_STAGGER = {minimum:50, usual:70, maximum:90, maxDelay:480};

const CATEGORY_TEMPLATES = {
    adat:['dayak','eternal-harmony','insang-kencana','joglo-sogan','laras-pradipta','lentera-xi-scroll','melayu','nusa-pranaya','pinto-seulanga-scroll','prada-melati','sagara-pasundan','serambi-kencana','warm-narrative'],
    elegant:['amour-lace-scroll','arum-velours','bleu-vow-scroll','cherie-rouge-scroll','maison-monochrome-scroll','olive-vow-scroll','perle-azure-scroll','sage-amour-scroll','sienna-tapestry','swan-reverie-scroll','timeless-romance','twilight-castle','villa-serene-scroll'],
    floral:['bleuet-jardin-scroll','celeste-amour','conte-fleuri-scroll','emerald-bloom-scroll','fleur-de-givre','flower-garden','jardin-reverie-scroll','jardin-soleil','orangerie-scroll','paon-bordeaux-scroll','pavilion-romance','roseraie-scroll','salvia-scroll','soft-bloom','violette-lettre'],
    minimalist:['aurea-vow-scroll','clair-obscur-scroll','elan-noir','forma-vow-scroll','ivory-bloom-scroll','linen-letter','linen-vow-scroll','lumiere-note-scroll','minimalis-burgundy','modern-editorial-slideshow','noir-vow','vellum-vow-scroll'],
};

/**
 * How each category moves. `rise` is the soft entrance per asset kind; `botanical` (floral) unfurls
 * flowers from their stem; `divider` (adat) opens wide symmetric motifs from their centre;
 * `revealCap` is the longest a template's own block reveal may take, delay included.
 */
const CHARACTERS = {
    floral:{tempo:1, stagger:70, revealCap:1300,
        rise:{text:{translate:'12px', blur:'3px'}, link:{translate:'10px'}, photo:{translate:'10px', scale:'.97', blur:'6px'}, video:{translate:'10px', scale:'.985'}, ornament:{translate:'8px', scale:'.96'}},
        botanical:{translate:'6px', scale:'.92', rotate:'-3deg', origin:'50% 100%'}},
    elegant:{tempo:1.1, stagger:80, revealCap:1300,
        rise:{text:{translate:'8px', blur:'5px'}, link:{translate:'8px'}, photo:{translate:'8px', scale:'.98', blur:'8px'}, video:{translate:'8px', scale:'.985'}, ornament:{scale:'.985'}}},
    adat:{tempo:1.15, stagger:80, revealCap:1500,
        rise:{text:{translate:'10px', blur:'2px'}, link:{translate:'10px'}, photo:{translate:'10px', scale:'.98', blur:'4px'}, video:{translate:'10px', scale:'.985'}, ornament:{translate:'6px', scale:'.97'}},
        divider:true},
    minimalist:{tempo:.85, stagger:50, revealCap:1000,
        rise:{text:{translate:'8px'}, link:{translate:'6px'}, photo:{translate:'8px', scale:'.99'}, video:{translate:'8px'}, ornament:{}}},
};

export function motionCategory(templateId) {
    return Object.keys(CATEGORY_TEMPLATES).find(category => CATEGORY_TEMPLATES[category].includes(templateId)) ?? 'floral';
}
export function motionCharacter(templateId) {
    return CHARACTERS[motionCategory(templateId)];
}

/**
 * Template tokens give each master a slightly different tempo, but every entrance stays short:
 * a guest scrolling at reading pace must never meet half-revealed copy or artwork.
 */
export function resolveMotionTiming(properties, kind = 'ornament', character = CHARACTERS.floral) {
    const entries = Object.entries(properties);
    const time = value => /^\d*\.?\d+(?:ms|s)$/.test(value?.trim()) ? parseFloat(value) * (value.trim().endsWith('ms') ? 1 : 1000) : 0;
    const find = pattern => entries.find(([key, value]) => pattern.test(key) && time(value) > 0)?.[1];
    const preferred = kind === 'photo' || kind === 'video' ? /-photo-(?:time|duration)$/ : kind === 'text' || kind === 'link' ? /-(?:type|copy)-(?:time|duration)$/ : /-ornament-(?:time|duration)$/;
    const token = time(find(preferred) ?? find(/-(?:reveal|type|copy)-(?:time|duration)$/) ?? find(/-(?:elegant|[a-z]{2})-duration$/));
    // Lines keep one speed everywhere: rundown dots are timed against the ink's constant pace.
    const tempo = kind === 'line' ? 1 : character.tempo;
    const [shortest, usual, longest] = (ENTRANCE_BUDGETS[kind] ?? ENTRANCE_BUDGETS.ornament).map(value => value * tempo);
    // Template tokens were authored for whole-block reveals (1.5–4s); half of one suits a single asset.
    // Looping tokens such as Roseraie's 44s gallery clock are clamped like any other.
    const duration = Math.round(token ? Math.min(longest, Math.max(shortest, token * .5 * tempo)) : usual);
    const ease = entries.find(([key, value]) => /-(?:reveal-)?ease$/.test(key) && /^(?:cubic-bezier\([\d., -]+\)|ease(?:-in|-out|-in-out)?|linear)$/.test(value.trim()))?.[1] || 'cubic-bezier(.22,1,.36,1)';
    const staggerToken = time(find(/-stagger(?:-time|-duration)?$/));
    const stagger = staggerToken ? Math.min(ENTRANCE_STAGGER.maximum, Math.max(ENTRANCE_STAGGER.minimum, staggerToken)) : character.stagger;
    return {duration, ease, stagger, maxDelay:ENTRANCE_STAGGER.maxDelay};
}

/** Playback rate that fits a template's own block reveal inside its category's cap; 1 leaves it alone. */
export function revealPlaybackRate(duration, delay, cap) {
    const total = (Number(duration) || 0) + (Number(delay) || 0);
    return total > cap ? total / cap : 1;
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
