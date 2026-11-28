import { useEffect, useRef } from "react";

export function useDayakMotion(enabled:boolean,sectionKey:string,contentRevision?:unknown){
  const root=useRef<HTMLElement>(null);
  useEffect(()=>root.current?mountDayakMotion(root.current,enabled):undefined,[enabled,sectionKey,contentRevision]);
  return root;
}

export function mountDayakMotion(shell:HTMLElement,enabled:boolean,host:Window & typeof globalThis=window){
  const pane=shell.querySelector<HTMLElement>("[data-scroll-reader]");
  if(!pane)return;
  const doc=host.document,media=host.matchMedia("(prefers-reduced-motion: reduce)");
  const targets=[...shell.querySelectorAll<HTMLElement>("[data-dy-reveal]")];
  const sections=[...shell.querySelectorAll<HTMLElement>("[data-slide-id]")];
  const album=pane.querySelector<HTMLElement>(".dy-album-viewport");
  const photos=[...pane.querySelectorAll<HTMLElement>(".dy-album-photo")];
  let reveals:IntersectionObserver|null=null,activity:IntersectionObserver|null=null,photoVisibility:IntersectionObserver|null=null,frame:number|null=null;
  let disposed=false;
  const playing=new Set<EventTarget>();
  const visibility=()=>{
    if(disposed)return;
    const busy=[...shell.querySelectorAll<HTMLVideoElement>("video")].some(video=>!video.error&&!video.paused&&!video.ended);
    shell.dataset.motionVisible=doc.hidden||playing.size>0||busy?"false":"true";
  };
  const opened=()=>{
    if(disposed)return;
    const state=doc.documentElement.dataset.rimbaOpening;
    shell.dataset.dayakOpened=state==="open"||(host.parent===host&&state!=="closed")?"true":"false";
  };
  const clear=()=>{
    reveals?.disconnect();activity?.disconnect();photoVisibility?.disconnect();
    if(frame!==null)host.cancelAnimationFrame(frame);
    frame=null;shell.dataset.revealReady="false";
    targets.forEach(target=>{target.removeAttribute("data-dy-pending");target.style.removeProperty("--dy-reveal-delay");});
    sections.forEach(section=>section.removeAttribute("data-dy-active"));
    photos.forEach(photo=>photo.removeAttribute("data-dy-photo-visible"));
  };
  function setup(){
    clear();visibility();opened();shell.dataset.reducedMotion=media.matches?"true":"false";
    if(!enabled||media.matches||typeof host.IntersectionObserver==="undefined")return;
    const bottom=pane!.getBoundingClientRect().bottom;
    reveals=new host.IntersectionObserver(entries=>{
      if(disposed||media.matches)return;
      for(const entry of entries){
        if(entry.isIntersecting){entry.target.removeAttribute("data-dy-pending");reveals?.unobserve(entry.target);}
      }
    },{root:pane,threshold:0,rootMargin:"0px 0px -24px 0px"});
    const itemCounts=new Map<HTMLElement,number>();
    targets.forEach(target=>{
      const kind=target.dataset.dyReveal;
      let delay=kind==="copy"?100:kind==="photo"?160:kind==="album-second"?180:0;
      if(kind==="item"&&target.parentElement){
        const count=itemCounts.get(target.parentElement)??0;
        delay=Math.min(count*90,360);itemCounts.set(target.parentElement,count+1);
      }
      target.style.setProperty("--dy-reveal-delay",`${delay}ms`);
      if(target.getBoundingClientRect().top>=bottom-24)target.setAttribute("data-dy-pending","");
      reveals?.observe(target);
    });
    activity=new host.IntersectionObserver(entries=>{
      if(disposed||media.matches)return;
      for(const entry of entries)(entry.target as HTMLElement).dataset.dyActive=entry.isIntersecting?"true":"false";
    },{root:pane,threshold:0});
    sections.forEach(section=>activity?.observe(section));
    if(album&&photos.length){
      photoVisibility=new host.IntersectionObserver(entries=>{
        if(disposed||media.matches)return;
        for(const entry of entries)(entry.target as HTMLElement).dataset.dyPhotoVisible=entry.isIntersecting?"true":"false";
      },{root:album,threshold:0});
      photos.forEach(photo=>photoVisibility?.observe(photo));
    }
    frame=host.requestAnimationFrame(()=>{
      if(disposed)return;
      frame=host.requestAnimationFrame(()=>{if(!disposed)shell.dataset.revealReady="true";frame=null;});
    });
  }
  const mediaEvent=(event:Event)=>{
    const target=event.target as HTMLElement|null;
    if(target?.tagName!=="VIDEO"||!shell.contains(target))return;
    if(event.type==="play")playing.add(target);else playing.delete(target);
    visibility();
  };
  const mediaEvents=["play","pause","ended","error","emptied"];
  const opening=typeof host.MutationObserver==="undefined"?null:new host.MutationObserver(opened);
  opening?.observe(doc.documentElement,{attributes:true,attributeFilter:["data-rimba-opening"]});
  setup();
  media.addEventListener("change",setup);
  doc.addEventListener("invitation-open",opened);
  doc.addEventListener("visibilitychange",visibility);
  mediaEvents.forEach(type=>shell.addEventListener(type,mediaEvent,true));
  return()=>{
    disposed=true;clear();opening?.disconnect();playing.clear();
    media.removeEventListener("change",setup);
    doc.removeEventListener("invitation-open",opened);
    doc.removeEventListener("visibilitychange",visibility);
    mediaEvents.forEach(type=>shell.removeEventListener(type,mediaEvent,true));
    delete shell.dataset.motionVisible;delete shell.dataset.reducedMotion;
    delete shell.dataset.revealReady;delete shell.dataset.dayakOpened;
  };
}
