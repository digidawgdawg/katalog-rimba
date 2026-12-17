(() => {
    // On phones, keep only the groups that still need required data open so the card stays short.
    if (!window.matchMedia('(max-width: 700px)').matches) return;
    for (const menu of document.querySelectorAll('[data-customer-section-menu]')) {
        const groups = [...menu.querySelectorAll('[data-dashboard-group]')];
        const attention = groups.filter(group => group.dataset.needsAttention === 'true');
        for (const group of groups) group.open = attention.includes(group);
    }
})();
