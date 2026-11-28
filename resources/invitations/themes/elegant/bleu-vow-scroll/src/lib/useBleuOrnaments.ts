import {useEffect,type RefObject} from "react";

export function useBleuOrnaments(root:RefObject<HTMLElement|null>,enabled:boolean,revision:string){
  useEffect(()=>root.current?mountBleuOrnaments(root.current,enabled):undefined,[root,enabled,revision]);
}

/** Only the Warisan engravings move; the shared reader owns the content entrances. */
export function mountBleuOrnaments(shell:HTMLElement,enabled:boolean,host:Window & typeof globalThis=window){
  const pane=shell.querySelector<HTMLElement>(".bv-scroll");
  if(!pane)return;
  const doc=host.document,media=host.matchMedia("(prefers-reduced-motion: reduce)");
  const sections=[...shell.querySelectorAll<HTMLElement>(".bv-section")],playing=new Set<EventTarget>();
  let observer:IntersectionObserver|null=null,disposed=false,externalVideo=false;
  const nativeBusy=()=>playing.size>0||[...shell.querySelectorAll<HTMLVideoElement>("video")].some(video=>!video.paused&&!video.ended&&!video.error);
  const sync=()=>{
    if(disposed)return;
    const state=doc.documentElement.dataset.rimbaOpening,opened=state==="open"||(host.parent===host&&state!=="closed");
    shell.dataset.bvAmbient=enabled&&opened&&!media.matches&&!doc.hidden&&!externalVideo&&!nativeBusy()?"running":"paused";
  };
  const clear=()=>{observer?.disconnect();sections.forEach(section=>section.removeAttribute("data-bv-visible"));};
  const setup=()=>{
    clear();sync();
    if(!enabled||media.matches||typeof host.IntersectionObserver==="undefined")return;
    observer=new host.IntersectionObserver(entries=>{
      if(disposed||media.matches)return;
      for(const entry of entries)(entry.target as HTMLElement).dataset.bvVisible=entry.isIntersecting?"true":"false";
    },{root:pane,threshold:0});
    sections.forEach(section=>observer?.observe(section));
  };
  const videoEvent=(event:Event)=>{
    const target=event.target as HTMLElement|null;
    if(target?.tagName!=="VIDEO"||!shell.contains(target))return;
    if(event.type==="play")playing.add(target);else{playing.delete(target);externalVideo=false;}
    sync();
  };
  const externalPlay=()=>{externalVideo=!nativeBusy();sync();},externalStop=()=>{externalVideo=false;sync();};
  const events=["play","pause","ended","error","emptied"];
  const opening=typeof host.MutationObserver!=="undefined"?new host.MutationObserver(sync):null;
  opening?.observe(doc.documentElement,{attributes:true,attributeFilter:["data-rimba-opening"]});
  setup();media.addEventListener("change",setup);
  doc.addEventListener("invitation-open",sync);doc.addEventListener("visibilitychange",sync);
  doc.addEventListener("invitation-video-play",externalPlay);doc.addEventListener("invitation-video-stop",externalStop);
  events.forEach(type=>shell.addEventListener(type,videoEvent,true));
  return()=>{
    disposed=true;clear();opening?.disconnect();playing.clear();
    media.removeEventListener("change",setup);doc.removeEventListener("invitation-open",sync);doc.removeEventListener("visibilitychange",sync);
    doc.removeEventListener("invitation-video-play",externalPlay);doc.removeEventListener("invitation-video-stop",externalStop);
    events.forEach(type=>shell.removeEventListener(type,videoEvent,true));delete shell.dataset.bvAmbient;
  };
}
