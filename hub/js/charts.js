// Every chart in the hub. Thin marks, one scale, quiet grid lines, words beside colours, and a finger or the arrow keys to read any point.
import { html, raw, esc, fill, $, tip, n, short, day, dayShort, today, hour } from './ui.js';

const nice = top => { if (top <= 4) return 1; const p = 10 ** Math.floor(Math.log10(top / 3)); for (const k of [1, 2, 2.5, 5, 10]) if (top / (k * p) <= 4) return Math.max(1, k * p); return p * 10; };
const legend = list => html`<div class="legend">${list.map(s => html`<span><i class="dot" style="--c:${s.color}"></i>${s.name}</span>`)}</div>`;
// Redraws when the space changes, so text stays its real size at every width.
function fit(el, draw) { let was = 0; const go = () => { const w = Math.round(el.clientWidth); if (w && w !== was) { was = w; draw(w); } }; const o = new ResizeObserver(go); o.observe(el); go(); return () => { was = 0; go(); }; }
const table = (head, rows) => html`<details><summary>See it as a table</summary><div class="scroll" tabindex="0"><table><thead><tr>${head.map((h, i) => html`<th class="${i ? 'r' : ''}">${h}</th>`)}</tr></thead><tbody>${rows.map(r => html`<tr>${r.map((c, i) => html`<td class="${i ? 'r' : ''}">${c}</td>`)}</tr>`)}</tbody></table></div></details>`;

// One line per series, day by day. The last day is dashed because it isn't over. Notes sit on the day they belong to.
export function lines(el, { days, series, goal, notes = [], height = 210, what = 'players', say = n }) {
  const live = series.filter(s => s.values.length), top = Math.max(1, goal || 0, ...live.flatMap(s => s.values)), step = nice(top), max = Math.ceil(top / step) * step, unfinished = days.at(-1) === today();
  fill(el, html`${live.length > 1 ? legend(live) : ''}<div class="chart" tabindex="0" role="img" aria-label="${`${live.map(s => `${s.name}: ${say(s.values.at(-1) || 0)} ${what} on the last day, ${say(Math.max(...s.values))} at the highest`).join('. ')}. Use the arrow keys to read each day.`}"></div>${table(['Day', ...live.map(s => s.name)], days.map((d, i) => [day(d), ...live.map(s => say(s.values[i]))]).reverse())}`);
  const box = $('.chart', el); let at = null, X, W;
  fit(box, w => {
    W = w; const gut = Math.max(...Array.from({ length: Math.round(max / step) + 1 }, (_, i) => String(say(i * step)).length)) * 7.6 + 10, L = Math.max(22, gut), R = 40, T = 16, B = 26, iw = w - L - R, ih = height - T - B, x = i => L + (days.length < 2 ? iw / 2 : iw * i / (days.length - 1)), y = v => T + ih * (1 - v / max); X = x;
    const ticks = []; for (let v = 0; v <= max + .001; v += step) ticks.push(v);
    const every = Math.max(1, Math.ceil(days.length / Math.max(2, Math.floor(iw / 74)))), path = (s, a, b) => s.values.slice(a, b).map((v, i) => `${i ? 'L' : 'M'}${x(a + i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    const last = days.length - 1, ends = live.map(s => ({ s, v: s.values[last], y: y(s.values[last]) })).sort((a, b) => a.y - b.y); for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
    box.innerHTML = `<svg height="${height}" viewBox="0 0 ${w} ${height}">${ticks.map(v => `<line class="grid" x1="${L}" x2="${L + iw}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4.5}" text-anchor="end">${esc(say(v))}</text>`).join('')}
      ${days.map((d, i) => (last - i) % every ? '' : `<text x="${x(i)}" y="${height - 6}" text-anchor="${i === last && days.length > 1 ? 'end' : i ? 'middle' : 'start'}">${i === last && unfinished ? 'Today' : dayShort(d)}</text>`).join('')}
      ${goal ? `<line class="goal" x1="${L}" x2="${L + iw}" y1="${y(goal)}" y2="${y(goal)}"/><text class="strong" x="${L + iw}" y="${y(goal) - 6}" text-anchor="end">Goal ${esc(say(goal))}</text>` : ''}
      ${notes.map(k => { const i = days.indexOf(k.day); return i < 0 ? '' : `<g data-tip="${esc(day(k.day) + ': ' + k.text)}"><line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${T + ih}" stroke="var(--quiet)"/><circle cx="${x(i)}" cy="${T}" r="6" fill="var(--ink)"/><circle cx="${x(i)}" cy="${T}" r="13" fill="transparent"/></g>`; }).join('')}
      ${live.map(s => `<path d="${path(s, 0, unfinished ? last : last + 1)}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${unfinished && last ? `<path d="M${x(last - 1)} ${y(s.values[last - 1])}L${x(last)} ${y(s.values[last])}" fill="none" stroke="${s.color}" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>` : ''}<circle cx="${x(last)}" cy="${y(s.values[last])}" r="4" fill="${s.color}" stroke="var(--panel)" stroke-width="2"/>`).join('')}
      ${ends.map(e => `<text class="strong" x="${x(last) + 9}" y="${e.y + 5}">${esc(short(e.v))}</text>`).join('')}<line class="cross" y1="${T}" y2="${T + ih}"/><g class="dots"></g></svg>`;
    box._y = y;
  });
  const show = (i, cx, cy) => {
    at = Math.max(0, Math.min(days.length - 1, i)); const c = $('.cross', box); c.style.opacity = 1; c.setAttribute('x1', X(at)); c.setAttribute('x2', X(at)); $('.dots', box).innerHTML = live.map(s => `<circle cx="${X(at)}" cy="${box._y(s.values[at])}" r="5" fill="${s.color}" stroke="var(--panel)" stroke-width="2"/>`).join('');
    const r = box.getBoundingClientRect(), note = notes.find(k => k.day === days[at]);
    tip.show(html`${live.map(s => html`<div><i style="--c:${s.color}"></i><b>${say(s.values[at])}</b> ${live.length > 1 ? s.name : what}</div>`)}${days[at] === today() ? 'Today so far' : day(days[at])}${note ? html`<br>${note.text}` : ''}`, cx ?? r.left + X(at), cy ?? r.top + 40);
  }, hide = () => { const c = $('.cross', box); if (c) { c.style.opacity = 0; $('.dots', box).innerHTML = ''; } tip.hide(); };
  const point = e => { const r = box.getBoundingClientRect(), a = X(0), b = X(days.length - 1); show(Math.round((e.clientX - r.left - a) / Math.max(1, b - a) * (days.length - 1)), e.clientX, e.clientY); };
  box.addEventListener('pointermove', point); box.addEventListener('pointerdown', point); box.addEventListener('pointerleave', hide); box.addEventListener('blur', hide);
  box.addEventListener('keydown', e => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { e.preventDefault(); show(at == null ? days.length - 1 : at + by); } if (e.key === 'Escape') hide(); });
}

// Upright columns for hours, minutes or buckets.
export function columns(el, { labels, values, color = 'var(--main)', height = 150, ticks = [], tips, mark = -1, top: most = true }) {
  fill(el, html`<div class="chart"></div>`); const box = $('.chart', el), max = Math.max(1, ...values), best = values.indexOf(Math.max(...values));
  fit(box, w => {
    const T = 20, B = 24, ih = height - T - B, slot = w / values.length, bw = Math.min(24, Math.max(2, slot - 2));
    box.innerHTML = `<svg height="${height}" viewBox="0 0 ${w} ${height}" role="img" aria-label="${esc(labels.map((l, i) => `${l}: ${values[i]}`).join(', '))}"><line class="grid" x1="0" x2="${w}" y1="${T + ih}" y2="${T + ih}"/>${values.map((v, i) => { const h = v ? Math.max(2, ih * v / max) : 0, x = slot * i + (slot - bw) / 2, r = Math.min(4, bw / 2, h); return `<g data-tip="${esc(tips ? tips(i) : `${labels[i]}: ${n(v)}`)}"><rect x="${slot * i}" y="0" width="${slot}" height="${T + ih}" fill="transparent"/>${h ? `<path d="M${x} ${T + ih}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" fill="${color}" opacity="${mark < 0 || mark === i ? 1 : .45}"/>` : ''}</g>`; }).join('')}
      ${most && values[best] ? `<text class="strong" x="${Math.max(14, Math.min(w - 14, slot * best + slot / 2))}" y="${T + ih * (1 - values[best] / max) - 6}" text-anchor="middle">${n(values[best])}</text>` : ''}${ticks.map(([i, t]) => `<text x="${Math.min(w, Math.max(0, slot * i + slot / 2))}" y="${height - 5}" text-anchor="${i === 0 ? 'start' : i >= values.length - 1 ? 'end' : 'middle'}">${esc(t)}</text>`).join('')}</svg>`;
  });
}
export const HOURS = [[0, 'Midnight'], [6, '6 AM'], [12, 'Noon'], [18, '6 PM'], [23, '11 PM']];

// A line small enough to sit in a row of a list.
export function spark(values, color = 'var(--main)', w = 120, h = 30) {
  if (!values?.length || !values.some(Boolean)) return raw(''); const max = Math.max(...values), x = i => 2 + (w - 8) * i / Math.max(1, values.length - 1), y = v => h - 3 - (h - 7) * v / max;
  return raw(`<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('')}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(values.length - 1)}" cy="${y(values.at(-1))}" r="3" fill="${color}"/></svg>`);
}

// Lying-down bars with the words on top, for ranked lists. Each row: {name, v, note, href, color, tip}.
export function bars(rows, { color = 'var(--main)', say = n, max, empty = 'Nothing counted yet.' } = {}) {
  if (!rows.length) return html`<p class="empty">${empty}</p>`; const top = max || Math.max(...rows.map(r => r.v), 1);
  return html`<div class="bars">${rows.map(r => { const inside = html`<span class="l">${r.name}${r.note ? html` <small>${r.note}</small>` : ''}</span><span class="n">${r.text ?? say(r.v)}</span><span class="t"><i style="width:${Math.max(0, 100 * r.v / top).toFixed(1)}%;--c:${r.color || color}"></i></span>`; return r.href ? html`<a href="${r.href}">${inside}</a>` : html`<div>${inside}</div>`; })}</div>`;
}

// The usual week: stronger colour means busier.
export function week(rows) {
  const v = Array.from({ length: 7 }, () => Array(24).fill(0)); let max = 0; for (const [w, h, c] of rows) { v[w][h] = c; max = Math.max(max, c); }
  const D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], order = [1, 2, 3, 4, 5, 6, 0], full = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return html`<div class="week" role="img" aria-label="People playing by weekday and hour">${order.map(w => html`<span>${D[w]}</span>${v[w].map((c, h) => html`<i class="${c ? '' : 'nil'}" style="--a:${max ? (.12 + .88 * c / max).toFixed(2) : 0}" data-tip="${`${full[w]}, ${hour(h)}: about ${c < 10 ? c.toFixed(1).replace('.0', '') : n(c)} ${c === 1 ? 'person' : 'people'}`}"></i>`)}`)}<span></span>${['Midnight', '6 AM', 'Noon', '6 PM'].map(t => html`<span class="hrs">${t}</span>`)}</div>`;
}
export function busiest(rows) {
  if (!rows.length) return null; const full = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'], by = {}; for (const [w, h, c] of rows) by[w + ',' + h] = c; let best = [0];
  for (let w = 0; w < 7; w++) for (let h = 0; h < 24; h++) { const s = [0, 1, 2].reduce((a, k) => a + (by[(h + k > 23 ? (w + 1) % 7 : w) + ',' + (h + k) % 24] || 0), 0); if (s > best[0]) best = [s, w, h]; }
  return { day: full[best[1]], from: best[2], to: (best[2] + 3) % 24, text: `${full[best[1]]}, ${hour(best[2])} to ${hour(best[2] + 3)}` };
}

// Weekly groups: how many of the people who started in a week came back in each week after.
export function comeback(rows) {
  const by = new Map(); for (const [c, k, v] of rows) { if (!by.has(c)) by.set(c, []); by.get(c)[k] = v; } const list = [...by].sort((a, b) => a[0] < b[0] ? 1 : -1).filter(([, v]) => v[0]); if (!list.length) return html`<p class="empty">This fills in once people have had a week to come back.</p>`;
  const age = c => Math.floor((new Date(today() + 'T12:00Z') - new Date(c + 'T12:00Z')) / 6048e5), most = Math.max(1, ...list.map(([c]) => age(c))), top = Math.max(.05, ...list.flatMap(([, v]) => v.slice(1).map(x => (x || 0) / v[0])));
  return html`<div class="scroll" tabindex="0" role="region" aria-label="Coming back, week by week"><table class="back"><thead><tr><th>First week</th><th>People</th>${Array.from({ length: most }, (_, i) => html`<th>${i ? `Week ${i + 1}` : 'Next week'}</th>`)}</tr></thead><tbody>${list.map(([c, v]) => html`<tr><td>${dayShort(c)}</td><td class="num"><b>${n(v[0])}</b></td>${Array.from({ length: most }, (_, i) => { if (i + 1 > age(c)) return html`<td></td>`; const r = (v[i + 1] || 0) / v[0], a = r ? .08 + .5 * r / top : 0, open = i + 1 === age(c); return html`<td><i style="--a:${a.toFixed(2)};${a ? '' : 'background:var(--tint)'}" data-tip="${`${n(v[i + 1] || 0)} of the ${n(v[0])} people who started the week of ${dayShort(c)} played again${open ? ' so far this week' : i ? ` ${i + 1} weeks later` : ' the next week'}`}">${Math.round(r * 100)}%</i></td>`; })}</tr>`)}</tbody></table></div>`;
}

// How far people get, with what is lost at each step.
export function steps(list, color = 'var(--live)') {
  const top = Math.max(1, list[0]?.[1] || 0); return html`<div class="steps">${list.map(([name, v], i) => { const before = i ? list[i - 1][1] : 0, lost = i && before ? Math.round(100 * (before - v) / before) : 0; return html`<div style="--c:${color}"><i style="width:${(100 * v / top).toFixed(1)}%"></i><span>${name}${lost > 0 ? html` <small>${/^Came back/.test(name) ? `${100 - lost}% of them` : `${lost}% left first`}</small>` : ''}</span><b class="num">${n(v)}</b></div>`; })}</div>`;
}
