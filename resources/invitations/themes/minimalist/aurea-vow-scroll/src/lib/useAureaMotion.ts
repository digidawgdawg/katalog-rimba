import {useEffect,type RefObject} from 'react';
import {useSectionEntrance} from '../../../../../_shared/lib/useSectionEntrance';

const visuals:[string,string][]=[
  ['.av-agenda-line','draw'],
  ['.av-cover-user-photo,.av-section-inner>.av-framed-photo,.av-person-photo,.av-person-initial,.av-gallery-photo>.av-framed-photo,.av-closing-portrait','photo'],
  ['.av-story-photo','story'],
  ['.av-couple-names,.av-closing-names','signature'],
  ['.av-section-inner>h2,.av-section-heading>h2,.av-people article>h3,.av-story-copy>h3,.av-venue-card>h3,.av-dress-intro>h3','heading'],
  ['.av-cover-title,.av-cover-copy>time,.av-cover-invitation>p,.av-cover-invitation>strong,.av-section-inner>p,.av-section-inner>blockquote,.av-person-role,.av-people article>p,.av-story-copy>time,.av-story-copy>p,.av-event-date>time,.av-event-date>strong,.av-venue-card>p,.av-dress-intro>p,.av-dress-avoid>h3,.av-dress-avoid>p','type'],
  ['.av-agenda-entry>time,.av-agenda-entry>p,.av-inviting>h3,.av-inviting>p,.av-gift-account>h3,.av-gift-account>strong,.av-gift-account>p,.av-shipping>h3,.av-shipping>strong,.av-shipping>p,.av-guest-info article>div>h3,.av-guest-info article>div>p,.av-guest-info article>div>strong','type'],
  ['.av-fabric','fabric'],
  ['.av-cover-emblem,.av-cover-ornament,.av-section-inner>.av-seal,.av-section-inner>.av-flourish,.av-section-heading>.av-flourish,.av-section-inner>.av-botanical,.av-story-link','ornament'],
];

/** Register visual leaves only; fields, buttons, dialogs and the brand footer remain stationary. */
export function registerAureaVisuals(shell:HTMLElement):()=>void{
  const targets=new Set<HTMLElement>();
  for(const [selector,kind] of visuals){
    shell.querySelectorAll<HTMLElement>(selector).forEach(node=>{
      if(targets.has(node)||node.closest('form,dialog,[role="status"],[role="alert"]')||node.closest('[data-au-reveal]'))return;
      node.dataset.auReveal=kind;
      node.style.setProperty('--au-delay',`${Math.min(targets.size%5,4)*60}ms`);
      targets.add(node);
    });
  }
  return()=>targets.forEach(node=>{node.removeAttribute('data-au-reveal');node.style.removeProperty('--au-delay');});
}

export function useAureaMotion(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useEffect(()=>{if(root.current)return registerAureaVisuals(root.current);},[root,signature]);
  useSectionEntrance(root,enabled,signature,'au');
}
