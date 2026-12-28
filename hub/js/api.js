// Everything the hub asks the database, in one place. Nothing here can change a game or a player: the only writes are the
// team's own goals and day notes, and calling a boss out.
const HOME = 'https://tdjvnhuygpobdcmhlcms.supabase.co', PUB = 'sb_publishable_hQBcSsJqxa9vLTCAwx2W-w_ZlZDVMxy';
const local = /^(localhost|127\.)/.test(location.hostname), BASE = local ? '' : HOME;
import { fair } from './insights.js';
import { CHANNELS } from './catalog.js';
export const params = new URLSearchParams(location.search);
// boxed: the sample shown inside Claude, where a page can't save files or open a share sheet.
const boxed = document.documentElement.dataset.demo === 'yes';
export const demo = { on: params.has('demo') || boxed, boxed };
export const keep = { get(k, d = null) { try { return JSON.parse(localStorage.getItem('hub.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('hub.' + k, JSON.stringify(v)); } catch {} } };

// ---------- who is signed in ----------
// owner: the hub password, remembered in this browser under the same name the earlier hub used, so nobody signs in again.
// team: a one-hour ticket from a team sign-in, or an approved Google account. Held in memory only.
export const me = { role: null, key: null, token: null, reports: true };
const remember = k => { try { k ? localStorage.setItem('bbh.key', k) : localStorage.removeItem('bbh.key'); } catch {} };
const recall = () => { try { return localStorage.getItem('bbh.key'); } catch { return null; } };
export class Refused extends Error {} export class Missing extends Error {}

export async function rpc(fn, body, { token = me.token, wait = 20000 } = {}) {
  const r = await fetch(`${BASE}/rest/v1/rpc/${fn}`, { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(wait), headers: { apikey: PUB, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) });
  if (r.status === 401 || r.status === 403) throw new Refused('Not allowed');
  if (r.status === 404) throw new Missing(fn);
  if (!r.ok) throw new Error('The database answered ' + r.status);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}

const shelf = new Map();                             // recent answers, so moving between pages is instant
async function ask(id, get, fresh) {
  const had = shelf.get(id); if (had && Date.now() - had.at < fresh) return had.p;
  const p = get(); shelf.set(id, { at: Date.now(), p }); p.catch(() => { if (shelf.get(id)?.p === p) shelf.delete(id); }); return p;
}
export const forget = () => shelf.clear();
// The samples were saved on one day. Every date in them moves along with the calendar, so they never look old.
const noon = d => +new Date(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(d) + 'T18:00Z');
function aged(text) {
  const at = new Date(text.slice(0, 80).match(/"at":"([^"]+)"/)[1]), gap = Date.now() - at, days = Math.round((noon(new Date()) - noon(at)) / 864e5);
  return JSON.parse(text.replace(/"(\d{4}-\d\d-\d\d)(T[^"]+)?"/g, (_, d, t) => JSON.stringify(t ? new Date(+new Date(d + t) + gap).toISOString() : new Date(+new Date(d + 'T18:00Z') + days * 864e5).toISOString().slice(0, 10))));
}
let samples; const sample = async name => { samples ??= fetch('demo/data.json').then(r => r.text()).then(t => Object.fromEntries(aged(t).map(r => [r.name, r.data]))); const all = await samples; if (!(name in all)) throw new Missing(name); return structuredClone(all[name]); };
const tidy = a => Object.fromEntries(Object.entries(a).filter(([, v]) => v != null && v !== ''));
const named = (r, a) => r + (Object.keys(a).length ? ' ' + Object.keys(a).sort().map(k => k + '=' + a[k]).join(' ') : '');

// One of the reports in hub_reports.sql.
export async function report(name, args = {}, fresh = 60000) {
  const a = tidy(args), id = named(name, a); if (demo.on) return ask(id, () => fake(name, a), name === 'now' ? 9000 : 1e9);
  if (!me.reports) throw new Missing(name);
  return ask(id, async () => { try { return await rpc('hub_report', { p_key: me.key, p_report: name, p_args: a }); } catch (e) { if (e instanceof Missing) me.reports = false; throw e; } }, fresh);
}
// One of the functions the earlier hub used. Owners only, except the games list.
export const classic = (fn, body = {}, fresh = 60000) => demo.on ? ask(fn, () => sample(named(fn, tidy(body)).replace(/p_/g, '')).catch(() => sample(fn)), 1e9) : ask(fn + JSON.stringify(body), () => rpc(fn, { p_key: me.key, ...body }), fresh);

// The main report. Before the new reports are installed, an owner's numbers come from the earlier function in the same shape.
export async function overview({ days = 7, game, device } = {}, fresh = 45000) {
  try { return fair(await report('overview', { days, game, device }, fresh)); } catch (e) {
    if (!(e instanceof Missing) || me.role !== 'owner' || demo.on) throw e;
    const d = await classic('hub_stats', { p_days: days, p_game: game || null, p_device: device || null }, fresh);
    const totals = { prev_minutes: null, ...d.totals };                                // it never compared games or minutes with the time before
    return { ...d, old: true, totals, games: (d.games || []).map(g => ({ ...g, prev_people: null, prev_minutes: null })), stay: null, speed: (d.fps || []).map(f => ({ ...f, mid: null, slow: null })), events: (d.events || []).map(x => [x.game, x.game, x.kind, x.total, x.people, x.avg_val, x.avg_val == null ? null : Math.round(x.avg_val * x.total), null]) };
  }
}
export async function rightNow(fresh = 12000) {
  try { return await report('now', {}, fresh); } catch (e) {
    if (!(e instanceof Missing) || me.role !== 'owner') throw e;
    const d = await classic('hub_stats', { p_days: 1, p_game: null, p_device: null }, fresh); return { at: d.now, all: (d.live || []).reduce((a, x) => a + x.people, 0), games: (d.live || []).map(x => [x.game, x.people]), minutes: [], old: true };
  }
}
export async function feed(game, fresh = 12000) {
  try { return await report('feed', { game }, fresh); } catch (e) {
    if (!(e instanceof Missing) || me.role !== 'owner') throw e;
    const d = await classic('hub_stats', { p_days: 1, p_game: game || null, p_device: null }, fresh); return (d.recent || []).filter(x => x.game !== 'live-stream' && !/^(floor:|launch_|cabinet_seconds|ready|pageload|near:)/.test(x.kind)).map((x, i) => ({ id: x.at + x.who + x.kind + i, at: x.at, g: CHANNELS[x.game] || x.game, kind: x.kind, val: null, device: x.device, country: x.country, who: x.who }));
  }
}
export const save = async (k, v) => { if (demo.on) return keep.set('demo.' + k, v); const r = await rpc('hub_report', { p_key: me.key, p_report: 'save', p_args: { k, v } }); shelf.delete('settings'); return r; };
export const settings = async () => { if (demo.on) return { goals: keep.get('demo.goals'), notes: keep.get('demo.notes') || [] }; try { return await report('settings', {}, 300000); } catch { return {}; } };

// ---------- samples: made-up numbers for showing the hub without showing yours ----------
async function fake(name, a) {
  const b = { ...a }; delete b.device; if (name === 'replay' && b.day) return sample('replay day');
  if (name === 'now') {                              // people wander in and out while you look
    const d = await sample('now'), luck = Math.random; d.games = d.games.map(([g, c]) => [g, Math.max(0, c + (luck() < .3 ? 1 : luck() < .35 ? -1 : 0))]).filter(x => x[1]);
    if (luck() < .5) d.games.push([['tiny', 'darts', 'midas', 'claw', 'live-rush-hour', 'bslam'][Math.floor(luck() * 6)], 1]); d.all = d.games.reduce((x, g) => x + g[1], 0); return d;
  }
  for (const id of [named(name, b), named(name, { ...b, days: 30 }), named(name, { game: b.game, days: 30 }), named(name, { days: 30 }), name]) { try { return await sample(id.replace(' game=undefined', '')); } catch {} }
  if (name === 'visits' || name === 'feed') return []; throw new Missing(name);
}

// ---------- signing in and out ----------
export async function hello() {                      // is the remembered password still good, and is the new data installed?
  if (demo.on) { me.role = 'owner'; me.key = 'sample'; return me.role; }
  const m = location.hash.match(/k=([A-Za-z0-9_-]+)/); if (m) { remember(m[1]); history.replaceState(null, '', location.pathname); }
  me.key = recall(); if (!me.key) return null;
  try { return await enter(me.key); } catch (e) { if (e instanceof Refused) { signOut(); return null; } throw e; }
}
async function role() {
  try { const r = await rpc('hub_report', { p_key: me.key, p_report: 'hello' }); me.reports = true; return r.role; }
  catch (e) { if (!(e instanceof Missing)) throw e; me.reports = false; }
  try { await rpc('hub_stats', { p_key: me.key, p_days: 1 }); return 'owner'; } catch (e) { if (!(e instanceof Refused)) throw e; await rpc('hub_arcade_games', { p_key: me.key, p_days: 1, p_device: null }); return 'team'; }
}
export async function enter(password) { me.key = password; me.token = null; const r = await role(); me.role = r; if (r === 'owner') remember(password); return r; }
let ticket = null;
export async function enterTeam(user, password) {
  const t = await rpc('arcade_team_enter', { p_user: user.trim(), p_password: password }); if (!t) throw new Refused('No ticket');
  ticket = t; me.key = t; me.token = null; me.role = await role(); setTimeout(() => location.reload(), 3590e3); return me.role;
}
const code64 = b => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
export async function google() {                     // the arcade's own Google sign-in, which hands a one-time code back to this page
  const v = code64(crypto.getRandomValues(new Uint8Array(48))); sessionStorage.setItem('hub-verifier', v);
  location.assign('https://bigbangarcade.com/reports.html#start=' + code64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)))));
}
export async function googleReturn() {
  const code = new URLSearchParams(location.hash.slice(1)).get('report-code'); if (!code) return null;
  history.replaceState(null, '', location.pathname); let v; try { v = sessionStorage.getItem('hub-verifier'); sessionStorage.removeItem('hub-verifier'); } catch {} if (!v) throw new Refused('No verifier');
  const r = await fetch(HOME + '/auth/v1/token?grant_type=pkce', { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify({ auth_code: code, code_verifier: v }) }); if (!r.ok) throw new Refused('Google');
  const { access_token, expires_in } = await r.json(); me.key = null; me.token = access_token; me.role = await role(); setTimeout(() => location.reload(), Math.max(1, expires_in - 10) * 1000); return me.role;
}
export function signOut() { if (ticket) rpc('arcade_team_leave', { p_ticket: ticket }).catch(() => {}); ticket = null; remember(null); Object.assign(me, { role: null, key: null, token: null }); shelf.clear(); }
