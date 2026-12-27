// Every game in both arcades, in one list, and any of them side by side.
import { overview, report, keep } from '../api.js';
import { filters, wire } from '../main.js';
import { GAMES, SITE, game, isGame } from '../catalog.js';
import { html, fill, $, $$, pic, to, n, many, pct, clock, secs, stay, timed, delta, change, dates, PERIOD, esc } from '../ui.js';
import { lines, spark } from '../charts.js';

const SORTS = { players: 'Most players', rise: 'Rising fastest', stay: 'Longest stays', hook: 'Best at getting a start', slow: 'Slowest to open', name: 'A to Z' };
let site = '', sort = 'players', find = '', pair = keep.get('pair', null);
const each = g => g.people ? g.minutes * 60 / g.people : 0;

export default {
  title: 'Games',
  draw(root, ctx) {
    fill(root, html`<h1 id="say">Games</h1><p class="field" id="sub"></p>${filters(ctx)}
      <section class="panel"><header><div class="seg" role="group" aria-label="Which games">${[['', 'All'], ['main', 'Main arcade'], ['lobby', 'Lobby'], ['live', 'LIVE']].map(([k, t]) => html`<button data-site="${k}" aria-pressed="${String(site === k)}">${t}</button>`)}</div><span class="pick"><select id="sort" aria-label="Sort by">${Object.entries(SORTS).map(([k, t]) => html`<option value="${k}" ${sort === k ? html`selected` : ''}>${t}</option>`)}</select></span></header>
        <input type="search" id="find" placeholder="Find a game" aria-label="Find a game" value="${find}"><div id="list" style="min-height:420px"></div></section>
      <div class="cols two"><section class="panel"><header><h2>Popular or sticky?</h2><p class="sub">Further right means more players. Higher means longer stays.</p></header><div id="spread" style="min-height:360px"></div></section><section class="panel"><header><h2>Side by side</h2></header><div class="row" id="pick2"></div><div id="versus" style="min-height:260px"></div></section></div>`);
    wire(root, ctx); const args = { days: ctx.days, device: ctx.device }, ask = overview(args), trend = report('trend', { days: Math.max(31, ctx.days), device: ctx.device }).catch(() => null);
    let d, days = {}; const daily = dates(Math.max(14, ctx.days)).slice(0, -1);
    const show = () => {
      const by = Object.fromEntries(d.games.map(g => [g.game, g])), blank = id => ({ game: id, people: 0, prev_people: 0, visitors: 0, minutes: 0 }), all = [...new Set([...d.games.map(g => g.game).filter(isGame), ...GAMES.map(g => g.id)])].map(id => by[id] || blank(id));
      const words = find.toLowerCase().trim(), rise = g => g.prev_people >= 5 ? g.people / g.prev_people - 1 : g.people >= 5 && !g.prev_people ? 9 : -2;
      const list = all.filter(g => (!site || game(g.game).site === site) && (!words || `${game(g.game).name} ${game(g.game).kind} ${game(g.game).word || ''}`.toLowerCase().includes(words)))
        .sort({ players: (a, b) => b.people - a.people, rise: (a, b) => rise(b) - rise(a), stay: (a, b) => (b.people > 4 ? each(b) : 0) - (a.people > 4 ? each(a) : 0), hook: (a, b) => (b.visitors > 9 ? b.people / b.visitors : 0) - (a.visitors > 9 ? a.people / a.visitors : 0), slow: (a, b) => (b.load_ms || 0) - (a.load_ms || 0), name: (a, b) => game(a.game).name.localeCompare(game(b.game).name) }[sort]);
      const row = g => { const i = game(g.game), s = days[g.game]; return html`<a class="game full" href="${to(g.game)}">${pic(g.game)}<span class="who"><b>${i.name}</b><small>${g.people ? html`<span class="on-phone">${timed(g) ? `${stay(g)} each` : i.kind}${g.prev_people == null ? '' : html`, ${delta(g.people, g.prev_people)}`}</span><span class="on-wide">${i.kind}</span>` : i.kind}</small></span><span class="trend">${s ? spark(s, i.site === 'live' ? 'var(--live)' : 'var(--main)', 140, 30) : ''}</span>
        <span class="more">${g.people || g.prev_people ? delta(g.people, g.prev_people) : ''}</span><span class="more">${g.people ? stay(g).replace('not measured', '–') : ''}</span><span class="more">${g.visitors > 4 && i.site !== 'lobby' ? pct(g.people, g.visitors) : ''}</span><span class="more">${g.load_ms ? secs(g.load_ms) : ''}</span><span class="far">${g.people ? html`<b class="num">${n(g.people)}</b><small>${g.people === 1 ? 'player' : 'players'}</small>` : html`<small>Nobody yet</small>`}</span></a>`; };
      fill($('#list', root), list.length ? html`<div class="games"><div class="game full head"><span></span><span>Game</span><span>Players by day</span><span>Change</span><span>Stay</span><span>Started</span><span>Opens in</span><span class="far">Players</span></div>${list.map(row)}</div>` : html`<p class="empty">No game matches “${find}”.</p>`);
    };
    ctx.part('#list', Promise.all([ask, trend]), ([o, t]) => {
      d = o; if (t) { const at = {}; for (const [x, g, p] of t.games) (at[g] ??= {})[x] = p; days = Object.fromEntries(Object.entries(at).map(([g, v]) => [g, daily.map(x => v[x] || 0)])); }
      const played = d.games.filter(g => isGame(g.game) && g.people); const count = new Set([...GAMES.map(g => g.id), ...played.map(g => g.game)]).size; fill($('#sub', root), played.length === count ? `All ${n(count)} games got played in ${PERIOD[ctx.days]}.` : `${n(played.length)} of ${n(count)} games got played in ${PERIOD[ctx.days]}.`); show(); spread($('#spread', root), d); versus(root, ctx, d, t);
    });
    root.querySelector('.panel').addEventListener('click', e => { const b = e.target.closest('[data-site]'); if (!b || !d) return; site = b.dataset.site; $$('[data-site]', root).forEach(x => x.setAttribute('aria-pressed', String(x === b))); show(); });
    $('#sort', root).onchange = e => { sort = e.target.value; if (d) show(); }; $('#find', root).oninput = e => { find = e.target.value; if (d) show(); };
  },
};

// Each game's own picture, placed by how many people play it and how long they stay.
function spread(el, d) {
  const list = d.games.filter(g => isGame(g.game) && g.people >= 4 && timed(g)).sort((a, b) => b.people - a.people).slice(0, innerWidth < 700 ? 16 : 24); if (list.length < 4) return void fill(el, html`<p class="empty">This needs at least four games with a few players each.</p>`);
  const draw = () => {
    const w = el.clientWidth, h = Math.max(360, Math.min(460, w * .8)), size = w < 420 ? 30 : 38, lx = list.map(g => Math.log(g.people)), a = Math.min(...lx), b = Math.max(...lx), top = Math.max(...list.map(each)), low = Math.min(...list.map(each)) * .92, X = v => 34 + (w - size - 44) * (Math.log(v) - a) / Math.max(.1, b - a), Y = v => h - 34 - size - (h - size - 60) * Math.sqrt(Math.max(0, v - low) / Math.max(1, top - low)), put = [];
    const mid = [...list].sort((p, q) => each(p) - each(q))[list.length >> 1], my = Y(each(mid)) + size / 2, pm = [...list].sort((p, q) => p.people - q.people)[list.length >> 1], mx = X(pm.people) + size / 2;
    for (const g of list) { let x = X(g.people), y = Y(each(g)); for (let k = 0; k < 90 && put.some(q => Math.hypot(q[0] - x, q[1] - y) < size * .97); k++) { const t = k * 2.4; x = Math.max(28, Math.min(w - size, X(g.people) + Math.cos(t) * k * 1.7)); y = Math.max(0, Math.min(h - 30 - size, Y(each(g)) + Math.sin(t) * k * 1.7)); } put.push([x, y, g]); }
    fill(el, html`<div class="spread" style="height:${h}px"><i class="v" style="left:${mx}px"></i><i class="h" style="top:${my}px"></i><span style="right:0;top:0">Hits</span><span style="left:26px;top:0">Hidden gems</span><span style="right:0;bottom:26px">Quick visits</span><small style="left:26px;bottom:0">${n(Math.exp(a))} players</small><small style="right:0;bottom:0">${n(Math.exp(b))} players</small><small class="side">Longer stays</small>${put.map(([x, y, g]) => html`<a href="${to(g.game)}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${size}px;height:${size}px;--s:${game(g.game).site === 'live' ? 'var(--live)' : 'var(--main)'}" aria-label="${game(g.game).name}: ${many(g.people, 'player')}, ${stay(g)} each" data-tip="${game(g.game).name}: ${many(g.people, 'player')}, ${stay(g)} each">${pic(g.game)}</a>`)}</div>
      <div class="legend"><span><i class="dot" style="--c:var(--main)"></i>Main arcade</span><span><i class="dot" style="--c:var(--live)"></i>LIVE</span></div>`);
  }; draw(); let was = el.clientWidth; new ResizeObserver(() => { if (el.isConnected && Math.abs(el.clientWidth - was) > 2) { was = el.clientWidth; draw(); } }).observe(el);
}

function versus(root, ctx, d, t) {
  const el = $('#versus', root), box = $('#pick2', root), names = [...new Set([...d.games.map(g => g.game).filter(isGame), ...GAMES.map(g => g.id)])].sort((a, b) => game(a).name.localeCompare(game(b).name)), top = d.games.filter(g => isGame(g.game)).slice(0, 2).map(g => g.game);
  if (!pair || pair.some(g => !names.includes(g))) pair = top.length > 1 ? top : names.slice(0, 2);
  const show = () => {
    fill(box, html`${pair.map((g, i) => html`<span class="pick"><select data-i="${i}" aria-label="${i ? 'Second' : 'First'} game">${names.map(x => html`<option value="${x}" ${x === g ? html`selected` : ''}>${game(x).name}</option>`)}</select></span>`)}`);
    $$('select', box).forEach(s => { s.onchange = () => { pair[+s.dataset.i] = s.value; keep.set('pair', pair); show(); }; });
    const by = pair.map(id => d.games.find(g => g.game === id) || { game: id, people: 0, minutes: 0, visitors: 0 }), C = ['var(--main)', 'var(--live)'], days = dates(Math.max(14, ctx.days));
    const rows = [['Players', g => n(g.people)], ['Change', g => delta(g.people, g.prev_people)], ['Average stay', g => stay(g)], ['Opened it and started', g => g.visitors ? pct(g.people, g.visitors) : '–'], ['Opens in', g => secs(g.load_ms)], ['Frames a second', g => g.fps ? n(g.fps) : '–'], ['Errors', g => n(g.errors)]];
    fill(el, html`<div id="vs"></div><div class="scroll"><table><thead><tr><th></th>${by.map(g => html`<th class="r">${game(g.game).name}</th>`)}</tr></thead><tbody>${rows.map(([k, f]) => html`<tr><td>${k}</td>${by.map(g => html`<td class="r"><b>${f(g)}</b></td>`)}</tr>`)}</tbody></table></div>`);
    if (t) { const at = {}; for (const [x, g, p] of t.games) if (pair.includes(g)) at[g + x] = p; lines($('#vs', el), { days, height: 180, series: by.map((g, i) => ({ name: game(g.game).name, color: C[i], values: days.map(x => at[g.game + x] || 0) })) }); }
  }; show();
}
