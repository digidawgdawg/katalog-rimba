import {useEffect,type RefObject} from 'react';
import {useSectionEntrance} from '../../../../../_shared/lib/useSectionEntrance';

export function useSwanMotion(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useSectionEntrance(root,enabled,signature,'sr');
  useEffect(()=>{
    const node=root.current,pane=node?.querySelector<HTMLElement>('[data-scroll-reader]');
    if(!node||!pane)return;
    const scenes=[...pane.querySelectorAll<HTMLElement>('[data-swan-scene]')];
    if(!enabled)return;
    const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
      entries.forEach(entry=>{(entry.target as HTMLElement).dataset.swanVisible=String(entry.isIntersecting);});
    },{root:pane,threshold:0});
    scenes.forEach(scene=>{scene.dataset.swanVisible=observer?'false':'true';observer?.observe(scene);});
    return()=>{observer?.disconnect();scenes.forEach(scene=>{delete scene.dataset.swanVisible;});};
  },[root,enabled,signature]);
}
