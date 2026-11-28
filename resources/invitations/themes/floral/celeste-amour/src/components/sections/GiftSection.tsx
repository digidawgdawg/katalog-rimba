import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Cherub, Flourish } from "../Ornaments";

export default function GiftSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}){
  const t=getCopy(locale),[feedback,setFeedback]=useState("");const shipping=config.entitlements.shipping?config.giftShipping:null;
  async function copy(value:string){try{await navigator.clipboard.writeText(value);setFeedback(t.copied);}catch{setFeedback(t.copyFailed);}}
  return <div className="ca-section-inner ca-gift"><Cherub/><h2>{t.gift}</h2><Flourish/><p>{t.giftIntro}</p>{mode==="catalog"&&<p className="ca-form-note">{t.demoGift}</p>}
    <div className="ca-gift-wallet">{config.bankAccounts.map((account,index)=><article className="ca-gift-account" key={index}><div className="ca-gift-bank"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><rect x="3" y="7" width="26" height="18" rx="3"/><path d="M3 13h26M7 20h6"/></svg><h3>{account.bank}</h3></div><strong>{account.number}</strong><p>{account.name}</p><button type="button" className="ca-button ca-button-outline" onClick={()=>copy(account.number)}>{t.copyAccount}</button></article>)}</div>
    {shipping&&<article className="ca-shipping"><svg className="ca-parcel-icon" viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M4 8h24v18H4V8Zm0 0 12 10L28 8"/></svg><h3>{t.shipping}</h3><strong>{shipping.recipient}</strong><p>{shipping.address}</p>{shipping.notes&&<p>{shipping.notes}</p>}<button type="button" className="ca-button ca-button-outline" onClick={()=>copy([shipping.recipient,shipping.address,shipping.notes].filter(Boolean).join("\n"))}>{t.copyAddress}</button></article>}
    <p className="ca-feedback" role="status" aria-live="polite">{feedback}</p></div>;
}
