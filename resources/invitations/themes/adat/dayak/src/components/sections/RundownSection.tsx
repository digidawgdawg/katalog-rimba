import type {InvitationConfig,Locale} from "../../lib/config-types";
import {getCopy} from "../../lib/i18n";
import {SceneEdges,SectionHeading} from "../Ornaments";
import {WeaveBand} from "../DayakCraft";

export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),groups=(["akad","resepsi"] as const).filter(group=>config.rundown[group].length);
  return <section className="dy-section dy-rundown"><SceneEdges/><SectionHeading>{t.rundown}</SectionHeading>
    {groups.map((group,index)=><div className="dy-agenda-group" key={group}>
      <header className="dy-program-title" data-dy-reveal="copy"><span aria-hidden="true">{String(index+1).padStart(2,"0")}</span><h3>{config.events[group].title||(group==="akad"?t.akad:t.resepsi)}</h3></header>
      <ol>{config.rundown[group].map((item,i)=><li key={i} data-dy-reveal="item">{item.time&&<time>{item.time}</time>}<p>{item.title}</p></li>)}</ol>
    </div>)}
    <WeaveBand/>
  </section>;
}
