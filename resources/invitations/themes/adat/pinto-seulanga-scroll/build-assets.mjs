import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const theme=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(theme,'../../../../..');
const runtime=createRequire(path.join(root,'resources/js/build/package.json')),sharp=runtime('sharp');
const definitions=[
  {"name":"pinto-seulanga-v2","width":600,"height":800,"alpha":true,"prompt":"Use case: illustration-story. One isolated slender botanical sprig for Pinto Seulanga, a refined Acehnese wedding invitation. Three pale butter-cream ylang-ylang (seulanga) blossoms with distinctive long narrow softly curling petals, a few tiny buds and slender muted olive-green leaves, a single natural curved stem. Delicate antique botanical engraving blended with soft watercolor on genuine transparent alpha background. Elegant warm ivory, pale champagne yellow, muted olive, subtle brown ink, no bright saturated yellow. Entire sprig visible with generous transparent margins, vertical 3:4 composition. Airy curved silhouette suitable for a small portrait-frame corner, no large bouquet, no vase, no rose, no text, no logo, no shadow, no rectangular paper or backdrop. Exquisite natural details, premium restrained wedding stationery."},
  {"name":"pinto-crest-v2","width":480,"height":640,"alpha":true,"prompt":"Use case: stylized-concept. One small isolated antique-gold filigree ornament inspired by the Pinto Aceh gate motif, for the Pinto Seulanga wedding invitation. A strictly symmetrical delicate pointed teardrop-shaped goldwork crest, gentle curved fern filigree and tiny central floral rosette, five small bead accents, warm brushed bronze-gold rather than shiny yellow. Front orthographic view, refined artisan jewelry engraving with restrained three-dimensional relief, very thin fine workmanship, self-contained decorative crest only, no entire frame. Both halves mirror precisely. Entire object fully visible with generous transparent margin, vertical 3:4 composition. Genuine transparent alpha background, no background color, no floor or cast shadow, no typography, no Arabic lettering, no crown, no logo, no gemstones, no hanging chain."},
  {
    "name": "pinto-scene-v1",
    "width": 1200,
    "height": 1600,
    "alpha": false,
    "prompt": "Original refined painterly watercolor illustration of a traditional Rumoh Aceh in a peaceful tropical wedding garden, portrait 3:4. A raised carved timber house on wooden stilts with a straight long pitched thatch roof and carved triangular gable, broad stairs, warm brown wood with restrained maroon and antique gold carved accents. White jasmine and pale yellow ylang-ylang flowers low in foreground, soft palms and leafy garden, muted green tropical foliage, warm ivory luminous sky with quiet empty upper third for invitation typography. Acehnese architectural inspiration, not Minangkabau horn-shaped roof, no mosque fantasy, no temple. Delicate artisan wedding stationery painting, clear layered depth, natural subdued colors, no people, no lettering or logos."
  },
  {
    "name": "pinto-frame-v1",
    "width": 900,
    "height": 1200,
    "alpha": true,
    "prompt": "Original production ornament cutout for an Acehnese wedding invitation. A slender antique-gold portrait frame inspired by Pinto Aceh jewelry: gentle gate-shaped pointed rounded top, delicate filigree fern curls, tiny floral rosettes and beadlike dots, warm restrained gold rather than shiny yellow. Thin side rails and a small matching scrollwork foot. Entire central photo opening completely transparent, transparent background outside the frame too, genuine alpha. Frame must occupy only outer 12 percent and leave 76 percent of central area clear for a portrait, complete ornament fully visible with breathing room. Flat front view, fine artisan detail, no text, no Arabic calligraphy, no crown, no logo, no photograph inside."
  },
  {
    "name": "pinto-flowers-v1",
    "width": 1000,
    "height": 700,
    "alpha": true,
    "prompt": "Original watercolor cutout of a graceful low horizontal cluster of pale yellow ylang-ylang flowers (seulanga) and a few small white jasmine blossoms, with slender muted olive green leaves. Warm natural tropical wedding stationery illustration, long narrow curled ylang-ylang petals visibly different from roses, delicate soft artisan brushwork, airy asymmetrical ends, entire plant arrangement visible. Genuine transparent background outside petals and leaves, no rectangle shadow, no vase, no ribbons, no frame, no lettering or logo. Wide 3:2 production decoration."
  },
  {
    "name": "pinto-paper-v1",
    "width": 1024,
    "height": 1024,
    "alpha": false,
    "prompt": "Original blank warm ivory handmade paper texture for Acehnese wedding stationery. Square production texture close to #F5EFE3, very fine subtle natural fiber and gentle woven texture, extremely low contrast, even diffuse light across whole image. No ornaments, no stains, no folds, no objects, no text or calligraphy, no border, no gradients. Quiet readable paper backdrop."
  },
  {
    "name": "pinto-couple-v1",
    "width": 1000,
    "height": 1500,
    "alpha": false,
    "prompt": "Original photorealistic wedding editorial portrait of a fictional adult Acehnese Indonesian bride and groom in their late twenties, standing together with relaxed warm smiles in a softly lit tropical garden beside a traditional carved timber Rumoh Aceh. Bride in a modest deep maroon Acehnese embroidered long-sleeve bridal outfit with antique gold embroidery, matching traditional gold forehead ornament (patam dhoe), delicate hair ornaments and jasmine, groom in black-and-maroon long-sleeve traditional Acehnese wedding attire with gold embroidery, woven cloth at waist and an Acehnese meukeutop head covering. No Minangkabau horn-shaped crown, no exaggerated fantasy props. Full heads clearly visible, knee-up portrait 2:3 with breathing room, rich natural skin tones, restrained luxury editorial photography, no text, no logo, no border."
  },
  {
    "name": "pinto-bride-v1",
    "width": 800,
    "height": 1100,
    "alpha": false,
    "prompt": "Standalone waist-up portrait of the fictional adult Acehnese bride from the reference couple photo. Preserve her face, maroon modest embroidered bridal outfit, maroon head covering, antique-gold forehead ornament and small gold hair ornaments with white jasmine. She smiles gently toward camera, complete head and all ornaments visible with generous breathing room, soft tropical garden and carved timber house behind her blurred. Natural warm color editorial wedding photography, no groom, no text, no frame, no logo."
  },
  {
    "name": "pinto-groom-v1",
    "width": 800,
    "height": 1100,
    "alpha": false,
    "prompt": "Standalone waist-up portrait of the fictional adult Acehnese groom from the reference couple photo. Preserve his face, black and maroon gold-embroidered traditional wedding clothing, woven cloth and traditional maroon Acehnese head covering. He smiles naturally toward camera, complete headwear visible with generous breathing room, soft tropical garden and carved timber house behind him blurred. Natural warm color editorial wedding photography, no bride, no text, no frame, no logo."
  }
];
const assets=[];
for(const item of definitions){
  const sourcePath='assets/generated/'+item.name+'.png',deliveryPath='public/images/'+item.name+'.webp';
  const original=await fs.readFile(path.join(theme,sourcePath));
  const data=await sharp(original).resize(item.width,item.height,{fit:'inside',withoutEnlargement:true}).webp({quality:86,alphaQuality:100,effort:5}).toBuffer();
  const meta=await sharp(data).metadata();
  if(item.name==='pinto-frame-v1'){const center=await sharp(data).extract({left:Math.floor(meta.width/2),top:Math.floor(meta.height/2),width:1,height:1}).raw().toBuffer();if(center.length!==4||center[3]!==0)throw Error('Frame opening must be transparent');}
  if(item.alpha){const stats=await sharp(data).stats();if(!meta.hasAlpha||stats.channels[3]?.min!==0)throw Error('Missing transparency: '+item.name);}
  await fs.writeFile(path.join(theme,deliveryPath),data);
  assets.push({path:deliveryPath,sourcePath,dimensions:{width:meta.width,height:meta.height},transparent:item.alpha,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex'),sourceSha256:createHash('sha256').update(original).digest('hex'),licenseStatus:'generated',generationTool:'image_gen (built-in)',generationPrompt:item.prompt});
}
const maskPath='public/images/pinto-photo-mask-v2.svg',mask=await fs.readFile(path.join(theme,maskPath));
assets.push({path:maskPath,bytes:mask.length,sha256:createHash('sha256').update(mask).digest('hex'),source:'Original code-native SVG matching the Pinto frame opening',licenseStatus:'project-original'});
const rate=22050,seconds=24,pcm=Buffer.alloc(rate*seconds*2),notes=[220,261.626,329.628,293.665,261.626,220,195.998,246.942,220,261.626,329.628,391.995,329.628,293.665,261.626,220];
for(let i=0;i<rate*seconds;i++){
  const t=i/rate;let value=0;
  for(let n=0;n<notes.length;n++){const elapsed=t-n*1.5;if(elapsed<0||elapsed>4)continue;const envelope=Math.min(1,elapsed/.035)*Math.exp(-elapsed*1.8);value+=(Math.sin(2*Math.PI*notes[n]*elapsed)+.18*Math.sin(4*Math.PI*notes[n]*elapsed)+.06*Math.sin(6*Math.PI*notes[n]*elapsed))*envelope*.16;}
  const fade=Math.min(1,t/.2,(seconds-t)/.5);pcm.writeInt16LE(Math.round(Math.max(-.95,Math.min(.95,value*fade))*32767),i*2);
}
const header=Buffer.alloc(44);header.write('RIFF',0);header.writeUInt32LE(pcm.length+36,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);header.writeUInt32LE(rate,24);header.writeUInt32LE(rate*2,28);header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(pcm.length,40);
const audio=Buffer.concat([header,pcm]);await fs.writeFile(path.join(theme,'public/audio/pinto-notes.wav'),audio);
assets.push({path:'public/audio/pinto-notes.wav',bytes:audio.length,sha256:createHash('sha256').update(audio).digest('hex'),licenseStatus:'original-generated',source:'Deterministic original harmonic synthesis in build-assets.mjs; 24s mono PCM 22050Hz, no third-party recording'});
// Reuse the existing project's finite VP8 container approach with this master's own photographs.
function size(value){let bytes=1;while(value>=2**(7*bytes)-1)bytes++;const result=Buffer.alloc(bytes);for(let i=bytes-1;i>=0;i--){result[i]=value%256;value=Math.floor(value/256);}result[0]|=1<<(8-bytes);return result;}
const element=(id,value)=>Buffer.concat([Buffer.from(id,'hex'),size(value.length),value]);
const integer=(id,value)=>{const bytes=Math.max(1,Math.ceil(Math.log2(value+1)/8)),data=Buffer.alloc(bytes);data.writeUIntBE(value,0,bytes);return element(id,data);};
const string=(id,value)=>element(id,Buffer.from(value)),master=(id,children)=>element(id,Buffer.concat(children));
const width=480,height=600,frames=[];
for(let i=0;i<24;i++){
  const zoom=1+(i%12)*.006,w=Math.round(width*zoom),h=Math.round(height*zoom);
  const input=path.join(theme,'public/images',i<12?'pinto-couple-v1.webp':'pinto-groom-v1.webp');
  const image=await sharp(input).resize(w,h,{fit:'cover'}).extract({left:Math.floor((w-width)/2),top:Math.floor((h-height)/2),width,height}).removeAlpha().webp({quality:70}).toBuffer();
  let vp8;for(let p=12;p+8<=image.length;){const length=image.readUInt32LE(p+4);if(image.toString('ascii',p,p+4)==='VP8 '){vp8=image.subarray(p+8,p+8+length);break;}p+=8+length+length%2;}
  if(!vp8)throw Error('Expected VP8 keyframe');const header=Buffer.from([0x81,0,0,0x80]);header.writeInt16BE(i*250,1);frames.push(element('A3',Buffer.concat([header,vp8])));
}
const duration=Buffer.alloc(8);duration.writeDoubleBE(6000);
const ebml=master('1A45DFA3',[integer('4286',1),integer('42F7',1),integer('42F2',4),integer('42F3',8),string('4282','webm'),integer('4287',2),integer('4285',2)]);
const info=master('1549A966',[integer('2AD7B1',1000000),string('4D80','Rimba'),string('5741','Rimba'),element('4489',duration)]);
const track=master('1654AE6B',[master('AE',[integer('D7',1),integer('73C5',1),integer('83',1),string('86','V_VP8'),integer('23E383',250000000),master('E0',[integer('B0',width),integer('BA',height)])])]);
const film=Buffer.concat([ebml,master('18538067',[info,track,master('1F43B675',[integer('E7',0),...frames])])]);
await fs.writeFile(path.join(theme,'public/video/pinto-film.webm'),film);
assets.push({path:'public/video/pinto-film.webm',bytes:film.length,sha256:createHash('sha256').update(film).digest('hex'),licenseStatus:'original-generated',source:'Own generated pinto-couple-v1.webp and pinto-groom-v1.webp; finite VP8 encoding via existing project approach',purpose:'6-second illustrative photo film, never merged into customer media'});
const thumbnail=await sharp(path.join(theme,'public/images/pinto-couple-v1.webp')).resize(1080,1350,{fit:'cover',position:'attention'}).jpeg({quality:88,mozjpeg:true}).toBuffer();
await fs.writeFile(path.join(theme,'public/catalog-preview.jpg'),thumbnail);
assets.push({path:'public/catalog-preview.jpg',bytes:thumbnail.length,dimensions:{width:1080,height:1350},sha256:createHash('sha256').update(thumbnail).digest('hex'),licenseStatus:'generated',source:'public/images/pinto-couple-v1.webp',purpose:'Catalog photograph matching this master; real static cover is catalog-cover.html'});
await fs.writeFile(path.join(theme,'assets.manifest.json'),JSON.stringify({templateId:'pinto-seulanga-scroll',version:'2.0.0',assets},null,2)+'\n');
console.log(JSON.stringify({assets:assets.length,imageBytes:assets.filter(x=>x.path.endsWith('.webp')).reduce((sum,x)=>sum+x.bytes,0)}));

