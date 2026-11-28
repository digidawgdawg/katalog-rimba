import {useEffect,type RefObject} from "react";

/** Draw each continuous heart line once, when it enters the invitation reader. */
export function useHeartStroke(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useEffect(()=>{
    const shell=root.current,pane=shell?.querySelector<HTMLElement>(".fv-scroll");
    if(!shell||!pane)return;
    const ornaments=[...pane.querySelectorAll<SVGSVGElement>("[data-fv-ink]")],media=matchMedia("(prefers-reduced-motion: reduce)");
    let observer:IntersectionObserver|null=null,disposed=false,videoPlaying=false;
    const pause=()=>{shell.dataset.fvInkPaused=String(document.hidden||videoPlaying);};
    function setup(){
      observer?.disconnect();ornaments.forEach(element=>{delete element.dataset.fvInkState;});
      if(!enabled||media.matches||typeof IntersectionObserver==="undefined")return;
      observer=new IntersectionObserver(entries=>{
        if(disposed)return;
        entries.forEach(entry=>{if(entry.isIntersecting){(entry.target as SVGSVGElement).dataset.fvInkState="shown";observer?.unobserve(entry.target);}});
      },{root:pane,threshold:0,rootMargin:"0px 0px -24px 0px"});
      ornaments.forEach(element=>{element.dataset.fvInkState="pending";observer?.observe(element);});
    }
    const play=()=>{videoPlaying=true;pause();},stop=()=>{videoPlaying=false;pause();};
    setup();pause();media.addEventListener("change",setup);document.addEventListener("visibilitychange",pause);
    document.addEventListener("invitation-video-play",play);document.addEventListener("invitation-video-stop",stop);
    return()=>{
      disposed=true;observer?.disconnect();ornaments.forEach(element=>{delete element.dataset.fvInkState;});delete shell.dataset.fvInkPaused;
      media.removeEventListener("change",setup);document.removeEventListener("visibilitychange",pause);
      document.removeEventListener("invitation-video-play",play);document.removeEventListener("invitation-video-stop",stop);
    };
  },[root,enabled,signature]);
}
