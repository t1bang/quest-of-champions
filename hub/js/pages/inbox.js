// What players told us at the bar, and the button that sends a boss out onto the floor. Owner only.
import { classic, rpc, me, keep, demo } from '../api.js';
import { badge } from '../main.js';
import { game } from '../catalog.js';
import { html, fill, $, $$, icon, pic, to, n, many, stamp, ago, toast } from '../ui.js';

let about = '';
export default {
  title: 'Inbox',
  draw(root, ctx) {
    if (!ctx.owner) return void fill(root, html`<h1>Inbox</h1><section class="panel"><p class="empty">Only the owner can read what players said. Sign in with the owner password to see it.</p></section>`);
    fill(root, html`<h1 id="say">Inbox</h1><p class="field" id="sub">What players told the bartender.</p><div class="cols lead"><section class="panel"><div id="topics" class="row"></div><div id="list" style="min-height:300px"></div></section>
      <section class="panel"><header><h2>Send a boss out</h2></header><p class="sub">A boss walks onto the arcade floor for 20 minutes. Players who turned on boss alerts get one.</p><button class="btn" data-boss="0">${icon('boss')}Send a boss</button><button class="btn soft" data-boss="1">Send the weekly boss too</button><div id="sure"></div></section></div>`);
    ctx.part('#list', classic('hub_feedback', {}, 60000), (all, el) => {
      const list = (Array.isArray(all) ? all : []).slice().sort((a, b) => new Date(b.at) - new Date(a.at)), seen = keep.get('inbox.seen', 0), fresh = list.filter(f => f.id > seen).length; if (list.length) keep.set('inbox.seen', Math.max(seen, ...list.map(f => f.id))); badge('inbox', 0); fill($('#say', root), fresh ? `${many(fresh, 'new message')}` : list.length ? `${many(list.length, 'message')} from players` : 'No messages yet');
      const topics = [...new Set(list.map(f => f.about))]; const show = () => {
        fill($('#topics', root), topics.length > 1 ? html`<div class="seg" role="group" aria-label="About"><button data-t="" aria-pressed="${String(!about)}">All</button>${topics.map(t => html`<button data-t="${t}" aria-pressed="${String(about === t)}">${game(t).name}</button>`)}</div>` : '');
        const rows = list.filter(f => !about || f.about === about); fill(el, rows.length ? html`${rows.map(f => html`<article class="story msg">${pic(f.about)}<div><p><b>${f.name}</b> about <a href="${to(f.about)}">${game(f.about).name}</a> ${f.id > seen ? html`<span class="tag good">New</span>` : ''}<br><span class="sub">${stamp(f.at)}</span></p>${f.body ? html`<p>${f.body}</p>` : ''}${f.transcript && f.transcript !== f.body ? html`<p>${f.voice ? html`<span class="sub">They said:</span> ` : ''}${f.transcript}</p>` : ''}${f.voice ? html`<div class="voice"><button class="btn soft" data-voice="${f.id}">${icon('play')}Play the voice note, ${f.secs} sec</button></div>` : ''}</div></article>`)}` : html`<p class="empty">Players leave messages with the bartender in the lobby. They land here, typed or spoken.</p>`);
      }; show();
      $('#topics', root).onclick = e => { const b = e.target.closest('[data-t]'); if (b) { about = b.dataset.t; show(); } };
      el.onclick = async e => { const b = e.target.closest('[data-voice]'); if (!b) return; b.disabled = true; b.textContent = 'Loading the voice note…'; try { const f = await classic('hub_feedback', { p_id: +b.dataset.voice }, 6e5); const a = new Audio(`data:${String(f.mime || 'audio/webm').split(';')[0].replace(/[^a-z0-9/+.-]/gi, '')};base64,${f.audio}`); a.controls = true; b.replaceWith(a); a.play().catch(() => {}); } catch { b.disabled = false; b.textContent = 'The voice note didn’t load. Try again'; } };
    });
    $$('[data-boss]', root).forEach(b => b.onclick = () => { const big = b.dataset.boss === '1', box = $('#sure', root); fill(box, html`<p>${big ? 'This sends out a boss and the weekly boss for 20 minutes, and alerts players.' : 'This sends out a boss for 20 minutes and alerts players.'} Go ahead?</p><div class="row" style="margin-top:10px"><button class="btn" data-yes>Yes, send ${big ? 'both' : 'it'}</button><button class="btn soft" data-no>Not now</button></div>`); $('[data-no]', box).onclick = () => fill(box, ''); $('[data-yes]', box).onclick = async e => { e.target.disabled = true; try { const r = demo.on ? { active: true, ends_in: 1200 } : await rpc('hub_boss', { p_key: me.key, p_minutes: 20, p_big: big }); fill(box, html`<p>${r?.active ? `${big ? 'Both bosses are' : 'The boss is'} out for ${Math.round(r.ends_in / 60)} minutes.` : 'The boss didn’t come out. Try again in a minute.'}</p>`); } catch { fill(box, html`<p>The boss didn’t come out. Check the connection and try again.</p>`); } }; });
  },
};
