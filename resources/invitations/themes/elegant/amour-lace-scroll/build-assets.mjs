import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const theme=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(theme,'../../../../..');
const runtime=createRequire(path.join(root,'resources/js/build/package.json')),sharp=runtime('sharp');
const definitions=[
  {
    "name": "amour-paper-v1",
    "width": 1024,
    "height": 1024,
    "alpha": false,
    "prompt": "Use case: stylized-concept. Final square material texture for elegant wedding invitation stationery, not a website or mockup. Uniform warm ivory cotton rag paper #F5F0E7, delicate handmade fibres and very subtle pressed-paper texture, soft flat diffuse light, nearly uniform low contrast suitable under dark readable text. Entire canvas filled edge to edge and tileable on all sides. Slight fine tooth, luxurious letterpress stock rather than fabric. No lace, no flowers, no objects, no creases, no stains, no shadow, no vignette, no text, no watermark, no border."
  },
  {
    "name": "amour-lace-v1",
    "width": 1024,
    "height": 1536,
    "alpha": true,
    "prompt": "Use case: stylized-concept. Production decorative asset: ONE delicate antique ivory Chantilly crochet lace corner on TRUE TRANSPARENT alpha background, including every opening in the lace. The lace falls naturally from the TOP RIGHT corner, with a small band across the top right quarter and a narrow gently scalloped cascade down the right edge. Fine individual cream threads, tiny woven flowers and airy openwork mesh, refined bridal heirloom lace photographed as a straight-on flat lay, very soft warm diffuse light, subtle dimensional thread detail. Most of canvas (left 70% and center) fully transparent, no white cloth or opaque background behind it. Low bulk, gently irregular edge. Entire lace edge inside canvas, no harsh clipping except touching top and right canvas edges. Palette ivory #E8DFD0, no gold, no green, no ribbon, no bouquet, no objects, no text, no watermark, no checkerboard. This asset will decorate margins without covering invitation text."
  },
  {
    "name": "amour-estate-v1",
    "width": 1400,
    "height": 900,
    "alpha": true,
    "prompt": "Use case: stylized-concept. Production wedding stationery illustration asset on TRUE TRANSPARENT background. Original delicate hand-engraved sepia pencil and ink sketch of a fictional elegant garden manor wedding venue: graceful two-storey countryside house, small entrance porch and gabled roofs, a slender tree on each side, low garden shrubs, a short path leading toward the front door. Fine copperplate linework in warm taupe #736454, sparse refined hatching, no solid white or beige rectangular background, no opaque sky. Landscape composition with airy negative space and fine lines that gradually fade into transparency at all outer edges. Restrained European-inspired garden estate, original imaginary building, no identifiable real building, no people, no signage, no label, no title, no logo, no watermark. Whole house and trees visible, not cropped. Intended as a quiet illustrative ornament on ivory paper, not a photo."
  },
  {
    "name": "amour-couple-v1",
    "width": 1080,
    "height": 1440,
    "alpha": false,
    "prompt": "Use case: photorealistic-natural. Original wedding editorial demo photograph, portrait 3:4. A fictional Indonesian couple, both clearly adults around 29-33, standing together in a graceful ivory heritage ballroom with wall mouldings, tall pale curtains and soft afternoon window light. Man with wavy black hair, clean-shaven, black tailored dinner jacket, black shirt and warm taupe trousers. Woman with dark hair in a neat low chignon, elegant plain black evening gown, modest square neckline, tiny pearl earrings. They look at each other with affectionate natural smiles and hold hands gently. Both bodies from head to below the knees visible, realistic hands and proportions. Fine film grain, real skin texture, soft editorial lighting, ivory/espresso/taupe palette, no exaggerated glamour retouching. Comfortable headroom and clean uncluttered composition. Not the same faces as any earlier Rimba demo. No lace overlay, no frame, no text, no logos, no watermark. Fictional demo people, not a real wedding client."
  },
  {
    "name": "amour-moment-v1",
    "width": 1440,
    "height": 1080,
    "alpha": false,
    "prompt": "Use case: photorealistic-natural. Create a second original wedding editorial photograph of the SAME fictional adult Indonesian couple in the reference. Preserve their faces, wavy black hair and clean-shaven face for the man, low chignon for the woman, the exact black jacket/shirt/taupe trousers and modest black gown with pearl earrings. Landscape 4:3 half-body portrait in the same ivory ballroom with classical mouldings and linen curtains. They stand close facing each other, forehead nearly touching, natural affectionate smiles, hands gently held, no kiss. Soft warm side window light, tactile film grain, natural skin and realistic anatomy. Different candid framing from the reference, clean ivory/espresso palette. No text, logo, watermark or decorative overlays. Fictional demo photo, not a real customer's wedding."
  },
  {
    "name": "amour-bride-v1",
    "width": 720,
    "height": 960,
    "alpha": false,
    "prompt": "Use case: photorealistic-natural. Single portrait 3:4 editorial photograph of ONLY the SAME fictional adult Indonesian woman in the reference. Preserve her face, age around 30, neat low dark chignon, pearl earrings and elegant plain black dress with modest square neckline. Half-body portrait standing alone beside the same ivory ballroom mouldings and soft linen curtain, gentle natural smile toward camera, natural skin texture, subtle film grain, warm diffuse window light. Both shoulders and comfortable headroom visible. No man, no extra people, no new identity, no ornate frame, no text, no watermark. Fictional demo person."
  },
  {
    "name": "amour-groom-v1",
    "width": 720,
    "height": 960,
    "alpha": false,
    "prompt": "Use case: photorealistic-natural. Single portrait 3:4 editorial photograph of ONLY the SAME fictional adult Indonesian man in the reference. Preserve his face, age around 30, wavy black hair, clean-shaven face, black tailored jacket over black shirt. Half-body portrait standing alone beside the same ivory ballroom mouldings and soft linen curtain, relaxed natural smile toward camera, natural skin texture, subtle film grain, warm diffuse window light. Both shoulders and comfortable headroom visible. No woman, no extra people, no new identity, no ornate frame, no text, no watermark. Fictional demo person."
  }
];
const assets=[];
for(const item of definitions){
  const sourcePath='assets/generated/'+item.name+'.png',deliveryPath='public/images/'+item.name+'.webp';
  const original=await fs.readFile(path.join(theme,sourcePath));
  const data=await sharp(original).resize(item.width,item.height,{fit:'inside',withoutEnlargement:true}).webp({quality:86,alphaQuality:100,effort:5}).toBuffer();
  const meta=await sharp(data).metadata();
  if(item.alpha){const stats=await sharp(data).stats();if(!meta.hasAlpha||stats.channels[3]?.min!==0)throw Error('Missing transparency: '+item.name);}
  await fs.writeFile(path.join(theme,deliveryPath),data);
  assets.push({path:deliveryPath,sourcePath,dimensions:{width:meta.width,height:meta.height},transparent:item.alpha,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex'),sourceSha256:createHash('sha256').update(original).digest('hex'),licenseStatus:'generated',generationTool:'image_gen (built-in)',generationPrompt:item.prompt});
}
const rate=22050,seconds=24,pcm=Buffer.alloc(rate*seconds*2),notes=[220,261.626,329.628,293.665,261.626,220,195.998,246.942,220,261.626,329.628,391.995,329.628,293.665,261.626,220];
for(let i=0;i<rate*seconds;i++){
  const t=i/rate;let value=0;
  for(let n=0;n<notes.length;n++){const elapsed=t-n*1.5;if(elapsed<0||elapsed>4)continue;const envelope=Math.min(1,elapsed/.035)*Math.exp(-elapsed*1.8);value+=(Math.sin(2*Math.PI*notes[n]*elapsed)+.18*Math.sin(4*Math.PI*notes[n]*elapsed)+.06*Math.sin(6*Math.PI*notes[n]*elapsed))*envelope*.16;}
  const fade=Math.min(1,t/.2,(seconds-t)/.5);pcm.writeInt16LE(Math.round(Math.max(-.95,Math.min(.95,value*fade))*32767),i*2);
}
const header=Buffer.alloc(44);header.write('RIFF',0);header.writeUInt32LE(pcm.length+36,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);header.writeUInt32LE(rate,24);header.writeUInt32LE(rate*2,28);header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(pcm.length,40);
const audio=Buffer.concat([header,pcm]);await fs.writeFile(path.join(theme,'public/audio/amour-notes.wav'),audio);
assets.push({path:'public/audio/amour-notes.wav',bytes:audio.length,sha256:createHash('sha256').update(audio).digest('hex'),licenseStatus:'original-generated',source:'Deterministic original harmonic synthesis in build-assets.mjs; 24s mono PCM 22050Hz, no third-party recording'});
// Reuse the existing project's finite VP8 container approach with this master's own photographs.
function size(value){let bytes=1;while(value>=2**(7*bytes)-1)bytes++;const result=Buffer.alloc(bytes);for(let i=bytes-1;i>=0;i--){result[i]=value%256;value=Math.floor(value/256);}result[0]|=1<<(8-bytes);return result;}
const element=(id,value)=>Buffer.concat([Buffer.from(id,'hex'),size(value.length),value]);
const integer=(id,value)=>{const bytes=Math.max(1,Math.ceil(Math.log2(value+1)/8)),data=Buffer.alloc(bytes);data.writeUIntBE(value,0,bytes);return element(id,data);};
const string=(id,value)=>element(id,Buffer.from(value)),master=(id,children)=>element(id,Buffer.concat(children));
const width=480,height=600,frames=[];
for(let i=0;i<24;i++){
  const zoom=1+(i%12)*.006,w=Math.round(width*zoom),h=Math.round(height*zoom);
  const input=path.join(theme,'public/images',i<12?'amour-couple-v1.webp':'amour-moment-v1.webp');
  const image=await sharp(input).resize(w,h,{fit:'cover'}).extract({left:Math.floor((w-width)/2),top:Math.floor((h-height)/2),width,height}).removeAlpha().webp({quality:70}).toBuffer();
  let vp8;for(let p=12;p+8<=image.length;){const length=image.readUInt32LE(p+4);if(image.toString('ascii',p,p+4)==='VP8 '){vp8=image.subarray(p+8,p+8+length);break;}p+=8+length+length%2;}
  if(!vp8)throw Error('Expected VP8 keyframe');const header=Buffer.from([0x81,0,0,0x80]);header.writeInt16BE(i*250,1);frames.push(element('A3',Buffer.concat([header,vp8])));
}
const duration=Buffer.alloc(8);duration.writeDoubleBE(6000);
const ebml=master('1A45DFA3',[integer('4286',1),integer('42F7',1),integer('42F2',4),integer('42F3',8),string('4282','webm'),integer('4287',2),integer('4285',2)]);
const info=master('1549A966',[integer('2AD7B1',1000000),string('4D80','Rimba'),string('5741','Rimba'),element('4489',duration)]);
const track=master('1654AE6B',[master('AE',[integer('D7',1),integer('73C5',1),integer('83',1),string('86','V_VP8'),integer('23E383',250000000),master('E0',[integer('B0',width),integer('BA',height)])])]);
const film=Buffer.concat([ebml,master('18538067',[info,track,master('1F43B675',[integer('E7',0),...frames])])]);
await fs.writeFile(path.join(theme,'public/video/amour-film.webm'),film);
assets.push({path:'public/video/amour-film.webm',bytes:film.length,sha256:createHash('sha256').update(film).digest('hex'),licenseStatus:'original-generated',source:'Own generated amour-couple-v1.webp and amour-moment-v1.webp; finite VP8 encoding via existing project approach',purpose:'6-second illustrative photo film, never merged into customer media'});
const thumbnail=await sharp(path.join(theme,'public/images/amour-couple-v1.webp')).resize(1080,1350,{fit:'cover',position:'attention'}).jpeg({quality:88,mozjpeg:true}).toBuffer();
await fs.writeFile(path.join(theme,'public/catalog-preview.jpg'),thumbnail);
assets.push({path:'public/catalog-preview.jpg',bytes:thumbnail.length,dimensions:{width:1080,height:1350},sha256:createHash('sha256').update(thumbnail).digest('hex'),licenseStatus:'generated',source:'public/images/amour-couple-v1.webp',purpose:'Catalog photograph matching this master; real static cover is catalog-cover.html'});
await fs.writeFile(path.join(theme,'assets.manifest.json'),JSON.stringify({templateId:'amour-lace-scroll',version:'1.0.0',assets},null,2)+'\n');
console.log(JSON.stringify({assets:assets.length,imageBytes:assets.filter(x=>x.path.endsWith('.webp')).reduce((sum,x)=>sum+x.bytes,0)}));

