export { safeUrl, instagramUrl, formatDate, countdown, calendarUrl, appearanceVariables } from '../../../../../_shared/lib/invitation-presentation.mjs';
export const asset = file => `${process.env.NEXT_PUBLIC_RENDERER_BASE ?? '/assets/renderers/minimalis-burgundy'}/${file}`;

/** Rendering guards are a second check; Laravel remains the authority for purchased features. */
export function visibleConfig(config) {
  const enabled = { ...config.sections.enabled };
  const rights = config.entitlements;
  for (const id of ['lovestory','resepsi','dresscode']) enabled[id] = enabled[id] === true && rights.story;
  enabled.extras = enabled.extras === true && rights.customStyle;
  enabled.video = enabled.video !== false && rights.video;
  enabled.gift = enabled.gift === true && (config.bankAccounts.length > 0 || (rights.shipping && config.giftShipping !== null));
  enabled.lovestory &&= config.loveStory.length > 0;
  enabled.resepsi &&= Boolean(config.events.resepsi.venue);
  enabled.dresscode &&= Boolean(config.dressCode.description || config.dressCode.colors.length);
  return { ...config, sections: { ...config.sections, enabled } };
}
