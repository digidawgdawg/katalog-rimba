import type { InvitationConfig, Locale } from "../../lib/config-types";
import { safeUrl } from "../../lib/presentation.mjs";
import { FramedPhoto, SectionHeading } from "../Ornaments";
export default function GreetingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
 const photo=safeUrl(config.gallery[0]?.src,true);
 return <div className="np-section-inner np-welcome">{photo&&<FramedPhoto src={photo} alt={locale==="id"?"Kedua mempelai":"The happy couple"}/>}<SectionHeading title={config.greeting.heading}/><p className="np-welcome-message">{config.greeting.text}</p>{config.couple.quote&&<blockquote className="np-couple-quote">{config.couple.quote}</blockquote>}</div>;
}
