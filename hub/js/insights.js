// Reads the numbers and writes down what a person would want to know first. Every note states the figures it rests on,
// and nothing is said about a game until enough people have played it for the change to mean something.
import { game, isGame, expects, since, GAMES, SIGNALS } from './catalog.js';
import { n, many, change, pct, clock, timed, each, secs, hour, day, dayShort, today, BEFORE, PERIOD, DEVICE } from './ui.js';
import { busiest } from './charts.js';
import { places } from './words.js';

const word = r => { const a = Math.abs(r); return a >= 1.85 ? `${(a + 1).toFixed(a < 9 ? 1 : 0).replace('.0', '')} times as many as` : `${Math.round(a * 100)}% ${r > 0 ? 'more' : 'fewer'} than`; };

// Counting began on a certain day. When "the time before" reaches back past it, part of it is empty and any comparison would flatter us, so nothing is compared.
export function fair(d) {
  const from = +new Date(d.totals?.first_event || 0), now = +new Date(d.now || Date.now()); if (!from || from <= now - 2 * d.days * 864e5) return d;
  return { ...d, young: true, totals: { ...d.totals, prev_people: null, prev_visitors: null, prev_minutes: null }, games: d.games.map(g => ({ ...g, prev_people: null, prev_minutes: null })) };
}
// The first sentence on the page.
export function headline(d, { live, now } = {}) {
  if (live) { const p = now?.all || 0; return p ? `${many(p, 'person is', 'people are')} playing right now` : 'It’s quiet in here right now'; }
  const t = d.totals, c = change(t.people, t.prev_people), when = { 1: 'in the last day', 7: 'this week', 30: 'in the last 30 days', 90: 'in the last 90 days' }[d.days] || PERIOD[d.days];
  if (!t.people) return `Nobody has played ${when}`; const head = `${many(t.people, 'person', 'people')} played ${when}`;
  return c.way && !c.small && t.prev_people ? `${head}, ${word(c.r)} ${BEFORE[d.days] || 'before'}` : head;
}

export function notes(d, { signals, sources, week, records, goals, trend } = {}) {
  const out = [], add = (weight, tone, icon, title, text, href) => out.push({ weight, tone, icon, title, text, href }), before = BEFORE[d.days] || 'before', list = d.games.filter(g => isGame(g.game)), name = g => game(g.game).name, enough = Math.max(5, d.totals.people * .015);
  const moved = list.filter(g => g.prev_people >= enough && g.people + g.prev_people > 14).map(g => ({ ...g, r: g.people / g.prev_people - 1 }));
  const up = moved.filter(g => g.r > .25).sort((a, b) => (b.people - b.prev_people) - (a.people - a.prev_people))[0], down = moved.filter(g => g.r < -.25).sort((a, b) => (a.people - a.prev_people) - (b.people - b.prev_people))[0];
  // A handful of people is a small change, and it is worded like one.
  if (up) add(up.people >= 30 ? 9 : 7, 'good', 'up', `${name(up)} is ${up.people >= 30 && up.r >= .5 ? 'taking off' : 'picking up'}`, `${many(up.people, 'person', 'people')} played it, up from ${n(up.prev_people)} ${before}.`, '#game-' + up.game);
  if (down) add(down.prev_people >= 30 ? 8.5 : 6.2, 'bad', 'down', `${name(down)} is ${down.prev_people >= 30 ? 'losing players' : 'down'}`, `${n(down.people)} people played it, down from ${n(down.prev_people)} ${before}.`, '#game-' + down.game);
  const first = list.filter(g => g.prev_people === 0 && g.people >= enough).sort((a, b) => b.people - a.people); if (first.length && d.totals.prev_people > 20) add(7.5, 'good', 'star', first.length === 1 ? `${name(first[0])} has its first players` : `${first.length} games have their first players`, first.slice(0, 3).map(g => `${name(g)}: ${n(g.people)}`).join(', ') + '. Nobody played ' + (first.length === 1 ? 'it ' : 'them ') + before + '.', first.length === 1 ? '#game-' + first[0].game : '#games');
  const solid = list.filter(g => g.people >= Math.max(8, enough)), avg = d.totals.people ? d.totals.minutes * 60 / d.totals.people : 0, sticky = [...solid].sort((a, b) => each(b) - each(a))[0];
  if (sticky && each(sticky) > avg * 1.15) add(6, '', 'clock', `People stay longest in ${name(sticky)}`, `${clock(each(sticky))} each on average.`, '#game-' + sticky.game);
  const gem = list.filter(g => timed(g) && g.people >= 6 && g.people < d.totals.people * .05 && each(g) > avg && g.game !== sticky?.game).sort((a, b) => each(b) - each(a))[0]; if (gem) add(5.5, '', 'star', `${name(gem)} deserves more visitors`, `Only ${n(gem.people)} people found it, but they stayed ${clock(each(gem))} each.`, '#game-' + gem.game);
  const stuck = locked(d); if (stuck) add(9.4, 'bad', 'warn', stuck.title, stuck.text, '#game-' + stuck.g.game);
  const lost = g => { const o = opened(g); return o.seen ? 1 - o.got / o.seen : 0; }, leak = list.filter(g => g.visitors >= 15 && g.load_ms > 5000 && g.game !== stuck?.g.game && lost(g) > .3).sort((a, b) => lost(b) * b.visitors - lost(a) * a.visitors)[0]; if (leak) add(8, 'warn', 'warn', `${name(leak)} loses people while it loads`, `${pct(lost(leak), 1)} of the people who opened it left before it was ready. It takes ${secs(leak.load_ms)} to open for most people, and over ${secs(leak.load_p90)} for the slowest tenth.`, '#game-' + leak.game);
  // Wanting to play and having no tokens left. People are counted for one game, because somebody can run out at two of them.
  const dry = {}; for (const [g, , k, times, p] of d.events || []) if (k === 'token_stop') { const x = dry[g] ??= { g, times: 0, people: 0 }; x.times += times; x.people = Math.max(x.people, p); } const broke = Object.values(dry).sort((a, b) => b.people - a.people), all = broke.reduce((a, x) => a + x.times, 0);
  if (broke[0]?.people >= 3) add(7.9, 'warn', 'gift', `${n(broke[0].people)} people had no tokens left for ${name({ game: broke[0].g })}`, `They pressed Play and were turned away. It happened ${many(all, 'time')} ${broke.length > 1 ? 'across all games' : 'in all'}.`, '#game-' + broke[0].g);
  const sick = list.filter(g => g.errors >= 5 && g.errors > g.visitors * .08).sort((a, b) => b.errors / b.visitors - a.errors / a.visitors)[0]; if (sick) add(7.8, 'bad', 'warn', `${name(sick)} is running into errors`, `${many(sick.errors, 'error')} across ${many(sick.visitors, 'visitor')}.`, '#game-' + sick.game);
  const r = d.retention; if (r?.back_base >= 25) add(5, r.back / r.back_base > .2 ? 'good' : '', 'people', `${pct(r.back, r.back_base)} of new people came back`, `${n(r.back)} of ${n(r.back_base)} played again on a later day.`, '#people');
  if (week?.length && d.totals.people > 40) { const b = busiest(week); if (b) add(4.5, '', 'clock', `Busiest time: ${b.text}`, `Post a little before ${hour(b.from)} to catch it.`, '#people'); }
  if (sources) { const p = places(sources.list).filter(s => s.visitors >= 12 && s.name && s.src !== 'direct' && s.src !== 'lobby'), total = sources.list.reduce((a, s) => a + s.visitors, 0), best = [...p].sort((a, b) => b.minutes / b.visitors - a.minutes / a.visitors)[0], most = p[0]; if (best && p.length > 1) add(5.8, '', 'map', best === most ? `${best.name} brings the most people, and the best` : `Visitors from ${best.name} play the longest`, best === most ? `${n(best.visitors)} of ${n(total)} visitors, ${clock(best.minutes * 60 / best.visitors)} each.` : `${clock(best.minutes * 60 / best.visitors)} each. ${most.name} sends the most people (${n(most.visitors)}), at ${clock(most.minutes * 60 / most.visitors)} each.`, '#sources'); }
  if (signals) { const q = quiet(signals); if (q.stopped.length) add(8.2, 'bad', 'pulse', q.stopped.length === 1 ? `${game(q.stopped[0].g).name} stopped sending ${q.stopped[0].what}` : `${q.stopped.length} games stopped sending something`, q.stopped.slice(0, 2).map(s => `${game(s.g).name} last sent ${s.what} ${s.days} days ago, and ${many(s.after, 'visit has', 'visits have')} come since`).join('. ') + (q.stopped.length > 2 ? `. Health has the other ${n(q.stopped.length - 2)}.` : '.'), '#health'); }
  if (records?.day && records.day[0] === today()) add(10, 'good', 'star', 'Today is the best day ever', `${many(records.day[1], 'person has', 'people have')} played so far.`); else if (records?.day && d.days <= 30 && trend?.all?.some(x => x[0] === records.day[0])) add(6.5, 'good', 'star', `${dayShort(records.day[0])} was the arcade’s best day so far`, `${many(records.day[1], 'person', 'people')} played.`);
  const goal = progress(goals, trend); if (goal) add(9.5, goal.ahead ? 'good' : 'warn', 'flag', `${pct(goal.now, goal.goal)} of the way to this month’s goal`, `${n(goal.now)} of ${n(goal.goal)} ${goal.what} with ${many(goal.left, 'day')} left. ${goal.ahead ? 'You’re on pace.' : `At this pace the month ends near ${n(goal.pace)}.`}`);
  return out.sort((a, b) => b.weight - a.weight);
}

// How the month is going against the goal somebody set. Minutes only: people can't be added up across days without counting regulars twice.
export function progress(goals, trend) {
  if (!goals?.hours || !trend?.all?.length) return null; const t = today(), [y, m, d] = t.split('-').map(Number), last = new Date(Date.UTC(y, m, 0)).getUTCDate(), now = trend.all.filter(x => x[0].slice(0, 7) === t.slice(0, 7)).reduce((a, x) => a + x[3], 0) / 60, pace = now / Math.max(.5, d - .5) * last;
  return { now, goal: goals.hours, what: 'hours played', left: last - d, pace, ahead: pace >= goals.hours };
}

// Everyone who opened a game and everyone who got in, over every device.
const opened = g => (g.by_device || []).reduce((a, [, seen, got]) => ({ seen: a.seen + seen, got: a.got + got }), { seen: 0, got: 0 });
// The device that turns away the most people, next to the one the game opens on best. Nothing when too few tried, or when it is much the same everywhere.
export function uneven(g) {
  const list = (g.by_device || []).filter(x => DEVICE[x[0]] && x[0] !== 'unknown' && x[1] >= 12).map(([device, seen, got, , failed]) => ({ device, seen, got, failed, share: got / seen })).sort((a, b) => b.share - a.share), good = list[0], bad = list.filter(x => x.seen >= 20 && x.share < .5 && good.share - x.share > .25).sort((a, b) => (b.seen - b.got) - (a.seen - a.got))[0];
  return bad ? { bad, good } : {};
}

// A game that opens on one kind of device and not on another is the most useful thing a page like this can say. The one that turns away the most people.
export function locked(d) {
  const on = { phone: 'phones', desktop: 'computers', tablet: 'tablets', headset: 'VR headsets' }, x = d.games.filter(g => isGame(g.game)).map(g => ({ g, ...uneven(g) })).filter(x => x.bad).sort((a, b) => (b.bad.seen - b.bad.got) - (a.bad.seen - a.bad.got))[0]; if (!x) return null;
  const { g, bad: b, good: k } = x, name = game(g.game).name; return { g, title: `${name} ${b.share < .34 ? 'rarely opens' : 'often won’t open'} on ${on[b.device]}`, text: `${n(b.got)} of the ${n(b.seen)} people who tried it on ${on[b.device]} got in. On ${on[k.device]} it was ${n(k.got)} of ${n(k.seen)}.${b.failed ? ` ${n(b.failed)} saw it fail to start, and the rest left while it loaded.` : ''}` };
}

// Which games send everything they should, which miss something, and which used to and stopped.
// Quiet is judged by visits, not by the clock: a game nobody opened has nothing to send. ENOUGH visits without a signal means it is missing.
const ENOUGH = 8;
export function quiet(signals) {
  const at = {}, came = {}; for (const [g, s, c, c1, last, had, after] of signals.rows) (at[g] ??= {})[s] = { n: c, day: c1, last, had, after }; for (const [g, d, c] of signals.visits || []) (came[g] ??= []).push([d, c]);
  const visits = (g, from) => (came[g] || []).reduce((a, [d, c]) => a + (!from || d > from ? c : 0), 0), said = { visit: 'visits', start: 'starts', time: 'play time', load: 'load times', fps: 'frame rates', result: 'results' }, stopped = [], missing = [], rows = [];
  for (const g of new Set([...GAMES.map(x => x.id), ...Object.keys(at).filter(isGame)])) {
    const have = at[g] || {}, want = expects(game(g)), latest = Math.max(0, ...Object.values(have).map(x => +new Date(x.last))), cells = SIGNALS.map(([s]) => {
      if (!want.includes(s)) return { s, state: 'na' }; const x = have[s]; if (s === 'error') return { s, state: have.time || have.load ? 'ok' : 'wait', x, watch: true }; if (!x) return { s, state: visits(g, since(game(g), s)) >= ENOUGH ? 'no' : 'wait' };
      // Stopped means so many visits in a row went without it that, for this game, chance would explain it less than once in a hundred.
      const days = (Date.now() - new Date(x.last)) / 864e5, share = Math.min(.95, x.had / Math.max(1, visits(g))); return { s, state: days > 1.5 && x.had >= 4 && x.after >= 6 && (1 - share) ** x.after < .01 ? 'old' : 'ok', x, days: Math.floor(days) };
    });
    const old = cells.filter(c => c.state === 'old' && c.s !== 'fps'); if (old.length) stopped.push({ g, what: said[old[0].s], days: old[0].days, after: old[0].x.after }); const none = cells.filter(c => c.state === 'no'); if (none.length) missing.push({ g, n: none.length, idle: !latest }); rows.push({ g, cells, latest, bad: none.length + old.length, wait: cells.some(c => c.state === 'wait'), idle: !latest });
  }
  return { rows, stopped, missing };
}
