/** Reject active schemes, protocol-relative URLs and embedded credentials, including in media fields. */
export function safeUrl(value, media = false) {
  if (typeof value !== 'string' || !value.trim() || /[\u0000-\u001f\\]/.test(value)) return '';
  if (/^\/(?!\/)/.test(value)) return value;
  try {
    const parsed = new URL(value);
    if (parsed.username || parsed.password) return '';
    const localMedia = parsed.protocol === 'http:' && (typeof window === 'undefined'
      ? ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname)
      : parsed.origin === window.location.origin);
    return (parsed.protocol === 'https:' || localMedia || (!media && parsed.protocol === 'http:')) ? parsed.href : '';
  } catch { return ''; }
}

export function instagramUrl(value) {
  if (typeof value !== 'string') return '';
  const username = value.startsWith('@') ? value.slice(1) : '';
  if (/^[a-zA-Z0-9._]{1,30}$/.test(username)) return `https://www.instagram.com/${username}/`;
  const url = safeUrl(value);
  try { return ['www.instagram.com', 'instagram.com'].includes(new URL(url).hostname) ? url : ''; } catch { return ''; }
}

export function formatDate(value, locale = 'id') {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? (locale === 'en' ? 'Date to be announced' : 'Tanggal akan diumumkan') : new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(date);
}

export function countdown(value, now = Date.now()) {
  const milliseconds = new Date(value).valueOf() - now;
  if (!Number.isFinite(milliseconds)) return null;
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
}

export function calendarUrl(event, couple) {
  const compact = value => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');
  if (!event.startISO || !event.endISO || !Number.isFinite(new Date(event.startISO).valueOf()) || !Number.isFinite(new Date(event.endISO).valueOf())) return '';
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: `${couple.bride.name} & ${couple.groom.name}`, dates: `${compact(event.startISO)}/${compact(event.endISO)}`, location: [event.venue, event.address].filter(Boolean).join(', ') });
}

export function appearanceVariables(appearance = {}) {
  const result = {};
  for (const [key, value] of Object.entries(appearance.palette ?? {})) {
    if (['bg','surface','surface2','text','textMuted','textDim','accent','gold','goldLight','goldDim'].includes(key) && typeof value === 'string' && /^#[a-f\d]{6}$/i.test(value)) result[`--${key}`] = value;
  }
  const accent = appearance.palette?.accent ?? appearance.palette?.gold ?? appearance.accent;
  if (typeof accent === 'string' && /^#[a-f\d]{6}$/i.test(accent)) result['--accent'] = accent;
  if (typeof appearance.fontFamily === 'string' && /^[a-zA-Z0-9 ,"'-]{1,180}$/.test(appearance.fontFamily)) result['--font-display'] = appearance.fontFamily;
  return result;
}


/** Choose the higher-contrast ink for a customer's chosen solid accent. */
export function accentInk(accent = '#3E4E35') {
  if (!/^#[0-9a-f]{6}$/i.test(accent)) return '#FFFFFF';
  const rgb = [1,3,5].map(index => parseInt(accent.slice(index,index+2),16)/255).map(value => value <= .04045 ? value/12.92 : ((value+.055)/1.055)**2.4);
  const luminance = rgb[0]*.2126 + rgb[1]*.7152 + rgb[2]*.0722;
  return (luminance+.05)/.05 > 1.05/(luminance+.05) ? '#000000' : '#FFFFFF';
}

/** The existing editor stores an itinerary as text; keep its words while recognizing optional times. */
export function agendaItems(rundown) {
  return [...rundown.akad, ...rundown.resepsi].flatMap(item => item.title.split('\n').filter(Boolean).map(line => {
    if (item.time) return {time:item.time,title:line};
    const match = /^(\d{1,2}[.:]\d{2})\s+(.+)$/.exec(line.trim());
    return match ? {time:match[1],title:match[2]} : {time:'',title:line};
  }));
}
