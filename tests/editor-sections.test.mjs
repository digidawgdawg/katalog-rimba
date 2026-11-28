import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../public/assets/editor-sections.js',import.meta.url),'utf8');

function mount({hash='',stored='',errors=[],storageDenied=false,returned=''}={}) {
    class Element {
        constructor(tag='div') {this.tag=tag;this.children=[];this.attributes={};this.dataset={};this.events={};this.hidden=false;this.disabled=false;this.textContent='';}
        append(...children) {this.children.push(...children);}
        setAttribute(name,value) {this.attributes[name]=value;}
        removeAttribute(name) {delete this.attributes[name];}
        addEventListener(name,fn) {(this.events[name]??=[]).push(fn);}
        emit(name,event={}) {for(const fn of this.events[name]??[])fn(event);}
        focus() {this.focused=true;}
        scrollIntoView() {}
    }
    const panels=new Map(['template','cover','couple','gallery','story','dresscode','closing','responses'].map(id=>{
        const panel=new Element('details');panel.id=id;panel.open=id==='cover';
        panel.dataset={sectionTitle:id,sectionGroup:['template','responses'].includes(id)?'settings':'content',sectionErrors:String(errors.includes(id))};
        panel.summary=new Element('summary');panel.querySelector=()=>panel.summary;
        panel.field={value:id==='cover'?'Judul yang belum disimpan':'Isi '+id,disabled:false,closest:()=>panel};
        panel.files=id==='gallery'?[{name:'foto-baru.jpg'}]:[];
        return [id,panel];
    }));
    const picker=new Element('select'),links=new Element(),nav=new Element('nav'),save=new Element(),status=new Element(),publishForm=new Element('form'),publishPending=new Element();nav.hidden=true;publishPending.hidden=true;
    status.textContent='Data tersimpan';
    const form=new Element('form');
    form.contains=panel=>!['template','responses'].includes(panel.id);
    form.querySelector=()=>form.uploadError??null;
    const tabs=['settings','preview'].map(value=>{const e=new Element();e.dataset.editorTab=value;return e;});
    const classes=new Set();
    const layout={classList:{remove:value=>classes.delete(value)}};
    const editor=new Element();editor.classList={add:value=>classes.add(value)};editor.dataset.editorReturnSection=returned;
    editor.querySelector=selector=>({'[data-editor-section-nav]':nav,'[data-editor-section-picker]':picker,'[data-editor-section-links]':links,'[data-editor-save]':save,'[data-editor-save-status]':status,'[data-editor-publish-form]':publishForm,'[data-editor-publish-unsaved]':publishPending,'[data-invitation-form]':form,'.editor-layout':layout})[selector]??null;
    editor.querySelectorAll=selector=>selector==='[data-invitation-section]'?[...panels.values()]:tabs;
    const events={};const timers=[];const location={hash,pathname:'/invitations/17/edit'};
    const storage={value:stored,getItem(){if(storageDenied)throw Error('Storage denied');return this.value;},setItem(key,value){if(storageDenied)throw Error('Storage denied');this.value=value;}};
    const window={location,sessionStorage:storage,history:{replaceState(_state,_title,value){location.hash=value;}},addEventListener(name,fn){events[name]=fn;}};
    runInNewContext(source,{document:{querySelector:()=>editor,createElement:tag=>new Element(tag)},window,Map,Set,setTimeout:fn=>timers.push(fn)});
    const navLinks=()=>links.children.flatMap(group=>group.children).filter(child=>child.tag==='a');
    return {panels,picker,nav,save,status,publishForm,publishPending,storage,navLinks,form,classes,location,
        choose(id){picker.value=id;picker.emit('change');},
        requestSection(id){editor.emit('rimba:editor-select',{detail:{id,focus:true}});},
        navigate(value){location.hash=value;events.hashchange?.();},
        invalid(id){form.emit('invalid',{target:panels.get(id).field});},
        endInvalidCycle(){timers.splice(0).forEach(fn=>fn());},
        active(){return [...panels.values()].filter(panel=>!panel.hidden).map(panel=>panel.id);},
    };
}

test('opens one section and highlights its own navigation item',()=>{
    const app=mount();
    assert.equal(app.nav.hidden,false);
    assert.deepEqual(app.active(),['couple']);
    assert.equal(app.panels.get('couple').open,true);
    assert.equal(app.navLinks().length,8);
    assert.equal(app.navLinks().filter(link=>link.attributes['aria-current']==='page').length,1);
    assert.equal(app.navLinks().find(link=>link.attributes['aria-current']==='page').attributes.href,'#couple');
});

test('switching sections preserves all unsaved text and selected upload files',()=>{
    const app=mount();const photos=app.panels.get('gallery').files;
    app.choose('gallery');app.choose('couple');
    assert.deepEqual(app.active(),['couple']);
    assert.equal(app.panels.get('cover').field.value,'Judul yang belum disimpan');
    assert.equal(app.panels.get('gallery').files,photos);
    assert.ok([...app.panels.values()].every(panel=>!panel.field.disabled));
    assert.equal(app.save.hidden,false);
});

test('dashboard section requests select the matching existing form without replacing it',()=>{
    const app=mount();const photos=app.panels.get('gallery').files;
    app.requestSection('gallery');
    assert.deepEqual(app.active(),['gallery']);
    assert.equal(app.panels.get('gallery').files,photos);
    assert.equal(app.navLinks().find(link=>link.attributes['aria-current']==='page').attributes.href,'#gallery');
});

test('the server return section works without storage and field errors still take precedence',()=>{
    const app=mount({returned:'gallery',storageDenied:true});
    assert.deepEqual(app.active(),['gallery']);
    const invalid=mount({returned:'gallery',errors:['couple']});
    assert.deepEqual(invalid.active(),['couple']);
});

test('validation errors take priority over old navigation and the first invalid field stays visible',()=>{
    const app=mount({hash:'#template',stored:'gallery',errors:['couple']});
    assert.deepEqual(app.active(),['couple']);
    app.invalid('cover');app.invalid('couple');
    assert.deepEqual(app.active(),['cover']);
    app.endInvalidCycle();app.invalid('gallery');
    assert.deepEqual(app.active(),['gallery']);
});

test('dashboard links, back navigation and unsupported hashes cannot hide the whole form',()=>{
    const app=mount({hash:'#template'});
    assert.deepEqual(app.active(),['template']);assert.equal(app.panels.get('template').open,true);
    app.navigate('#responses');assert.deepEqual(app.active(),['responses']);
    app.navigate('#%invalid');assert.deepEqual(app.active(),['responses']);
    app.navigate('#outside');assert.deepEqual(app.active(),['responses']);
    app.navigate('#copy');assert.deepEqual(app.active(),['closing']);assert.equal(app.panels.get('closing').open,true);
});

test('remembers the selected section after saving and works when storage is unavailable',()=>{
    const app=mount({stored:'gallery'});assert.deepEqual(app.active(),['gallery']);
    app.choose('story');assert.equal(app.storage.value,'story');
    const blocked=mount({storageDenied:true});blocked.choose('gallery');
    assert.deepEqual(blocked.active(),['gallery']);
});

test('blocked uploads reveal their field section without clearing the selected files',()=>{
    const app=mount();const panel=app.panels.get('gallery');
    app.form.uploadError={closest:()=>panel};
    app.form.emit('submit',{defaultPrevented:true});
    assert.deepEqual(app.active(),['gallery']);
    assert.equal(panel.files[0].name,'foto-baru.jpg');
});

test('save status distinguishes unsaved text, a blocked upload and a real pending submission',()=>{
    const app=mount();assert.equal(app.status.textContent,'Data tersimpan');
    app.form.emit('input');assert.equal(app.status.dataset.state,'unsaved');
    app.choose('gallery');assert.equal(app.status.textContent,'Perubahan belum disimpan');
    app.form.emit('submit',{defaultPrevented:true});assert.equal(app.status.dataset.state,'error');
    app.form.emit('change');assert.equal(app.status.dataset.state,'unsaved');
    app.form.emit('submit',{defaultPrevented:false});assert.equal(app.status.dataset.state,'pending');
});

test('publication asks to save selected photos and changed fields before publishing stored data',()=>{
    const app=mount();assert.equal(app.publishForm.hidden,false);assert.equal(app.publishPending.hidden,true);
    app.form.emit('input');app.navigate('#responses');
    assert.equal(app.publishForm.hidden,true);assert.equal(app.publishPending.hidden,false);
    assert.equal(app.panels.get('gallery').files[0].name,'foto-baru.jpg');
});
