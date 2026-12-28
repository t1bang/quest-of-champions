// The front page: a small model of the arcade with everyone who played standing at their machine, and what changed underneath.
import { overview, report, feed, settings, keep, demo } from '../api.js';
import { filters, wire, onNow } from '../main.js';
import { GAMES, game, isGame } from '../catalog.js';
import { html, fill, $, $$, icon, pic, to, n, short, many, mins, clock, stay, timed, delta, compare, pct, dates, day, shift, today, hour, ago, time, country, DEVICE, PERIOD, BEFORE, tip, toast, calm } from '../ui.js';
import { lines, spark, columns } from '../charts.js';
import { headline, notes } from '../insights.js';
import { said } from '../words.js';

const PLACES = { bar: ['The bar', 'What people told us', '#inbox'], prizes: ['The prize counter', 'What players bought and earned', '#people'], stage: ['The LIVE stage', 'Streams, gifts and new followers', '#live'] };
let live = keep.get('live', false), on = null;                               // on: the picked day in the replay, or null for the usual day

export default {
  title: 'Floor', wide: true,
  draw(root, ctx) {
    ctx.live = live;
    fill(root, html`<section class="hero"><div class="say"><h1 id="say">&nbsp;</h1><p id="sub"></p>${filters(ctx, { now: true })}</div>
      <div class="stage" id="stage"><canvas tabindex="0" role="application" aria-label="A model of the arcade. The list under it has the same numbers."></canvas><div id="flags"></div><div class="mapkeys"><button data-map="share" aria-label="Make a picture to post">${icon('share')}</button><button data-map="full" aria-label="Full screen">${icon('grow')}</button><button data-map="in" aria-label="Zoom in">${icon('plus')}</button></div></div>
      <p class="key" id="key"></p><div class="replay" id="replay" hidden></div></section><div class="in" id="under"></div><div id="peek"></div>`);
    wire(root, ctx, d => { const was = live; live = !d; keep.set('live', live); if (live !== was || live) { ctx.set('days', d || ctx.days); return false; } });
    const model = { floor: null, people: {}, unit: 1, flags: [] }, now = { d: null };
    ctx.off(() => { model.floor?.destroy(); model.floor = null; document.body.style.overflow = ''; });
    build(root, ctx, model); if (live) right(root, ctx, model, now); else past(root, ctx, model);
  },
};

// ---------- the model ----------
async function build(root, ctx, m) {
  const canvas = $('#stage canvas', root), stage = $('#stage', root); let floor;
  try { const { createFloor } = await import('../floor.js'); floor = await createFloor(canvas, { games: GAMES, onPick: id => peek(root, m, id, ctx), onHover: (id, x, y) => { if (!id) return tip.hide(); const c = m.people[id]; tip.show(PLACES[id] ? html`<b>${PLACES[id][0]}</b><br>${PLACES[id][1]}` : html`<b>${game(id).name}</b><br>${c ? many(c, 'person', 'people') : 'Nobody'}${m.when ? ` ${m.when}` : ''}`, x, y); }, base: '.' }); }
  catch (e) { console.warn(e); stage.hidden = true; $('#replay', root).hidden = true; return; }      // no 3D on this device: everything else still works
  if (!ctx.alive()) return floor.destroy(); m.floor = floor; floor.onDraw = () => place(root, m); const clear = () => { const say = $('.say', root); floor.setLeft(getComputedStyle(say).position === 'absolute' ? say.offsetLeft + say.offsetWidth - 40 : 0); }; clear(); addEventListener('resize', clear); ctx.off(() => removeEventListener('resize', clear)); if (m.pending) m.pending(); if (!calm) floor.play(true);
  stage.addEventListener('click', e => {
    const f = e.target.closest('.flag'); if (f) return peek(root, m, f.dataset.g, ctx); const b = e.target.closest('[data-map]'); if (!b) return; if (b.dataset.map === 'share') return picture(root, ctx, m).catch(e => { console.warn(e); toast('This device couldn’t make the picture.'); }); if (b.dataset.map === 'in') { if (floor.zoomed && b.dataset.out) { floor.reset(); } else floor.zoom(1.9); b.dataset.out = floor.zoomed ? '1' : ''; fill(b, icon(floor.zoomed ? 'minus' : 'plus')); b.setAttribute('aria-label', floor.zoomed ? 'Zoom out' : 'Zoom in'); return; }
    const full = stage.classList.toggle('full'); document.body.style.overflow = full ? 'hidden' : ''; canvas.dataset.free = full ? '1' : ''; fill(b, icon(full ? 'shrink' : 'grow')); b.setAttribute('aria-label', full ? 'Leave full screen' : 'Full screen'); floor.resize();
  });
  canvas.addEventListener('keydown', e => { const k = { '+': () => floor.zoom(1.4), '=': () => floor.zoom(1.4), '-': () => floor.zoom(.7), Escape: () => stage.classList.contains('full') ? $('[data-map=full]', stage).click() : floor.reset() }[e.key]; if (k) { e.preventDefault(); k(); } });
}
// Names over the busiest machines. A name that would cover another waits until you zoom in.
function flags(root, m, counts, most) { const top = Object.entries(counts).filter(([id, c]) => c > 0 && isGame(id) && m.floor?.spots[id]).sort((a, b) => b[1] - a[1]); m.flags = top; const box = $('#flags', root); fill(box, html`${top.map(([id, c]) => html`<button class="flag" data-g="${id}">${game(id).name.replace(/ LIVE$/, '')}<b class="num">${short(c)}</b></button>`)}`); m.most = most; m.size = new Map($$('.flag', box).map(f => [f.dataset.g, [f, f.offsetWidth, f.offsetHeight]])); place(root, m); }
function place(root, m) {
  if (!m.floor || !m.size) return; const put = [], W = $('#stage', root).clientWidth, say = $('.say', root), top = getComputedStyle(say).position === 'absolute' ? [say.offsetLeft - 10, say.offsetTop, say.offsetLeft + say.offsetWidth, say.offsetTop + say.offsetHeight + 8] : null, room = m.floor.zoomed ? 40 : m.most || (W < 700 ? 6 : 10); let used = 0;
  for (const [id] of m.flags) { const [f, w, h] = m.size.get(id), p = m.floor.at(id); if (!p) continue; const x = p.x - w / 2, y = p.y - h - 8, ok = used < room && p.on && x > 4 && x + w < W - 4 && y > 2 && !put.some(q => x < q[2] + 4 && x + w > q[0] - 4 && y < q[3] + 4 && y + h > q[1] - 4) && !(top && x < top[2] && x + w > top[0] && y < top[3]); f.style.display = ok ? '' : 'none'; if (ok) { used++; put.push([x, y, x + w, y + h]); f.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } }
}
function crowd(m, counts, { walk = true, unit = 1, small = .5 } = {}) { const c = {}; for (const [id, v] of Object.entries(counts)) if (isGame(id) && v >= small * unit) c[id] = Math.min(14, Math.max(1, Math.round(v / unit))); m.floor?.setCrowd(c, { walk }); }
const UNITS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000], unitFor = counts => { const v = Object.entries(counts).filter(([g]) => isGame(g)).map(x => x[1]), top = Math.max(1, ...v), all = v.reduce((a, b) => a + b, 0); return UNITS.find(u => top / u <= 13 && all / u <= 170) || 1000; };
const later = (m, f) => { m.pending = f; if (m.floor) f(); };

// A tapped machine opens a small card with a way in.
function peek(root, m, id, ctx) {
  const box = $('#peek', root); m.floor.select(id); m.floor.setTrails(null); m.picked = id; if (!id) return void fill(box, ''); tip.hide(); const place = PLACES[id], g = !place && game(id), r = m.rows?.find(x => x.game === id), c = m.people[id] || 0;
  fill(box, html`<div class="peek" role="dialog" aria-label="${place ? place[0] : g.name}">${place ? html`<span class="pic" style="--c:#1f1235">${icon({ bar: 'mail', prizes: 'gift', stage: 'live' }[id])}</span>` : pic(id)}<h3>${place ? place[0] : g.name}</h3><p>${place ? place[1] + '.' : r ? html`${many(r.people, 'player')} in ${PERIOD[m.days]}${r.people ? html`${timed(r) ? `, ${stay(r)} each` : ''}. ${r.prev_people ? html`${compare(r.people, r.prev_people, m.days)}.` : ''}` : '.'}` : c ? `${many(c, 'person is', 'people are')} here now.` : `Nobody has played it in ${PERIOD[m.days] || 'a while'}.`}</p><p class="next" id="next"></p><button class="x" aria-label="Close">${icon('close')}</button><a class="btn" href="${place ? place[2] : to(id)}">${place ? 'Open' : `See everything about ${g.name}`}</a></div>`);
  $('.x', box).onclick = () => { m.floor.select(null); m.floor.setTrails(null); fill(box, ''); };
  // White trails on the floor show where its players go next in the same visit.
  if (!place) report('flow', { days: Math.max(30, ctx.days), device: ctx.device }, 300000).then(f => { const next = f.next.filter(x => x[0] === id && isGame(x[1]) && m.floor?.spots[x[1]]).slice(0, 5).map(x => [x[1], x[2]]); if (!m.floor || m.picked !== id || !$('#next', box)) return; m.floor.setTrails(id, next); if (next.length) fill($('#next', box), html`Then they go to ${next.slice(0, 3).map(([g], i, l) => html`${i ? i === l.length - 1 ? ' and ' : ', ' : ''}<b>${game(g).name}</b>`)}.`); }).catch(() => {});
}

// ---------- a day, week or month ----------
async function past(root, ctx, m) {
  const args = { days: ctx.days, device: ctx.device }, span = Math.max(ctx.days, 14), ask = overview(args), trend = report('trend', { days: Math.max(31, ctx.days), device: ctx.device }), under = $('#under', root); m.days = ctx.days; m.when = 'played in ' + PERIOD[ctx.days];
  fill(under, html`<section class="panel" id="nums"><div class="nums">${['', '', '', ''].map(() => html`<div><span class="k">&nbsp;</span><span class="big">–</span><span class="d">&nbsp;</span></div>`)}</div></section><div class="cols lead"><section class="panel"><header><h2>What changed</h2></header><div id="notes" style="min-height:240px"></div></section><section class="panel"><header><h2>Busiest games</h2><a class="link" href="#games">All games</a></header><div id="top" style="min-height:240px"></div></section></div>
    <section class="panel"><header><h2>Day by day</h2><div class="seg" role="group" aria-label="What to show">${[['p', 'Players'], ['m', 'Hours']].map(([k, t], i) => html`<button data-show="${k}" aria-pressed="${String(!i)}">${t}</button>`)}</div></header><div id="days" style="min-height:260px"></div></section>${ctx.owner ? html`<section class="panel"><header><h2>Just now</h2></header><div id="feed" style="min-height:120px"></div></section>` : ''}`);
  ctx.part('#nums', ask, async (d, el) => {
    fill($('#say', root), headline(d)); fill($('#sub', root), sub(d)); m.rows = d.games; m.people = Object.fromEntries(d.games.map(g => [g.game, g.people])); later(m, () => still(root, m));
    const t = d.totals, s = d.days_series.filter(x => x.day !== today()), f = d.funnel; let line = { p: s.map(x => x.people), m: s.map(x => x.minutes), v: s.map(x => x.people / Math.max(1, x.visitors)) }; if (ctx.days === 1) line = {}; const each = t.people ? t.minutes * 60 / t.people : 0, was = t.prev_people ? t.prev_minutes * 60 / t.prev_people : 0;
    fill(el, html`<div class="nums"><div><span class="k">Players</span><span class="big">${n(t.people)}</span><span class="d">${compare(t.people, t.prev_people, d.days)}</span>${spark(line.p)}</div><div><span class="k">Time played</span><span class="big">${t.minutes < 90 ? `${n(t.minutes)} min` : `${n(t.minutes / 60)} hr`}</span><span class="d">${compare(t.minutes, t.prev_minutes, d.days)}</span>${spark(line.m)}</div>
      <div><span class="k">Average stay</span><span class="big">${clock(each).replace(/ (\d+) min$/, (_, x) => ` ${x} min`)}</span><span class="d">${was ? html`${delta(each / 60, was / 60).toString().includes('new') ? '' : each > was * 1.03 ? html`<span class="up">Longer</span> than ${clock(was)}` : each < was * .97 ? html`<span class="down">Shorter</span> than ${clock(was)}` : 'About the same'}` : 'per player'}</span></div><div><span class="k">Visitors who play</span><span class="big">${pct(f.played, f.visited)}</span><span class="d">${n(f.played)} of ${n(f.visited)} who opened a page</span>${spark(line.v)}</div></div>`);
  });
  ctx.part('#top', ask, (d, el) => { const list = d.games.filter(g => isGame(g.game)).slice(0, 7); fill(el, list.length ? html`<div class="games">${list.map(g => html`<a class="game" href="${to(g.game)}">${pic(g.game)}<span class="who"><b>${game(g.game).name}</b><small>${timed(g) ? `${stay(g)} each` : game(g.game).kind}${g.prev_people == null ? '' : html`, ${delta(g.people, g.prev_people)}`}</small></span><span class="far"><b class="num">${n(g.people)}</b><small>${g.people === 1 ? 'player' : 'players'}</small></span></a>`)}</div>` : html`<p class="empty">Nobody has played yet. Pick a longer time.</p>`); });
  const soft = p => p.catch(() => null), extra = Promise.all([soft(report('signals', {}, 300000)), soft(report('sources', args)), soft(report('week', { days: Math.max(28, ctx.days), device: ctx.device })), soft(report('records', {}, 600000)), soft(settings()), soft(trend)]);
  ctx.part('#notes', Promise.all([ask, extra]), ([d, [signals, sources, week, records, set, tr]], el) => { const list = notes(d, { signals: ctx.device ? null : signals, sources, week, records, goals: set?.goals, trend: tr }).slice(0, 5); fill(el, list.length ? html`<div class="notes">${list.map(x => html`<${x.href ? 'a' : 'div'} class="note ${x.tone}" ${x.href ? html`href="${x.href}"` : ''}><i>${icon(x.icon)}</i><div><b>${x.title}</b><span>${x.text}</span></div></${x.href ? 'a' : 'div'}>`)}</div>` : html`<p class="empty">Nothing stands out yet. This fills in as more people play.</p>`); });
  const chart = (d, el, k, set) => { const list = dates(Math.max(14, ctx.days)), at = Object.fromEntries(d.sites.map(([x, s, p, v, mi]) => [s + x, k === 'p' ? p : mi / 60])); lines(el, { days: list, goal: k === 'm' && set?.goals?.hours ? set.goals.hours / 30 : 0, what: k === 'p' ? 'players' : 'hours', series: [{ name: 'Main arcade', color: 'var(--main)', values: list.map(x => at['main' + x] || 0) }, { name: 'LIVE', color: 'var(--live)', values: list.map(x => at['live' + x] || 0) }], notes: set?.notes || [] }); };
  let k = 'p'; ctx.part('#days', Promise.all([trend, soft(settings())]), ([d, set], el) => { chart(d, el, k, set); $$('[data-show]', under).forEach(b => b.onclick = () => { k = b.dataset.show; $$('[data-show]', under).forEach(x => x.setAttribute('aria-pressed', String(x === b))); chart(d, el, k, set); }); }, async (e, el) => { const d = await ask; lines(el, { days: d.days_series.map(x => x.day), what: 'players', series: [{ name: 'Players', color: 'var(--main)', values: d.days_series.map(x => x.people) }] }); });
  if (ctx.owner) moments(root, ctx); replay(root, ctx, m);
}
const sub = d => { const t = d.totals, top = d.games.filter(g => isGame(g.game) && g.people).sort((a, b) => b.minutes - a.minutes || b.people - a.people)[0]; return t.people ? html`They played for ${mins(t.minutes)}${top ? html`, most of all in <b>${game(top.game).name}</b>` : ''}${/\.$/.test(top ? game(top.game).name : '') ? '' : '.'} ${t.new_people && !d.young ? `${pct(t.new_people, t.people)} were here for the first time.` : ''}` : 'Pick a longer time to see who was here.'; };
function still(root, m) { const u = m.unit = unitFor(m.people), top = Math.max(1, ...Object.values(m.people)); crowd(m, m.people, { unit: u, small: .3 }); m.floor.setLight(.94); m.floor.setHeat(Object.fromEntries(Object.entries(m.people).filter(([g]) => isGame(g)).map(([g, v]) => [g, v / top]))); fill($('#key', root), u > 1 ? `One figure is about ${n(u)} players` : 'One figure is one player'); flags(root, m, m.people); }

// ---------- press play and watch a day ----------
async function replay(root, ctx, m) {
  const box = $('#replay', root); let d, at = null, going = 0, last = 0, by, all, names;
  const load = async () => { try { d = await report('replay', on ? { day: on, device: ctx.device } : { days: Math.max(7, ctx.days), device: ctx.device }, 120000); } catch { return false; } if (!ctx.alive()) return false; by = Array.from({ length: 96 }, () => ({})); for (const [b, g, v] of d.games) by[b][g] = v; all = Array(96).fill(0); for (const [b, v] of d.all) all[b] = v; return true; };
  if (!await load()) return; box.hidden = false;
  const label = () => on ? (on === today() ? 'Today' : on === shift(today(), -1) ? 'Yesterday' : day(on)) : 'A usual day';
  const paint = () => {
    const max = Math.max(1, ...all), end = on === today() ? Math.floor((new Date().toLocaleString('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hour12: false }) % 24) * 4 + new Date().getMinutes() / 15) : 95;
    fill(box, html`<button class="play" aria-pressed="${String(!!going)}" aria-label="${going ? 'Stop' : `Play ${label().toLowerCase()}`}">${icon(going ? 'pause' : 'play')}</button><div class="bar" role="slider" tabindex="0" aria-label="Time of day" aria-valuemin="0" aria-valuemax="95" aria-valuenow="${at ?? 0}" aria-valuetext="${at == null ? 'Not playing' : hour(at / 4 | 0)}"><svg viewBox="0 0 960 54" preserveAspectRatio="none" aria-hidden="true">${all.map((v, i) => html`<rect x="${i * 10 + 1}" width="8" y="${36 - Math.max(v ? 3 : 1, 34 * v / max)}" height="${Math.max(v ? 3 : 1, 34 * v / max)}" rx="2" fill="currentColor" opacity="${i > end ? .12 : at == null ? .5 : i <= at ? .95 : .3}"/>`)}</svg></div>
      <div class="day"><button data-day="-1" aria-label="Day before">${icon('left')}</button><span>${label()}${at != null ? html`, ${time(new Date(Date.UTC(2026, 0, 5, 6 + (at >> 2), at % 4 * 15)))}: about ${many(all[at], 'person', 'people')}` : ''}</span><button data-day="1" aria-label="${on === today() ? 'A usual day' : 'Next day'}">${icon('right')}</button></div>`);
  };
  const step = () => { const h = at / 4, sun = Math.max(0, Math.min(1, Math.sin((h - 6.2) / 11.6 * Math.PI) * 1.5 + .06)); m.floor.setLight(sun); m.people = Object.fromEntries(Object.entries(by[at]).map(([g, v]) => [g, Math.round(v * 10) / 10])); m.when = `at ${hour(at / 4 | 0)}`; crowd(m, by[at], { small: on ? .5 : .34 }); const top = Math.max(1, ...Object.values(by[at])); m.floor.setHeat(Object.fromEntries(Object.entries(by[at]).map(([g, v]) => [g, v / top]))); fill($('#key', root), on ? 'One figure is one player' : 'One figure is about one player'); flags(root, m, Object.fromEntries(Object.entries(by[at]).map(([g, v]) => [g, Math.round(v)]).filter(x => x[1])), innerWidth < 700 ? 4 : 6); paint(); };
  const stop = back => { cancelAnimationFrame(going); going = 0; if (back) { at = null; m.people = Object.fromEntries((m.rows || []).map(g => [g.game, g.people])); m.when = 'played in ' + PERIOD[ctx.days]; m.floor && still(root, m); } paint(); };
  const run = t => { if (!ctx.alive()) return; if (t - last > 260) { last = t; if (at >= 95) return stop(true); at++; step(); } going = requestAnimationFrame(run); };
  ctx.off(() => cancelAnimationFrame(going)); paint();
  box.addEventListener('click', async e => {
    if (e.target.closest('.play')) { if (going) return stop(false); if (!m.floor) return; if (at == null || at >= 95) at = -1; last = 0; going = requestAnimationFrame(run); return paint(); }
    const b = e.target.closest('[data-day]'); if (!b) return; const by1 = +b.dataset.day; on = by1 > 0 ? (on == null ? null : on === today() ? null : shift(on, 1)) : on == null ? today() : shift(on, -1); cancelAnimationFrame(going); going = 0; await load(); if (at != null) step(); else paint(); $(`[data-day="${by1}"]`, box)?.focus();
  });
  const drag = e => { const r = $('.bar', box).getBoundingClientRect(), v = Math.max(0, Math.min(95, Math.floor((e.clientX - r.left) / r.width * 96))); if (v !== at && m.floor) { cancelAnimationFrame(going); going = 0; at = v; step(); } }; let held = false;
  box.addEventListener('pointerdown', e => { if (e.target.closest('.bar')) { held = true; drag(e); } }); const move = e => held && drag(e), up = () => { held = false; }; addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); ctx.off(() => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
  box.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!k || !e.target.closest('.bar') || !m.floor) return; e.preventDefault(); cancelAnimationFrame(going); going = 0; at = Math.max(0, Math.min(95, (at ?? 47) + k)); step(); $('.bar', box).focus(); });
}

// ---------- right now ----------
function right(root, ctx, m, st) {
  const under = $('#under', root); m.days = 1; m.when = 'here now'; fill($('#say', root), 'Looking around…');
  fill(under, html`<div class="cols lead"><section class="panel"><header><h2>The last hour</h2></header><div id="hour" style="min-height:170px"></div></section><section class="panel"><header><h2>Who’s where</h2></header><div id="where"></div></section></div>${ctx.owner ? html`<section class="panel"><header><h2>Just now</h2></header><div id="feed" style="min-height:120px"></div></section>` : ''}`);
  ctx.off(onNow(d => {
    m.people = Object.fromEntries(d.games); const games = d.games.filter(([g]) => isGame(g)), lobby = m.people.arcade || 0; fill($('#say', root), headline(null, { live: true, now: d }));
    fill($('#sub', root), games.length ? html`The most are at <b>${game(games[0][0]).name}</b>${/\.$/.test(game(games[0][0]).name) ? '' : '.'}${lobby ? ` ${many(lobby, 'person is', 'people are')} walking around the lobby.` : ''}` : lobby ? `${many(lobby, 'person is', 'people are')} walking around the lobby.` : 'The model fills up again the moment someone starts a game.');
    later(m, () => { const t = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).format(new Date()); m.floor.setLight(Math.max(0, Math.min(1, Math.sin((t - 6.2) / 11.6 * Math.PI) * 1.5 + .06))); const c = Object.fromEntries(games); crowd(m, c, { small: 1 }); m.floor.setHeat(Object.fromEntries(games.map(([g]) => [g, 1]))); fill($('#key', root), 'One figure is one person, updated every 15 seconds'); flags(root, m, c, 14); });
    if (d.minutes.length) { const v = Array(60).fill(0); for (const [k, c] of d.minutes) if (k < 60) v[59 - k] = c; columns($('#hour', root), { labels: v.map((_, i) => `${59 - i} min ago`), values: v, tips: i => `${i === 59 ? 'This minute' : `${59 - i} minutes ago`}: ${many(v[i], 'person', 'people')}`, ticks: [[0, 'An hour ago'], [30, '30 min'], [59, 'Now']] }); } else fill($('#hour', root), html`<p class="empty">Nobody in the last hour.</p>`);
    fill($('#where', root), games.length || lobby ? html`<div class="games">${[...games, ...(lobby ? [['arcade', lobby]] : [])].map(([g, c]) => html`<a class="game" href="${to(g)}">${pic(g)}<span class="who"><b>${game(g).name}</b><small>${game(g).kind || 'Walking around'}</small></span><span class="far"><b class="num">${c}</b></span></a>`)}</div>` : html`<p class="empty">Nobody has touched a game in the last three minutes.</p>`);
  })); if (ctx.owner) moments(root, ctx);
}

// ---------- the latest moments, for the owner ----------
// One line for each person at each game: the last things they did there, in order. Opening it and starting it say nothing once they did more.
const LOBBY = { load: 'came to the lobby', play: 'walked around' }, plain = k => /^(load|play|laser_start$|mini:)/.test(k);
function tidy(list) {
  const by = new Map(); for (const x of list) { const id = x.who + x.g, had = by.get(id); if (had && new Date(had.end) - new Date(x.at) < 72e5) { had.did.unshift(x); had.end = x.at; } else by.set(had ? id + x.id : id, { ...x, end: x.at, did: [x] }); }
  return [...by.values()].map(x => { const more = x.did.filter(y => !plain(y.kind)), use = more.length ? more : [x.did.find(y => plain(y.kind) && y.kind !== 'load') || x.did[0]], what = [...new Set(use.map(y => x.g === 'arcade' && LOBBY[y.kind] || (plain(y.kind) && y.kind !== 'load' ? 'started playing' : said(y.kind, y.val))))].slice(-3); return { ...x, text: what.length > 1 ? `${what.slice(0, -1).join(', ')} and ${what.at(-1)}` : what[0] }; });
}
function moments(root, ctx) {
  let seen = null; const show = async () => { const list = await feed().catch(() => null), el = $('#feed', root); if (!el || !ctx.alive()) return; if (!list) return void fill(el, html`<p class="empty">The latest moments didn’t arrive.</p>`); const first = seen === null, old = seen || new Set(); seen = new Set(list.map(x => x.id));
    fill(el, list.length ? html`<div class="feed">${tidy(list).slice(0, innerWidth < 700 ? 8 : 14).map(x => html`<div class="${!first && !old.has(x.id) ? 'fresh' : ''}"><span>Someone${x.country ? ` in ${country(x.country, true)}` : ''} <b>${x.text}</b> <small>${game(x.g).name}${x.device ? `, ${(DEVICE[x.device] || x.device).toLowerCase()}` : ''}</small></span><time datetime="${x.at}">${ago(x.at)}</time></div>`)}</div>` : html`<p class="empty">Nothing yet today.</p>`); };
  show(); ctx.every(15000, show);
}

// ---------- a picture to post: the model, the headline and nothing private ----------
async function picture(root, ctx, m) {
  const say = $('#say', root).textContent.trim(), W = 1080, H = 1350, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), sharp = Math.min(2, devicePixelRatio || 1);
  toast('Making the picture…'); await document.fonts.load('84px "Tilt Warp"').catch(() => {}); g.fillStyle = '#ffb71b'; g.fillRect(0, 0, W, H);
  // The model is drawn again off screen, large, so the picture is sharp on any phone.
  const big = document.createElement('canvas'); big.style.cssText = `position:fixed;left:-9999px;top:0;width:${W / sharp}px;height:${1070 / sharp}px`; document.body.append(big); let floor;
  try { const { createFloor } = await import('../floor.js'); floor = await createFloor(big, { games: GAMES, base: '.' }); const u = unitFor(m.people), few = {}; for (const [id, v] of Object.entries(m.people)) if (isGame(id) && v >= .3 * u) few[id] = Math.min(14, Math.max(1, Math.round(v / u))); floor.setCrowd(few, { walk: false }); floor.settle(); g.drawImage(big, 45, 336, 990, 981); } finally { floor?.destroy(); big.remove(); }
  // Good news gets its comparison. A quieter week just says how many.
  const words = say.replace(/, [^,]+ fewer than .*$/, '').split(' '), lines = []; let size = 98; do { size -= 6; g.font = `${size}px "Tilt Warp"`; lines.length = 0; let l = ''; for (const w of words) { if (l && g.measureText(l + ' ' + w).width > W - 128) { lines.push(l); l = w; } else l = l ? l + ' ' + w : w; } lines.push(l); } while (lines.length > 3 && size > 50);
  g.fillStyle = '#1f1235'; lines.forEach((l, i) => g.fillText(l, 64, 142 + i * (size + 14))); g.font = '44px "Tilt Warp"'; g.textAlign = 'right'; g.fillText('bigbangarcade.com', W - 60, H - 62);
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], 'big-bang-arcade.png', { type: 'image/png' }), url = URL.createObjectURL(blob), box = document.createElement('div');
  fill(box, html`<div class="sheet" role="dialog" aria-modal="true" aria-label="A picture to post"><img src="${url}" alt="${say}"><div class="row">${demo.boxed ? html`<p style="color:#fff">Press and hold the picture to save it.</p>` : html`<a class="btn onfield" href="${url}" download="big-bang-arcade.png">${icon('save')}Save it</a>`}${!demo.boxed && navigator.canShare?.({ files: [file] }) ? html`<button class="btn soft" data-send>${icon('share')}Share</button>` : ''}<button class="btn soft" data-close>Close</button></div></div>`);
  const close = () => { box.remove(); URL.revokeObjectURL(url); removeEventListener('keydown', key); }, key = e => { if (e.key === 'Escape') close(); }; document.body.append(box); addEventListener('keydown', key); ctx.off(close); $('[data-close]', box).focus();
  box.onclick = e => { if (e.target.closest('[data-send]')) navigator.share({ files: [file] }).catch(() => {}); else if (e.target.closest('[data-close]') || e.target.classList.contains('sheet')) close(); };
}
