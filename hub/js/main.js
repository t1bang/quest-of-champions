// Starts the hub: signs you in, draws the frame, and swaps pages. Each page lives in js/pages and only runs when it is open.
import { me, demo, hello, googleReturn, enter, enterTeam, google, signOut, keep, forget, rightNow, classic, Refused, Missing } from './api.js';
import { html, fill, $, $$, icon, many, DEVICE, tip } from './ui.js';
import { game } from './catalog.js';

const PAGES = { floor: ['Floor', '#ff5a4d'], games: ['Games', '#ffc42e'], people: ['People', '#3fc987'], live: ['LIVE', '#5f86ff'], sources: ['Sources', '#ff9a3d', 'map'], health: ['Health', '#4fd0c0', 'pulse'], inbox: ['Inbox', '#ff86b3', 'mail'], ask: ['Ask', '#b69cff', 'ask'], more: ['More', '#f3ecff'] };
const top = $('#top'), dock = $('#dock'), main = $('#page');
export const state = { days: keep.get('days', 7), device: keep.get('device', ''), badge: {} };
if (![1, 7, 30, 90].includes(state.days)) state.days = 7; if (!DEVICE[state.device]) state.device = '';

// ---------- the colour behind everything: gold, blue for LIVE, a game's own colour on its page ----------
const system = matchMedia('(prefers-color-scheme: dark)'), dark = { get matches() { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : system.matches; } }, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
let field = null;
function paint(color = field) {
  field = color; const s = document.documentElement.style, ink = [31, 18, 53], white = [255, 255, 255]; let back = null;
  if (color) {
    let c = rgb(color), text = white; if (dark.matches) c = mix([24, 14, 43], c, .24);
    else { text = ratio(c, white) > 3.2 ? white : ink; for (let i = 0; i < 12 && ratio(c, text) < 5.8; i++) c = mix(c, text === white ? [0, 0, 0] : white, .07); }
    s.setProperty('--field', back = hex(c)); s.setProperty('--on-field', hex(text));
  } else { s.removeProperty('--field'); s.removeProperty('--on-field'); back = dark.matches ? '#1b1030' : '#ffb71b'; }
  $$('meta[name=theme-color]').forEach(m => { m.content = back; });
}
system.addEventListener('change', () => { paint(); route({ hold: true }); });

// ---------- pages ----------
let leave = [], turn = 0, showing = null;
const parse = () => { const h = decodeURIComponent(location.hash.slice(1)); if (h.startsWith('game-')) return ['game', h.slice(5)]; const [p, a] = h.split('/'); return PAGES[p] ? [p, a] : ['floor']; };
export async function route(opts = {}) {
  if (!me.role) return; const [name, arg] = parse(), id = ++turn, same = showing === name + (arg || ''), at = scrollY; leave.forEach(f => { try { f(); } catch {} }); leave = []; tip.hide();
  let mod; try { mod = (await import(`./pages/${name}.js`)).default; } catch (e) { if (id !== turn) return; main.className = ''; fill(main, html`<section class="panel"><h2>This page didn’t load</h2><p class="sub">The connection dropped while it was opening.</p><button class="btn" data-again>Try again</button></section>`); $('[data-again]', main).onclick = () => location.reload(); return; }
  if (id !== turn) return;
  const ctx = {
    arg, days: state.days, device: state.device, owner: me.role === 'owner', alive: () => id === turn, off: f => leave.push(f),
    every(ms, f) { const t = setInterval(() => { if (!document.hidden) f(); }, ms); leave.push(() => clearInterval(t)); },
    set(k, v) { state[k] = v; keep.set(k, v); route({ hold: true }); },
    // Fills one panel when its numbers arrive. The old picture stays, dimmed, until the new one is ready.
    async part(el, ask, draw, quiet) { if (typeof el === 'string') el = $(el, main); if (!el) return; el.classList.add('busy'); el.setAttribute('aria-busy', 'true'); try { const d = await ask; if (id !== turn) return; el.classList.remove('busy'); el.removeAttribute('aria-busy'); await draw(d, el); el.style.minHeight = ''; return d; } catch (e) { if (id !== turn) return; el.classList.remove('busy'); el.removeAttribute('aria-busy'); el.style.minHeight = ''; if (!(e instanceof Missing)) console.warn(e); if (e instanceof Refused) return out('Your sign-in ran out. Sign in again.'); if (quiet) return quiet(e, el); fill(el, e instanceof Missing ? soon() : html`<p class="empty">These numbers didn’t arrive. ${e.name === 'TimeoutError' ? 'The database took too long.' : 'Check the connection.'}</p><div><button class="btn soft" data-again>Try again</button></div>`); $('[data-again]', el)?.addEventListener('click', () => { forget(); route({ hold: true }); }); } },
  };
  paint(typeof mod.field === 'function' ? mod.field(ctx) : mod.field || null); document.title = `${typeof mod.title === 'function' ? mod.title(ctx) : mod.title} · Arcade Hub`;
  main.className = mod.wide ? 'wide' : ''; for (const a of $$('[data-page]', dock)) a.toggleAttribute('aria-current', a.dataset.page === (name === 'game' ? 'games' : name) || (a.dataset.page === 'more' && matchMedia('(max-width: 899px)').matches && ['sources', 'health', 'inbox', 'ask'].includes(name))); $$('[aria-current]', dock).forEach(a => a.setAttribute('aria-current', 'page'));
  if (opts.hold && same && mod.update) return mod.update(main, ctx); if (opts.hold && same) main.style.minHeight = main.offsetHeight + 'px';
  mod.draw(main, ctx); showing = name + (arg || ''); if (opts.hold) { scrollTo(0, at); setTimeout(() => { main.style.minHeight = ''; }, 900); } else if (!opts.first) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
}
const soon = () => html`<p class="empty">This part needs the new reports, which aren’t in the database yet. It fills in by itself once they are.</p>`;
addEventListener('hashchange', () => { if (!/^#(k=|report-code)/.test(location.hash)) route(); });

// The one row of filters. It looks the same on every page and the choice follows you around.
export const filters = (ctx, { days = [1, 7, 30, 90], now = false, device = true } = {}) => html`<div class="row" data-filters><div class="seg" role="group" aria-label="Time">${now ? html`<button data-days="0" aria-pressed="${String(!!ctx.live)}">Now</button>` : ''}${days.map(d => html`<button data-days="${d}" aria-pressed="${String(!ctx.live && ctx.days === d)}">${{ 1: 'Today', 7: '7 days', 30: '30 days', 90: '90 days' }[d]}</button>`)}</div>
  ${device ? html`<span class="pick dev ${ctx.device ? 'set' : ''}">${icon('device')}<select aria-label="Device"><option value="">Every device</option>${['phone', 'desktop', 'tablet', 'headset'].map(d => choice(d, ctx.device))}</select></span>` : ''}</div>`;
const choice = (d, on) => html`<option value="${d}" ${on === d ? html`selected` : ''}>${DEVICE[d]}s only</option>`;
export function wire(el, ctx, onNow) { const f = $('[data-filters]', el); if (!f) return; f.addEventListener('click', e => { const b = e.target.closest('[data-days]'); if (!b) return; const d = +b.dataset.days; if (onNow && onNow(d) === false) return; $$('[data-days]', f).forEach(x => x.setAttribute('aria-pressed', String(x === b))); if (d) ctx.set('days', d); }); $('select', f)?.addEventListener('change', e => ctx.set('device', e.target.value)); }

// ---------- the frame ----------
function frame() {
  top.hidden = dock.hidden = false; const wide = matchMedia('(min-width: 900px)').matches, list = wide ? Object.keys(PAGES) : ['floor', 'games', 'people', 'live', 'more'];
  fill(dock, html`${list.map(k => html`<a href="#${k}" data-page="${k}"><span style="--c:${PAGES[k][1]}">${icon(PAGES[k][2] || k)}</span><em>${PAGES[k][0]}</em></a>`)}`); badges();
  if (demo.on && !$('.sample')) top.insertAdjacentHTML('beforebegin', '<div class="sample">These are made-up numbers, for looking around.</div>');
}
export function badge(k, v) { state.badge[k] = v; badges(); }
const badges = () => { const wide = matchMedia('(min-width: 900px)').matches; for (const a of $$('[data-page]', dock)) { const k = a.dataset.page, v = !wide && k === 'more' ? (state.badge.inbox || 0) : state.badge[k] || 0, em = $('em', a); $('u', em)?.remove(); if (v) em.insertAdjacentHTML('beforeend', `<u aria-label="${v} new">${v > 99 ? '99+' : v}</u>`); } };
matchMedia('(min-width: 900px)').addEventListener('change', () => { if (me.role) { frame(); route({ hold: true }); } });

// Who is playing right now, in the corner of every page. Quiet while the tab is hidden.
let pulse, listeners = new Set(), latest = null;
export const onNow = f => { listeners.add(f); if (latest) f(latest); return () => listeners.delete(f); };
async function beat() {
  if (document.hidden || !me.role) return;
  try { const d = await rightNow(); latest = d; const el = $('#now'), busy = d.games.filter(([g]) => !game(g).page).sort((a, b) => b[1] - a[1]); el.classList.toggle('on', d.all > 0); fill(el, html`<i></i><span>${d.all ? html`<b class="num">${d.all}</b> playing now` : 'Nobody playing'}</span>`); el.setAttribute('aria-label', d.all ? `${many(d.all, 'person', 'people')} playing now${busy[0] ? `, most at ${game(busy[0][0]).name}` : ''}` : 'Nobody is playing right now'); listeners.forEach(f => f(d)); }
  catch (e) { if (e instanceof Refused) return out('Your sign-in ran out. Sign in again.'); fill($('#now'), html`<i></i><span>Offline</span>`); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); });

// ---------- signing in ----------
async function gate(problem = '') {
  me.role = null; showing = null; top.hidden = dock.hidden = true; clearInterval(pulse); leave.forEach(f => f()); leave = []; paint(null); document.title = 'Arcade Hub'; let team = keep.get('gate') === 'team', floor;
  main.className = 'wide'; const draw = (err = '') => fill(main, html`<div class="gate"><canvas aria-hidden="true"></canvas><form><h1>Arcade Hub</h1><p class="sub">What’s happening in Big Bang Arcade and Big Bang Arcade LIVE.</p>
    <div class="seg panel-seg" role="group" aria-label="How you sign in" style="background:var(--tint)"><button type="button" data-who="owner" aria-pressed="${String(!team)}" style="${team ? 'color:var(--ink)' : ''}">Owner</button><button type="button" data-who="team" aria-pressed="${String(team)}" style="${team ? '' : 'color:var(--ink)'}">Team</button></div>
    ${team ? html`<label>Team name<input type="text" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>` : html`<input type="text" name="username" value="owner" autocomplete="username" hidden>`}<label>Password<input type="password" name="password" autocomplete="current-password" required></label><p class="err" role="alert">${err}</p><button class="btn" type="submit">Sign in</button><button class="btn soft" type="button" data-google>Use Google instead</button></form></div>`);
  draw(problem); const live = async () => { try { const { createFloor } = await import('./floor.js'); const { GAMES } = await import('./catalog.js'); const c = $('.gate canvas'); if (!c) return; floor?.destroy(); floor = await createFloor(c, { games: GAMES }); floor.setLight(.9); floor.setCrowd(Object.fromEntries(GAMES.map((g, i) => [g.id, [3, 1, 2, 0, 4, 1, 0, 2, 1, 0, 1][i % 11]])), { walk: true }); floor.play(true); } catch (e) { console.warn(e); } };
  const act = e => {
    const who = e.target.closest('[data-who]'); if (who) { team = who.dataset.who === 'team'; keep.set('gate', team ? 'team' : 'owner'); const model = $('.gate canvas'); draw(); $('.gate canvas').replaceWith(model); $('input:not([hidden])', main).focus(); return; }
    if (e.target.closest('[data-google]')) google();
  }, submit = async e => {
    e.preventDefault(); const f = e.target, b = $('[type=submit]', f), err = $('.err', f), pw = f.password.value; b.disabled = true; b.textContent = 'Signing in…'; err.textContent = '';
    try { await (team ? enterTeam(f.username.value, pw) : enter(pw)); main.removeEventListener('click', act); main.removeEventListener('submit', submit); floor?.destroy(); start(); }
    catch (x) { me.role = null; me.key = null; b.disabled = false; b.textContent = 'Sign in'; err.textContent = x instanceof Refused ? 'That password didn’t work. Check it and try again.' : x.name === 'TimeoutError' ? 'The database took too long. Try again in a moment.' : 'Couldn’t reach the database. Check the connection and try again.'; f.password.select(); }
  };
  main.addEventListener('click', act); main.addEventListener('submit', submit); live();
}
export function out(why) { signOut(); gate(why || ''); }

async function start() {
  frame(); beat(); clearInterval(pulse); pulse = setInterval(beat, 15000); await route({ first: true });
  if (me.role === 'owner') classic('hub_feedback', {}, 300000).then(list => { const seen = keep.get('inbox.seen', 0); badge('inbox', (Array.isArray(list) ? list : []).filter(f => f.id > seen).length); }).catch(() => {});
}
(async () => {
  try { if (await googleReturn()) return start(); } catch { return gate('That Google account isn’t on the list. Ask Chuck to add it.'); }
  try { if (await hello()) return start(); gate(); } catch { gate('Couldn’t reach the database. Check the connection and try again.'); }
})();
