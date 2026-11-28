import {entranceHistoryFor} from '../../../../../_shared/lib/entrance-history.mjs';
// Each page enters once; controls and form fields remain immediately usable.
const groups = [
  ['.vl-cover-photo img, .vl-torn-photo img, .vl-stationery img', 'photograph'],
  ['.vl-hero-copy > :not(.vl-cover-photo)', 'signature'],
  ['.vl-welcome > :not(.vl-hydrangea), .vl-closing > :not(.vl-share-actions):not(.vl-feedback):not(.vl-hydrangea):not(figure)', 'letter'],
  ['.vl-couple > h2, .vl-love-note', 'letter'],
  ['.vl-couple article', 'portrait'],
  ['.vl-event', 'event'],
  ['.vl-location .vl-letter', 'letter'],
  ['.vl-story h2, .vl-story article', 'chapter'],
  ['.vl-album > h2, .vl-album > p', 'letter'],
  ['.vl-photo-grid > button', 'album'],
  ['.vl-dresscode > :not(.vl-hydrangea), .vl-gift > h2, .vl-gift > p, .vl-gift-account, .vl-shipping', 'letter'],
  ['.vl-video > h2, .vl-video > video, .vl-rsvp > h2, .vl-rsvp > p', 'cinema'],
  ['.vl-agenda > h2, .vl-agenda li, .vl-inviting', 'chapter'],
  ['.vl-guestinfo > h2, .vl-guestinfo article', 'chapter'],
  ['.vl-hydrangea, .vl-birds, .vl-candles', 'embroidery'],
];

export function observeSectionMotion(pane, { enabled = true } = {}) {
  const view = pane.ownerDocument.defaultView;
  const seen = entranceHistoryFor(pane);
  const media = view.matchMedia('(prefers-reduced-motion: reduce)');
  const targets = [];
  for (const [selector, motion] of groups) {
    pane.querySelectorAll(selector).forEach((node, index) => {
      node.dataset.violetteMotion = motion;
      node.style.setProperty('--vl-stagger', `${Math.min(index % 3, 2) * 160}ms`);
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
      node.removeAttribute('data-violette-motion');
      node.style.removeProperty('--vl-stagger');
    });
  };
}
