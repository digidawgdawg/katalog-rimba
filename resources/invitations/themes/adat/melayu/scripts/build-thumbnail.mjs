import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const source=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=path.resolve(source,'../../../../..');
const require=createRequire(path.join(root,'resources/js/build/package.json'));
const sharp=require('sharp');
const config=JSON.parse(fs.readFileSync(path.join(source,'invitation.config.json'),'utf8'));
const fontfile=path.join(root,'public/assets/fonts/PlayfairDisplaySC-Regular.ttf');
const layers=[];
async function text(value,size,top,color='#183E33'){
  const escaped=value.replace(/[&<>]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[char]));
  const image=await sharp({text:{text:`<span foreground="${color}" size="${size*1024}">${escaped}</span>`,font:'Playfair Display SC',fontfile,rgba:true}}).png().toBuffer();
  const {width}=await sharp(image).metadata();layers.push({input:image,top,left:Math.round((1080-width)/2)});
}
const scrim=Buffer.from('<svg width="1080" height="1350" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="paper" x1="0" y1="0" x2="0" y2="1"><stop offset="25%" stop-color="#F7F1E3" stop-opacity="0"/><stop offset="62%" stop-color="#F7F1E3" stop-opacity=".8"/><stop offset="100%" stop-color="#F7F1E3" stop-opacity=".95"/></linearGradient></defs><rect width="1080" height="1350" fill="url(#paper)"/></svg>');
layers.push({input:scrim,top:0,left:0});
await text(config.coverTitle,28,560);
await text(config.couple.bride.name,90,650);
await text('&',42,755,'#886522');
await text(config.couple.groom.name,90,830);
await text(new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'}).format(new Date(config.weddingDate)),28,1040);
await text(config.couple.hashtag,21,1110);
await sharp(path.join(source,'public/images/melayu-garden-v3.webp')).resize(1080,1350,{fit:'cover',position:'centre'}).composite(layers).jpeg({quality:92,mozjpeg:true}).toFile(path.join(source,'public/catalog-preview.jpg'));
console.log('Melayu: lush garden and local Playfair Display SC thumbnail composed at 1080 x 1350');
