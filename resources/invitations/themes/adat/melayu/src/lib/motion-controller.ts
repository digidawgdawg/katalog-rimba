export type MotionLevel = "off" | "reduced" | "full";
export type MotionChoice = "reduced" | "full" | null;
const entranceHistory = new WeakMap<HTMLElement, WeakSet<HTMLElement>>();

export function motionLevel(mode: string, allowed: boolean, reduced: boolean, choice: MotionChoice): MotionLevel {
  if (!allowed) return "off";
  return (mode === "catalog" ? choice : null) ?? (reduced ? "reduced" : "full");
}

/** Own the visual leaves only; the reader, forms and lightbox ancestors remain stationary. */
export function installMelayuMotion(shell: HTMLElement, options: {level: MotionLevel; rich: boolean}): () => void {
  const pane = shell.querySelector<HTMLElement>("[data-scroll-reader]");
  if (!pane) return () => {};
  const html = document.documentElement;
  const sections = [...shell.querySelectorAll<HTMLElement>(".master-slide")];
  const automatic: HTMLElement[] = [];
  shell.querySelectorAll<HTMLElement>(".ml-video-section h2,.ml-rsvp-section h2,.mb-form-note").forEach(target => {
    if (!target.hasAttribute("data-ml-reveal")) {
      target.setAttribute("data-ml-reveal", target.matches("h2") ? "heading" : "copy");
      automatic.push(target);
    }
  });
  const targets = [...shell.querySelectorAll<HTMLElement>("[data-ml-reveal]")];
  const layers = [...shell.querySelectorAll<HTMLElement>("[data-ml-depth]")];
  const originalTransforms = new Map(layers.map(layer => [layer, layer.style.getPropertyValue("transform")]));
  const visible = new Set<HTMLElement>();
  const shown = entranceHistory.get(shell) ?? new WeakSet<HTMLElement>();
  entranceHistory.set(shell, shown);
  let leafObserver: IntersectionObserver | null = null;
  let sceneObserver: IntersectionObserver | null = null;
  let frame: number | null = null;
  let revealFrame: number | null = null;
  let ready = false;
  let videoPlaying = false;
  let destroyed = false;

  const opened = () => html.dataset.rimbaOpening !== "closed";
  const modalOpen = () => Boolean(shell.querySelector("dialog[open]"));
  const bounds = () => pane.getBoundingClientRect();
  const hasSize = () => { const box = bounds(); return box.width > 0 && box.height > 0; };
  const intersects = (target: HTMLElement) => {
    const root = bounds(), box = target.getBoundingClientRect();
    const section = target.closest<HTMLElement>(".master-slide")?.getBoundingClientRect();
    const top = Math.max(root.top, section?.top ?? root.top), bottom = Math.min(root.bottom, section?.bottom ?? root.bottom);
    const left = Math.max(root.left, section?.left ?? root.left), right = Math.min(root.right, section?.right ?? root.right);
    return box.width > 0 && box.height > 0 && top < bottom && left < right && box.bottom > top && box.top < bottom && box.right > left && box.left < right;
  };
  const restoreLayers = () => layers.forEach(layer => {
    const previous = originalTransforms.get(layer);
    if (previous) layer.style.setProperty("transform", previous);
    else layer.style.removeProperty("transform");
  });
  const finish = (target: HTMLElement) => {
    if (destroyed || !ready || document.hidden || !opened() || modalOpen() || videoPlaying || !intersects(target) || shown.has(target)) return;
    shown.add(target);
    target.setAttribute("data-ml-reveal-state", "shown");
    leafObserver?.unobserve(target);
  };

  function updateAmbient() {
    if (destroyed) return;
    shell.dataset.mlPaused = String(document.hidden || modalOpen() || videoPlaying || !opened());
    const running = options.level === "full" && options.rich && opened() && !document.hidden && !modalOpen() && !videoPlaying && visible.size > 0 && ready;
    shell.dataset.mlAmbient = running ? "running" : "paused";
    sections.forEach(section => section.setAttribute("data-ml-scene-active", String(running && visible.has(section))));
    if (!running) {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      restoreLayers();
    }
  }

  function depth() {
    frame = null;
    if (shell.dataset.mlAmbient !== "running") return;
    const root = bounds(), center = root.top + root.height / 2;
    layers.forEach(layer => {
      const section = layer.closest<HTMLElement>(".master-slide");
      if (!section || !visible.has(section)) return;
      const box = section.getBoundingClientRect();
      const distance = Math.max(-1, Math.min(1, (center - (box.top + box.height / 2)) / Math.max(root.height, 1)));
      const offset = distance * (layer.dataset.mlDepth === "canopy" ? 12 : -16);
      layer.style.setProperty("transform", `translate3d(0,${offset.toFixed(2)}px,0)`);
    });
  }
  function scheduleDepth() {
    if (shell.dataset.mlAmbient === "running" && frame === null) frame = requestAnimationFrame(depth);
  }

  function initialize() {
    if (destroyed) return;
    const supported = typeof IntersectionObserver !== "undefined" && typeof MutationObserver !== "undefined";
    const canRun = options.level !== "off" && supported && opened() && hasSize();
    shell.dataset.mlMotion = canRun ? options.level : "off";
    shell.dataset.mlRich = String(options.rich);
    if (!canRun) {
      leafObserver?.disconnect(); sceneObserver?.disconnect(); visible.clear();
      targets.forEach(target => { target.removeAttribute("data-ml-reveal-state"); target.style.removeProperty("--ml-delay"); });
      ready = false;
      updateAmbient();
      return;
    }
    if (!ready) {
      ready = true;
      visible.clear();
      leafObserver?.disconnect();
      sceneObserver?.disconnect();
      leafObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => { if (entry.isIntersecting) finish(entry.target as HTMLElement); });
      }, {root: pane, threshold: 0, rootMargin: "0px 0px -20px 0px"});
      sceneObserver = new IntersectionObserver(entries => {
        if (destroyed || !ready) return;
        entries.forEach(entry => {
          const section = entry.target as HTMLElement;
          if (intersects(section)) visible.add(section);
          else {
            visible.delete(section);
            section.querySelectorAll<HTMLElement>("[data-ml-depth]").forEach(layer => layer.style.removeProperty("transform"));
          }
        });
        updateAmbient();
        scheduleDepth();
      }, {root: pane, threshold: 0});
      sections.forEach(section => {
        if (intersects(section)) visible.add(section);
        sceneObserver?.observe(section);
      });
      const steps = new Map<Element | null, number>();
      targets.forEach(target => {
        const section = target.closest(".master-slide");
        const step = steps.get(section) ?? 0;
        target.style.setProperty("--ml-delay", `${Math.min(step, 4) * 60}ms`);
        steps.set(section, step + 1);
        if (shown.has(target)) target.setAttribute("data-ml-reveal-state", "complete");
        else {
          target.setAttribute("data-ml-reveal-state", "pending");
          leafObserver?.observe(target);
        }
      });
    }
    if (revealFrame === null) revealFrame = requestAnimationFrame(() => {
      revealFrame = null;
      if (destroyed || !ready) return;
      targets.filter(intersects).forEach(finish);
    });
    visible.clear();
    sections.filter(intersects).forEach(section => visible.add(section));
    updateAmbient();
    scheduleDepth();
  }

  const focus = (event: FocusEvent) => {
    const element = event.target as HTMLElement | null;
    const target = element?.closest<HTMLElement>("[data-ml-reveal]");
    if (target && ready && opened()) {
      target.setAttribute("data-ml-focus", "instant");
      shown.add(target);
      target.setAttribute("data-ml-reveal-state", "shown");
      leafObserver?.unobserve(target);
    }
  };
  const visibility = () => { if (!document.hidden) initialize(); updateAmbient(); scheduleDepth(); };
  const startVideo = () => { videoPlaying = true; updateAmbient(); };
  const stopVideo = () => { videoPlaying = false; initialize(); };
  const mediaPlay = (event: Event) => {
    const target = event.target as HTMLElement | null;
    if (target?.tagName === "VIDEO" && shell.contains(target)) startVideo();
  };
  const mediaStop = (event: Event) => {
    const target = event.target as HTMLElement | null;
    if (target?.tagName === "VIDEO" && shell.contains(target)) stopVideo();
  };
  const opening = typeof MutationObserver === "undefined" ? null : new MutationObserver(initialize);
  const dialogs = typeof MutationObserver === "undefined" ? null : new MutationObserver(initialize);
  const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(initialize);
  opening?.observe(html, {attributes: true, attributeFilter: ["data-rimba-opening"]});
  dialogs?.observe(shell, {subtree: true, attributes: true, attributeFilter: ["open"]});
  resize?.observe(pane);
  pane.addEventListener("scroll", scheduleDepth, {passive: true});
  shell.addEventListener("focusin", focus);
  shell.addEventListener("play", mediaPlay, true);
  ["pause", "ended", "error", "emptied"].forEach(type => shell.addEventListener(type, mediaStop, true));
  document.addEventListener("invitation-open", initialize);
  document.addEventListener("visibilitychange", visibility);
  document.addEventListener("invitation-video-play", startVideo);
  document.addEventListener("invitation-video-stop", stopVideo);
  window.addEventListener("resize", initialize);
  initialize();
  return () => {
    destroyed = true;
    leafObserver?.disconnect(); sceneObserver?.disconnect(); opening?.disconnect(); dialogs?.disconnect(); resize?.disconnect();
    if (frame !== null) cancelAnimationFrame(frame);
    if (revealFrame !== null) cancelAnimationFrame(revealFrame);
    pane.removeEventListener("scroll", scheduleDepth);
    shell.removeEventListener("focusin", focus);
    shell.removeEventListener("play", mediaPlay, true);
    ["pause", "ended", "error", "emptied"].forEach(type => shell.removeEventListener(type, mediaStop, true));
    document.removeEventListener("invitation-open", initialize);
    document.removeEventListener("visibilitychange", visibility);
    document.removeEventListener("invitation-video-play", startVideo);
    document.removeEventListener("invitation-video-stop", stopVideo);
    window.removeEventListener("resize", initialize);
    targets.forEach(target => { target.removeAttribute("data-ml-reveal-state"); target.removeAttribute("data-ml-focus"); target.style.removeProperty("--ml-delay"); });
    automatic.forEach(target => target.removeAttribute("data-ml-reveal"));
    sections.forEach(section => section.removeAttribute("data-ml-scene-active"));
    restoreLayers();
    delete shell.dataset.mlMotion; delete shell.dataset.mlRich; delete shell.dataset.mlAmbient; delete shell.dataset.mlPaused;
  };
}
