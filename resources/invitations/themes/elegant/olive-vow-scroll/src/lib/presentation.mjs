export { accentInk, agendaItems, safeUrl, instagramUrl, formatDate, countdown, calendarUrl, appearanceVariables } from '../../../../../_shared/lib/invitation-presentation.mjs';
export const asset = file => `${process.env.NEXT_PUBLIC_RENDERER_BASE ?? '/assets/renderers/olive-vow-scroll'}/${file}`;

/** Manifest IDs and server-filtered features define navigation, never caller-supplied fragment HTML. */
export function visibleSections(manifest, config, videoUrl) {
  const known = new Set(manifest.sections.map(section => section.id));
  const rights = config.entitlements;
  return [...new Set(config.sections.order)].filter(id => {
    if (!known.has(id) || config.sections.enabled[id] !== true) return false;
    if (['lovestory','resepsi','dresscode'].includes(id) && !rights.story) return false;
    if (id === 'extras' && !rights.customStyle) return false;
    if (id === 'lovestory' && !config.loveStory.length) return false;
    if (id === 'extras' && !config.rundown.akad.length && !config.rundown.resepsi.length && !config.turutMengundang.length) return false;
    if (id === 'dresscode' && !config.dressCode.description && !config.dressCode.colors.length) return false;
    if (id === 'video' && (!rights.video || !videoUrl)) return false;
    if (id === 'gift' && !config.bankAccounts.length && !(rights.shipping && config.giftShipping)) return false;
    if (id === 'location' && !config.events.akad.venue && !config.events.akad.mapsUrl) return false;
    if (id === 'guestinfo' && !config.couple.hashtag && !(rights.customStyle && (config.guestInfo.transport || config.guestInfo.accommodation))) return false;
    return true;
  });
}

export {readingProgress,activeSection,sectionFromHash} from '../../../../../_shared/lib/scroll-reader.mjs';

