import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Birds, Flourish } from "../Ornaments";

export default function GiftSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}){
  const t=getCopy(locale),[feedback,setFeedback]=useState("");const shipping=config.entitlements.shipping?config.giftShipping:null;
  async function copy(value:string){try{await navigator.clipboard.writeText(value);setFeedback(t.copied);}catch{setFeedback(t.copyFailed);}}
  return <div className="vl-section-inner vl-gift"><h2>{t.gift}</h2><Flourish/><Birds/><p>{t.giftIntro}</p>{mode==="catalog"&&<p className="vl-form-note">{t.demoGift}</p>}{config.bankAccounts.map((account,index)=><article className="vl-gift-account" key={index}><h3>{account.bank}</h3><strong>{account.number}</strong><p>{account.name}</p><button type="button" className="vl-button" onClick={()=>copy(account.number)}>{t.copyAccount}</button></article>)}{shipping&&<article className="vl-shipping"><h3>{t.shipping}</h3><strong>{shipping.recipient}</strong><p>{shipping.address}</p>{shipping.notes&&<p>{shipping.notes}</p>}<button type="button" className="vl-button" onClick={()=>copy([shipping.recipient,shipping.address,shipping.notes].filter(Boolean).join("\n"))}>{t.copyAddress}</button></article>}<p className="vl-feedback" role="status">{feedback}</p></div>;
}
