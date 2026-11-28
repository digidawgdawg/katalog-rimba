(() => {
    const editor = document.querySelector('[data-invitation-editor]');
    const navigation = editor?.querySelector('[data-editor-section-nav]');
    if (!navigation) return;

    const picker = editor.querySelector('[data-editor-section-picker]');
    const links = editor.querySelector('[data-editor-section-links]');
    const form = editor.querySelector('[data-invitation-form]');
    const saveBar = editor.querySelector('[data-editor-save]');
    let templateOrder = [];
    try { templateOrder = JSON.parse(editor.dataset.sectionOrder || '[]'); } catch { /* Older editors use the fallback order. */ }
    const order = [...new Set(['couple', 'greeting', ...templateOrder, 'event', 'cover', 'hero', 'extras', 'rundown', 'dresscode', 'gift', 'inviting', 'gallery', 'story', 'video', 'closing', 'template', 'style', 'sound', 'publication', 'share', 'rsvp', 'guest-info', 'responses'])];
    const sections = [...editor.querySelectorAll('[data-invitation-section]')]
        .sort((left, right) => {
            const rank = section => order.includes(section.id) ? order.indexOf(section.id) : order.length;
            return rank(left) - rank(right);
        });
    if (!sections.length) return;

    const panels = new Map(sections.map(section => [section.id, section]));
    const formEnd = form.querySelector('[data-upload-feedback]') || saveBar;
    for (const section of sections) if (section.parentElement === form) form.insertBefore(section, formEnd);
    const groupOf = section => ['gallery', 'story', 'video'].includes(section.id) ? 'media'
        : ['template', 'style', 'sound', 'copy', 'closing'].includes(section.id) || (section.id === 'greeting' && panels.has('couple')) ? 'appearance'
        : ['publication', 'share', 'rsvp', 'guest-info', 'responses'].includes(section.id) ? 'guests' : 'data';
    const primary = new Set(['couple', 'event', 'gallery', 'sound', 'style', 'publication', 'responses', 'rsvp', 'guest-info']);
    if (!panels.has('couple')) primary.add('greeting');
    for (const section of sections) section.removeAttribute('name');
    for (const section of sections) section.open = primary.has(section.id) || section.dataset.sectionErrors === 'true';
    const navigationLinks = new Map();
    const storageKey = 'rimba-editor-section:' + window.location.pathname;
    const normalize = id => id === 'reception' && !panels.has('reception') ? 'event' : id === 'copy' && !panels.has('copy') ? (panels.has('greeting') ? 'greeting' : 'closing') : id === 'couple' && !panels.has('couple') && panels.has('greeting') ? 'greeting' : id;
    const linkedSection = () => {
        try { return normalize(decodeURIComponent(window.location.hash.slice(1))); } catch { return ''; }
    };
    const rememberedSection = () => {
        try { return normalize(window.sessionStorage.getItem(storageKey)); } catch { return ''; }
    };
    const activate = (id, { updateLocation = true, focus = false } = {}) => {
        const selected = panels.get(normalize(id));
        if (!selected) return;
        const group = groupOf(selected);
        for (const section of sections) section.hidden = section !== selected;
        selected.open = true;
        for (const [key, link] of navigationLinks) {
            if (key === selected.id) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        }
        picker.value = selected.id;
        editor.dataset.activeSection = selected.id;
        editor.dataset.activeGroup = group;
        const currentTitle = editor.querySelector('[data-editor-current-title]');
        if (currentTitle) currentTitle.textContent = selected.dataset.sectionTitle;
        const modalTitle = editor.querySelector('[data-dashboard-modal-title]');
        if (modalTitle) modalTitle.textContent = selected.dataset.sectionTitle;
        saveBar.hidden = !sections.some(section => !section.hidden && form.contains(section));
        editor.querySelector('.editor-layout').classList.remove('show-preview');
        editor.querySelectorAll('[data-editor-tab]').forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.editorTab === 'settings')));
        try { window.sessionStorage.setItem(storageKey, selected.id); } catch { /* Navigation also works without browser storage. */ }
        if (updateLocation) {
            try { window.history.replaceState(null, '', '#' + selected.id); } catch { /* The selection remains usable without history access. */ }
        }
        if (focus) {
            const heading = modalTitle || selected.querySelector('summary');
            heading.focus({ preventScroll: true });
            heading.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        }
        editor.dispatchEvent?.(new CustomEvent('rimba:editor-section-changed', {detail: {id: selected.id}}));
    };

    for (const [group, label] of [['data', 'Data & acara'], ['media', 'Foto & cerita'], ['appearance', 'Tampilan'], ['guests', 'Tamu']]) {
        const members = sections.filter(section => groupOf(section) === group);
        if (!members.length) continue;
        const groupLinks = document.createElement('div');
        groupLinks.className = 'editor-section-group';
        const caption = document.createElement('p');
        caption.textContent = label;
        groupLinks.append(caption);
        const options = document.createElement('optgroup');
        options.label = label;
        for (const section of members) {
            const title = section.dataset.sectionTitle;
            const link = document.createElement('a');
            link.textContent = title;
            link.setAttribute('href', '#' + section.id);
            link.setAttribute('aria-controls', section.id);
            link.addEventListener('click', event => { event.preventDefault(); activate(section.id, { focus: true }); });
            navigationLinks.set(section.id, link);
            groupLinks.append(link);
            const option = document.createElement('option');
            option.value = section.id;
            option.textContent = title;
            if (section.dataset.sectionErrors === 'true') {
                link.dataset.hasErrors = 'true';
                option.textContent += ' — Periksa';
            }
            options.append(option);
        }
        links.append(groupLinks);
        picker.append(options);
    }
    for (const section of sections) {
        const summary = section.querySelector('summary');
        const modal = editor.querySelector('[data-dashboard-modal-title]');
        summary.tabIndex = modal ? -1 : 0;
        if (modal) summary.addEventListener('click', event => {event.preventDefault();section.open = true;});
    }
    picker.addEventListener('change', () => activate(picker.value));
    editor.addEventListener('rimba:editor-select', event => {
        if (typeof event.detail?.id === 'string') activate(event.detail.id, {focus: event.detail.focus === true});
    });
    editor.addEventListener('click', event => {
        const restore = event.target.closest('[data-restore-copy]');
        if (restore) {
            const field = document.getElementById(restore.dataset.restoreCopy);
            if (field) { field.value = ''; field.dispatchEvent(new Event('input', {bubbles: true})); field.focus(); }
            return;
        }
        const anchor = event.target.closest('a[href^="#"]');
        if (!anchor) return;
        let id;
        try { id = decodeURIComponent(anchor.getAttribute('href').slice(1)); } catch { return; }
        if (panels.has(normalize(id))) { event.preventDefault(); activate(id, {focus: true}); }
    });
    window.addEventListener('hashchange', () => activate(linkedSection(), { updateLocation: false }));
    window.addEventListener('popstate', () => activate(linkedSection(), { updateLocation: false }));

    let firstInvalid;
    form.addEventListener('invalid', event => {
        if (firstInvalid) return;
        firstInvalid = event.target;
        activate(firstInvalid.closest('[data-invitation-section]')?.id);
        for (let details = firstInvalid.closest('details'); details; details = details.parentElement?.closest('details')) {
            details.open = true;
        }
        setTimeout(() => { firstInvalid = null; }, 0);
    }, true);
    form.addEventListener('submit', event => {
        if (!event.defaultPrevented) return;
        const uploadError = form.querySelector('[data-upload-field-error]:not([hidden])');
        if (uploadError) activate(uploadError.closest('[data-invitation-section]')?.id);
    }, true);

    const errorSection = sections.find(section => section.dataset.sectionErrors === 'true');
    const initial = errorSection?.id || (panels.has(editor.dataset.editorReturnSection) ? editor.dataset.editorReturnSection : '') || (panels.has(linkedSection()) ? linkedSection() : '')
        || (panels.has(rememberedSection()) ? rememberedSection() : '') || (panels.has('couple') ? 'couple' : panels.has('greeting') ? 'greeting' : sections[0].id);
    editor.classList.add('is-sectioned');
    activate(initial, { updateLocation: false, focus: !!errorSection || panels.has(linkedSection()) || panels.has(rememberedSection()) });
    navigation.hidden = false;

    const saveStatus = editor.querySelector('[data-editor-save-status]');
    if (saveStatus) {
        const publishForm = editor.querySelector('[data-editor-publish-form]');
        const publishUnsaved = editor.querySelector('[data-editor-publish-unsaved]');
        const markUnsaved = () => {
            const shareUnsaved = editor.querySelector('[data-editor-share-unsaved]');
            if (shareUnsaved) shareUnsaved.hidden = false;
            if (publishForm) publishForm.hidden = true;
            if (publishUnsaved) publishUnsaved.hidden = false;
            if (saveStatus.dataset.state === 'unsaved') return;
            saveStatus.textContent = 'Perubahan belum disimpan'; saveStatus.dataset.state = 'unsaved';
        };
        form.addEventListener('input', markUnsaved);
        form.addEventListener('change', markUnsaved);
        editor.addEventListener('submit', event => {
            if (event.target.hasAttribute('data-guest-action') && saveStatus.dataset.state === 'unsaved') {
                event.preventDefault();
                const notice = editor.querySelector('[data-editor-share-unsaved]');
                if (notice) notice.scrollIntoView({block: 'nearest'});
            }
        }, true);
        if (editor.dataset.editorUnsaved === 'true' || editor.dataset.editorErrors === 'true') markUnsaved();
        form.addEventListener('submit', event => {
            saveStatus.textContent = event.defaultPrevented ? 'Periksa isian sebelum menyimpan' : 'Sedang menyimpan…';
            saveStatus.dataset.state = event.defaultPrevented ? 'error' : 'pending';
        });
    }
})();
