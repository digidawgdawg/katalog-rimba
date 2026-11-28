import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const theme=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(theme,'../../../../..');
const runtime=createRequire(path.join(root,'resources/js/build/package.json')),sharp=runtime('sharp');
const definitions=[
  {
    "name": "linen-paper-v1",
    "width": 1024,
    "height": 1024,
    "alpha": false,
    "prompt": "Use case: stylized-concept. Asset type: final seamless square paper texture for a minimalist luxury wedding invitation, not a website screenshot. Warm ivory cotton-rag paper #F4F1E8 with extremely fine natural fibres and a very restrained woven linen grain. Almost uniform diffuse flat light, very low contrast so dark cocoa text stays perfectly readable. Fine organic artisanal material, soft subtle raised fibre detail visible only up close. Entire canvas filled edge to edge, tileable on all four sides. No creases, no stains, no torn edges, no mottled clouds, no vignette, no border, no lace, no flowers, no objects, no lettering, no logo. Quiet premium invitation stationery, not distressed vintage parchment."
  },
  {
    "name": "cocoa-ribbon-v1",
    "width": 512,
    "height": 512,
    "alpha": true,
    "prompt": "Use case: stylized-concept. Asset type: ONE delicate silk ribbon bow cutout for a premium minimalist wedding invitation. TRUE transparent alpha background, including the open spaces between ribbon loops. A small hand-tied narrow matte silk bow in muted cocoa brown #603D29, elegant asymmetrical slim loops and two long gently curling tails sweeping toward the bottom right. Natural soft fabric folds, tactile silk texture, restrained satin highlights, no metallic shine, no giant puffy bow, no heavy volume. Flat lay photographed straight from above with very soft diffuse warm light, clean sharp transparent edges and all tails fully visible inside the square canvas with breathing room. Isolated single bow only, not a bouquet, not a frame, no background, no paper, no checkerboard, no cast shadow outside the fabric, no glow, no text or logo. Should feel like a genuine fine ribbon resting on ivory wedding stationery and remain recognizable at 70-130px display width."
  },
  {
    "name": "linen-couple-v1",
    "width": 1024,
    "height": 1536,
    "alpha": false,
    "prompt": "Use case: photorealistic-natural. Asset type: original illustrative demo photograph for a minimalist wedding invitation. Portrait 2:3 editorial photograph of a fictional Indonesian couple, both clearly adult around 28-32 years old, standing side by side holding hands in an elegant quiet interior with floor-to-ceiling ivory linen curtains and warm window light. Man wearing a clean dark espresso shirt tucked into tailored taupe trousers; woman wearing a refined plain black evening dress with a modest neckline and long dark hair pulled back neatly. Both with natural relaxed smiles, subtly affectionate body language, waist-to-full length framing with ample headroom and clean warm cream background. Understated luxury, analogue fine-grain editorial wedding photography, natural real skin texture, no over-retouching, believable hands and proportions. Palette ivory, cocoa, taupe and black; no bright colors. No logos, no typography, no border, no invitation mockup, no watermarks. Original fictional people, do not reproduce the people from the visual reference. This is demo imagery, not a real client's wedding."
  },
  {
    "name": "linen-moment-v1",
    "width": 1536,
    "height": 1024,
    "alpha": false,
    "prompt": "Use case: photorealistic-natural. Create a second original editorial demo photograph of the SAME fictional adult Indonesian couple shown in the reference image, preserve their faces, hairstyle, age, natural skin, espresso shirt and taupe trousers for the man and plain black long dress for the woman. Landscape 3:2 composition, they stand facing each other in front of the same softly lit ivory linen curtains, holding hands and sharing a relaxed affectionate laugh. Medium portrait waist-up, quiet natural wedding editorial moment, subject faces unobstructed, ample breathing room, warm cream and cocoa palette, realistic hands and body proportions, analogue fine-grain photography, soft window light, no overly smooth retouching. No text, watermark, logo or border, no extra people. A genuine different candid composition from the reference, not a duplicated image. This image is fictional demo content only."
  },
  {
    "name": "linen-bride-v1",
    "width": 720,
    "height": 960,
    "alpha": false,
    "prompt": "Use case: photorealistic-natural. Create a single portrait 3:4 editorial photograph of ONLY the same fictional adult Indonesian woman shown in the reference photo. Preserve her face, age around 28-32, neat pulled-back dark hair, tiny earrings and modest plain black evening dress. She is standing alone by ivory linen curtains with soft warm window light, half-body portrait, relaxed natural smile, fine real skin detail, cream/cocoa/black palette, analogue wedding editorial style. No man, no extra people, no altered identity, no text or watermark, no frame. Leave comfortable headroom and keep both shoulders visible. This is fictional demo photography, not a real client."
  },
  {
    "name": "linen-groom-v1",
    "width": 720,
    "height": 960,
    "alpha": false,
    "prompt": "Use case: photorealistic-natural. Create a single portrait 3:4 editorial photograph of ONLY the same fictional adult Indonesian man shown in the reference photo. Preserve his face, age around 28-32, short dark hairstyle and neat espresso-brown shirt. He is standing alone by ivory linen curtains in soft warm window light, half-body portrait, relaxed natural smile, natural real skin detail, subtle film grain, sophisticated understated wedding editorial mood. No woman, no extra people, no altered identity, no text or watermark, no frame. Leave comfortable headroom and keep both shoulders visible. This is fictional demo photography, not a real client."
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
const audio=Buffer.concat([header,pcm]);await fs.writeFile(path.join(theme,'public/audio/linen-notes.wav'),audio);
assets.push({path:'public/audio/linen-notes.wav',bytes:audio.length,sha256:createHash('sha256').update(audio).digest('hex'),licenseStatus:'original-generated',source:'Deterministic original harmonic synthesis in build-assets.mjs; 24s mono PCM 22050Hz, no third-party recording'});
// Reuse the existing project's finite VP8 container approach with this master's own photographs.
function size(value){let bytes=1;while(value>=2**(7*bytes)-1)bytes++;const result=Buffer.alloc(bytes);for(let i=bytes-1;i>=0;i--){result[i]=value%256;value=Math.floor(value/256);}result[0]|=1<<(8-bytes);return result;}
const element=(id,value)=>Buffer.concat([Buffer.from(id,'hex'),size(value.length),value]);
const integer=(id,value)=>{const bytes=Math.max(1,Math.ceil(Math.log2(value+1)/8)),data=Buffer.alloc(bytes);data.writeUIntBE(value,0,bytes);return element(id,data);};
const string=(id,value)=>element(id,Buffer.from(value)),master=(id,children)=>element(id,Buffer.concat(children));
const width=480,height=600,frames=[];
for(let i=0;i<24;i++){
  const zoom=1+(i%12)*.006,w=Math.round(width*zoom),h=Math.round(height*zoom);
  const input=path.join(theme,'public/images',i<12?'linen-couple-v1.webp':'linen-moment-v1.webp');
  const image=await sharp(input).resize(w,h,{fit:'cover'}).extract({left:Math.floor((w-width)/2),top:Math.floor((h-height)/2),width,height}).removeAlpha().webp({quality:70}).toBuffer();
  let vp8;for(let p=12;p+8<=image.length;){const length=image.readUInt32LE(p+4);if(image.toString('ascii',p,p+4)==='VP8 '){vp8=image.subarray(p+8,p+8+length);break;}p+=8+length+length%2;}
  if(!vp8)throw Error('Expected VP8 keyframe');const header=Buffer.from([0x81,0,0,0x80]);header.writeInt16BE(i*250,1);frames.push(element('A3',Buffer.concat([header,vp8])));
}
const duration=Buffer.alloc(8);duration.writeDoubleBE(6000);
const ebml=master('1A45DFA3',[integer('4286',1),integer('42F7',1),integer('42F2',4),integer('42F3',8),string('4282','webm'),integer('4287',2),integer('4285',2)]);
const info=master('1549A966',[integer('2AD7B1',1000000),string('4D80','Rimba'),string('5741','Rimba'),element('4489',duration)]);
const track=master('1654AE6B',[master('AE',[integer('D7',1),integer('73C5',1),integer('83',1),string('86','V_VP8'),integer('23E383',250000000),master('E0',[integer('B0',width),integer('BA',height)])])]);
const film=Buffer.concat([ebml,master('18538067',[info,track,master('1F43B675',[integer('E7',0),...frames])])]);
await fs.writeFile(path.join(theme,'public/video/linen-film.webm'),film);
assets.push({path:'public/video/linen-film.webm',bytes:film.length,sha256:createHash('sha256').update(film).digest('hex'),licenseStatus:'original-generated',source:'Own generated linen-couple-v1.webp and linen-moment-v1.webp; finite VP8 encoding via existing project approach',purpose:'6-second illustrative photo film, never merged into customer media'});
const thumbnail=await sharp(path.join(theme,'public/images/linen-couple-v1.webp')).resize(1080,1350,{fit:'cover',position:'attention'}).jpeg({quality:88,mozjpeg:true}).toBuffer();
await fs.writeFile(path.join(theme,'public/catalog-preview.jpg'),thumbnail);
assets.push({path:'public/catalog-preview.jpg',bytes:thumbnail.length,dimensions:{width:1080,height:1350},sha256:createHash('sha256').update(thumbnail).digest('hex'),licenseStatus:'generated',source:'public/images/linen-couple-v1.webp',purpose:'Catalog photograph matching this master; real static cover is catalog-cover.html'});
await fs.writeFile(path.join(theme,'assets.manifest.json'),JSON.stringify({templateId:'linen-vow-scroll',version:'1.0.0',assets},null,2)+'\n');
console.log(JSON.stringify({assets:assets.length,imageBytes:assets.filter(x=>x.path.endsWith('.webp')).reduce((sum,x)=>sum+x.bytes,0)}));

