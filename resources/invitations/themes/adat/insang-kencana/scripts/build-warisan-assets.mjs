import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const source=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=path.resolve(source,'../../../../..');
const require=createRequire(path.join(root,'resources/js/build/package.json'));
const sharp=require('sharp');
const definitions=[
  {
    "name": "kencana-pendant-v1",
    "width": 384,
    "prompt": "Use case: stylized-concept. Asset type: one isolated ornamental hanging pendant for a luxurious forest-green and antique-gold Indonesian wedding invitation animation. TRUE transparent alpha background. A single elegant vertical strand suspended from a fine gold chain at the top, with three delicate openwork rhombus / diamond-shaped woven lattice ornaments of decreasing size, a tiny deep-emerald jade bead and one slender gold teardrop at the bottom. The metal is muted antique champagne gold with fine hand-engraved detail, woven-thread inspired geometric lattice, restrained realistic highlights, no blown-out yellow glare. Refined craft, softly lit fine-art product illustration with photographic material realism. A narrow vertical silhouette, entire pendant fits inside portrait canvas with generous transparent margins, chain attachment fully visible at top, open transparent spaces through the lattice. Designed to sway gently from its chain, so the suspension point and gravity are physically plausible. No background, no opaque haze, no checkerboard, no hard cast shadow, no rectangular frame, no text, no logo, no bright colored flowers, no large gems, no mosque or house architecture, no red accents, no plastic look. This is one standalone lightweight decorative asset, not a full invitation layout or a collection sheet."
  },
  {
    "name": "kencana-gold-petal-v1",
    "width": 192,
    "prompt": "Use case: stylized-concept. Asset type: a single small floating gold ornament for a forest-green and antique-gold wedding invitation animation. TRUE transparent alpha background. One delicate curved oval leaf-shaped fragment made of very fine old-gold filigree, like an airy gilded leaf with a slight twist and engraved woven-lattice veins. Restrained antique champagne gold highlights, realistic brushed metal material, softly lit, no bright luminous bloom. The shape is asymmetrical and light enough to suggest gently floating down, not a heavy medallion. Only ONE object, centered and occupying around 70 percent of the canvas with generous transparent padding. Entire silhouette visible with fine clean transparent edges and openwork gaps. No green background, no paper, no shadow outside the silhouette, no atmospheric haze, no checkerboard baked in, no extra leaves, no stem or branch, no bouquet, no stars or sparkles, no text, no numbers, no logo. Designed to be downscaled to 14-26 pixels for subtle falling motion on an emerald background, not a prominent frame."
  }
];
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const assets=[];
for(const definition of definitions){
  const original='assets/source/imported/'+definition.name+'.png',file='public/images/'+definition.name+'.webp';
  const input=path.join(source,original),output=path.join(source,file);
  await sharp(input).resize({width:definition.width,withoutEnlargement:true}).webp({quality:88,alphaQuality:100,effort:5}).toFile(output);
  const metadata=await sharp(output).metadata(),stats=await sharp(output).stats();
  if(!metadata.hasAlpha||stats.channels[3].min!==0)throw Error('Animation asset must retain transparent pixels: '+definition.name);
  const entry={path:file,original,width:metadata.width,height:metadata.height,alpha:true,bytes:fs.statSync(output).size,sha256:hash(output),originalSha256:hash(input),licenseStatus:'generated',generation:{tool:'image_gen (built-in)',mode:'generate',prompt:definition.prompt}};
  assets.push(entry);
  console.log(definition.name+': '+entry.width+' x '+entry.height+', '+entry.bytes+' bytes');
}
fs.writeFileSync(path.join(source,'warisan-assets.manifest.json'),JSON.stringify({templateId:'insang-kencana',version:'1.0.0',effectPack:'warisan-gold',assets},null,2)+'\n');
