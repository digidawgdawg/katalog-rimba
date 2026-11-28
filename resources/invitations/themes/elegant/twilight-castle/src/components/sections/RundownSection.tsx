import TwilightTitle from "@/components/shared/TwilightTitle";
import RoyalCrest from "@/components/shared/RoyalCrest";
import SceneBackground from "@/components/shared/SceneBackground";
import Stardust from "@/components/shared/Stardust";
import type {InvitationConfig,RundownItem} from "@/lib/config-types";
function Timeline({title,items}:{title:string;items:RundownItem[]}){
 const rows=items.filter(item=>item.title.trim());if(!rows.length)return null;
 return <div className="twilight-itinerary-session"><h3 data-twilight-reveal="copy">{title}</h3><ol>{rows.map((item,index)=><li key={index}><div className="twilight-itinerary-time" data-twilight-reveal="copy">{item.time&&<time>{item.time}</time>}</div><p data-twilight-reveal="copy" data-twilight-step="1">{item.title}</p></li>)}</ol></div>;
}
export default function RundownSection({rundown}:{rundown:NonNullable<InvitationConfig["rundown"]>}){
 if(![...rundown.akad,...rundown.resepsi].some(item=>item.title.trim()))return null;
 return <section id="rundown" className="snap-section flow-section twilight-royal-scene twilight-royal-itinerary"><SceneBackground scrim={.56} edgeFade/><Stardust count={14}/><div className="twilight-royal-content"><header className="twilight-royal-heading" data-twilight-reveal="heading"><RoyalCrest/><TwilightTitle>Susunan Acara</TwilightTitle></header><div className="twilight-itinerary"><Timeline title="Akad Nikah" items={rundown.akad}/><Timeline title="Resepsi" items={rundown.resepsi}/></div></div></section>;
}
