type Strip = { viewport: HTMLElement; track: HTMLElement; group: HTMLElement; copies: HTMLElement[]; width: number; animation: Animation | null; started: boolean };

function offsetX(element: HTMLElement): number {
  const transform = getComputedStyle(element).transform;
  const values = transform.match(/matrix(3d)?\(([^)]+)\)/);
  return values ? Number(values[2].split(",")[values[1] ? 12 : 4]) || 0 : 0;
}

/** Compositor motion yields to native exploration; no scroll events or animation frames update React. */
export function attachFilmstripMotion(root: HTMLElement, enabled: boolean) {
  const strips: Strip[] = Array.from(root.querySelectorAll<HTMLElement>("[data-filmstrip-row]")).map(viewport => ({
    viewport,
    track: viewport.querySelector<HTMLElement>("[data-filmstrip-track]")!,
    group: viewport.querySelector<HTMLElement>("[data-filmstrip-group]")!,
    copies: Array.from(viewport.querySelectorAll<HTMLElement>("[data-filmstrip-copy]")),
    width: 0,
    animation: null,
    started: false,
  }));
  let visible = false, hovered = false, modalOpen = false, exploring = false, keyboardFocus = false, keyboardMode = false, destroyed = false;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  let gesture: { strip: Strip; x: number; y: number; left: number; pointer: number; mouse: boolean } | null = null;
  let dragged = false;
  const motionAvailable = enabled && typeof IntersectionObserver !== "undefined" && strips.every(strip => typeof strip.track.animate === "function");
  const gateOpen = () => document.documentElement.getAttribute("data-rimba-opening") !== "closed";
  const canRun = () => !destroyed && motionAvailable && visible && gateOpen() && !document.hidden && !hovered && !modalOpen && !keyboardFocus && !exploring;
  const clearIdle = () => { if (idleTimer !== undefined) { clearTimeout(idleTimer); idleTimer = undefined; } };
  const native = (strip: Strip) => {
    if (!strip.animation) { return; }
    const offset = offsetX(strip.track);
    strip.animation.cancel();
    strip.animation = null;
    strip.viewport.scrollLeft -= offset;
  };
  const explore = () => {
    clearIdle();
    strips.forEach(native);
    exploring = true;
  };
  const update = () => {
    strips.forEach((strip, index) => {
      if (canRun() && strip.group.children.length > 1 && strip.width > strip.viewport.clientWidth + 1 && !strip.animation) {
        const offset = strip.viewport.scrollLeft % strip.width;
        const start = index === 0 ? offset : offset + strip.width;
        const end = index === 0 ? offset + strip.width : offset;
        strip.animation = strip.track.animate([
          { transform: `translate3d(${-start}px,0,0)` },
          { transform: `translate3d(${-end}px,0,0)` },
        ], { duration: strip.width / 15 * 1000, iterations: Infinity, easing: "linear", delay: !strip.started && index === 1 ? 1200 : 0, fill: "both" });
        strip.started = true;
        strip.viewport.scrollLeft = 0;
      }
      if (strip.animation) {
        if (canRun()) { strip.animation.play(); } else { strip.animation.pause(); }
      }
    });
  };
  const scheduleIdle = () => {
    clearIdle();
    if (destroyed || gesture || !exploring) { return; }
    idleTimer = setTimeout(() => {
      idleTimer = undefined;
      if (destroyed) { return; }
      // Clear manual mode before scrollLeft changes, so synthetic scroll events
      // from resuming cannot start another idle cycle.
      exploring = false;
      update();
    }, 1200);
  };
  const measure = () => {
    if (destroyed) { return; }
    let moving = false;
    strips.forEach(strip => {
      native(strip);
      strip.width = strip.group.getBoundingClientRect().width;
      const overflow = motionAvailable && strip.group.children.length > 1 && strip.width > strip.viewport.clientWidth + 1;
      strip.copies.forEach(copy => { copy.hidden = !overflow; });
      moving ||= overflow;
    });
    root.setAttribute("data-filmstrip-motion", String(moving));
    update();
  };
  const activity = () => update();
  const observer = motionAvailable ? new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    update();
  }, { root: root.closest(".snap-container"), rootMargin: "0px 0px -12% 0px", threshold: 0.01 }) : null;
  observer?.observe(root);
  const gate = motionAvailable ? new MutationObserver(activity) : null;
  gate?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-rimba-opening"] });
  const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
  strips.forEach(strip => { resize?.observe(strip.viewport); resize?.observe(strip.group); });

  const enter = () => { if (matchMedia("(hover: hover) and (pointer: fine)").matches) { hovered = true; update(); } };
  const leave = () => { hovered = false; update(); };
  const focus = (event: Event) => {
    const target = event.target as HTMLElement;
    const viewport = target.closest<HTMLElement>("[data-filmstrip-row]");
    if (viewport) {
      explore();
      keyboardFocus = keyboardMode || target.matches(":focus-visible");
      if (target.matches("[data-photo]")) { viewport.scrollLeft = Math.max(0, target.offsetLeft - (viewport.clientWidth - target.offsetWidth) / 2); }
      if (!keyboardFocus) { scheduleIdle(); }
    }
  };
  const blur = (event: FocusEvent) => {
    const next = event.relatedTarget as HTMLElement | null;
    if (!next || !root.contains(next) || !next.closest("[data-filmstrip-row]")) {
      keyboardFocus = false;
      scheduleIdle();
    }
  };
  const key = (event: KeyboardEvent) => {
    keyboardMode = true;
    if ((event.target as HTMLElement)?.closest?.("[data-filmstrip-row]")) { keyboardFocus = true; explore(); }
  };
  const pointerMode = () => { keyboardMode = false; };
  const scroll = () => { if (exploring) { scheduleIdle(); } };
  const down = (event: PointerEvent) => {
    if (event.isPrimary === false) { return; }
    dragged = false;
    keyboardMode = false;
    keyboardFocus = false;
    const viewport = (event.target as HTMLElement).closest("[data-filmstrip-row]");
    const strip = strips.find(item => item.viewport === viewport);
    if (!strip || (event.pointerType === "mouse" && event.button !== 0)) { return; }
    explore();
    gesture = { strip, x: event.clientX, y: event.clientY, left: strip.viewport.scrollLeft, pointer: event.pointerId, mouse: event.pointerType === "mouse" };
  };
  const move = (event: PointerEvent) => {
    if (!gesture) { return; }
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      dragged = true;
      if (gesture.mouse) {
        gesture.strip.viewport.setPointerCapture(gesture.pointer);
        gesture.strip.viewport.scrollLeft = gesture.left - dx;
        event.preventDefault();
      }
    }
  };
  const release = (event?: PointerEvent) => {
    if (!gesture || (event && event.pointerId !== gesture.pointer)) { return; }
    if (gesture?.strip.viewport.hasPointerCapture(gesture.pointer)) { gesture.strip.viewport.releasePointerCapture(gesture.pointer); }
    gesture = null;
    scheduleIdle();
  };
  const click = (event: Event) => {
    if (dragged) { event.preventDefault(); event.stopPropagation(); dragged = false; }
  };
  const listeners: [string, EventListener][] = [
    ["pointerenter", enter], ["pointerleave", leave], ["focusin", focus], ["focusout", blur as EventListener],
    ["pointerdown", down as EventListener], ["pointermove", move as EventListener],
    ["pointerup", release as EventListener], ["pointercancel", release as EventListener],
  ];
  listeners.forEach(([name, listener]) => root.addEventListener(name, listener));
  root.addEventListener("click", click, true);
  root.addEventListener("scroll", scroll, true);
  document.addEventListener("visibilitychange", activity);
  document.addEventListener("keydown", key);
  document.addEventListener("pointerdown", pointerMode);
  document.addEventListener("pointerup", release);
  document.addEventListener("pointercancel", release);
  measure();
  return {
    setModalOpen(value: boolean) { modalOpen = value; if (!value) { scheduleIdle(); } update(); },
    destroy() {
      destroyed = true;
      release();
      clearIdle();
      strips.forEach(native);
      observer?.disconnect(); gate?.disconnect(); resize?.disconnect();
      listeners.forEach(([name, listener]) => root.removeEventListener(name, listener));
      root.removeEventListener("click", click, true);
      root.removeEventListener("scroll", scroll, true);
      document.removeEventListener("visibilitychange", activity);
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", pointerMode);
      document.removeEventListener("pointerup", release);
      document.removeEventListener("pointercancel", release);
    },
  };
}
