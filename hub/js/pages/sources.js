// Where people come from, which places send the ones who stay, and links that tell you which post did it.
import { report } from '../api.js';
import { filters, wire } from '../main.js';
import { GAMES, game, isGame } from '../catalog.js';
import { html, fill, $, $$, icon, to, n, many, pct, clock, PERIOD, dates, copy, dayShort } from '../ui.js';
import { lines, bars } from '../charts.js';
import { places } from '../words.js';

const PLACES = [['tiktok', 'TikTok'], ['x', 'X'], ['facebook', 'Facebook'], ['youtube', 'YouTube'], ['instagram', 'Instagram'], ['discord', 'Discord'], ['email', 'Email'], ['qr', 'QR code']];
let made = { place: 'tiktok', game: '', post: '' };
export default {
  title: 'Sources', field: null,
  draw(root, ctx) {
    fill(root, html`<h1 id="say">Where people come from</h1><p class="field" id="sub">&nbsp;</p>${filters(ctx)}
      <div class="cols lead"><section class="panel"><header><h2>Every source</h2><p class="sub">The first place each person came from in this time.</p></header><div id="list" style="min-height:320px"></div><header><h2>Your links</h2><p class="sub">Posts that used a link from here, one row each.</p></header><div id="links"></div></section>
      <section class="panel" id="maker"><header><h2>Make a link that counts</h2><p class="sub">Post this instead of the plain address, and its visitors show up here under their own name.</p></header><label>Where will you post it?<span class="pick"><select id="place" style="width:100%">${PLACES.map(([k, t]) => html`<option value="${k}" ${made.place === k ? html`selected` : ''}>${t}</option>`)}</select></span></label>
        <label>What should it open?<span class="pick"><select id="game" style="width:100%"><option value="">The arcade</option><option value="live" ${made.game === 'live' ? html`selected` : ''}>Big Bang Arcade LIVE</option>${GAMES.filter(g => g.site === 'main').map(g => html`<option value="${g.id}" ${made.game === g.id ? html`selected` : ''}>${g.name}</option>`)}</select></span></label><label>What’s the post? <input type="text" id="post" placeholder="golf clip" maxlength="24" value="${made.post}"></label><div class="copy" id="link" style="overflow-wrap:anywhere;line-height:1.45"></div><button class="btn" id="copy">${icon('copy')}Copy the link</button></section></div>
      <section class="panel"><header><h2>New people by day</h2><p class="sub">Your three biggest sources.</p></header><div id="days" style="min-height:260px"></div></section>`);
    wire(root, ctx);
    ctx.part('#list', report('sources', { days: ctx.days, device: ctx.device }), (d, el) => {
      const list = places(d.list), all = list.reduce((a, s) => a + s.visitors, 0), out = list.filter(s => s.src !== 'direct'), mine = places(d.list, true), good = out.filter(s => s.visitors >= 10).sort((a, b) => b.minutes / b.visitors - a.minutes / a.visitors)[0];
      if (!all) return void fill(el, html`<p class="empty">Nobody visited in ${PERIOD[ctx.days]}.</p>`); fill($('#say', root), out[0] ? `${out[0].name} sends the most people` : 'Most people come straight here'); fill($('#sub', root), html`${out[0] ? `${n(out[0].visitors)} of ${n(all)} visitors in ${PERIOD[ctx.days]}.` : ''} ${good ? `The ones who stay longest come from ${good.name}: ${clock(good.minutes * 60 / good.visitors)} each.` : ''}`);
      const table = (rows, first, name) => html`<div class="scroll"><table><thead><tr><th>${first}</th><th class="r">Visitors</th><th class="r">Played</th><th class="r">Time each</th><th class="r">Came back</th><th>Favorite game</th></tr></thead><tbody>${rows.map(s => html`<tr><td>${name(s)}</td><td class="r"><b>${n(s.visitors)}</b></td><td class="r">${pct(s.players, s.visitors)}</td><td class="r">${clock(s.minutes * 60 / Math.max(1, s.visitors))}</td><td class="r">${pct(s.back, s.visitors)}</td><td>${s.top && isGame(s.top) ? html`<a href="${to(s.top)}">${game(s.top).name}</a>` : '–'}</td></tr>`)}</tbody></table></div>`; fill(el, table(list, 'From', s => html`<b>${s.name}</b>`)); fill($('#links', root), mine.length ? table(mine, 'Post', s => html`<b>${s.what || `${s.name} link`}</b><br><span class="sub">${s.what ? s.name : 'No post name on it'}</span>`) : html`<p class="empty">None yet. Make one on this page, post it, and it shows up here with the first visitor.</p>`);
      const by = {}; for (const [src, x, c] of d.days) { const p = places([{ src, visitors: 0, players: 0, minutes: 0, back: 0 }])[0].id; (by[p] ??= {})[x] = (by[p][x] || 0) + c; } const days = dates(Math.max(7, ctx.days)), C = ['var(--main)', 'var(--live)', 'var(--lobby)'];
      lines($('#days', root), { days, what: 'new people', series: list.filter(s => by[s.id]).slice(0, 3).map((s, i) => ({ name: s.src === 'direct' ? 'Straight here' : s.name, color: C[i], values: days.map(x => by[s.id][x] || 0) })) });
    });
    const tag = () => made.post.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24), url = () => { const u = new URL(made.game === 'live' ? 'https://live.bigbangarcade.com/' : 'https://bigbangarcade.com/'); if (made.game && made.game !== 'live') u.searchParams.set('cabinet', made.game); u.searchParams.set('utm_source', made.place); if (tag()) u.searchParams.set('utm_campaign', tag()); return u.href; };
    const show = () => fill($('#link', root), url()); show(); $('#place', root).onchange = e => { made.place = e.target.value; show(); }; $('#game', root).onchange = e => { made.game = e.target.value; show(); }; $('#post', root).oninput = e => { made.post = e.target.value; show(); }; $('#copy', root).onclick = () => copy(url());
  },
};
