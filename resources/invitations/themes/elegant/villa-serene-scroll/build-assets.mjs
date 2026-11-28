import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const theme=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(theme,'../../../../..');
const runtime=createRequire(path.join(root,'resources/js/build/package.json')),sharp=runtime('sharp');
const definitions=[
  {
    "name": "villa-couple-v1",
    "width": 1000,
    "height": 1500,
    "alpha": false,
    "prompt": "Original photorealistic luxury wedding editorial, vertical portrait 2:3. A fictional adult Indonesian bride and groom in their late twenties walking away hand in hand along a historic Italian lakeside stone terrace, Lake Como-style mountains and water, cypress and olive trees, warm ivory dusk. Groom in tailored pale taupe suit, bride in timeless ivory silk wedding gown with low back and flowing train, hair in elegant dark bun. Natural candid unposed moment, both full length in lower two thirds, warm cinematic film grain, muted champagne beige and sage, realistic fabric, subdued and intimate. Leave calm light sky in upper third for heading overlay. No text, no typography, no logos, no frame, no device. Production hero photograph asset for Villa Serene wedding invitation."
  },
  {
    "name": "villa-detail-v1",
    "width": 900,
    "height": 1125,
    "alpha": false,
    "prompt": "Original photorealistic luxury wedding still life, vertical 4:5 photograph. Two simple gold wedding bands on a delicate ivory ceramic dish, pale folded natural linen, a small white baby's breath and olive sprig, unmarked cream cotton-paper invitation partly in background with absolutely no lettering, soft window light and realistic gentle shadows, calm warm beige champagne taupe palette, high-end fine-art editorial film photography, tactile detail, elegant quiet composition. No text, no logos, no watermark, no borders."
  },
  {
    "name": "villa-venue-v1",
    "width": 900,
    "height": 1125,
    "alpha": false,
    "prompt": "Original photorealistic wedding venue editorial photograph, portrait 4:5. Intimate outdoor reception beside a calm Italian lake with hazy mountains, old villa stone terrace, a long elegant dinner table with natural ivory linen, simple clear glassware, taper candles, white flowers and olive branches. Warm late-afternoon champagne and taupe palette, realistic soft film grain, empty chairs, no guests, no logos or lettering, refined quiet luxury, no UI or frame. Front portion of table lower half, lake and villa garden upper half."
  },
  {
    "name": "villa-paper-v1",
    "width": 1024,
    "height": 1024,
    "alpha": false,
    "prompt": "A flat premium warm ivory handmade cotton-paper texture for a wedding invitation website. Entire square image is blank unmarked pale parchment #F2EBDF with subtle fine fibers and very soft natural mottling, almost uniform light warm beige, photographed straight-on, no folds, no objects, no shadow gradient, no lettering, no flowers, no border. A gentle seamless-looking production paper background, delicate low contrast suitable behind dark readable text."
  },
  {
    "name": "villa-bride-v1",
    "width": 900,
    "height": 1125,
    "alpha": false,
    "prompt": "Original photorealistic portrait of a fictional Indonesian bride in her late twenties at an old lakeside villa terrace. Ivory silk wedding gown, elegant dark hair in a low bun, pearl earrings, gentle happy smile toward the camera, waist-up natural portrait with full head and breathing room. Warm golden late-afternoon side light, softly blurred lake, stonework and olive foliage background, muted champagne taupe and ivory palette, fine fashion editorial film grain, realistic features, no flowers in hands, no frame, no text or logos. Match the restrained Italian lakeside wedding mood of Villa Serene."
  },
  {
    "name": "villa-groom-v1",
    "width": 900,
    "height": 1125,
    "alpha": false,
    "prompt": "Original photorealistic portrait of a fictional Indonesian groom in his late twenties at an old lakeside villa terrace. Tailored pale taupe suit, ivory shirt, dark short neat hair, warm natural smile toward the camera, waist-up portrait with full head and breathing room. Warm golden late-afternoon side light, softly blurred lake, stonework and olive foliage background, muted champagne taupe and ivory palette, fine fashion editorial film grain, realistic features, no bride or other people, no frame, no text or logos. Match the restrained Italian lakeside wedding mood of Villa Serene."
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
const audio=Buffer.concat([header,pcm]);await fs.writeFile(path.join(theme,'public/audio/villa-notes.wav'),audio);
assets.push({path:'public/audio/villa-notes.wav',bytes:audio.length,sha256:createHash('sha256').update(audio).digest('hex'),licenseStatus:'original-generated',source:'Deterministic original harmonic synthesis in build-assets.mjs; 24s mono PCM 22050Hz, no third-party recording'});
// Reuse the existing project's finite VP8 container approach with this master's own photographs.
function size(value){let bytes=1;while(value>=2**(7*bytes)-1)bytes++;const result=Buffer.alloc(bytes);for(let i=bytes-1;i>=0;i--){result[i]=value%256;value=Math.floor(value/256);}result[0]|=1<<(8-bytes);return result;}
const element=(id,value)=>Buffer.concat([Buffer.from(id,'hex'),size(value.length),value]);
const integer=(id,value)=>{const bytes=Math.max(1,Math.ceil(Math.log2(value+1)/8)),data=Buffer.alloc(bytes);data.writeUIntBE(value,0,bytes);return element(id,data);};
const string=(id,value)=>element(id,Buffer.from(value)),master=(id,children)=>element(id,Buffer.concat(children));
const width=480,height=600,frames=[];
for(let i=0;i<24;i++){
  const zoom=1+(i%12)*.006,w=Math.round(width*zoom),h=Math.round(height*zoom);
  const input=path.join(theme,'public/images',i<12?'villa-couple-v1.webp':'villa-groom-v1.webp');
  const image=await sharp(input).resize(w,h,{fit:'cover'}).extract({left:Math.floor((w-width)/2),top:Math.floor((h-height)/2),width,height}).removeAlpha().webp({quality:70}).toBuffer();
  let vp8;for(let p=12;p+8<=image.length;){const length=image.readUInt32LE(p+4);if(image.toString('ascii',p,p+4)==='VP8 '){vp8=image.subarray(p+8,p+8+length);break;}p+=8+length+length%2;}
  if(!vp8)throw Error('Expected VP8 keyframe');const header=Buffer.from([0x81,0,0,0x80]);header.writeInt16BE(i*250,1);frames.push(element('A3',Buffer.concat([header,vp8])));
}
const duration=Buffer.alloc(8);duration.writeDoubleBE(6000);
const ebml=master('1A45DFA3',[integer('4286',1),integer('42F7',1),integer('42F2',4),integer('42F3',8),string('4282','webm'),integer('4287',2),integer('4285',2)]);
const info=master('1549A966',[integer('2AD7B1',1000000),string('4D80','Rimba'),string('5741','Rimba'),element('4489',duration)]);
const track=master('1654AE6B',[master('AE',[integer('D7',1),integer('73C5',1),integer('83',1),string('86','V_VP8'),integer('23E383',250000000),master('E0',[integer('B0',width),integer('BA',height)])])]);
const film=Buffer.concat([ebml,master('18538067',[info,track,master('1F43B675',[integer('E7',0),...frames])])]);
await fs.writeFile(path.join(theme,'public/video/villa-film.webm'),film);
assets.push({path:'public/video/villa-film.webm',bytes:film.length,sha256:createHash('sha256').update(film).digest('hex'),licenseStatus:'original-generated',source:'Own generated villa-couple-v1.webp and villa-groom-v1.webp; finite VP8 encoding via existing project approach',purpose:'6-second illustrative photo film, never merged into customer media'});
const thumbnail=await sharp(path.join(theme,'public/images/villa-couple-v1.webp')).resize(1080,1350,{fit:'cover',position:'attention'}).jpeg({quality:88,mozjpeg:true}).toBuffer();
await fs.writeFile(path.join(theme,'public/catalog-preview.jpg'),thumbnail);
assets.push({path:'public/catalog-preview.jpg',bytes:thumbnail.length,dimensions:{width:1080,height:1350},sha256:createHash('sha256').update(thumbnail).digest('hex'),licenseStatus:'generated',source:'public/images/villa-couple-v1.webp',purpose:'Catalog photograph matching this master; real static cover is catalog-cover.html'});
await fs.writeFile(path.join(theme,'assets.manifest.json'),JSON.stringify({templateId:'villa-serene-scroll',version:'1.0.0',assets},null,2)+'\n');
console.log(JSON.stringify({assets:assets.length,imageBytes:assets.filter(x=>x.path.endsWith('.webp')).reduce((sum,x)=>sum+x.bytes,0)}));

