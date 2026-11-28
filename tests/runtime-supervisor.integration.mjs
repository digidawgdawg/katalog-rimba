import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { RuntimeSupervisor, probeService, spawnService } from '../resources/js/runtime/runtime-supervisor.mjs';

test('a real child HTTP server recovers after termination and stops without leaving a listener', {timeout:30000}, async t => {
    const reserve=http.createServer();reserve.listen(0,'127.0.0.1');await once(reserve,'listening');const port=reserve.address().port;
    await new Promise(resolve=>reserve.close(resolve));
    const marker='renderer-fixture-ready';
    const serverCode=`require('node:http').createServer((q,r)=>r.end('${marker}')).listen(Number(process.argv[1]),'127.0.0.1')`;
    const code=`require('node:child_process').spawn(process.execPath,['-e',${JSON.stringify(serverCode)},process.argv[1]],{stdio:'ignore'});setInterval(()=>{},1000)`;
    let clock=0;const children=[],events=[];
    const supervisor=new RuntimeSupervisor([{id:'fixture',origin:`http://127.0.0.1:${port}`,command:process.execPath,args:['-e',code,String(port)],cwd:process.cwd(),health:{url:`http://127.0.0.1:${port}`,marker}}],{now:()=>clock,log:(event,data)=>events.push({event,...data}),spawn:service=>{const child=spawnService(service);children.push(child);return child;}});
    t.after(async()=>{try{await supervisor.stop();}finally{for(const child of children){if(child.exitCode==null&&child.signalCode==null){const exited=once(child,'exit');child.kill();await exited;}}}});
    const waitReady=async()=>{const end=Date.now()+10000;while(Date.now()<end){await supervisor.tick();if(supervisor.status()[0].state==='ready')return;await new Promise(resolve=>setTimeout(resolve,50));}assert.fail('Managed fixture did not become ready: '+JSON.stringify({status:supervisor.status(),events}));};
    await waitReady();const first=supervisor.records[0].child;const exited=once(first,'exit');first.kill();await exited;
    clock=5000;await waitReady();assert.notEqual(supervisor.records[0].child.pid,first.pid);assert.equal(supervisor.status()[0].restarts,1);
    if(process.platform==='win32') {
        const second=supervisor.records[0].child;const parentDisconnected=once(second,'exit');second.stdin.end();await parentDisconnected;
        assert.equal(await probeService(supervisor.records[0].service),false);
        clock=10000;await waitReady();assert.equal(supervisor.status()[0].restarts,2);
    }
    await supervisor.stop();assert.equal(await probeService(supervisor.records[0].service),false);
});
