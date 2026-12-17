export function createAdminPoller({request, receive, onError = () => {}, visible = () => true, setTimer = setTimeout, clearTimer = clearTimeout}) {
    let started = false, stopped = false, paused = false, busy = false, revision = 0, failures = 0;
    let pending, controller;
    async function run() {
        if (!started || stopped || paused || busy || !visible()) return;
        busy = true;
        const currentRevision = revision, current = new AbortController();
        controller = current;
        const deadline = setTimer(() => current.abort(), 10000);
        try {
            const data = await request(current.signal);
            if (currentRevision !== revision || stopped || paused || !visible()) return;
            if (current.signal.aborted) throw new Error('Pembaruan melewati batas waktu.');
            receive(data);
            failures = 0;
        } catch (error) {
            if (currentRevision !== revision || stopped || paused || !visible()) return;
            failures++;
            if ([401, 403, 419].includes(error.status)) stopped = true;
            onError(error);
        } finally {
            clearTimer(deadline);
            busy = false;
            if (controller === current) controller = null;
            if (!stopped && !paused && visible()) {
                if (currentRevision !== revision) void run();
                else pending = setTimer(run, Math.min(30000, 5000 * 2 ** Math.min(failures, 3)));
            }
        }
    }
    return {
        start() { if (!started) { started = true; void run(); } },
        pause() { paused = true; revision++; clearTimer(pending); controller?.abort(); },
        resume() { if (!stopped) { started = true; paused = false; clearTimer(pending); void run(); } },
        stop() { stopped = true; paused = true; revision++; clearTimer(pending); controller?.abort(); },
    };
}

export function canRefreshAdminFragment(target, workspace, activeElement) {
    return Boolean(target) && workspace?.dataset.unsaved !== 'true'
        && !target.contains(activeElement) && !target.querySelector('details[open]');
}

function mountAdminNotifications(inbox) {
    const toggle = inbox.querySelector('[data-inbox-toggle]'), badge = inbox.querySelector('[data-inbox-count]');
    const list = inbox.querySelector('[data-inbox-list]'), status = inbox.querySelector('[data-inbox-status]');
    const login = inbox.querySelector('[data-inbox-login]');
    const actionDot = inbox.querySelector('[data-inbox-action-dot]'), followUps = inbox.querySelector('[data-inbox-follow-ups]');
    const toast = document.querySelector('[data-admin-order-toast]');
    const workspace = document.querySelector('.admin-workspace');
    const section = document.querySelector('[data-admin-feed-section]')?.dataset.adminFeedSection;
    const seen = new Set([...list.querySelectorAll('[data-notification-id]')].map(item => item.dataset.notificationId));
    const parser = new DOMParser();
    let inboxVersion, toastTimer;
    const delayToast = () => {
        clearTimeout(toastTimer);
        if (!toast.matches(':hover') && !toast.contains(document.activeElement)) toastTimer = setTimeout(() => { toast.hidden = true; }, 5000);
    };
    const openInbox = () => { inbox.open = true; toggle.focus(); toast.hidden = true; clearTimeout(toastTimer); };
    function showToast(items) {
        if (toast.contains(document.activeElement)) return;
        // Work that waits on an admin leads the toast and stays until it is opened; plain activity fades away.
        const urgent = items.filter(item => item.priority === 'action' && item.follow_up === 'pending');
        const shown = urgent.length ? urgent : items;
        const button = document.createElement('button');
        button.type = 'button';
        const title = document.createElement('strong'), copy = document.createElement('span'), action = document.createElement('small');
        title.textContent = shown.length === 1
            ? [urgent.length ? 'Perlu tindakan' : shown[0].label, shown[0].title].filter(Boolean).join(' · ')
            : urgent.length ? `${shown.length} hal perlu tindakan` : `${shown.length} aktivitas baru`;
        copy.textContent = shown.length === 1 ? shown[0].description : [...new Set(shown.map(item => item.title))].slice(0, 3).join(' · ');
        action.textContent = urgent.length === 1 ? shown[0].action : 'Lihat notifikasi';
        button.append(title, copy, action);
        button.addEventListener('click', openInbox);
        toast.replaceChildren(button);
        toast.dataset.priority = urgent.length ? 'action' : 'info';
        toast.hidden = false;
        clearTimeout(toastTimer);
        if (!urgent.length) delayToast();
    }
    function updateNavFollowUps(queues) {
        document.querySelectorAll('[data-nav-follow-up]').forEach(badge => {
            const count = queues.find(queue => queue.key === badge.dataset.navFollowUp)?.count ?? 0;
            const label = badge.querySelector('[data-nav-follow-up-count]');
            if (label) label.textContent = count.toLocaleString('id-ID');
            badge.hidden = !count;
        });
    }
    function updateFragment(html) {
        if (!html || !section) return;
        const target = document.querySelector(`[data-admin-live="${section}"]`);
        if (!canRefreshAdminFragment(target, workspace, document.activeElement)) return;
        const next = parser.parseFromString(html, 'text/html').querySelector(`[data-admin-live="${section}"]`);
        if (next && target.innerHTML !== next.innerHTML) {
            target.replaceChildren(...next.childNodes);
            target.dispatchEvent(new CustomEvent('rimba-admin-fragment-updated', {bubbles: true}));
        }
    }
    const poller = createAdminPoller({
        visible: () => !document.hidden && navigator.onLine !== false,
        async request(signal) {
            const url = new URL(inbox.dataset.feedUrl, location.origin);
            if (section) {
                url.searchParams.set('section', section);
                for (const key of ['q', 'publication', 'payment', 'page']) {
                    const value = new URL(location.href).searchParams.get(key);
                    if (value !== null) url.searchParams.set(key, value);
                }
            }
            const response = await fetch(url, {signal, credentials: 'same-origin', cache: 'no-store', redirect: 'error', headers: {Accept: 'application/json'}});
            if (!response.ok) throw Object.assign(new Error('Pembaruan belum tersedia.'), {status: response.status});
            return response.json();
        },
        receive(data) {
            const unread = data.unread_count;
            badge.textContent = unread > 99 ? '99+' : String(unread);
            badge.hidden = !unread;
            const pending = data.action_count ?? 0;
            toggle.setAttribute('aria-label', ['Notifikasi', unread && `${unread} belum dibaca`, pending && `${pending} perlu tindakan`].filter(Boolean).join(', '));
            if (actionDot) actionDot.hidden = !pending;
            updateNavFollowUps(data.follow_ups ?? []);
            if (followUps && data.follow_ups_html !== undefined && followUps.innerHTML.trim() !== data.follow_ups_html.trim() && !followUps.contains(document.activeElement)) {
                followUps.replaceChildren(...parser.parseFromString(data.follow_ups_html, 'text/html').body.childNodes);
            }
            const incoming = data.items.filter(item => !seen.has(item.id));
            data.items.forEach(item => seen.add(item.id));
            while (seen.size > 500) seen.delete(seen.values().next().value);
            const version = JSON.stringify(data.items.map(item => [item.id, item.read_at]));
            if (version !== inboxVersion && !list.contains(document.activeElement)) {
                const next = parser.parseFromString(data.inbox_html, 'text/html').body;
                list.replaceChildren(...next.childNodes);
                inboxVersion = version;
            }
            status.textContent = 'Terhubung. Diperbarui otomatis.';
            login.hidden = true;
            updateFragment(data.fragment_html);
            if (incoming.length) showToast(incoming);
        },
        onError(error) {
            login.hidden = ![401, 403, 419].includes(error.status);
            status.textContent = [401, 403, 419].includes(error.status)
                ? 'Sesi berakhir. Masuk kembali untuk menerima pembaruan.'
                : 'Koneksi terputus. Sistem akan mencoba kembali otomatis.';
        },
    });
    document.addEventListener('visibilitychange', () => document.hidden ? poller.pause() : poller.resume());
    window.addEventListener('offline', () => { poller.pause(); status.textContent = 'Sedang offline. Riwayat terakhir tetap ditampilkan.'; });
    window.addEventListener('online', () => poller.resume());
    window.addEventListener('pagehide', () => { poller.pause(); clearTimeout(toastTimer); });
    window.addEventListener('pageshow', event => { if (event.persisted) poller.resume(); });
    document.addEventListener('pointerdown', event => { if (!inbox.contains(event.target) && !toast.contains(event.target)) inbox.open = false; });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && inbox.open) { inbox.open = false; toggle.focus(); }
    });
    toast.addEventListener('pointerenter', () => clearTimeout(toastTimer));
    const fadeInfoToast = () => { if (toast.dataset.priority !== 'action') delayToast(); };
    toast.addEventListener('pointerleave', fadeInfoToast);
    toast.addEventListener('focusin', () => clearTimeout(toastTimer));
    toast.addEventListener('focusout', fadeInfoToast);
    poller.start();
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-admin-inbox]').forEach(mountAdminNotifications);
