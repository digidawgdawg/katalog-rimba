import type { InvitationConfig, Locale } from "../../lib/config-types";
import { agendaItems, asset } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Seal } from "../Ornaments";

export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  const groups=(["akad","resepsi"] as const).map(id=>({id,title:config.events[id].title||(id==="akad"?t.akad:t.resepsi),items:agendaItems({akad:config.rundown[id],resepsi:[]})})).filter(group=>group.items.length);
  const people=config.turutMengundang.filter(person=>person.name.trim());
  if(!groups.length&&!people.length)return null;
  return <div className="lx-section-inner lx-programme">
    <img className="lx-programme-peony" src={asset("images/refresh/xi-peony-spray-v2.webp")} width="760" height="507" alt="" aria-hidden="true" loading="lazy" decoding="async" data-elegant-skip/>
    <Seal/><h2>{t.rundown}</h2>
    {groups.length>0&&<p className="lx-programme-intro">{locale==="id"?"Setiap momen, satu perayaan. Kami menantikan kehadiran Anda sepanjang hari istimewa ini.":"Every moment, one celebration. We look forward to sharing this special day with you."}</p>}
    {groups.map(group=><article key={group.id} className="lx-programme-group">
      <h3>{group.title}</h3>
      <ol>{group.items.map((item,index)=><li key={index} data-with-time={Boolean(item.time)}><span className="lx-programme-time">{item.time||<span aria-hidden="true">—</span>}</span><p>{item.title}</p></li>)}</ol>
    </article>)}
    {people.length>0&&<div className="lx-programme-family"><h3>{t.inviting}</h3>{people.map((person,index)=><p key={index}>{person.name}{person.note&&<small>{person.note}</small>}</p>)}</div>}
  </div>;
}
