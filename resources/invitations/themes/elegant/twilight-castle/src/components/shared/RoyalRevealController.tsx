"use client";

import { useEffect } from "react";
const entranceHistory = new WeakMap<HTMLElement, WeakSet<HTMLElement>>();

/** One observer owns readable leaves in the invitation's scroll reader. */
export default function RoyalRevealController({ mode = "catalog", animation }: {
  mode?: "catalog" | "private" | "public";
  animation?: boolean | null;
}) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".twilight-master");
    if (!root) { return; }
    const seen = entranceHistory.get(root) ?? new WeakSet<HTMLElement>();
    entranceHistory.set(root, seen);
    const html = document.documentElement;
    const media = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    const pane = root.querySelector<HTMLElement>("[data-scroll-reader]") ?? root.querySelector<HTMLElement>(".content-scroll");
    const registered = new Set<HTMLElement>(), reached = new Set<HTMLElement>(), paused = new Set<Animation>(), generated = new Set<HTMLElement>();
    let disposed = false;
    const reduced = () => animation === false || html.dataset.rimbaOpeningMotion === "off" || Boolean(media?.matches);
    const opened = () => html.dataset.rimbaOpening !== "closed";
    const inViewport = (node: HTMLElement) => {
      const bounds = node.getBoundingClientRect();
      const viewport = pane?.getBoundingClientRect() ?? {
        top: 0, left: 0,
        bottom: window.innerHeight || html.clientHeight,
        right: window.innerWidth || html.clientWidth,
      };
      const width = Math.max(0, Math.min(bounds.right, viewport.right) - Math.max(bounds.left, viewport.left));
      const height = Math.max(0, Math.min(bounds.bottom, viewport.bottom) - Math.max(bounds.top, viewport.top));
      return width > 0 && height > 0;
    };
    const cancel = (node: HTMLElement) => {
      node.getAnimations?.().forEach(effect => { if (effect.id?.startsWith("rimba-master-")) return; paused.delete(effect); effect.cancel(); });
    };
    let io: IntersectionObserver | null = null;
    // Daun yang terbuka dalam satu gelombang diberi urutan --tw-cascade (0, 90,
    // 180ms …) sesuai urutan dokumen, jadi judul → foto → teks mengalir, bukan
    // muncul serentak. Dibatasi 4 langkah agar tetap di bawah revealCap elegan.
    let wave: HTMLElement[] = [];
    const flushWave = () => {
      const nodes = wave; wave = [];
      nodes.sort((a, b) => (a.compareDocumentPosition?.(b) ?? 0) & 4 ? -1 : 1);
      nodes.forEach((node, index) => node.style?.setProperty?.("--tw-cascade", `${Math.min(index, 4) * 90}ms`));
    };
    const show = (node: HTMLElement, instant = false) => {
      seen.add(node);
      if (instant) { node.dataset.twilightInstant = "true"; cancel(node); }
      else { if (!wave.length) { void Promise.resolve().then(flushWave); } wave.push(node); }
      node.removeAttribute("data-twilight-pending");
      node.dataset.twilightShown = "true";
      // Status bernama *-state memberi tahu MasterMotionFrame bahwa daun ini
      // digerakkan tema sendiri, sehingga tak ditimpa entrance generik.
      node.dataset.twilightState = instant ? "instant" : "shown";
      reached.delete(node);
      io?.unobserve(node);
    };
    if (typeof IntersectionObserver !== "undefined" && typeof MutationObserver !== "undefined") {
      io = new IntersectionObserver(entries => {
        if (disposed) { return; }
        for (const entry of entries) {
          const node = entry.target as HTMLElement;
          if (!registered.has(node)) { continue; }
          if (!entry.isIntersecting) { reached.delete(node); continue; }
          reached.add(node);
          if (reduced()) { show(node, true); }
          else if (opened() && !document.hidden) { show(node); }
        }
      }, { root: pane, threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    }
    const refresh = () => {
      if (disposed) { return; }
      root.querySelectorAll<HTMLElement>(".master-slide h2,.master-slide h3,.master-slide p").forEach(node => {
        if (!node.matches?.("h2,h3,p") || node.closest("[data-slide-id=cover],form,dialog,[data-invitation-gallery],[data-twilight-reveal]")) { return; }
        if (node.querySelector("[data-twilight-reveal]")) { return; }
        node.setAttribute("data-twilight-reveal", node.matches("h2,h3") ? "heading" : "copy");
        generated.add(node);
      });
      const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-twilight-reveal]"));
      const leaves = new Set(targets.filter(node => !node.querySelector("[data-twilight-reveal]")));
      registered.forEach(node => {
        if (!root.contains(node) || !leaves.has(node)) { show(node, true); registered.delete(node); }
      });
      targets.forEach(node => {
        if (!leaves.has(node)) { show(node, true); return; }
        if (registered.has(node)) { return; }
        registered.add(node);
        if (reduced() || !io) { show(node, true); return; }
        if (seen.has(node)) { show(node, true); return; }
        node.setAttribute("data-twilight-pending", "");
        node.dataset.twilightState = "pending";
        io.observe(node);
      });
    };
    const activity = () => {
      if (disposed) { return; }
      if (reduced()) { registered.forEach(node => show(node, true)); paused.clear(); return; }
      if (document.hidden || !opened()) {
        registered.forEach(node => node.getAnimations?.().forEach(effect => {
          if (effect.playState === "running") { effect.pause(); paused.add(effect); }
        }));
        return;
      }
      paused.forEach(effect => { if (effect.playState === "paused") { effect.play(); } });
      paused.clear();
      reached.forEach(node => {
        if (!inViewport(node)) { reached.delete(node); return; }
        show(node);
      });
    };
    const focus = (event: FocusEvent) => {
      let node = event.target as HTMLElement | null;
      while (node && root.contains(node)) {
        if (node.hasAttribute?.("data-twilight-reveal") || node.hasAttribute?.("data-twilight-pending")) { show(node, true); }
        node = node.parentElement;
      }
    };
    const mutations = typeof MutationObserver === "undefined" ? null : new MutationObserver(records => {
      if (records.some(record => [...Array.from(record.addedNodes), ...Array.from(record.removedNodes ?? [])].some(node => node.nodeType === 1))) { refresh(); }
    });
    mutations?.observe(root, { childList: true, subtree: true });
    const gate = typeof MutationObserver === "undefined" ? null : new MutationObserver(activity);
    gate?.observe(html, { attributes: true, attributeFilter: ["data-rimba-opening", "data-rimba-opening-motion"] });
    root.addEventListener("focusin", focus);
    document.addEventListener("visibilitychange", activity);
    media?.addEventListener("change", activity);
    refresh();
    return () => {
      disposed = true;
      registered.forEach(node => {
        cancel(node);
        node.removeAttribute("data-twilight-pending");
        delete node.dataset.twilightShown;
        delete node.dataset.twilightInstant;
        delete node.dataset.twilightState;
      });
      registered.clear(); reached.clear(); paused.clear();
      generated.forEach(node => node.removeAttribute("data-twilight-reveal"));
      io?.disconnect(); mutations?.disconnect(); gate?.disconnect();
      root.removeEventListener("focusin", focus);
      document.removeEventListener("visibilitychange", activity);
      media?.removeEventListener("change", activity);
    };
  }, [mode, animation]);
  return null;
}
