import {useId} from 'react';

/** A normalized mask reveals the actual ink, including its original dashed pattern. */
export default function DrawnLine({path,viewBox,className='',dashed=false,strokeWidth=1}:{path:string;viewBox:string;className?:string;dashed?:boolean;strokeWidth?:number}){
  const id=`jl-ink-${useId().replace(/[^a-zA-Z0-9_-]/g,'')}`;
  const [x,y,width,height]=viewBox.split(' ').map(Number);
  return <svg className={className||undefined} viewBox={viewBox} preserveAspectRatio={dashed?'none':'xMidYMid meet'} fill="none" aria-hidden="true" focusable="false" data-jardin-line="ink">
    <defs><mask id={id} maskUnits="userSpaceOnUse" x={x-4} y={y-4} width={width+8} height={height+8}><path className="jl-ink-trace" d={path} pathLength="1" stroke="white" strokeWidth={strokeWidth+3} fill="none"/></mask></defs>
    <path d={path} stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeDasharray={dashed?'2.5 2.5':undefined} mask={`url(#${id})`}/>
  </svg>;
}
