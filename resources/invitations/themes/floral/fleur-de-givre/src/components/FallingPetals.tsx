import type {CSSProperties} from "react";
import {asset} from "../lib/presentation.mjs";

// Deterministic positions avoid hydration jumps and keep the centre of the invitation airy.
const petals=[
  [6,20,16,0,22],[18,16,19,-7,-18],[30,22,18,-2,24],[74,15,21,-9,-26],
  [90,18,15,-5,-14],[12,14,20,-12,28],[83,21,17,-3,-22],[39,16,22,-11,16],
  [63,19,16,-6,-20],[24,17,19,-1,24],[94,14,18,-8,-28],[52,18,21,-4,18],
];

export default function FallingPetals(){
  return <div className="fg-petal-rain" aria-hidden="true">{petals.map(([left,size,duration,delay,drift],index)=><span className="fg-petal-flight" key={index} style={{left:left+"%","--fg-petal-size":size+"px","--fg-petal-duration":duration+"s","--fg-petal-delay":delay+"s","--fg-petal-drift":drift+"px","--fg-petal-turn":(7+index%4)+"s"} as CSSProperties}>
    <img className="fg-petal-turn" src={asset("images/givre-"+(index%3===0?"blue":"ivory")+"-petal-v3.webp")} width={128} height={128} alt="" decoding="async" draggable={false}/>
  </span>)}</div>;
}
