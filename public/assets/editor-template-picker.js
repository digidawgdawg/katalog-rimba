(() => {
    const picker = document.querySelector('.template-picker[data-template-picker]');
    const form = picker?.closest('form'), editor = picker?.closest('[data-invitation-editor]');
    if (!picker || !form || !editor) return;
    const cards = [...picker.querySelectorAll('[data-template-card]')];
    const radios = [...picker.querySelectorAll('[data-template-choice]')];
    const search = picker.querySelector('[data-template-search]'), category = picker.querySelector('[data-template-category]');
    const more = picker.querySelector('[data-template-more]'), apply = picker.querySelector('[data-template-apply]');
    const cancel = picker.querySelector('[data-template-cancel]'), warning = picker.querySelector('[data-template-unsaved]');
    const main = editor.querySelector('[data-invitation-form]');
    const current = picker.dataset.currentId;
    const storageKey = 'rimba-template-choice:' + new URL(form.action).pathname;
    let limit = 12, dirty = editor.dataset.editorUnsaved === 'true';
    const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
    function selection() {
        const input = radios.find(radio => radio.checked), card = input?.closest('[data-template-card]');
        const changed = !!input && input.value !== current;
        picker.querySelector('[data-template-selected-name]').textContent = card?.dataset.name ?? 'Pilih desain baru';
        picker.querySelector('[data-template-selection-help]').textContent = changed ? 'Pilihan belum diterapkan.' : 'Pilih desain lain untuk mengganti template.';
        apply.disabled = !changed;cancel.hidden = !changed;
        try {
            if (changed) sessionStorage.setItem(storageKey, JSON.stringify({current, selected:input.value}));
            else sessionStorage.removeItem(storageKey);
        } catch { /* Selection remains usable without browser storage. */ }
    }
    function filter() {
        const query = normalize(search.value.trim()), selectedCategory = category?.value ?? '';
        const matches = cards.filter(card => normalize(card.dataset.name).includes(query) && (!selectedCategory || card.dataset.category === selectedCategory));
        const visible = new Set(matches.slice(0, limit));
        for (const card of cards) card.hidden = !visible.has(card);
        picker.querySelector('[data-template-count]').textContent = matches.length > limit ? `${limit} dari ${matches.length} desain` : `${matches.length} desain`;
        picker.querySelector('[data-template-empty]').hidden = matches.length > 0 || cards.length === 0;
        more.hidden = matches.length <= limit;
        picker.querySelectorAll('[data-template-reset]').forEach(button => { button.hidden = !query && !selectedCategory; });
    }
    search.addEventListener('input', () => {limit = 12;filter();});
    search.addEventListener('keydown', event => {if (event.key === 'Enter') event.preventDefault();});
    category?.addEventListener('change', () => {limit = 12;filter();});
    more.addEventListener('click', () => {limit += 12;filter();});
    picker.querySelectorAll('[data-template-reset]').forEach(button => button.addEventListener('click', () => {search.value = '';if (category) category.value = '';limit = 12;filter();search.focus();}));
    for (const input of radios) input.addEventListener('change', selection);
    cancel.addEventListener('click', () => {radios.forEach(input => {input.checked = input.value === current;});selection();});
    for (const image of picker.querySelectorAll('[data-template-image]')) {
        const failed = () => {image.hidden = true;image.parentElement.querySelector('[data-template-image-fallback]').hidden = false;};
        image.addEventListener('error', failed, {once:true});
        if (image.complete && image.naturalWidth === 0) failed();
    }
    main?.addEventListener('input', () => {dirty = true;});
    main?.addEventListener('change', () => {dirty = true;});
    form.addEventListener('submit', event => {
        if (dirty) {event.preventDefault();warning.hidden = false;warning.focus();return;}
        if (apply.disabled) {event.preventDefault();return;}
    }, true);
    form.dataset.templateGuarded = 'true';
    try {
        const stored = JSON.parse(sessionStorage.getItem(storageKey));
        if (stored?.current === current && picker.dataset.templateErrors !== 'true') {
            const remembered = radios.find(radio => radio.value === stored.selected);
            if (remembered) radios.forEach(radio => {radio.checked = radio === remembered;});
        }
    } catch { /* A stale or blocked saved choice does not affect the current template. */ }
    picker.querySelector('[data-template-tools]').hidden = false;
    window.addEventListener('pageshow', selection);
    selection();filter();
})();
