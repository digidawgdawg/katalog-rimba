import type {CSSProperties} from "react";
import {asset} from "./Decor";

/** Warisan effects occupy one lightweight overlay, never the reading or gesture layer. */
export default function GardenParticles({enabled}: {enabled: boolean}) {
  if (!enabled) return null;
  return <div className="ml-particles" aria-hidden="true">
    {Array.from({length: 12}, (_, index) => <span className={`ml-particle ${index % 4 === 0 ? "ml-particle-leaf" : "ml-particle-petal"}`} key={index} style={{
      left: `${(index * 37 + 8) % 100}%`,
      backgroundImage: `url("${asset(index % 4 === 0 ? "melayu-leaf-v4" : "melayu-jasmine-petal-v4")}")`,
      "--ml-fall-duration": `${14 + index % 5 * 2}s`,
      "--ml-fall-delay": `${-index * 2.4}s`,
      "--ml-fall-size": `${18 + index % 4 * 3}px`,
      "--ml-fall-drift": `${index % 2 === 0 ? 42 : -34}px`,
    } as CSSProperties}/>) }
  </div>;
}
