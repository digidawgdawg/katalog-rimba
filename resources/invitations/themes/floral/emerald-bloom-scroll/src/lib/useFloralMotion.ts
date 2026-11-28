import { useEffect, type RefObject } from "react";

/** Decorative accents run only while their own section is visible. */
export function useFloralMotion(root: RefObject<HTMLElement | null>, enabled: boolean, sectionKey = "") {
  useEffect(() => {
    const shell = root.current;
    const reader = shell?.querySelector<HTMLElement>(".eb-scroll");
    if (!shell || !reader) return;
    const canopies = [...shell.querySelectorAll<HTMLElement>(".eb-art-canopy,.eb-art-frame,.eb-atelier-flower,[data-emerald-florals]")];
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const visible = new Set<Element>();
    const update = () => {
      for (const canopy of canopies) {
        canopy.setAttribute("data-floral-running", String(enabled && !media.matches && !document.hidden && document.documentElement?.dataset.rimbaOpening !== "closed" && document.documentElement?.dataset.rimbaAmbient !== "off" && shell.getAttribute?.("data-floral-paused") !== "true" && !shell.querySelector("dialog[open]") && visible.has(canopy)));
      }
    };
    const observer = enabled && typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      update();
    }, { root: reader, threshold: 0 }) : null;
    canopies.forEach(canopy => observer?.observe(canopy));
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(entries => {
      for (const entry of entries) {
        (entry.target as HTMLElement).style.setProperty("--eb-floral-duration", `${Math.max(22, Math.min(88, entry.contentRect.height / 32)).toFixed(1)}s`);
      }
    });
    canopies.forEach(canopy => resize?.observe(canopy));
    const dialogs = typeof MutationObserver === "undefined" ? null : new MutationObserver(update);
    dialogs?.observe(shell, { attributes: true, attributeFilter: ["open","data-floral-paused"], subtree: true });
    update();
    media.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    document.addEventListener("rimba-ambient-change", update);
    return () => {
      observer?.disconnect();
      resize?.disconnect();
      dialogs?.disconnect();
      media.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      document.removeEventListener("rimba-ambient-change", update);
      canopies.forEach(canopy => { canopy.removeAttribute("data-floral-running"); canopy.style?.removeProperty("--eb-floral-duration"); });
    };
  }, [root, enabled, sectionKey]);
}
