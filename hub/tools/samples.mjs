// Saves the made-up numbers behind ?demo. Run it against a test copy of the database, never the real one:
//   node tools/samples.mjs http://localhost:8124 test-owner-key
import fs from 'node:fs'; import { GAMES, PAGES } from '../js/catalog.js';
const [, , base, key] = process.argv; if (!/^http:\/\/localhost/.test(base || '')) throw Error('Only a local test copy.');
const call = async (fn, body) => { const r = await fetch(`${base}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ p_key: key, ...body }) }); if (!r.ok) throw Error(fn + ' ' + r.status + ' ' + JSON.stringify(body)); return r.json(); };
const named = (r, a) => r + (Object.keys(a).length ? ' ' + Object.keys(a).sort().map(k => k + '=' + a[k]).join(' ') : ''), out = { at: new Date().toISOString() }, take = async (r, a = {}, as) => { out[as || named(r, a)] = await call('hub_report', { p_report: r, p_args: a }); };
for (const days of [1, 7, 30, 90]) { await take('overview', { days }); await take('sources', { days }); await take('live', { days }); }
for (const g of [...GAMES, ...PAGES]) { await take('overview', { days: 30, game: g.id }); if (!g.page) { await take('sources', { days: 30, game: g.id }); await take('visits', { days: 7, game: g.id, played: 'true' }, `visits days=30 game=${g.id}`); out[`visits days=30 game=${g.id}`].length = Math.min(6, out[`visits days=30 game=${g.id}`].length); } }
for (const k in out) if (/^overview .*game=/.test(k)) out[k].events = out[k].events.slice(0, 130);
await take('trend', { days: 90 }, 'trend'); await take('replay', { days: 30 }, 'replay'); const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10); await take('replay', { day: y }, 'replay day'); await take('week', { days: 30 }, 'week'); await take('flow', { days: 30 }, 'flow');
for (const r of ['cohorts', 'signals', 'records', 'now']) await take(r); await take('feed'); await take('visits', { days: 7, played: 'true' }, 'visits');
out.hub_profiles = await call('hub_profiles', {}); out.hub_profile_time = await call('hub_profile_time', {}); out.hub_feedback = (await call('hub_feedback', {})).map(f => ({ ...f, voice: false }));
const p = out.hub_profiles.find(x => x.name === 'Kay') || out.hub_profiles[0]; out.hub_player = await call('hub_player', { p_id: p.id, p_name: p.name }); for (const x of out.hub_profiles) x.email = null;
fs.mkdirSync(new URL('../demo/', import.meta.url), { recursive: true }); const text = JSON.stringify(out); fs.writeFileSync(new URL('../demo/data.json', import.meta.url), text); console.log(Object.keys(out).length, 'reports', Math.round(text.length / 1024) + ' KB');
