import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { activeSection, readingProgress, sectionFromHash } from "../lib/scroll-reader.mjs";

const entranceHistory = new WeakMap<HTMLElement, WeakSet<HTMLElement>>();

export type ScrollSection = {id:string;title:string};
type ScrollControl = { active:string; progress:number; navigate:(id:string,open?:boolean)=>void };

export default function ScrollExperience({sections,renderSection,renderHeader,animated=true,prefix="iv",motionPreference="system"}:{sections:ScrollSection[];renderSection:(section:ScrollSection,navigate:ScrollControl["navigate"])=>ReactNode;renderHeader:(control:ScrollControl)=>ReactNode;animated?:boolean;prefix?:"vv"|"fv"|"iv"|"ov"|"sg"|"lx"|"rs"|"eb"|"bv"|"av"|"sk"|"lp"|"jg"|"ar"|"sp"|"np"|"ln"|"eh";motionPreference?:"system"|"full"}) {
  const root=useRef<HTMLDivElement>(null),content=useRef<HTMLDivElement>(null);
  const [active,setActive]=useState(sections[0]?.id??""),[progress,setProgress]=useState(0);
  const ids=sections.map(section=>section.id).join(","),current=useRef(sections);
  current.current=sections;

  const navigate=useCallback((id:string,open=false)=>{
    if(!current.current.some(section=>section.id===id))return;
    const target=root.current?.querySelector<HTMLElement>(`#${prefix}-${id}`);if(!target)return;
    if(open)document.dispatchEvent(new CustomEvent("invitation-open"));
    target.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
    target.focus({preventScroll:true});setActive(id);
    history.replaceState(null,"",`${location.pathname}${location.search}#${prefix}-${id}`);
  },[prefix]);

  useEffect(()=>{
    const pane=root.current;if(!pane)return;
    let frame:number|null=null;
    const measure=()=>{
      frame=null;
      setProgress(readingProgress(pane.scrollTop,pane.scrollHeight,pane.clientHeight));
      const offsets=current.current.map(section=>({id:section.id,top:pane.querySelector<HTMLElement>(`#${prefix}-${section.id}`)?.offsetTop??Infinity}));
      setActive(activeSection(offsets,pane.scrollTop,pane.clientHeight));
    };
    const schedule=()=>{if(frame===null)frame=requestAnimationFrame(measure);};
    const restore=()=>{const id=sectionFromHash(location.hash,current.current.map(section=>section.id),prefix);if(id)pane.querySelector<HTMLElement>(`#${prefix}-${id}`)?.scrollIntoView({block:"start",behavior:"instant"});schedule();};
    pane.addEventListener("scroll",schedule,{passive:true});window.addEventListener("resize",schedule);window.addEventListener("hashchange",restore);
    const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(schedule):null;
    if(content.current)observer?.observe(content.current);
    restore();
    return()=>{pane.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);window.removeEventListener("hashchange",restore);observer?.disconnect();if(frame!==null)cancelAnimationFrame(frame);};
  },[ids,prefix]);

  useEffect(()=>{
    const pane=root.current;if(!pane)return;
    const seen=entranceHistory.get(pane)??new WeakSet<HTMLElement>();entranceHistory.set(pane,seen);
    const elements=[...pane.querySelectorAll<HTMLElement>(`[data-${prefix}-reveal]`)];
    const media=matchMedia("(prefers-reduced-motion: reduce)");let observer:IntersectionObserver|null=null;
    function setup(){
      observer?.disconnect();elements.forEach(element=>element.removeAttribute(`data-${prefix}-state`));
      if(!animated||(motionPreference==="system"&&media.matches)||typeof IntersectionObserver==="undefined"){elements.forEach(element=>seen.add(element));return;}
      const bottom=root.current?.getBoundingClientRect().bottom;if(bottom===undefined)return;
      observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.setAttribute(`data-${prefix}-state`,"shown");seen.add(entry.target as HTMLElement);observer?.unobserve(entry.target);}}},{root:pane,threshold:0,rootMargin:"0px 0px 40px 0px"});
      for(const element of elements){if(seen.has(element))continue;if(element.getBoundingClientRect().top>=bottom){element.setAttribute(`data-${prefix}-state`,"pending");observer.observe(element);}else seen.add(element);}
    }
    setup();media.addEventListener("change",setup);
    return()=>{observer?.disconnect();media.removeEventListener("change",setup);elements.forEach(element=>element.removeAttribute(`data-${prefix}-state`));};
  },[ids,animated,prefix,motionPreference]);

  return <div className={`${prefix}-scroll`} ref={root} data-scroll-reader {...{[`data-${prefix}-scroll`]:""}}>{renderHeader({active,progress,navigate})}<div className={`${prefix}-content`} ref={content}>{sections.map(section=><section key={section.id} id={`${prefix}-${section.id}`} aria-label={section.title} tabIndex={-1} className={`${prefix}-section ${prefix}-section-${section.id}`} {...{[`data-${prefix}-reveal`]:section.id==="cover"?undefined:""}}>{renderSection(section,navigate)}</section>)}</div></div>;
}
