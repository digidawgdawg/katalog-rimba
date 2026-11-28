import test from 'node:test';
import assert from 'node:assert/strict';
import { manifestForOriginalPreview, verifyArchivedFiles } from '../resources/js/runtime/original-preview-runtime.mjs';

test('historical preview paths resolve to the organized library without changing archive paths', async () => {
    const path = await import('node:path');
    const { currentThemeSourcePath } = await import('../resources/js/runtime/original-preview-runtime.mjs');
    assert.equal(currentThemeSourcePath('/project', 'invitation/themes/adat/kenangan/warm-narrative'), path.resolve('/project/resources/invitations/themes/adat/warm-narrative'));
    assert.equal(currentThemeSourcePath('/project', 'invitation/themes/dongeng/kisah/twilight-castle'), path.resolve('/project/resources/invitations/themes/elegant/twilight-castle'));
    assert.throws(() => currentThemeSourcePath('/project', 'invitation/themes/adat/kenangan/../../secret'), /tidak valid/);
});

test('private runtimes support both shared import depths including shared CSS and reject conflicting bridges', async t => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const os = await import('node:os');
    const { syncSharedPreviewFiles } = await import('../resources/js/runtime/original-preview-runtime.mjs');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rimba-layout-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const shared = path.join(root, 'shared'), runtime = path.join(root, 'npm-compatible-123abcd');
    fs.mkdirSync(runtime);
    for (const [folder, file] of [['lib', 'motion.mjs'], ['components', 'Cover.tsx'], ['styles', 'motion.css']]) {
        fs.mkdirSync(path.join(shared, folder), { recursive: true });
        fs.writeFileSync(path.join(shared, folder, file), folder);
    }
    syncSharedPreviewFiles(shared, runtime);
    syncSharedPreviewFiles(shared, runtime);
    assert.equal(fs.readFileSync(path.join(runtime, 'invitation/themes/_shared/styles/motion.css'), 'utf8'), 'styles');
    assert.equal(fs.realpathSync(path.join(runtime, 'invitation/themes/_shared')), fs.realpathSync(path.join(runtime, 'invitation/_shared')));
    assert.throws(() => syncSharedPreviewFiles(shared, root), /Runtime/);
    const other = path.join(root, 'npm-compatible-765abcd');
    fs.mkdirSync(path.join(other, 'invitation/themes/_shared'), { recursive: true });
    assert.throws(() => syncSharedPreviewFiles(shared, other), /ditimpa/);
});

test('historical preview verification rejects changed files without requiring the old Git repository', async t => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const os = await import('node:os');
    const { execFileSync } = await import('node:child_process');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rimba-archive-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.writeFileSync(path.join(root, 'package.json'), '{"name":"original"}\n');
    execFileSync('tar', ['-cf', path.join(root, 'original-source.tar'), '-C', root, 'package.json']);
    assert.doesNotThrow(() => verifyArchivedFiles(root, ['package.json']));
    fs.writeFileSync(path.join(root, 'package.json'), '{"name":"changed"}\n');
    assert.throws(() => verifyArchivedFiles(root, ['package.json']), /tidak sama/);
    assert.throws(() => verifyArchivedFiles(root, ['../package.json']), /tidak valid/);
});

const source = () => ({
    name: 'warm-narrative',
    dependencies: { next: '16.2.5', react: '19.2.4', 'react-dom': '19.2.4', '@opennextjs/cloudflare': '^1.20.0', 'framer-motion': '^12.38.0' },
    devDependencies: { 'eslint-config-next': '16.2.5', typescript: '^5' },
});

test('aligns Next and its ESLint config with the Cloudflare minimum patch', () => {
    const preview = manifestForOriginalPreview(source());
    assert.equal(preview.dependencies.next, '16.2.6');
    assert.equal(preview.devDependencies['eslint-config-next'], '16.2.6');
});

test('does not mutate the original manifest or unrelated dependencies', () => {
    const original = source();
    const before = structuredClone(original);
    const preview = manifestForOriginalPreview(original);
    assert.deepEqual(original, before);
    assert.equal(preview.dependencies.react, '19.2.4');
    assert.equal(preview.dependencies['react-dom'], '19.2.4');
    assert.equal(preview.dependencies['@opennextjs/cloudflare'], '^1.20.0');
    assert.equal(preview.dependencies['framer-motion'], '^12.38.0');
    assert.equal(preview.devDependencies.typescript, '^5');
});

test('keeps an already compatible Next version unchanged', () => {
    const original = source();
    original.dependencies.next = '16.2.6';
    original.devDependencies['eslint-config-next'] = '16.2.6';
    assert.deepEqual(manifestForOriginalPreview(original), original);
});

test('does not change the Next version when the Cloudflare adapter is absent', () => {
    const original = source();
    delete original.dependencies['@opennextjs/cloudflare'];
    assert.deepEqual(manifestForOriginalPreview(original), original);
});

test('runtime synchronization preserves unchanged files and updates changed content', async t => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const os = await import('node:os');
    const {syncChangedFiles} = await import('../resources/js/runtime/original-preview-runtime.mjs');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rimba-sync-'));
    t.after(() => fs.rmSync(root, {recursive:true, force:true}));
    const source=path.join(root,'source'), target=path.join(root,'target');
    fs.mkdirSync(source); fs.writeFileSync(path.join(source,'shared.ts'),'export const version=1;');
    syncChangedFiles(source,target);
    const file=path.join(target,'shared.ts');
    fs.utimesSync(file,new Date('2001-01-01'),new Date('2001-01-01'));
    const timestamp=fs.statSync(file).mtimeMs;
    syncChangedFiles(source,target);
    assert.equal(fs.statSync(file).mtimeMs,timestamp);
    fs.writeFileSync(path.join(source,'shared.ts'),'export const version=2;');
    syncChangedFiles(source,target);
    assert.equal(fs.readFileSync(file,'utf8'),'export const version=2;');
    assert.notEqual(fs.statSync(file).mtimeMs,timestamp);
});

test('current source preview keeps template files byte-identical and excludes runtime secrets and outputs', async t => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const os = await import('node:os');
    const { syncCurrentPreviewFiles } = await import('../resources/js/runtime/original-preview-runtime.mjs');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rimba-current-preview-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const source = path.join(root, 'source'), target = path.join(root, 'runtime');
    fs.mkdirSync(source);
    for (const [file, content] of Object.entries({
        'src/app/page.tsx': 'export default () => "Undangan asli";',
        'public/images/ornament.webp': Buffer.from([0, 255, 17, 91]),
        'invitation.config.json': '{"couple":"Asli"}\n',
        'package.json': '{"dependencies":{"next":"16.2.5"}}',
        '.env.local': 'PRIVATE_KEY=secret',
        '.next/cache/output': 'cache',
        'node_modules/example/index.js': 'dependency',
    })) {
        fs.mkdirSync(path.dirname(path.join(source, file)), { recursive: true });
        fs.writeFileSync(path.join(source, file), content);
    }
    fs.mkdirSync(target);
    fs.writeFileSync(path.join(target, 'package.json'), 'compatible runtime manifest');
    const before = fs.readFileSync(path.join(source, 'invitation.config.json'));
    syncCurrentPreviewFiles(source, target);
    for (const file of ['src/app/page.tsx', 'public/images/ornament.webp', 'invitation.config.json']) {
        assert.deepEqual(fs.readFileSync(path.join(target, file)), fs.readFileSync(path.join(source, file)));
    }
    assert.deepEqual(fs.readFileSync(path.join(source, 'invitation.config.json')), before);
    assert.equal(fs.readFileSync(path.join(target, 'package.json'), 'utf8'), 'compatible runtime manifest');
    for (const file of ['.env.local', '.next', 'node_modules']) assert.equal(fs.existsSync(path.join(target, file)), false);
});
