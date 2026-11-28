import {entranceHistoryFor} from '../../../../../_shared/lib/entrance-history.mjs';
// Each page enters once; controls and form fields remain immediately usable.
const groups = [
  ['.enr-cover-photo img, .enr-torn-photo img, .enr-stationery img, .enr-outfit img', 'photograph'],
  ['.enr-hero-copy > :not(.enr-cover-photo)', 'signature'],
  ['.enr-welcome > *, .enr-closing > :not(.enr-share-actions):not(.enr-feedback):not(figure)', 'letter'],
  ['.enr-couple > h2, .enr-love-note', 'letter'],
  ['.enr-couple article', 'portrait'],
  ['.enr-event', 'event'],
  ['.enr-location .enr-letter', 'letter'],
  ['.enr-story h2, .enr-story article', 'chapter'],
  ['.enr-album > h2, .enr-album > p', 'letter'],
  ['.enr-photo-grid > button', 'album'],
  ['.enr-dresscode > h2, .enr-dresscode > p, .enr-outfit figcaption, .enr-gift > h2, .enr-gift > p, .enr-gift-account, .enr-shipping', 'letter'],
  ['.enr-video > h2, .enr-video > video, .enr-rsvp > h2, .enr-rsvp > p', 'cinema'],
  ['.enr-agenda > h2, .enr-agenda li, .enr-inviting', 'chapter'],
  ['.enr-guestinfo > h2, .enr-guestinfo article', 'chapter'],
];

export function observeSectionMotion(pane, { enabled = true } = {}) {
  const view = pane.ownerDocument.defaultView;
  const seen = entranceHistoryFor(pane);
  const media = view.matchMedia('(prefers-reduced-motion: reduce)');
  const targets = [];
  for (const [selector, motion] of groups) {
    pane.querySelectorAll(selector).forEach((node, index) => {
      node.dataset.elanMotion = motion;
      node.style.setProperty('--enr-stagger', `${Math.min(index % 3, 2) * 160}ms`);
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
      node.removeAttribute('data-elan-motion');
      node.style.removeProperty('--enr-stagger');
    });
  };
}
