import { sceneDrift, sceneEntrance } from "./scene-motion";

/** Content, entrance decoration and scroll depth each own a separate element. */
export function installSceneMotion({ reduce, initiallyOpen, seen }: { reduce: boolean; initiallyOpen: boolean; seen: WeakSet<Element> }): () => void {
  const root = document.documentElement;
  const host = document.querySelector<HTMLElement>(".content-scroll");
  if (!host) return () => {};
  const animations = new Map<HTMLElement, Animation>();
  const registered = new WeakSet<Element>();
  const waiting = new Set<HTMLElement>();
  const active = new Set<HTMLElement>();
  const layers = new Map<HTMLElement, HTMLElement[]>();
  const originalTransforms = new Map<HTMLElement, string>();
  const lastDrift = new Map<HTMLElement, number>();
  let frame = 0, refreshFrame = 0, started = false, disposed = false, keyboard = false;
  let opened = initiallyOpen || ["open", "bypass"].includes(root.dataset.rimbaOpening ?? "");
  const supported = typeof IntersectionObserver !== "undefined" && typeof Element.prototype.animate === "function";

  function finish(node: HTMLElement) {
    animations.get(node)?.cancel(); animations.delete(node);
    node.dataset.sceneStatus = "complete";
  }
  function schedule() {
    if (!frame && started && !reduce && !document.hidden) frame = requestAnimationFrame(updateDepth);
  }
  function updateDepth() {
    frame = 0;
    const samples = Array.from(active, section => ({ section, rect: section.getBoundingClientRect() }));
    const viewport = window.innerHeight;
    for (const { section, rect } of samples) {
      for (const layer of layers.get(section) ?? []) {
        const value = keyboard || root.dataset.rimbaAmbient === "off" ? 0 : sceneDrift(rect.top, rect.height, viewport, layer.dataset.sceneParallax ?? "");
        if (Math.abs(value - (lastDrift.get(layer) ?? Infinity)) < 0.2) continue;
        lastDrift.set(layer, value); layer.style.transform = `translate3d(0, ${value.toFixed(2)}px, 0)`;
      }
    }
  }
  function enter(nodes: HTMLElement[]) {
    const samples = nodes.map(node => {
      entrances?.unobserve(node);
      waiting.delete(node);
      const section = node.closest<HTMLElement>("section[id]");
      const bridge = node.closest<HTMLElement>("[data-next-scene]");
      const scene = section?.id ?? bridge?.dataset.nextScene ?? "greeting";
      const base = getComputedStyle(node).transform;
      return { node, scene, base: base === "none" ? "" : base };
    });
    for (const { node, scene, base } of samples) {
      if (seen.has(node)) continue;
      seen.add(node);
      if (reduce || keyboard || node.contains(document.activeElement)) { finish(node); continue; }
      const { keyframes, options } = sceneEntrance(scene, Number(node.dataset.sceneOrder ?? 0), node.dataset.sceneRole, base);
      const animation = node.animate(keyframes, options);
      if (document.timeline?.currentTime !== null && document.timeline?.currentTime !== undefined) animation.startTime = document.timeline.currentTime;
      node.dataset.sceneStatus = "entering"; animations.set(node, animation);
      if (document.hidden) animation.pause();
      void animation.finished.then(() => { if (animations.get(node) === animation) finish(node); }).catch(() => {});
    }
  }
  const entrances = supported ? new IntersectionObserver(entries => {
    enter(entries.filter(entry => entry.isIntersecting).map(entry => entry.target as HTMLElement));
  }, { threshold: 0.01, rootMargin: "0px 0px -6% 0px" }) : null;
  const scenes = supported ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      const section = entry.target as HTMLElement;
      if (entry.isIntersecting) { active.add(section); section.dataset.inview = "true"; }
      else { active.delete(section); section.dataset.inview = "false"; }
    }
    schedule();
  }, { rootMargin: "15% 0px 15% 0px" }) : null;

  function register(node: HTMLElement, order: number, role = "content") {
    if (registered.has(node) || node.matches("style, script, dialog") || node.closest("dialog")) return;
    registered.add(node); node.dataset.sceneOrder = String(order); node.dataset.sceneRole = role;
    if (reduce || !supported || seen.has(node)) { finish(node); return; }
    node.dataset.sceneStatus = "waiting"; waiting.add(node); entrances?.observe(node);
  }
  function discover() {
    if (disposed || !started) return;
    const sections = Array.from(host!.querySelectorAll<HTMLElement>(".snap-section[id]"));
    for (const section of sections) {
      if (!layers.has(section)) scenes?.observe(section);
      const depth = Array.from(section.querySelectorAll<HTMLElement>("[data-scene-parallax]"));
      const bridge = section.previousElementSibling;
      if (bridge?.matches("[data-next-scene]")) depth.push(...bridge.querySelectorAll<HTMLElement>("[data-scene-parallax]"));
      layers.set(section, depth);
      for (const node of depth) if (!originalTransforms.has(node)) originalTransforms.set(node, node.style.transform);
      const shell = section.querySelector<HTMLElement>(".section-shell");
      let portrait = 0;
      Array.from(shell?.children ?? []).forEach((node, index) => {
        if (node.matches(".sb-story-timeline")) Array.from(node.children).forEach((chapter, order) => register(chapter as HTMLElement, order, "chapter"));
        else {
          const role = (node as HTMLElement).dataset.scenePart ?? "content";
          register(node as HTMLElement, role === "portrait" ? portrait++ : index, role);
        }
      });
      section.querySelectorAll<HTMLElement>("[data-scene-decor]").forEach((node, index) => register(node, index, node.dataset.sceneDecor));
      section.dataset.inview = "true";
    }
    host!.querySelectorAll<HTMLElement>("[data-next-scene] [data-scene-decor]").forEach((node, index) => register(node, index % 3, node.dataset.sceneDecor));
    for (const section of layers.keys()) if (!section.isConnected) { layers.delete(section); active.delete(section); scenes?.unobserve(section); }
    for (const node of animations.keys()) if (!node.isConnected) finish(node);
    for (const node of waiting) if (!node.isConnected) { entrances?.unobserve(node); waiting.delete(node); }
    for (const [node, transform] of originalTransforms) if (!node.isConnected) { node.style.transform = transform; originalTransforms.delete(node); lastDrift.delete(node); }
    if (supported && !reduce) {
      const visible = Array.from(waiting).filter(node => {
        const rect = node.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < window.innerHeight * 0.94;
      });
      enter(visible);
    }
    schedule();
  }
  function start() {
    if (started || !opened) return;
    started = true; root.dataset.sbChoreography = "on";
    discover();
  }
  function opening() {
    if (["open", "bypass"].includes(root.dataset.rimbaOpening ?? "")) opened = true;
    start(); schedule();
  }
  function legacyOpening() {
    if (root.dataset.rimbaOpening === "closed") return;
    opened = true; start();
  }
  function visibility() {
    root.dataset.sbHidden = String(document.hidden);
    for (const animation of animations.values()) { if (document.hidden) animation.pause(); else animation.play(); }
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else schedule();
  }
  function focus(event: FocusEvent) {
    for (const node of animations.keys()) if (node.contains(event.target as Node)) finish(node);
  }
  function key(event: KeyboardEvent) {
    if (["Tab", "ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(event.key)) {
      keyboard = true; for (const node of animations.keys()) finish(node); schedule();
    }
  }
  function pointer() { keyboard = false; schedule(); }
  const mutation = typeof MutationObserver === "undefined" ? null : new MutationObserver(records => {
    if (records.some(record => [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)].some(node => node.nodeType === 1)) && !refreshFrame) refreshFrame = requestAnimationFrame(() => { refreshFrame = 0; discover(); });
  });
  mutation?.observe(host, { childList: true, subtree: true });
  const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
  resize?.observe(host);
  window.addEventListener("scroll", schedule, { passive: true }); host.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  document.addEventListener("invitation-open", legacyOpening); document.addEventListener("rimba-ambient-change", opening);
  document.addEventListener("visibilitychange", visibility); document.addEventListener("focusin", focus);
  document.addEventListener("keydown", key); document.addEventListener("pointerdown", pointer); document.addEventListener("wheel", pointer, { passive: true });
  root.dataset.sbHidden = String(document.hidden);
  start();
  return () => {
    disposed = true; mutation?.disconnect(); resize?.disconnect(); entrances?.disconnect(); scenes?.disconnect();
    cancelAnimationFrame(frame); cancelAnimationFrame(refreshFrame);
    for (const node of animations.keys()) finish(node);
    for (const [node, transform] of originalTransforms) node.style.transform = transform;
    window.removeEventListener("scroll", schedule); host.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule);
    document.removeEventListener("invitation-open", legacyOpening); document.removeEventListener("rimba-ambient-change", opening);
    document.removeEventListener("visibilitychange", visibility); document.removeEventListener("focusin", focus);
    document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", pointer); document.removeEventListener("wheel", pointer);
    delete root.dataset.sbChoreography;
    delete root.dataset.sbHidden;
  };
}
