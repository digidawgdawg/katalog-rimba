import { useEffect, useRef } from "react";

/** Slow, once-only storytelling entrances; keyboard reading stays immediate. */
export function useEmeraldMotion(enabled: boolean, sectionKey: string) {
  const root = useRef<HTMLElement>(null);
  const seen = useRef(new WeakSet<Element>());
  useEffect(() => {
    const shell = root.current, reader = shell?.querySelector<HTMLElement>(".eb-scroll");
    if (!shell || !reader) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const candidates = [...shell.querySelectorAll<HTMLElement>(".eb-section-inner > *, .eb-cover-copy > *, .eb-cover-image, .eb-cover-invitation, .eb-gallery-feature, .elegant-brand-footer")];
    const targets = [...new Set(candidates.flatMap(node => node.matches(".eb-people,.eb-story-chapters,ol") ? [...node.children] : [node]))]
      .filter((node): node is HTMLElement => node instanceof HTMLElement && !node.matches("[data-elegant-skip],.eb-botanical,[data-invitation-gallery]"));
    let observer: IntersectionObserver | null = null;
    targets.forEach((node, index) => {
      const kind = node.matches("h1,h2") || node.className.includes("section-heading") ? "heading" : /photo|portrait|cover-image/.test(node.className) ? "photo" : node.matches("article,li,.eb-atelier-card") ? "detail" : "copy";
      node.setAttribute("data-emerald-motion", kind);
      node.style.setProperty("--eb-enter-delay", `${Math.min(index % 4, 3) * 80}ms`);
    });
    const clear = () => {
      observer?.disconnect();
      targets.forEach(node => node.removeAttribute("data-emerald-state"));
    };
    const setup = () => {
      clear();
      if (!enabled || media.matches || document.documentElement.dataset.rimbaOpening === "closed" || typeof IntersectionObserver === "undefined") return;
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting || seen.current.has(entry.target)) continue;
          seen.current.add(entry.target);
          entry.target.setAttribute("data-emerald-state", "shown");
          observer?.unobserve(entry.target);
        }
      }, {root: reader, threshold: 0, rootMargin: "0px 0px -20px 0px"});
      const bounds = reader.getBoundingClientRect();
      targets.forEach(node => {
        if (seen.current.has(node)) return;
        const rect = node.getBoundingClientRect();
        if (rect.top < bounds.bottom - 20 && rect.bottom > bounds.top) {
          seen.current.add(node);
        } else {
          node.setAttribute("data-emerald-state", "pending");
          observer?.observe(node);
        }
      });
    };
    const keyboard = (event: KeyboardEvent) => {
      if (!["Tab", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) return;
      targets.forEach(node => seen.current.add(node));
      clear();
    };
    const focus = (event: FocusEvent) => {
      targets.filter(node => event.target instanceof Node && node.contains(event.target)).forEach(node => {
        seen.current.add(node);node.removeAttribute("data-emerald-state");observer?.unobserve(node);
      });
    };
    setup();
    media.addEventListener("change", setup);
    document.addEventListener("invitation-open", setup);
    document.addEventListener("rimba-ambient-change", setup);
    document.addEventListener("keydown", keyboard);
    document.addEventListener("focusin", focus);
    return () => {
      clear();
      media.removeEventListener("change", setup);
      document.removeEventListener("invitation-open", setup);
      document.removeEventListener("rimba-ambient-change", setup);
      document.removeEventListener("keydown", keyboard);
      document.removeEventListener("focusin", focus);
      targets.forEach(node => {node.removeAttribute("data-emerald-motion");node.style.removeProperty("--eb-enter-delay");});
    };
  }, [enabled, sectionKey]);
  return root;
}
