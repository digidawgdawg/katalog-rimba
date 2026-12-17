import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const color = (value, fallback) => /^#[a-f\d]{6}$/i.test(value ?? '') ? value : fallback;

/** Fill a 4:5 thumbnail without stretching or overwriting the original cover. */
export async function buildCatalogThumbnail({key, output, config}, require) {
    const sharp = require('sharp');
    const original = path.join(output, 'catalog-preview.jpg');
    if (!fs.existsSync(original)) return false;
    const colors = config.theme?.colors ?? {};
    const background = color(colors.bg, '#FAF9F6');
    const position = {
        'ivory-bloom-scroll':'north', 'olive-vow-scroll':'north', 'forma-vow-scroll':'north',
        'sage-amour-scroll':'north', 'lentera-xi-scroll':'north', 'prada-melati':'south', 'timeless-romance':'north', 'flower-garden':'north', 'conte-fleuri-scroll':'north', 'orangerie-scroll':'north', 'paon-bordeaux-scroll':'north', 'salvia-scroll':'north',
    }[key] ?? 'centre';
    const destination = path.join(output, 'catalog-thumbnail.jpg');
    const temporary = destination + '.tmp';
    try {
        await sharp(original).resize(1080, 1350, {fit:key === 'bleu-vow-scroll' ? 'contain' : 'cover', position, background}).jpeg({quality:88, mozjpeg:true}).toFile(temporary);
        for (let attempt = 0; ; attempt++) {
            try {
                await fs.promises.rename(temporary, destination);
                break;
            } catch (error) {
                if (!['EPERM', 'EACCES', 'EBUSY'].includes(error.code) || attempt >= 5) throw error;
                await new Promise(resolve => setTimeout(resolve, 50 * 2 ** attempt));
            }
        }
    } finally {
        if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
    }
    return true;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const require = createRequire(new URL('./package.json', import.meta.url));
    const directory = path.join(root, 'resources/invitations/themes');
    const selected = process.argv.slice(2);
    const configs = fs.readdirSync(directory, {recursive:true}).filter(file => file.endsWith('invitation.config.json'));
    const keys = configs.map(file => JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8')).templateId ?? path.basename(path.dirname(file)));
    if (selected.some(key => !keys.includes(key))) throw new Error('Unknown catalog template');
    for (const file of configs) {
        const source = path.join(directory, path.dirname(file));
        const config = JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'));
        const key = config.templateId ?? path.basename(source);
        if (selected.length && !selected.includes(key)) continue;
        const output = path.join(root, 'public/assets/renderers', key);
        const built = await buildCatalogThumbnail({key, output, config}, require);
        console.log(key + (built ? ': catalog thumbnail 1080 x 1350' : ': original cover missing; fallback kept'));
    }
}
