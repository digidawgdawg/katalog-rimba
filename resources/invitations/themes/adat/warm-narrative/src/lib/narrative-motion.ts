const readerHistory = new WeakMap<HTMLElement, WeakSet<HTMLElement>>();

/** One reader observer; persistent DOM identity keeps edits and preference changes from replaying entrances. */
export function attachNarrativeMotion(root: HTMLElement, enabled: boolean): () => void {
  const shown = readerHistory.get(root) ?? new WeakSet<HTMLElement>();
  readerHistory.set(root, shown);
  if (!enabled || typeof IntersectionObserver === "undefined" || typeof MutationObserver === "undefined") {
    root.querySelectorAll<HTMLElement>("[data-warm-reveal], [data-warm-scene]").forEach(element => shown.add(element));
    root.setAttribute("data-warm-running", "false");
    return () => root.removeAttribute("data-warm-running");
  }

  const registered = new Set<HTMLElement>();
  const reached = new Set<HTMLElement>();
  const visible = new Set<HTMLElement>();
  const depths = new Set<HTMLElement>();
  let playing = false, frame: number | null = null;
  const canRun = () => document.documentElement.getAttribute("data-rimba-opening") !== "closed" && !document.hidden && !playing && !root.querySelector?.("dialog[open]");
  const depthAllowed = () => document.documentElement.getAttribute("data-rimba-decorations") !== "off";
  const ambient = (element: HTMLElement) => element.hasAttribute("data-warm-ambient") || element.hasAttribute("data-warm-parallax");
  const measureDepth = () => {
    frame = null;
    if (!canRun() || !depthAllowed()) return;
    const viewport = root.getBoundingClientRect(), height = viewport.bottom - viewport.top;
    if (!height) return;
    const scenes = new Map<HTMLElement, DOMRect>();
    const changes = [...depths].map(element => {
      const scene = element.closest<HTMLElement>("[data-warm-scene]") ?? element;
      if (!scenes.has(scene)) scenes.set(scene, scene.getBoundingClientRect());
      const bounds = scenes.get(scene)!, range = Number(element.getAttribute("data-warm-parallax"));
      const progress = Math.max(0, Math.min(1, (viewport.bottom - bounds.top) / (height + bounds.bottom - bounds.top)));
      return { element, value: `translate3d(0,${(range * (1 - progress * 2)).toFixed(2)}px,0)` };
    });
    changes.forEach(({ element, value }) => element.style.setProperty("transform", value));
  };
  const scheduleDepth = () => {
    if (canRun() && depthAllowed() && depths.size && frame === null) frame = requestAnimationFrame(measureDepth);
  };
  const reveal = (element: HTMLElement) => {
    if (!canRun() || shown.has(element)) { return; }
    element.setAttribute("data-warm-state", "shown");
    shown.add(element);
    reached.delete(element);
    if (!ambient(element)) observer.unobserve(element);
  };
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        visible.add(entry.target as HTMLElement);
        if ((entry.target as HTMLElement).hasAttribute("data-warm-parallax")) depths.add(entry.target as HTMLElement);
        if ((entry.target as HTMLElement).hasAttribute("data-warm-scene")) {
          // All artwork shares the scene-entry clock; the foreground never waits
          // for its own scroll intersection to restart a delayed sequence.
          (entry.target as HTMLElement).querySelectorAll<HTMLElement>("[data-warm-layer][data-warm-reveal]").forEach(element => { reached.add(element); reveal(element); });
          shown.add(entry.target as HTMLElement);
          observer.unobserve(entry.target);
        }
        if ((entry.target as HTMLElement).hasAttribute("data-warm-reveal")) {
          reached.add(entry.target as HTMLElement);
          reveal(entry.target as HTMLElement);
        }
      } else {
        reached.delete(entry.target as HTMLElement);
        visible.delete(entry.target as HTMLElement);
        depths.delete(entry.target as HTMLElement);
      }
      if (ambient(entry.target as HTMLElement)) (entry.target as HTMLElement).setAttribute("data-warm-active", String(entry.isIntersecting && canRun()));
    });
    scheduleDepth();
  }, { root, rootMargin: "0px 0px -12% 0px", threshold: 0.01 });

  const refresh = () => {
    root.querySelectorAll<HTMLElement>("[data-warm-scene], [data-warm-reveal], [data-warm-ambient], [data-warm-parallax], [data-gallery-track] > button").forEach(element => {
      if (registered.has(element)) { if (ambient(element)) observer.observe(element); return; }
      registered.add(element);
      if (element.hasAttribute("data-warm-scene")) {
        if (!shown.has(element)) observer.observe(element);
        return;
      }
      if (!element.hasAttribute("data-warm-reveal") && !ambient(element)) {
        element.setAttribute("data-warm-reveal", "photo");
        element.setAttribute("data-warm-step", String(Number(element.getAttribute("data-photo") ?? 0) % 3));
      }
      const scene = element.hasAttribute("data-warm-layer") ? element.closest?.<HTMLElement>("[data-warm-scene]") : null;
      if (scene && shown.has(scene)) shown.add(element);
      if (element.hasAttribute("data-warm-reveal")) element.setAttribute("data-warm-state", shown.has(element) ? element.getAttribute("data-warm-state") === "shown" ? "shown" : "instant" : "pending");
      if (ambient(element)) element.setAttribute("data-warm-active", "false");
      if ((!shown.has(element) && !element.hasAttribute("data-warm-layer")) || ambient(element)) observer.observe(element);
    });
    // Detached virtualized ornaments should never accumulate in this controller.
    registered.forEach(element => {
      if (!root.contains(element)) {
        observer.unobserve(element);
        registered.delete(element);
        reached.delete(element);
        visible.delete(element); depths.delete(element);
      }
    });
  };
  const activity = () => {
    root.setAttribute("data-warm-running", String(canRun()));
    registered.forEach(element => { if (ambient(element)) element.setAttribute("data-warm-active", String(canRun() && visible.has(element))); });
    if (!depthAllowed()) registered.forEach(element => { if (element.hasAttribute("data-warm-parallax")) element.style.removeProperty("transform"); });
    if (canRun()) { reached.forEach(reveal); }
    scheduleDepth();
  };
  const focus = (event: Event) => {
    const target = event.target as HTMLElement;
    const element = target.closest<HTMLElement>("[data-warm-reveal]");
    if (element && root.contains(element)) { reveal(element); }
  };
  const gate = new MutationObserver(activity);
  gate.observe(document.documentElement, { attributes: true, attributeFilter: ["data-rimba-opening", "data-rimba-decorations"] });
  gate.observe(root, { subtree: true, attributes: true, attributeFilter: ["open"] });
  const content = new MutationObserver(refresh);
  content.observe(root, { childList: true, subtree: true });
  document.addEventListener("visibilitychange", activity);
  const play = () => { playing = true; activity(); }, stop = () => { playing = false; activity(); };
  document.addEventListener("invitation-video-play", play);
  document.addEventListener("invitation-video-stop", stop);
  root.addEventListener("scroll", scheduleDepth, { passive: true });
  root.addEventListener("focusin", focus);
  refresh();
  activity();
  return () => {
    observer.disconnect();
    gate.disconnect();
    content.disconnect();
    document.removeEventListener("visibilitychange", activity);
    document.removeEventListener("invitation-video-play", play);
    document.removeEventListener("invitation-video-stop", stop);
    root.removeEventListener("scroll", scheduleDepth);
    if (frame !== null) cancelAnimationFrame(frame);
    root.removeEventListener("focusin", focus);
    registered.forEach(element => { element.removeAttribute("data-warm-state"); element.removeAttribute("data-warm-active"); if (element.hasAttribute("data-warm-parallax")) element.style.removeProperty("transform"); });
    root.removeAttribute("data-warm-running");
  };
}
