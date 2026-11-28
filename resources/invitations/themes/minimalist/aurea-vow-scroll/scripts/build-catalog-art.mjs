import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const source=fileURLToPath(new URL('../',import.meta.url));
const root=fileURLToPath(new URL('../../../../../../',import.meta.url));
const runtime=createRequire(path.join(root,'resources/js/build/package.json'));
const sharp=runtime('sharp');
const config=JSON.parse(fs.readFileSync(path.join(source,'invitation.config.json'),'utf8'));
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const leaf=(await sharp(path.join(source,'public/images/ivory-foliage.webp')).png().toBuffer()).toString('base64');
const date=new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:config.timeZone}).format(new Date(config.weddingDate)).toLocaleUpperCase('id-ID');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="1350" viewBox="0 0 780 975">
<rect width="780" height="975" fill="${config.theme.colors.bg}"/>
<image x="510" y="-140" width="420" height="420" opacity=".7" xlink:href="data:image/png;base64,${leaf}"/>
<image x="-190" y="760" width="420" height="420" opacity=".55" transform="rotate(195 20 970)" xlink:href="data:image/png;base64,${leaf}"/>
<g transform="translate(374 145) scale(.8)" fill="none" stroke="${config.theme.colors.gold}" stroke-width=".9"><path d="M7 30c10-17 16-19 26-23M13 23C2 18 9 9 15 14c4 3 2 6-2 9Zm6-5C14 7 23 3 26 9c2 4-3 8-7 9Zm2-2c10-4 17 4 10 7-5 2-8-3-10-7ZM12 24c10-4 13 7 7 8-5 1-7-4-7-8Z"/></g>
<g text-anchor="middle" fill="${config.theme.colors.text}">
<text x="390" y="214" font-family="Georgia,serif" font-size="18" letter-spacing="4.2" fill="${config.theme.colors.textMuted}">${escape(config.coverTitle.toLocaleUpperCase('en-GB'))}</text>
<text x="390" y="370" font-family="Segoe Script,cursive" font-style="italic" font-size="94">${escape(config.couple.bride.name)}</text>
<text x="390" y="445" font-family="Georgia,serif" font-style="italic" font-size="40" fill="${config.theme.colors.gold}">&amp;</text>
<text x="390" y="545" font-family="Segoe Script,cursive" font-style="italic" font-size="94">${escape(config.couple.groom.name)}</text>
<text x="390" y="620" font-family="Georgia,serif" font-size="25" letter-spacing="1">${escape(date)}</text>
<path d="M350 680h80" stroke="${config.theme.colors.gold}" stroke-opacity=".5"/>
<text x="390" y="730" font-family="Arial,sans-serif" font-size="19" fill="${config.theme.colors.textMuted}">Kepada yang terkasih</text>
<text x="390" y="775" font-family="Georgia,serif" font-size="23">Keluarga &amp; Sahabat</text>
<rect x="250" y="815" width="280" height="68" rx="3" fill="none" stroke="${config.theme.colors.accent}"/>
<text x="390" y="858" font-family="Arial,sans-serif" font-size="20">Buka Undangan</text></g></svg>`;
const output=path.join(source,'public/catalog-preview.jpg');
await sharp(Buffer.from(svg)).jpeg({quality:91,mozjpeg:true}).toFile(output);
const manifestPath=path.join(source,'assets.manifest.json'),manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
const entry={path:'public/catalog-preview.jpg',source:'Authored SVG stationery composition using the preserved local foliage; reflects the refreshed cover hierarchy, not a browser capture',sha256:createHash('sha256').update(fs.readFileSync(output)).digest('hex'),bytes:fs.statSync(output).size,dimensions:{width:1080,height:1350},transparent:false};
manifest.assets=manifest.assets.filter(asset=>asset.path!==entry.path);manifest.assets.push(entry);
manifest.visualRevision=2;
manifest.designDirection.idea='Handwritten names lead the ivory stationery, with a quiet date and foliage at the corners.';
manifest.designDirection.motion='Visual leaves only: 3.2-3.4s type, 3.8s imagery and ornaments, 240ms maximum stagger; opening handoff, reduced motion and saved-preview support.';
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
console.log('Aurea Vow: refreshed 1080 x 1350 catalog artwork and manifest prepared.');
