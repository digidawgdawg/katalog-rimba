import {entranceHistoryFor} from '../../../../../_shared/lib/entrance-history.mjs';
// Animate independent visual leaves; the reader, forms, media and lightbox stay stationary.
const groups = [
  ['.st-cover-photo img, .st-torn-photo img, .st-stationery img, .st-couple article > img', 'photograph'],
  ['.st-hero-copy > h1', 'signature'],
  ['.st-letter > h2, .st-section-inner > h2', 'heading'],
  ['.st-hero-copy > p, .st-hero-copy > time, .st-welcome > p, .st-welcome > h3, .st-couple > blockquote, .st-couple article > h3, .st-couple article > p', 'letter'],
  ['.st-event > time, .st-event > strong, .st-event > h3, .st-event > p', 'event'],
  ['.st-location .st-letter > h3, .st-location .st-letter > p, .st-story article > time, .st-story article > h3, .st-story article > p', 'chapter'],
  ['.st-album > p, .st-dress-intro > h3, .st-dress-intro > p, .st-dress-avoid > h3, .st-dress-avoid > p', 'letter'],
  ['.st-photo-grid > button > img', 'album'],
  ['.st-fabric', 'fabric'],
  ['.st-gift > p, .st-gift-account > h3, .st-gift-account > strong, .st-gift-account > p, .st-shipping > h3, .st-shipping > strong, .st-shipping > p', 'letter'],
  ['.st-video > p, .st-rsvp > p', 'letter'],
  ['.st-agenda li > time, .st-agenda li > p, .st-inviting > h3, .st-inviting > p, .st-guestinfo article > h3, .st-guestinfo article > p', 'chapter'],
  ['.st-closing > h2, .st-closing > p:not(.st-feedback)', 'letter'],
  ['.st-damask, .st-flourish, .st-ornament-cutout', 'embroidery'],
];

export function observeSectionMotion(pane, { enabled = true } = {}) {
  const doc=pane.ownerDocument,view=doc.defaultView;
  const media=view.matchMedia?.('(prefers-reduced-motion: reduce)');
  const targets=new Set();
  for(const [selector,motion] of groups){
    pane.querySelectorAll(selector).forEach(node=>{
      if(targets.has(node)||node.closest('[role="status"],[role="alert"],dialog'))return;
      node.dataset.siennaMotion=motion;
      node.style.setProperty('--st-stagger',String(Math.min(targets.size%4,3)*60)+'ms');
      targets.add(node);
    });
  }
  let observer,mutation,resize,firstFrame=null,secondFrame=null,disposed=false,playing=false,ready=false;
  const seen=entranceHistoryFor(pane);
  const opened=()=>doc.documentElement?.dataset.rimbaOpening!=='closed';
  const active=()=>ready&&!disposed&&enabled&&!media?.matches&&!doc.hidden&&!playing&&!pane.querySelector('dialog[open]')&&opened();
  const visible=node=>{
    const root=pane.getBoundingClientRect(),box=node.getBoundingClientRect();
    return root.height>0&&box.width>0&&box.height>0&&box.bottom>root.top&&box.top<root.bottom-32&&box.right>root.left&&box.left<root.right;
  };
  const cancel=()=>{
    if(firstFrame!==null)view.cancelAnimationFrame(firstFrame);
    if(secondFrame!==null)view.cancelAnimationFrame(secondFrame);
    firstFrame=null;secondFrame=null;
  };
  const reveal=()=>{
    if(!active()||firstFrame!==null||secondFrame!==null)return;
    firstFrame=view.requestAnimationFrame(()=>{
      firstFrame=null;if(!active())return;
      secondFrame=view.requestAnimationFrame(()=>{
        secondFrame=null;if(!active())return;
        targets.forEach(node=>{
          if(!seen.has(node)&&visible(node)){seen.add(node);node.dataset.reveal='shown';observer?.unobserve(node);}
        });
      });
    });
  };
  const sync=()=>{
    if(disposed)return;
    pane.dataset.siennaMotionState=active()?'running':'paused';
    if(active())reveal();else cancel();
  };
  const setup=()=>{
    if(disposed)return;
    observer?.disconnect();cancel();
    ready=Boolean(enabled&&!media?.matches&&view.IntersectionObserver&&view.MutationObserver&&view.requestAnimationFrame);
    if(!ready){targets.forEach(node=>node.removeAttribute('data-reveal'));sync();return;}
    observer=new view.IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))reveal();},{root:pane,threshold:0,rootMargin:'0px 0px -32px 0px'});
    targets.forEach(node=>{
      if(seen.has(node))node.dataset.reveal='instant';
      else{node.dataset.reveal='pending';observer.observe(node);}
    });
    sync();
  };
  const focus=event=>{
    if(!ready||!opened()||disposed)return;
    const focused=event.target;
    if(focused===pane)return;
    targets.forEach(node=>{
      if(node===focused||node.contains(focused)||focused.contains?.(node)){
        seen.add(node);node.dataset.reveal='instant';observer?.unobserve(node);
      }
    });
  };
  const start=()=>{playing=true;sync();},stop=()=>{playing=false;sync();};
  if(view.MutationObserver){
    mutation=new view.MutationObserver(sync);
    mutation.observe(doc.documentElement,{attributes:true,attributeFilter:['data-rimba-opening']});
    mutation.observe(pane,{subtree:true,attributes:true,attributeFilter:['open']});
  }
  if(view.ResizeObserver){resize=new view.ResizeObserver(sync);resize.observe(pane);}
  doc.addEventListener('invitation-open',sync);
  doc.addEventListener('visibilitychange',sync);
  doc.addEventListener('invitation-video-play',start);
  doc.addEventListener('invitation-video-stop',stop);
  pane.addEventListener('focusin',focus);
  media?.addEventListener('change',setup);
  setup();
  return()=>{
    disposed=true;cancel();observer?.disconnect();mutation?.disconnect();resize?.disconnect();
    media?.removeEventListener('change',setup);
    doc.removeEventListener('invitation-open',sync);
    doc.removeEventListener('visibilitychange',sync);
    doc.removeEventListener('invitation-video-play',start);
    doc.removeEventListener('invitation-video-stop',stop);
    pane.removeEventListener('focusin',focus);
    targets.forEach(node=>{node.removeAttribute('data-reveal');node.removeAttribute('data-sienna-motion');node.style.removeProperty('--st-stagger');});
    delete pane.dataset.siennaMotionState;
  };
}
