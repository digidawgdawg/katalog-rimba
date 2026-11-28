// Server-only artifact. Never write authentication runtime code into public/build.
import {rolldown} from 'rolldown';
import {mkdirSync,readFileSync,renameSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const directory=resolve(root,'bootstrap/cache');
mkdirSync(directory,{recursive:true});
const version=JSON.parse(readFileSync(resolve(root,'node_modules/better-auth/package.json'),'utf8')).version;
const cookieVersion=JSON.parse(readFileSync(resolve(root,'node_modules/better-call/package.json'),'utf8')).version;
if(version!=='1.7.27'||cookieVersion!=='1.4.6')throw new Error('Review the Better Auth and cookie interoperability before changing the resolved versions.');
const bundle=await rolldown({input:resolve(root,'resources/auth/worker.mjs'),platform:'node',external:id=>id.startsWith('node:')||id.startsWith('bun:')});
await bundle.write({file:resolve(directory,'better-auth-worker.mjs.tmp'),format:'esm',codeSplitting:false});
await bundle.close();
renameSync(resolve(directory,'better-auth-worker.mjs.tmp'),resolve(directory,'better-auth-worker.mjs'));
console.log(`Better Auth ${version}: private server runtime built.`);
