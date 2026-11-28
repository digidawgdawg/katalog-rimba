import {entranceHistoryFor} from '../../../../../_shared/lib/entrance-history.mjs';
// Each page enters once; controls and form fields remain immediately usable.
const groups = [
  ['.jl-cover-photo img, .jl-torn-photo img, .jl-stationery img', 'photograph'],
  ['.jl-hero-copy > :not(.jl-cover-photo)', 'signature'],
  ['.jl-welcome > :not(.jl-posy), .jl-closing > :not(.jl-share-actions):not(.jl-feedback):not(.jl-posy):not(figure)', 'letter'],
  ['.jl-couple > h2, .jl-love-note', 'letter'],
  ['.jl-couple article', 'portrait'],
  ['.jl-event', 'event'],
  ['.jl-location .jl-letter', 'letter'],
  ['.jl-story h2, .jl-story article', 'chapter'],
  ['.jl-album > h2, .jl-album > p', 'letter'],
  ['.jl-photo-grid > button', 'album'],
  ['.jl-dresscode > h2, .jl-attire-heading, .jl-attire-description, .jl-attire-avoid, .jl-gift > h2, .jl-gift > p, .jl-gift-account, .jl-shipping', 'letter'],
  ['.jl-video > h2, .jl-video > video, .jl-rsvp > h2, .jl-rsvp > p', 'cinema'],
  ['.jl-agenda > h2, .jl-agenda li, .jl-inviting', 'chapter'],
  ['.jl-guestinfo > h2, .jl-guestinfo article', 'chapter'],
  ['.jl-posy, .jl-spray, .jl-seal, .jl-cover-botanicals', 'embroidery'],
];

export function observeSectionMotion(pane, { enabled = true } = {}) {
  const view = pane.ownerDocument.defaultView;
  const seen = entranceHistoryFor(pane);
  const media = view.matchMedia('(prefers-reduced-motion: reduce)');
  const targets = [];
  for (const [selector, motion] of groups) {
    pane.querySelectorAll(selector).forEach((node, index) => {
      node.dataset.jardinMotion = motion;
      node.style.setProperty('--jl-stagger', `${Math.min(index % 3, 2) * 160}ms`);
      targets.push(node);
    });
  }
  let observer,keyboard=false;
  const reset = () => {
    observer?.disconnect();
    targets.forEach(node => node.removeAttribute('data-reveal'));
    if (!enabled || media.matches || keyboard || !view.IntersectionObserver) return;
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
  const key=event=>{if(['Tab','ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)){keyboard=true;reset();}};
  pane.ownerDocument.addEventListener('keydown',key);
  media.addEventListener('change', reset);
  return () => {
    observer?.disconnect();
    media.removeEventListener('change', reset);
    pane.ownerDocument.removeEventListener('invitation-open', reset);
    pane.ownerDocument.removeEventListener('keydown',key);
    targets.forEach(node => {
      node.removeAttribute('data-reveal');
      node.removeAttribute('data-jardin-motion');
      node.style.removeProperty('--jl-stagger');
    });
  };
}
