import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {motionHeadingProps, motionWords} from '../resources/invitations/_shared/lib/motion-text.mjs';

const runtime = createRequire(new URL('../resources/js/build/package.json', import.meta.url));
const React = runtime('react'), {jsx} = runtime('react/jsx-runtime'), {renderToStaticMarkup} = runtime('react-dom/server');
const helpers = {jsx, cloneElement:React.cloneElement, isValidElement:React.isValidElement};
const render = props => renderToStaticMarkup(React.createElement('h1', motionHeadingProps('h1', props, helpers)));

test('letters animate separately while spaces, joined emoji and combining accents stay intact', () => {
    assert.deepEqual(motionWords('Ae\u0301 👩🏽‍❤️‍👨🏻'), [['A','e\u0301'],' ',['👩🏽‍❤️‍👨🏻']]);
    assert.deepEqual(motionWords('بسم الله'), [['بسم'],' ',['الله']]);
    const html = render({children:'Alya & Raka', className:'original-title'});
    assert.match(html, /aria-label="Alya &amp; Raka"/);
    assert.match(html, /class="original-title"/);
    assert.equal((html.match(/data-motion-letter=""/g) || []).length, 9);
    assert.doesNotMatch(html, /<span/);
});

test('Framer heading components receive the same letters while preserving their existing motion props', () => {
    const {motion} = runtime('framer-motion');
    const props = motionHeadingProps(motion.h1, {children:'Alya', initial:{opacity:0}, animate:{opacity:1}}, helpers);
    const html = renderToStaticMarkup(React.createElement(motion.h1, props));
    assert.equal((html.match(/data-motion-letter=""/g) || []).length, 4);
    assert.deepEqual(props.animate, {opacity:1});
});

test('mixed styled names retain their original elements, classes, accessible label and safe escaping', () => {
    const html = render({children:[React.createElement('span', {key:'bride', className:'bride'}, 'Alya'), React.createElement('em', {key:'and'}, '&'), React.createElement('span', {key:'groom'}, '<Raka>')]});
    assert.match(html, /aria-label="Alya&amp;&lt;Raka&gt;"/);
    assert.match(html, /<span class="bride">/);assert.match(html, /<em>/);
    assert.doesNotMatch(html, /<Raka>/);
});

test('React-rendered updates replace the heading text without altering caller props or duplicating letters', () => {
    const props = {children:'Alya', 'aria-label':'Nama mempelai'};
    assert.match(render(props), /aria-label="Nama mempelai"/);
    assert.equal(props.children, 'Alya');assert.equal(props['data-motion-typography'], undefined);
    assert.equal((render({children:'Raka'}).match(/data-motion-letter=""/g) || []).length, 4);
    assert.equal(motionHeadingProps('p', props, helpers), props);
});
