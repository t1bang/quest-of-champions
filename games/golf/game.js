import {
  readCourse,
  buildHole,
  clamp,
  clubs,
  capacity,
  dist,
  norm,
  start,
  plan,
  shot,
  label,
  TOUR,
  daily,
} from './engine.js';
import { CourseView } from './course-view.js';
import { validSave, scoreRound, hint, signed, toPar, summary } from './round.js';

const $ = (id) => document.getElementById(id),
  all = (s) => document.querySelectorAll(s);
const set = (id, t) => ($(id).textContent = t);
const make = (tag, t, cl) => {
  const n = document.createElement(tag);
  n.textContent = t;
  if (cl) n.className = cl;
  return n;
};
const link = (text, href) => {
  const el = make('a', text);
  el.href = href;
  el.target = '_blank';
  el.rel = 'noopener';
  return el;
};
const option = (label, value) => new Option(label, String(value));
const day = () => new Date().toISOString().slice(0, 10);
const send = (data) => {
  if (parent !== window) parent.postMessage({ v: 1, game: 'golf', ...data }, location.origin);
};
function storage(key, val) {
  try {
    const k = 'bba.golf.1.' + key;
    if (val === undefined) return JSON.parse(localStorage.getItem(k));
    if (val === null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(val));
  } catch {
    return null;
  }
}
// The public preview points to its own source until it ships.
if (location.hostname.endsWith('.vercel.app') && !['big-bang-arcade.vercel.app'].includes(location.hostname))
  $('source').href = $('source').href.replace('/tree/main/', '/tree/codex/big-bang-golf/');
const view = new CourseView($('links'));
const cache = new Map(),
  catalog = new Map();
let entries = [],
  stars = new Set(),
  selected,
  preview,
  ticket = 0,
  scene = 'home',
  noticeTimer;
let round,
  h,
  s,
  k,
  angle,
  mode = 'ready',
  power = 0,
  offset = 0,
  epoch = 0,
  raf = 0,
  flight = null,
  pose = 0,
  overview = false;
let audio,
  quiet = storage('quiet') === true;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
function tone(f, d = 0.09, delay = 0, type = 'sine', tail = f) {
  if (quiet || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const o = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(tail, t + d);
    g.gain.setValueAtTime(0.052, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + d + 0.02);
  } catch {}
}
function notify(t) {
  if ($('dialog').open) {
    $('inside').append(make('p', t));
    return;
  }
  clearTimeout(noticeTimer);
  set('notice', t);
  $('notice').hidden = false;
  noticeTimer = setTimeout(() => ($('notice').hidden = true), 3600);
}
function modal(title, ...elements) {
  const box = $('dialog');
  $('inside').replaceChildren(make('h2', title), ...elements);
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}
function action(text, fn, primary = false) {
  const button = make('button', text, primary ? 'gold' : '');
  button.onclick = () => {
    $('dialog').close();
    fn?.();
  };
  return button;
}
function screen(id) {
  scene = id;
  ticket++;
  cancelAnimationFrame(raf);
  $('dialog').close();
  for (const n of all('.screen')) n.hidden = n.id !== id;
  $(id).scrollTop = 0;
  send({ bba: 'status', playing: id === 'game', input: true });
}
function scratch(title = 'Pick a course') {
  return make('p', title);
}
function bestKey(r) {
  return r.ranked ? 'daily-' + r.day : JSON.stringify(r.route);
}
function saved() {
  const value = storage('save');
  return validSave(value, catalog) ? value : null;
}
function home() {
  screen('home');
  const r = saved();
  $('resume').hidden = !r;
  $('resume').querySelector('small').textContent = r ? r.card.length + 1 + ' / ' + r.route.length : '';
  const best = storage('daily-' + day());
  set('record', Number.isFinite(best) ? 'Today’s best · ' + signed(best) + ' to par' : '');
}
function help() {
  modal(
    'How to play',
    scratch(
      'Tap the course to aim. On a keyboard, use ← → and change clubs with ↑ ↓. Map shows the whole hole. The wind arrow points where the ball will drift.',
    ),
    scratch(
      'Press Swing or Space to start. Press again near the yellow power mark and once more at the center to hit straight. Putts need power only.',
    ),
    scratch(
      'Water and out of bounds cost a penalty stroke. Replay from your last spot. Pick up at five over par.',
    ),
    scratch(
      'Daily Three changes at midnight UTC. Standalone rounds save your best on this device. In the arcade, only Daily Three sends a score to the cabinet.',
    ),
    scratch(
      'The arcade uses simplified routing and estimated yardage. Some holes are inferred. Choose a course to open its original 3D view where available.',
    ),
    action('Got it', null, true),
  );
}
async function json(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error('Course unavailable. Try again.');
  return response.json();
}
async function load(id) {
  if (cache.has(id)) return cache.get(id);
  if (!catalog.has(id)) throw Error('Unknown course.');
  const value = readCourse(await json('courses/' + id + '.json'));
  if (cache.size > 14) cache.delete([...cache.keys()].find((k) => k !== 'local'));
  cache.set(id, value);
  return value;
}
function matches() {
  const f = $('filter').value,
    q = $('find').value.trim().toLowerCase().split(/\s+/);
  return entries.filter(
    (r) =>
      (!f ||
        (f === 'iowa'
          ? TOUR.some((a) => a[0] === r.id)
          : f === 'stars'
            ? stars.has(r.id)
            : f === r.architect)) &&
      q.every((t) =>
        [r.id, r.name, r.place, r.architect, r.id === 'DR097' ? 'crcc' : '', r.id === 'ELM' ? 'elmcrest' : '']
          .join(' ')
          .toLowerCase()
          .includes(t),
      ),
  );
}
function list(prefer) {
  const rows = matches();
  $('courses').replaceChildren();
  set('matches', rows.length + ' of ' + entries.length + ' courses');
  $('details').hidden = !rows.length;
  if (!rows.length) {
    ticket++;
    $('courses').append(scratch('No matches. Try another city or collection.'));
    return;
  }
  const chosen = rows.find((r) => r.id === prefer) || rows[0];
  const frag = document.createDocumentFragment();
  for (const r of rows) {
    const b = make('button', (stars.has(r.id) ? '★ ' : '') + r.name);
    b.dataset.id = r.id;
    b.append(make('span', r.place + ' · ' + r.holes + (r.holes === 1 ? ' hole' : ' holes')));
    frag.append(b);
  }
  $('courses').append(frag);
  $('courses').scrollTop = 0;
  select(chosen.id);
  if (prefer) $('courses').querySelector('.active')?.scrollIntoView({ block: 'nearest' });
}
function library(prefer) {
  screen('library');
  $('filter').value = '';
  $('find').value = '';
  list(prefer);
}
$('courses').onclick = (e) => {
  const b = e.target.closest('[data-id]');
  if (b) select(b.dataset.id);
};
$('filter').onchange = () => list();
$('find').oninput = () => list();
function paintOverview() {
  if (!preview || scene !== 'library') return;
  const cv = $('preview').firstElementChild,
    c = cv.getContext('2d'),
    rect = cv.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return;
  const w = (cv.width = rect.width * 1.35),
    ht = (cv.height = rect.height * 1.35);
  const pts = preview.holes.flatMap((h) => h.line);
  const xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]);
  const left = Math.min(...xs),
    top = Math.max(...ys),
    dx = Math.max(...xs) - left,
    dy = top - Math.min(...ys);
  const scale = Math.min((w - 38) / Math.max(1, dx), (ht - 34) / Math.max(1, dy));
  const P = ([x, y]) => [(x - left - dx / 2) * scale + w / 2, (top - y - dy / 2) * scale + ht / 2];
  c.fillStyle = '#10563f';
  c.fillRect(0, 0, w, ht);
  c.lineWidth = 1;
  for (let i = -ht; i < w; i += 32) {
    c.strokeStyle = '#ffffff0a';
    c.beginPath();
    c.moveTo(i, ht);
    c.lineTo(i + ht, 0);
    c.stroke();
  }
  for (const [layer, color] of [
    ['fairway', '#599d50'],
    ['green', '#97c954'],
    ['water', '#3896bb'],
    ['bunker', '#edcb7b'],
  ]) {
    c.fillStyle = color;
    for (const p of preview[layer]) {
      c.beginPath();
      for (const v of p) c.lineTo(...P(v));
      c.fill();
    }
  }
  for (const h of preview.holes) {
    c.strokeStyle = '#e8ffd69c';
    c.beginPath();
    for (const v of h.line) c.lineTo(...P(v));
    c.stroke();
  }
  const h = preview.holes[+$('first').value];
  c.strokeStyle = '#ffd641';
  c.lineWidth = 3;
  c.beginPath();
  for (const v of h.line) c.lineTo(...P(v));
  c.stroke();
  for (const v of [h.line[0], h.line.at(-1)]) {
    c.fillStyle = '#fff9ce';
    c.beginPath();
    c.arc(...P(v), 4, 0, Math.PI * 2);
    c.fill();
  }
}
new ResizeObserver(paintOverview).observe($('preview'));
function links() {
  $('extras').replaceChildren();
  if (selected.sim) $('extras').append(link('3D simulator ↗', selected.sim));
  if (selected.tour)
    $('extras').append(
      link(
        selected.id === 'ELM' ? '3D tour & webcam ↗' : '3D course tour ↗',
        selected.tour + '#hole' + (+$('first').value + 1),
      ),
    );
  if (selected.id !== 'local') {
    const url = 'courses/' + selected.id + '.json',
      a = link('Course file ↓', url);
    a.download = selected.id + '.json';
    $('extras').append(a);
  }
}
function choices() {
  const n = selected.holes,
    start = +$('first').value,
    remaining = n - start;
  const lengths = [...new Set([remaining, 9, 3, 1].filter((i) => i <= remaining))];
  $('length').replaceChildren(
    ...lengths.map((i) => option(i === 1 ? 'One hole' : i === n ? 'Full round' : i + ' holes', i)),
  );
  links();
  paintOverview();
}
$('first').onchange = choices;
async function select(id) {
  const job = ++ticket;
  $('courses').querySelector('.active')?.classList.remove('active');
  const b = $('courses').querySelector('[data-id="' + id + '"]');
  b?.classList.add('active');
  const r = (selected = catalog.get(id));
  $('start').disabled = true;
  preview = null;
  $('star').hidden = id === 'local';
  set('star', stars.has(id) ? '★' : '☆');
  $('star').setAttribute('aria-pressed', stars.has(id));
  set('courseName', r.name);
  set('where', r.place + ' · ' + r.architect);
  set('facts', r.holes + (r.holes === 1 ? ' hole' : ' holes') + ' · Par ' + r.par);
  set('notes', r.notes.length ? r.notes.join(' · ') : 'Mapped routing · Yardages are approximate');
  $('first').replaceChildren(...Array.from({ length: r.holes }, (_, j) => option('Hole ' + (j + 1), j)));
  choices();
  const cv = $('preview').firstElementChild;
  cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
  try {
    const c = await load(id);
    if (job !== ticket) return;
    preview = c;
    paintOverview();
    $('start').disabled = false;
  } catch (e) {
    if (job === ticket) set('notes', 'Could not load this course. Select it to try again.');
  }
}
$('star').onclick = () => {
  const id = selected.id;
  if (stars.has(id)) stars.delete(id);
  else stars.add(id);
  storage('stars', [...stars]);
  list(id);
};
$('start').onclick = () => {
  const i = +$('first').value;
  begin({
    title: selected.name,
    route: Array.from({ length: +$('length').value }, (_, j) => [selected.id, i + j]),
    local: selected.id === 'local',
  });
};
function useLocal(raw) {
  const course = readCourse(raw);
  cache.set('local', course);
  const rec = {
    id: 'local',
    name: course.name,
    place: course.place,
    architect: course.architect,
    holes: course.holes.length,
    par: course.holes.reduce((s, h) => s + h.par, 0),
    notes: ['Practice on this device only'],
  };
  catalog.set('local', rec);
  entries = [rec, ...entries.filter((e) => e.id !== 'local')];
  return rec;
}
let showDesigner;
async function designer() {
  if (showDesigner) return showDesigner();
  try {
    const { mountDesigner } = await import('./course-maker.js');
    showDesigner = mountDesigner({
      screen,
      storage,
      notify,
      home,
      practice: (raw) => {
        const rec = useLocal(raw);
        begin({ local: true, design: true, title: rec.name, route: raw.holes.map((_, i) => ['local', i]) });
      },
    });
    showDesigner();
  } catch {
    notify('Designer unavailable. Check your connection and try again.');
  }
}
function addCourse() {
  modal(
    'Add a course',
    scratch(
      'Draw up to 18 holes or open a course file. Practice stays on this device and keeps your saved round intact.',
    ),
    action('Design a course', () => designer(), true),
    action('Open JSON file', () => $('file').click()),
    link('Course format and examples ↗', $('source').href),
    Object.assign(link('Download a starter hole ↓', 'starter.json'), { download: 'starter.json' }),
    action('Back'),
  );
}
$('file').onchange = async () => {
  const f = $('file').files[0];
  $('file').value = '';
  if (!f) return;
  try {
    if (f.size > 1024 * 1024) throw Error('The file must be smaller than 1 MB.');
    useLocal(JSON.parse(await f.text()));
    library('local');
  } catch (e) {
    notify(e instanceof SyntaxError ? 'Invalid JSON. Start with the sample hole.' : e.message);
  }
};
const dailyHoles = (d) =>
  daily(
    entries.filter((e) => e.id !== 'local'),
    d,
  );
$('tour').onclick = () => begin({ title: 'Cedar Rapids Tour', route: TOUR });
$('daily').onclick = () => {
  const d = day();
  begin({ title: 'Daily Three', route: dailyHoles(d), ranked: true, day: d });
};
$('resume').onclick = () => {
  const r = saved();
  if (r) enterHole(r);
};
$('browse').onclick = () => library(selected?.id);
for (const b of all('[data-home]')) b.onclick = home;
for (const b of all('[data-help]')) b.onclick = help;
for (const b of all('[data-import]')) b.onclick = addCourse;
function begin(r) {
  const launch = () => enterHole({ ...r, card: [], state: null });
  if (!r.local && saved())
    modal(
      'Round in progress',
      scratch('Starting another round replaces your saved round on this device.'),
      action('Start new round', launch, true),
      action('Continue saved round', () => enterHole(saved())),
      action('Cancel'),
    );
  else launch();
}
function persist() {
  if (!round.local) storage('save', round.card.length === round.route.length ? null : round);
}
async function enterHole(r) {
  const job = ++ticket;
  const [id, i] = r.route[r.card.length];
  try {
    const c = await load(id);
    if (ticket !== job) return;
    round = r;
    h = buildHole(c, i, id, r.day || 'open');
    s = r.state || start(h);
    screen('game');
    overview = false;
    mode = 'ready';
    pose = 0;
    flight = null;
    reset();
    persist();
    tone(570, 0.1);
    if (!s.strokes) tone(780, 0.12, 0.07);
  } catch (e) {
    if (job === ticket)
      modal(
        'Could not open hole',
        scratch(e.message),
        action('Retry', () => enterHole(r), true),
        action('Home', home),
      );
  }
}
function reset() {
  ({ k, angle } = hint(h, s));
  mode = 'ready';
  set('feedback', '');
  ready();
}
function ready() {
  cancelAnimationFrame(raf);
  set('map', overview ? 'Tee view' : 'Map');
  $('map').setAttribute('aria-pressed', overview);
  const remaining = dist(s.ball, h.pin);
  set('hole', h.name);
  $('hole').append(make('small', 'Hole ' + (h.i + 1) + ' · Par ' + h.par + ' · Shot ' + (s.strokes + 1)));
  set('score', round.card.length + 1 + '/' + round.route.length + ' · ' + signed(toPar(round.card)));
  set('distance', remaining < 15 ? Math.round(remaining * 3) + ' ft' : Math.round(remaining) + ' yd');
  const delta = Math.round(h.rise * Math.min(1, remaining / h.length));
  set('lie', s.lie + (delta ? ' · ' + (delta > 0 ? '↑' : '↓') + Math.abs(delta) + ' ft' : ''));
  $('club').replaceChildren(
    ...clubs.map(([name], i) => {
      const n = capacity(h, s, i);
      return option(name + ' · ' + (i === 8 ? Math.round(n * 3) + ' ft' : Math.round(n) + ' yd'), i);
    }),
  );
  $('club').value = k;
  set('hit', k === 8 ? 'Putt' : 'Swing');
  set('instructions', 'Target · ' + Math.round(plan(h, s, k).goal * 100) + '%');
  $('target').style.left = plan(h, s, k).goal * 100 + '%';
  $('cursor').style.left = $('fill').style.width = '0%';
  $('hit').disabled = false;
  lock(false);
  pose = 0;
  flight = null;
  layout();
}
function lock(value) {
  for (const b of all('.aim button, #club, #map')) b.disabled = value;
  $('score').disabled = mode === 'flight';
  $('pause').disabled = mode === 'flight';
}
function draw() {
  view.render(h, s, k, angle, flight, pose);
}
function layout() {
  if (scene !== 'game' || !h || !$('links').clientHeight) return;
  const base = overview ? Math.atan2(h.pin[1] - h.tee[1], h.pin[0] - h.tee[0]) : angle;
  view.layout(h, s, base, overview);
  $('wind').querySelector('b').style.transform = 'rotate(' + (base - h.wind.angle - Math.PI / 2) + 'rad)';
  $('wind').querySelector('span').textContent = k === 8 ? 'Putting' : h.wind.speed + ' mph';
  $('wind').querySelector('b').hidden = k === 8;
  draw();
}
new ResizeObserver(layout).observe($('links'));
function adjust(dir) {
  if (mode !== 'ready') return;
  const step = dir * (k === 8 ? 0.013 : 0.033);
  angle = norm(angle + step);
  set('feedback', '');
  if (overview) draw();
  else layout();
}
$('left').onclick = () => adjust(1);
$('right').onclick = () => adjust(-1);
$('reset').onclick = reset;
$('map').onclick = () => {
  overview = !overview;
  layout();
  set('map', overview ? 'Tee view' : 'Map');
  $('map').setAttribute('aria-pressed', overview);
};
$('club').onchange = () => {
  k = +$('club').value;
  ready();
};
$('links').onpointerdown = (e) => {
  if (mode !== 'ready' || e.button !== 0) return;
  const aim = view.aim(e.clientX, e.clientY);
  if (aim.yards < 0.4) return;
  angle = aim.angle;
  set('feedback', '');
  if (overview) draw();
  else layout();
};
function tick(t) {
  const u = clamp((t - epoch) / (mode === 'power' ? 1170 : 1400), 0, 2);
  const value = mode === 'power' ? 1 - Math.abs(1 - u) : Math.min(1, u);
  $('cursor').style.left = value * 100 + '%';
  if (mode === 'power') {
    power = value;
    $('fill').style.width = value * 100 + '%';
    set(
      'instructions',
      'Power ' + Math.round(value * 100) + '% / ' + Math.round(plan(h, s, k).goal * 100) + '%',
    );
    if (u >= 2) {
      mode = 'ready';
      ready();
      return;
    }
  } else if (mode === 'aim') {
    offset = (value - 0.5) * 2;
    if (u >= 1) {
      strike();
      return;
    }
  } else return;
  raf = requestAnimationFrame(tick);
}
function hit() {
  if (scene !== 'game' || $('dialog').open || mode === 'flight' || mode === 'complete') return;
  cancelAnimationFrame(raf);
  tone(440, 0.055);
  send({ bba: 'status', playing: true, input: true });
  if (mode === 'ready') {
    set('feedback', '');
    mode = 'power';
    lock(true);
    set('hit', 'Power');
    epoch = performance.now();
    power = 0;
    offset = 0;
    tick(epoch);
  } else if (mode === 'power') {
    const goal = plan(h, s, k).goal;
    if (Math.abs(power - goal) < (k === 8 ? 0.065 : 0.045)) power = goal;
    if (k === 8) {
      strike();
      return;
    }
    mode = 'aim';
    epoch = performance.now();
    offset = -1;
    $('target').style.left = '50%';
    set('instructions', 'Accuracy · stop at center');
    set('hit', 'Strike');
    tick(epoch);
  } else if (mode === 'aim') strike();
}
$('hit').onclick = hit;
function strike() {
  mode = 'flight';
  lock(true);
  $('hit').disabled = true;
  set('hit', '•••');
  const r = shot(h, s, k, angle, power, Math.abs(offset) < 0.082 ? 0 : offset);
  const start = performance.now(),
    delay = motion.matches ? 0 : 390;
  const duration = motion.matches ? 170 : clamp(420 + Math.sqrt(r.travel) * 78, 520, 1850);
  set(
    'instructions',
    k === 8 ? 'Putting…' : Math.abs(offset) < 0.082 ? 'Perfect strike!' : offset > 0 ? 'Draw' : 'Fade',
  );
  tone(k === 8 ? 700 : 270, 0.14, delay / 1000, 'triangle', k === 8 ? 310 : 68);
  function animate(t) {
    const elapsed = t - start,
      u = clamp((elapsed - delay) / duration, 0, 1);
    pose = delay ? clamp(elapsed / (delay / 0.68), 0, 1) : 1;
    flight = elapsed >= delay ? { shot: r, t: u } : null;
    draw();
    if (u < 1) raf = requestAnimationFrame(animate);
    else land(r);
  }
  raf = requestAnimationFrame(animate);
}
function land(r) {
  s = r.state;
  round.state = s;
  flight = null;
  if (!s.done) {
    mode = 'ready';
    reset();
    persist();
    const msg = r.drop
      ? r.lie + ' · +1 penalty · replay'
      : (r.travel < 10 ? Math.round(r.travel * 3) + ' ft' : Math.round(r.travel) + ' yd') + ' · ' + r.lie;
    set('feedback', msg);
    if (r.drop) tone(270, 0.4, 0, 'sine', 90);
    else tone(175, 0.07);
    return;
  }
  mode = 'complete';
  round.card.push({ id: h.id, i: h.i, strokes: s.strokes, par: h.par, holed: r.holed });
  round.state = null;
  persist();
  for (const [i, f] of [523, 659, 784, 1046].entries()) tone(f, 0.22, i * 0.1, 'triangle');
  const end = round.card.length === round.route.length;
  if (end && !round.local) {
    const key = bestKey(round),
      best = storage(key);
    if (!Number.isFinite(best) || toPar(round.card) < best) storage(key, toPar(round.card));
    const score = scoreRound(round, dailyHoles(day()), day());
    if (score !== null) send({ bba: 'score', score });
  }
  card(end ? 'Round complete' : r.holed ? label(s.strokes, h.par) : 'Stroke limit', true);
}
function card(title, complete = false) {
  const lines = [scratch(round.title + ' · ' + summary(round))];
  const table = document.createElement('table');
  const row = (tag, cells) => {
    const tr = make('tr', '');
    for (const cell of cells) tr.append(make(tag, cell));
    table.append(tr);
  };
  row('th', ['Hole', 'Par', 'Shots', 'Score']);
  for (const t of round.card)
    row('td', [
      (round.title === 'Cedar Rapids Tour' || round.ranked ? t.id + ' · ' : '') + (t.i + 1),
      t.par,
      t.strokes,
      t.holed ? signed(t.strokes - t.par) : 'Limit',
    ]);
  if (round.card.length) lines.push(table);
  if (complete && round.card.length < round.route.length)
    lines.unshift(action('Next hole ▶', () => enterHole(round), true));
  else if (complete) {
    const result = scoreRound(round, dailyHoles(day()), day());
    if (result !== null) lines.push(scratch(result + ' arcade points · Daily Three'));
    if (round.design) lines.push(action('Back to designer', () => designer()));
    if (!round.local)
      lines.push(scratch('Personal best · ' + signed(storage(bestKey(round)) ?? toPar(round.card))));
    lines.push(
      action('Play again', () => begin({ ...round }), true),
      action('Choose course', () => library()),
      action('Clubhouse', home),
    );
  } else lines.push(action('Return to play', null, true));
  modal(title, ...lines);
}
function pause() {
  if (mode === 'flight' || mode === 'complete') return;
  if (mode !== 'ready') {
    mode = 'ready';
    ready();
  }
  modal(
    round.title,
    scratch(h.name + ' · Hole ' + (h.i + 1) + ' · Par ' + h.par),
    action('Resume', null, true),
    action('Scorecard', () => card('Scorecard')),
    action('How to play', help),
    action(quiet ? 'Enable sound' : 'Mute sound', () => {
      quiet = !quiet;
      storage('quiet', quiet);
      pause();
    }),
    action(round.design ? 'Back to designer' : round.local ? 'Leave practice' : 'Save & exit', () => {
      persist();
      if (round.design) designer();
      else home();
    }),
  );
}
$('pause').onclick = pause;
$('score').onclick = () => {
  if (mode !== 'ready') {
    mode = 'ready';
    ready();
  }
  card('Scorecard');
};
$('dialog').oncancel = (e) => {
  if (mode === 'complete' && scene === 'game') e.preventDefault();
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden && scene === 'game' && ['power', 'aim'].includes(mode)) pause();
});
document.addEventListener('keydown', (e) => {
  if ($('dialog').open || e.target.tagName === 'INPUT' || document.body.classList.contains('demo')) return;
  if (e.key === 'Escape') {
    if (scene === 'game') pause();
    else if (scene === 'library' || scene === 'designer') home();
    return;
  }
  if (scene !== 'game') return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) hit();
    return;
  }
  if (mode !== 'ready' || e.target.tagName === 'SELECT') return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    adjust(e.key === 'ArrowLeft' ? 1 : -1);
  }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    k = clamp(k + (e.key === 'ArrowUp' ? -1 : 1), 0, 8);
    ready();
  }
  if (e.key.toLowerCase() === 'm' && !e.repeat) $('map').click();
});
if (parent !== window) $('arcade').replaceWith(make('span', 'Big Bang Arcade', 'brand'));
// Silent cabinet attract loop. It never creates a round or writes a score.
async function attract() {
  document.body.classList.add('demo');
  if (motion.matches) return;
  const c = await load('DR097');
  const caption = make('div', 'CRCC · Hole 1 · Par 4');
  caption.id = 'demoTitle';
  $('game').append(caption);
  h = buildHole(c, 0, 'DR097');
  s = start(h);
  ({ k, angle } = hint(h, s));
  screen('game');
  layout();
  const drive = shot(h, s, k, angle, plan(h, s, k).goal);
  let previous = 0;
  function show(t) {
    if (t - previous > 42) {
      previous = t;
      const u = (t % 5800) - 1100;
      pose = clamp(u / 580, 0, 1);
      flight = u < 395 ? null : { shot: drive, t: clamp((u - 395) / 2350, 0, 1) };
      draw();
    }
    raf = requestAnimationFrame(show);
  }
  raf = requestAnimationFrame(show);
}
async function boot() {
  entries = await json('courses/index.json');
  for (const r of entries) catalog.set(r.id, r);
  const fav = storage('stars');
  if (Array.isArray(fav)) stars = new Set(fav.filter((k) => catalog.has(k)));
  set(
    'count',
    entries.length +
      ' courses · ' +
      entries.reduce((s, c) => s + c.holes, 0).toLocaleString('en-US') +
      ' holes',
  );
  if (new URLSearchParams(location.search).has('demo')) {
    return attract();
  }
  const id = new URLSearchParams(location.search).get('course')?.toUpperCase();
  const first = id && catalog.has(id) ? id : 'DR097';
  await load(first);
  $('actions').inert = false;
  home();
  if (id && catalog.has(id)) library(id);
  $('links').dataset.ready = 'yes';
  send({ bba: 'hello' });
}
window.golfReady = boot().catch((e) => {
  set('count', 'Courses unavailable');
  $('actions').replaceChildren(action('Retry', () => location.reload(), true));
  $('actions').inert = false;
  console.error('Golf could not start', e);
  return false;
});
