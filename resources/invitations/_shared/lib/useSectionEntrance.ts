import {useEffect,type RefObject} from 'react';

const entranceHistory = new WeakMap<HTMLElement, WeakSet<HTMLElement>>();

/** Reveal visual children after opening, leaving the native reader and controls in place. */
export function useSectionEntrance(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string,prefix="lv"){
  useEffect(()=>{
    const node=root.current,pane=node?.querySelector<HTMLElement>('[data-scroll-reader]');
    if(!node||!pane)return;
    const seen=entranceHistory.get(node)??new WeakSet<HTMLElement>();entranceHistory.set(node,seen);
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const stateKey=`${prefix}State`,stateAttribute=`data-${prefix}-state`;
    const elements=[...pane.querySelectorAll<HTMLElement>(`[data-${prefix}-reveal]`)];
    let observer:IntersectionObserver|null=null,videoPlaying=false,disposed=false;
    let firstFrame:number|null=null,secondFrame:number|null=null;

    function active(){
      const opening=document.documentElement.dataset.rimbaOpening;
      return !disposed&&enabled&&!media.matches&&!document.hidden&&!videoPlaying&&!node!.querySelector('dialog[open]')&&opening!=='closed';
    }
    function cancelFrames(){
      if(firstFrame!==null)cancelAnimationFrame(firstFrame);
      if(secondFrame!==null)cancelAnimationFrame(secondFrame);
      firstFrame=null;secondFrame=null;
    }
    function visible(element:HTMLElement){
      const bounds=pane!.getBoundingClientRect(),rect=element.getBoundingClientRect();
      return bounds.height>0&&rect.width>0&&rect.height>0&&rect.top<bounds.bottom-72&&rect.bottom>bounds.top;
    }
    function reveal(){
      if(!active()||firstFrame!==null||secondFrame!==null)return;
      // Paint the pending state before entering, including the first screen after the gate.
      firstFrame=requestAnimationFrame(()=>{
        firstFrame=null;if(!active())return;
        secondFrame=requestAnimationFrame(()=>{
          secondFrame=null;if(!active())return;
          for(const element of elements){
            if(element.dataset[stateKey]==='pending'&&visible(element)){
              element.dataset[stateKey]='shown';observer?.unobserve(element);
              seen.add(element);
            }
          }
        });
      });
    }
    function sync(){
      if(disposed)return;
      node!.dataset.motionState=active()?'running':'paused';
      if(active())reveal();else cancelFrames();
    }
    function setup(){
      observer?.disconnect();cancelFrames();
      elements.forEach(element=>element.removeAttribute(stateAttribute));
      if(!enabled||media.matches||typeof IntersectionObserver==='undefined'){elements.forEach(element=>seen.add(element));sync();return;}
      observer=new IntersectionObserver(entries=>{
        if(entries.some(entry=>entry.isIntersecting))reveal();
      },{root:pane,threshold:0,rootMargin:'0px 0px -72px 0px'});
      for(const element of elements){if(seen.has(element))continue;element.dataset[stateKey]='pending';observer.observe(element);}
      sync();
    }
    const mutation=typeof MutationObserver==='undefined'?null:new MutationObserver(sync);
    mutation?.observe(document.documentElement,{attributes:true,attributeFilter:['data-rimba-opening']});
    mutation?.observe(node,{subtree:true,attributes:true,attributeFilter:['open']});
    const play=()=>{videoPlaying=true;sync();},stop=()=>{videoPlaying=false;sync();};
    document.addEventListener('visibilitychange',sync);
    document.addEventListener('invitation-video-play',play);
    document.addEventListener('invitation-video-stop',stop);
    media.addEventListener('change',setup);setup();
    return()=>{
      disposed=true;cancelFrames();observer?.disconnect();mutation?.disconnect();
      elements.forEach(element=>element.removeAttribute(stateAttribute));
      document.removeEventListener('visibilitychange',sync);
      document.removeEventListener('invitation-video-play',play);
      document.removeEventListener('invitation-video-stop',stop);
      media.removeEventListener('change',setup);delete node.dataset.motionState;
    };
  },[root,enabled,signature,prefix]);
}
