import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { SectionHeading, LineIcon } from "../Ornaments";

export default function GiftSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}){
  const t=getCopy(locale),[feedback,setFeedback]=useState("");const shipping=config.entitlements.shipping?config.giftShipping:null;
  async function copy(value:string){try{await navigator.clipboard.writeText(value);setFeedback(t.copied);}catch{setFeedback(t.copyFailed);}}
  return <div className="av-section-inner av-gift"><SectionHeading title={t.gift}/><p>{t.giftIntro}</p>{mode==="catalog"&&<p className="av-form-note">{t.demoGift}</p>}{config.bankAccounts.map((account,index)=><article className="av-gift-account" key={index}><LineIcon kind="gift"/><h3>{account.bank}</h3><strong>{account.number}</strong><p>{account.name}</p><button type="button" className="av-button" onClick={()=>copy(account.number)}>{t.copyAccount}</button></article>)}{shipping&&<article className="av-shipping"><LineIcon kind="gift"/><h3>{t.shipping}</h3><strong>{shipping.recipient}</strong><p>{shipping.address}</p>{shipping.notes&&<p>{shipping.notes}</p>}<button type="button" className="av-button" onClick={()=>copy([shipping.recipient,shipping.address,shipping.notes].filter(Boolean).join("\n"))}>{t.copyAddress}</button></article>}<p className="av-feedback" role="status">{feedback}</p></div>;
}
