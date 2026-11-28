import { useEffect, useRef } from "react";

export function useHeritageMotion(preference: boolean | null | undefined, sectionKey: string) {
  const root = useRef<HTMLElement>(null), seen = useRef(new WeakSet<Element>());
  useEffect(() => {
    const shell = root.current, pane = shell?.querySelector<HTMLElement>(".np-scroll");
    if (!shell || !pane) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | null = null;
    const targets: HTMLElement[] = [],unique=new Set<Element>();
    function add(target:HTMLElement,delay:number){
      if(unique.has(target)||target.matches('dialog,style,script,[data-np-motion-skip]'))return;
      unique.add(target);
      target.dataset.npMotion=target.dataset.npReveal||(target.matches('h1,h2,header')?'heading':/photo|portrait|framed|gallery/.test(target.className)?'photo':target.matches('svg')?'ornament':'copy');
      target.style.setProperty('--np-delay',`${delay}ms`);targets.push(target);
    }
    shell.querySelectorAll<HTMLElement>(".np-section-inner,.np-cover-copy").forEach(section => {
      let order = 0;
      for (const child of Array.from(section.children) as HTMLElement[]) {
        const items = child.matches(".np-people,.np-story-chapters,ol") ? Array.from(child.children) as HTMLElement[] : [child];
        for (const target of items) {
          add(target,Math.min(order++,3)*120);
        }
      }
    });
    shell.querySelectorAll<HTMLElement>('[data-np-reveal]').forEach((target,index)=>add(target,Math.min(index%3,2)*100));
    function clear() { observer?.disconnect(); targets.forEach(target => { delete target.dataset.npState; }); }
    function setup() {
      clear();
      const enabled = preference !== false && !media.matches;
      shell!.dataset.animation = enabled ? "on" : "off";
      if (!enabled || typeof IntersectionObserver === "undefined" || document.documentElement.dataset.rimbaOpening === "closed") return;
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          const target = entry.target as HTMLElement;
          if (!seen.current.has(target)) { target.dataset.npState = "shown"; seen.current.add(target); }
          observer?.unobserve(target);
        }
      }, {root:pane,threshold:0,rootMargin:"0px 0px -18px 0px"});
      const bottom = pane!.getBoundingClientRect().bottom;
      for (const target of targets) {
        if (seen.current.has(target)) continue;
        if (target.dataset.npMotion!=='line'&&target.getBoundingClientRect().top < bottom - 18) { seen.current.add(target); continue; }
        target.dataset.npState = "pending"; observer.observe(target);
      }
    }
    function focus(event: FocusEvent) { for (const target of targets) if (target.contains(event.target as Node)) { delete target.dataset.npState; seen.current.add(target); observer?.unobserve(target); } }
    function key(event: KeyboardEvent) { if (["Tab","ArrowDown","ArrowUp","PageDown","PageUp","Home","End"," "].includes(event.key)) {targets.forEach(target=>seen.current.add(target));clear();} }
    setup(); media.addEventListener("change",setup); document.addEventListener("rimba-ambient-change",setup); document.addEventListener("invitation-open",setup); pane.addEventListener("focusin",focus); document.addEventListener("keydown",key);
    return () => { clear(); media.removeEventListener("change",setup); document.removeEventListener("rimba-ambient-change",setup); document.removeEventListener("invitation-open",setup); pane.removeEventListener("focusin",focus); document.removeEventListener("keydown",key); targets.forEach(target=>{delete target.dataset.npMotion;target.style.removeProperty("--np-delay");}); };
  }, [preference,sectionKey]);
  return root;
}
