/**
 * Packages the Eternal Harmony artwork (assets/eternal-harmony) into public/images and records every
 * piece in assets.manifest.json, which the components read for file names and native sizes.
 *
 * - Raster art is converted to WebP at the supplied dimensions. Both dimensions are checked against
 *   the size the layout needs.
 * - Paintings that have not been rendered yet get a hand-authored vector stand-in (status "placeholder").
 *   Drop the painting into assets/eternal-harmony under the listed name and run this script again:
 *   the manifest then points the template at the painting instead.
 *
 * Run from this folder: node build-assets.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const here = import.meta.dirname;
const root = path.resolve(here, '../../../../..');
const sharp = createRequire(path.join(root, 'resources/js/build/package.json'))('sharp');
const source = path.join(root, 'assets/eternal-harmony');
const output = path.join(here, 'public/images');

const INK = '#17245A', GOLD = '#B8955A', RED = '#A3242E', BLUSH = '#E9B9B4', IVORY = '#FCFAF2';

/** Deterministic pseudo-random numbers, so a rebuild produces byte-identical vectors. */
function seeded(seed) {
    let state = seed;
    return () => ((state = (state * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
const round = value => Math.round(value * 10) / 10;

/** Pagoda of five tiers with upturned eaves, centred on x with its base at y. */
function pagoda(x, y, scale) {
    let markup = '', top = y;
    for (let tier = 0; tier < 5; tier++) {
        const width = (64 - tier * 9) * scale, body = 15 * scale, eave = 10 * scale;
        markup += `<rect x="${round(x - width * 0.32)}" y="${round(top - body)}" width="${round(width * 0.64)}" height="${round(body)}"/>`;
        top -= body;
        markup += `<path d="M${round(x - width / 2 - eave)} ${round(top + 2 * scale)}C${round(x - width / 2)} ${round(top - 1)} ${round(x - width / 4)} ${round(top - 7 * scale)} ${round(x)} ${round(top - 10 * scale)}C${round(x + width / 4)} ${round(top - 7 * scale)} ${round(x + width / 2)} ${round(top - 1)} ${round(x + width / 2 + eave)} ${round(top + 2 * scale)}Z"/>`;
        top -= 8 * scale;
    }
    return markup + `<rect x="${round(x - scale)}" y="${round(top - 22 * scale)}" width="${round(2 * scale)}" height="${round(22 * scale)}"/>`;
}

/** A ridge line from left to right through jittered peaks, closed down to the given floor. */
function ridge(random, { base, height, peaks, floor, width = 1600 }) {
    const step = width / peaks;
    let d = `M0 ${base}`;
    for (let index = 0; index < peaks; index++) {
        const peakX = step * index + step * (0.35 + random() * 0.3), peakY = base - height * (0.45 + random() * 0.55);
        const endX = step * (index + 1), endY = base - height * random() * 0.25;
        d += `C${round(peakX - step * 0.28)} ${round(base - height * 0.2)} ${round(peakX - step * 0.12)} ${round(peakY)} ${round(peakX)} ${round(peakY)}`;
        d += `S${round(endX - step * 0.2)} ${round(endY)} ${round(endX)} ${round(endY)}`;
    }
    return `${d}V${floor}H0Z`;
}

function inkLandscape() {
    const random = seeded(17);
    const far = ridge(random, { base: 520, height: 230, peaks: 5, floor: 900 });
    const mid = ridge(random, { base: 610, height: 170, peaks: 4, floor: 900 });
    const ripples = Array.from({ length: 26 }, (_, index) => {
        const y = 712 + (index % 9) * 13, x = 120 + random() * 1360, w = 40 + random() * 120;
        return `<path d="M${round(x)} ${y}h${round(w)}"/>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
<defs>
<filter id="soft" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="mist" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
<linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="${INK}" stop-opacity=".26"/><stop offset=".72" stop-color="${INK}" stop-opacity="0"/></linearGradient>
<linearGradient id="mid" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="${INK}" stop-opacity=".5"/><stop offset=".8" stop-color="${INK}" stop-opacity="0"/></linearGradient>
<linearGradient id="near" x1="0" y1="0" x2="0" y2="1"><stop offset=".62" stop-color="${INK}" stop-opacity=".78"/><stop offset=".9" stop-color="${INK}" stop-opacity=".08"/></linearGradient>
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff"/><stop offset=".86" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="edges"><rect width="1600" height="900" fill="url(#fade)"/></mask>
</defs>
<g mask="url(#edges)">
<path d="${far}" fill="url(#far)" filter="url(#soft)"/>
<ellipse cx="520" cy="560" rx="420" ry="46" fill="${IVORY}" opacity=".85" filter="url(#mist)"/>
<path d="${mid}" fill="url(#mid)" filter="url(#soft)"/>
<g fill="${INK}" opacity=".72">${pagoda(1185, 520, 1.15)}</g>
<ellipse cx="1120" cy="640" rx="480" ry="40" fill="${IVORY}" opacity=".9" filter="url(#mist)"/>
<path d="M0 640C90 610 170 574 250 590S360 650 430 700C300 712 140 716 0 712Z" fill="url(#near)"/>
<path d="M1600 650C1520 620 1440 600 1360 624S1240 676 1190 704C1320 716 1480 718 1600 714Z" fill="url(#near)"/>
<g stroke="${INK}" stroke-opacity=".22" stroke-width="2" stroke-linecap="round">${ripples}</g>
<g fill="${INK}" opacity=".8"><path d="M690 772C730 790 840 790 890 772L872 786C840 798 742 798 708 786Z"/><path d="M752 772C760 750 800 744 820 752L824 772Z" opacity=".75"/><circle cx="846" cy="752" r="5"/><path d="M842 757L848 772H838Z"/><path d="M858 746L900 800" stroke="${INK}" stroke-width="2.4"/></g>
<g stroke="${INK}" stroke-opacity=".35" stroke-width="1.6" fill="none"><path d="M1290 300q10-8 20 0q10-8 20 0"/><path d="M1340 330q7-6 14 0q7-6 14 0"/><path d="M1250 340q6-5 12 0q6-5 12 0"/></g>
</g>
</svg>`;
}

function inkMountains() {
    const random = seeded(41);
    const layers = [
        { base: 380, height: 260, peaks: 5, opacity: 0.22 },
        { base: 430, height: 200, peaks: 6, opacity: 0.38 },
        { base: 480, height: 150, peaks: 7, opacity: 0.6 },
    ];
    const paths = layers.map((layer, index) => `<path d="${ridge(random, { ...layer, floor: 600 })}" fill="url(#ridge${index})" filter="url(#soft)"/>`).join('');
    const gradients = layers.map((layer, index) => `<linearGradient id="ridge${index}" x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stop-color="${INK}" stop-opacity="${layer.opacity}"/><stop offset="1" stop-color="${INK}" stop-opacity="0"/></linearGradient>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 600" width="1600" height="600">
<defs><filter id="soft" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="2.5"/></filter>${gradients}
<filter id="mist" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="18"/></filter></defs>
${paths}
<ellipse cx="800" cy="470" rx="700" ry="34" fill="${IVORY}" opacity=".75" filter="url(#mist)"/>
</svg>`;
}

/** Ruyi clouds: a union of lobes drawn twice (gold outline underneath, ivory fill on top) plus curled tails. */
function cloudMotif(x, y, scale, flip = false) {
    const lobes = [[0, 0, 46], [52, -18, 40], [98, 4, 34], [-46, 10, 32], [136, 20, 22]];
    const circles = fill => lobes.map(([cx, cy, r]) => `<circle cx="${round(cx)}" cy="${round(cy)}" r="${r}" fill="${fill}"/>`).join('');
    const curls = lobes.slice(0, 4).map(([cx, cy, r]) => `<path d="M${round(cx - r * 0.45)} ${round(cy + r * 0.2)}a${round(r * 0.42)} ${round(r * 0.42)} 0 1 1 ${round(r * 0.6)} ${round(r * 0.32)}a${round(r * 0.22)} ${round(r * 0.22)} 0 1 1 -${round(r * 0.3)} -${round(r * 0.22)}"/>`).join('');
    const tail = '<path d="M-78 34C-130 40-170 24-196 2" stroke-width="7"/>';
    return `<g transform="translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})">
<g stroke="${GOLD}" stroke-width="10">${circles(GOLD)}</g>
<g>${circles(IVORY)}</g>
<g fill="none" stroke="${GOLD}" stroke-width="4" stroke-linecap="round">${curls}${tail}</g>
</g>`;
}

function xiangyun() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 600" width="1600" height="600">
<defs><filter id="wash" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="30"/></filter></defs>
<ellipse cx="800" cy="330" rx="640" ry="150" fill="${BLUSH}" opacity=".35" filter="url(#wash)"/>
${cloudMotif(330, 360, 1.9)}${cloudMotif(1270, 330, 1.7, true)}${cloudMotif(780, 420, 1.25)}${cloudMotif(560, 210, 0.9, true)}${cloudMotif(1060, 190, 0.85)}
</svg>`;
}

/** Five rounded petals with a gold heart; opacity varies so the spray reads as painted rather than stamped. */
function blossom(x, y, r, random, open = true) {
    const rotation = random() * 72, petals = Array.from({ length: 5 }, (_, index) => {
        const angle = ((rotation + index * 72) * Math.PI) / 180;
        return `<circle cx="${round(x + Math.cos(angle) * r * 0.62)}" cy="${round(y + Math.sin(angle) * r * 0.62)}" r="${round(r * 0.52)}"/>`;
    }).join('');
    if (!open) return `<circle cx="${x}" cy="${y}" r="${round(r * 0.45)}" fill="${RED}" opacity=".85"/>`;
    const stamens = Array.from({ length: 7 }, (_, index) => {
        const angle = (index / 7) * Math.PI * 2;
        return `<path d="M${x} ${y}l${round(Math.cos(angle) * r * 0.5)} ${round(Math.sin(angle) * r * 0.5)}"/>`;
    }).join('');
    return `<g fill="${random() > 0.4 ? RED : '#C4505A'}" opacity="${round(0.78 + random() * 0.2)}">${petals}</g><g stroke="${GOLD}" stroke-width="1.6">${stamens}</g><circle cx="${x}" cy="${y}" r="${round(r * 0.18)}" fill="${GOLD}"/>`;
}

function plumBranch() {
    const random = seeded(5);
    const trunk = 'M332 1600C322 1450 360 1330 330 1210S250 1010 290 880S410 700 380 560S300 360 340 240S420 90 400 0';
    const twigs = [
        'M318 1250C250 1210 180 1200 110 1150', 'M300 960C380 920 450 900 520 840', 'M300 860C230 820 190 760 150 700',
        'M376 620C440 590 480 540 510 480', 'M330 420C270 390 230 340 210 280', 'M370 180C420 150 450 110 470 60',
    ];
    const spots = [[110, 1150, 26], [170, 1185, 20], [520, 840, 28], [470, 878, 18], [150, 700, 24], [205, 760, 17], [510, 480, 26], [455, 560, 19], [210, 280, 24], [262, 352, 18], [470, 60, 22], [425, 130, 17], [348, 1050, 21], [320, 720, 19], [388, 300, 18]];
    const buds = [[90, 1120], [540, 810], [130, 676], [530, 452], [190, 252], [482, 36], [240, 1190], [506, 600]];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 1600" width="600" height="1600">
<defs><filter id="ink"><feGaussianBlur stdDeviation=".6"/></filter></defs>
<g fill="none" stroke="#2A2230" stroke-linecap="round" filter="url(#ink)"><path d="${trunk}" stroke-width="22"/><path d="${trunk}" stroke="#4A3B44" stroke-width="9" opacity=".6"/>${twigs.map(d => `<path d="${d}" stroke-width="9"/>`).join('')}</g>
${spots.map(([x, y, r]) => blossom(x, y, r, random)).join('')}
${buds.map(([x, y]) => blossom(x, y, 16, random, false)).join('')}
</svg>`;
}

/**
 * Raster art from the shared asset sheet. `required` is the size the layout needs for a 3x phone screen;
 * anything smaller ships as "low-res" so the remaining re-render work stays on record.
 */
const rasters = [
    { id: 'gate-left', required: [640, 1200], description: 'Left leaf of a red lacquered moon-gate door with gold lattice' },
    { id: 'gate-right', required: [640, 1200], description: 'Right leaf of the same door' },
    { id: 'moon-frame', required: [1000, 1100], description: 'Gold moon-gate frame with a round photo window' },
    { id: 'lattice-frame', required: [900, 1200], description: 'Gold lattice portrait frame' },
    { id: 'lattice-corner', required: [800, 850], description: 'Gold lattice corner ornament' },
    { id: 'peony-left', required: [1000, 800], description: 'Red and blush peony spray, leaning right' },
    { id: 'peony-right', required: [1000, 800], description: 'Red and blush peony spray, leaning left' },
    { id: 'crane-pair', required: [1000, 750], description: 'Two cranes in flight with a cloud wisp' },
    { id: 'cloud-divider', required: [1200, 250], description: 'Gold auspicious-cloud divider' },
    { id: 'tea-set', required: [900, 700], description: 'Porcelain tea set for the tea ceremony' },
    { id: 'lantern', required: [500, 860], description: 'Red silk lantern with gold tassel' },
    { id: 'hongbao', required: [1000, 680], description: 'Red envelope with gold seal' },
];

/** Four paintings have vector stand-ins for source packages without the corresponding raster. */
const paintings = [
    { id: 'ink-landscape', required: [1600, 1100], draw: inkLandscape, priority: 'required', description: 'Ink-wash lake with pagoda, boat and mist, fading to transparency at the top and bottom' },
    { id: 'ink-mountains', required: [1600, 600], draw: inkMountains, priority: 'required', description: 'Wide band of layered ink mountains' },
    { id: 'xiangyun', required: [1600, 700], draw: xiangyun, priority: 'required', description: 'Layered ruyi clouds over a blush moon wash' },
    { id: 'plum-branch', required: [600, 1600], draw: plumBranch, priority: 'required', description: 'Tall plum-blossom branch, red flowers on dark ink wood' },
    { id: 'floral-corner-left', required: [1000, 1000], description: 'Lower-left corner of peonies and chrysanthemums' },
    { id: 'floral-corner-right', required: [1000, 1000], description: 'Lower-right corner of peonies and chrysanthemums' },
    { id: 'lotus-cluster', required: [1200, 800], description: 'Pink lotus blossoms, a bud and broad jade leaves' },
    { id: 'gold-pine', required: [1000, 1000], description: 'Antique gold pine engraved with fine bark and needles' },
];

const sha = buffer => createHash('sha256').update(buffer).digest('hex').slice(0, 16);
fs.mkdirSync(output, { recursive: true });
const records = [];

async function packageRaster(item, input, quality) {
    const image = sharp(input);
    const { width, height, hasAlpha } = await image.metadata();
    if (!hasAlpha) throw new Error(`${item.id} must keep its transparent background`);
    const buffer = await image.webp({ quality, alphaQuality: 100, effort: 6 }).toBuffer();
    fs.writeFileSync(path.join(output, `${item.id}.webp`), buffer);
    const [requiredWidth, requiredHeight] = item.required;
    records.push({
        id: item.id,
        file: `images/${item.id}.webp`,
        width,
        height,
        kind: 'raster',
        status: width >= requiredWidth && height >= requiredHeight ? 'ok' : 'low-res',
        required: item.required,
        priority: item.priority,
        sha256: sha(buffer),
        description: item.description,
    });
}

for (const item of rasters) {
    const input = path.join(source, `${item.id}.png`);
    if (!fs.existsSync(input)) throw new Error(`Missing source artwork: ${path.relative(root, input)}`);
    await packageRaster(item, input, 92);
}

for (const item of paintings) {
    const rendered = ['png', 'webp'].map(extension => path.join(source, `${item.id}.${extension}`)).find(file => fs.existsSync(file));
    if (rendered) {
        await packageRaster(item, rendered, 86);
        fs.rmSync(path.join(output, `${item.id}.svg`), { force: true });
        continue;
    }
    if (!item.draw) throw new Error(`Missing source artwork: ${item.id}`);
    const markup = item.draw().replace(/\n/g, '');
    const [width, height] = /viewBox="0 0 (\d+) (\d+)"/.exec(markup).slice(1).map(Number);
    fs.writeFileSync(path.join(output, `${item.id}.svg`), markup);
    records.push({ id: item.id, file: `images/${item.id}.svg`, width, height, kind: 'vector', status: 'placeholder', required: item.required, priority: item.priority, sha256: sha(markup), description: `${item.description} (vector stand-in drawn by build-assets.mjs)` });
}

const manifest = {
    templateId: 'eternal-harmony',
    generatedBy: 'build-assets.mjs',
    source: 'assets/eternal-harmony',
    note: 'Components read file names and native sizes from here. "low-res" and "placeholder" entries are waiting for re-renders at the required size.',
    assets: records,
};
fs.writeFileSync(path.join(here, 'assets.manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
const pending = records.filter(record => record.status !== 'ok');
console.log(`Eternal Harmony: ${records.length} assets packaged, ${pending.length} waiting for re-render (${pending.map(record => record.id).join(', ')})`);
