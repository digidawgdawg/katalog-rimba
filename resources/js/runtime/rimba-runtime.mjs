import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { RuntimeSupervisor } from './runtime-supervisor.mjs';

const workspace = fileURLToPath(new URL('../../../', import.meta.url));
const directory = path.join(workspace,'storage/app/private/runtime');
const stateFile = path.join(directory,'supervisor.json');
const profileFile = path.join(directory,'profile.json');
const identity = crypto.createHash('sha256').update(workspace.toLowerCase()).digest('hex').slice(0,20);
const socketPath = process.platform === 'win32' ? `\\\\.\\pipe\\rimba-${identity}` : path.join(directory,'control.sock');
const pause = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
const monitorInterval = 5000;
const readJson = filename => JSON.parse(fs.readFileSync(filename,'utf8').replace(/^\uFEFF/,''));

async function control(action) {
    const state = readJson(stateFile);
    return new Promise((resolve,reject) => {
        const socket = net.connect(socketPath);
        let buffer = '';let finished=false;
        socket.setTimeout(5000, () => socket.destroy(new Error('Pengelola tidak merespons.')));
        socket.once('error',reject);
        socket.once('close',()=>{if(!finished)reject(new Error('Koneksi pengelola berakhir sebelum respons diterima.'));});
        socket.once('connect',() => socket.write(JSON.stringify({token:state.token, action})+'\n'));
        socket.on('data',chunk => {
            buffer += chunk.toString();
            if (buffer.length > 65536) return socket.destroy(new Error('Respons pengelola tidak valid.'));
            if (!buffer.includes('\n')) return;
            try {const result=JSON.parse(buffer.split('\n')[0]);finished=true;resolve(result);socket.end();} catch(error) {socket.destroy();reject(error);}
        });
    });
}

function validateProfile(profile) {
    if (profile.version !== 1 || path.resolve(profile.workspace) !== path.resolve(workspace) || !Array.isArray(profile.services) || !profile.services.length) {
        throw new Error('Konfigurasi runtime tidak cocok dengan workspace ini.');
    }
    const ids = new Set();
    for (const service of profile.services) {
        const allowedDirectories = [workspace, path.join(workspace,'public')];
        const builtThemes = {'prada-melati':'adat/kenangan/prada-melati','insang-kencana':'adat/kenangan/insang-kencana','twilight-castle':'dongeng/kisah/twilight-castle'};
        if (Object.hasOwn(builtThemes,service.id)) allowedDirectories.push(path.join(workspace,'storage/app/private/theme-previews/npm-compatible-4dad614/invitation/themes',builtThemes[service.id]));
        if (!['web','warm-narrative','prada-melati','insang-kencana','twilight-castle','noir-vow'].includes(service.id) || ids.has(service.id) || !Array.isArray(service.args)
            || typeof service.command !== 'string' || !service.args.every(value => typeof value === 'string')
            || !allowedDirectories.map(value=>path.resolve(value)).includes(path.resolve(service.cwd))) {
            throw new Error('Layanan runtime tidak valid.');
        }
        ids.add(service.id);
        const origin = new URL(service.origin);
        if (origin.protocol !== 'http:' || origin.username || origin.password || !origin.port || new URL(service.health.url).origin !== origin.origin) {
            throw new Error('Alamat pemeriksaan layanan tidak valid.');
        }
    }
}

async function run() {
    fs.mkdirSync(directory,{recursive:true});
    const profile = readJson(profileFile);
    validateProfile(profile);
    const token = crypto.randomBytes(32).toString('base64url');
    const log = (event,data={}) => {
        const line = JSON.stringify({time:new Date().toISOString(),event,...data});
        if(event!=='process_output')console.log(line);
        const logfile=path.join(directory,`events-${new Date().toISOString().slice(0,10)}.jsonl`);
        try {if (!fs.existsSync(logfile) || fs.statSync(logfile).size < 4194304) fs.appendFileSync(logfile,line+'\n');}
        catch {console.error('Log runtime belum dapat ditulis.');}
    };
    const supervisor = new RuntimeSupervisor(profile.services,{log});
    let stopping = false;
    let monitor;
    const status = () => ({running:true,stopping,ready:!stopping&&supervisor.status().every(service=>service.state==='ready'),services:supervisor.status(),external:profile.external});
    const shutdown = async () => {
        if (stopping) return {ok:false,message:'Penghentian layanan sedang diproses.'};
        stopping = true; clearInterval(monitor);
        try {await supervisor.stop();}
        catch(error) {stopping=false;monitor=setInterval(()=>supervisor.tick().catch(failure=>log('monitor_error',{message:failure.message})),monitorInterval);log('shutdown_failed',{message:error.message});return {ok:false,message:error.message};}
        log('supervisor_stopped');
        server.close(() => {
            try {if (readJson(stateFile).token === token) fs.unlinkSync(stateFile);} catch { /* A stale state never authorizes stopping another process. */ }
            process.exit(0);
        });
        return {ok:true};
    };
    const server = net.createServer(socket => {
        let buffer=''; let handled=false;
        socket.setTimeout(5000,()=>socket.destroy());
        socket.on('error',()=>{});
        socket.on('data',chunk => {
            if (handled) return;
            buffer += chunk.toString();
            if (buffer.length>4096) return socket.destroy();
            if (!buffer.includes('\n')) return;
            handled=true;
            try {
                const message=JSON.parse(buffer.split('\n')[0]);
                const supplied=Buffer.from(typeof message.token === 'string' ? message.token : '');
                const expected=Buffer.from(token);
                if (supplied.length!==expected.length || !crypto.timingSafeEqual(supplied,expected)) return socket.destroy();
                if (message.action==='status') socket.end(JSON.stringify(status())+'\n');
                else if (message.action==='stop') {void shutdown().then(result=>socket.end(JSON.stringify(result)+'\n'));}
                else socket.destroy();
            } catch {socket.destroy();}
        });
    });
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(socketPath,resolve);});
    try {fs.writeFileSync(stateFile,JSON.stringify({pid:process.pid,token,startedAt:new Date().toISOString()},null,2),{mode:0o600});}
    catch(error) {server.close();throw error;}
    process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
    log('supervisor_started',{services:profile.services.map(service=>service.id)});
    await supervisor.prepare();
    if (stopping) return;
    await supervisor.tick();
    monitor=setInterval(()=>supervisor.tick().catch(error=>log('monitor_error',{message:error.message})),monitorInterval);
}

function display(status) {
    for (const service of status.services) console.log(`${service.id}: ${service.state} (${service.ownership}) ${service.origin}${service.message ? ' — '+service.message : ''}`);
}

async function main() {
    const action=process.argv[2]??'status';
    const json=process.argv.includes('--json');
    if (action==='run') {await run();return;}
    if (action==='stop') {
        let result;
        try {
            result=await control('stop');
        } catch(error) {if(['ENOENT','ECONNREFUSED'].includes(error.code)){console.log('Pengelola Rimba tidak berjalan.');return;}throw error;}
        if(!result.ok)throw new Error(result.message);
        for(let attempt=0;attempt<40;attempt++){await pause(250);try{await control('status');}catch{break;}}
        console.log('Pengelola dihentikan. Proses yang dimulai di luar pengelola tetap berjalan.');
        return;
    }
    if (action==='wait') {
        const timeout=Number(process.argv[3]??180);
        if (!Number.isFinite(timeout)||timeout<1||timeout>600) throw new Error('Batas waktu tidak valid.');
        const end=Date.now()+timeout*1000;let last='';
        while(Date.now()<end) {
            try {
                const status=await control('status');
                const signature=JSON.stringify(status.services.map(service=>[service.id,service.state]));
                if (signature!==last) {display(status);last=signature;}
                if (status.ready) return;
                if (status.services.some(service=>service.state==='failed')) throw new Error('Layanan gagal disiapkan. Lihat status dan log runtime.');
            } catch(error) {
                if (!['ENOENT','ECONNREFUSED'].includes(error.code)) throw error;
            }
            await pause(2000);
        }
        throw new Error('Layanan belum siap dalam batas waktu. Pengelola tetap memantau; jalankan Start-Rimba.ps1 -Status untuk melihat rinciannya.');
    }
    if (action!=='status') throw new Error('Gunakan run, status, wait, atau stop.');
    try {const status=await control('status');if(json)console.log(JSON.stringify(status));else display(status);}
    catch {if(json)console.log(JSON.stringify({running:false,services:[]}));else console.log('Pengelola Rimba tidak berjalan.');process.exitCode=1;}
}

main().catch(error=>{console.error(error.code==='EADDRINUSE'?'Pengelola untuk workspace ini sudah berjalan.':error.message);process.exitCode=1;});
