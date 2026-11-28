import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Heading, PaperFrame } from "../Stationery";

export default function GiftSection({ config, locale, mode }: { config: InvitationConfig; locale: Locale; mode: Mode }) {
  const t=getCopy(locale),[feedback,setFeedback]=useState("");
  async function copy(value: string){try{await navigator.clipboard.writeText(value);setFeedback(t.copied);}catch{setFeedback(t.copyFailed);}}
  const shipping=config.entitlements.shipping ? config.giftShipping : null;
  return <div className="mb-slide-content mb-gift"><Heading>{t.gift}</Heading><p>{t.giftIntro}</p>{mode==="catalog"&&<p className="mb-demo-note">{t.demoGift}</p>}{config.bankAccounts.map((account,index)=><PaperFrame key={index} flowers={false} className="mb-account"><h3>{account.bank}</h3><strong className="mb-account-number">{account.number}</strong><p>{account.name}</p><button type="button" className="mb-button" onClick={()=>copy(account.number)}>{t.copyAccount}</button></PaperFrame>)}{shipping&&<PaperFrame flowers={false}><h3>{t.shipping}</h3><strong>{shipping.recipient}</strong><p className="mb-shipping-address">{shipping.address}</p>{shipping.notes&&<p>{shipping.notes}</p>}<button type="button" className="mb-button" onClick={()=>copy([shipping.recipient,shipping.address,shipping.notes].filter(Boolean).join("\n"))}>{t.copyAddress}</button></PaperFrame>}<p role="status" className="mb-feedback">{feedback}</p></div>;
}
