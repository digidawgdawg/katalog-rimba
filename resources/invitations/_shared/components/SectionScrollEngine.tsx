"use client";

import { createContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { enabledSlides, slideFromHash } from "../lib/slideshow-state.mjs";
import { readingProgress } from "../lib/scroll-reader.mjs";

export type Slide={id:string;title:string};
export type SlideManifest={templateId:string;version:string;slides:Slide[];navigation:{axis:string;durationMs:number}};
export const SlideScrollContext=createContext<RefObject<HTMLDivElement|null>|null>(null);
const entranceHistory = new WeakMap<HTMLElement, WeakSet<HTMLElement>>();

/** Preserve the existing theme interface while presenting every authorized section in one reader. */
export default function SectionScrollEngine({manifest,config,videoUrl,renderSlide,animation=null,labels}:{
  manifest:SlideManifest;config:{sections:{order:string[];enabled:Record<string,boolean>}};videoUrl?:string|null;
  renderSlide:(slide:Slide)=>ReactNode;animation?:boolean|null;preview?:boolean;openingDurationMs?:number;
  labels?:{navigation:string;open:string;opening:string;previous:string;next:string;select:string;progress:string;empty:string};
}) {
  const sections:Slide[]=enabledSlides(manifest,config,videoUrl),ids=sections.map(section=>section.id).join(",");
  const pane=useRef<HTMLDivElement>(null),[progress,setProgress]=useState(0);
  useEffect(()=>{
    const node=pane.current;if(!node)return;let frame:number|null=null;
    const measure=()=>{frame=null;setProgress(readingProgress(node.scrollTop,node.scrollHeight,node.clientHeight));};
    const schedule=()=>{if(frame===null)frame=requestAnimationFrame(measure);};
    const restore=()=>{const id=slideFromHash(location.hash,ids.split(","));const target=id?node.querySelector<HTMLElement>(`[data-slide-id="${id}"]`):null;if(target)node.scrollTo({top:target.offsetTop,behavior:"instant"});schedule();};
    node.addEventListener("scroll",schedule,{passive:true});window.addEventListener("resize",schedule);window.addEventListener("hashchange",restore);
    const resize=typeof ResizeObserver!=="undefined"?new ResizeObserver(schedule):null;resize?.observe(node);restore();
    return()=>{node.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);window.removeEventListener("hashchange",restore);resize?.disconnect();if(frame!==null)cancelAnimationFrame(frame);};
  },[ids]);
  useEffect(()=>{
    const node=pane.current;if(!node)return;
    // Jardin has its own motion history and is explicitly excluded from this rollout.
    const preserve=manifest.templateId!=="jardin-reverie-scroll";
    const seen=entranceHistory.get(node)??new WeakSet<HTMLElement>();if(preserve)entranceHistory.set(node,seen);
    const elements=[...node.querySelectorAll<HTMLElement>(".master-slide")],media=matchMedia("(prefers-reduced-motion: reduce)");let observer:IntersectionObserver|null=null;
    function setup(){observer?.disconnect();elements.forEach(element=>element.removeAttribute("data-reader-state"));if(animation===false||media.matches||typeof IntersectionObserver==="undefined"){if(preserve)elements.forEach(element=>seen.add(element));return;}
      observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.setAttribute("data-reader-state","shown");if(preserve)seen.add(entry.target as HTMLElement);observer?.unobserve(entry.target);}}},{root:node,threshold:0,rootMargin:"0px 0px 40px 0px"});
      const bottom=pane.current?.getBoundingClientRect().bottom;if(bottom===undefined)return;for(const element of elements){if(preserve&&seen.has(element))continue;if(element.getBoundingClientRect().top>=bottom){element.setAttribute("data-reader-state","pending");observer.observe(element);}else if(preserve)seen.add(element);}}
    setup();media.addEventListener("change",setup);return()=>{observer?.disconnect();media.removeEventListener("change",setup);elements.forEach(element=>element.removeAttribute("data-reader-state"));};
  },[ids,animation]);
  if(!sections.length)return <main className="master-empty">{labels?.empty??"Undangan belum memiliki bagian yang dapat ditampilkan."}</main>;
  return <div className="rimba-slideshow" data-continuous-sections data-template-version={manifest.version}>
    <progress className="rimba-reading-progress" aria-label={labels?.progress??"Progres undangan"} max={1} value={progress}/>
    <div className="master-stage" ref={pane} data-scroll-reader><SlideScrollContext.Provider value={pane}>{sections.map(section=><section key={section.id} className="master-slide" data-slide-id={section.id} aria-label={section.title} tabIndex={-1}>{renderSlide(section)}</section>)}</SlideScrollContext.Provider></div>
  </div>;
}
