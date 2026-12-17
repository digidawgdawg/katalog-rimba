document.querySelectorAll('.content-section-picker').forEach(picker => {
    picker.querySelector('button[type=submit]')?.setAttribute('hidden', '');
    picker.querySelector('select')?.addEventListener('change', () => picker.requestSubmit());
});

let themeFilterTimer;
let activeThemeRequest;

function themeLibraryUrl(form) {
    const url = new URL(form.action, window.location.href);

    for (const [name, value] of new FormData(form)) {
        const normalizedValue = String(value).trim();

        if (normalizedValue) {
            url.searchParams.set(name, normalizedValue);
        } else {
            url.searchParams.delete(name);
        }
    }

    url.searchParams.delete('page');

    return url;
}

function syncThemeFilters(form, url) {
    for (const name of ['q', 'category', 'visibility']) {
        const control = form.elements.namedItem(name);

        if (control) {
            control.value = url.searchParams.get(name) ?? '';
        }
    }
}

async function refreshThemeResults(url, historyMode = 'push') {
    const library = document.querySelector('[data-theme-library]');
    const currentResults = library?.querySelector('[data-theme-results]');
    const status = library?.querySelector('[data-theme-filter-status]');

    if (!library || !currentResults || !status) {
        window.location.assign(url.href);

        return;
    }

    activeThemeRequest?.abort();

    const controller = new AbortController();
    activeThemeRequest = controller;
    library.setAttribute('aria-busy', 'true');
    status.textContent = 'Memperbarui daftar desain…';

    try {
        const response = await fetch(url, {
            signal: controller.signal,
            credentials: 'same-origin',
            cache: 'no-store',
            headers: {
                Accept: 'text/html',
                'X-Requested-With': 'XMLHttpRequest',
            },
        });

        if (!response.ok || new URL(response.url).pathname !== url.pathname) {
            throw new Error('Daftar desain tidak dapat diperbarui.');
        }

        const documentResponse = new DOMParser().parseFromString(await response.text(), 'text/html');
        const nextResults = documentResponse.querySelector('[data-theme-library] [data-theme-results]');
        const resultCount = nextResults?.querySelector('.theme-library-summary > p')?.textContent.trim();

        if (!nextResults) {
            throw new Error('Respons daftar desain tidak valid.');
        }

        currentResults.replaceWith(nextResults);

        if (historyMode === 'push') {
            window.history.pushState({}, '', url);
        } else if (historyMode === 'replace') {
            window.history.replaceState({}, '', url);
        }

        status.textContent = resultCount ? `Daftar diperbarui: ${resultCount}.` : 'Daftar desain diperbarui.';
    } catch (error) {
        if (error.name === 'AbortError') {
            return;
        }

        status.textContent = 'Filter gagal diperbarui. Memuat ulang halaman…';
        window.location.assign(url.href);
    } finally {
        if (activeThemeRequest === controller) {
            library.removeAttribute('aria-busy');
            activeThemeRequest = undefined;
        }
    }
}

document.addEventListener('submit', event => {
    const form = event.target.closest('[data-theme-filter-form]');

    if (!form) {
        return;
    }

    event.preventDefault();
    window.clearTimeout(themeFilterTimer);
    refreshThemeResults(themeLibraryUrl(form));
});

document.addEventListener('change', event => {
    const form = event.target.closest('[data-theme-filter-form]');

    if (!form || !event.target.matches('select')) {
        return;
    }

    window.clearTimeout(themeFilterTimer);
    refreshThemeResults(themeLibraryUrl(form));
});

document.addEventListener('input', event => {
    const form = event.target.closest('[data-theme-filter-form]');

    if (!form || event.target.name !== 'q') {
        return;
    }

    window.clearTimeout(themeFilterTimer);
    themeFilterTimer = window.setTimeout(() => {
        refreshThemeResults(themeLibraryUrl(form), 'replace');
    }, 250);
});

document.addEventListener('click', event => {
    const link = event.target.closest('[data-theme-results] .admin-pagination a, .theme-library-summary a');

    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
    }

    const form = document.querySelector('[data-theme-filter-form]');
    const url = new URL(link.href, window.location.href);

    if (!form || url.origin !== window.location.origin || url.pathname !== new URL(form.action, window.location.href).pathname) {
        return;
    }

    event.preventDefault();
    window.clearTimeout(themeFilterTimer);
    syncThemeFilters(form, url);
    refreshThemeResults(url);
});

window.addEventListener('popstate', () => {
    const form = document.querySelector('[data-theme-filter-form]');

    if (!form || window.location.pathname !== new URL(form.action, window.location.href).pathname) {
        return;
    }

    syncThemeFilters(form, new URL(window.location.href));
    refreshThemeResults(new URL(window.location.href), 'none');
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
