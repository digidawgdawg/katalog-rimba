import type { CSSProperties } from "react";

/** A small deterministic set uses compositor animation; mobile CSS reduces it to twelve particles. */
export default function FallingBotanicals(){
  return <div className="rimba-falling" aria-hidden="true">{Array.from({length:22},(_,index)=><span key={index} className={`rimba-particle ${index%4===0?"rimba-particle-leaf":"rimba-particle-petal"}`} style={{left:`${(index*37+9)%100}%`,"--fall-duration":`${13+(index*7)%10}s`,"--fall-delay":`${-index*1.7}s`,"--fall-size":`${18+(index*7)%18}px`,"--fall-drift":index%2===0?"65px":"-55px"} as CSSProperties}/>)}</div>;
}
