// Ask a question about the arcade in your own words. The answer comes from the arcade's own analyst, which only sees the totals sent with the question.
import { overview, report, classic, rpc, me, keep, demo } from '../api.js';
import { game, isGame, GAMES } from '../catalog.js';
import { html, fill, $, icon, n, many, pct, clock, secs, PERIOD, DEVICE, timed, stay } from '../ui.js';
import { sort, label, places } from '../words.js';
import { notes } from '../insights.js';

const ANALYST = 'https://bba-hub-analyst.tinyprompters.workers.dev/ask', TRY = ['What should we work on this week?', 'Which game is growing the fastest?', 'Why do people leave GTA380?', 'Which fighters are too strong?', 'Where should we post next?', 'How is LIVE doing?'];
let talk = [], busy = false;
export default {
  title: 'Ask',
  draw(root, ctx) {
    fill(root, html`<h1>Ask the arcade</h1><p class="field">Questions about games, players and what to do next, answered from your own numbers.</p><section class="panel"><div class="chat" id="chat" aria-live="polite"></div><div class="row" id="try"></div><form class="row" id="form" style="flex-wrap:nowrap"><input type="text" id="q" maxlength="400" placeholder="What do you want to know?" aria-label="Your question" autocomplete="off"><button class="btn" aria-label="Ask">${icon('send')}</button></form></section>`);
    const show = () => { fill($('#chat', root), html`${talk.map(m => html`<div class="${m.me ? 'me' : 'it'}">${m.text}${m.note ? html`<small>${m.note}</small>` : ''}</div>`)}${busy ? html`<div class="it">Reading the numbers…</div>` : ''}`); fill($('#try', root), talk.length ? '' : html`${TRY.map(t => html`<button class="btn soft" data-q="${t}">${t}</button>`)}`); $('#chat', root).lastElementChild?.scrollIntoView({ block: 'nearest' }); };
    const go = async q => { q = q.trim().slice(0, 400); if (!q || busy) return; if (/@\S+\.|password\s*[:=]|bearer\s|eyJ[\w-]{16}|\bsk-[\w-]{10}/i.test(q)) { talk.push({ text: 'Leave out email addresses and passwords, and ask again.' }); return show(); } talk.push({ me: 1, text: q }); busy = true; $('#q', root).value = ''; show(); let a; try { a = await answer(q, ctx); } catch (e) { console.warn(e); a = { text: e.message === 'limit' ? 'That’s all the questions for now. Try again in a little while.' : 'The analyst didn’t answer. Your numbers are fine, so try again in a minute.' }; } busy = false; talk.push(a); if (ctx.alive()) show(); };
    $('#form', root).onsubmit = e => { e.preventDefault(); go($('#q', root).value); }; $('#try', root).onclick = e => { const b = e.target.closest('[data-q]'); if (b) go(b.dataset.q); }; show();
  },
};

async function answer(q, ctx) {
  if (demo.on) return { text: 'This is the sample version, so there’s nobody to ask. In the real hub, the arcade’s analyst answers from your own numbers.' };
  const days = /90 days|three months|quarter/i.test(q) ? 90 : /30 days|month/i.test(q) ? 30 : /week|7 days/i.test(q) ? 7 : /today|24 hours|yesterday/i.test(q) ? 1 : ctx.days, soft = p => p.catch(() => null);
  const named = GAMES.filter(g => q.toLowerCase().includes(g.name.toLowerCase().replace(/ live$/, '')) || (g.word || '').split(' ').some(w => w.length > 4 && q.toLowerCase().includes(w))).slice(0, 3);
  const [snap, d, sources, live, signals, week, ...deep] = await Promise.all([rpc('arcade_analyst_snapshot', { p_key: me.key, p_days: days, p_device: ctx.device || null }), soft(overview({ days, device: ctx.device })), soft(report('sources', { days, device: ctx.device })), soft(report('live', { days })), soft(report('signals', {}, 300000)), soft(report('week', { days: Math.max(28, days) })), ...named.map(g => soft(overview({ days, game: g.id, device: ctx.device })))]);
  if (!snap?.pass) throw Error('limit');
  const row = g => ({ game: game(g.game).name, where: game(g.game).site, players: g.people, before: g.prev_people, opened: g.visitors, stay: timed(g) ? stay(g) : 'not measured', loads_in: g.load_ms ? secs(g.load_ms) : undefined, fps: g.fps || undefined, errors: g.errors || undefined, got_in: g.visitors > 4 && g.by_device?.length ? g.by_device.map(x => `${x[2]} of ${x[1]} on ${(DEVICE[x[0]] || x[0]).toLowerCase()}${x[4] ? ` (${x[4]} saw it fail)` : ''}`) : undefined }), look = {};
  named.forEach((g, i) => { const x = deep[i]; if (!x) return; const { groups } = sort(x.events); look[g.name] = { steps: x.funnel, came_back: x.retention && pct(x.retention.back, x.retention.back_base), moments: x.events.slice(0, 30).map(e => [label(e[2]), e[3], e[4], e[5]]), fighters: groups.outcome?.map(o => [o.name, 'won ' + pct(o.total, o.n), 'of ' + o.n]).slice(0, 25) }; });
  const packed = { window: PERIOD[days], device: ctx.device || 'every device', note: 'players = people who really played, counted once the game was ready; opened = everyone who opened the page; got_in = how many of them were still there when it was ready, by device; before = the same length of time just before', totals: d?.totals, back: d?.retention, games: (d?.games || []).filter(g => isGame(g.game)).slice(0, 34).map(row), what_changed: d ? notes(d, { signals, sources, week }).slice(0, 8).map(x => `${x.title}. ${x.text}`) : [], came_from: sources ? places(sources.list).slice(0, 10).map(s => [s.name, s.visitors + ' visitors', clock(s.minutes * 60 / Math.max(1, s.visitors)) + ' each', pct(s.back, s.visitors) + ' came back']) : [], live: live?.totals, look };
  const context = talk.filter(m => !m.failed).slice(-7, -1).map(m => [m.me ? 'You' : 'Analyst', m.text.slice(0, 300)]); while (JSON.stringify(packed).length > 25000 && packed.games.length > 10) packed.games.length -= 6;
  const r = await fetch(ANALYST, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pass: snap.pass, question: q, context, report: packed }), signal: AbortSignal.timeout(40000) }); if (!r.ok) throw Error('analyst ' + r.status); const a = (await r.json()).answer; if (!a) throw Error('empty');
  return { text: a.replace(/\*\*/g, '').replace(/^#+\s*/gm, ''), note: `From ${PERIOD[days]}. Check anything important against the pages before you act on it.` };
}
