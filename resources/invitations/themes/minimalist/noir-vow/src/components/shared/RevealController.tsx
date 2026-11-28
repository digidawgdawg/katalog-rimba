"use client";
import { useEffect } from "react";

/** One native-viewport observer owns leaf entrances; content remains readable without JavaScript. */
export default function RevealController() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".noir-edition");
    if (!root || typeof IntersectionObserver === "undefined") { return; }
    const html = document.documentElement;
    const media = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    const registered = new Set<HTMLElement>();
    const reached = new Set<HTMLElement>();
    let disposed = false;
    const reduced = () => html.dataset.noirMotion === "reduced" || (html.dataset.noirMotion !== "full" && Boolean(media?.matches));
    const show = (node: HTMLElement, instant = false) => {
      if (instant) {
        node.dataset.noirInstant = "true";
        node.getAnimations?.().forEach(animation => animation.cancel());
      }
      node.removeAttribute("data-noir-pending");
      node.dataset.noirShown = "true";
      reached.delete(node);
      io.unobserve(node);
    };
    const io = new IntersectionObserver(entries => {
      if (disposed) { return; }
      for (const entry of entries) {
        const node = entry.target as HTMLElement;
        if (!registered.has(node)) { continue; }
        if (!entry.isIntersecting) { reached.delete(node); continue; }
        reached.add(node);
        if (reduced()) { show(node, true); }
        else if (html.dataset.rimbaOpening !== "closed") { show(node); }
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0 });
    const refresh = () => {
      if (disposed) { return; }
      const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-noir-reveal]"));
      const leaves = new Set(targets.filter(node => !node.querySelector?.("[data-noir-reveal]")));
      registered.forEach(node => {
        if (!root.contains(node) || !leaves.has(node)) {
          show(node, true);
          registered.delete(node);
        }
      });
      targets.forEach(node => {
        if (!leaves.has(node)) { show(node, true); return; }
        if (registered.has(node)) { return; }
        registered.add(node);
        if (reduced()) { show(node, true); return; }
        if (node.dataset.noirShown === "true") { return; }
        node.setAttribute("data-noir-pending", "");
        io.observe(node);
      });
    };
    const activity = () => {
      if (disposed) { return; }
      if (reduced()) { registered.forEach(node => show(node, true)); }
      else if (html.dataset.rimbaOpening !== "closed") { reached.forEach(node => show(node)); }
    };
    const focus = (event: FocusEvent) => {
      let node = event.target instanceof HTMLElement ? event.target : null;
      while (node && root.contains(node)) {
        if (node.hasAttribute("data-noir-pending") || node.hasAttribute("data-noir-reveal") || node.dataset.noirShown === "true") { show(node, true); }
        node = node.parentElement;
      }
    };
    const mutations = new MutationObserver(records => {
      if (records.some(record => [...Array.from(record.addedNodes), ...Array.from(record.removedNodes ?? [])].some(node => node.nodeType === 1))) { refresh(); }
    });
    mutations.observe(root, { childList: true, subtree: true });
    const gate = new MutationObserver(activity);
    gate.observe(html, { attributes: true, attributeFilter: ["data-rimba-opening", "data-noir-motion"] });
    root.addEventListener("focusin", focus);
    media?.addEventListener("change", activity);
    refresh();
    return () => {
      disposed = true;
      registered.forEach(node => show(node, true));
      registered.clear(); reached.clear();
      io.disconnect(); mutations.disconnect(); gate.disconnect();
      root.removeEventListener("focusin", focus);
      media?.removeEventListener("change", activity);
    };
  }, []);
  return null;
}
