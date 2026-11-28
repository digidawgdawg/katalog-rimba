document.querySelectorAll('.content-section-picker').forEach(picker => {
    picker.querySelector('button[type=submit]')?.setAttribute('hidden', '');
    picker.querySelector('select')?.addEventListener('change', () => picker.requestSubmit());
});

const unsavedForms = new Set();
document.querySelectorAll('.admin-workspace').forEach(workspace => {
    const markUnsaved = event => {
        const form = event.target.closest('form[method="POST"]');
        if (form && workspace.contains(form)) {
            unsavedForms.add(form);
            workspace.dataset.unsaved = 'true';
        }
    };
    workspace.addEventListener('input', markUnsaved);
    workspace.addEventListener('change', markUnsaved);
    workspace.addEventListener('submit', event => {
        const form = event.target;
        if (!form.matches('form[method="POST"]')) return;
        const anotherFormChanged = [...unsavedForms].some(changed => changed !== form);
        if (!event.defaultPrevented && anotherFormChanged && !window.confirm('Masih ada perubahan pada formulir lain. Lanjutkan tanpa menyimpannya?')) {
            event.preventDefault();
        }
    }, true);
    workspace.addEventListener('submit', event => {
        if (!event.defaultPrevented && event.target.matches('form[method="POST"]')) {
            unsavedForms.clear();
            workspace.dataset.unsaved = 'false';
        }
    });
});
window.addEventListener('beforeunload', event => {
    if (!unsavedForms.size) return;
    event.preventDefault();
    event.returnValue = '';
});
