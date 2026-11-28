import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const theme=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(theme,'../../../../..');
const runtime=createRequire(path.join(root,'resources/js/build/package.json')),sharp=runtime('sharp');
const definitions=[
  {
    "name": "clair-couple-v1",
    "width": 1000,
    "height": 1500,
    "alpha": false,
    "prompt": "Original black-and-white wedding editorial photograph for Clair Obscur, a minimalist digital invitation. Fictional adult Indonesian bride and groom in their late twenties, standing closely facing each other at floor-to-ceiling windows overlooking a modern city skyline. Bride in a sleek ivory silk gown, groom in a simple dark suit and white shirt. Intimate natural smiles, entire heads and upper bodies visible, city buildings clearly recognizable yet softly out of focus. Vertical 2:3 composition, couple center to lower center with generous dark clear space in upper quarter for white invitation names. Soft backlit daylight, high contrast rich black and luminous grayscale, refined analog film grain. No text, no frame, no logo, no watermark."
  },
  {
    "name": "clair-venue-v1",
    "width": 1000,
    "height": 1250,
    "alpha": false,
    "prompt": "Original black-and-white architectural wedding editorial photograph of a fictional modern city wedding venue. Portrait 4:5. Elegant white neoclassical restaurant facade with tall arched entrance and simple stone steps, a few slender plants, strong diagonal late-afternoon light and shadows. Minimal understated urban architecture, no people, no cars, no lettering or signs. Rich grayscale, premium analog film texture, quiet realistic scene, no logos or frame."
  },
  {
    "name": "clair-detail-v1",
    "width": 1000,
    "height": 1250,
    "alpha": false,
    "prompt": "Original black-and-white intimate wedding detail photograph, vertical 4:5. Two adult hands with simple wedding bands gently joined on a windowsill, cropped to hands and ivory silk sleeve and dark tailored suit sleeve; blurred city skyline beyond glass. Natural anatomy, quiet editorial fashion framing with abundant softly lit negative space, deep charcoal and clean white midtones, subtle 35mm grain. Fictional subjects, no text, no logos, no frame or watermark."
  },
  {
    "name": "clair-bride-v1",
    "width": 800,
    "height": 1000,
    "alpha": false,
    "prompt": "Standalone black-and-white wedding editorial portrait of the fictional adult Indonesian bride from the reference photograph. Preserve her face, softly pinned dark hair, pearl earrings, sleek ivory silk gown and translucent veil. Waist-up pose with complete head and room around it, smiling softly at camera beside the same large city-facing window. Refined analog grayscale, soft backlight, rich dark midtones and luminous natural skin, portrait 4:5. No groom, no flowers, no text, no frame, no logos."
  },
  {
    "name": "clair-groom-v1",
    "width": 800,
    "height": 1000,
    "alpha": false,
    "prompt": "Standalone black-and-white wedding editorial portrait of the fictional adult Indonesian groom from the reference photograph. Preserve his face, softly wavy dark hair, simple dark tailored suit and white shirt. Waist-up pose with complete head and breathing room, smiling naturally at camera beside the same large city-facing window. Refined analog grayscale, gentle backlight, rich dark midtones and natural face, portrait 4:5. No bride, no flowers, no words, no border or logo."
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
const audio=Buffer.concat([header,pcm]);await fs.writeFile(path.join(theme,'public/audio/clair-notes.wav'),audio);
assets.push({path:'public/audio/clair-notes.wav',bytes:audio.length,sha256:createHash('sha256').update(audio).digest('hex'),licenseStatus:'original-generated',source:'Deterministic original harmonic synthesis in build-assets.mjs; 24s mono PCM 22050Hz, no third-party recording'});
// Reuse the existing project's finite VP8 container approach with this master's own photographs.
function size(value){let bytes=1;while(value>=2**(7*bytes)-1)bytes++;const result=Buffer.alloc(bytes);for(let i=bytes-1;i>=0;i--){result[i]=value%256;value=Math.floor(value/256);}result[0]|=1<<(8-bytes);return result;}
const element=(id,value)=>Buffer.concat([Buffer.from(id,'hex'),size(value.length),value]);
const integer=(id,value)=>{const bytes=Math.max(1,Math.ceil(Math.log2(value+1)/8)),data=Buffer.alloc(bytes);data.writeUIntBE(value,0,bytes);return element(id,data);};
const string=(id,value)=>element(id,Buffer.from(value)),master=(id,children)=>element(id,Buffer.concat(children));
const width=480,height=600,frames=[];
for(let i=0;i<24;i++){
  const zoom=1+(i%12)*.006,w=Math.round(width*zoom),h=Math.round(height*zoom);
  const input=path.join(theme,'public/images',i<12?'clair-couple-v1.webp':'clair-groom-v1.webp');
  const image=await sharp(input).resize(w,h,{fit:'cover'}).extract({left:Math.floor((w-width)/2),top:Math.floor((h-height)/2),width,height}).removeAlpha().webp({quality:70}).toBuffer();
  let vp8;for(let p=12;p+8<=image.length;){const length=image.readUInt32LE(p+4);if(image.toString('ascii',p,p+4)==='VP8 '){vp8=image.subarray(p+8,p+8+length);break;}p+=8+length+length%2;}
  if(!vp8)throw Error('Expected VP8 keyframe');const header=Buffer.from([0x81,0,0,0x80]);header.writeInt16BE(i*250,1);frames.push(element('A3',Buffer.concat([header,vp8])));
}
const duration=Buffer.alloc(8);duration.writeDoubleBE(6000);
const ebml=master('1A45DFA3',[integer('4286',1),integer('42F7',1),integer('42F2',4),integer('42F3',8),string('4282','webm'),integer('4287',2),integer('4285',2)]);
const info=master('1549A966',[integer('2AD7B1',1000000),string('4D80','Rimba'),string('5741','Rimba'),element('4489',duration)]);
const track=master('1654AE6B',[master('AE',[integer('D7',1),integer('73C5',1),integer('83',1),string('86','V_VP8'),integer('23E383',250000000),master('E0',[integer('B0',width),integer('BA',height)])])]);
const film=Buffer.concat([ebml,master('18538067',[info,track,master('1F43B675',[integer('E7',0),...frames])])]);
await fs.writeFile(path.join(theme,'public/video/clair-film.webm'),film);
assets.push({path:'public/video/clair-film.webm',bytes:film.length,sha256:createHash('sha256').update(film).digest('hex'),licenseStatus:'original-generated',source:'Own generated clair-couple-v1.webp and clair-groom-v1.webp; finite VP8 encoding via existing project approach',purpose:'6-second illustrative photo film, never merged into customer media'});
const thumbnail=await sharp(path.join(theme,'public/images/clair-couple-v1.webp')).resize(1080,1350,{fit:'cover',position:'attention'}).jpeg({quality:88,mozjpeg:true}).toBuffer();
await fs.writeFile(path.join(theme,'public/catalog-preview.jpg'),thumbnail);
assets.push({path:'public/catalog-preview.jpg',bytes:thumbnail.length,dimensions:{width:1080,height:1350},sha256:createHash('sha256').update(thumbnail).digest('hex'),licenseStatus:'generated',source:'public/images/clair-couple-v1.webp',purpose:'Catalog photograph matching this master; real static cover is catalog-cover.html'});
await fs.writeFile(path.join(theme,'assets.manifest.json'),JSON.stringify({templateId:'clair-obscur-scroll',version:'1.0.0',assets},null,2)+'\n');
console.log(JSON.stringify({assets:assets.length,imageBytes:assets.filter(x=>x.path.endsWith('.webp')).reduce((sum,x)=>sum+x.bytes,0)}));

