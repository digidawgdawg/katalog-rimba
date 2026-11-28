import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../public/assets/rimba.js', import.meta.url), 'utf8');

function openEditor({group = 'reviews', count = 2, max = 10, min = 0} = {}) {
    const events = new Map();
    const addEvents = new Map();
    const items = {children:[], append(item) { item.parentElement = this; this.children.push(item); }};
    const empty = {hidden:true};
    const add = {hidden:true, disabled:false, focused:false, focus() { this.focused = true; }, addEventListener: (name, callback) => addEvents.set(name, callback)};
    function makeItem(index) {
        const titleKey = group === 'faq' ? 'question' : 'name';
        const attributes = new Map([['name', 'content['+group+']['+index+']['+titleKey+']'], ['id', 'content-'+group+'-'+index+'-'+titleKey], ['aria-describedby', 'content-'+group+'-'+index+'-'+titleKey+'-error']]);
        const labelAttributes = new Map([['for', 'content-'+group+'-'+index+'-'+titleKey]]);
        const element = values => ({getAttribute:key => values.get(key) ?? null, setAttribute:(key,value) => values.set(key,value)});
        const field = {...element(attributes), value:'Tulisan '+index, focused:false, get name() {return attributes.get('name');}, focus() {this.focused = true;}};
        const label = element(labelAttributes);
        const title = {textContent:'Ulasan '+index};
        const summary = {focused:false, focus() {this.focused = true;}};
        const remove = {hidden:true, disabled:false, closest: () => item};
        const item = {
            open:false, field, label, title, removeButton:remove,
            querySelector: selector => selector === '[data-content-remove]' ? remove : selector === '[data-content-item-title]' ? title : selector === 'summary' ? summary : field,
            querySelectorAll: () => [field, label],
            get nextElementSibling() { return items.children[items.children.indexOf(this)+1] ?? null; },
            get previousElementSibling() { return items.children[items.children.indexOf(this)-1] ?? null; },
            remove() { items.children.splice(items.children.indexOf(this),1); },
        };
        field.closest = () => item;
        return item;
    }
    for (let index=0; index<count; index++) { items.append(makeItem(index)); }
    const template = {content:{firstElementChild:{cloneNode: () => makeItem('__INDEX__')}}};
    const editor = {
        dataset:{group,min:String(min),max:String(max),emptyTitle:group === 'faq' ? 'Pertanyaan baru' : 'Ulasan baru'},
        querySelector: selector => ({'[data-content-items]':items,'[data-content-add]':add,'[data-content-template]':template,'[data-content-empty]':empty})[selector],
        addEventListener:(name, callback) => events.set(name, callback),
    };
    runInNewContext(source, {
        document:{querySelector: () => null, querySelectorAll: selector => selector === '[data-content-repeat]' ? [editor] : [], addEventListener: () => {}, documentElement:{dataset:{restoreLanguage:'false'}}},
        window:{matchMedia: () => ({matches:false, addEventListener: () => {}}), addEventListener: () => {}},
    });
    return {
        items, add, empty,
        addItem: () => addEvents.get('click')(),
        removeItem: index => events.get('click')({target:{closest: () => items.children[index].removeButton}, preventDefault: () => {}}),
        typeTitle: (index, value) => { const field=items.children[index].field; field.value=value; events.get('input')({target:field}); },
    };
}

test('adding an item gives it distinct field names and labels and respects the section limit', () => {
    const editor = openEditor({count:1,max:2});
    assert.equal(editor.add.hidden,false);
    editor.addItem();
    assert.equal(editor.items.children.length,2);
    assert.equal(editor.items.children[1].field.getAttribute('name'),'content[reviews][1][name]');
    assert.equal(editor.items.children[1].label.getAttribute('for'),'content-reviews-1-name');
    assert.equal(editor.items.children[1].field.focused,true);
    assert.equal(editor.add.disabled,true);
    editor.addItem();
    assert.equal(editor.items.children.length,2);
});

test('removing a middle item preserves remaining text and renumbers names and error references', () => {
    const editor = openEditor({count:3});
    editor.items.children[2].field.value='Ulasan yang belum disimpan';
    editor.removeItem(1);
    const last = editor.items.children[1];
    assert.equal(last.field.value,'Ulasan yang belum disimpan');
    assert.equal(last.field.getAttribute('name'),'content[reviews][1][name]');
    assert.equal(last.field.getAttribute('aria-describedby'),'content-reviews-1-name-error');
    editor.addItem();
    assert.equal(new Set(editor.items.children.map(item=>item.field.getAttribute('id'))).size,3);
});

test('reviews may be emptied while FAQs always keep at least one question', () => {
    const reviews = openEditor({count:1});
    reviews.removeItem(0);
    assert.equal(reviews.items.children.length,0);
    assert.equal(reviews.empty.hidden,false);
    assert.equal(reviews.add.focused,true);
    const faq = openEditor({group:'faq',count:1,min:1});
    assert.equal(faq.items.children[0].removeButton.disabled,true);
    faq.removeItem(0);
    assert.equal(faq.items.children.length,1);
});

test('item summaries follow edited text without interpreting it as HTML', () => {
    const editor = openEditor();
    editor.typeTitle(0,'<img src=x onerror=alert(1)>');
    assert.equal(editor.items.children[0].title.textContent,'<img src=x onerror=alert(1)>');
    editor.typeTitle(0,'');
    assert.equal(editor.items.children[0].title.textContent,'Ulasan baru');
});
