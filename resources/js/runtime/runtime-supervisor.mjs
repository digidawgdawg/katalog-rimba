import { spawn as spawnProcess } from 'node:child_process';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

export async function isPortOpen(origin) {
    const url = new URL(origin);
    return new Promise(resolve => {
        const socket = net.connect({host:url.hostname.replace(/^\[|\]$/g,''), port:Number(url.port || 80)});
        const finish = value => {socket.destroy(); resolve(value);};
        socket.setTimeout(1000, () => finish(false));
        socket.once('connect', () => finish(true));
        socket.once('error', () => finish(false));
    });
}

export async function probeService(service) {
    try {
        const response = await fetch(service.health.url, {redirect:'manual', signal:AbortSignal.timeout(10000), cache:'no-store'});
        if (response.status !== 200) {await response.body?.cancel(); return false;}
        if (service.health.header) {await response.body?.cancel(); return response.headers.get(service.health.header) === service.health.value;}
        return (await response.text()).includes(service.health.marker);
    } catch {return false;}
}

export function spawnService(service, args = service.args, command = service.command) {
    if (process.platform === 'win32') {
        const wrapper=fileURLToPath(new URL('../../../Run-RimbaService.ps1',import.meta.url));
        const child=spawnProcess('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',wrapper],{cwd:service.cwd,shell:false,windowsHide:true,stdio:['pipe','pipe','pipe']});
        child.stdin.on('error',()=>{});
        child.stdin.write(JSON.stringify({command,args,cwd:service.cwd})+'\n');
        return child;
    }
    return spawnProcess(command, args, {cwd:service.cwd, shell:false, windowsHide:true, detached:process.platform !== 'win32', stdio:['ignore','pipe','pipe']});
}

export async function terminateOwnedChild(child) {
    if (!child || child.exitCode != null || child.signalCode != null) return;
    let timer;
    const exited = new Promise((resolve,reject) => {
        child.once('exit',resolve);
        timer=setTimeout(()=>reject(new Error('Proses yang dikelola belum berhenti.')),5000);
    });
    exited.catch(()=>{});
    try {
    if (process.platform === 'win32') {
        if (!child.kill()) throw new Error('Proses pembungkus layanan belum dapat dihentikan.');
    } else {
        try {process.kill(-child.pid, 'SIGTERM');} catch (error) {if (error.code !== 'ESRCH') throw error;}
    }
    await exited;
    } finally {clearTimeout(timer);}
}

export class RuntimeSupervisor {
    constructor(services, dependencies = {}) {
        this.records = services.map(service => ({service, state:'waiting', ownership:'none', child:null, attempts:[], restarts:0, nextStart:0, failedHealth:0, message:''}));
        this.now = dependencies.now ?? Date.now;
        this.health = dependencies.health ?? probeService;
        this.portOpen = dependencies.portOpen ?? isPortOpen;
        this.spawn = dependencies.spawn ?? spawnService;
        this.terminate = dependencies.terminate ?? terminateOwnedChild;
        this.log = dependencies.log ?? (() => {});
        this.stopped = false;
        this.checking = false;
    }

    status() {
        return this.records.map(({service,state,ownership,restarts,message,child}) => ({id:service.id,origin:service.origin,state,ownership,restarts,message,pid:child?.pid??null}));
    }

    transition(record, state, message = '') {
        if (record.state !== state || record.message !== message) this.log('service_state', {id:record.service.id,state,message});
        record.state = state; record.message = message;
    }

    capture(record, child) {
        for (const stream of [child.stdout, child.stderr]) stream?.on('data', chunk => {
            const text = chunk.toString().replace(/(\S+)\?\S+/g, '$1?[redacted]').slice(0,3000);
            if (/error|failed|gagal|throw|belum tersedia|tidak tersedia/i.test(text)) this.log('process_output', {id:record.service.id,text});
        });
    }

    async prepare() {
        for (const record of this.records) {
            if (!record.service.prepare || this.stopped) continue;
            this.transition(record,'preparing');
            try {
                await new Promise((resolve,reject) => {
                    const child = this.spawn(record.service, record.service.prepare.args, record.service.prepare.command);
                    record.child = child; this.capture(record, child);
                    const timer = setTimeout(() => {void this.terminate(child); reject(new Error('Persiapan renderer melewati batas waktu.'));},120000);
                    child.once('error',error => {clearTimeout(timer);reject(error);});
                    child.once('exit', code => {clearTimeout(timer);code === 0 ? resolve() : reject(new Error('Persiapan renderer gagal. Periksa log dan dependensi preview.'));});
                });
                record.child = null; this.transition(record,'waiting');
            } catch (error) {
                record.child = null; record.preparationFailed = true; this.transition(record,'failed',error.message);
            }
        }
    }

    launch(record) {
        if (this.stopped) return;
        record.attempts.push(this.now()); record.startedAt = this.now(); record.failedHealth = 0;
        record.ownership = 'managed'; this.transition(record,'starting');
        const failed = (code,signal) => {
            if (record.child !== child) return;
            record.child = null; record.restarts++;
            if (this.stopped) {this.transition(record,'stopped'); return;}
            record.nextStart = this.now() + Math.min(30000, 1000 * 2 ** Math.min(record.restarts - 1,5));
            this.transition(record,'retrying',`Proses berhenti (${code ?? signal ?? 'error'}); dijalankan kembali otomatis.`);
        };
        let child;
        try {child = this.spawn(record.service); record.child = child; this.capture(record,child); child.once('exit',failed); child.once('error',() => failed('spawn_error',null));}
        catch {record.child = child; failed('spawn_error',null);}
    }

    async check(record) {
        if (record.preparationFailed || this.stopped) return;
        const checkedChild = record.child;
        const healthy = await this.health(record.service);
        if (this.stopped || checkedChild !== record.child) return;
        if (healthy) {
            if (!record.child) record.ownership = 'external';
            record.failedHealth = 0; this.transition(record,'ready'); return;
        }
        if (record.child) {
            if (this.now() - record.startedAt > 120000 && ++record.failedHealth >= 3) {
                this.log('unhealthy_restart',{id:record.service.id}); await this.terminate(record.child);
            }
            return;
        }
        if (this.now() < record.nextStart) return;
        if (await this.portOpen(record.service.origin)) {
            record.ownership = 'external'; this.transition(record,'blocked','Port aktif tetapi pemeriksaan kesehatan Rimba belum berhasil.'); return;
        }
        record.attempts = record.attempts.filter(start => this.now() - start < 300000);
        if (record.attempts.length >= 5) {this.transition(record,'failed','Proses gagal berulang. Percobaan dibatasi selama lima menit; periksa log.'); return;}
        if (this.records.some(other => other !== record && other.child && other.state === 'starting')) return;
        this.launch(record);
    }

    async tick() {
        if (this.stopped || this.checking) return;
        this.checking = true;
        try {await Promise.all(this.records.map(record => this.check(record)));}
        finally {this.checking = false;}
    }

    async stop() {
        this.stopped = true;
        const results=await Promise.allSettled(this.records.filter(record => record.child).map(async record => {await this.terminate(record.child); record.child = null; this.transition(record,'stopped');}));
        if(results.some(result=>result.status==='rejected')) {this.stopped=false;throw new Error('Sebagian proses belum dapat dihentikan. Pengelola tetap aktif; periksa log.');}
    }
}
