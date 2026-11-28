import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'..');
const library=path.join(root,'resources/invitations/themes');
const categories=['adat','elegant','floral','minimalist'];

test('each master has one category/id directory, separate source artwork and no package-level folders',()=>{
 assert.deepEqual(fs.readdirSync(library).filter(name=>fs.statSync(path.join(library,name)).isDirectory()).sort(),categories);
 let count=0;
 for(const category of categories)for(const entry of fs.readdirSync(path.join(library,category),{withFileTypes:true})){
  if(!entry.isDirectory())continue;
  assert.match(entry.name,/^[a-z][a-z0-9-]+$/);
  assert.ok(!['kenangan','kisah','warisan'].includes(entry.name));
  const folder=path.join(library,category,entry.name);
  assert.ok(fs.existsSync(path.join(folder,'invitation.config.json')),entry.name);
  assert.ok(!fs.readdirSync(folder).some(name=>/\.(?:png|jpe?g|webp)$/i.test(name)),entry.name+': source artwork belongs in assets/source');
  count++;
 }
 assert.ok(count>=42);
});

test('Laravel and the renderer resolve the same canonical folders while retaining every registered ID',()=>{
 const php=fs.readFileSync(path.join(root,'app/Services/WorkspaceThemeCatalog.php'),'utf8');
 const js=fs.readFileSync(path.join(root,'resources/js/build/build-renderers.mjs'),'utf8');
 const phpPaths=new Map([...php.matchAll(/'([a-z][a-z0-9-]+)' => \['path' => '([^']+)'/g)].map(match=>[match[1],match[2]]));
 const jsPaths=new Map([...js.matchAll(/'([a-z][a-z0-9-]+)': \{ path: '([^']+)'/g)].map(match=>[match[1],match[2]]));
 assert.ok(phpPaths.size>=42);assert.equal(jsPaths.size,phpPaths.size);
 for(const [id,relative] of phpPaths){
  assert.equal(jsPaths.get(id),relative,id);
  assert.equal(relative.split('/').length,2,id);
  assert.ok(fs.existsSync(path.join(library,relative,'src')),id);
 }
});

test('shared imports resolve from every reorganized template source',()=>{
 const walk=directory=>fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
  if(['public','assets','node_modules','.next','__tests__'].includes(entry.name)||entry.name.endsWith('.test.mjs'))return [];
  const filename=path.join(directory,entry.name);
  return entry.isDirectory()?walk(filename):/\.(?:[cm]?js|tsx?|css)$/.test(entry.name)?[filename]:[];
 });
 let checked=0;
 for(const filename of walk(library)){
  const content=fs.readFileSync(filename,'utf8');
  for(const match of content.matchAll(/(?:from\s*|@import\s*|import\s*\()\s*['"]((?:\.\.\/)+_shared\/[^'"\r\n]+)['"]/g)){
   const target=path.resolve(path.dirname(filename),match[1]);
   assert.ok(['','.ts','.tsx','.mjs','.js','.css'].some(extension=>fs.existsSync(target+extension)),path.relative(root,filename)+': '+match[1]);
   checked++;
  }
 }
 assert.ok(checked>100);
});

test('asset provenance paths still point to the preserved local source artwork',()=>{
 let checked=0;
 for(const category of categories)for(const entry of fs.readdirSync(path.join(library,category),{withFileTypes:true})){
  if(!entry.isDirectory())continue;
  const folder=path.join(library,category,entry.name);
  const inspect=value=>{
   if(!value||typeof value!=='object')return;
   for(const [key,item] of Object.entries(value)){
    if(['original','sourcePath','originalPath'].includes(key)&&typeof item==='string'&&/\.(?:png|jpe?g|webp)$/i.test(item)&&!/^https?:/i.test(item)){
     const base=item.startsWith('resources/')?root:folder;
     assert.ok(fs.existsSync(path.resolve(base,item)),category+'/'+entry.name+': '+item);
     checked++;
    }else if(item&&typeof item==='object')inspect(item);
   }
  };
  for(const file of fs.readdirSync(folder).filter(name=>/manifest.*\.json$/.test(name)))inspect(JSON.parse(fs.readFileSync(path.join(folder,file),'utf8')));
 }
 assert.ok(checked>100);
});
