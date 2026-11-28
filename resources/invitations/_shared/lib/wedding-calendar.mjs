/** Calendar follows the invitation's time zone, including dates around midnight. */
export function weddingCalendar(value, locale = "id", timeZone = "Asia/Jakarta") {
 const date = new Date(value);
 if (!value || !Number.isFinite(date.getTime())) return null;
 let parts;
 try { parts = new Intl.DateTimeFormat("en-US", {year:"numeric",month:"numeric",day:"numeric",timeZone}).formatToParts(date); }
 catch { return null; }
 const get = name => Number(parts.find(part => part.type === name)?.value);
 const year = get("year"), month = get("month"), day = get("day");
 const first = new Date(Date.UTC(year, month - 1, 1));
 const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
 const cells = [...Array(first.getUTCDay()).fill(null), ...Array.from({length:days}, (_,index) => index + 1)];
 while (cells.length % 7) cells.push(null);
 return {day, month:new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", {month:"long",year:"numeric",timeZone:"UTC"}).format(first), weeks:Array.from({length:cells.length/7},(_,index)=>cells.slice(index*7,index*7+7))};
}
