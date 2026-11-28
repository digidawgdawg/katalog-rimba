import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../public/assets/editor-agenda.js',import.meta.url),'utf8');

function mount(total=2) {
    const state={changes:0,focus:null};
    const empty={},count={},add={hidden:true,events:{},addEventListener(name,fn){this.events[name]=fn;},focus(){state.focus=this;}};
    const makeRow=index=>{
        const fields=['time','title'].map(field=>({name:`rundown_items[akad][${index}][${field}]`,value:field==='title'?`Kegiatan ${index}`:'09:00',focus(){state.focus=this;}}));
        const button={hidden:true,closest(selector){return selector==='[data-agenda-row]'?row:this;}};
        const row={fields,button,querySelector(){return fields[0];},remove(){rows.items.splice(rows.items.indexOf(this),1);},get nextElementSibling(){return rows.items[rows.items.indexOf(this)+1];},get previousElementSibling(){return rows.items[rows.items.indexOf(this)-1];}};
        return row;
    };
    const rows={items:[],querySelectorAll(selector){return selector==='[data-agenda-row]'?this.items:selector==='[data-agenda-remove]'?this.items.map(row=>row.button):this.items.flatMap(row=>row.fields);},append(fragment){this.items.push(fragment.row);}};
    rows.items=Array.from({length:total},(_,index)=>makeRow(index));
    const template={content:{cloneNode(){
        const row=makeRow('__INDEX__');
        row.hints=row.fields.map(input=>({id:'invitation-'+input.name+'-hint',attributes:[{name:'id',value:'invitation-'+input.name+'-hint'}],setAttribute(name,value){this[name]=value;}}));
        for(const input of row.fields){input.value='';input.attributes=[{name:'name',value:input.name},{name:'id',value:'invitation-'+input.name},{name:'aria-describedby',value:'invitation-'+input.name+'-hint'}];input.setAttribute=(name,value)=>{input[name]=value;};}
        return {row,querySelectorAll(){return [...row.fields,...row.hints];},querySelector(){return row.fields[0];}};
    }}};
    const events={};
    const form={dispatchEvent(){state.changes++;}};
    const group={querySelector(selector){return {'[data-agenda-rows]':rows,'[data-agenda-add]':add,'[data-agenda-template]':template,'[data-agenda-empty]':empty,'[data-agenda-count]':count}[selector];},closest(){return form;},addEventListener(name,fn){events[name]=fn;}};
    runInNewContext(source,{document:{querySelectorAll(){return [group];}},Event:class Event{}});
    return {rows,empty,count,add,state,addRow(){add.events.click();},remove(index){events.click({target:rows.items[index].button});}};
}

test('adding and removing a schedule row retains other unsaved entries and uses unique field names',()=>{
    const app=mount();
    app.rows.items[1].fields[1].value='Makan bersama keluarga';
    app.remove(0);
    app.addRow();
    assert.equal(app.rows.items[0].fields[1].value,'Makan bersama keluarga');
    assert.equal(app.rows.items[1].fields[0].name,'rundown_items[akad][2][time]');
    assert.equal(app.rows.items[1].fields[1].value,'');
    assert.equal(app.state.changes,2);
    assert.equal(app.state.focus,app.rows.items[1].fields[0]);
});

test('new schedule rows keep unique helper IDs and matching accessible descriptions',()=>{
    const app=mount();app.addRow();app.addRow();
    const added=app.rows.items.slice(-2);
    assert.notEqual(added[0].hints[0].id,added[1].hints[0].id);
    for(const row of added)row.fields.forEach((input,index)=>{
        assert.equal(input['aria-describedby'],row.hints[index].id);
        assert.ok(!input['aria-describedby'].includes('__INDEX__'));
    });
});

test('removing the final activity shows an empty state and permits starting a new agenda',()=>{
    const app=mount(1);
    app.remove(0);
    assert.equal(app.empty.hidden,false);
    assert.equal(app.rows.items.length,0);
    assert.equal(app.state.focus,app.add);
    app.addRow();
    assert.equal(app.empty.hidden,true);
    assert.equal(app.rows.items.length,1);
});

test('the row limit prevents adding a thirteenth activity',()=>{
    const app=mount(12);
    assert.equal(app.add.disabled,true);
    app.addRow();
    assert.equal(app.rows.items.length,12);
    app.remove(5);
    assert.equal(app.add.disabled,false);
    app.addRow();
    assert.equal(app.rows.items.length,12);
    assert.equal(app.add.disabled,true);
});
