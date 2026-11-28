import type { InvitationConfig } from "../lib/config-types";
import { asset } from "../lib/presentation.mjs";

export function Monogram({couple}:{couple:InvitationConfig["couple"]}) {
  return <span className="ov-monogram" aria-hidden="true"><span>{couple.bride.name.slice(0,1)}</span><i/><span>{couple.groom.name.slice(0,1)}</span></span>;
}
export function Bloom({className=""}:{className?:string}) {
  return <img className={`ov-bloom ${className}`} src={asset("images/olive-branch.webp")} width={500} height={750} alt="" aria-hidden="true" loading="lazy" decoding="async"/>;
}
export function Flourish() {
  return <svg className="ov-flourish" viewBox="0 0 100 20" fill="none" stroke="currentColor" strokeWidth=".8" aria-hidden="true"><path d="M4 11h92M38 11c-10-13 13-13 12 0s-14 9-8 0m9 0c10-13 13-13 12 0m-13 0c1 10 13 10 8 0"/></svg>;
}
export function LineIcon({kind="leaf"}:{kind?:string}) {
  const paths:Record<string,string>={ceremony:"M8 32V18l12-9 12 9v14H8Zm7 0V22h10v10M17 8h6m-3-3v8",camera:"M6 13h9l3-4h7l3 4h6v19H6V13Zm14 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z",music:"M15 28V10l16-3v18M15 17l16-3M15 28c0 6-10 7-10 2s10-7 10-2Zm16-3c0 6-10 7-10 2s10-7 10-2Z",dinner:"M9 7v12m5-12v12m-10-12v12c0 6 10 6 10 0m-5 6v9m20-27c-5 0-7 9-7 14h7m0-14v27",transport:"M7 14h26v15H7V14Zm4 0 3-7h12l3 7M5 23h30M12 29v5m16-5v5M12 19h1m14 0h1",hotel:"M5 33V14m30 19V14M5 27h30M10 21v-7h20v7M5 21h30",gift:"M5 17h30v7H5v-7Zm3 7v11h24V24M20 17v18M20 17C3 18 8 1 17 9l3 8Zm0 0c17 1 12-16 3-8l-3 8Z",heart:"M20 32C-6 18 6 0 20 13c14-13 26 5 0 19Z",leaf:"M9 32C9 13 18 7 31 6c0 18-8 27-22 26Zm0 0L26 12"};
  return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]??paths.leaf}/></svg>;
}
