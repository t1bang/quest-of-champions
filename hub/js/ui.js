// Small shared pieces: safe HTML, numbers and dates in plain words, icons, pictures, the tooltip and the toast.
import { game, art } from './catalog.js';

// ---------- HTML ----------
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Safe(String(s ?? ''));
// html`<b>${name}</b>`: everything put in is escaped unless it is itself html`` or a list of them.
const put = v => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(put).join('') : v == null || v === false || v === true ? '' : esc(v);
export const html = (parts, ...vals) => new Safe(parts.reduce((a, p, i) => a + p + (i < vals.length ? put(vals[i]) : ''), ''));
export const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
export const fill = (el, content) => { el.innerHTML = String(content); return el; };

// ---------- numbers and dates, always in the arcade's own clock ----------
export const ZONE = 'America/Chicago';
export const n = v => Math.round(v || 0).toLocaleString('en-US');
export const short = v => { v = Math.round(v || 0); return v < 1e4 ? v.toLocaleString('en-US') : v < 1e6 ? (v / 1e3).toFixed(v < 1e5 ? 1 : 0).replace('.0', '') + 'K' : (v / 1e6).toFixed(1).replace('.0', '') + 'M'; };
export const many = (v, one, more = one + 's') => `${n(v)} ${Math.round(v) === 1 ? one : more}`;
export const pct = (a, b) => b ? a > 0 && a / b < .005 ? '<1%' : Math.round(100 * a / b) + '%' : '–';
export const mins = m => m < 1 ? 'under a minute' : m < 90 ? many(m, 'minute') : m < 6000 ? `${(m / 60).toFixed(m < 600 ? 1 : 0).replace('.0', '')} hours` : `${n(m / 60)} hours`;
export const clock = s => { s = Math.round(s || 0); return s < 60 ? `${s} sec` : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} hr ${Math.round(s % 3600 / 60)} min`; };
export const secs = ms => ms == null ? '–' : ms < 950 ? '<1 sec' : `${(ms / 1000).toFixed(ms < 1e4 ? 1 : 0)} sec`;
const fmt = o => new Intl.DateTimeFormat('en-US', { timeZone: ZONE, ...o }), F = { time: fmt({ hour: 'numeric', minute: '2-digit' }), day: fmt({ weekday: 'short', month: 'short', day: 'numeric' }), short: fmt({ month: 'short', day: 'numeric' }), iso: new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }) };
export const today = () => F.iso.format(new Date());
const noon = d => new Date(d + 'T18:00:00Z');                                      // a plain date, safely in the middle of its day
export const day = d => F.day.format(noon(d)), dayShort = d => F.short.format(noon(d));
export const shift = (d, by) => { const x = noon(d); x.setUTCDate(x.getUTCDate() + by); return x.toISOString().slice(0, 10); };
export const dates = count => Array.from({ length: count }, (_, i) => shift(today(), i - count + 1));
export const time = t => F.time.format(new Date(t)), stamp = t => `${F.day.format(new Date(t))}, ${time(t)}`;
export const ago = t => { const s = (Date.now() - new Date(t)) / 1000; return s < 50 ? 'just now' : s < 3300 ? `${Math.max(1, Math.round(s / 60))} min ago` : s < 82800 ? `${Math.round(s / 3600)} hr ago` : s < 1728e2 ? 'yesterday' : `${Math.round(s / 86400)} days ago`; };
// "Today, 4:28 PM" / "Yesterday, 11:55 PM" / "Sat, Dec 19, 4:00 PM", by the arcade's own midnight.
export const when = t => { const d = F.iso.format(new Date(t)), now = today(); return `${d === now ? 'Today' : d === shift(now, -1) ? 'Yesterday' : F.day.format(new Date(t))}, ${time(t)}`; };
export const hrs = s => !s ? '–' : s < 3600 ? `${Math.max(1, Math.round(s / 60))} min` : `${(s / 3600).toFixed(s < 36e3 ? 1 : 0).replace('.0', '')} hr`;
export const hour = h => h % 24 === 0 ? 'midnight' : h === 12 ? 'noon' : `${h % 12 || 12} ${h % 24 < 12 ? 'AM' : 'PM'}`;
export const PERIOD = { 1: 'the last 24 hours', 7: 'the last 7 days', 30: 'the last 30 days', 90: 'the last 90 days' }, BEFORE = { 1: 'the day before', 7: 'the week before', 30: 'the 30 days before', 90: 'the 90 days before' };
// "24% more", "down a third": growth in words, with small counts left as counts so 2 to 4 never reads as a boom.
export function change(now, before) {
  if (before == null) return { t: '', way: 0 };
  if (!before) return now ? { t: 'new', way: 1, small: true } : { t: 'no change', way: 0 };
  const d = now - before, r = d / before; if (Math.abs(r) < .03) return { t: 'about the same', way: 0, r };
  if (before < 20) return { t: `${d > 0 ? '+' : '−'}${n(Math.abs(d))}`, way: Math.sign(d), r, small: true };
  return { t: `${d > 0 ? '+' : '−'}${Math.abs(r) >= 9.95 ? n(Math.abs(r)) + '×' : Math.round(Math.abs(r) * 100) + '%'}`, way: Math.sign(d), r };
}
export const delta = (now, before, flip) => { const c = change(now, before); return html`<span class="${c.way ? ((c.way > 0) !== !!flip ? 'up' : 'down') : ''}">${c.t}</span>`; };
// "+24% on the week before", or a plain sentence when there is nothing to compare or nothing changed.
export const compare = (now, before, days) => { const c = change(now, before); return before == null ? `in ${PERIOD[days]}` : !before && now ? html`<span class="up">New</span>, none ${BEFORE[days]}` : c.way ? html`${delta(now, before)} on ${BEFORE[days]}` : `About the same as ${BEFORE[days]}`; };
const REGION = new Intl.DisplayNames('en', { type: 'region' }); const THE = /^(United|Philippines|Netherlands|Dominican|Bahamas|Maldives|Gambia|Czech Republic|Cayman|Congo|Central African)/;
export const country = (c, inside) => { try { const t = /^[A-Z]{2}$/.test(c || '') ? REGION.of(c) : 'Unknown'; return inside && THE.test(t) ? 'the ' + t : t; } catch { return c; } };
// How long people stay in a game, or a plain statement when that game doesn't measure it.
// The average counts only the people whose time was measured, so a game that began measuring last week isn't made to look short.
export const each = g => g.people ? g.minutes * 60 / (g.timed || g.people) : 0, timed = g => each(g) >= 5, stay = g => timed(g) ? clock(each(g)) : 'not measured';
export const DEVICE = { phone: 'Phone', desktop: 'Computer', tablet: 'Tablet', headset: 'VR headset', unknown: 'Unknown' }, INPUT = { touch: 'Touch', keys: 'Keyboard', mouse: 'Mouse', pad: 'Controller', vr: 'VR hands' };

// ---------- icons: one weight, drawn for this hub ----------
const I = {
  floor: '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>', games: '<path d="M7 3h10v7l2 3v8H5v-8l2-3z"/><path d="M7 10h10M10 16h4"/>', people: '<circle cx="9" cy="8" r="3.4"/><path d="M3 20c0-4 2.6-6 6-6s6 2 6 6M16 5.2a3.2 3.2 0 0 1 0 5.8M17.6 14.4c2.2.7 3.4 2.6 3.4 5.6"/>', live: '<rect x="7" y="3" width="10" height="18" rx="2.4"/><path d="M3.4 8.4c-1 2.3-1 4.9 0 7.2M20.6 8.4c1 2.3 1 4.9 0 7.2"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/>', more: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke-linejoin="round"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="3.4"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', grow: '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>', shrink: '<path d="M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7"/>',
  up: '<path d="M4 17l6-6 4 4 6-8M14.5 7H20v5.5"/>', down: '<path d="M4 7l6 6 4-4 6 8M14.5 17H20v-5.5"/>', star: '<path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.500 9.800l5.900-.8z"/>', clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3 2.2"/>', warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 16.9v.2"/>', check: '<path d="M5 12.500l4.600 4.600L19 7.400"/>', dash: '<path d="M7 12h10"/>', link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  device: '<rect x="3" y="5" width="12" height="9" rx="1.5"/><path d="M6 18h6"/><rect x="15.500" y="9.500" width="5.500" height="9.500" rx="1.500"/>',
  map: '<path d="M12 21s7-6.300 7-11.500A7 7 0 0 0 5 9.500C5 14.700 12 21 12 21z"/><circle cx="12" cy="9.700" r="2.500"/>', pulse: '<path d="M3 12h4l2.500-6 4.500 12 2.500-6H21"/>', mail: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="M4.500 7.500L12 13l7.500-5.500"/>', ask: '<path d="M4 5.500h16v11H11l-4.500 3.500v-3.500H4z"/><path d="M8.500 11h7"/>', gear: '<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>', out: '<path d="M14 5H6a1.500 1.500 0 0 0-1.500 1.500v11A1.500 1.500 0 0 0 6 19h8M10 12h10M16.500 8.500L20 12l-3.500 3.500"/>', save: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>', flag: '<path d="M6 21V4M6 5h11l-2.500 4L17 13H6"/>', gift: '<rect x="4" y="9" width="16" height="11" rx="1.500"/><path d="M4 13h16M12 9v11M12 9c-5 0-5.500-5-2.500-5S12 9 12 9zm0 0c5 0 5.500-5 2.500-5S12 9 12 9z"/>', boss: '<path d="M5 9l3-5 4 3 4-3 3 5v6a7 7 0 0 1-14 0z"/><path d="M9.200 12.500h.1M14.700 12.500h.1" stroke-width="2.800"/>', open: '<path d="M8 6h10v10M18 6L6 18"/>', share: '<path d="M12 15V4M8 7.500L12 3.500l4 4M6 12H5v8h14v-8h-1"/>', plus: '<path d="M12 6v12M6 12h12"/>', minus: '<path d="M6 12h12"/>', send: '<path d="M4 12l16-7-6 15-3-6.500z"/>',
};
export const icon = k => raw(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k] || ''}</svg>`);

// ---------- a game's picture, or its first letter on its own colour ----------
export function pic(id, cls = 'pic') {
  const g = typeof id === 'string' ? game(id) : id, a = art(g);
  return a ? html`<img class="${cls}" src="${a}" alt="" loading="lazy" decoding="async" style="--c:${g.color}">` : html`<span class="${cls} pic" style="--c:${g.color}" aria-hidden="true">${g.name[0]}</span>`;
}
export const to = id => '#game-' + id;

// ---------- tooltip and toast ----------
const tipEl = () => document.getElementById('tip'); let tipTimer;
export const tip = {
  show(content, x, y) { const t = tipEl(); fill(t, content); t.classList.add('on'); const w = t.offsetWidth, h = t.offsetHeight; let left = x + 14, top = y - h - 14; if (left + w > innerWidth - 8) left = x - w - 14; if (left < 8) left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)); if (top < 8) top = y + 18; t.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`; clearTimeout(tipTimer); },
  hide(late) { clearTimeout(tipTimer); tipTimer = setTimeout(() => tipEl()?.classList.remove('on'), late || 0); },
};
// Anything with data-tip explains itself on hover, focus or tap.
for (const [ev, on] of [['pointerover', 1], ['focusin', 1], ['pointerout', 0], ['focusout', 0]]) document.addEventListener(ev, e => { const t = e.target.closest?.('[data-tip]'); if (!t) return; if (!on) return tip.hide(e.pointerType === 'touch' ? 1800 : 0); const r = t.getBoundingClientRect(); tip.show(esc(t.dataset.tip), e.clientX || r.left + r.width / 2, e.clientY || r.top); });
let toastTimer; export function toast(text) { const t = document.getElementById('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 3200); }
export async function copy(text) { try { await navigator.clipboard.writeText(text); toast('Copied'); return true; } catch { toast('Copying is blocked here. Press and hold the link instead.'); return false; } }
export function download(name, text, type = 'text/csv') { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
export const csv = (head, rows) => [head, ...rows].map(r => r.map(c => { let s = String(c ?? ''); if (/^[=+\-@]/.test(s) && isNaN(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; }).join(',')).join('\n');
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
