import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Flourish } from "../Ornaments";

export default function GiftSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}){
  const t=getCopy(locale),[feedback,setFeedback]=useState("");const shipping=config.entitlements.shipping?config.giftShipping:null;
  async function copy(value:string){try{await navigator.clipboard.writeText(value);setFeedback(t.copied);}catch{setFeedback(t.copyFailed);}}
  return <div className="ov-section-inner ov-gift"><h2 data-ol-reveal="type">{t.gift}</h2><Flourish/><p data-ol-reveal="type">{t.giftIntro}</p>{mode==="catalog"&&<p className="ov-form-note">{t.demoGift}</p>}{config.bankAccounts.map((account,index)=><article className="ov-gift-account" key={index}><h3 data-ol-reveal="type">{account.bank}</h3><strong data-ol-reveal="type">{account.number}</strong><p data-ol-reveal="type">{account.name}</p><button type="button" className="ov-button" onClick={()=>copy(account.number)}>{t.copyAccount}</button></article>)}{shipping&&<article className="ov-shipping"><h3 data-ol-reveal="type">{t.shipping}</h3><strong data-ol-reveal="type">{shipping.recipient}</strong><p data-ol-reveal="type">{shipping.address}</p>{shipping.notes&&<p data-ol-reveal="type">{shipping.notes}</p>}<button type="button" className="ov-button" onClick={()=>copy([shipping.recipient,shipping.address,shipping.notes].filter(Boolean).join("\n"))}>{t.copyAddress}</button></article>}<p className="ov-feedback" role="status">{feedback}</p></div>;
}
