import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate } from "../../lib/presentation.mjs";
import { Flourish, SectionHeading } from "../Ornaments";
export default function GreetingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
 return <div className="eb-section-inner eb-welcome"><SectionHeading title={config.greeting.heading}/><p className="eb-welcome-message">{config.greeting.text}</p>{config.couple.quote&&<blockquote className="eb-couple-quote">{config.couple.quote}</blockquote>}<Flourish/><p className="eb-welcome-date">{formatDate(config.weddingDate,locale)}</p><p>{locale==="id"?"Mari menjadi bagian dari hari yang akan kami kenang selamanya.":"Be part of a day we will remember forever."}</p></div>;
}
