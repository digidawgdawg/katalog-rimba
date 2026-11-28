(() => {
    const fieldStates = new WeakMap();
    const setVisible = (container, visible) => {
        container.hidden = !visible;
        container.inert = !visible;
        for (const input of container.querySelectorAll('input, select, textarea')) {
            if (!fieldStates.has(input)) fieldStates.set(input, {required: input.required, readOnly: input.readOnly, hiddenBy: new Set()});
            const state = fieldStates.get(input);
            if (visible) state.hiddenBy.delete(container);
            else state.hiddenBy.add(container);
            const hidden = state.hiddenBy.size > 0;
            input.required = hidden ? false : state.required;
            if (typeof state.readOnly === 'boolean') input.readOnly = hidden ? true : state.readOnly;
        }
    };
    document.querySelectorAll('[data-section-visibility-controls]').forEach(controls => {
        const section = controls.closest('[data-invitation-section]');
        const fields = section?.querySelector('[data-section-fields]');
        if (!fields) return;
        const toggles = [...controls.querySelectorAll('[data-section-toggle]')];
        const note = section.querySelector('[data-section-disabled-note]');
        const groups = [...section.querySelectorAll('[data-section-control-fields]')];
        const sync = () => {
            const enabled = toggles.some(toggle => toggle.checked);
            setVisible(fields, enabled);
            if (note) note.hidden = enabled;
            for (const group of groups) {
                const toggle = toggles.find(input => input.dataset.sectionToggle === group.dataset.sectionControlFields);
                if (!toggle) continue;
                setVisible(group, toggle.checked);
            }
        };
        toggles.forEach(toggle => toggle.addEventListener('change', sync));
        sync();
    });

    document.querySelectorAll('[data-dresscode-colors]').forEach(palette => {
        const count = palette.querySelector('[data-dresscode-color-count]');
        const empty = palette.querySelector('[data-dresscode-empty]');
        const rows = [...palette.querySelectorAll('[data-dresscode-color-row]')];
        if (!count || !empty) return;
        const sync = () => {
            const selected = Math.max(0, Math.min(rows.length, Number.parseInt(count.value, 10) || 0));
            rows.forEach((row, index) => {
                row.hidden = index >= selected;
                row.disabled = index >= selected;
            });
            empty.disabled = selected > 0;
        };
        count.addEventListener('change', sync);
        sync();
    });

    document.querySelectorAll('[data-dresscode-avoid]').forEach(control => {
        const toggle = control.querySelector('[data-dresscode-avoid-toggle]');
        const fields = control.querySelector('[data-dresscode-avoid-fields]');
        if (!toggle || !fields) return;
        const sync = () => {
            setVisible(fields, toggle.checked);
        };
        toggle.addEventListener('change', sync);
        sync();
    });
})();
