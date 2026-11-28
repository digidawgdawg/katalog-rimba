import type {InvitationConfig,Locale} from "../../lib/config-types";
import {getCopy} from "../../lib/i18n";
import {agendaItems} from "../../lib/presentation.mjs";
import {AtelierBloom} from "../RoseraieArt";

export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),sessions=(["akad","resepsi"] as const).map(key=>({key,title:config.events[key].title||(key==="akad"?t.akad:t.resepsi),items:agendaItems({akad:config.rundown[key],resepsi:[]})})).filter(session=>session.items.length);
  return <div className="rs-section-inner rs-agenda rs-program">
    <p className="rs-eyebrow">{locale==="en"?"A day to remember":"Rangkaian perayaan"}</p>
    <h2>{sessions.length?t.rundown:t.inviting}</h2>
    {sessions.map((session,index)=><div className="rs-agenda-group" key={session.key}>
      <header className="rs-program-title"><span aria-hidden="true">{String(index+1).padStart(2,"0")}</span><h3>{session.title}</h3></header>
      <ol>{session.items.map((item,i)=><li key={i}>{item.time&&<time>{item.time}</time>}<p>{item.title}</p></li>)}</ol>
    </div>)}
    {config.turutMengundang.length>0&&<div className="rs-inviting"><AtelierBloom/>{sessions.length>0&&<h3>{t.inviting}</h3>}{config.turutMengundang.map((person,index)=><p key={index}>{person.name}{person.note&&<small>{person.note}</small>}</p>)}</div>}
  </div>;
}
