import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const root=path.resolve(fileURLToPath(new URL('../',import.meta.url)));
const library=path.join(root,'resources/invitations/themes');
const apply=process.argv.includes('--apply');
const backup=path.join(root,'storage/app/private/reorganization-backups/2026-11-18');
const slash=value=>value.replaceAll('\\','/');
const inside=(base,value)=>value===base||value.startsWith(base+path.sep);
const exists=value=>{try{fs.lstatSync(value);return true;}catch(error){if(error.code==='ENOENT')return false;throw error;}};
const folders=[],internal=[],extras=[];

for(const category of fs.readdirSync(library)){
 const categoryRoot=path.join(library,category);
 if(!fs.statSync(categoryRoot).isDirectory())continue;
 for(const tier of fs.readdirSync(categoryRoot)){
  if(!['kenangan','kisah','warisan'].includes(tier))continue;
  const tierRoot=path.join(categoryRoot,tier);
  for(const entry of fs.readdirSync(tierRoot,{withFileTypes:true})){
   const oldPath=path.join(tierRoot,entry.name);
   if(entry.isDirectory()&&fs.existsSync(path.join(oldPath,'invitation.config.json'))){
    const manifestFile=path.join(oldPath,'template.manifest.json');
    const id=fs.existsSync(manifestFile)?JSON.parse(fs.readFileSync(manifestFile,'utf8')).templateId:entry.name.toLowerCase();
    if(!/^[a-z][a-z0-9-]+$/.test(id))throw new Error('Invalid template ID: '+id);
    const next=path.join(library,category==='dongeng'?'elegant':category,id);
    folders.push({old:oldPath,next,id});
    for(const item of fs.readdirSync(oldPath,{withFileTypes:true})){
     if(item.isFile()&&/\.(png|jpe?g|webp)$/i.test(item.name))internal.push({old:path.join(oldPath,item.name),next:path.join(next,'assets/source',item.name),parent:oldPath,inner:'assets/source/'+item.name});
     if(item.isFile()&&item.name.endsWith('.md')&&!['README.md','TEMPLATE.md','LICENSE.md'].includes(item.name))internal.push({old:path.join(oldPath,item.name),next:path.join(next,'docs/source',item.name),parent:oldPath,inner:'docs/source/'+item.name});
     if(item.isDirectory()&&item.name==='raw-assets')internal.push({old:path.join(oldPath,item.name),next:path.join(next,'assets/source/imported'),parent:oldPath,inner:'assets/source/imported'});
    }
   }else if(entry.isFile()){
    extras.push({old:oldPath,next:path.join(root,'resources/invitations/library-history',category,tier,entry.name)});
   }
  }
 }
}
if(!folders.length){console.log('Template library is already organized.');process.exit(0);}
const mappings=[...internal,...extras,...folders].sort((a,b)=>b.old.length-a.old.length);
const relocated=filename=>{const match=mappings.find(item=>inside(item.old,filename));return match?match.next+filename.slice(match.old.length):filename;};
const allowed=new Set(['.php','.ts','.tsx','.mjs','.cjs','.js','.css','.json','.jsonc','.md','.ps1','.xml','.yml','.yaml']);
const skip=new Set(['node_modules','vendor','.git','.agents','.codex','.claude','.autohand','.cortex','.devin','.impeccable','.qwen','.taste-skill','.npm-cache','.npm-logs','digitalrimba','library-history']);
const textFiles=[];
function collect(directory){
 for(const entry of fs.readdirSync(directory,{withFileTypes:true})){
  const filename=path.join(directory,entry.name);
  if(entry.isSymbolicLink())continue;
  if(entry.isDirectory()){
   if(skip.has(entry.name)||inside(path.join(root,'public/assets/renderers'),filename)||inside(path.join(root,'public/build'),filename))continue;
   if(directory===root&&entry.name==='storage'){
    for(const item of fs.readdirSync(filename,{withFileTypes:true}))if(item.isFile()&&['.mjs','.json'].includes(path.extname(item.name)))textFiles.push(path.join(filename,item.name));
    continue;
   }
   collect(filename);
  }else if(allowed.has(path.extname(entry.name))&&filename!==fileURLToPath(import.meta.url))textFiles.push(filename);
 }
}
collect(root);
const substitutions=mappings.flatMap(item=>{
 const oldRelative=slash(path.relative(root,item.old)),nextRelative=slash(path.relative(root,item.next));
 return [[oldRelative,nextRelative],[oldRelative.replace(/^resources\//,''),nextRelative.replace(/^resources\//,'')],[oldRelative.replaceAll('/','\\'),nextRelative.replaceAll('/','\\')],[slash(item.old),slash(item.next)],[item.old,item.next]];
}).sort((a,b)=>b[0].length-a[0].length);
function relativeReference(value,filename,nextFile){
 const trailing=/[\\/]$/.test(value);
 const absolute=path.resolve(path.dirname(filename),value);
 if(!inside(root,absolute))return value;
 const prefix=absolute.replace(/[*?].*$/,'');
 if(!exists(absolute)&&!exists(prefix)&&!['.ts','.tsx','.mjs','.js','.css','.json'].some(extension=>exists(absolute+extension)))return value;
 let result=slash(path.relative(path.dirname(nextFile),relocated(absolute)))||'.';
 if(!result.startsWith('.'))result='./'+result;
 if(trailing&&!result.endsWith('/'))result+='/';
 return result;
}
const changes=[];
for(const filename of textFiles){
 const original=fs.readFileSync(filename,'utf8'),nextFile=relocated(filename);
 let content=original;
 if(!filename.endsWith('.md')&&!filename.endsWith('next.config.ts')){
  content=content.replace(/(['"])((?:\.\.?[\\/])[^'"\r\n]*|\.\.?)\1/g,(_,quote,value)=>quote+relativeReference(value,filename,nextFile)+quote);
  if(filename.endsWith('package.json'))content=content.replace(/(?:\.\.\/)+[A-Za-z0-9_./*-]+/g,value=>relativeReference(value,filename,nextFile));
 }
 if(filename.endsWith('.md'))content=content.replace(/\]\((<?)([^)\r\n]+?)(>?)\)/g,(whole,open,value,close)=>{
  if(/^(?:https?:|#|mailto:)/.test(value))return whole;
  const [file,anchor]=value.split('#');
  const changed=relativeReference(file,filename,nextFile);
  return ']('+open+changed+(anchor?'#'+anchor:'')+close+')';
 });
 for(const [before,after] of substitutions)content=content.replaceAll(before,after);
 if(['app/Services/WorkspaceThemeCatalog.php','resources/js/build/build-renderers.mjs'].includes(slash(path.relative(root,filename)))){
  for(const folder of folders){const before=slash(path.relative(library,folder.old)),after=slash(path.relative(library,folder.next));content=content.replaceAll("'"+before+"'","'"+after+"'");}
 }
 for(const item of internal){
  if(!inside(item.parent,filename)&&!original.includes(slash(path.relative(root,item.parent))))continue;
  const name=path.basename(item.old);
  for(const quote of ['"',"'"])content=content.replaceAll(quote+name+quote,quote+item.inner+quote);
 }
 if(content!==original)changes.push({filename,nextFile,original,content});
}
for(const item of [...folders,...internal,...extras]){
 if(!inside(root,fs.realpathSync(item.old))||!inside(root,item.next))throw new Error('Move outside project refused.');
 const existingTarget=internal.includes(item)?item.next.replace(folders.find(folder=>folder.old===item.parent).next,item.parent):item.next;
 if(exists(existingTarget))throw new Error('Target already exists: '+existingTarget);
}
function verifyTree(directory){
 for(const entry of fs.readdirSync(directory,{withFileTypes:true})){
  if(entry.isSymbolicLink())throw new Error('Linked source folder must be reviewed before moving: '+path.join(directory,entry.name));
  if(entry.isDirectory())verifyTree(path.join(directory,entry.name));
 }
}
for(const folder of folders)verifyTree(folder.old);
console.log(JSON.stringify({masters:folders.length,sourceFiles:internal.length,legacyNotes:extras.length,textChanges:changes.length,apply}));
if(process.argv.includes('--details'))for(const change of changes)console.log(slash(path.relative(root,change.filename)));
if(!apply)process.exit(0);
const plan=JSON.stringify(mappings.map(({old,next})=>({from:slash(path.relative(root,old)),to:slash(path.relative(root,next))})),null,2);
if(exists(backup)){
 if(!process.argv.includes('--resume')||fs.readFileSync(path.join(backup,'moves.json'),'utf8')!==plan)throw new Error('Backup already exists; refusing to overwrite rollback evidence.');
 for(const change of changes)if(fs.readFileSync(path.join(backup,'text',path.relative(root,change.filename)),'utf8')!==change.original)throw new Error('Source changed since backup: '+change.filename);
}else{
 fs.mkdirSync(backup,{recursive:true});
 fs.writeFileSync(path.join(backup,'moves.json'),plan);
 for(const change of changes){const copy=path.join(backup,'text',path.relative(root,change.filename));fs.mkdirSync(path.dirname(copy),{recursive:true});fs.writeFileSync(copy,change.original);}
}
const hashes=internal.filter(item=>fs.statSync(item.old).isFile()&&!changes.some(change=>change.filename===item.old)).map(item=>({to:slash(path.relative(root,item.next)),sha256:createHash('sha256').update(fs.readFileSync(item.old)).digest('hex')}));
fs.writeFileSync(path.join(backup,'asset-hashes.json'),JSON.stringify(hashes,null,2));
function move(source,destination){
 if(!inside(root,fs.realpathSync(source))||!inside(root,path.resolve(destination))||exists(destination))throw new Error('Unsafe move refused: '+source);
 let ancestor=path.dirname(destination);while(!exists(ancestor))ancestor=path.dirname(ancestor);
 if(!inside(root,fs.realpathSync(ancestor)))throw new Error('Target parent leaves project.');
 fs.mkdirSync(path.dirname(destination),{recursive:true});
 try{fs.renameSync(source,destination);}catch(error){
  if(!['EPERM','EBUSY'].includes(error.code)||!fs.lstatSync(source).isDirectory())throw error;
  fs.mkdirSync(destination);
  for(const entry of fs.readdirSync(source))move(path.join(source,entry),path.join(destination,entry));
  try{fs.rmdirSync(source);}catch(removal){if(!['EPERM','EBUSY'].includes(removal.code))throw removal;console.log('Empty directory still held by Windows: '+slash(path.relative(root,source)));}
 }
}
for(const folder of folders)move(folder.old,folder.next);
for(const item of internal){const parent=folders.find(folder=>folder.old===item.parent);move(parent.next+item.old.slice(parent.old.length),item.next);}
for(const item of extras)move(item.old,item.next);
for(const change of changes)fs.writeFileSync(change.nextFile,change.content);
for(const row of hashes)if(createHash('sha256').update(fs.readFileSync(path.join(root,row.to))).digest('hex')!==row.sha256)throw new Error('Asset changed unexpectedly: '+row.to);
for(const category of fs.readdirSync(library)){
 const folder=path.join(library,category);
 if(!fs.statSync(folder).isDirectory())continue;
 for(const tier of ['kenangan','kisah','warisan']){const old=path.join(folder,tier);if(exists(old)&&fs.readdirSync(old).length===0)fs.rmdirSync(old);}
 if(fs.readdirSync(folder).length===0)fs.rmdirSync(folder);
}
console.log('Folder migration complete; all relocated source-asset hashes match. Backup: '+slash(path.relative(root,backup)));
