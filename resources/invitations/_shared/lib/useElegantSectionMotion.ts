import { useEffect, useRef } from "react";

const entranceHistory = new WeakMap<HTMLElement, WeakSet<HTMLElement>>();

/** Reveal each invitation master's content inside its own scroll reader. */
export function useElegantSectionMotion(enabled:boolean,sectionKey:string,prefix:"ov"|"sg"|"lx"|"eb"|"bv"|"av"|"vv"|"fv"|"ln",additionalSelector=""){
  const root=useRef<HTMLElement>(null);
  useEffect(()=>{
    const shell=root.current,pane=shell?.querySelector<HTMLElement>(`.${prefix}-scroll`);
    if(!shell||!pane)return;
    const seen=entranceHistory.get(shell)??new WeakSet<HTMLElement>();entranceHistory.set(shell,seen);
    const media=matchMedia("(prefers-reduced-motion: reduce)");
    let observer:IntersectionObserver|null=null;
    const reached=new Set<HTMLElement>();
    const opened=()=>document.documentElement.dataset.rimbaOpening!=="closed"&&!document.hidden;
    const reveal=()=>{if(!opened())return;reached.forEach(target=>{if(!seen.has(target)){target.setAttribute("data-elegant-state","shown");seen.add(target);}observer?.unobserve(target);});reached.clear();};
    const targets:HTMLElement[]=[],delays=new Map<HTMLElement,number>();
    shell.querySelectorAll<HTMLElement>(`.${prefix}-section-inner,.${prefix}-cover-copy`).forEach(section=>{
      const elements=[...section.children].filter((node):node is HTMLElement=>node instanceof HTMLElement);
      let step=0;
      for(const element of elements){
        if(element.matches('[data-elegant-skip]'))continue;
        const items=element.matches(`.${prefix}-people,.${prefix}-story-chapters,.${prefix}-gallery-wall,ol`)?[...element.children] as HTMLElement[]:[element];
        for(const item of items){
          if(item.matches('[data-invitation-gallery]'))continue;
          const name=item.className;
          const kind=item.matches("h1,h2")?"heading":item.matches("svg")||/bloom|flourish|branch|monogram/.test(name)?"ornament":/photo|portrait|cover-image/.test(name)?"photo":item.matches("article,li")?"item":"copy";
          item.setAttribute("data-elegant-motion",kind);delays.set(item,Math.min(step++,4)*65);targets.push(item);
        }
      }
    });
    shell.querySelectorAll<HTMLElement>('[data-elegant-row]').forEach(row=>{row.setAttribute("data-elegant-motion",row.dataset.elegantRow==="1"?"row":"row-reverse");delays.set(row,row.dataset.elegantRow==="1"?0:110);targets.push(row);});
    if(additionalSelector)shell.querySelectorAll<HTMLElement>(additionalSelector).forEach(target=>{
      target.setAttribute("data-elegant-motion",/photo|portrait|cover-image/.test(target.className)?"photo":"copy");
      delays.set(target,0);targets.push(target);
    });
    const clear=()=>{observer?.disconnect();reached.clear();targets.forEach(target=>{target.removeAttribute("data-elegant-state");target.style.removeProperty("--elegant-delay");});};
    function setup(){
      clear();
      if(!enabled||media.matches||typeof IntersectionObserver==="undefined"){targets.forEach(target=>seen.add(target));return;}
      observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting)reached.add(entry.target as HTMLElement);else reached.delete(entry.target as HTMLElement);}reveal();},{root:pane,threshold:0,rootMargin:"0px 0px -16px 0px"});
      targets.forEach(target=>{
        if(seen.has(target))return;
        target.style.setProperty("--elegant-delay",`${delays.get(target)??0}ms`);
        target.setAttribute("data-elegant-state","pending");
        observer?.observe(target);
      });
    }
    const gate=typeof MutationObserver==="undefined"?null:new MutationObserver(reveal);
    gate?.observe(document.documentElement,{attributes:true,attributeFilter:["data-rimba-opening"]});
    document.addEventListener("visibilitychange",reveal);
    setup();media.addEventListener("change",setup);
    if(additionalSelector)document.addEventListener("invitation-open",setup);
    return()=>{clear();gate?.disconnect();document.removeEventListener("visibilitychange",reveal);media.removeEventListener("change",setup);if(additionalSelector)document.removeEventListener("invitation-open",setup);targets.forEach(target=>target.removeAttribute("data-elegant-motion"));};
  },[enabled,sectionKey,prefix,additionalSelector]);
  return root;
}
