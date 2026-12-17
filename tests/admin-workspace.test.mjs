import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/assets/admin-workspace.js',import.meta.url),'utf8');
function mount(){
 const eventful=()=>({events:{},addEventListener(name,fn){(this.events[name]??=[]).push(fn)},emit(name,event={}){for(const fn of this.events[name]??[])fn(event)}});
 const select=eventful(),button={hidden:false,setAttribute(name){if(name==='hidden')this.hidden=true}};
 const picker={submissions:0,querySelector:selector=>selector==='select'?select:button,requestSubmit(){this.submissions++}};
 const forms=[],workspace={...eventful(),dataset:{},contains:form=>forms.includes(form)},window=eventful(),confirmation={discard:false,prompts:0};
 for(let i=0;i<2;i++){
  const form={matches:selector=>selector==='form[method="POST"]',closest:()=>form,emit(name,event={}){event.target=form;workspace.emit(name,event)}};
  forms.push(form);
 }
 window.confirm=()=>{confirmation.prompts++;return confirmation.discard};
 runInNewContext(source,{document:{...eventful(),querySelectorAll:selector=>selector==='.content-section-picker'?[picker]:selector==='.admin-workspace'?[workspace]:[]},window,Set});
 return {picker,select,button,forms,confirmation,submit(index){const event={defaultPrevented:false,preventDefault(){this.defaultPrevented=true}};forms[index].emit('submit',event);return event},wouldLeave(){let blocked=false;const event={preventDefault(){blocked=true}};window.emit('beforeunload',event);return blocked}};
}
test('choosing a homepage section navigates once without a second open button',()=>{const app=mount();assert.equal(app.button.hidden,true);app.select.emit('change');assert.equal(app.picker.submissions,1)});
test('unsaved text and files are protected while a blocked save retains the warning',()=>{const app=mount();assert.equal(app.wouldLeave(),false);app.forms[0].emit('input');assert.equal(app.wouldLeave(),true);app.forms[0].emit('submit',{defaultPrevented:true});assert.equal(app.wouldLeave(),true);app.forms[0].emit('submit',{defaultPrevented:false});assert.equal(app.wouldLeave(),false);app.forms[0].emit('change');assert.equal(app.wouldLeave(),true)});
test('saving another form asks before sending it and avoids a second leave warning after explicit acceptance',()=>{const app=mount();app.forms[0].emit('input');app.forms[1].emit('change');assert.equal(app.submit(0).defaultPrevented,true);assert.equal(app.wouldLeave(),true);app.confirmation.discard=true;assert.equal(app.submit(0).defaultPrevented,false);assert.equal(app.wouldLeave(),false);assert.equal(app.confirmation.prompts,2)});
