import {useEffect,type RefObject} from 'react';

/** Delay steps of the storybook reveal: copy first, then the painted ornaments that frame it. */
const seen=new WeakSet<HTMLElement>();

export const REVEAL={step:160,firstCap:480,lead:80,leadCap:480,gap:220,secondCap:800} as const;

/**
 * Delay for each element of one card, in the order the card should bloom. `ornaments-first` cards
 * (quote stage, gallery, love story) let the scenery settle before the words arrive.
 */
export function revealDelays(roles:('content'|'ornament')[],ornamentsFirst=false):number[]{
  const first=ornamentsFirst?'ornament':'content',count=roles.filter(role=>role===first).length;
  let firstIndex=0,secondIndex=0;
  const second=Math.min(REVEAL.lead*count,REVEAL.leadCap)+REVEAL.gap;
  return roles.map(role=>role===first?Math.min(REVEAL.step*firstIndex++,REVEAL.firstCap):second+Math.min(REVEAL.step*secondIndex++,REVEAL.secondCap));
}

/**
 * Each card (`data-sv-group`, else its section) opens as one when its top crosses 88% of the reader.
 * Its `data-sv-reveal` elements go from pending to shown with delays from `revealDelays`, or the
 * explicit `data-sv-at` the cover uses for its staged entrance. Nothing is hidden before the
 * invitation opens with motion allowed. Ambient loops only play while their section is near the screen.
 */
export function useStoryMotion(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string,ambient=false){
  useEffect(()=>{
    const shell=root.current,pane=shell?.querySelector<HTMLElement>('[data-scroll-reader]');
    if(!shell||!pane)return;
    const media=matchMedia('(prefers-reduced-motion: reduce)'),owner='[data-sv-group],[data-slide-id]';
    const items=[...pane.querySelectorAll<HTMLElement>('[data-sv-reveal]')];
    const groups=new Map<HTMLElement,HTMLElement[]>();
    for(const item of items){const group=item.parentElement?.closest<HTMLElement>(owner);if(group)groups.set(group,[...(groups.get(group)??[]),item]);}
    let observer:IntersectionObserver|null=null,disposed=false;
    const opened=()=>document.documentElement.dataset.rimbaOpening!=='closed';
    const reveal=(group:HTMLElement)=>{for(const item of groups.get(group)??[])if(item.dataset.svState==='pending'){item.dataset.svState='shown';seen.add(item);}observer?.unobserve(group);};
    const crossed=(group:HTMLElement)=>{const bounds=pane.getBoundingClientRect(),rect=group.getBoundingClientRect();return rect.top<bounds.top+bounds.height*.88&&rect.bottom>bounds.top;};
    function setup(){
      observer?.disconnect();
      if(!enabled||media.matches||typeof IntersectionObserver==='undefined'){items.forEach(item=>item.removeAttribute('data-sv-state'));return;}
      for(const [group,members] of groups){
        const delays=revealDelays(members.map(item=>item.dataset.svRole==='ornament'?'ornament':'content'),group.dataset.svOrder==='ornaments-first');
        members.forEach((item,index)=>{item.style.setProperty('--sv-delay',`${item.dataset.svAt??delays[index]}ms`);if(!seen.has(item))item.dataset.svState='pending';});
      }
      observer=new IntersectionObserver(entries=>{if(!opened()||disposed)return;for(const entry of entries)if(entry.isIntersecting)reveal(entry.target as HTMLElement);},{root:pane,threshold:0,rootMargin:'0px 0px -12% 0px'});
      groups.forEach((_,group)=>observer!.observe(group));
      sync();
    }
    function sync(){if(!disposed&&opened())groups.forEach((members,group)=>{if(members.some(item=>item.dataset.svState==='pending')&&crossed(group))reveal(group);});}
    const mutation=typeof MutationObserver==='undefined'?null:new MutationObserver(sync);
    mutation?.observe(document.documentElement,{attributes:true,attributeFilter:['data-rimba-opening']});
    media.addEventListener('change',setup);setup();
    return()=>{disposed=true;observer?.disconnect();mutation?.disconnect();media.removeEventListener('change',setup);items.forEach(item=>{item.removeAttribute('data-sv-state');item.style.removeProperty('--sv-delay');});};
  },[root,enabled,signature]);
  useEffect(()=>{
    const shell=root.current,pane=shell?.querySelector<HTMLElement>('[data-scroll-reader]');
    if(!shell||!pane||!ambient||typeof IntersectionObserver==='undefined')return;
    const sections=[...shell.querySelectorAll<HTMLElement>('[data-slide-id]')];
    const observer=new IntersectionObserver(entries=>{for(const entry of entries)(entry.target as HTMLElement).dataset.svVisible=entry.isIntersecting?'true':'false';},{root:pane,threshold:0,rootMargin:'250px 0px'});
    sections.forEach(section=>observer.observe(section));
    return()=>{observer.disconnect();sections.forEach(section=>section.removeAttribute('data-sv-visible'));};
  },[root,signature,ambient]);
}
