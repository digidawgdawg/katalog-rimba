import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Flourish } from "../Ornaments";

export default function GiftSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}){
  const t=getCopy(locale),[feedback,setFeedback]=useState("");const shipping=config.entitlements.shipping?config.giftShipping:null;
  async function copy(value:string){try{await navigator.clipboard.writeText(value);setFeedback(t.copied);}catch{setFeedback(t.copyFailed);}}
  return <div className="enr-section-inner enr-gift"><h2>{t.gift}</h2><Flourish/><p>{t.giftIntro}</p>{mode==="catalog"&&<p className="enr-form-note">{t.demoGift}</p>}{config.bankAccounts.map((account,index)=><article className="enr-gift-account" key={index}><h3>{account.bank}</h3><strong>{account.number}</strong><p>{account.name}</p><button type="button" className="enr-button" onClick={()=>copy(account.number)}>{t.copyAccount}</button></article>)}{shipping&&<article className="enr-shipping"><h3>{t.shipping}</h3><strong>{shipping.recipient}</strong><p>{shipping.address}</p>{shipping.notes&&<p>{shipping.notes}</p>}<button type="button" className="enr-button" onClick={()=>copy([shipping.recipient,shipping.address,shipping.notes].filter(Boolean).join("\n"))}>{t.copyAddress}</button></article>}<p className="enr-feedback" role="status">{feedback}</p></div>;
}
