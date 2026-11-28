import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';

const source=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(source,'../../../../..');
const runtime=createRequire(path.join(root,'resources/js/build/package.json'));
const sharp=runtime('sharp'),manifestPath=path.join(source,'assets.manifest.json');
const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
const assets=[
  {
    "name": "sienna-embroidered-corner-v2",
    "width": 720,
    "prompt": "Create a refined antique embroidery ornament cutout for Sienna Tapestry, a luxury warm brown textile digital wedding invitation. One asymmetrical L-shaped corner flourish of slender curving acanthus leaves, delicate bellflowers, a few tiny ivory five-petal blossoms, embroidered entirely in warm aged flax-gold and ivory silk threads, realistic tactile fine stitched fibers. Flat textile applique photographed straight on with soft even light; muted champagne-gold, cream and taupe; subtle variations in thread, handcraft, no shiny metal or jewelry. Composition: organic growth from lower LEFT corner upward along the left and flowing out to the right across the lower quarter. Central and upper right area completely empty transparent. Airy, much thinner than a picture frame, no solid fabric backing, no full enclosing border. Single complete ornament fully in frame, TRUE TRANSPARENT alpha background, no opaque brown or white background, no text, no initials, no logo, no ribbon bow, no people. It must complement espresso woven linen and existing flax-gold botanical damask, and remain legible at 130px size. Square high resolution PNG."
  },
  {
    "name": "sienna-embroidered-garland-v2",
    "width": 1000,
    "prompt": "A single horizontal airy embroidered botanical garland isolated on TRUE transparent alpha background, for an elegant warm sienna brown and flax-gold textile wedding invitation. Fine realistic ivory and soft antique champagne-gold silk thread stitches forming gentle trailing acanthus, tiny bellflowers and one small central five-petal ivory flower; narrow delicate stems with generous open transparent gaps. Flat textile applique, straight-on macro product photograph under soft even light, real tactile fibers, understated hand embroidery, slightly organic asymmetry yet balanced endpoints. Low wide landscape composition about 3:1, complete uncut ends, no fabric sheet behind it, no metallic solid gold or jewel crest, no glossy bevel, no wedding names, lettering, logo, UI, picture frame, people, giant flowers or bouquet. A companion to antique floral damask on dark espresso woven linen, muted gold/taupe/cream colors. Transparent PNG, production ornament intended as a quiet separator below dresscode and between chapters."
  }
];
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
for(const asset of assets){
  const original='assets/source/'+asset.name+'.png',relative='public/images/'+asset.name+'.webp';
  const input=path.join(source,original),output=path.join(source,relative);
  await sharp(input).resize({width:asset.width,withoutEnlargement:true}).webp({quality:87,alphaQuality:100,effort:5}).toFile(output);
  const metadata=await sharp(output).metadata(),stats=await sharp(output).stats();
  if(!metadata.hasAlpha||stats.channels[3].min!==0)throw Error('Ornament must preserve transparent alpha: '+asset.name);
  manifest.assets=manifest.assets.filter(entry=>entry.path!==relative);
  manifest.assets.push({path:relative,original,format:'webp',bytes:fs.statSync(output).size,sha256:hash(output),originalSha256:hash(input),dimensions:{width:metadata.width,height:metadata.height},transparent:true,source:'OpenAI built-in image_gen; original PNG preserved, optimized local WebP delivery',licenseStatus:'generated',prompt:asset.prompt});
  console.log(asset.name+': '+metadata.width+' x '+metadata.height+', '+fs.statSync(output).size+' bytes');
}
manifest.visualRevision=2;
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
