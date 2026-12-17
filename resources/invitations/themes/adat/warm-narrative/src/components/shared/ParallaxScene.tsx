"use client";

import type { CSSProperties, ReactNode, SyntheticEvent } from "react";
import NarrativeBotanicals from "./NarrativeBotanicals";
import { orderNarrativeLayers } from "./sceneFrame";

export interface ParallaxLayer {
  src: string;
  colorRole?: 'bg' | 'surface' | 'floral' | 'frame';
  depth: number;
  opacity?: number;
  priority?: boolean;
  zIndex?: number;
  /** Entrance duration in seconds; stagger is assigned back to front by the scene. */
  enterDuration?: number;
  enterDelay?: number;
  wind?: false | { motion?: "sway" | "float"; amp?: number; durationSec?: number; driftPx?: number };
  overhang?: boolean;
  objectFit?: CSSProperties["objectFit"];
  objectPosition?: string;
  box?: {
    width?: string; height?: string; top?: string; bottom?: string; left?: string; right?: string;
    flipX?: boolean; rotate?: number; enterX?: number; enterY?: number;
  };
}

function Layer({ layer, order, delay }: { layer: ParallaxLayer; order: number; delay: number }) {
  const box = layer.box;
  // Scroll parallax is retired: moving dozens of painted layers on every scroll frame made the reader stutter.
  // Depth now only shapes each ornament's breeze, and the paper stays still under the copy.
  const range = 0;
  const heightDriven = box?.height !== undefined && box.width === undefined;
  const wind = typeof layer.wind === "object" ? layer.wind : {};
  const windMotion = wind.motion ?? (box?.width === "100%" ? "float" : "sway");
  const windOn = Boolean(box && layer.wind !== false);
  const windStyle: CSSProperties = {
    width: heightDriven ? "auto" : "100%", height: heightDriven || !box ? "100%" : "auto",
    opacity: layer.opacity ?? 1,
    ["--wind-origin" as string]: `${box?.left !== undefined ? "left" : box?.right !== undefined ? "right" : "center"} ${box?.top !== undefined ? "top" : box?.bottom !== undefined ? "bottom" : "center"}`,
    ["--wind-amp" as string]: `${wind.amp ?? Math.min(2, 0.8 + layer.depth * 9)}deg`,
    ["--wind-drift" as string]: `${wind.driftPx ?? Math.round(2 + layer.depth * 20)}px`,
    ["--wind-dur" as string]: `${wind.durationSec ?? 6.5 + ((order * 37) % 45) / 10}s`,
    ["--wind-delay" as string]: "calc(var(--warm-enter-duration, var(--warm-ornament-duration)) + var(--warm-delay, 0ms))",
  };
  const entryStyle: CSSProperties = {
    position: "absolute", zIndex: layer.zIndex ?? (box ? 1 : 0), pointerEvents: "none",
    ["--warm-delay" as string]: `${delay}ms`,
    ...(layer.enterDuration ? { ["--warm-enter-duration" as string]: `${layer.enterDuration}s` } : {}),
    ...(box ? { top: box.top, bottom: box.bottom, left: box.left, right: box.right, width: box.width ?? "auto", height: box.height ?? "auto" } : { inset: 0 }),
  };
  const imageStyle: CSSProperties = box ? {
    display: "block", width: heightDriven ? "auto" : "100%", height: heightDriven ? "100%" : "auto",
    transform: `scaleX(${box.flipX ? -1 : 1}) rotate(${box.rotate ?? 0}deg)`,
  } : {
    position: "absolute", left: 0, top: -(range + 2), width: "100%", height: `calc(100% + ${(range + 2) * 2}px)`,
    objectFit: layer.objectFit ?? "cover", objectPosition: layer.objectPosition ?? "center",
  };
  return <div className="warm-scene-layer" data-warm-layer={order} data-warm-reveal={box ? box.right !== undefined ? "ornament-right" : "ornament-left" : "backdrop"} style={entryStyle}>
    <div className={windOn ? windMotion === "float" ? "ambient-float" : "ambient-wind" : undefined} data-warm-ambient={windOn ? "true" : undefined} style={windStyle}>
      <div data-warm-parallax={range || undefined} style={{ position: "relative", width: heightDriven ? "auto" : "100%", height: heightDriven || !box ? "100%" : "auto" }}>
        <img src={layer.src} data-rimba-color-role={layer.colorRole ?? (!box ? 'bg' : undefined)} alt="" aria-hidden="true" draggable={false} loading={layer.priority ? "eager" : "lazy"} decoding="async" fetchPriority={layer.priority ? "high" : "low"} style={imageStyle} onError={(event: SyntheticEvent<HTMLImageElement>) => { event.currentTarget.style.display = "none"; }} />
      </div>
    </div>
  </div>;
}

/** Keep asset identity and CSS clocks across visits; the reader only updates visible depth layers. */
export default function ParallaxScene({ layers, children, fadeTop = 6, fadeBottom = 6 }: { layers: ParallaxLayer[]; children?: ReactNode; fadeTop?: number; fadeBottom?: number }) {
  const ordered = orderNarrativeLayers(layers);
  const mask = `linear-gradient(to bottom, transparent 0, #000 ${fadeTop}svh, #000 calc(100% - ${fadeBottom}svh), transparent 100%)`;
  const render = ({ layer, index, order, delay }: typeof ordered[number]) => <Layer key={index} layer={layer} order={order} delay={delay} />;
  return <div aria-hidden="true" data-warm-scene="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    <NarrativeBotanicals end={fadeBottom === 0} startOrder={ordered.filter(({ layer }) => !layer.box || !layer.overhang).length} />
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", zIndex: 0 }}>
      <div style={{ position: "absolute", inset: 0, maskImage: mask, WebkitMaskImage: mask }}>{ordered.filter(({ layer }) => !layer.box).map(render)}</div>
      {ordered.filter(({ layer }) => layer.box && !layer.overhang).map(render)}
    </div>
    <div style={{ position: "absolute", inset: 0, zIndex: 5 }}>{ordered.filter(({ layer }) => layer.box && layer.overhang).map(render)}</div>
    {children}
  </div>;
}
