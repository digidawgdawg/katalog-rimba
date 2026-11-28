import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const theme=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(theme,'../../../../..');
const runtime=createRequire(path.join(root,'resources/js/build/package.json')),sharp=runtime('sharp');
const definitions=[
  {
    "name": "maison-couple-v1",
    "width": 1000,
    "height": 1500,
    "alpha": false,
    "prompt": "Original photorealistic black-and-white luxury wedding editorial photograph for Maison Monochrome, portrait vertical 2:3. Fictional adult Indonesian bride and groom in late twenties embracing closely and smiling before a kiss on a historic European city street, groom in black tuxedo and white shirt, bride in elegant ivory silk gown with an ivory rose bouquet, dark hair in a low soft bun. Full couple from knees upward, faces visible and natural, stone buildings recede in gentle bokeh, rich charcoal blacks and soft luminous whites, subtle analog film grain, intimate cinematic editorial fashion image, no text, no handwriting, no logos, no frame, no device."
  },
  {
    "name": "maison-venue-v1",
    "width": 900,
    "height": 1125,
    "alpha": false,
    "prompt": "Original fine-art black-and-white photograph of a fictional historic riverside wedding mansion in a European city, portrait 4:5. Elegant neoclassical facade, arched windows, stone balustrade and calm canal foreground, cloudy luminous sky, no people or cars, architectural wedding editorial film photograph with subtle grain, clear gray midtones and rich black detail, balanced composition suitable inside a paper polaroid. No text, no signage, no logos, no frame or UI."
  },
  {
    "name": "maison-detail-v1",
    "width": 900,
    "height": 1125,
    "alpha": false,
    "prompt": "Original photorealistic black-and-white wedding editorial still life, portrait 4:5. Candlelit dinner table with one pair of champagne coupes, a blank ivory folded cotton-paper wedding card with no lettering, simple gold wedding rings rendered in grayscale resting on the table, linen cloth, blurred lights and flowers in background, rich charcoal shadows and soft whites, analog 35mm grain, quiet intimate photographic composition. No text, no logos, no border, no device or UI."
  },
  {
    "name": "maison-rose-v1",
    "width": 700,
    "height": 875,
    "alpha": true,
    "prompt": "Original small cutout cluster of three realistic ivory white garden roses with a few muted gray sage leaves, elegant loose arrangement for an editorial wedding invitation corner. Petals detailed and softly lit, restrained natural shape, no vase, no ribbon, no background, transparent outside the flowers and leaves, no cast shadow rectangle, no lettering, no border. Portrait 4:5 composition, entire cluster fully visible with breathing room. Production transparent decoration asset, not a website mockup."
  },
  {
    "name": "maison-paper-v1",
    "width": 1024,
    "height": 1024,
    "alpha": false,
    "prompt": "Blank premium warm ivory cotton-paper texture, flat square image. Pale unmarked paper close to #EAE1D3, fine subtle visible cotton fibers, very low-contrast natural variation suitable behind dark readable text. Straight-on even diffuse light, no objects, no folds, no illustrations, no text, no border, no gradient. A production background texture for an elegant black-and-ivory wedding invitation."
  },
  {
    "name": "maison-bride-v1",
    "width": 800,
    "height": 1000,
    "alpha": false,
    "prompt": "Create a standalone black-and-white waist-up bridal portrait using the bride from the reference fictional couple. Preserve her face, low soft dark bun, ivory silk gown and pearl earrings. She faces the camera with a relaxed happy smile, holding a small ivory rose bouquet, stone European city background softly blurred, luxurious analog fashion editorial photo, gentle luminous face and rich grayscale, portrait 4:5 with full head and breathing room. No groom, no lettering, no frame, no logo."
  },
  {
    "name": "maison-groom-v1",
    "width": 800,
    "height": 1000,
    "alpha": false,
    "prompt": "Create a standalone black-and-white waist-up groom portrait using the groom from the reference fictional couple. Preserve his face, dark wavy short hair, black tuxedo, white shirt and bow tie. He faces camera with a relaxed natural smile, stone European city background softly blurred, luxurious analog fashion editorial photograph, gentle facial light and rich grayscale, portrait 4:5 with full head and breathing room. No bride, no lettering, no frame, no logo."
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
const audio=Buffer.concat([header,pcm]);await fs.writeFile(path.join(theme,'public/audio/maison-notes.wav'),audio);
assets.push({path:'public/audio/maison-notes.wav',bytes:audio.length,sha256:createHash('sha256').update(audio).digest('hex'),licenseStatus:'original-generated',source:'Deterministic original harmonic synthesis in build-assets.mjs; 24s mono PCM 22050Hz, no third-party recording'});
// Reuse the existing project's finite VP8 container approach with this master's own photographs.
function size(value){let bytes=1;while(value>=2**(7*bytes)-1)bytes++;const result=Buffer.alloc(bytes);for(let i=bytes-1;i>=0;i--){result[i]=value%256;value=Math.floor(value/256);}result[0]|=1<<(8-bytes);return result;}
const element=(id,value)=>Buffer.concat([Buffer.from(id,'hex'),size(value.length),value]);
const integer=(id,value)=>{const bytes=Math.max(1,Math.ceil(Math.log2(value+1)/8)),data=Buffer.alloc(bytes);data.writeUIntBE(value,0,bytes);return element(id,data);};
const string=(id,value)=>element(id,Buffer.from(value)),master=(id,children)=>element(id,Buffer.concat(children));
const width=480,height=600,frames=[];
for(let i=0;i<24;i++){
  const zoom=1+(i%12)*.006,w=Math.round(width*zoom),h=Math.round(height*zoom);
  const input=path.join(theme,'public/images',i<12?'maison-couple-v1.webp':'maison-groom-v1.webp');
  const image=await sharp(input).resize(w,h,{fit:'cover'}).extract({left:Math.floor((w-width)/2),top:Math.floor((h-height)/2),width,height}).removeAlpha().webp({quality:70}).toBuffer();
  let vp8;for(let p=12;p+8<=image.length;){const length=image.readUInt32LE(p+4);if(image.toString('ascii',p,p+4)==='VP8 '){vp8=image.subarray(p+8,p+8+length);break;}p+=8+length+length%2;}
  if(!vp8)throw Error('Expected VP8 keyframe');const header=Buffer.from([0x81,0,0,0x80]);header.writeInt16BE(i*250,1);frames.push(element('A3',Buffer.concat([header,vp8])));
}
const duration=Buffer.alloc(8);duration.writeDoubleBE(6000);
const ebml=master('1A45DFA3',[integer('4286',1),integer('42F7',1),integer('42F2',4),integer('42F3',8),string('4282','webm'),integer('4287',2),integer('4285',2)]);
const info=master('1549A966',[integer('2AD7B1',1000000),string('4D80','Rimba'),string('5741','Rimba'),element('4489',duration)]);
const track=master('1654AE6B',[master('AE',[integer('D7',1),integer('73C5',1),integer('83',1),string('86','V_VP8'),integer('23E383',250000000),master('E0',[integer('B0',width),integer('BA',height)])])]);
const film=Buffer.concat([ebml,master('18538067',[info,track,master('1F43B675',[integer('E7',0),...frames])])]);
await fs.writeFile(path.join(theme,'public/video/maison-film.webm'),film);
assets.push({path:'public/video/maison-film.webm',bytes:film.length,sha256:createHash('sha256').update(film).digest('hex'),licenseStatus:'original-generated',source:'Own generated maison-couple-v1.webp and maison-groom-v1.webp; finite VP8 encoding via existing project approach',purpose:'6-second illustrative photo film, never merged into customer media'});
const thumbnail=await sharp(path.join(theme,'public/images/maison-couple-v1.webp')).resize(1080,1350,{fit:'cover',position:'attention'}).jpeg({quality:88,mozjpeg:true}).toBuffer();
await fs.writeFile(path.join(theme,'public/catalog-preview.jpg'),thumbnail);
assets.push({path:'public/catalog-preview.jpg',bytes:thumbnail.length,dimensions:{width:1080,height:1350},sha256:createHash('sha256').update(thumbnail).digest('hex'),licenseStatus:'generated',source:'public/images/maison-couple-v1.webp',purpose:'Catalog photograph matching this master; real static cover is catalog-cover.html'});
await fs.writeFile(path.join(theme,'assets.manifest.json'),JSON.stringify({templateId:'maison-monochrome-scroll',version:'1.0.0',assets},null,2)+'\n');
console.log(JSON.stringify({assets:assets.length,imageBytes:assets.filter(x=>x.path.endsWith('.webp')).reduce((sum,x)=>sum+x.bytes,0)}));

