import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

/** Render the real cover component once, without shipping a React runtime to catalog cards. */
export function buildCatalogCover({ key, source, output, config, cdn, localAssets, fonts }, require) {
    const ts = require('typescript');
    const React = require('react');
    const { renderToStaticMarkup } = require('react-dom/server');
    const motion = require('framer-motion');
    const cache = new Map();
    const elements = new Map();
    const motionElements = new Proxy({}, { get: (_, tag) => {
        if (!elements.has(tag)) elements.set(tag, React.forwardRef(({ children, ...props }, ref) => {
            const attributes = Object.fromEntries(Object.entries(props).filter(([name]) => !/^(initial|animate|exit|variants|transition|custom|layout|viewport|while|onAnimation|onUpdate|onViewport|drag)/.test(name)));
            if (attributes.style) attributes.style = Object.fromEntries(Object.entries(attributes.style).map(([name, value]) => [name, value?.get ? value.get() : value]));
            return React.createElement(tag, { ...attributes, ref }, children);
        }));
        return elements.get(tag);
    } });
    function load(file) {
        if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8'));
        if (cache.has(file)) return cache.get(file).exports;
        const module = { exports: {} };
        cache.set(file, module);
        const result = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
            fileName: file.replace(/\.mjs$/, '.ts'), reportDiagnostics: true,
            compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
        });
        const errors = result.diagnostics?.filter(diagnostic => diagnostic.category === ts.DiagnosticCategory.Error) ?? [];
        if (errors.length) throw new Error(errors.map(diagnostic => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')).join('\n'));
        function resolve(name) {
            if (name === 'react') return { ...React, useState: initial => React.useState(path.basename(file) === 'CoverSection.tsx' && initial === false ? true : initial) };
            if (name === 'framer-motion') return { ...motion, motion: motionElements, m: motionElements, useInView: () => true, useReducedMotion: () => true };
            if (name === 'framer-motion/client') return motionElements;
            if (name === 'next/navigation') return { useSearchParams: () => new URLSearchParams('to=Nama+Tamu') };
            if (name === 'next/image') return ({ fill, priority, unoptimized, quality, ...props }) => React.createElement('img', { ...props, src: props.src === '/icon.png' ? '/assets/renderers/' + key + '/icon.png' : props.src });
            if (name === '@/lib/assets' && localAssets) return { ASSET_BASE: '/assets/renderers/' + key + '/images', asset: file => '/assets/renderers/' + key + '/images/' + file };
            if (name.startsWith('@/') || name.startsWith('.')) {
                const base = name.startsWith('@/') ? path.join(source, 'src', name.slice(2)) : path.resolve(path.dirname(file), name);
                const target = [base, base + '.ts', base + '.tsx', base + '.mjs', base + '.json'].find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
                if (!target) throw new Error('Missing cover component: ' + name);
                return load(target);
            }
            return require(name);
        }
        vm.runInNewContext(result.outputText, { exports: module.exports, module, require: resolve, URL, URLSearchParams, console, process: { env: {
            NEXT_PUBLIC_RENDERER_BASE: '/assets/renderers/' + key,
            NEXT_PUBLIC_THEME_ASSET_BASE: '/assets/renderers/' + key + '/images',
            NEXT_PUBLIC_THEMES_CDN: cdn ? 'https://assets-themes.rimba.io' : undefined,
        } } }, { filename: file });
        return module.exports;
    }
    const file = key === 'twilight-castle' ? 'src/components/shared/RoyalGate.tsx' : 'src/components/sections/CoverSection.tsx';
    const Cover = load(path.join(source, file)).default;
    const providerPath = path.join(source, 'src/components/shared/MotionProvider.tsx');
    const Provider = fs.existsSync(providerPath) ? load(providerPath).default : ({ children }) => children;
    const noir = key === 'noir-vow';
    let markup = renderToStaticMarkup(React.createElement(Provider, { animation: false },
        React.createElement(Cover, { couple: config.couple, weddingDate: config.weddingDate, title: config.coverTitle, master: true,
            ...(noir ? { coverVideo: config.coverVideo } : {}),
            ...(['elan-noir', 'celeste-amour', 'sienna-tapestry', 'bleuet-jardin-scroll', 'pinto-seulanga-scroll', 'jardin-reverie-scroll', 'clair-obscur-scroll', 'perle-azure-scroll', 'maison-monochrome-scroll', 'villa-serene-scroll', 'timeless-romance', 'flower-garden', 'conte-fleuri-scroll', 'orangerie-scroll', 'paon-bordeaux-scroll', 'salvia-scroll', 'swan-reverie-scroll', 'amour-lace-scroll', 'linen-vow-scroll', 'linen-letter', 'dayak', 'olive-vow-scroll', 'sage-amour-scroll', 'lentera-xi-scroll', 'eternal-harmony', 'emerald-bloom-scroll', 'bleu-vow-scroll', 'serambi-kencana', 'laras-pradipta', 'joglo-sogan', 'arum-velours', 'sagara-pasundan', 'nusa-pranaya', 'aurea-vow-scroll', 'vellum-vow-scroll', 'forma-vow-scroll', 'cherie-rouge-scroll', 'roseraie-scroll'].includes(key) ? { heroSrc: config.gallery?.[0]?.src, music: config.music } : {}),
        }),
    ));
    markup = markup.replaceAll('loading="lazy"', 'loading="eager"').replace(/<link\b[^>]*rel="preload"[^>]*>/g, '')
        .replace(/<video\b[^>]*>/g, tag => {
            const video = noir ? tag.replace(/\s+(?:hidden=""|preload="[^"]*")/g, '') : tag;
            return video.replace(/ (?:autoPlay|autoplay|loop)=""/g, '').replace(/src="([^"]+)"/, 'preload="metadata" src="$1#t=0.1"');
        });
    const css = `html,body{margin:0;width:390px;height:844px;overflow:hidden;pointer-events:none}body{background:var(--bg);color:var(--text)}*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}[data-enter]{opacity:1!important;translate:0 0!important;scale:1!important}.snap-section,.cover-in-scroll{display:flex!important;min-height:844px!important;height:844px!important;max-height:none!important;overflow:hidden!important}.royal-gate{height:844px!important}.scroll-hint,.cover-scroll-hint{visibility:hidden}button,a{pointer-events:none}`;
    const fontLink = fonts ? '<link rel="stylesheet" href="' + fonts.replaceAll('&', '&amp;') + '">' : '';
    const slideshow = ['prada-melati', 'insang-kencana', 'twilight-castle', 'modern-editorial-slideshow', 'minimalis-burgundy'].includes(key);
    let content;
    if (key === 'eternal-harmony') {
        content = '<main class="eh-master app-shell" data-animation="off"><div class="eh-deck"><div class="eh-paper" aria-hidden="true"></div><div class="eh-scroll"><div class="eh-content"><section class="eh-section eh-section-cover">' + markup + '</section></div></div></div></main>';
    } else if (slideshow) {
        content = '<div class="app-shell master-shell" data-animation="off"><div class="rimba-slideshow"><div class="master-stage"><section class="master-slide" data-slide-id="cover">' + markup + '</section></div></div></div>';
    } else {
        content = '<div class="app-shell' + (noir ? ' noir-edition' : '') + '"><main class="content-scroll"><div class="snap-container">' + markup + '</div></main></div>';
    }
    const frame = '.app-shell,.content-scroll,.snap-container,.rimba-slideshow,.master-stage,.master-slide{width:390px!important;height:844px!important;min-height:844px!important;max-height:844px!important;margin:0!important;overflow:hidden!important}';
    const html = '<!doctype html><html lang="id" data-rimba-animation="off" data-invitation-motion="reduced"><head><meta charset="utf-8"><meta name="viewport" content="width=390,initial-scale=1"><title>' + key + ' - Rimba</title><link rel="stylesheet" href="/assets/renderers/' + key + '/renderer.css">' + fontLink + '<style>' + css + frame + '</style></head><body data-catalog-template="' + key + '">' + content + '</body></html>';
    if (/<script\b|<audio\b|<iframe\b/i.test(html)) throw new Error('Catalog cover must be a static presentation');
    fs.writeFileSync(path.join(output, 'catalog-cover.html'), html);
}
