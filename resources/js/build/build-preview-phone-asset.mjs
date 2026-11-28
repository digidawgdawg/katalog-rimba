import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const runtime=createRequire(new URL('./package.json',import.meta.url));
const sharp=runtime('sharp');
const original=path.join(root,'resources/invitations/_shared/iphone-preview-burgundy.png');
const result=await sharp(original).resize(784,1600,{fit:'inside',withoutEnlargement:true}).webp({quality:92,alphaQuality:100,effort:5}).toBuffer();
const metadata=await sharp(result).metadata();
const stats=await sharp(result).stats();
if(!metadata.hasAlpha||stats.channels[3]?.min!==0)throw Error('Phone screen must retain its transparent aperture');
await fs.writeFile(path.join(root,'public/assets/invitation-phone-burgundy.webp'),result);
console.log(JSON.stringify({asset:'invitation-phone-burgundy.webp',width:metadata.width,height:metadata.height,bytes:result.length,alpha:metadata.hasAlpha}));
