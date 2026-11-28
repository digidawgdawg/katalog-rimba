import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const theme=fileURLToPath(new URL('../',import.meta.url)),root=fileURLToPath(new URL('../../../../../../',import.meta.url));
const runtime=createRequire(path.join(root,'resources/js/build/package.json')),sharp=runtime('sharp');
const input=JSON.parse(await fs.readFile(path.join(theme,'assets/generated/prompts.json'),'utf8'));
const entries=[];
for(const item of input){
  const original=await fs.readFile(path.join(theme,'assets/generated',item.id+'.png'));
  const output=path.join(theme,'public/images',item.id+'.webp');
  await sharp(original).resize({width:item.id.includes('vinyl')?640:1000,height:1200,fit:'inside',withoutEnlargement:true}).webp({quality:87,alphaQuality:100}).toFile(output);
  const bytes=await fs.readFile(output),meta=await sharp(bytes).metadata(),stats=await sharp(bytes).stats();
  if(item.transparent&&(!meta.hasAlpha||stats.channels[3].min!==0))throw Error('Transparent asset required: '+item.id);
  entries.push({id:item.id,source:'assets/generated/'+item.id+'.png',path:'public/images/'+item.id+'.webp',width:meta.width,height:meta.height,alpha:meta.hasAlpha,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),generator:'image_gen built-in',prompt:item.prompt,usage:item.id.includes('demo')||/bride|groom/.test(item.id)?'Fictional generated demo people; catalog only or uploaded customer media':'Original decorative artwork'});
}
const cropSource=path.join(theme,'public/images/rouge-demo-couple-v1.webp'),meta=await sharp(cropSource).metadata();
for(const [name,left,top,width,height] of [['bouquet',.51,.53,.40,.40],['hands',.38,.69,.42,.25]]){
 const file='public/images/rouge-demo-'+name+'-v1.webp';
 await sharp(cropSource).extract({left:Math.floor(meta.width*left),top:Math.floor(meta.height*top),width:Math.floor(meta.width*width),height:Math.floor(meta.height*height)}).webp({quality:90}).toFile(path.join(theme,file));
 const bytes=await fs.readFile(path.join(theme,file)),info=await sharp(bytes).metadata();entries.push({id:'rouge-demo-'+name+'-v1',path:file,source:'rouge-demo-couple-v1',width:info.width,height:info.height,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),usage:'Detail crop of generated demo photograph'});
}
for(const [id,file] of [['rouge-nocturne','public/audio/rouge-nocturne.wav'],['rouge-memories','public/video/rouge-memories.webm']]){const bytes=await fs.readFile(path.join(theme,file));entries.push({id,path:file,source:'scripts/build-demo-media.mjs',bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),usage:'Original synthesized instrumental or photo film, catalog demonstration only'});}
await fs.writeFile(path.join(theme,'assets.manifest.json'),JSON.stringify({templateId:'cherie-rouge-scroll',version:'1.0.0',assets:entries},null,2)+'\n');
await fs.copyFile(path.join(root,'resources/invitations/_shared/rimba-mark.png'),path.join(theme,'public/icon.png'));
console.log('Cherie Rouge: '+entries.length+' local assets built with source prompts and metadata.');
