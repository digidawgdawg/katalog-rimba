import type {InvitationConfig,Locale} from "../../lib/config-types";
import {FramedPhoto,SectionHeading,Flourish} from "../Ornaments";
export default function GreetingSection({config,locale}:{config:InvitationConfig;locale:Locale}){
 return <div className="ln-section-inner ln-welcome"><SectionHeading title={config.greeting.heading}/><p>{config.greeting.text}</p><FramedPhoto src={config.gallery[0]?.src||""} alt={locale==="id"?"Detail hari bahagia":"A detail of our day"}/>{config.couple.quote&&<blockquote>{config.couple.quote}</blockquote>}<Flourish/></div>;
}
