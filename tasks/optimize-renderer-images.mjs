/**
 * Re-encode heavy WebP artwork that invitation masters actually reference.
 *
 * Every master reads inside a column of at most ~470 CSS px (phone and desktop alike), so 1400 px
 * covers a 3x screen. A file is replaced only when it saves at least 15% and the premultiplied
 * colour + alpha PSNR stays at or above 38 dB; otherwise the original bytes stay untouched.
 * Matching assets.manifest.json entries receive the new bytes, sha256 and dimensions.
 *
 * Default mode only reports. Pass --write to apply, and optional template ids to limit the run.
 *   node tasks/optimize-renderer-images.mjs [--write] [template-id ...]
 */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sharp = createRequire(path.join(root, 'resources/js/build/package.json'))('sharp');
const args = process.argv.slice(2), write = args.includes('--write'), only = new Set(args.filter(arg => !arg.startsWith('--')));
const MAX_WIDTH = 1400, MIN_BYTES = 200 * 1024, MIN_SAVING = .15, MIN_PSNR = 38;
const ATTEMPTS = [{quality:80, alphaQuality:85}, {quality:86, alphaQuality:90}];
const hash = buffer => createHash('sha256').update(buffer).digest('hex');
const filesUnder = directory => fs.existsSync(directory) ? fs.readdirSync(directory, {recursive:true}).map(String).filter(name => fs.statSync(path.join(directory, name)).isFile()) : [];
const themeDirectories = () => {
    const themes = path.join(root, 'resources/invitations/themes');
    return fs.readdirSync(themes).flatMap(category => fs.statSync(path.join(themes, category)).isDirectory() ? fs.readdirSync(path.join(themes, category)).map(name => path.join(themes, category, name)) : [])
        .filter(directory => fs.statSync(directory).isDirectory()).sort();
};

/** Text a built renderer can request an image by: bundle, styles, cover page, manifest and sample config. */
function referenceText(themeDirectory, key) {
    const built = path.join(root, 'public/assets/renderers', key);
    return ['renderer.js', 'renderer.css', 'catalog-cover.html', 'renderer.json'].map(name => path.join(built, name))
        .concat(path.join(themeDirectory, 'invitation.config.json'))
        .filter(file => fs.existsSync(file)).map(file => fs.readFileSync(file, 'utf8')).join('\n');
}

/** Peak signal-to-noise over premultiplied RGB plus alpha, so invisible colour under transparency is ignored. */
async function psnr(original, candidate, width) {
    const read = async input => (await sharp(input).resize({width, withoutEnlargement:true}).ensureAlpha().raw().toBuffer({resolveWithObject:true}));
    const a = await read(original), b = await read(candidate);
    if (a.info.width !== b.info.width || a.info.height !== b.info.height) return 0;
    let squared = 0;
    for (let index = 0; index < a.data.length; index += 4) {
        const alphaA = a.data[index + 3] / 255, alphaB = b.data[index + 3] / 255;
        for (let channel = 0; channel < 3; channel++) {
            const difference = a.data[index + channel] * alphaA - b.data[index + channel] * alphaB;
            squared += difference * difference;
        }
        const alphaDifference = a.data[index + 3] - b.data[index + 3];
        squared += alphaDifference * alphaDifference;
    }
    const mse = squared / a.data.length;
    return mse === 0 ? Infinity : 10 * Math.log10(255 * 255 / mse);
}

function updateManifest(themeDirectory, relative, buffer, metadata) {
    const file = path.join(themeDirectory, 'assets.manifest.json');
    if (!fs.existsSync(file)) return false;
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
    let changed = false;
    for (const entry of manifest.assets ?? []) {
        if (entry?.path !== relative) continue;
        entry.bytes = buffer.length;entry.sha256 = hash(buffer);
        if (entry.dimensions) entry.dimensions = {...entry.dimensions, width:metadata.width, height:metadata.height};
        if ('width' in entry) entry.width = metadata.width;
        if ('height' in entry) entry.height = metadata.height;
        changed = true;
    }
    if (changed && write) fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
    return changed;
}

let before = 0, after = 0;
for (const themeDirectory of themeDirectories()) {
    const key = path.basename(themeDirectory);
    if (only.size && !only.has(key)) continue;
    if (!fs.existsSync(path.join(root, 'public/assets/renderers', key, 'renderer.js'))) continue;
    const references = referenceText(themeDirectory, key);
    for (const relativeFile of filesUnder(path.join(themeDirectory, 'public')).filter(name => name.endsWith('.webp')).map(name => path.join('public', name)).sort()) {
        const file = path.join(themeDirectory, relativeFile), original = fs.readFileSync(file);
        if (!references.includes(path.basename(file))) continue;
        const metadata = await sharp(original).metadata();
        if (original.length < MIN_BYTES && metadata.width <= MAX_WIDTH) continue;
        if ((metadata.pages ?? 1) > 1) continue;
        const width = Math.min(metadata.width, MAX_WIDTH);
        let chosen = null;
        for (const attempt of ATTEMPTS) {
            const candidate = await sharp(original).resize({width, withoutEnlargement:true}).webp({...attempt, effort:6, smartSubsample:true}).toBuffer();
            if (candidate.length > original.length * (1 - MIN_SAVING)) break;
            const score = await psnr(original, candidate, width);
            if (score >= MIN_PSNR) {chosen = {candidate, score, attempt};break;}
        }
        const label = `${key}/${relativeFile}`;
        if (!chosen) {console.log(`keep   ${label} (${Math.round(original.length / 1024)} KB)`);continue;}
        const output = await sharp(chosen.candidate).metadata();
        before += original.length;after += chosen.candidate.length;
        console.log(`${write ? 'write ' : 'would '} ${label}: ${Math.round(original.length / 1024)} -> ${Math.round(chosen.candidate.length / 1024)} KB, ${metadata.width} -> ${output.width} px, q${chosen.attempt.quality}, ${chosen.score.toFixed(1)} dB`);
        if (write) fs.writeFileSync(file, chosen.candidate);
        updateManifest(themeDirectory, relativeFile, chosen.candidate, output);
    }
}
console.log(`${write ? 'Saved' : 'Would save'} ${Math.round((before - after) / 1024)} KB (${Math.round(before / 1024)} -> ${Math.round(after / 1024)} KB).`);
