import { useEffect, useRef } from "react";

/**
 * Scroll reveals that reproduce the reference's AOS setup (easing "ease", offset 120px, once):
 * every piece names its effect, duration and delay (data-eh-reveal / -duration / -delay), exactly
 * as the reference's data-aos attributes do. Unlabelled copy gets the reference's plain default:
 * headings zoom in, photographs zoom out, text fades up, 1000ms, no delay.
 * The paper never moves: sections themselves are never animated.
 * Pieces marked data-eh-ambient keep their "goyang" sway while they are on screen.
 */
export function useHarmonyMotion(preference: boolean | null | undefined, sectionKey: string) {
  const root = useRef<HTMLElement>(null), seen = useRef(new WeakSet<Element>());
  useEffect(() => {
    const shell = root.current, pane = shell?.querySelector<HTMLElement>(".eh-scroll");
    if (!shell || !pane) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | null = null;
    const targets: HTMLElement[] = [], unique = new Set<Element>();
    function motionFor(target: HTMLElement) {
      if (target.dataset.ehReveal) return target.dataset.ehReveal;
      if (target.matches("h1,h2,h3,header,blockquote")) return "zoom-in";
      if (/photo|portrait|polaroid|moon|gallery|frame/.test(String(target.className))) return "zoom-out";
      if (target.matches("svg,img")) return "zoom-in";
      return "fade-up";
    }
    /** AOS default offset: a piece starts once its top is 120px above the bottom of the screen. */
    const OFFSET = 120;
    function add(target: HTMLElement) {
      if (unique.has(target) || target.matches("section,dialog,style,script,[data-invitation-gallery],[data-eh-motion-skip]")) return;
      unique.add(target);
      target.dataset.ehMotion = motionFor(target);
      target.style.setProperty("--eh-delay", `${Number(target.dataset.ehDelay) || 0}ms`);
      target.style.setProperty("--eh-duration", `${Number(target.dataset.ehDuration) || 1000}ms`);
      targets.push(target);
    }
    /** Authored pieces first, so a child that names its own reveal is not swallowed by its parent's. */
    shell.querySelectorAll<HTMLElement>("[data-eh-reveal]").forEach(target => add(target));
    /** A wrapper that holds authored pieces is opened up, so its plain copy still gets the default reveal. */
    shell.querySelectorAll<HTMLElement>(".eh-section>div").forEach(section => {
      const walk = (container: HTMLElement) => {
        for (const child of Array.from(container.children) as HTMLElement[]) {
          if (child.dataset.ehReveal) continue;
          if (child.querySelector("[data-eh-reveal]")) { walk(child); continue; }
          const items = child.matches(".eh-story-scroll,ol,ul") ? Array.from(child.children) as HTMLElement[] : [child];
          for (const target of items) add(target);
        }
      };
      walk(section);
    });
    const stagedCover = new Set(document.documentElement.dataset.rimbaOpening === "closed" ? targets.filter(target => target.closest?.(".eh-cover")) : []);
    const accents = [...shell.querySelectorAll<HTMLElement>("[data-eh-ambient]")], visible = new Set<Element>();
    const updateAmbient = () => {
      const opening = document.documentElement.dataset.rimbaOpening;
      const allowed = preference !== false && !media.matches && !document.hidden && opening !== "closed"
        && (opening === "bypass" || document.documentElement.dataset.rimbaAmbient !== "off") && !shell!.querySelector("dialog[open]");
      accents.forEach(accent => { accent.dataset.ehRunning = String(allowed && visible.has(accent)); });
    };
    const ambientObserver = preference !== false && typeof IntersectionObserver !== "undefined" && accents.length
      ? new IntersectionObserver(entries => { entries.forEach(entry => { if (entry.isIntersecting) visible.add(entry.target); else visible.delete(entry.target); }); updateAmbient(); }, { root: pane, threshold: 0 })
      : null;
    accents.forEach(accent => ambientObserver?.observe(accent));
    const mutations = typeof MutationObserver === "undefined" ? null : new MutationObserver(updateAmbient);
    mutations?.observe(shell, { attributes: true, subtree: true, attributeFilter: ["open", "data-animation"] });
    /** Fast flings can skip an element entirely; reveal anything that has entered or been passed. */
    let frame = 0;
    const sweep = () => {
      frame = 0;
      if (!observer) return;
      /** At the very end of the letter nothing can rise another 120px, so whatever is on screen plays. */
      const end = pane!.scrollTop + pane!.clientHeight >= pane!.scrollHeight - 2;
      const bottom = pane!.getBoundingClientRect().bottom - (end ? 0 : OFFSET);
      for (const target of targets) if (target.dataset.ehState === "pending" && target.getBoundingClientRect().top < bottom) { target.dataset.ehState = "shown"; seen.current.add(target); observer.unobserve(target); }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(sweep); };
    function clear() { observer?.disconnect(); observer = null; targets.forEach(target => { delete target.dataset.ehState; }); }
    function setup() {
      clear();
      const enabled = preference !== false && !media.matches;
      shell!.dataset.animation = enabled ? "on" : "off";
      updateAmbient();
      if (!enabled || typeof IntersectionObserver === "undefined" || document.documentElement.dataset.rimbaOpening === "closed") return;
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          const target = entry.target as HTMLElement;
          if (!seen.current.has(target)) { target.dataset.ehState = "shown"; seen.current.add(target); }
          observer?.unobserve(target);
        }
      }, { root: pane, threshold: 0, rootMargin: `0px 0px -${OFFSET}px 0px` });
      const bottom = pane!.getBoundingClientRect().bottom;
      for (const target of targets) {
        if (seen.current.has(target)) continue;
        if (!stagedCover.has(target) && target.getBoundingClientRect().top < bottom - OFFSET) { seen.current.add(target); continue; }
        target.dataset.ehState = "pending";
        observer.observe(target);
      }
    }
    function focus(event: FocusEvent) { for (const target of targets) if (target.contains(event.target as Node)) { delete target.dataset.ehState; seen.current.add(target); observer?.unobserve(target); } }
    function key(event: KeyboardEvent) { if (["Tab", "ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) { targets.forEach(target => seen.current.add(target)); clear(); } }
    setup();
    media.addEventListener("change", setup); document.addEventListener("rimba-ambient-change", setup); document.addEventListener("invitation-open", setup);
    document.addEventListener("visibilitychange", updateAmbient); pane.addEventListener("focusin", focus); pane.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("keydown", key);
    return () => {
      clear(); ambientObserver?.disconnect(); mutations?.disconnect();
      media.removeEventListener("change", setup); document.removeEventListener("rimba-ambient-change", setup); document.removeEventListener("invitation-open", setup);
      document.removeEventListener("visibilitychange", updateAmbient); pane.removeEventListener("focusin", focus); pane.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener("keydown", key);
      accents.forEach(accent => delete accent.dataset.ehRunning);
      targets.forEach(target => { delete target.dataset.ehMotion; target.style.removeProperty("--eh-delay"); target.style.removeProperty("--eh-duration"); });
    };
  }, [preference, sectionKey]);
  return root;
}
