import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import http from 'node:http';
import { once } from 'node:events';
import { RuntimeSupervisor, probeService } from '../resources/js/runtime/runtime-supervisor.mjs';

function harness() {
    const context = { time:0, healthy:false, occupied:false, spawned:[], killed:[] };
    const service = {id:'prada-melati', origin:'http://127.0.0.1:3102', command:'node', args:[], cwd:'.', health:{url:'http://127.0.0.1:3102/rimba', marker:'data-rimba-renderer="prada-melati"'}};
    const supervisor = new RuntimeSupervisor([service], {
        now:() => context.time, health:async () => context.healthy, portOpen:async () => context.occupied,
        spawn:() => {const child=new EventEmitter(); child.pid=context.spawned.length+100; child.stdout=new EventEmitter(); child.stderr=new EventEmitter(); context.spawned.push(child); return child;},
        terminate:async child => {context.killed.push(child.pid); child.emit('exit',1,null);}, log:() => {},
    });
    return {context, supervisor};
}

test('starts a stopped renderer and only reports ready after a successful health check', async () => {
    const {context,supervisor}=harness(); await supervisor.tick();
    assert.equal(context.spawned.length,1); assert.equal(supervisor.status()[0].state,'starting');
    context.healthy=true; await supervisor.tick(); assert.equal(supervisor.status()[0].state,'ready');
});

test('a crashed managed renderer restarts after backoff without duplicate processes', async () => {
    const {context,supervisor}=harness(); await supervisor.tick();
    context.spawned[0].emit('exit',1,null); await supervisor.tick(); assert.equal(context.spawned.length,1);
    context.time=5000; await Promise.all([supervisor.tick(),supervisor.tick()]); assert.equal(context.spawned.length,2);
});

test('starts renderers one at a time to avoid simultaneous development builds', async () => {
    const {context,supervisor}=harness();
    const first=supervisor.records[0];
    supervisor.records.push({...first,service:{...first.service,id:'second',origin:'http://127.0.0.1:3104'},attempts:[]});
    const ready=new Set();supervisor.health=async service=>ready.has(service.id);
    await supervisor.tick();assert.equal(context.spawned.length,1);
    await supervisor.tick();assert.equal(context.spawned.length,1);
    ready.add(first.service.id);await supervisor.tick();
    assert.equal(context.spawned.length,2);
    ready.add('second');await supervisor.tick();assert.ok(supervisor.status().every(service=>service.state==='ready'));
});

test('an existing healthy server is monitored and is never terminated on stop', async () => {
    const {context,supervisor}=harness(); context.healthy=true; context.occupied=true; await supervisor.tick();
    assert.equal(supervisor.status()[0].ownership,'external'); await supervisor.stop();
    assert.deepEqual(context.spawned,[]); assert.deepEqual(context.killed,[]);
});

test('an unrelated listener is never killed or replaced', async () => {
    const {context,supervisor}=harness(); context.occupied=true; await supervisor.tick();
    assert.equal(supervisor.status()[0].state,'blocked'); assert.equal(context.spawned.length,0);
    await supervisor.stop(); assert.deepEqual(context.killed,[]);
});

test('a previously external service is recovered when its listener disappears', async () => {
    const {context,supervisor}=harness(); context.healthy=true; context.occupied=true; await supervisor.tick();
    context.healthy=false; context.occupied=false; await supervisor.tick(); assert.equal(context.spawned.length,1);
});

test('repeated crashes are bounded and stopping prevents any future restart', async () => {
    const {context,supervisor}=harness();
    for(let i=0;i<5;i++){await supervisor.tick();context.spawned.at(-1).emit('exit',1,null);context.time+=31000;}
    await supervisor.tick(); assert.equal(context.spawned.length,5); assert.equal(supervisor.status()[0].state,'failed');
    await supervisor.stop();context.time+=400000;await supervisor.tick();assert.equal(context.spawned.length,5);
});

test('a hung managed renderer is restarted only after startup grace and repeated failed checks', async () => {
    const {context,supervisor}=harness();await supervisor.tick();context.time=10000;await supervisor.tick();assert.equal(context.killed.length,0);
    context.time=130000;await supervisor.tick();await supervisor.tick();await supervisor.tick();assert.deepEqual(context.killed,[100]);
});

test('a health response from a process that already crashed cannot report ready', async () => {
    const {context,supervisor}=harness();await supervisor.tick();let finish;
    supervisor.health=()=>new Promise(resolve=>{finish=resolve;});
    const check=supervisor.tick();context.spawned[0].emit('exit',1,null);finish(true);await check;
    assert.equal(supervisor.status()[0].state,'retrying');
});

test('a failed preparation is reported instead of starting an unprepared renderer repeatedly', async () => {
    const {context,supervisor}=harness();supervisor.records[0].service.prepare={command:'node',args:[]};
    const preparing=supervisor.prepare();context.spawned[0].emit('exit',1,null);await preparing;
    await supervisor.tick();await supervisor.tick();assert.equal(context.spawned.length,1);assert.equal(supervisor.status()[0].state,'failed');
});

test('a failed stop retains ownership and does not falsely report a stopped service', async () => {
    const {supervisor}=harness();await supervisor.tick();
    supervisor.terminate=async()=>{throw new Error('Simulated termination failure');};
    await assert.rejects(supervisor.stop(),/belum dapat dihentikan/);
    assert.equal(supervisor.stopped,false);assert.equal(supervisor.status()[0].ownership,'managed');assert.notEqual(supervisor.status()[0].state,'stopped');
});

test('HTTP 200 from a different application is not accepted as renderer readiness', async t => {
    const server=http.createServer((request,response)=>response.end('Another application'));
    server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>new Promise(resolve=>server.close(resolve)));
    const url=`http://127.0.0.1:${server.address().port}`;
    assert.equal(await probeService({health:{url,marker:'data-rimba-renderer="prada-melati"'}}),false);
});

