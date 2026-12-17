import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildCatalogCover } from './build-catalog-cover.mjs';
import { buildCatalogThumbnail } from './build-catalog-thumbnail.mjs';
import { shouldApplyMasterMotion } from '../../invitations/_shared/lib/master-motion-policy.mjs';
import { dressCodeStyles } from '../../invitations/_shared/lib/dress-code-display.mjs';
import { writeInvitationCopyRegistry } from './invitation-copy-registry.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const definitions = {
    'cherie-rouge-scroll': { path: 'elegant/cherie-rouge-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'jardin-reverie-scroll': { path: 'floral/jardin-reverie-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'forma-vow-scroll': { path: 'minimalist/forma-vow-scroll', fonts: ['Bodoni Moda:ital,wght@0,400;0,500;1,400', 'Mrs Saint Delafield', 'Jost:wght@400;500'], bodyClass: 'h-full overflow-hidden' },
    'vellum-vow-scroll': { path: 'minimalist/vellum-vow-scroll', fonts: [], localFonts: true, bodyClass: 'h-full overflow-hidden' },
    'bleuet-jardin-scroll': { path: 'floral/bleuet-jardin-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'pinto-seulanga-scroll': { path: 'adat/pinto-seulanga-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'clair-obscur-scroll': { path: 'minimalist/clair-obscur-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'perle-azure-scroll': { path: 'elegant/perle-azure-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'maison-monochrome-scroll': { path: 'elegant/maison-monochrome-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'elan-noir': { path: 'minimalist/elan-noir', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'jardin-soleil': { path: 'floral/jardin-soleil', fonts: [], localFonts: true, bodyClass: 'h-full overflow-hidden' },
    'fleur-de-givre': { path: 'floral/fleur-de-givre', fonts: [], localFonts: true, bodyClass: 'h-full overflow-hidden' },
    'violette-lettre': { path: 'floral/violette-lettre', fonts: ['Great Vibes'], bodyClass: 'h-full overflow-hidden' },
    'villa-serene-scroll': { path: 'elegant/villa-serene-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'timeless-romance': { path: 'elegant/timeless-romance', fonts: [], localFonts: true, bodyClass: 'h-full overflow-hidden' },
    'flower-garden': { path: 'floral/flower-garden', fonts: [], localFonts: true, bodyClass: 'h-full overflow-hidden' },
    'conte-fleuri-scroll': { path: 'floral/conte-fleuri-scroll', fonts: [], localFonts: true, bodyClass: 'h-full overflow-hidden' },
    'orangerie-scroll': { path: 'floral/orangerie-scroll', fonts: [], localFonts: true, bodyClass: 'h-full overflow-hidden' },
    'paon-bordeaux-scroll': { path: 'floral/paon-bordeaux-scroll', fonts: ['Marcellus', 'Playfair Display:ital,wght@0,400;0,600;1,400'], bodyClass: 'h-full overflow-hidden' },
    'salvia-scroll': { path: 'floral/salvia-scroll', fonts: [], localFonts: true, bodyClass: 'h-full overflow-hidden' },
    'nusa-pranaya': { path: 'adat/nusa-pranaya', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'sagara-pasundan': { path: 'adat/sagara-pasundan', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'laras-pradipta': { path: 'adat/laras-pradipta', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'joglo-sogan': { path: 'adat/joglo-sogan', fonts: ['Cinzel:wght@400;500;600', 'Pinyon Script', 'Cormorant Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500', 'Jost:wght@300;400;500'], bodyClass: 'h-full overflow-hidden' },
    'arum-velours': { path: 'elegant/arum-velours', fonts: ['Great Vibes', 'Instrument Serif:ital@0;1', 'Cormorant Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500'], bodyClass: 'h-full overflow-hidden' },
    'serambi-kencana': { path: 'adat/serambi-kencana', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'aurea-vow-scroll': { path: 'minimalist/aurea-vow-scroll', fonts: [], localFonts: true, bodyClass: 'h-full overflow-hidden' },
    'celeste-amour': { path: 'floral/celeste-amour', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'swan-reverie-scroll': { path: 'elegant/swan-reverie-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'bleu-vow-scroll': { path: 'elegant/bleu-vow-scroll', fonts: [], localFonts: true, bodyClass: 'h-full overflow-hidden' },
    'amour-lace-scroll': { path: 'elegant/amour-lace-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'sienna-tapestry': { path: 'elegant/sienna-tapestry', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'linen-letter': { path: 'minimalist/linen-letter', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'linen-vow-scroll': { path: 'minimalist/linen-vow-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'emerald-bloom-scroll': { path: 'floral/emerald-bloom-scroll', fonts: [], localFonts: true, bodyClass: 'h-full overflow-hidden' },
    'dayak': { path: 'adat/dayak', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'melayu': { path: 'adat/melayu', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'roseraie-scroll': { path: 'floral/roseraie-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'eternal-harmony': { path: 'adat/eternal-harmony', fonts: [], localFonts: true, bodyClass: 'h-full overflow-hidden' },
    'lentera-xi-scroll': { path: 'adat/lentera-xi-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'sage-amour-scroll': { path: 'elegant/sage-amour-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'olive-vow-scroll': { path: 'elegant/olive-vow-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'ivory-bloom-scroll': { path: 'minimalist/ivory-bloom-scroll', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'minimalis-burgundy': { path: 'minimalist/minimalis-burgundy', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'modern-editorial-slideshow': { path: 'minimalist/modern-editorial-slideshow', fonts: [], bodyClass: 'h-full overflow-hidden' },
    'warm-narrative': { path: 'adat/warm-narrative', fonts: ['Playfair Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600', 'Source Serif 4:ital,wght@0,400;0,500;0,600;1,400;1,500', 'Inter:wght@300;400;500;600;700'], bodyClass: 'min-h-full antialiased', cdn: true },
    'prada-melati': { path: 'adat/prada-melati', fonts: ['Marcellus', 'Lora:wght@400;500', 'Inter:wght@400;500'], bodyClass: 'h-full antialiased overflow-hidden' },
    'insang-kencana': { path: 'adat/insang-kencana', fonts: [] },
    'twilight-castle': { path: 'elegant/twilight-castle', fonts: ['Cinzel:wght@400;500;600', 'Cormorant Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500;1,600', 'Plus Jakarta Sans:wght@300;400;500;600'], cdn: true },
    'noir-vow': { path: 'minimalist/noir-vow', fonts: ['Bodoni Moda:ital,wght@0,400;0,500;1,400;1,500', 'Jost:wght@100..900', 'Imperial Script'] },
    'soft-bloom': { path: 'floral/soft-bloom', floral: true, localAssets: true, bodyClass: 'min-h-full antialiased', fonts: ['Cormorant Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500;1,600', 'Jost:wght@100..900', 'Imperial Script'] },
    'pavilion-romance': { path: 'floral/pavilion-romance', floral: true, cdn: true, bodyClass: 'min-h-full antialiased', fonts: ['Cormorant Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500;1,600', 'Jost:wght@100..900', 'Imperial Script'] },
};

export function prepareStylesheet(stylesheet, source) {
    return stylesheet.replace(/@import\s+url\(["']https:\/\/fonts\.googleapis\.com[^"']+["']\);/g, '')
        .replace(/@import\s+(["'])(\.[^"']+)\1/g, (_, quote, relative) => '@import ' + JSON.stringify(path.resolve(source, 'src/app', relative).replaceAll('\\', '/')))
        .replace(/@source\s+["']([^"']+)["']/g, (_, relative) => '@source ' + JSON.stringify(path.resolve(source, 'src/app', relative).replaceAll('\\', '/')));
}

export async function buildRenderers(keys = Object.keys(definitions), {artwork = true} = {}) {
    if (!keys.length || keys.some(key => !Object.hasOwn(definitions, key))) throw new Error('Unknown renderer selection');
    const require = createRequire(new URL('./package.json', import.meta.url));
    const webpack = require('webpack');
    const terser = require('terser'), ts = require('typescript');
    const postcss = require('postcss'), tailwind = require('@tailwindcss/postcss');
    const modules = path.dirname(path.dirname(require.resolve('react/package.json')));
    for (const { key, sourceDemo } of [...new Set(keys)].flatMap(key => definitions[key].floral ? [{ key, sourceDemo: false }, { key, sourceDemo: true }] : [{ key, sourceDemo: false }])) {
        const entry = definitions[key];
        const source = path.join(root, 'resources/invitations/themes', entry.path);
        writeInvitationCopyRegistry(ts, source);
        const output = path.join(root, 'public/assets/renderers', key, ...(sourceDemo ? ['source'] : []));
        const base = '/assets/renderers/' + key + (sourceDemo ? '/source' : '');
        const googleFonts = entry.fonts.length ? 'https://fonts.googleapis.com/css2?' + entry.fonts.map(font => {
            const [family, axes] = font.split(':');
            return 'family=' + encodeURIComponent(family).replaceAll('%20', '+') + (axes ? ':' + axes : '');
        }).join('&') + '&display=swap' : '';
        await new Promise((resolve, reject) => {
            const compiler = webpack({
                mode: 'production', target: 'web', devtool: false,
                entry: path.join(root, 'resources/js/renderer/bundled-renderer.tsx'),
                output: { path: output, filename: 'renderer.js', publicPath: base + '/' },
                resolve: { extensions: ['.tsx', '.ts', '.mjs', '.js', '.json'], modules: [modules, 'node_modules'], alias: {
                    'react/jsx-runtime$': path.join(root, 'resources/js/renderer/renderer-jsx-runtime.mjs'),
                    'rimba-react-jsx-runtime$': require.resolve('react/jsx-runtime'),
                    ...(entry.localAssets ? { '@/lib/assets$': path.join(root, 'resources/js/renderer/renderer-local-assets.ts') } : {}),
                    '@': path.join(source, 'src'),
                    'rimba-template$': sourceDemo ? path.join(root, 'resources/js/renderer/source-template.tsx') : entry.floral ? path.join(root, 'resources/js/renderer/floral-template.tsx') : path.join(source, 'src/app/rimba/page.tsx'),
                    'rimba-source-config$': path.join(source, 'invitation.config.json'),
                    'next/navigation$': path.join(root, 'resources/js/renderer/renderer-navigation.ts'), 'next/image$': path.join(root, 'resources/js/renderer/renderer-image.tsx'),
                } },
                module: { rules: [{ test: /\.tsx?$/, exclude: /node_modules/, use: { loader: path.join(root, 'resources/js/renderer/renderer-typescript-loader.cjs'), options: { typescriptPath: require.resolve('typescript') } } }] },
                plugins: [new webpack.DefinePlugin({
                    RIMBA_RENDERER_FONTS: JSON.stringify(googleFonts),
                    RIMBA_DEMO_CDN: JSON.stringify(Boolean(entry.cdn && entry.floral)),
                    RIMBA_TEMPLATE_ID: JSON.stringify(key),
                    RIMBA_ENABLE_OPENING: JSON.stringify(!sourceDemo),
                    'process.env.NODE_ENV': JSON.stringify('production'), 'process.env.RIMBA_BUNDLED_RENDERER': JSON.stringify('1'),
                    'process.env.NEXT_PUBLIC_STUDIO_ORIGINS': 'undefined',
                    'process.env.NEXT_PUBLIC_RENDERER_BASE': JSON.stringify(base),
                    'process.env.NEXT_PUBLIC_THEME_ASSET_BASE': JSON.stringify(base + '/images'),
                    'process.env.NEXT_PUBLIC_THEMES_CDN': entry.cdn ? JSON.stringify('https://assets-themes.rimba.io') : 'undefined',
                    'process.env.NEXT_PUBLIC_PHOTOS_CDN': 'undefined',
                })],
                optimization: { minimize: false }, performance: { hints: false },
            });
            compiler.run((error, stats) => compiler.close(closeError => {
                if (error || closeError || stats?.hasErrors()) reject(error ?? closeError ?? new Error(stats.toString({ all: false, errors: true })));
                else resolve();
            }));
        });
        const javascript = await terser.minify(fs.readFileSync(path.join(output, 'renderer.js'), 'utf8'), { compress: true, mangle: true, format: { comments: /@license|@preserve/ } });
        fs.writeFileSync(path.join(output, 'renderer.js'), javascript.code);
        const config = JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json'), 'utf8'));
        const colorCode = ts.transpileModule(fs.readFileSync(path.join(source, 'src/lib/css-vars.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
        const colorModule = { exports: {} };
        vm.runInNewContext(colorCode, { exports: colorModule.exports });
        const variables = colorModule.exports.buildCssVars(config.theme);
        const stylesheet = prepareStylesheet(fs.readFileSync(path.join(source, 'src/app/globals.css'), 'utf8'), source);
        const css = await postcss([tailwind({ base: source, optimize: true })]).process(stylesheet, { from: path.join(source, 'src/app/globals.css') });
        const typography = key === 'twilight-castle' ? { displayFont: 'Cinzel', bodyFont: 'Plus Jakarta Sans', scriptFont: 'Cormorant Garamond' } : config.theme.typography;
        const fontVariables = `:root{--font-display:${JSON.stringify(typography.displayFont)},Georgia,serif;--font-body:${JSON.stringify(typography.bodyFont)},Arial,sans-serif;--font-script:${JSON.stringify(typography.scriptFont ?? typography.displayFont)},cursive;--font-inter:Inter,Arial,sans-serif}`;
        const customFonts = '@font-face{font-family:"Playfair Display SC";src:url("/assets/fonts/PlayfairDisplaySC-Regular.ttf");font-display:swap}@font-face{font-family:Mazzard;src:url("/assets/fonts/MazzardM-Regular.otf");font-display:swap}';
        const interactions = fs.readFileSync(path.join(root, 'resources/invitations/_shared/styles/interactions.css'), 'utf8');
        const openingMotion = fs.readFileSync(path.join(root, 'public/assets/invitation-motion.css'), 'utf8');
        const masterMotion = shouldApplyMasterMotion(key) ? fs.readFileSync(path.join(root, 'resources/invitations/_shared/styles/master-motion.css'), 'utf8') : '';
        fs.writeFileSync(path.join(output, 'renderer.css'), dressCodeStyles(css.css).replaceAll('/fonts/', '/assets/fonts/') + '\n' + variables + '\n' + fontVariables + '\n' + customFonts + '\n' + interactions + '\n' + openingMotion + '\n' + masterMotion);
        if (fs.existsSync(path.join(source, 'public'))) fs.cpSync(path.join(source, 'public'), output, { recursive: true });
        if (!sourceDemo && artwork) {
            const fonts = entry.localFonts ? '/assets/fonts/invitation-fonts.css' : googleFonts;
            buildCatalogCover({ key, source, output, config, cdn: entry.cdn, localAssets: entry.localAssets, fonts }, require);
        }
        if (!sourceDemo && artwork) await buildCatalogThumbnail({ key, output, config }, require);
        fs.writeFileSync(path.join(output, 'renderer.json'), JSON.stringify({ templateId: key, kind: sourceDemo ? 'source-demo' : 'integrated', version: '1.0.0', bodyClass: entry.bodyClass ?? '', builtAt: new Date().toISOString() }));
        console.log(key + (sourceDemo ? ' source demo' : '') + ': Laravel renderer built');
    }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const keys = process.argv.slice(2).filter(argument => argument !== '--runtime-only');
    await buildRenderers(keys.length ? keys : undefined, {artwork: !process.argv.includes('--runtime-only')});
}
