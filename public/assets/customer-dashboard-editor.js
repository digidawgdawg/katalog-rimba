(() => {
    const editor = document.querySelector('[data-dashboard-editor]');
    const dialog = document.querySelector('[data-dashboard-editor-dialog]');
    if (!editor || !dialog || typeof dialog.showModal !== 'function') return;
    let opener;
    const editUrl = new URL(editor.dataset.dashboardEditUrl, window.location.href);
    const menu = [...document.querySelectorAll('[data-dashboard-menu-for]')].find(element => element.dataset.dashboardMenuFor === editUrl.href);
    const sections = new Set([...editor.querySelectorAll('[data-invitation-section]')].map(section => section.id));
    const sectionFromHash = hash => {
        try { return decodeURIComponent(hash.replace(/^#/, '')); } catch { return ''; }
    };
    const setReturnFields = id => {
        for (const form of editor.querySelectorAll('form')) {
            for (const [name, value] of [['_editor_return', 'dashboard'], ['_editor_section', id]]) {
                let field = form.querySelector(`input[name="${name}"]`);
                if (!field) {field = document.createElement('input'); field.type = 'hidden'; field.name = name; form.append(field);}
                field.value = value;
            }
        }
    };
    const highlight = id => {
        for (const link of menu?.querySelectorAll('.customer-section-tile') || []) {
            const active = sectionFromHash(new URL(link.href, window.location.href).hash) === id;
            if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
            link.setAttribute('aria-haspopup', 'dialog');
            link.setAttribute('aria-controls', dialog.id);
        }
        setReturnFields(id);
    };
    const open = (id, {focus = true, trigger} = {}) => {
        if (!editor.classList.contains('is-sectioned')) return false;
        editor.hidden = false;
        if (trigger) opener = trigger;
        const frame = editor.querySelector('[data-dashboard-preview-src]');
        if (frame && !frame.getAttribute('src')) frame.setAttribute('src', frame.dataset.dashboardPreviewSrc);
        editor.dispatchEvent(new CustomEvent('rimba:editor-select', {detail: {id: sections.has(id) ? id : editor.dataset.activeSection, focus: false}}));
        highlight(editor.dataset.activeSection);
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = 0;
        if (focus) editor.querySelector('[data-dashboard-modal-title]')?.focus({preventScroll:true});
        return true;
    };
    editor.addEventListener('rimba:editor-section-changed', event => highlight(event.detail.id));
    document.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const link = event.target.closest('a[href]');
        if (!link || link.target || link.hasAttribute('download')) return;
        const target = new URL(link.href, window.location.href);
        if (target.origin !== editUrl.origin || target.pathname !== editUrl.pathname || target.search) return;
        if (open(sectionFromHash(target.hash), {trigger: link})) event.preventDefault();
    });
    editor.querySelector('[data-dashboard-editor-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', event => {
        if (event.target !== dialog) return;
        editor.hidden = true;
        (opener || menu?.querySelector('[aria-current=location]'))?.focus({preventScroll: true});
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
    });
    window.addEventListener('hashchange', () => {
        const id = sectionFromHash(window.location.hash);
        if (sections.has(id)) open(id, {focus: false});
    });
    const initial = sectionFromHash(window.location.hash);
    if (editor.dataset.editorErrors === 'true') open(editor.dataset.activeSection);
    else if (sections.has(initial)) open(initial, {focus: false});
    else highlight(editor.dataset.activeSection);
})();
