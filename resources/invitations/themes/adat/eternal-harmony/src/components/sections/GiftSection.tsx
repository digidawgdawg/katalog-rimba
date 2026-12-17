import { useRef, useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Art, LineIcon, Peonies, SectionTitle, motionProps } from "../Ornaments";

/** Copy feedback only after the clipboard confirms; otherwise the text is selected for manual copy. */
export default function GiftSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}) {
  const t=getCopy(locale),shipping=config.entitlements.shipping?config.giftShipping:null;
  const [feedback,setFeedback]=useState(""),nodes=useRef(new Map<string,HTMLElement>());
  async function copy(key:string,value:string,success:string){
    try{if(!navigator.clipboard)throw new Error("clipboard");await navigator.clipboard.writeText(value);setFeedback(success);}
    catch{const node=nodes.current.get(key),selection=window.getSelection();if(node&&selection){const range=document.createRange();range.selectNodeContents(node);selection.removeAllRanges();selection.addRange(range);}setFeedback(t.copyFailed);}
  }
  const keep=(key:string)=>(node:HTMLElement|null)=>{if(node)nodes.current.set(key,node);else nodes.current.delete(key);};
  return <div className="eh-gift">
    {/* Reference "Wedding Gift": title zoom-in 1500, pines zoom-out-up 2500/300, mountains zoom-out-up 3000/1200,
        cards fade-up 1600/1200, flower clusters zoom-in 1900 at 800/1300. */}
    <Art name="ink-mountains" className="eh-gift-mountains" reveal="zoom-out-up" duration={3000} delay={1200}/>
    <Art name="gold-pine" className="eh-gift-pine eh-gift-pine-start" reveal="zoom-out-up" duration={2500} delay={300}/>
    <Art name="gold-pine" className="eh-gift-pine eh-gift-pine-end" reveal="zoom-out-up" duration={2500} delay={300}/>
    <SectionTitle title={t.giftTitle} lead={t.giftIntro} duration={1500}/>
    <div className="eh-hongbao-wrap">
      <Art name="hongbao" className="eh-hongbao" reveal="zoom-in" duration={1900} delay={300}/>
      <Peonies className="eh-gift-peonies" reveal="zoom-in" duration={1900} delay={800} gap={500}/>
    </div>
    {mode==="catalog"&&<p className="eh-note">{t.demoGift}</p>}
    {config.bankAccounts.map((account,index)=><article className="eh-account" key={index} {...motionProps({reveal:"fade-up",duration:1600,delay:1200})}>
      <p className="eh-account-bank">{account.bank}</p>
      <strong ref={keep(`bank-${index}`)} className="eh-account-number">{account.number}</strong>
      <p className="eh-account-holder">{account.name}</p>
      <button type="button" className="eh-button eh-button-gold" onClick={()=>copy(`bank-${index}`,account.number.replace(/\s+/g,""),t.copied)}><LineIcon kind="copy"/>{t.copyAccount}</button>
    </article>)}
    {shipping&&<article className="eh-account eh-shipping" {...motionProps({reveal:"fade-up",duration:1600,delay:1200})}><p className="eh-account-bank">{t.shipping}</p><div ref={keep("shipping")}><strong>{shipping.recipient}</strong><p>{shipping.address}</p>{shipping.notes&&<p>{shipping.notes}</p>}</div>
      <button type="button" className="eh-button eh-button-gold" onClick={()=>copy("shipping",[shipping.recipient,shipping.address,shipping.notes].filter(Boolean).join("\n"),t.addressCopied)}><LineIcon kind="copy"/>{t.copyAddress}</button></article>}
    <p className="eh-feedback" role="status" aria-live="polite">{feedback}</p>
  </div>;
}
