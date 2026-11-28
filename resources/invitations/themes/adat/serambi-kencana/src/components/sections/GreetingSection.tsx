import type { InvitationConfig, Locale } from "../../lib/config-types";
import { safeUrl } from "../../lib/presentation.mjs";
import { FramedPhoto, SectionHeading, TepakSirih } from "../Ornaments";
export default function GreetingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
 const photo=safeUrl(config.sectionPhotos?.greeting?.find(photo=>safeUrl(photo.src,true))?.src,true);
 return <div className="sk-section-inner sk-welcome"><SectionHeading title={config.greeting.heading}/><p className="sk-welcome-message">{config.greeting.text}</p><TepakSirih/>{photo&&<FramedPhoto src={photo} alt={locale==="id"?"Kedua mempelai":"The happy couple"}/>} {config.couple.quote&&<blockquote className="sk-couple-quote">{config.couple.quote}</blockquote>}</div>;
}
