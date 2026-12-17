export { accentInk, agendaItems, safeUrl, instagramUrl, formatDate, countdown, calendarUrl, appearanceVariables } from '../../../../../_shared/lib/invitation-presentation.mjs';
export const asset = file => `${process.env.NEXT_PUBLIC_RENDERER_BASE ?? '/assets/renderers/eternal-harmony'}/${file}`;

/**
 * The Eternal Harmony story order is fixed by design. Customers switch features on and off
 * through Laravel's section flags, and composed sections inherit the flag of their source:
 * the hero follows the cover, the countdown follows the first event, the quote and couple
 * follow the greeting, the photo frame follows guest information and the thank-you note
 * follows the closing.
 */
export const STORY_FLOW = [
  ['cover', 'cover'], ['hero', 'cover'], ['countdown', 'akad'], ['quote', 'greeting'], ['greeting', 'greeting'],
  ['gallery', 'gallery'], ['video', 'video'], ['akad', 'akad'], ['dresscode', 'dresscode'], ['extras', 'extras'],
  ['lovestory', 'lovestory'], ['gift', 'gift'], ['guestinfo', 'guestinfo'], ['rsvp', 'rsvp'], ['thanks', 'closing'], ['closing', 'closing'],
];

/** Manifest IDs and server-filtered features define navigation, never caller-supplied fragment HTML. */
export function visibleSections(manifest, config, videoUrl) {
  const known = new Set(manifest.sections.map(section => section.id));
  const rights = config.entitlements;
  const enabled = id => config.sections.enabled[id] === true;
  const hasEvent = enabled('akad') || (enabled('resepsi') && Boolean(config.events.resepsi.venue || config.events.resepsi.startISO));
  return STORY_FLOW.filter(([id, source]) => {
    if (!known.has(id)) return false;
    if (id === 'akad') return hasEvent;
    if (!enabled(source)) return false;
    if (['lovestory', 'dresscode'].includes(id) && !rights.story) return false;
    if (id === 'extras' && !rights.customStyle) return false;
    if (id === 'countdown' && !Number.isFinite(new Date(config.weddingDate).valueOf())) return false;
    if (id === 'quote' && !config.couple.quote.trim()) return false;
    if (id === 'gallery' && !config.gallery.length) return false;
    if (id === 'lovestory' && !config.loveStory.length) return false;
    if (id === 'extras' && !config.rundown.akad.length && !config.rundown.resepsi.length && !config.turutMengundang.length) return false;
    if (id === 'dresscode' && !config.dressCode.description && !config.dressCode.colors.length) return false;
    if (id === 'video' && (!rights.video || !videoUrl)) return false;
    if (id === 'gift' && !config.bankAccounts.length && !(rights.shipping && config.giftShipping)) return false;
    if (id === 'guestinfo' && !config.couple.hashtag && !(rights.customStyle && (config.guestInfo.transport || config.guestInfo.accommodation || config.guestInfo.note))) return false;
    return true;
  }).map(([id]) => id);
}

/** Events shown in the "Hari penuh kebahagiaan" section, in schedule order. */
export function visibleEvents(config) {
  const events = [];
  if (config.sections.enabled.akad === true) events.push(['akad', config.events.akad]);
  if (config.sections.enabled.resepsi === true && (config.events.resepsi.venue || config.events.resepsi.startISO)) events.push(['resepsi', config.events.resepsi]);
  return events.sort(([, a], [, b]) => (Date.parse(a.startISO) || 0) - (Date.parse(b.startISO) || 0));
}

/** Countdown phase from ISO timestamps with offsets; never reports negative values. */
export function countdownState(startAt, endAt, now = Date.now()) {
  const start = Date.parse(startAt), end = Date.parse(endAt || startAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return { status: 'invalid' };
  if (now >= end) return { status: 'finished' };
  if (now >= start) return { status: 'ongoing' };
  const total = Math.ceil((start - now) / 1000);
  return { status: 'upcoming', days: Math.floor(total / 86400), hours: Math.floor(total / 3600) % 24, minutes: Math.floor(total / 60) % 60, seconds: total % 60 };
}

/** Day, month and weekday parts for the large event date. */
export function dateParts(value, locale = 'id', timeZone = 'Asia/Jakarta') {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return null;
  const tag = locale === 'en' ? 'en-GB' : 'id-ID';
  const part = options => new Intl.DateTimeFormat(tag, { timeZone, ...options }).format(date);
  return { day: part({ day: '2-digit' }), month: part({ month: 'long', year: 'numeric' }), weekday: part({ weekday: 'long' }), time: part({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) };
}

/** RFC 5545 calendar file in UTC with CRLF line endings; it never carries a guest token. */
export function buildIcs(events, couple, now = new Date()) {
  const stamp = value => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const escape = value => String(value ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const valid = events.filter(event => Number.isFinite(Date.parse(event.startISO)) && Number.isFinite(Date.parse(event.endISO || event.startISO)));
  if (!valid.length) return '';
  const names = `${couple.groom.name} & ${couple.bride.name}`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rimba//Eternal Harmony//ID', 'CALSCALE:GREGORIAN'];
  valid.forEach((event, index) => lines.push('BEGIN:VEVENT', `UID:eternal-harmony-${index}-${stamp(event.startISO)}@rimba`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(event.startISO)}`, `DTEND:${stamp(event.endISO || event.startISO)}`,
    `SUMMARY:${escape(`${event.title} · ${names}`)}`, `LOCATION:${escape([event.venue, event.address].filter(Boolean).join(', '))}`, 'END:VEVENT'));
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

/** Two-letter initials for wish avatars. */
export function initials(name) {
  return String(name).trim().split(/\s+/).filter(Boolean).slice(0, 2).map(word => [...word][0]?.toUpperCase() ?? '').join('') || '·';
}

export {readingProgress,activeSection,sectionFromHash} from '../../../../../_shared/lib/scroll-reader.mjs';
