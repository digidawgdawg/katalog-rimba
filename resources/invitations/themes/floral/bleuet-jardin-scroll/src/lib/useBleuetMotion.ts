import {useEffect,type RefObject} from 'react';
import {useSectionEntrance} from '../../../../../_shared/lib/useSectionEntrance';

export function useBleuetMotion(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useSectionEntrance(root,enabled,signature,'bj');
  useEffect(()=>{
    const node=root.current,pane=node?.querySelector<HTMLElement>('[data-scroll-reader]');
    if(!node||!pane||!enabled||typeof IntersectionObserver==='undefined')return;
    const flowers=[...pane.querySelectorAll<HTMLElement>('[data-bj-flower]')];
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)(entry.target as HTMLElement).dataset.flowerVisible=String(entry.isIntersecting);
    },{root:pane,threshold:0});
    flowers.forEach(flower=>observer.observe(flower));
    return()=>{observer.disconnect();flowers.forEach(flower=>delete flower.dataset.flowerVisible);};
  },[root,enabled,signature]);
}
