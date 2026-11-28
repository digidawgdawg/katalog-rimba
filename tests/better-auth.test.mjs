import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {randomUUID,createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {mkdirSync,unlinkSync,existsSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {passwordOperation} from '../resources/auth/better-auth.mjs';

process.env.BCRYPT_ROUNDS='4';
const directory=resolve('storage/framework/testing/better-auth');
mkdirSync(directory,{recursive:true});
function worker(packet){return new Promise((done,reject)=>{
 const child=spawn(process.execPath,[resolve('bootstrap/cache/better-auth-worker.mjs')],{stdio:['pipe','pipe','pipe'],windowsHide:true});
 const timer=setTimeout(()=>child.kill(),30000);
 let output='';child.stdout.on('data',part=>output+=part);child.stderr.resume();child.on('error',reject);
 child.on('close',()=>{clearTimeout(timer);try{done(JSON.parse(output))}catch{reject(new Error('Invalid worker response'))}});child.stdin.end(JSON.stringify(packet));
})}
async function fixture(t){
 const database=resolve(directory,randomUUID()+'.sqlite');
 t.after(()=>{for(const path of [database,database+'-wal',database+'-shm'])if(existsSync(path))unlinkSync(path)});
 const config={database,secret:'test-only-secret-with-at-least-thirty-two-characters',baseURL:'http://localhost:8000',php:'php',passwordHelper:resolve('resources/auth/password.php'),hashing:{driver:'bcrypt',bcrypt:{rounds:4,verify:true}}};
 const install=await worker({operation:'install',config});assert.equal(install.ok,true,'native Better Auth migrations run');
 const passwordHash=await passwordOperation('php','hash','CorrectPassword123',undefined,config.hashing);
 const customer={id:41,name:'Sari',email:'sari@example.test',role:'customer',emailVerified:true,passwordHash};
 return {config,customer,password:'CorrectPassword123'};
}
test('real Better Auth accepts the existing Laravel hash and rejects an incorrect password',async t=>{
 const packet=await fixture(t);
 const health=await worker({config:packet.config,operation:'health'});assert.equal(health.ok,true);assert.equal(health.engine,'better-auth');
 const signedIn=await worker({...packet,operation:'login',email:packet.customer.email,remember:true});
 assert.equal(signedIn.ok,true);assert.equal(signedIn.engine,'better-auth');assert.equal(signedIn.userId,'rimba-41');assert.match(signedIn.cookie,/session_token=/);
 const db=new DatabaseSync(packet.config.database);
 const session=db.prepare('SELECT * FROM session WHERE token = ?').get(signedIn.token);
 assert.equal(session.userId,'rimba-41');assert.equal(session.passwordVersion,createHash('sha256').update(packet.customer.passwordHash).digest('hex'));
 db.close();
 const failed=await worker({...packet,operation:'login',email:packet.customer.email,password:'IncorrectPassword123'});
 assert.equal(failed.ok,false);assert.equal(failed.code,'INVALID_CREDENTIALS');assert.equal(failed.token,undefined);
});
test('registration invokes the native signup endpoint with the same business identity',async t=>{
 const packet=await fixture(t);
 const registered=await worker({...packet,operation:'register'});
 assert.equal(registered.ok,true);assert.equal(registered.userId,'rimba-41');
 const db=new DatabaseSync(packet.config.database);
 assert.equal(db.prepare('SELECT COUNT(*) AS total FROM user').get().total,1);
 assert.equal(db.prepare('SELECT password FROM account WHERE providerId = ?').get('credential').password,packet.customer.passwordHash);
 db.close();
});
test('the private Google session uses the SDK and never accepts an admin identity',async t=>{
 const packet=await fixture(t);
 const google=await worker({...packet,operation:'google',customer:{...packet.customer,googleId:'verified-google-sub',googleVerified:true}});
 assert.equal(google.ok,true);assert.equal(google.engine,'better-auth');
 const admin=await worker({...packet,operation:'login',email:packet.customer.email,customer:{...packet.customer,role:'admin'}});
 assert.equal(admin.ok,false);assert.equal(admin.token,undefined);
 const unverified=await worker({...packet,operation:'google',customer:{...packet.customer,googleId:'unverified-sub'}});
 assert.equal(unverified.ok,false);assert.equal(unverified.token,undefined);
});
test('an unknown email never creates a customer or session',async t=>{
 const packet=await fixture(t);
 const result=await worker({config:packet.config,operation:'login',email:'unknown@example.test',password:packet.password});
 assert.equal(result.ok,false);
 const db=new DatabaseSync(packet.config.database);
 assert.equal(db.prepare('SELECT COUNT(*) AS total FROM user').get().total,0);
 assert.equal(db.prepare('SELECT COUNT(*) AS total FROM session').get().total,0);
 db.close();
});

test('simultaneous first logins keep one identity and credential and issue separate valid sessions',async t=>{
 const packet=await fixture(t);
 const results=await Promise.all(Array.from({length:6},()=>worker({...packet,operation:'login',email:packet.customer.email,remember:true})));
 assert.deepEqual(results.map(result=>result.ok),Array(6).fill(true),'every correct first login succeeds');
 assert.equal(new Set(results.map(result=>result.token)).size,6);
 const db=new DatabaseSync(packet.config.database);
 try{
  assert.equal(db.prepare('SELECT COUNT(*) AS total FROM user').get().total,1);
  assert.equal(db.prepare('SELECT COUNT(*) AS total FROM account WHERE providerId = ?').get('credential').total,1);
  for(const result of results){
   const session=db.prepare('SELECT userId, passwordVersion FROM session WHERE token = ?').get(result.token);
   assert.equal(session.userId,'rimba-41');
   assert.equal(session.passwordVersion,createHash('sha256').update(packet.customer.passwordHash).digest('hex'));
  }
 }finally{db.close();}
});
