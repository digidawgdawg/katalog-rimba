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
    "name": "givre-orchid-canopy-v2",
    "width": 1200,
    "prompt": "Use case: stylized-concept. Production transparent botanical cutout for Fleur de Givre, a premium ice-blue and ivory watercolor wedding invitation. Create a lush airy hanging floral canopy, graceful asymmetrical L composition dense along TOP LEFT and top edge and tapering down the left; the lower right and central space stay genuinely transparent for live wedding names. Many delicate ivory-white phalaenopsis orchids, soft white garden roses, a few tiny pale ice-blue hydrangea clusters, elegant frosted silvery blue-grey pine needles and eucalyptus, sparse deep slate juniper berries, just one small natural pinecone tucked behind blooms. Hand-painted naturalistic fine watercolor botanical illustration, tactile pigment and feathered detail, gentle cool morning palette with warm creamy orchid throats. Fuller flowers than greenery, sophisticated light layered petals, no dense opaque dark mass. Organic stems and gravity, varied bloom sizes, believable graceful growth, not a tied bridal bouquet. Landscape 3:2 canvas, full uncut botanical silhouette with breathing room, TRUE TRANSPARENT ALPHA background and open gaps between branches. No white paper rectangle, no watercolor wash behind cutout, no floor, no vase, no wedding ring frame, no text, monogram, logo, glitter, metallic gold or tropical saturated colors. Complete isolated canopy asset designed to be scaled to 400px on a phone invitation and gently sway from its stem."
  },
  {
    "name": "givre-orchid-garden-v2",
    "width": 1200,
    "prompt": "Use case: stylized-concept. Production cutout for a rich winter floral digital wedding invitation called Fleur de Givre, matching ivory white orchids and ice-blue watercolor stationery. A naturally growing low garden arrangement anchored at LOWER RIGHT, flowers arching gently up the right and tapering across the lower edge toward the left, leaving upper left and the centre broadly genuinely transparent for live text. Abundant refined ivory-white phalaenopsis orchids and loose white garden roses, a few delicate pale blue hydrangea heads, soft frost-grey eucalyptus, slender silver-blue pine sprigs, a few subtle deep slate juniper berries and two tiny warm brown pinecones recessed in foliage. Finely painted naturalistic botanical watercolor, realistic petals with delicate pigment granulation and clean elegant fine edges, luminous cream white flowers, restrained blue-grey greens, no harsh cast shadow or artificial glow. Richer and floral, naturally asymmetrical, branching stems and layered depth, airy gaps, not an enclosed frame or dense round bridal bouquet. Wide 3:2 landscape canvas, true clean transparent alpha, every plant inside the image, no opaque scenery or white paper backing. No lettering, numbers, logo, border, phone mockup, vase, people, glitter, metal, saturated tropical flowers or neon colors. This is a low foreground flowerbed layer suitable for an elegant gently animated cover at 360px width."
  },
{
  "name": "givre-ivory-posy-v3",
  "width": 700,
  "prompt": "Use case: stylized-concept. Asset type: isolated transparent watercolor flower posy for Fleur de Givre, a premium ice-blue and ivory wedding invitation. A small lush asymmetrical posy of three creamy ivory phalaenopsis orchid blooms, one soft white garden rose, tiny pale ice-blue hydrangea flowers, a few fine silvery blue eucalyptus sprigs and frosted pine needles. Delicate naturalistic hand-painted watercolor, light tactile paper pigment INSIDE petals, translucent feathered edges and real botanical detail, not a photograph or clipart. Airy layered organic flowers, warm pale orchid throats, very restrained cool blue and ivory palette. Square canvas, complete uncut silhouette with generous transparent padding, posy occupies central 75%, stems loosely curving down left. TRUE TRANSPARENT ALPHA background and transparent gaps between stems. No vase, no ribbon, no opaque paper backing, no ground, no shadow cloud, no frame, no monogram, no lettering, no glitter or metallic gold. A quiet refined companion to existing white orchids, pale blue hydrangea and winter pine stationery. This will be scaled to 170px as a floral accent above a wedding closing and after a dresscode section."
},
{
  "name": "givre-floral-garland-v3",
  "width": 1200,
  "prompt": "Use case: stylized-concept. Asset type: horizontal transparent botanical garland for the winter floral wedding invitation Fleur de Givre. Original delicate naturalistic watercolor illustration, ivory-white orchids and small white garden roses mingled with tiny ice-blue hydrangea clusters, slender silver-blue eucalyptus and frosted pine needles. A low gracefully curved crescent garland flowing from a fuller left-hand flower cluster toward a long thin airy trailing right end, as if freshly growing from a garden edge. Pale blue, ivory, silver sage palette, rich visible watercolor petal layering with fine translucent botanical detail. Landscape canvas about 3:1. Garland fills lower central half, top and centre remain genuinely transparent, complete uncut ends with breathing room. No tied bouquet, no vase, no rectangle of paper, no background wash or dark shadow, no full circular wedding arch, no glitter, no lettering, no monogram or logo. TRUE TRANSPARENT ALPHA with open gaps among foliage. Small-scale readable flowers designed as a quiet 300px floral separator below greeting or above the couple portraits. Match fine watercolor ivory phalaenopsis orchids in a premium ice-blue invitation; flower heads should be varied and naturally oriented."
},
{
  "name": "givre-ivory-petal-v3",
  "width": 128,
  "prompt": "Use case: stylized-concept. Asset type: one isolated flower PETAL sprite for a gentle falling-petal animation in an ivory and ice-blue wedding invitation. Exactly ONE detached creamy ivory orchid petal, asymmetrical teardrop shape with a softly curled tip, a delicate fine pale blue-grey vein and subtle ivory watercolor texture. The side edges gently bend toward the viewer, believable thin translucent flower tissue, soft diffuse light rendered as finely painted naturalistic watercolor. Single petal centred on square canvas, occupying about 65 percent of the canvas so the full silhouette is uncut, generous genuinely transparent padding all around. TRUE TRANSPARENT ALPHA background, no other petals, no whole flower, no stem, no leaves, no ground, no cast shadow or background mist, no text or logo, no glitter. Clean readable silhouette that remains elegant at 14-24px on a phone. Natural pale warm ivory with cool pearl-blue shading, not an opaque white square or a flat geometric icon."
},
{
  "name": "givre-blue-petal-v3",
  "width": 128,
  "prompt": "Use case: stylized-concept. Asset type: one isolated powder-blue hydrangea PETAL sprite for a slow falling-flower animation in Fleur de Givre wedding stationery. Exactly ONE detached small pale ice-blue hydrangea petal, organic softly rounded oval heart-like shape with a slightly curled narrow base, tiny very fine blue veins, natural asymmetry, delicate translucent thin tissue. Fine hand-painted naturalistic watercolor with cool blue-grey and ivory highlights, very subtle three-dimensional fold, restrained soft morning light. Square canvas, single whole petal centered occupying about 65 percent of the image with generous transparent padding and full uncut edges. TRUE TRANSPARENT ALPHA background. No whole hydrangea blossom, no collection of petals, no stem, no green leaf, no backdrop wash or rectangle, no ground or shadow cloud, no writing, no logo or glitter. It must look like an actual painted detached petal when rendered at 12-20px, not a blue circle or snowflake. Complement creamy white orchid petals and silver eucalyptus on ice-blue ivory invitation paper."
}
];
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
for(const asset of assets){
  const original='assets/source/'+asset.name+'.png',relative='public/images/'+asset.name+'.webp';
  const input=path.join(source,original),output=path.join(source,relative);
  await sharp(input).resize({width:asset.width,withoutEnlargement:true}).webp({quality:87,alphaQuality:100,effort:5}).toFile(output);
  const metadata=await sharp(output).metadata(),stats=await sharp(output).stats();
  if(!metadata.hasAlpha||stats.channels[3].min!==0)throw Error('Flower must preserve transparent alpha: '+asset.name);
  manifest.assets=manifest.assets.filter(entry=>entry.path!==relative);
  manifest.assets.push({path:relative,original,format:'webp',bytes:fs.statSync(output).size,sha256:hash(output),originalSha256:hash(input),dimensions:{width:metadata.width,height:metadata.height},transparent:true,source:'OpenAI built-in image_gen; original PNG preserved, optimized local WebP delivery',licenseStatus:'generated',prompt:asset.prompt});
  console.log(asset.name+': '+metadata.width+' x '+metadata.height+', '+fs.statSync(output).size+' bytes');
}
manifest.visualRevision=3;
const opening=path.join(source,'public/opening.css');
manifest.assets=manifest.assets.map(entry=>entry.path==='public/opening.css'?{...entry,bytes:fs.statSync(opening).size,sha256:hash(opening),source:'Authored scoped native cover; fuller original orchid canopy and garden, finite 4.6s flower arrival, editable identity and Reduced Motion'}:entry);
manifest.designDirection={idea:'Ice-blue watercolor stationery framed by generous ivory orchids and white roses; live names and date remain clear in the centre.',motion:'Independent visual leaves: 3.2-3.8s type/photos, 4.6s floral arrival, visible-only 16s Warisan flower breeze, 12 restrained real petal sprites at 15-22s, 4.8s continuous SVG itinerary drawing. Ambient motion has an explicit pause control and viewport/bridge guards. Opening handoff, media/dialog/tab pauses and Reduced Motion respected.',dresscode:'Two-column arched fabric references, full edited labels and all customer colours; invalid colour references retain their label without loading CSS URLs.'};
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
