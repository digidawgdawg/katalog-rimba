/** A local logo silhouette follows the surrounding theme's text contrast. */
export default function RimbaLogo({size=48,className="",src}:{size?:number;className?:string;src?:string}){
  const logo=src||`${process.env.NEXT_PUBLIC_RENDERER_BASE || ""}/icon.png`;
  return <span className={className||undefined} role="img" aria-label="Rimba Digital" style={{
    display:"block",width:size,height:size,flex:"none",backgroundColor:"currentColor",
    WebkitMaskImage:`url("${logo}")`,maskImage:`url("${logo}")`,
    WebkitMaskSize:"contain",maskSize:"contain",WebkitMaskPosition:"center",maskPosition:"center",
    WebkitMaskRepeat:"no-repeat",maskRepeat:"no-repeat",
  }}/>;
}
