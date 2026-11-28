import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {dressSwatchElement,dressCodeStyles} from '../resources/invitations/_shared/lib/dress-code-display.mjs';
const runtime=createRequire(new URL('../resources/js/build/package.json',import.meta.url));
const React=runtime('react'),helpers={cloneElement:React.cloneElement,isValidElement:React.isValidElement};

test('a fabric color becomes a static display with no selection, clipboard action or keyboard stop',()=>{
 let calls=0;const sample=React.createElement('span',{style:{'--jr-swatch':'#AABBCC'}});
 const result=dressSwatchElement('button',{className:'jr-color-option','aria-pressed':true,type:'button',tabIndex:0,onClick:()=>calls++,onCopy:()=>calls++,children:[sample,React.createElement('span',{className:'jr-color-check'},'✓'),React.createElement('small',{},'Sage')]},helpers);
 assert.equal(result.type,'div');assert.equal(result.props['data-dress-swatch'],'true');
 for(const name of ['onClick','onCopy','tabIndex','type','aria-pressed'])assert.equal(result.props[name],undefined);
 assert.equal(result.props.children[1],null);assert.equal(result.props.children[2].props.children,'Sage');assert.equal(calls,0);
 assert.equal(result.props.className,'jr-color-option');
});

test('gift copy, RSVP choices and ordinary buttons keep their real actions',()=>{
 const action=()=>{};
 for(const props of [{onClick:action,children:'Salin rekening'},{'aria-pressed':false,onClick:action,children:'Hadir'}]){
  const result=dressSwatchElement('button',props,helpers);assert.equal(result.type,'button');assert.equal(result.props.onClick,action);
 }
 assert.equal(dressSwatchElement('p',{children:'Pilih warna busana'},helpers).props.children,'Palet warna busana');
});

test('static swatches retain the theme layout without replacing unrelated buttons',()=>{
 const css='.mm-attire-palette>button{display:grid}.gift button{color:red}.swatches button[aria-pressed=true]{outline:1px solid}';
 const result=dressCodeStyles(css);
 assert.match(result,/\.mm-attire-palette>:is\(button,\[data-dress-swatch\]\)/);
 assert.match(result,/\.gift button\{color:red\}/);
});

test('Pavilion fabric variables on the control itself are static and obsolete feedback disappears',()=>{
 const result=dressSwatchElement('button',{'aria-pressed':false,style:{'--fabric-color':'#AABBCC'},onClick(){},children:[React.createElement('span',{},'Sage'),React.createElement('small',{},'#AABBCC')]},helpers);
 assert.equal(result.type,'div');assert.equal(result.props.children[1],null);
 const feedback=dressSwatchElement('p',{role:'status',className:'pavilion-dress-selection',children:'Sentuh warna untuk memilih nuansa busana.'},helpers);
 assert.equal(feedback.type,null);
 const response=dressSwatchElement('p',{role:'status',className:'rsvp-feedback',children:'Terkirim'},helpers);
 assert.equal(response.type,'p');assert.equal(response.props.children,'Terkirim');
});
