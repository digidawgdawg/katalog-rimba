import { useEffect, useRef } from "react";

export function useHeritageMotion(preference: boolean | null | undefined, sectionKey: string) {
  const root = useRef<HTMLElement>(null), seen = useRef(new WeakSet<Element>());
  useEffect(() => {
    const shell = root.current, pane = shell?.querySelector<HTMLElement>(".sk-scroll");
    if (!shell || !pane) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | null = null;
    const targets: HTMLElement[] = [];
    shell.querySelectorAll<HTMLElement>(".sk-section-inner,.sk-cover-copy").forEach(section => {
      let order = 0;
      for (const child of Array.from(section.children) as HTMLElement[]) {
        const items = child.matches(".sk-people,.sk-story-chapters,ol") ? Array.from(child.children) as HTMLElement[] : [child];
        for (const target of items) {
          if (target.matches("dialog,style,script")) continue;
          target.dataset.skMotion = target.matches("[data-sk-draw]") ? "line" : target.matches("h1,h2,header") ? "heading" : /photo|portrait|framed|gallery/.test(target.className) ? "photo" : target.matches("svg") ? "ornament" : "copy";
          target.style.setProperty("--sk-delay", `${Math.min(order++,3)*100}ms`); targets.push(target);
        }
      }
    });
    function clear() { observer?.disconnect(); targets.forEach(target => { delete target.dataset.skState; }); }
    function setup() {
      clear();
      const enabled = preference === true || (preference !== false && !media.matches);
      shell!.dataset.animation = enabled ? "on" : "off";
      if (!enabled || typeof IntersectionObserver === "undefined" || document.documentElement.dataset.rimbaOpening === "closed") return;
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          const target = entry.target as HTMLElement;
          if (!seen.current.has(target)) { target.dataset.skState = "shown"; seen.current.add(target); }
          observer?.unobserve(target);
        }
      }, {root:pane,threshold:0,rootMargin:"0px 0px -18px 0px"});
      const bottom = pane!.getBoundingClientRect().bottom;
      for (const target of targets) {
        if (seen.current.has(target)) continue;
        if (target.getBoundingClientRect().top < bottom - 18 && target.dataset.skMotion !== "line") { seen.current.add(target); continue; }
        target.dataset.skState = "pending"; observer.observe(target);
      }
    }
    function focus(event: FocusEvent) { for (const target of targets) if (target.contains(event.target as Node)) { delete target.dataset.skState; seen.current.add(target); observer?.unobserve(target); } }
    function key(event: KeyboardEvent) { if (["Tab","ArrowDown","ArrowUp","PageDown","PageUp","Home","End"," "].includes(event.key)) clear(); }
    setup(); media.addEventListener("change",setup); document.addEventListener("rimba-ambient-change",setup); document.addEventListener("invitation-open",setup); pane.addEventListener("focusin",focus); document.addEventListener("keydown",key);
    return () => { clear(); media.removeEventListener("change",setup); document.removeEventListener("rimba-ambient-change",setup); document.removeEventListener("invitation-open",setup); pane.removeEventListener("focusin",focus); document.removeEventListener("keydown",key); targets.forEach(target=>{delete target.dataset.skMotion;target.style.removeProperty("--sk-delay");}); };
  }, [preference,sectionKey]);
  return root;
}
