export function warisanEffectsAllowed(mode: string, premium: boolean | undefined, animation?: boolean | null): boolean {
  return (mode === "catalog" || mode === "public") && premium === true && animation !== false;
}

/** Only the new decorative overlay is controlled; native reading and existing content stay untouched. */
export function installKencanaEffects(shell: HTMLElement, enabled: boolean): () => void {
  const pane = shell.querySelector<HTMLElement>("[data-scroll-reader]");
  const html = document.documentElement;
  const sections = [...shell.querySelectorAll<HTMLElement>(".master-slide")];
  let disposed = false;
  const stop = () => { shell.dataset.ikEffects = "paused"; };
  if (!enabled || !pane || typeof IntersectionObserver === "undefined" || typeof MutationObserver === "undefined") {
    stop();
    return () => { delete shell.dataset.ikEffects; };
  }
  const playing = new Set<HTMLElement>();
  const visible = () => {
    const frame = pane.getBoundingClientRect();
    if (frame.width <= 0 || frame.height <= 0) return false;
    return sections.some(section => {
      const box = section.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && box.bottom > frame.top && box.top < frame.bottom && box.right > frame.left && box.left < frame.right;
    });
  };
  const busy = () => [...shell.querySelectorAll<HTMLVideoElement>("video")].some(video => !video.error && !video.paused && !video.ended);
  function update() {
    if (disposed) return;
    const running = html.dataset.rimbaOpening !== "closed" && !document.hidden && !shell.querySelector("dialog[open]") && playing.size === 0 && !busy() && visible();
    shell.dataset.ikEffects = running ? "running" : "paused";
  }
  const media = (event: Event) => {
    const target = event.target as HTMLElement | null;
    if (target?.tagName !== "VIDEO" || !shell.contains(target)) return;
    if (event.type === "play") playing.add(target);
    else playing.delete(target);
    update();
  };
  const observer = new IntersectionObserver(update, {root: pane, threshold: 0});
  sections.forEach(section => observer.observe(section));
  const opening = new MutationObserver(update);
  opening.observe(html, {attributes: true, attributeFilter: ["data-rimba-opening"]});
  const dialogs = new MutationObserver(update);
  dialogs.observe(shell, {subtree: true, attributes: true, attributeFilter: ["open"]});
  const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
  resize?.observe(pane);
  document.addEventListener("visibilitychange", update);
  document.addEventListener("invitation-open", update);
  window.addEventListener("resize", update);
  const mediaEvents = ["play", "pause", "ended", "error", "emptied"];
  mediaEvents.forEach(type => shell.addEventListener(type, media, true));
  update();
  return () => {
    disposed = true;
    observer.disconnect(); opening.disconnect(); dialogs.disconnect(); resize?.disconnect();
    document.removeEventListener("visibilitychange", update);
    document.removeEventListener("invitation-open", update);
    window.removeEventListener("resize", update);
    mediaEvents.forEach(type => shell.removeEventListener(type, media, true));
    playing.clear();
    delete shell.dataset.ikEffects;
  };
}
