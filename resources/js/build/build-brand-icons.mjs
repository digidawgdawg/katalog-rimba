import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const runtime=createRequire(new URL('./package.json',import.meta.url));
const sharp=runtime('sharp');
const original=path.join(root,'resources/invitations/_shared/rimba-mark.png');
const mark=await sharp(original).trim().png().toBuffer();

async function icon(size){
  const inset=Math.max(2,Math.round(size*.12));
  const {data,info}=await sharp(mark).resize(size-inset*2,size-inset*2,{fit:'contain',background:'#00000000'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  // Use the site's cream token (#FAF9F6), preserving the original mark's alpha and shape.
  for(let pixel=0;pixel<data.length;pixel+=info.channels)data.set([250,249,246],pixel);
  const foreground=await sharp(data,{raw:info}).png().toBuffer();
  return sharp({create:{width:size,height:size,channels:4,background:'#00000000'}})
    .composite([{input:foreground,gravity:'centre'}]).png().toBuffer();
}

const sizes=[16,32,48],images=await Promise.all(sizes.map(icon));
const header=Buffer.alloc(6+16*images.length);
header.writeUInt16LE(1,2);header.writeUInt16LE(images.length,4);
let offset=header.length;
images.forEach((image,index)=>{
  const entry=6+index*16;
  header[entry]=sizes[index];header[entry+1]=sizes[index];
  header.writeUInt16LE(1,entry+4);header.writeUInt16LE(32,entry+6);
  header.writeUInt32LE(image.length,entry+8);header.writeUInt32LE(offset,entry+12);
  offset+=image.length;
});
await fs.writeFile(path.join(root,'public/favicon.ico'),Buffer.concat([header,...images]));
await fs.writeFile(path.join(root,'public/assets/rimba-favicon.png'),await icon(64));
console.log('Cream Rimba monogram on transparent background: PNG 64px; ICO 16/32/48px.');
