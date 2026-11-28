import {getMigrations} from 'better-auth/db/migration';
import {createRimbaAuth, identity, engineVersion} from './better-auth.mjs';

let database;
let stage = 'input';
async function removeIdentity(adapter, id) {
    if (!/^rimba-[1-9][0-9]*$/.test(id)) throw new Error('UNKNOWN_IDENTITY');
    await adapter.deleteMany({model:'session',where:[{field:'userId',value:id}]});
    await adapter.deleteMany({model:'account',where:[{field:'userId',value:id}]});
    await adapter.delete({model:'user',where:[{field:'id',value:id}]});
}
try {
    let input = '';
    for await (const part of process.stdin) { input += part; if (input.length > 65536) throw new Error(); }
    const packet = JSON.parse(input);
    if (!['install','health','login','register','google'].includes(packet.operation)) throw new Error();
    if (!packet.config || typeof packet.config.secret !== 'string' || packet.config.secret.length < 32) throw new Error();
    const customer = packet.customer;
    if (customer && (!Number.isSafeInteger(customer.id) || customer.id < 1 || customer.role !== 'customer'
        || typeof customer.email !== 'string' || typeof customer.passwordHash !== 'string')) throw new Error();
    stage = 'context';
    const instance = createRimbaAuth(packet.config, customer);
    database = instance.database;
    const {auth} = instance;
    if (packet.operation === 'install') {
        await (await getMigrations(auth.options)).runMigrations();
        process.stdout.write(JSON.stringify({ok:true,engine:'better-auth',version:engineVersion}));
    } else if (packet.operation === 'health') {
        const response = await auth.handler(new Request(new URL('/api/auth/ok', packet.config.baseURL)));
        const result = await response.json();
        if (!response.ok || result.ok !== true) throw new Error();
        await (await auth.$context).adapter.count({model:'session'});
        process.stdout.write(JSON.stringify({ok:true,engine:'better-auth',version:engineVersion}));
    } else {
        const context = await auth.$context;
        const adapter = context.adapter;
        stage = 'identity';
        if (customer) {
            // Serialize the short identity write across workers, before any password verification.
            database.exec('BEGIN IMMEDIATE');
            try {
                const id = identity(customer);
                const existing = await adapter.findOne({model:'user',where:[{field:'id',value:id}]});
                const byEmail = await adapter.findOne({model:'user',where:[{field:'email',value:customer.email}]});
                if (packet.operation === 'register') {
                    // A rolled-back Laravel signup may leave an unreachable auth identity. It cannot issue an app session.
                    for (const orphanId of new Set([existing?.id,byEmail?.id].filter(Boolean))) await removeIdentity(adapter,orphanId);
                } else {
                    // Laravel owns the unique email and business ID. A different auth ID for it is stale, never a link target.
                    if (byEmail && byEmail.id !== id) await removeIdentity(adapter,byEmail.id);
                    const data = {name:customer.name,email:customer.email,emailVerified:customer.emailVerified,updatedAt:new Date()};
                    if (existing) await adapter.update({model:'user',where:[{field:'id',value:id}],update:data});
                    else await adapter.create({model:'user',data:{...data,id,createdAt:new Date()},forceAllowId:true});
                    const account = await adapter.findOne({model:'account',where:[{field:'providerId',value:'credential'},{field:'userId',value:id}]});
                    if (account) await adapter.update({model:'account',where:[{field:'id',value:account.id}],update:{password:customer.passwordHash,updatedAt:new Date()}});
                    else await adapter.create({model:'account',data:{userId:id,providerId:'credential',accountId:id,password:customer.passwordHash,createdAt:new Date(),updatedAt:new Date()}});
                }
                database.exec('COMMIT');
            } catch (error) {
                database.exec('ROLLBACK');
                throw error;
            }
        }
        const headers = new Headers({origin:new URL(packet.config.baseURL).origin});
        if (packet.ip) headers.set('x-forwarded-for',packet.ip);
        if (packet.userAgent) headers.set('user-agent',packet.userAgent.slice(0,512));
        const options = {headers,asResponse:true};
        stage = 'authenticate';
        const response = packet.operation === 'register'
            ? await auth.api.signUpEmail({...options,body:{name:customer.name,email:customer.email,password:packet.password,rememberMe:false}})
            : packet.operation === 'google'
                ? await auth.api.rimbaGoogleSession(options)
                : await auth.api.signInEmail({...options,body:{email:packet.email,password:packet.password,rememberMe:packet.remember === true}});
        const result = await response.json();
        if (!response.ok) {
            process.stdout.write(JSON.stringify({ok:false,code:response.status === 401 ? 'INVALID_CREDENTIALS' : 'AUTH_REJECTED'}));
        } else {
            stage = 'session';
            if (!customer || result.user?.id !== identity(customer) || typeof result.token !== 'string') throw new Error();
            const cookieName = context.authCookies.sessionToken.name;
            const cookie = response.headers.getSetCookie().find(value=>value.startsWith(cookieName+'='))?.split(';',1)[0];
            if (!cookie) throw new Error();
            process.stdout.write(JSON.stringify({ok:true,engine:'better-auth',version:engineVersion,userId:result.user.id,token:result.token,cookie}));
        }
    }
} catch (error) {
    // Error output is intentionally fixed: raw SDK errors can contain emails or credentials.
    process.stdout.write(JSON.stringify({ok:false,code:'AUTH_UNAVAILABLE',stage,errorCode:typeof error.errcode==='number'?error.errcode:null}));
    process.exitCode = 1;
} finally {
    database?.close();
}
// The SDK may schedule maintenance timers; this private worker has completed its awaited request.
await new Promise(done => process.stdout.write('', done));
process.exit(process.exitCode ?? 0);
