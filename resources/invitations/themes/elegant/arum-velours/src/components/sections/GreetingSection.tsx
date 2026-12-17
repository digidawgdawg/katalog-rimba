import type { InvitationConfig, Locale } from "../../lib/config-types";
import { safeUrl } from "../../lib/presentation.mjs";
import { ArchFrame, SectionHeading } from "../Ornaments";
import Photo from "../Photo";

export default function GreetingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
 const photo=safeUrl(config.gallery[0]?.src,true);
 return <div className="ar-section-inner ar-welcome">{photo&&<div className="ar-welcome-photo" data-ar-reveal="zoom-out"><ArchFrame><Photo src={photo} alt={locale==="id"?"Kedua mempelai":"The happy couple"}/></ArchFrame></div>}<SectionHeading title={config.greeting.heading}/><p className="ar-welcome-message">{config.greeting.text}</p>{config.couple.quote&&<blockquote className="ar-couple-quote" data-ar-reveal="zoom-in"><p>{config.couple.quote}</p></blockquote>}</div>;
}
