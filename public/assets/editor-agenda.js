(() => {
    for (const group of document.querySelectorAll('[data-agenda-group]')) {
        const rows = group.querySelector('[data-agenda-rows]');
        const add = group.querySelector('[data-agenda-add]');
        const template = group.querySelector('[data-agenda-template]');
        const empty = group.querySelector('[data-agenda-empty]');
        const count = group.querySelector('[data-agenda-count]');
        const form = group.closest('form');
        let next = Math.max(-1, ...[...rows.querySelectorAll('input[name]')].map(input => Number(input.name.match(/\[(\d+)\]/)?.[1] ?? -1))) + 1;
        const refresh = () => {
            const length = rows.querySelectorAll('[data-agenda-row]').length;
            empty.hidden = length > 0;
            add.disabled = length >= 12;
            count.textContent = `${length} dari maksimal 12 kegiatan`;
            rows.querySelectorAll('[data-agenda-remove]').forEach(button => { button.hidden = false; });
        };
        const changed = () => form.dispatchEvent(new Event('input', { bubbles: true }));
        add.addEventListener('click', () => {
            if (rows.querySelectorAll('[data-agenda-row]').length >= 12) return;
            const fragment = template.content.cloneNode(true);
            for (const node of fragment.querySelectorAll('*')) {
                for (const attribute of [...node.attributes]) {
                    if (attribute.value.includes('__INDEX__')) node.setAttribute(attribute.name, attribute.value.replaceAll('__INDEX__', String(next)));
                }
            }
            next++;
            const focus = fragment.querySelector('input');
            rows.append(fragment);
            refresh();
            focus.focus();
            changed();
        });
        group.addEventListener('click', event => {
            const button = event.target.closest('[data-agenda-remove]');
            if (!button) return;
            const row = button.closest('[data-agenda-row]');
            const focus = row.nextElementSibling?.querySelector('input') ?? row.previousElementSibling?.querySelector('input') ?? add;
            row.remove();
            refresh();
            focus.focus();
            changed();
        });
        add.hidden = false;
        refresh();
    }
})();
