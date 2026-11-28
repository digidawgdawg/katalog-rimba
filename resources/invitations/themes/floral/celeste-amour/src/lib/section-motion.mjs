// Each page enters once; controls and form fields remain immediately usable.
const groups = [
  ['.ca-cover-photo img, .ca-torn-photo img, .ca-chapter-photo img, .ca-stationery img', 'photograph'],
  ['.ca-hero-copy > :not(.ca-cover-photo)', 'signature'],
  ['.ca-welcome-sheet > *, .ca-date-letter, .ca-closing > :not(.ca-share-actions):not(.ca-feedback):not(.ca-garland):not(figure)', 'letter'],
  ['.ca-couple > h2, .ca-couple > blockquote', 'letter'],
  ['.ca-couple article', 'portrait'],
  ['.ca-reception-ticket', 'event'],
  ['.ca-event > h2', 'letter'],
  ['.ca-location .ca-letter', 'letter'],
  ['.ca-story h2, .ca-story article', 'chapter'],
  ['.ca-album > h2, .ca-album > p', 'letter'],
  ['.ca-photo-grid > button', 'album'],
  ['.ca-dresscode > h2, .ca-attire-sheet, .ca-gift > h2, .ca-gift > p, .ca-gift-account, .ca-shipping', 'letter'],
  ['.ca-video > h2, .ca-video > video, .ca-rsvp > h2, .ca-rsvp > p', 'cinema'],
  ['.ca-agenda > h2, .ca-agenda li, .ca-inviting', 'chapter'],
  ['.ca-guestinfo > h2, .ca-guest-guide article', 'chapter'],
  ['.ca-rundown', 'timeline'],
  ['.ca-garland, .ca-cherub', 'embroidery'],
];

export function observeSectionMotion(pane, { enabled = true, seen = new WeakSet() } = {}) {
  const doc = pane.ownerDocument, view = doc.defaultView;
  const media = view.matchMedia('(prefers-reduced-motion: reduce)');
  const targets = [], unique = new Set();
  for (const [selector, motion] of groups) {
    pane.querySelectorAll(selector).forEach((node, index) => {
      if (unique.has(node)) return;
      unique.add(node);
      node.dataset.celesteMotion = motion;
      node.style.setProperty('--ca-stagger', `${Math.min(index % 4, 3) * 80}ms`);
      targets.push(node);
    });
  }
  const stagedHero = new Set(doc.documentElement?.dataset.rimbaOpening === 'closed' ? targets.filter(node => node.closest?.('.ca-hero')) : []);
  const ambient = [...pane.querySelectorAll('[data-celeste-ambient]')], visible = new Set();
  const shell = pane.closest?.('.ca-master');
  let observer, ambientObserver;
  const ambientState = () => {
    const running = enabled && !media.matches && !doc.hidden && doc.documentElement?.dataset.rimbaOpening !== 'closed' && doc.documentElement?.dataset.rimbaAmbient !== 'off' && shell?.dataset.decorations !== 'off' && shell?.dataset.decorationsPaused !== 'true' && !pane.querySelector?.('dialog[open]');
    ambient.forEach(node => { node.dataset.ambientRunning = String(running && visible.has(node)); });
  };
  const clear = () => {observer?.disconnect();targets.forEach(node => node.removeAttribute('data-reveal'));};
  const reset = () => {
    clear();ambientState();
    if (!enabled || media.matches || !view.IntersectionObserver || doc.documentElement?.dataset.rimbaOpening === 'closed') return;
    observer = new view.IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || seen.has(entry.target)) continue;
        seen.add(entry.target);
        entry.target.dataset.reveal = 'shown';
        observer.unobserve(entry.target);
      }
    }, { root: pane, threshold: 0, rootMargin:'0px 0px -24px 0px' });
    const bounds = pane.getBoundingClientRect();
    targets.forEach(node => {
      if(seen.has(node))return;
      const rect=node.getBoundingClientRect();
      if(!stagedHero.has(node)&&rect.top<bounds.bottom-24&&rect.bottom>bounds.top){seen.add(node);return;}
      node.dataset.reveal='pending';observer.observe(node);
    });
  };
  const keyboard=event=>{
    if(!['Tab','ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))return;
    targets.forEach(node=>seen.add(node));clear();
  };
  const focus=event=>targets.filter(node=>node.contains?.(event.target)).forEach(node=>{seen.add(node);node.removeAttribute('data-reveal');observer?.unobserve(node);});
  if(enabled&&view.IntersectionObserver&&ambient.length){
    ambientObserver=new view.IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting)visible.add(entry.target);else visible.delete(entry.target);});ambientState();},{root:pane,threshold:0});
    ambient.forEach(node=>ambientObserver.observe(node));
  }
  const mutations=view.MutationObserver?new view.MutationObserver(ambientState):null;
  if(shell)mutations?.observe(shell,{attributes:true,subtree:true,attributeFilter:['open','data-decorations','data-decorations-paused','data-animation']});
  reset();
  doc.addEventListener('invitation-open', reset);
  doc.addEventListener('rimba-ambient-change', reset);
  doc.addEventListener('visibilitychange',ambientState);
  doc.addEventListener('keydown',keyboard);
  doc.addEventListener('focusin',focus);
  media.addEventListener('change', reset);
  return () => {
    clear();ambientObserver?.disconnect();mutations?.disconnect();
    media.removeEventListener('change', reset);
    doc.removeEventListener('invitation-open', reset);
    doc.removeEventListener('rimba-ambient-change', reset);
    doc.removeEventListener('visibilitychange',ambientState);
    doc.removeEventListener('keydown',keyboard);
    doc.removeEventListener('focusin',focus);
    ambient.forEach(node=>node.removeAttribute('data-ambient-running'));
    targets.forEach(node => {
      node.removeAttribute('data-reveal');
      node.removeAttribute('data-celeste-motion');
      node.style.removeProperty('--ca-stagger');
    });
  };
}
