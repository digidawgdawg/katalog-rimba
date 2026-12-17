import { useEffect, useRef } from "react";

export function useHeritageMotion(preference: boolean | null | undefined, sectionKey: string) {
  const root = useRef<HTMLElement>(null), seen = useRef(new WeakSet<Element>());
  useEffect(() => {
    const shell = root.current, pane = shell?.querySelector<HTMLElement>(".jg-scroll");
    if (!shell || !pane) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | null = null;
    const targets: HTMLElement[] = [], unique = new Set<Element>();
    /** Reference grammar, as its Elementor settings define it on phones: headings zoom in at once,
     *  photographs descend after 100ms, buttons and labels rise after 200ms, copy drops in after 300ms,
     *  corner ornaments swing in after 400ms. Each element starts on its own as it enters the screen. */
    function motionFor(target:HTMLElement){
      if(target.dataset.jgReveal)return target.dataset.jgReveal;
      if(target.matches('h1,h2,h3,header'))return 'zoom';
      if(/photo|portrait|framed|gallery/.test(String(target.className)))return 'photo';
      if(target.matches('svg,img'))return 'zoom';
      if(target.matches('time,small,.jg-person-role,.jg-cover-title'))return 'up';
      return 'down';
    }
    const roleDelay:Record<string,number>={zoom:0,up:200,'up-slow':200,down:300,photo:100,'down-slow':0,left:0,right:0,'left-slow':0,'rotate-left':400,'rotate-right':400,panel:0,'panel-left':0,'panel-up':0,line:0};
    function add(target:HTMLElement,_order:number){
      if(unique.has(target)||target.matches('section,dialog,style,script,[data-invitation-gallery],[data-jg-motion-skip]'))return;
      unique.add(target);
      const kind=motionFor(target),delay=target.dataset.jgDelay!==undefined?Number(target.dataset.jgDelay)||0:roleDelay[kind]??300;
      target.dataset.jgMotion=kind;
      target.style.setProperty('--jg-delay',`${delay}ms`);targets.push(target);
    }
    shell.querySelectorAll<HTMLElement>(".jg-section-inner,.jg-cover-copy").forEach(section => {
      let order = 0;
      for (const child of Array.from(section.children) as HTMLElement[]) {
        const items = child.matches(".jg-people,.jg-story-chapters,ol") ? Array.from(child.children) as HTMLElement[] : [child];
        for (const target of items) {
          add(target,Math.min(order++,3)*120);
        }
      }
    });
    shell.querySelectorAll<HTMLElement>('[data-jg-reveal]').forEach((target,index)=>add(target,Math.min(index%3,2)*100));
    const stagedHero=new Set(document.documentElement.dataset.rimbaOpening==='closed'?targets.filter(target=>target.closest?.('.jg-cover')):[]);
    const accents=[...shell.querySelectorAll<HTMLElement>('[data-jg-ambient]')],visible=new Set<Element>();
    const updateAmbient=()=>{
      const opening=document.documentElement.dataset.rimbaOpening;
      const allowed=preference!==false&&!media.matches&&!document.hidden&&opening!=='closed'&&(opening==='bypass'||document.documentElement.dataset.rimbaAmbient!=='off')&&shell!.dataset.decorations!=='off'&&shell!.dataset.decorationsPaused!=='true'&&!shell!.querySelector('dialog[open]');
      accents.forEach(accent=>{accent.dataset.jgRunning=String(allowed&&visible.has(accent));});
    };
    const ambientObserver=preference!==false&&typeof IntersectionObserver!=='undefined'&&accents.length?new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting)visible.add(entry.target);else visible.delete(entry.target);});updateAmbient();},{root:pane,threshold:0}):null;
    accents.forEach(accent=>{if(accent.dataset.jgStage!==undefined)visible.add(accent);else ambientObserver?.observe(accent);});
    const mutations=typeof MutationObserver==='undefined'?null:new MutationObserver(updateAmbient);
    mutations?.observe(shell,{attributes:true,subtree:true,attributeFilter:['open','data-decorations','data-decorations-paused','data-animation']});
    /** Fast flings can skip an element entirely; reveal anything that has entered or been passed. */
    let frame=0;
    const sweep=()=>{frame=0;if(!observer)return;const bottom=pane!.getBoundingClientRect().bottom-18;for(const target of targets){if(target.dataset.jgState==='pending'&&target.getBoundingClientRect().top<bottom){target.dataset.jgState='shown';seen.current.add(target);observer.unobserve(target);}}};
    const onScroll=()=>{if(!frame)frame=requestAnimationFrame(sweep);};
    function clear() { observer?.disconnect(); observer=null; targets.forEach(target => { delete target.dataset.jgState; }); }
    function setup() {
      clear();
      const enabled = preference !== false && !media.matches;
      shell!.dataset.animation = enabled ? "on" : "off";
      updateAmbient();
      if (!enabled || typeof IntersectionObserver === "undefined" || document.documentElement.dataset.rimbaOpening === "closed") return;
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          const target = entry.target as HTMLElement;
          if (!seen.current.has(target)) { target.dataset.jgState = "shown"; seen.current.add(target); }
          observer?.unobserve(target);
        }
      }, {root:pane,threshold:0,rootMargin:"0px 0px -18px 0px"});
      const bottom = pane!.getBoundingClientRect().bottom;
      for (const target of targets) {
        if (seen.current.has(target)) continue;
        if (!stagedHero.has(target)&&target.getBoundingClientRect().top < bottom - 18) { seen.current.add(target); continue; }
        target.dataset.jgState = "pending"; observer.observe(target);
      }
    }
    function focus(event: FocusEvent) { for (const target of targets) if (target.contains(event.target as Node)) { delete target.dataset.jgState; seen.current.add(target); observer?.unobserve(target); } }
    function key(event: KeyboardEvent) { if (["Tab","ArrowDown","ArrowUp","PageDown","PageUp","Home","End"," "].includes(event.key)) {targets.forEach(target=>seen.current.add(target));clear();} }
    setup(); media.addEventListener("change",setup); document.addEventListener("rimba-ambient-change",setup); document.addEventListener("invitation-open",setup); document.addEventListener('visibilitychange',updateAmbient); pane.addEventListener("focusin",focus); pane.addEventListener("scroll",onScroll,{passive:true}); document.addEventListener("keydown",key);
    return () => { clear(); ambientObserver?.disconnect();mutations?.disconnect(); media.removeEventListener("change",setup); document.removeEventListener("rimba-ambient-change",setup); document.removeEventListener("invitation-open",setup); document.removeEventListener('visibilitychange',updateAmbient); pane.removeEventListener("focusin",focus); pane.removeEventListener("scroll",onScroll); if(frame)cancelAnimationFrame(frame); document.removeEventListener("keydown",key); accents.forEach(accent=>delete accent.dataset.jgRunning); targets.forEach(target=>{delete target.dataset.jgMotion;target.style.removeProperty("--jg-delay");}); };
  }, [preference,sectionKey]);
  return root;
}
