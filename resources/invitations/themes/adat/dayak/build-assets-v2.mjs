import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const theme=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(theme,'../../../../..');
const runtime=createRequire(path.join(root,'resources/js/build/package.json'));
const sharp=runtime('sharp');
const definitions=[
  {
    "name": "dayak-opening-v2",
    "width": 1024,
    "height": 1536,
    "alpha": false,
    "prompt": "Use case: illustration-story. Asset type: one final full-bleed portrait 2:3 background painting for a Dayak-inspired wedding invitation from Rimba. Original sophisticated fine-art cinematic illustration of a quiet Borneo riverside and rainforest garden at warm dawn, painted with delicate textures and natural atmospheric depth. One modest elongated timber Rumah Betang inspired longhouse on stilts sits far across the river in the LOWER QUARTER, warm timber, softly lit windows, subtle small hornbill-inspired roof finials. Rich layered tropical rainforest and slender palm fronds grow naturally from the FAR LEFT and FAR RIGHT edges, with a few ivory orchid blossoms and deep russet leaves near the lower corners. Centre and upper 65 percent are soft misty dark espresso / warm umber negative space with low detail, intended for separately rendered wedding names and one real portrait photo. Existing theme palette: espresso #211A16, warm ivory #F7F0E4, muted antique brass #DEBD7E, discreet oxblood #612B25 and forest olive. Natural sunrise light reflected in the river at the bottom, quiet and romantic, not a bright fantasy palace. A single tiny pair of hornbills flies in the distant upper side sky, not in the centre text area. Entire canvas painted edge to edge. No frame, no carved gateway, no pillars, no large mask or face, no people, no text, no logo, no mockup, no weapons, no temples or joglo, no high-contrast central objects. Keep cultural motifs subtle, inspired ornament not a claim of historical ceremonial authenticity. Deliver a clean artwork that is usable as a website background, not a screenshot."
  },
  {
    "name": "dayak-portrait-spray-v2",
    "width": 640,
    "height": 640,
    "alpha": true,
    "prompt": "Use case: stylized-concept. Asset type: ONE isolated lightweight lower-left portrait-corner ornament for a refined Dayak-inspired wedding invitation. TRUE transparent alpha background, including all gaps. Fine-art painted rendering matching espresso timber, muted antique-brass, oxblood, ivory and olive. A small slender L-shaped piece of carved dark meranti wood, with restrained flowing vine and small diamond inlays in worn brass, wraps just the LOWER LEFT corner of an imaginary photo. Two delicate ivory orchid flowers and a few slim olive fern leaves grow naturally around the lower-left junction; one small burgundy leaf and a short red/ivory seed-bead tassel hang down gently. Art occupies a narrow diagonal/left-bottom silhouette, with at least upper-right 65 percent entirely empty transparent space so a real person's face will remain fully visible. No top bar, no complete border, no circular wreath, no portal, no heavy full arch, no giant hornbill heads, no feathers covering photo, no opaque central mat. The entire ornament fully visible with breathing room, tapered organic ends, soft natural material lighting, no surrounding glow or external cast shadow. Sophisticated hand-painted invitation artwork, not cartoon or flat icon. No people, photo, background, checkerboard, text, logo or watermark. This is a single corner ornament, not a contact sheet or full invitation layout."
  },
  {
    "name": "dayak-forest-leaf-v2",
    "width": 144,
    "height": 216,
    "alpha": true,
    "prompt": "Use case: stylized-concept. Asset type: ONE small rainforest leaf for a falling-leaf animation on an elegant Dayak-inspired wedding invitation. TRUE transparent alpha background. A single slender gently curved tropical leaf with a fine midrib and delicate visible veins, warm muted olive with restrained bronze-gold edges and a little russet at the tip. Natural asymmetrical shape, slight three-dimensional twist as it floats slowly downward. Sophisticated softly lit hand-painted illustration, matching a warm espresso, ivory, olive and antique-brass invitation, not bright yellow or neon. Entire leaf and short thin stem visible, centred with generous transparent padding, all outside pixels fully transparent. No branch, no second leaf, no bouquet, no glitter, no glow, no haze, no rectangle, no checkerboard, no text or logo. Intended to appear 16-26px tall in a subtle ambient effect; silhouette should remain readable at small size."
  }
];

const manifestPath=path.join(theme,'assets.manifest.json');
const manifest=JSON.parse(await fs.readFile(manifestPath,'utf8'));
for(const item of definitions){
  const sourcePath='assets/generated/'+item.name+'.png';
  const deliveryPath='public/images/'+item.name+'.webp';
  const original=await fs.readFile(path.join(theme,sourcePath));
  const data=await sharp(original).resize(item.width,item.height,{fit:'inside',withoutEnlargement:true}).webp({quality:88,alphaQuality:100,effort:5}).toBuffer();
  const metadata=await sharp(data).metadata();
  if(item.alpha){const stats=await sharp(data).stats();if(!metadata.hasAlpha||stats.channels[3]?.min!==0)throw Error(item.name+' needs genuine transparent alpha');}
  await fs.writeFile(path.join(theme,deliveryPath),data);
  const entry={path:deliveryPath,format:'webp',dimensions:{width:metadata.width,height:metadata.height},transparent:item.alpha,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex'),source:'Generated with built-in image_gen for Dayak refinement v2',sourcePath,sourceSha256:createHash('sha256').update(original).digest('hex'),licenseStatus:'generated',generationTool:'image_gen (built-in)',generationPrompt:item.prompt};
  const index=manifest.assets.findIndex(asset=>asset.path===deliveryPath);
  if(index===-1)manifest.assets.push(entry);else manifest.assets[index]=entry;
  console.log(JSON.stringify({file:deliveryPath,bytes:data.length,width:metadata.width,height:metadata.height,alpha:metadata.hasAlpha}));
}
await fs.writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');

