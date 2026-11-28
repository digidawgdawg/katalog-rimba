import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {curvedPath,pathParts,ornamentalSvgProps,ruleHostProps} from '../resources/invitations/_shared/lib/ornament-lines.mjs';
const runtime=createRequire(new URL('../resources/js/build/package.json',import.meta.url));
const React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const helpers={createElement:React.createElement,cloneElement:React.cloneElement,isValidElement:React.isValidElement};
const svg=props=>renderToStaticMarkup(React.createElement('svg',ornamentalSvgProps(props,':r1:',helpers)));

test('path classification preserves collinear segments and relative subpath coordinates',()=>{
 for(const data of ['M1 0V100','M0 23h53m74 0h53','M0 0L20 20 40 40'])assert.equal(curvedPath(data),false,data);
 for(const data of ['M0 0C20 4 50 6 60 9','M0 0L20 0L20 20','M79 20c-9-12 2-17 11-7L90 32Z'])assert.equal(curvedPath(data),true,data);
 assert.equal(pathParts('M0 23h53m74 0h53M79 20c-9-12 2-17 11-7L90 32Z').length,2);
});

test('a mixed divider draws its straight strokes and heart without changing the dash pattern',()=>{
 const html=svg({'aria-hidden':true,viewBox:'0 0 180 45',fill:'none',stroke:'currentColor',children:React.createElement('path',{d:'M0 23h53m74 0h53M79 20c-9-12 2-17 11-7L90 32Z',strokeDasharray:'3 4'})});
 assert.equal((html.match(/data-motion-draw-trace="true"/g)||[]).length,2);
 assert.doesNotMatch(html,/data-motion-line-static/);
 assert.match(html,/stroke-dasharray="3 4"/);assert.match(html,/pathLength="1"/);assert.match(html,/mask="url\(#rimba-ink-r1-0\)"/);
});

test('action icons and filled ribbon swatches do not turn into decorative line animations',()=>{
 const path=React.createElement('path',{d:'M0 0C10 8 20 8 30 0',fill:'currentColor',stroke:'currentColor'});
 assert.doesNotMatch(svg({'aria-hidden':true,viewBox:'0 0 64 62',fill:'none',children:path}),/data-motion-draw-trace/);
 assert.doesNotMatch(svg({'aria-hidden':true,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',children:React.cloneElement(path,{fill:'none'})}),/data-motion-draw-trace/);
});

test('normalized rundown rails and separate ornaments draw without replacing an authored mask',()=>{
 const rail=svg({'aria-hidden':true,viewBox:'0 0 1 1',fill:'none',stroke:'currentColor',children:React.createElement('path',{d:'M.5 0V1'})});
 assert.match(rail,/data-motion-draw-trace/);assert.doesNotMatch(rail,/data-motion-line-static/);
 const flowers=svg({'aria-hidden':true,viewBox:'0 0 180 90',fill:'none',stroke:'currentColor',children:React.createElement('path',{d:'M4 80C20 54 55 20 80 8M176 80C160 54 125 20 100 8'})});
 assert.equal((flowers.match(/data-motion-draw-trace="true"/g)||[]).length,2);
 const existing=svg({'aria-hidden':true,viewBox:'0 0 180 90',fill:'none',stroke:'currentColor',children:React.createElement('path',{d:'M4 80C20 54 55 20 80 8',mask:'url(#original-mask)'})});
 assert.match(existing,/url\(#original-mask\)/);assert.match(existing,/data-motion-draw-trace/);
});

test('native line, circle and ellipse artwork draw while the original ring gap and rotation stay intact',()=>{
 const html=svg({viewBox:'0 0 100 100',fill:'none',stroke:'currentColor',children:[
  React.createElement('line',{key:'line',x1:4,y1:10,x2:96,y2:10}),
  React.createElement('circle',{key:'circle',cx:50,cy:50,r:46,strokeDasharray:'278 10',strokeDashoffset:72,transform:'rotate(-90 50 50)'}),
  React.createElement('ellipse',{key:'ellipse',cx:50,cy:50,rx:36,ry:46}),
 ]});
 assert.equal((html.match(/data-motion-draw-trace="true"/g)||[]).length,3);
 assert.match(html,/stroke-dasharray="278 10"/);assert.match(html,/stroke-dashoffset="72"/);assert.match(html,/rotate\(-90 50 50\)/);
 assert.match(html,/--rimba-line-offset:72/);
});

test('an existing stroked mask becomes the managed trace instead of getting a second competing mask',()=>{
 const html=svg({'aria-hidden':true,viewBox:'0 0 100 100',fill:'none',stroke:'currentColor',children:[
  React.createElement('defs',{key:'defs'},React.createElement('mask',{id:'original'},React.createElement('path',{d:'M10 90C15 35 85 35 90 10',pathLength:1,stroke:'white',strokeWidth:4,fill:'none',className:'authored-ink'}))),
  React.createElement('path',{key:'ink',d:'M10 90C15 35 85 35 90 10',mask:'url(#original)',strokeDasharray:'2 3'}),
 ]});
 assert.equal((html.match(/<mask\b/g)||[]).length,1);
 assert.equal((html.match(/data-motion-draw-trace="true"/g)||[]).length,1);
 assert.match(html,/mask="url\(#original\)"/);assert.match(html,/stroke-dasharray="2 3"/);
});

test('divider labels animate separately so their parent does not clip the two side strokes',()=>{
 const props=ruleHostProps({className:'pm-ampersand',children:'&'},helpers);
 assert.equal(props.children.type,'span');assert.equal(props.children.props.children,'&');
 assert.equal(props.children.props['data-motion-asset'],'true');assert.equal(props.className,'pm-ampersand');
 const unchanged={className:'guest-name',children:'Alya'};assert.equal(ruleHostProps(unchanged,helpers),unchanged);
 assert.equal(ruleHostProps(props,helpers),props,'already wrapped labels are never nested again');
});

test('CSS-painted rundown strokes are managed and a compound path keeps its single authored ID',()=>{
 const html=svg({'aria-hidden':true,className:'vv-program-line',viewBox:'0 0 2 100',children:React.createElement('path',{id:'rundown-ink',d:'M1 0V100M1 10H2',fill:'none',pathLength:1})});
 assert.equal((html.match(/data-motion-draw-trace="true"/g)||[]).length,1);
 assert.equal((html.match(/id="rundown-ink"/g)||[]).length,1);
 assert.match(html,/data-motion-drawn-shape="true"/);
});
