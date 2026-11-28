import FloralDivider from "./FloralDivider";
export default function SectionSeam({index=0,zIndex=0}:{index?:number;zIndex?:number}){return <div className="reveal-scope pavilion-section-seam" aria-hidden="true" style={{zIndex}}><FloralDivider width="72%" maxWidth={300} flip={index%2===1}/></div>;}
