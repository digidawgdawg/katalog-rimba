import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareRuleAssets} from '../resources/invitations/_shared/lib/ornament-rule-assets.mjs';

function fixture({ignored=false,missing=false,bottom=false}={}){
 const calls=[],attributes=new Map(),node={dataset:{},children:[],textContent:'&',tagName:'DIV',closest:()=>null,
  getBoundingClientRect:()=>({top:0,bottom:800,left:0,right:390,width:390,height:800}),getAttribute:()=>null,
  setAttribute:(key,value)=>attributes.set(key,value),
  animate(frames,options){const result={frames,options,effect:{pseudoElement:ignored?null:options.pseudoElement},cancel(){this.cancelled=true;}};calls.push(result);return result;},
 };
 const root={querySelectorAll:selector=>selector.includes('.dot-divider')?[node]:[]};
 const host={getComputedStyle:()=>({content:missing?'none':'""',display:'block',width:'46px',height:'1px',position:bottom?'absolute':'static',bottom:bottom?'0px':'auto',top:'auto',left:'auto',right:'auto'})};
 return {node,root,host,calls,attributes};
}

test('both decorative strokes have independent lifecycle state without concealing their host text',()=>{
 const f=fixture(),[before,after]=prepareRuleAssets(f.root,f.host);
 assert.notEqual(before,after);assert.equal(before.sourceElement,f.node);
 before.dataset.masterEntrance='pending';after.dataset.masterEntrance='shown';
 assert.equal(f.node.dataset.masterRuleBefore,'pending');assert.equal(f.node.dataset.masterRuleAfter,'shown');
 assert.equal(f.node.dataset.masterEntrance,undefined);assert.equal(f.node.textContent,'&');
 before.dataset.masterPlayback='paused';assert.equal(f.node.dataset.masterRuleBeforePlayback,'paused');
 delete before.dataset.masterEntrance;assert.equal(f.node.dataset.masterRuleBefore,undefined);
 const next=prepareRuleAssets(f.root,f.host);assert.equal(next[0],before);assert.equal(next[1],after);
});

test('pseudo strokes use the master duration and delay on the pseudo-element itself',()=>{
 const f=fixture(),[before]=prepareRuleAssets(f.root,f.host);
 const animation=before.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:4200,delay:480,fill:'both',easing:'linear'});
 assert.equal(animation.effect.pseudoElement,'::before');assert.equal(animation.options.duration,4200);assert.equal(animation.options.delay,480);
 assert.deepEqual(animation.frames,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}]);
});

test('unsupported pseudo animations are cancelled rather than clipping an entire section',()=>{
 const f=fixture({ignored:true}),[before]=prepareRuleAssets(f.root,f.host);
 assert.throws(()=>before.animate([],{duration:4200}),/unavailable/);assert.equal(f.calls[0].cancelled,true);
});

test('bottom dividers use their own position and disabled legacy pseudos are not duplicated',()=>{
 const f=fixture({bottom:true}),[before]=prepareRuleAssets(f.root,f.host);
 assert.equal(before.getBoundingClientRect().top,799);assert.equal(before.getBoundingClientRect().height,1);
 const hidden=fixture({missing:true});assert.deepEqual(prepareRuleAssets(hidden.root,hidden.host),[]);
});

test('empty native rules draw but text, filled dots and controls are left intact',()=>{
 const f=fixture(),rule={...f.node,textContent:'',tagName:'HR',getBoundingClientRect:()=>({width:100,height:1})};
 const label={...rule,textContent:'Nama pasangan'},dot={...rule,getBoundingClientRect:()=>({width:3,height:3})},button={...rule,closest:()=>({tagName:'BUTTON'})};
 const root={querySelectorAll:selector=>selector.startsWith('hr')?[rule,label,dot,button]:[]};
 const host={getComputedStyle:element=>({width:element.getBoundingClientRect().width+'px',height:element.getBoundingClientRect().height+'px'})};
 const assets=prepareRuleAssets(root,host);assert.deepEqual(assets,[rule]);
 assert.equal(f.attributes.get('data-motion-rule-axis'),'x');
});

test('a legacy scale-zero rule is registered using layout size so the old reveal cannot keep it hidden',()=>{
 const f=fixture(),rule={...f.node,textContent:'',tagName:'SPAN',getBoundingClientRect:()=>({width:0,height:1})};
 const root={querySelectorAll:selector=>selector.startsWith('hr')?[rule]:[]};
 const host={getComputedStyle:()=>({display:'block',width:'320px',height:'1px',transform:'matrix(0,0,0,1,0,0)'})};
 assert.deepEqual(prepareRuleAssets(root,host),[rule]);assert.equal(f.attributes.get('data-motion-rule-axis'),'x');
});

test('scroll geometry uses a plain snapshot instead of repeatedly reading a live computed-style object',()=>{
 const f=fixture(),style=f.host.getComputedStyle();f.host.getComputedStyle=()=>style;
 const [before]=prepareRuleAssets(f.root,f.host);assert.equal(before.getBoundingClientRect().width,46);
 style.width='90px';assert.equal(before.getBoundingClientRect().width,46);
 prepareRuleAssets(f.root,f.host);assert.equal(before.getBoundingClientRect().width,90);
});

test('rundown branches keep the rail-controlled arrival clock instead of receiving an independent entrance',()=>{
 for(const className of ['bv-agenda-connector','vv-agenda-connector','vs-program-branch','pa-program-branch','ps-program-branch','sp-agenda-branch']){
  const f=fixture(),branch={...f.node,textContent:'',tagName:'SPAN',getBoundingClientRect:()=>({width:15,height:1}),closest:selector=>selector.includes('.'+className)?f.node:null};
  const root={querySelectorAll:selector=>selector.startsWith('hr')?[branch]:[]};
  assert.deepEqual(prepareRuleAssets(root,f.host),[],className);
  assert.equal(f.attributes.has('data-motion-rule'),false,className);
 }
});
