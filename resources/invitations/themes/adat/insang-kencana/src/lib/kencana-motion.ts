const entranceHistory = new WeakMap<HTMLElement, WeakSet<Element>>();

/** Finite reading transitions are independent of the package's ambient effects. */
export function installKencanaMotion(node: HTMLElement, reader: Element | null): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const shell = node.closest("[data-animation]");
  const html = document.documentElement;
  const visited = entranceHistory.get(node) ?? new WeakSet<Element>();
  entranceHistory.set(node, visited);
  let targets: HTMLElement[] = [], disposed = false;
  const permitted = () => shell?.getAttribute("data-animation") !== "off" && !media.matches;
  const opened = () => html.dataset.rimbaOpening !== "closed";
  const observer = new IntersectionObserver(entries => {
    if (disposed || !permitted() || !opened()) return;
    entries.forEach(entry => {
      if (!entry.isIntersecting || visited.has(entry.target)) return;
      const target = entry.target as HTMLElement;
      visited.add(target);
      target.dataset.kencanaState = "shown";
      observer.unobserve(target);
    });
  }, { root: reader, threshold: 0, rootMargin: "0px 0px -20px 0px" });
  function refresh() {
    if (disposed) return;
    observer.disconnect();
    targets = [...node.querySelectorAll<HTMLElement>("[data-kencana-reveal]")].filter(target => {
      const parent = target.parentElement?.closest("[data-kencana-reveal]");
      return !parent || !node.contains(parent);
    });
    targets.forEach((target, index) => {
      if (!permitted()) { target.removeAttribute("data-kencana-state"); return; }
      if (visited.has(target)) return;
      target.style.setProperty("--ik-delay", `${Math.min(index * 100, 400)}ms`);
      target.dataset.kencanaState = "pending";
      if (opened()) observer.observe(target);
    });
  }
  const focus = (event: Event) => {
    const target = (event.target as Element).closest<HTMLElement>("[data-kencana-reveal]");
    if (!target || !node.contains(target)) return;
    visited.add(target); observer.unobserve(target); target.removeAttribute("data-kencana-state");
  };
  const changes = new MutationObserver(refresh);
  changes.observe(node, { childList: true, subtree: true });
  changes.observe(html, { attributes: true, attributeFilter: ["data-rimba-opening"] });
  if (shell) changes.observe(shell, { attributes: true, attributeFilter: ["data-animation"] });
  media.addEventListener("change", refresh);
  node.addEventListener("focusin", focus);
  refresh();
  return () => {
    disposed = true; observer.disconnect(); changes.disconnect();
    media.removeEventListener("change", refresh); node.removeEventListener("focusin", focus);
    targets.forEach(target => {
      target.getAnimations?.().forEach(animation => { if (typeof CSSAnimation !== "undefined" && animation instanceof CSSAnimation && animation.animationName.startsWith("ik-")) animation.cancel(); });
      target.removeAttribute("data-kencana-state"); target.style.removeProperty("--ik-delay");
    });
  };
}
