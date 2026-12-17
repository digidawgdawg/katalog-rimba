import type { InvitationConfig, Locale, Person } from "../../lib/config-types";
import { instagramUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import Photo from "../Photo";
import { Art, DoubleHappiness, SectionTitle, motionProps } from "../Ornaments";

/** Parents copy may already start with "Putra dari"; only add the label when it does not. */
function parentsLine(parents:string,label:string) {
  const text=parents.trim();
  if(!text)return "";
  return /^(putra|putri|anak|son|daughter)\b/i.test(text)?text:`${label} ${text}`;
}

function Profile({person,label,locale,side}:{person:Person;label:string;locale:Locale;side:"start"|"end"}) {
  const t=getCopy(locale),instagram=instagramUrl(person.instagram),handle=instagram?new URL(instagram).pathname.split("/").filter(Boolean)[0]:"";
  /** Reference couple block: clouds fade-down-right 2500/300, small cloud fade-left 2500/700, plum fade-up-left 2500/1200,
   *  moon wash fade-up-left 2500/1700, flower fade-up 2500/2000; photo zoom-out 1000 inside a frame that zooms in 1000;
   *  name, parents and handle fade-up 1000. */
  const mirrored=side==="end";
  return <article className="eh-person" data-side={side}>
    <span className="eh-person-moon" aria-hidden="true" {...motionProps({reveal:mirrored?"fade-up-right":"fade-up-left",duration:2500,delay:1700})}/>
    <Art name="xiangyun" className="eh-person-clouds" reveal="fade-down-right" duration={2500} delay={300}/>
    <Art name="cloud-divider" className={`eh-person-wisp eh-person-wisp-${side}`} reveal={mirrored?"fade-right":"fade-left"} duration={2500} delay={700}/>
    <Art name="plum-branch" className={`eh-person-plum eh-person-plum-${side}`} reveal={mirrored?"fade-up-right":"fade-up-left"} duration={2500} delay={1200} sway={3}/>
    <div className="eh-portrait">
      <span className="eh-portrait-window" {...motionProps({reveal:"zoom-out",duration:1000})}><Photo src={person.photo} alt={`${t.photo} ${person.name}`} fallback={<DoubleHappiness/>}/></span>
      <Art name="lattice-frame" className="eh-portrait-frame" reveal="zoom-in" duration={1000}/>
      <Art name={mirrored?"peony-left":"peony-right"} className={`eh-portrait-flower eh-portrait-flower-${side}`} reveal="fade-up" duration={2500} delay={2000} sway={3}/>
    </div>
    <h3 {...motionProps({reveal:"fade-up",duration:1000})}>{person.fullName||person.name}</h3>
    {parentsLine(person.parents,label)&&<p className="eh-parents" {...motionProps({reveal:"fade-up",duration:1000})}>{parentsLine(person.parents,label)}</p>}
    {handle&&<a className="eh-text-link" href={instagram} target="_blank" rel="noopener noreferrer" {...motionProps({reveal:"fade-up",duration:1000})}>@{handle}</a>}
  </article>;
}

export default function CoupleSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  return <div className="eh-couple">
    <SectionTitle title={config.greeting.heading||t.coupleTitle} lead={config.greeting.text}/>
    <Profile person={config.couple.groom} label={t.groomOf} locale={locale} side="start"/>
    <p className="eh-ampersand" aria-hidden="true" {...motionProps({reveal:"zoom-in",duration:1500})}>&amp;</p>
    <Profile person={config.couple.bride} label={t.brideOf} locale={locale} side="end"/>
  </div>;
}
