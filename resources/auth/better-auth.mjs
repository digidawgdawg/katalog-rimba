import {betterAuth} from 'better-auth';
import {createAuthEndpoint, APIError} from 'better-auth/api';
import {setSessionCookie} from 'better-auth/cookies';
import {DatabaseSync} from 'node:sqlite';
import {spawn} from 'node:child_process';
import {createHash, randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';

export const engineVersion = '1.7.27';
export const identity = customer => `rimba-${customer.id}`;
export const passwordVersion = hash => createHash('sha256').update(hash).digest('hex');

export function passwordOperation(php, operation, password, hash, config = {driver:'bcrypt'}, helper = fileURLToPath(new URL('./password.php', import.meta.url))) {
    return new Promise((resolve, reject) => {
        const child = spawn(php, [helper], {stdio:['pipe','pipe','pipe'], windowsHide:true});
        const timer = setTimeout(() => { child.kill(); reject(new Error('PASSWORD_RUNTIME_UNAVAILABLE')); }, 12000);
        let output = '';
        child.stdout.on('data', part => { output += part; if (output.length > 16384) child.kill(); });
        child.stderr.resume();
        child.on('error', () => { clearTimeout(timer); reject(new Error('PASSWORD_RUNTIME_UNAVAILABLE')); });
        child.on('close', code => {
            clearTimeout(timer);
            try { if (code !== 0) throw new Error(); resolve(JSON.parse(output).result); }
            catch { reject(new Error('PASSWORD_RUNTIME_UNAVAILABLE')); }
        });
        child.stdin.on('error', () => {});
        child.stdin.end(JSON.stringify({operation,password,hash,config}));
    });
}

// No HTTP handler is exposed. This plugin is called only after Laravel verifies Google OAuth.
function verifiedGoogle(customer) {
    return {
        id: 'rimba-verified-google',
        endpoints: {
            rimbaGoogleSession: createAuthEndpoint('/rimba-verified-google', {method:'POST', metadata:{SERVER_ONLY:true}}, async ctx => {
                if (!customer?.googleId || customer.googleVerified !== true) throw new APIError('UNAUTHORIZED');
                const user = await ctx.context.internalAdapter.findUserById(identity(customer));
                if (!user || user.email !== customer.email) throw new APIError('UNAUTHORIZED');
                const session = await ctx.context.internalAdapter.createSession(user.id, true);
                if (!session) throw new APIError('INTERNAL_SERVER_ERROR');
                await setSessionCookie(ctx, {session,user}, true);
                return ctx.json({user,token:session.token});
            }),
        },
    };
}

export function createRimbaAuth(config, customer = null) {
    const database = new DatabaseSync(config.database);
    database.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
    // Dummy work is never stored. A fixed-length digest keeps unknown-user login inputs within bcrypt's byte limit.
    const dummyHash = password => passwordOperation(config.php, 'hash', createHash('sha256').update(password).digest('hex'), undefined, config.hashing, config.passwordHelper);
    const auth = betterAuth({
        appName: 'Rimba',
        baseURL: config.baseURL,
        secret: config.secret,
        database,
        trustedOrigins: [new URL(config.baseURL).origin],
        logger: {disabled:true},
        telemetry: {enabled:false},
        emailAndPassword: {
            enabled: true,
            minPasswordLength: 10,
            maxPasswordLength: 4096,
            password: {
                hash: async password => {
                    if (!customer) return dummyHash(password);
                    if (customer && await passwordOperation(config.php, 'verify', password, customer.passwordHash, config.hashing, config.passwordHelper)) return customer.passwordHash;
                    return passwordOperation(config.php, 'hash', password, undefined, config.hashing, config.passwordHelper);
                },
                verify: async ({password,hash}) => {
                    if (!customer || hash !== customer.passwordHash) {
                        await dummyHash(password);
                        return false;
                    }
                    return passwordOperation(config.php, 'verify', password, hash, config.hashing, config.passwordHelper);
                },
            },
        },
        session: {
            expiresIn: 60*60*24*30,
            disableSessionRefresh: true,
            cookieCache: {enabled:false},
            additionalFields: {passwordVersion: {type:'string', required:true, input:false}},
        },
        account: {accountLinking:{enabled:false}},
        advanced: {
            cookiePrefix: 'rimba-auth',
            database: {generateId: ({model}) => model === 'user' && customer ? identity(customer) : randomBytes(24).toString('hex')},
        },
        databaseHooks: {
            session: {create: {before: async session => {
                if (!customer || session.userId !== identity(customer)) return false;
                return {data:{...session,passwordVersion:passwordVersion(customer.passwordHash)}};
            }}},
        },
        plugins: [verifiedGoogle(customer)],
    });
    return {auth,database};
}
