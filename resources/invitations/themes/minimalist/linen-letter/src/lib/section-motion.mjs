import {entranceHistoryFor} from '../../../../../_shared/lib/entrance-history.mjs';
// Each page enters once; controls and form fields remain immediately usable.
const groups = [
  ['.lv-hero > img, .lv-torn-photo img, .lv-stationery img', 'photograph'],
  ['.lv-hero-copy', 'signature'],
  ['.lv-welcome > *, .lv-closing > :not(.lv-share-actions):not(.lv-feedback)', 'letter'],
  ['.lv-couple > h2, .lv-couple > blockquote', 'letter'],
  ['.lv-couple article', 'portrait'],
  ['.lv-event', 'event'],
  ['.lv-location .lv-letter', 'letter'],
  ['.lv-story h2, .lv-story article', 'chapter'],
  ['.lv-album > h2, .lv-album > p', 'letter'],
  ['.lv-photo-grid > button', 'album'],
  ['.lv-dresscode > *, .lv-gift > h2, .lv-gift > p, .lv-gift-account, .lv-shipping', 'letter'],
  ['.lv-video > h2, .lv-video > video, .lv-rsvp > h2, .lv-rsvp > p', 'cinema'],
  ['.lv-agenda > h2, .lv-agenda li, .lv-inviting', 'chapter'],
];

export function observeSectionMotion(pane, { enabled = true } = {}) {
  const view = pane.ownerDocument.defaultView;
  const seen = entranceHistoryFor(pane);
  const media = view.matchMedia('(prefers-reduced-motion: reduce)');
  const targets = [];
  for (const [selector, motion] of groups) {
    pane.querySelectorAll(selector).forEach((node, index) => {
      node.dataset.linenMotion = motion;
      node.style.setProperty('--lv-stagger', `${Math.min(index % 3, 2) * 120}ms`);
      targets.push(node);
    });
  }
  let observer;
  const reset = () => {
    observer?.disconnect();
    targets.forEach(node => node.removeAttribute('data-reveal'));
    if (!enabled || media.matches || !view.IntersectionObserver) return;
    observer = new view.IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || seen.has(entry.target) || pane.ownerDocument.documentElement?.dataset.rimbaOpening === 'closed') continue;
        seen.add(entry.target);
        entry.target.dataset.reveal = 'shown';
        observer.unobserve(entry.target);
      }
    }, { root: pane, threshold: .08 });
    targets.forEach(node => { if (!seen.has(node)) observer.observe(node); });
  };
  reset();
  // Opening rechecks unseen leaves; completed entrances never replay.
  pane.ownerDocument.addEventListener('invitation-open', reset, { once: true });
  media.addEventListener('change', reset);
  return () => {
    observer?.disconnect();
    media.removeEventListener('change', reset);
    pane.ownerDocument.removeEventListener('invitation-open', reset);
    targets.forEach(node => {
      node.removeAttribute('data-reveal');
      node.removeAttribute('data-linen-motion');
      node.style.removeProperty('--lv-stagger');
    });
  };
}
