import {useEffect,type RefObject} from 'react';
import {useSectionEntrance} from '../../../../../_shared/lib/useSectionEntrance';

/**
 * Entrance reveals use the shared section observer (prefix "fg"); ambient ornament sway only runs
 * while its section is on screen, so off-screen florals never keep the compositor busy.
 */
export function useGardenMotion(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string,ambient=false){
  useSectionEntrance(root,enabled,signature,'fg');
  useEffect(()=>{
    const shell=root.current,pane=shell?.querySelector<HTMLElement>('[data-scroll-reader]');
    if(!shell||!pane||!enabled||typeof IntersectionObserver==='undefined')return;
    let disposed=false;const sections=[...shell.querySelectorAll<HTMLElement>('[data-slide-id]')];
    const observer=new IntersectionObserver(entries=>{
      if(disposed)return;
      for(const entry of entries)(entry.target as HTMLElement).dataset.fgVisible=entry.isIntersecting?'true':'false';
    },{root:pane,threshold:0});
    sections.forEach(section=>observer.observe(section));
    return()=>{disposed=true;observer.disconnect();sections.forEach(section=>section.removeAttribute('data-fg-visible'));};
  },[root,enabled,signature,ambient]);
}
