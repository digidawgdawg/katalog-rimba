import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { execFileSync } from 'node:child_process';

/** Preserve the archived-source integrity check without depending on a separate Git checkout. */
export function verifyArchivedFiles(snapshotRoot, files) {
    const root = fs.realpathSync(snapshotRoot);
    const archive = path.join(root, 'original-source.tar');
    for (const filename of files) {
        if (!/^[a-zA-Z0-9_/.-]+$/.test(filename) || filename.startsWith('/') || filename.split('/').includes('..')) {
            throw new Error('Path verifikasi snapshot tidak valid.');
        }
        const file = fs.realpathSync(path.join(root, filename));
        if (!file.startsWith(root + path.sep)) throw new Error('Path verifikasi snapshot tidak valid.');
        const original = execFileSync('tar', ['-xOf', archive, filename], { timeout: 15000, maxBuffer: 16 * 1024 * 1024, windowsHide: true });
        if (!original.equals(fs.readFileSync(file))) throw new Error('Berkas snapshot ' + filename + ' tidak sama dengan arsip asli.');
    }
}

export function manifestForOriginalPreview(original) {
    const preview = structuredClone(original);
    if (preview.dependencies?.next === '16.2.5' && preview.dependencies['@opennextjs/cloudflare']) {
        preview.dependencies.next = '16.2.6';
        if (preview.devDependencies?.['eslint-config-next'] === '16.2.5') {
            preview.devDependencies['eslint-config-next'] = '16.2.6';
        }
    }
    return preview;
}

function prepareRuntime(relativeThemePath, commit) {
    if (!/^[a-f0-9]{40}$/.test(commit ?? '')
        || !/^invitation\/themes\/(adat|floral|minimalist|dongeng)\/(kenangan|kisah|warisan)\/[a-z0-9-]+$/.test(relativeThemePath ?? '')) {
        throw new Error('Identitas sumber preview tidak valid.');
    }
    const projectRoot = fileURLToPath(new URL('../../../', import.meta.url));
    const privateRoot = path.resolve(projectRoot, 'storage/app/private/theme-previews');
    const originalRoot = path.join(privateRoot, 'original-' + commit.slice(0, 7));
    const originalMarker = JSON.parse(fs.readFileSync(path.join(originalRoot, '.preview-manifest.json'), 'utf8').replace(/^\uFEFF/, ''));
    if (originalMarker.commit !== commit) {
        throw new Error('Snapshot tidak cocok dengan commit sumber asli.');
    }
    const originalTheme = fs.realpathSync(path.join(originalRoot, relativeThemePath));
    if (!originalTheme.startsWith(fs.realpathSync(originalRoot) + path.sep)) {
        throw new Error('Sumber tema berada di luar snapshot.');
    }
    const originalManifest = JSON.parse(fs.readFileSync(path.join(originalTheme, 'package.json'), 'utf8'));
    const previewManifest = manifestForOriginalPreview(originalManifest);
    const runtimeTheme = path.join(privateRoot, 'npm-compatible-' + commit.slice(0, 7), relativeThemePath);
    const markerFile = path.join(runtimeTheme, '.preview-runtime.json');
    if (fs.existsSync(runtimeTheme)) {
        const marker = JSON.parse(fs.readFileSync(markerFile, 'utf8'));
        const installedManifest = JSON.parse(fs.readFileSync(path.join(runtimeTheme, 'package.json'), 'utf8'));
        if (!fs.realpathSync(runtimeTheme).startsWith(fs.realpathSync(privateRoot) + path.sep)
            || marker.commit !== commit || marker.theme !== relativeThemePath
            || !isDeepStrictEqual(installedManifest, previewManifest)) {
            throw new Error('Runtime yang sudah ada tidak cocok. Berkas tidak ditimpa.');
        }
    } else {
        fs.mkdirSync(path.dirname(runtimeTheme), { recursive: true });
        fs.cpSync(originalTheme, runtimeTheme, {
            recursive: true,
            filter: (filename) => {
                const name = path.basename(filename);
                if (name === 'node_modules' || name === '.next' || name.startsWith('.env')) return false;
                if (fs.lstatSync(filename).isSymbolicLink()) throw new Error('Symlink tidak didukung pada snapshot preview.');
                return true;
            },
        });
        fs.writeFileSync(path.join(runtimeTheme, 'package.json'), JSON.stringify(previewManifest, null, 2) + '\n');
        fs.writeFileSync(markerFile, JSON.stringify({ commit, theme: relativeThemePath, next: previewManifest.dependencies.next }, null, 2));
    }
    return runtimeTheme;
}

/** Avoid invalidating other live renderers when shared files have identical content. */
export function syncChangedFiles(source, destination, options = {}) {
    fs.cpSync(source, destination, {
        recursive: true,
        filter: (filename, target) => {
            if (options.filter && !options.filter(filename)) return false;
            const info = fs.lstatSync(filename);
            if (info.isSymbolicLink()) throw new Error('Symlink sumber renderer tidak didukung.');
            if (info.isDirectory() || !fs.existsSync(target)) return true;
            return info.size !== fs.statSync(target).size || !fs.readFileSync(filename).equals(fs.readFileSync(target));
        },
    });
}

/** Copy the current design unchanged, keeping dependency and build files private to the runtime. */
export function syncCurrentPreviewFiles(source, destination) {
    for (const filename of ['src', 'public', 'scripts', 'invitation.config.json', 'next.config.ts', 'tsconfig.json', 'postcss.config.mjs', 'eslint.config.mjs', 'wrangler.jsonc']) {
        const file = path.join(source, filename);
        if (fs.existsSync(file)) syncChangedFiles(file, path.join(destination, filename), {
            filter: filename => !path.basename(filename).startsWith('.env'),
        });
    }
}

/** Historical archive entries remain immutable; current sources use category/template ID. */
export function currentThemeSourcePath(projectRoot, relativeThemePath) {
    const match = /^invitation\/themes\/(adat|floral|minimalist|dongeng|elegant)\/(kenangan|kisah|warisan)\/([a-z0-9-]+)$/.exec(relativeThemePath ?? '');
    if (!match) throw new Error('Identitas sumber preview tidak valid.');
    const category = match[1] === 'dongeng' ? 'elegant' : match[1];
    return path.resolve(projectRoot, 'resources/invitations/themes', category, match[3]);
}

/** Support current and historical import depths only inside the mutable private runtime. */
export function syncSharedPreviewFiles(sharedSource, runtimeRoot) {
    const root = fs.realpathSync(runtimeRoot);
    if (!/^npm-compatible-[a-f0-9]{7}$/.test(path.basename(root))) throw new Error('Runtime preview tidak valid.');
    const shared = path.join(root, 'invitation/_shared');
    const bridge = path.join(root, 'invitation/themes/_shared');
    for (const directory of [shared, path.dirname(bridge)]) {
        fs.mkdirSync(directory, { recursive: true });
        if (!fs.realpathSync(directory).startsWith(root + path.sep)) throw new Error('Runtime shared berada di luar workspace.');
    }
    if (fs.existsSync(bridge)) {
        if (fs.realpathSync(bridge) !== fs.realpathSync(shared)) throw new Error('Folder shared lain sudah tersedia; tidak ditimpa.');
    } else {
        fs.symlinkSync(shared, bridge, process.platform === 'win32' ? 'junction' : 'dir');
    }
    for (const folder of ['lib', 'components', 'styles']) syncChangedFiles(path.join(sharedSource, folder), path.join(shared, folder));
}

function syncCurrentPreview(runtimeTheme, relativeThemePath) {
    if (relativeThemePath !== 'invitation/themes/minimalist/kenangan/noir-vow') {
        throw new Error('Preview sumber saat ini hanya tersedia untuk Noir Vow.');
    }
    const projectRoot = fileURLToPath(new URL('../../../', import.meta.url));
    const sourceRoot = currentThemeSourcePath(projectRoot, relativeThemePath);
    const sourceManifest = JSON.parse(fs.readFileSync(path.join(sourceRoot, 'package.json'), 'utf8'));
    const runtimeManifest = JSON.parse(fs.readFileSync(path.join(runtimeTheme, 'package.json'), 'utf8'));
    if (!isDeepStrictEqual(manifestForOriginalPreview(sourceManifest), runtimeManifest)) {
        throw new Error('Manifest sumber telah berubah; dependensi preview tidak ditimpa.');
    }
    const runtimeRoot = path.resolve(runtimeTheme, '../../../../..');
    reuseInstalledDependencies(runtimeTheme, runtimeRoot);
    syncCurrentPreviewFiles(sourceRoot, runtimeTheme);
    syncSharedPreviewFiles(path.join(projectRoot, 'resources/invitations/_shared'), runtimeRoot);
}

function syncIntegratedRenderer(runtimeTheme, relativeThemePath) {
    const noir = relativeThemePath === 'invitation/themes/minimalist/kenangan/noir-vow';
    const twilight = relativeThemePath === 'invitation/themes/dongeng/kisah/twilight-castle';
    if (!noir && !twilight && !['warm-narrative', 'prada-melati', 'insang-kencana'].some(theme => relativeThemePath === `invitation/themes/adat/kenangan/${theme}`)) {
        throw new Error('Renderer terintegrasi tidak tersedia untuk tema ini.');
    }
    const projectRoot = fileURLToPath(new URL('../../../', import.meta.url));
    const sourceRoot = currentThemeSourcePath(projectRoot, relativeThemePath);
    syncSharedPreviewFiles(path.join(projectRoot, 'resources/invitations/_shared'), path.resolve(runtimeTheme, '../../../../..'));
    if (noir) {
        syncCurrentPreview(runtimeTheme, relativeThemePath);
        syncChangedFiles(path.join(sourceRoot, 'template.manifest.json'), path.join(runtimeTheme, 'template.manifest.json'));
    }
    if (twilight || relativeThemePath.endsWith('/prada-melati') || relativeThemePath.endsWith('/insang-kencana')) {
        for (const filename of ['src', 'scripts', 'public', 'template.manifest.json', 'invitation.config.json', 'next.config.ts']) {
            if (filename === 'scripts' && !fs.existsSync(path.join(sourceRoot, filename))) continue;
            syncChangedFiles(path.join(sourceRoot, filename), path.join(runtimeTheme, filename));
        }
        const runtimeRoot = path.resolve(runtimeTheme, '../../../../..');
        reuseInstalledDependencies(runtimeTheme, runtimeRoot);
    }
    const files = [
        'src/app/rimba/page.tsx',
        'src/app/globals.css',
        'src/components/shared/MotionProvider.tsx',
        'src/components/shared/FallingFlowers.tsx',
        'src/components/shared/ParallaxScene.tsx',
        'src/lib/motion-preference.ts',
        'src/lib/config-types.ts',
        'src/components/sections/RSVPSection.tsx',
        'src/components/sections/CoverSection.tsx',
        'src/components/shared/DesktopCover.tsx',
        'src/components/sections/CoupleSection.tsx',
        'src/components/sections/LoveStorySection.tsx',
        'src/components/sections/GallerySection.tsx',
        'src/components/sections/ClosingSection.tsx',
        'src/components/sections/DressCodeSection.tsx',
        'src/components/sections/GiftSection.tsx',
        'src/components/sections/GreetingSection.tsx',
        'src/components/sections/PersonalSections.tsx',
        'src/components/sections/PersonalSections.test.mjs',
        'src/components/RenderSection.tsx',
        'src/lib/image-source.ts',
        'src/lib/instagram-profile.ts',
        'src/lib/invitation-appearance.ts',
        'src/components/sections/EventSection.tsx',
        'src/lib/calendar-date.ts',
    ];
    for (const file of relativeThemePath.endsWith('/warm-narrative') ? files : []) {
        const target = path.join(runtimeTheme, file);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        syncChangedFiles(path.join(sourceRoot, file), target);
    }
    const fontsRoot = path.join(projectRoot, 'public', 'assets', 'fonts');
    const runtimeFonts = path.join(runtimeTheme, 'public', 'fonts');
    fs.mkdirSync(runtimeFonts, { recursive: true });
    for (const filename of fs.readdirSync(fontsRoot)) {
        if (/^[a-zA-Z0-9_-]+\.(ttf|otf|woff2?)$/i.test(filename) && fs.statSync(path.join(fontsRoot, filename)).isFile()) {
            syncChangedFiles(path.join(fontsRoot, filename), path.join(runtimeFonts, filename));
        }
    }
}

/** Reuse an identical, already installed lock graph inside the private preview workspace. */
function reuseInstalledDependencies(runtimeTheme, runtimeRoot) {
    const donor = path.join(runtimeRoot, 'invitation/themes/adat/kenangan/warm-narrative');
    const source = JSON.parse(fs.readFileSync(path.join(donor, 'package.json'), 'utf8'));
    const target = JSON.parse(fs.readFileSync(path.join(runtimeTheme, 'package.json'), 'utf8'));
    if (!isDeepStrictEqual(source.dependencies, target.dependencies) || !isDeepStrictEqual(source.devDependencies, target.devDependencies)
        || !fs.existsSync(path.join(donor, '.preview-dependencies-ready.json'))) {
        throw new Error('Dependensi tema berbeda atau runtime Warm Narrative belum siap; tidak ada paket yang diubah.');
    }
    const modules = fs.realpathSync(path.join(donor, 'node_modules'));
    if (!modules.startsWith(fs.realpathSync(runtimeRoot) + path.sep)) throw new Error('Dependensi berada di luar workspace preview.');
    for (const directory of [path.join(runtimeTheme, 'node_modules'), path.join(runtimeRoot, 'node_modules')]) {
        if (fs.existsSync(directory)) {
            if (fs.realpathSync(directory) !== modules) throw new Error('Folder dependensi lain sudah tersedia; tidak ditimpa.');
        } else fs.symlinkSync(modules, directory, process.platform === 'win32' ? 'junction' : 'dir');
    }
    const lock = JSON.parse(fs.readFileSync(path.join(donor, 'package-lock.json'), 'utf8'));
    lock.name = target.name;
    lock.version = target.version;
    lock.packages[''].name = target.name;
    lock.packages[''].version = target.version;
    fs.writeFileSync(path.join(runtimeTheme, 'package-lock.json'), JSON.stringify(lock, null, 2) + '\n');
    fs.writeFileSync(path.join(runtimeTheme, '.preview-dependencies-ready.json'), JSON.stringify({ reusedFrom: donor, identicalDependencies: true }, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        if (process.argv[2] === '--verify-snapshot') {
            verifyArchivedFiles(process.argv[3], process.argv.slice(4));
            console.log('Berkas snapshot cocok dengan arsip asli.');
        } else {
            const runtime = prepareRuntime(process.argv[2], process.argv[3]);
            if (process.argv[4] === '--integrate') syncIntegratedRenderer(runtime, process.argv[2]);
            if (process.argv[4] === '--current-source') syncCurrentPreview(runtime, process.argv[2]);
            console.log(runtime);
        }
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
