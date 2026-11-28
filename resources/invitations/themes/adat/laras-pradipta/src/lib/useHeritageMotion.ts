import { useEffect, useRef } from "react";

export function useHeritageMotion(preference: boolean | null | undefined, sectionKey: string) {
  const root = useRef<HTMLElement>(null), seen = useRef(new WeakSet<Element>());
  useEffect(() => {
    const shell = root.current, pane = shell?.querySelector<HTMLElement>(".lp-scroll");
    if (!shell || !pane) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | null = null;
    const targets: HTMLElement[] = [], unique = new Set<Element>();
    function add(target:HTMLElement,delay:number){
      if(unique.has(target)||target.matches('dialog,style,script,[data-invitation-gallery],[data-lp-motion-skip]'))return;
      unique.add(target);
      target.dataset.lpMotion=target.dataset.lpReveal||(target.matches('h1,h2,header')?'heading':/photo|portrait|framed|gallery/.test(target.className)?'photo':target.matches('svg')?'ornament':'copy');
      target.style.setProperty('--lp-delay',`${delay}ms`);targets.push(target);
    }
    shell.querySelectorAll<HTMLElement>(".lp-section-inner,.lp-cover-copy").forEach(section => {
      let order = 0;
      for (const child of Array.from(section.children) as HTMLElement[]) {
        const items = child.matches(".lp-people,.lp-story-chapters,ol") ? Array.from(child.children) as HTMLElement[] : [child];
        for (const target of items) {
          add(target,Math.min(order++,3)*120);
        }
      }
    });
    shell.querySelectorAll<HTMLElement>('[data-lp-reveal]').forEach((target,index)=>add(target,Math.min(index%3,2)*100));
    const stagedHero=new Set(document.documentElement.dataset.rimbaOpening==='closed'?targets.filter(target=>target.closest?.('.lp-cover')):[]);
    const accents=[...shell.querySelectorAll<HTMLElement>('[data-lp-ambient]')],visible=new Set<Element>();
    const updateAmbient=()=>{
      const opening=document.documentElement.dataset.rimbaOpening;
      const allowed=preference!==false&&!media.matches&&!document.hidden&&opening!=='closed'&&(opening==='bypass'||document.documentElement.dataset.rimbaAmbient!=='off')&&shell!.dataset.decorations!=='off'&&shell!.dataset.decorationsPaused!=='true'&&!shell!.querySelector('dialog[open]');
      accents.forEach(accent=>{accent.dataset.lpRunning=String(allowed&&visible.has(accent));});
    };
    const ambientObserver=preference!==false&&typeof IntersectionObserver!=='undefined'&&accents.length?new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting)visible.add(entry.target);else visible.delete(entry.target);});updateAmbient();},{root:pane,threshold:0}):null;
    accents.forEach(accent=>ambientObserver?.observe(accent));
    const mutations=typeof MutationObserver==='undefined'?null:new MutationObserver(updateAmbient);
    mutations?.observe(shell,{attributes:true,subtree:true,attributeFilter:['open','data-decorations','data-decorations-paused','data-animation']});
    function clear() { observer?.disconnect(); targets.forEach(target => { delete target.dataset.lpState; }); }
    function setup() {
      clear();
      const enabled = preference !== false && !media.matches;
      shell!.dataset.animation = enabled ? "on" : "off";
      updateAmbient();
      if (!enabled || typeof IntersectionObserver === "undefined" || document.documentElement.dataset.rimbaOpening === "closed") return;
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          const target = entry.target as HTMLElement;
          if (!seen.current.has(target)) { target.dataset.lpState = "shown"; seen.current.add(target); }
          observer?.unobserve(target);
        }
      }, {root:pane,threshold:0,rootMargin:"0px 0px -18px 0px"});
      const bottom = pane!.getBoundingClientRect().bottom;
      for (const target of targets) {
        if (seen.current.has(target)) continue;
        if (!stagedHero.has(target)&&target.getBoundingClientRect().top < bottom - 18) { seen.current.add(target); continue; }
        target.dataset.lpState = "pending"; observer.observe(target);
      }
    }
    function focus(event: FocusEvent) { for (const target of targets) if (target.contains(event.target as Node)) { delete target.dataset.lpState; seen.current.add(target); observer?.unobserve(target); } }
    function key(event: KeyboardEvent) { if (["Tab","ArrowDown","ArrowUp","PageDown","PageUp","Home","End"," "].includes(event.key)) {targets.forEach(target=>seen.current.add(target));clear();} }
    setup(); media.addEventListener("change",setup); document.addEventListener("rimba-ambient-change",setup); document.addEventListener("invitation-open",setup); document.addEventListener('visibilitychange',updateAmbient); pane.addEventListener("focusin",focus); document.addEventListener("keydown",key);
    return () => { clear(); ambientObserver?.disconnect();mutations?.disconnect(); media.removeEventListener("change",setup); document.removeEventListener("rimba-ambient-change",setup); document.removeEventListener("invitation-open",setup); document.removeEventListener('visibilitychange',updateAmbient); pane.removeEventListener("focusin",focus); document.removeEventListener("keydown",key); accents.forEach(accent=>delete accent.dataset.lpRunning); targets.forEach(target=>{delete target.dataset.lpMotion;target.style.removeProperty("--lp-delay");}); };
  }, [preference,sectionKey]);
  return root;
}
