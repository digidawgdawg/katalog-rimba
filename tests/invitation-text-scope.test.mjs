import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const root = path.resolve(import.meta.dirname, '..');
const runtime = createRequire(path.join(root, 'resources/js/build/package.json'));
const ts = runtime('typescript'), React = runtime('react'), {renderToStaticMarkup} = runtime('react-dom/server');

function load(file, overrides = {}, cache = new Map()) {
    if (cache.has(file)) return cache.get(file).exports;
    const module = {exports: {}};
    cache.set(file, module);
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {fileName: file.replace(/\.mjs$/, '.ts'), compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
    const require = name => {
        if (name in overrides) return overrides[name];
        if (name === 'rimba-react-jsx-runtime') return runtime('react/jsx-runtime');
        return name.startsWith('.') ? load(path.resolve(path.dirname(file), name), overrides, cache) : runtime(name);
    };
    vm.runInNewContext(code, {module, exports: module.exports, require, Intl, Symbol}, {filename: file});
    return module.exports;
}

const jsx = load(path.join(root, 'resources/js/renderer/renderer-jsx-runtime.mjs'));

test('master renderer keeps heading names and typography intact without automatic letter splitting', () => {
    for (const tag of ['h1', 'h2']) {
        const props = {className: 'authored-title', children: 'Alya & Raka'};
        const heading = jsx.jsx(tag, props);
        assert.equal(heading.props.children, props.children);
        assert.equal(heading.props['data-motion-typography'], undefined);
        assert.equal(renderToStaticMarkup(heading), `<${tag} class="authored-title">Alya &amp; Raka</${tag}>`);
    }
});

test('master renderer preserves styled names, accessible labels and theme motion settings', () => {
    const {motion} = runtime('framer-motion');
    const children = [React.createElement('span', {key: 'bride'}, 'Alya'), ' & ', React.createElement('em', {key: 'groom'}, 'Raka')];
    const props = {children, 'aria-label': 'Nama mempelai', initial: {opacity: 0}, animate: {opacity: 1}, transition: {duration: 2.6}};
    const heading = jsx.jsxs(motion.h1, props);
    assert.deepEqual(heading.props.children, children);
    assert.equal(heading.props.initial, props.initial);
    assert.equal(heading.props.animate, props.animate);
    assert.equal(heading.props.transition, props.transition);
    assert.equal(heading.props['aria-label'], props['aria-label']);
    assert.doesNotMatch(renderToStaticMarkup(heading), /rimba-letter|data-motion-typography/);
});

test('native master cover keeps its text intact while mounting its existing section motion', () => {
    let mounted = 0, destroyed = 0;
    const controller = load(path.join(root, 'resources/invitations/_shared/lib/master-cover-motion.mjs'), {
        './master-motion.mjs': {mountMasterMotion(cover, options) { mounted++; assert.equal(options.opening, true); return {destroy() {destroyed++;}}; }},
    });
    const cover = {dataset: {}, querySelectorAll() {throw new Error('The cover must not rewrite authored headings into letters');}};
    const doc = {querySelector: () => cover, getElementById: () => ({textContent: JSON.stringify({config: {templateId: 'noir-vow'}, style: {animation: true}})})};
    const host = {addEventListener() {}, removeEventListener() {}};
    const cleanup = controller.mountMasterCoverMotion(doc, host);
    assert.equal(mounted, 1);
    assert.equal(cover.dataset.masterCover, 'true');
    cleanup();
    assert.equal(destroyed, 1);
    assert.equal(cover.dataset.masterCover, undefined);
});
