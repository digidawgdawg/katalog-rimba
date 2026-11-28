import {entranceHistoryFor} from '../../../../../_shared/lib/entrance-history.mjs';
// Animate independent visual leaves; the reader, forms, media and lightbox stay stationary.
const groups = [
  ['.fg-agenda-line', 'draw'],
  ['.fg-cover-photo img, .fg-torn-photo img, .fg-stationery img, .fg-couple article > img', 'photograph'],
  ['.fg-hero-copy > h1', 'signature'],
  ['.fg-letter > h2, .fg-section-inner > h2', 'heading'],
  ['.fg-hero-copy > p, .fg-hero-copy > time, .fg-welcome > p, .fg-welcome > h3, .fg-couple article > h3, .fg-couple article > p, .fg-love-word, .fg-love-note > blockquote', 'letter'],
  ['.fg-event > time, .fg-event > strong, .fg-event > h3, .fg-event > p', 'event'],
  ['.fg-location .fg-letter > h3, .fg-location .fg-letter > p, .fg-story article > time, .fg-story article > h3, .fg-story article > p', 'chapter'],
  ['.fg-album > p, .fg-dress-intro > h3, .fg-dress-intro > p, .fg-dress-avoid > h3, .fg-dress-avoid > p', 'letter'],
  ['.fg-photo-grid > button > img', 'album'],
  ['.fg-fabric', 'fabric'],
  ['.fg-gift > p, .fg-gift-account > h3, .fg-gift-account > strong, .fg-gift-account > p, .fg-shipping > h3, .fg-shipping > strong, .fg-shipping > p', 'letter'],
  ['.fg-video > p, .fg-rsvp > p', 'letter'],
  ['.fg-agenda li > time, .fg-agenda li > p, .fg-inviting > h3, .fg-inviting > p, .fg-guestinfo article > h3, .fg-guestinfo article > p', 'chapter'],
  ['.fg-closing > p:not(.fg-feedback)', 'letter'],
  ['.fg-posy, .fg-sprig, .fg-flourish, .fg-floral-garland', 'embroidery'],
  ['.fg-flower-arrival', 'flower'],
];

export function observeSectionMotion(pane, { enabled = true, rich = false } = {}) {
  const doc=pane.ownerDocument,view=doc.defaultView;
  const media=view.matchMedia?.('(prefers-reduced-motion: reduce)');
  const targets=new Set(),cover=pane.querySelector('.fg-hero');
  for(const [selector,motion] of groups){
    pane.querySelectorAll(selector).forEach(node=>{
      if(targets.has(node)||node.closest('[role="status"],[role="alert"],dialog'))return;
      node.dataset.givreMotion=motion;
      node.style.setProperty('--fg-stagger',String(Math.min(targets.size%4,3)*60)+'ms');
      targets.add(node);
    });
  }
  let observer,viewportObserver,mutation,resize,firstFrame=null,secondFrame=null,disposed=false,playing=false,ready=false,viewportVisible=!rich;
  const seen=entranceHistoryFor(pane);
  const opened=()=>doc.documentElement?.dataset.rimbaOpening!=='closed';
  const active=()=>ready&&!disposed&&enabled&&!media?.matches&&!doc.hidden&&!playing&&viewportVisible&&!pane.querySelector('dialog[open]')&&opened();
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
        const entering=[...targets].filter(node=>!seen.has(node)&&visible(node));
        entering.forEach(node=>{seen.add(node);node.dataset.reveal='shown';observer?.unobserve(node);});
      });
    });
  };
  const sync=()=>{
    if(disposed)return;
    const running=active(),ambient=running&&rich&&doc.documentElement?.dataset.rimbaAmbient!=='off';
    pane.dataset.givreMotionState=running?'running':'paused';
    pane.dataset.givreGarden=ambient&&cover&&visible(cover)?'running':'paused';
    pane.dataset.givrePetals=ambient?'running':'paused';
    if(running)reveal();else cancel();
  };
  const setup=()=>{
    if(disposed)return;
    observer?.disconnect();viewportObserver?.disconnect();cancel();
    viewportVisible=!rich;
    ready=Boolean(enabled&&!media?.matches&&view.IntersectionObserver&&view.MutationObserver&&view.requestAnimationFrame);
    if(!ready){targets.forEach(node=>node.removeAttribute('data-reveal'));sync();return;}
    observer=new view.IntersectionObserver(()=>sync(),{root:pane,threshold:0,rootMargin:'0px 0px -32px 0px'});
    if(rich){
      viewportObserver=new view.IntersectionObserver(entries=>{
        if(disposed)return;
        const entry=entries.find(item=>item.target===pane);
        if(entry){viewportVisible=entry.isIntersecting;sync();}
      },{threshold:0});
      viewportObserver.observe(pane);
    }
    if(rich&&cover)observer.observe(cover);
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
    mutation.observe(doc.documentElement,{attributes:true,attributeFilter:['data-rimba-opening','data-rimba-ambient']});
    mutation.observe(pane,{subtree:true,attributes:true,attributeFilter:['open']});
  }
  if(view.ResizeObserver){resize=new view.ResizeObserver(sync);resize.observe(pane);}
  doc.addEventListener('invitation-open',sync);
  doc.addEventListener('rimba-ambient-change',sync);
  doc.addEventListener('visibilitychange',sync);
  doc.addEventListener('invitation-video-play',start);
  doc.addEventListener('invitation-video-stop',stop);
  pane.addEventListener('focusin',focus);
  media?.addEventListener('change',setup);
  setup();
  return()=>{
    disposed=true;cancel();observer?.disconnect();viewportObserver?.disconnect();mutation?.disconnect();resize?.disconnect();
    media?.removeEventListener('change',setup);
    doc.removeEventListener('invitation-open',sync);
    doc.removeEventListener('rimba-ambient-change',sync);
    doc.removeEventListener('visibilitychange',sync);
    doc.removeEventListener('invitation-video-play',start);
    doc.removeEventListener('invitation-video-stop',stop);
    pane.removeEventListener('focusin',focus);
    targets.forEach(node=>{node.removeAttribute('data-reveal');node.removeAttribute('data-givre-motion');node.style.removeProperty('--fg-stagger');});
    delete pane.dataset.givreMotionState;
    delete pane.dataset.givreGarden;
    delete pane.dataset.givrePetals;
  };
}
