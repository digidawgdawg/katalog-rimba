export const SCENE_EASE = "cubic-bezier(0.23, 1, 0.32, 1)";

const SCENES: Record<string, { x: number; y: number; scale: number; duration: number }> = {
  cover: { x: 0, y: 28, scale: 0.96, duration: 3200 },
  greeting: { x: 0, y: 24, scale: 0.98, duration: 2800 },
  couple: { x: -32, y: 14, scale: 0.97, duration: 3100 },
  lovestory: { x: -24, y: 18, scale: 1, duration: 3000 },
  akad: { x: 0, y: 30, scale: 0.97, duration: 2900 },
  resepsi: { x: -28, y: 12, scale: 0.98, duration: 3000 },
  dresscode: { x: 20, y: 16, scale: 0.985, duration: 3200 },
  gallery: { x: 0, y: 24, scale: 0.98, duration: 3100 },
  video: { x: 0, y: 24, scale: 1.035, duration: 3300 },
  rsvp: { x: 0, y: 14, scale: 1, duration: 2400 },
  gift: { x: 0, y: 18, scale: 1, duration: 2600 },
  rundown: { x: 0, y: 22, scale: 1, duration: 2800 },
  turut: { x: 0, y: 18, scale: 1, duration: 2700 },
  closing: { x: 0, y: 24, scale: 0.96, duration: 3400 },
};

export function sceneEntrance(scene: string, index: number, role = "content", base = "") {
  const recipe = SCENES[scene] ?? SCENES.greeting;
  const landscape = role === "landscape";
  const decoration = role !== "content" && role !== "portrait" && role !== "chapter" && role !== "film";
  const side = index % 2 ? -1 : 1;
  const x = decoration ? (role.includes("left") || role === "tl" || role === "bl" ? -28 : role.includes("right") || role === "tr" || role === "br" ? 28 : 0) : recipe.x * side;
  const y = landscape ? 0 : decoration ? (["arch", "tl", "tr"].includes(role) ? -30 : 24) : recipe.y;
  const scale = landscape ? 1.08 : decoration ? 0.94 : recipe.scale;
  return {
    keyframes: [
      { opacity: landscape ? 0.6 : decoration ? 0 : 0.18, transform: `translate3d(${x}px, ${y}px, 0) scale(${scale}) ${base}`.trim() },
      { opacity: 1, transform: `translate3d(0, 0, 0) scale(1) ${base}`.trim() },
    ],
    options: { duration: landscape ? 4000 : decoration ? 3600 : recipe.duration, delay: Math.min(index, 3) * 65, easing: SCENE_EASE, fill: "backwards" as FillMode },
  };
}

export function sceneDrift(top: number, height: number, viewport: number, layer: string): number {
  const progress = Math.min(1, Math.max(0, (viewport - top) / Math.max(1, viewport + height)));
  const distance = layer === "background" ? 48 : layer === "passage" ? -34 : -20;
  return (progress - 0.5) * distance;
}
