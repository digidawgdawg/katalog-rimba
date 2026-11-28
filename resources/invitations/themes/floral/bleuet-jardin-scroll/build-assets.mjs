import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const theme=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(theme,'../../../../..');
const runtime=createRequire(path.join(root,'resources/js/build/package.json'));
const fontCache=path.join(root,'storage/framework/cache/bleuet-fontconfig');
await fs.mkdir(fontCache,{recursive:true});
const xml=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const fontConfig=path.join(fontCache,'fonts.conf');
await fs.writeFile(fontConfig,'<?xml version="1.0"?><fontconfig><dir>'+xml(path.join(root,'public/assets/fonts').replaceAll('\\','/'))+'</dir><cachedir>'+xml(fontCache.replaceAll('\\','/'))+'</cachedir></fontconfig>');
// Native font libraries on Windows need this configuration inherited at process startup.
if(process.env.FONTCONFIG_FILE!==fontConfig){
  const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),...process.argv.slice(2)],{env:{...process.env,FONTCONFIG_FILE:fontConfig,FONTCONFIG_PATH:fontCache},stdio:'inherit'});
  if(child.error)throw child.error;
  process.exit(child.status??1);
}
const sharp=runtime('sharp');
const definitions=[
  {
    "name": "bleuet-canopy-v1",
    "width": 1200,
    "height": 900,
    "alpha": true,
    "prompt": "Original botanical watercolor production cutout for a refined blue-and-white winter wedding invitation. A luxuriant asymmetrical floral canopy along the TOP EDGE only, cascading in tapered airy stems downward at both sides. Powder-blue roses, periwinkle-blue dahlia and hydrangea, cream-white anemone and white roses, sage eucalyptus leaves, slender evergreen pine needles, tiny dark blue berries, a few discreet small brown pinecones. Dense flowers at the very top, loose elegant foliage below, center lower half entirely empty and transparent for readable invitation names. Horizontal 4:3 composition, all tips fully visible, realistic fine hand-painted watercolor stationery aesthetic, transparent background with true alpha, no lettering, no card, no border, no vase, no logo."
  },
  {
    "name": "bleuet-swag-v1",
    "width": 1100,
    "height": 600,
    "alpha": true,
    "prompt": "Original watercolor floral horizontal swag cutout for blue and ivory wedding stationery. A small central powder-blue rose with tiny cream blossoms and dark blue berries, long finely painted silver-sage eucalyptus and evergreen pine branches extending gracefully left and right, one discreet pinecone each side. Airy elongated balanced silhouette, greenery never looks plastic, subtle watercolor paper grain inside leaves. Transparent outside the botanical arrangement, genuine alpha, no background, no lettering, no vase, no frame. Wide 2:1 production decoration, entire asset visible with breathing room."
  },
  {
    "name": "bleuet-paper-v1",
    "width": 1024,
    "height": 1024,
    "alpha": false,
    "prompt": "Original blank white handmade cold-pressed watercolor paper texture for blue wedding stationery. Square production texture, near ivory-white #FAFAF7, fine visible natural cotton fibers and delicate watercolor tooth, very low contrast, evenly lit straight on. Completely blank: no marks, no flowers, no objects, no folds, no text, no border, no shadows, no vignette. Readable as a refined subtle paper background."
  },
  {
    "name": "bleuet-couple-v1",
    "width": 1000,
    "height": 1500,
    "alpha": false,
    "prompt": "Original romantic wedding editorial photograph for a blue-white botanical invitation. Fictional adult Indonesian bride and groom in their late twenties holding hands and smiling softly at each other in an elegant botanical garden, groom in navy suit and ivory shirt, bride in ivory silk gown with a long veil holding a small blue hydrangea and white rose bouquet. Waist-up to knees portrait 2:3 with complete heads and breathing room. Pale cool daylight, soft focus evergreen and hydrangeas behind them, fine analog film style, natural warm faces and restrained powder-blue, ivory and sage palette. No text, no frame, no logo or UI."
  },
  {
    "name": "bleuet-petal-v1",
    "width": 160,
    "height": 160,
    "alpha": true,
    "prompt": "Single small powder-blue hydrangea flower petal cutout, one soft organic teardrop oval petal seen from above, delicately curved with subtle veins and pale blue watercolor shading, airy translucent edges. Centered fully visible on a genuinely transparent background. Production sprite for slow falling petals in a blue floral wedding invitation, simple natural silhouette, no stem, no additional objects, no text, no shadows or frame."
  },
  {
    "name": "bleuet-bride-v1",
    "width": 800,
    "height": 1000,
    "alpha": false,
    "prompt": "Standalone portrait of the fictional adult Indonesian bride from the reference couple photograph. Preserve her face, softly gathered dark hair, pearl earrings, ivory silk gown and translucent veil. Waist-up framing with complete head and breathing room, she smiles warmly at camera, holding her blue hydrangea and white rose bouquet. Same softly blurred botanical garden, cool pearly daylight, natural facial tones, premium analog wedding editorial photography, portrait 4:5. No groom, no lettering, no frame or logo."
  },
  {
    "name": "bleuet-groom-v1",
    "width": 800,
    "height": 1000,
    "alpha": false,
    "prompt": "Standalone portrait of the fictional adult Indonesian groom from the reference couple photograph. Preserve his face, wavy short dark hair, navy suit and ivory shirt with small white boutonniere. Waist-up framing with complete head and breathing room, relaxed natural smile at camera. Same softly blurred botanical garden with pale blue flowers, cool pearly daylight, natural facial tones, premium analog wedding editorial photography, portrait 4:5. No bride, no words, no frame or logo."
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
const audio=Buffer.concat([header,pcm]);await fs.writeFile(path.join(theme,'public/audio/bleuet-notes.wav'),audio);
assets.push({path:'public/audio/bleuet-notes.wav',bytes:audio.length,sha256:createHash('sha256').update(audio).digest('hex'),licenseStatus:'original-generated',source:'Deterministic original harmonic synthesis in build-assets.mjs; 24s mono PCM 22050Hz, no third-party recording'});
// Reuse the existing project's finite VP8 container approach with this master's own photographs.
function size(value){let bytes=1;while(value>=2**(7*bytes)-1)bytes++;const result=Buffer.alloc(bytes);for(let i=bytes-1;i>=0;i--){result[i]=value%256;value=Math.floor(value/256);}result[0]|=1<<(8-bytes);return result;}
const element=(id,value)=>Buffer.concat([Buffer.from(id,'hex'),size(value.length),value]);
const integer=(id,value)=>{const bytes=Math.max(1,Math.ceil(Math.log2(value+1)/8)),data=Buffer.alloc(bytes);data.writeUIntBE(value,0,bytes);return element(id,data);};
const string=(id,value)=>element(id,Buffer.from(value)),master=(id,children)=>element(id,Buffer.concat(children));
const width=480,height=600,frames=[];
for(let i=0;i<24;i++){
  const zoom=1+(i%12)*.006,w=Math.round(width*zoom),h=Math.round(height*zoom);
  const input=path.join(theme,'public/images',i<12?'bleuet-couple-v1.webp':'bleuet-groom-v1.webp');
  const image=await sharp(input).resize(w,h,{fit:'cover'}).extract({left:Math.floor((w-width)/2),top:Math.floor((h-height)/2),width,height}).removeAlpha().webp({quality:70}).toBuffer();
  let vp8;for(let p=12;p+8<=image.length;){const length=image.readUInt32LE(p+4);if(image.toString('ascii',p,p+4)==='VP8 '){vp8=image.subarray(p+8,p+8+length);break;}p+=8+length+length%2;}
  if(!vp8)throw Error('Expected VP8 keyframe');const header=Buffer.from([0x81,0,0,0x80]);header.writeInt16BE(i*250,1);frames.push(element('A3',Buffer.concat([header,vp8])));
}
const duration=Buffer.alloc(8);duration.writeDoubleBE(6000);
const ebml=master('1A45DFA3',[integer('4286',1),integer('42F7',1),integer('42F2',4),integer('42F3',8),string('4282','webm'),integer('4287',2),integer('4285',2)]);
const info=master('1549A966',[integer('2AD7B1',1000000),string('4D80','Rimba'),string('5741','Rimba'),element('4489',duration)]);
const track=master('1654AE6B',[master('AE',[integer('D7',1),integer('73C5',1),integer('83',1),string('86','V_VP8'),integer('23E383',250000000),master('E0',[integer('B0',width),integer('BA',height)])])]);
const film=Buffer.concat([ebml,master('18538067',[info,track,master('1F43B675',[integer('E7',0),...frames])])]);
await fs.writeFile(path.join(theme,'public/video/bleuet-film.webm'),film);
assets.push({path:'public/video/bleuet-film.webm',bytes:film.length,sha256:createHash('sha256').update(film).digest('hex'),licenseStatus:'original-generated',source:'Own generated bleuet-couple-v1.webp and bleuet-groom-v1.webp; finite VP8 encoding via existing project approach',purpose:'6-second illustrative photo film, never merged into customer media'});
// Draw a static stationery cover from the same local assets, fonts and sample data as the UI.
const sample=JSON.parse(await fs.readFile(path.join(theme,'invitation.config.json'),'utf8'));
const fontDir=path.join(root,'public/assets/fonts'),layers=[];
const markup=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
async function lettering(value,top,size,body=false){
 const input=await sharp({text:{text:'<span foreground="#303A48">'+markup(value)+'</span>',font:(body?'Mazzard':'Playfair Display SC')+' '+size,fontfile:path.join(fontDir,body?'MazzardM-Regular.otf':'PlayfairDisplaySC-Regular.ttf'),rgba:true,align:'centre'}}).png().toBuffer();
 const meta=await sharp(input).metadata();layers.push({input,left:Math.round((1080-meta.width)/2),top});
}
layers.push({input:await sharp(path.join(theme,'public/images/bleuet-canopy-v1.webp')).resize({width:1080}).toBuffer(),left:0,top:0});
await lettering(sample.coverTitle.toUpperCase(),535,24,true);
await lettering(sample.couple.bride.name,635,96);
await lettering('&',752,52);
await lettering(sample.couple.groom.name,835,96);
const date=new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:sample.timeZone}).format(new Date(sample.weddingDate));
await lettering(date,1012,33);
layers.push({input:await sharp(path.join(theme,'public/images/bleuet-swag-v1.webp')).resize({width:610}).toBuffer(),left:235,top:1120});
const thumbnail=await sharp(path.join(theme,'public/images/bleuet-paper-v1.webp')).resize(1080,1350,{fit:'cover'}).composite(layers).jpeg({quality:88,mozjpeg:true}).toBuffer();
await fs.writeFile(path.join(theme,'public/catalog-preview.jpg'),thumbnail);
assets.push({path:'public/catalog-preview.jpg',bytes:thumbnail.length,dimensions:{width:1080,height:1350},sha256:createHash('sha256').update(thumbnail).digest('hex'),licenseStatus:'generated',source:'Local paper/canopy/swag, Playfair Display SC and Mazzard plus invitation.config.json; native typography composition in build-assets.mjs',purpose:'Static cover thumbnail matching the botanical stationery design; not a browser screenshot. Interactive component also rendered in catalog-cover.html'});
await fs.writeFile(path.join(theme,'assets.manifest.json'),JSON.stringify({templateId:'bleuet-jardin-scroll',version:'1.0.0',assets},null,2)+'\n');
console.log(JSON.stringify({assets:assets.length,imageBytes:assets.filter(x=>x.path.endsWith('.webp')).reduce((sum,x)=>sum+x.bytes,0)}));

