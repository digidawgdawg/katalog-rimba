const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const strings = (value, keys) => isObject(value) && keys.every((key) => typeof value[key] === 'string');
const list = (value, predicate) => Array.isArray(value) && value.every(predicate);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function validSlug(slug) {
  return typeof slug === 'string' && slug.length <= 80 && SLUG.test(slug);
}

function endpoint(apiUrl, slug, apiPath) {
  if (!apiUrl || !validSlug(slug) || !/^\/[a-zA-Z0-9/-]+$/.test(apiPath)) {
    throw new Error('Invitation service is not configured correctly.');
  }
  const url = new URL(apiUrl);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('Invalid invitation service URL.');
  }
  return `${apiUrl.replace(/\/$/, '')}${apiPath}/${encodeURIComponent(slug)}`;
}

/** Validate nested content before a renderer can read fields from it. */
export function isInvitationContent(value) {
  if (!isObject(value)) return false;
  const person = (p) => strings(p, ['name', 'fullName', 'parents', 'photo', 'instagram']);
  const event = (e) => strings(e, ['title', 'day', 'date', 'time', 'venue', 'address', 'mapsUrl', 'embedUrl', 'startISO', 'endISO']);
  return isObject(value.couple) && person(value.couple.bride) && person(value.couple.groom)
    && strings(value.couple, ['hashtag', 'quote'])
    && isObject(value.events) && event(value.events.akad) && event(value.events.resepsi)
    && typeof value.weddingDate === 'string' && Number.isFinite(Date.parse(value.weddingDate))
    && list(value.gallery, (item) => strings(item, ['src', 'alt']))
    && list(value.bankAccounts, (item) => strings(item, ['bank', 'name', 'number']))
    && list(value.loveStory, (item) => strings(item, ['chapter', 'year', 'description', 'image']))
    && strings(value.dressCode, ['theme', 'description'])
    && list(value.dressCode.colors, (item) => strings(item, ['hex', 'name']))
    && list(value.dressCode.avoid, (item) => typeof item === 'string')
    && isObject(value.music) && typeof value.music.src === 'string'
    && isObject(value.sections) && list(value.sections.order, (item) => typeof item === 'string')
    && isObject(value.sections.enabled) && Object.values(value.sections.enabled).every((flag) => typeof flag === 'boolean')
    && (value.rundown === undefined || (isObject(value.rundown) && ['akad', 'resepsi'].every((key) => list(value.rundown[key], (item) => strings(item, ['time', 'title'])))))
    && (value.turutMengundang === undefined || list(value.turutMengundang, (item) => strings(item, ['name', 'note'])))
    && isObject(value.rsvp) && validSlug(value.rsvp.slug);
}

/** Customer requests fail closed; only the explicit demo page uses demoConfig. */
export async function fetchPublishedInvitation(slug, {
  apiUrl = process.env.API_URL,
  apiPath = process.env.INVITATION_API_PATH ?? '/api/v1/invitations',
  fetcher = fetch,
} = {}) {
  const response = await fetcher(endpoint(apiUrl, slug, apiPath), {
    cache: 'no-store', signal: AbortSignal.timeout(5000), headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Invitation is unavailable (${response.status}).`);
  const payload = await response.json();
  if (payload.schema_version !== 1 || !isInvitationContent(payload.content) || payload.content.rsvp.slug !== slug) {
    throw new Error('Invalid invitation data.');
  }
  return payload.content;
}

async function readRsvpBody(request) {
  const maximumBytes = 8192;
  if (Number(request.headers.get('content-length')) > maximumBytes) {
    await request.body?.cancel();
    return null;
  }
  if (!request.body) return '';
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0, body = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return body + decoder.decode();
      bytes += value.byteLength;
      if (bytes > maximumBytes) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch (error) {
    await reader.cancel();
    throw error;
  } finally {
    reader.releaseLock();
  }
}

/** Same-origin theme endpoint; the destination comes exclusively from server configuration. */
export async function forwardRsvpRequest(request, {
  apiUrl = process.env.API_URL,
  apiPath = process.env.INVITATION_API_PATH ?? '/api/v1/invitations',
  fetcher = fetch,
  proxyKey = process.env.RIMBA_RSVP_PROXY_KEY,
  clientIpHeader = process.env.RIMBA_RSVP_CLIENT_IP_HEADER,
} = {}) {
  const json = (message, status) => Response.json({ message }, { status, headers: { 'Cache-Control': 'no-store' } });
  let input;
  try {
    const body = await readRsvpBody(request);
    if (body === null) return json('Isian terlalu panjang.', 413);
    input = JSON.parse(body);
  } catch {
    return json('Isian tidak valid.', 422);
  }
  if (!isObject(input) || !validSlug(input.slug) || typeof input.name !== 'string'
    || !input.name.trim() || input.name.length > 100 || !['yes', 'no', 'maybe'].includes(input.attendance)
    || !Number.isInteger(input.guests) || input.guests < 1 || input.guests > 10
    || (input.message !== undefined && (typeof input.message !== 'string' || input.message.length > 1000))) {
    return json('Periksa nama, kehadiran, jumlah tamu, dan ucapan Anda.', 422);
  }
  const trustedHeader = typeof clientIpHeader === 'string' ? clientIpHeader.toLowerCase() : '';
  const visitorIp = ['cf-connecting-ip', 'x-real-ip'].includes(trustedHeader) ? request.headers.get(trustedHeader) : null;
  if (typeof proxyKey !== 'string' || proxyKey.length < 32 || !visitorIp || !/^[0-9a-f:.]{3,45}$/i.test(visitorIp)) {
    return json('Konfirmasi belum tersedia. Silakan hubungi pemilik undangan.', 503);
  }
  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', encoder.encode(proxyKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sign = async value => Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value))), byte => byte.toString(16).padStart(2, '0')).join('');
    const body = JSON.stringify({ name: input.name.trim(), attendance: input.attendance, guests: input.guests, message: input.message ?? '' });
    const timestamp = String(Math.floor(Date.now() / 1000));
    const visitor = await sign(`visitor\n${visitorIp}`);
    const signature = await sign(`${timestamp}\n${input.slug}\n${visitor}\n${body}`);
    const response = await fetcher(`${endpoint(apiUrl, input.slug, apiPath)}/rsvp`, {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(5000),
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Rimba-Visitor': visitor, 'X-Rimba-Timestamp': timestamp, 'X-Rimba-Signature': signature },
      body,
    });
    if (response.status === 201) return json('Konfirmasi kehadiran berhasil disimpan.', 201);
    if ([404, 422, 429].includes(response.status)) {
      return json(response.status === 429 ? 'Terlalu banyak percobaan. Silakan coba lagi sebentar.' : 'Konfirmasi belum tersimpan. Periksa isian atau status undangan.', response.status);
    }
  } catch {
    // A network failure must never appear as a saved RSVP.
  }
  return json('Konfirmasi belum tersimpan. Silakan coba lagi.', 502);
}
