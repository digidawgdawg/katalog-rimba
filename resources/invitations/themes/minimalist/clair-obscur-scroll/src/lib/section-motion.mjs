import {entranceHistoryFor} from '../../../../../_shared/lib/entrance-history.mjs';
/** Theme-local cinematic entrances. Interactive controls and their dialog ancestors stay stationary. */
export function observeClairMotion(shell,{enabled=true}={}){
  const doc=shell.ownerDocument,view=doc.defaultView,pane=shell.querySelector('[data-scroll-reader]');
  if(!pane||!view)return()=>{};
  const media=view.matchMedia?.('(prefers-reduced-motion: reduce)');
  const elements=[...pane.querySelectorAll('[data-co-reveal]')].filter(node=>!node.matches('button,a,input,textarea,select,fieldset,form,dialog,footer')&&!node.closest('[role="status"],[role="alert"],dialog')&&!node.parentElement?.closest('[data-co-reveal]'));
  const seen=entranceHistoryFor(pane);
  let observer,mutation,firstFrame=null,secondFrame=null,disposed=false,playing=false,ready=false;
  const opened=()=>doc.documentElement?.dataset.rimbaOpening!=='closed';
  const active=()=>ready&&!disposed&&enabled&&!media?.matches&&!doc.hidden&&!playing&&!shell.querySelector('dialog[open]')&&opened();
  const visible=node=>{
    const root=pane.getBoundingClientRect(),rect=node.getBoundingClientRect();
    return root.height>0&&rect.width>0&&rect.height>0&&rect.bottom>root.top&&rect.top<root.bottom-48&&rect.right>root.left&&rect.left<root.right;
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
        const entering=elements.filter(node=>!seen.has(node)&&visible(node));
        entering.forEach(node=>{seen.add(node);node.dataset.coState='shown';observer?.unobserve(node);});
      });
    });
  };
  const sync=()=>{
    if(disposed)return;
    shell.dataset.motionState=active()?'running':'paused';
    if(active())reveal();else cancel();
  };
  const setup=()=>{
    if(disposed)return;
    observer?.disconnect();cancel();
    ready=Boolean(enabled&&!media?.matches&&view.IntersectionObserver&&view.MutationObserver&&view.requestAnimationFrame);
    if(!ready){elements.forEach(node=>node.removeAttribute('data-co-state'));sync();return;}
    observer=new view.IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))reveal();},{root:pane,threshold:0,rootMargin:'0px 0px -48px 0px'});
    elements.forEach(node=>{
      if(seen.has(node))node.dataset.coState='instant';
      else{node.dataset.coState='pending';observer.observe(node);}
    });
    sync();
  };
  const focus=event=>{
    if(!ready||!opened()||disposed||event.target===pane)return;
    elements.forEach(node=>{
      if(node===event.target||node.contains(event.target)||event.target.contains?.(node)){seen.add(node);node.dataset.coState='instant';observer?.unobserve(node);}
    });
  };
  const start=()=>{playing=true;sync();},stop=()=>{playing=false;sync();};
  if(view.MutationObserver){
    mutation=new view.MutationObserver(sync);
    mutation.observe(doc.documentElement,{attributes:true,attributeFilter:['data-rimba-opening']});
    mutation.observe(shell,{subtree:true,attributes:true,attributeFilter:['open']});
  }
  doc.addEventListener('invitation-open',sync);
  doc.addEventListener('visibilitychange',sync);
  doc.addEventListener('invitation-video-play',start);
  doc.addEventListener('invitation-video-stop',stop);
  shell.addEventListener('focusin',focus);
  media?.addEventListener('change',setup);
  setup();
  return()=>{
    disposed=true;cancel();observer?.disconnect();mutation?.disconnect();
    doc.removeEventListener('invitation-open',sync);
    doc.removeEventListener('visibilitychange',sync);
    doc.removeEventListener('invitation-video-play',start);
    doc.removeEventListener('invitation-video-stop',stop);
    shell.removeEventListener('focusin',focus);
    media?.removeEventListener('change',setup);
    elements.forEach(node=>node.removeAttribute('data-co-state'));
    delete shell.dataset.motionState;
  };
}
