import {
  readCourse,
  buildHole,
  clamp,
  clubs,
  remainingRise,
  greenRead,
  dist,
  norm,
  move,
  start,
  plan,
  shot,
  label,
  TOUR,
  daily,
} from './engine.js';
import { newMatch, play, playerName, winners } from './match.js';
import { Room, validCode, cleanCode } from './room.js';
import { webcam } from './webcam.js';
import { decodeTerrain } from './landscape.js';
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
    const k = 'bba.golf.practice.' + key;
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
$('landCredit').href = $('source').href + '/terrain';
const view = new CourseView($('links'));
let three = null,
  loadingView = false,
  triedView = false,
  prefer3D = storage('3d') !== false,
  style = 'normal',
  targetDistance = null;
function in3D() {
  return !!(prefer3D && three && !overview && !document.body.classList.contains('demo'));
}
function shotPlan() {
  const p = plan(h, s, k, style);
  if (targetDistance != null) p.goal = clamp(targetDistance / p.max, 0.035, 1);
  return p;
}
function loseView() {
  prefer3D = false;
  if (mode === 'scout') endScout();
  three?.dispose();
  three = null;
  $('fairway3d').hidden = true;
  layout();
  notify('3D is unavailable. Play continues in Classic view.');
}
async function enableView() {
  if (three || loadingView || !prefer3D || triedView || document.body.classList.contains('demo')) return;
  loadingView = true;
  triedView = true;
  try {
    const { TourView } = await import('./tour-view.js');
    three = new TourView($('fairway3d'));
    layout();
  } catch (e) {
    console.warn('Classic view selected', e.message);
    loseView();
  } finally {
    loadingView = false;
  }
}
$('fairway3d').addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  loseView();
});
$('perspective').onclick = () => {
  if (mode !== 'ready') return;
  if (overview) overview = false;
  else prefer3D = !prefer3D;
  if (!three) triedView = false;
  storage('3d', prefer3D);
  ready();
};
$('shape').onchange = () => {
  style = $('shape').value;
  targetDistance = null;
  ready();
};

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
  cam.stop();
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
  cam.stop();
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
  $('tools').classList.remove('scouting');
  set('scout', 'Flyover');
  room?.close();
  room = null;
  group = null;
  preparing = false;
  mode = 'ready';
  calibrations.clear();
  $('turn').hidden = true;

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
      'Tap the course to aim. On a keyboard, use ← → and change clubs with ↑ ↓. In 3D, Flyover follows the course to the cup. Map shows the whole hole. The wind arrow points where the ball will drift.',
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
    scratch(
      'Choose Multiplayer for the Cedar Rapids Tour, or Play with friends on any bundled course. Webcam offers swing practice and hands-free shots from either side.',
    ),
    scratch(
      'Tap the map to set a layup distance. Punch flies lower through wind and runs farther. Loft stops quickly. On the green the guide includes estimated break. Aim restores the suggested line.',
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
  const [value, terrain] = await Promise.all([
    json('courses/' + id + '.json').then(readCourse),
    id.startsWith('COMM-')
      ? null
      : json('terrain/' + id + '.json')
          .then(decodeTerrain)
          .catch(() => null),
  ]);
  value.terrain = terrain;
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
  if (preview.terrain) {
    const t = preview.terrain;
    for (let j = 0; j < t.h; j++) {
      for (let i = 0; i < t.w; i++) {
        const p = [t.x + i * t.step, t.y + j * t.step],
          [x, y] = P(p);
        if (x < -30 || y < -30 || x > w + 30 || y > ht + 30) continue;
        const slope = t.height(p) - t.height([p[0] - t.step, p[1] + t.step]);
        c.fillStyle = slope > 0 ? '#00271c' : '#b6ef90';
        c.globalAlpha = Math.min(0.32, Math.abs(slope) * 0.058);
        c.fillRect(x, y, t.step * scale + 1, t.step * scale + 1);
      }
    }
    c.globalAlpha = 1;
    c.fillStyle = '#09382e99';
    for (let i = 0; i < t.trees.length; i += 4) {
      const [x, y] = P([t.x + 2 * t.trees[i], t.y + 2 * t.trees[i + 1]]);
      c.beginPath();
      c.arc(x, y, clamp(t.trees[i + 2] * scale * 0.48, 0.45, 3.4), 0, Math.PI * 2);
      c.fill();
    }
  }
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
  if (preview.terrain) {
    const t = preview.terrain,
      start = h.line[0],
      end = h.line.at(-1);
    const change = Math.round((t.height(end) - t.height(start)) * 3);
    const yards = Math.round(h.line.slice(1).reduce((a, p, i) => a + dist(h.line[i], p), 0));
    set(
      'facts',
      selected.holes +
        ' holes · Par ' +
        selected.par +
        '  /  #' +
        (1 + Number($('first').value)) +
        ' · ' +
        yards +
        ' yd · ' +
        (change > 0 ? '↑' : change < 0 ? '↓' : '') +
        Math.abs(change) +
        ' ft',
    );
  }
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
  $('star').hidden = $('vsCourse').hidden = id === 'local';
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
let group = null,
  room = null,
  preparing = false,
  calibrations = new Map();
const isMine = () => !group || (!group.finished && (!room || group.players[group.turn].id === room.me));
const canHit = () => scene === 'game' && !$('dialog').open && mode === 'ready' && isMine();
function setTurn() {
  $('turn').hidden = !group;
  if (!group || group.finished) return;
  $('turn').style.borderLeft = '5px solid ' + ['#ff604a', '#46e7ee', '#fdbf2c', '#bb93ff'][group.turn];
  const name = group.players[group.turn].name;
  set(
    'turn',
    room ? (isMine() ? 'Your shot · ' + name : 'Watching · ' + name) : 'P' + (group.turn + 1) + ' · ' + name,
  );
}
const cam = webcam({
  $,
  notify,
  onSet: () => tone(815, 0.075),
  getShot: () => (canHit() ? { putt: k === 8, goal: shotPlan().goal } : null),
  read: () => (group ? calibrations.get(group.turn) : storage('swing')),
  save: (value) => (group ? calibrations.set(group.turn, value) : storage('swing', value)),
  hit: (r) => {
    if (!canHit()) return;
    send({ bba: 'status', playing: true, input: true });
    power = r.power;
    offset = r.error;
    $('fill').style.width = power * 100 + '%';
    strike(true);
  },
});
$('camera').onclick = () => {
  if (cam.active()) {
    cam.stop();
    return;
  }
  if (!canHit()) return;
  const extras = [];
  if (!group && storage('swing'))
    extras.push(
      action('Reset calibration', () => {
        storage('swing', null);
        notify('Default swing restored.');
      }),
    );
  modal(
    'Webcam swing',
    scratch(
      'Face the camera with your shoulders, hips and hands in view. Leave clear space and swing empty-handed.',
    ),
    scratch(
      'Aim first. Arm one swing, hold your hands together at your waist, then swing through after the ready cue. A shorter backswing gives less power. Use a small motion for putts.',
    ),
    scratch(
      'Tracking runs on this device. The pose model downloads from Google. Video stays here and the mic stays off. Practice saves one scale for your swing.',
    ),
    action('Enable webcam', () => cam.open(), true),
    action('Calibrate · 3 practice swings', () => cam.open(true)),
    ...extras,
    action('Use buttons'),
  );
};
function input(label, placeholder, maxLength = 16) {
  const el = make('input', '');
  el.placeholder = placeholder;
  el.maxLength = maxLength;
  el.setAttribute('aria-label', label);
  el.autocomplete = 'off';
  return el;
}
function titleOf(route) {
  return route.every((p) => p[0] === route[0][0]) ? catalog.get(route[0][0]).name : 'Cedar Rapids Tour';
}
function describe(route) {
  return (
    titleOf(route) + ' · ' + (route.length === 1 ? 'Hole ' + (route[0][1] + 1) : route.length + ' holes')
  );
}
function multiplayer(route = TOUR, invite = '') {
  const nick = input('Your name', 'Your nickname');
  const code = input('Room code', 'Room code', 18);
  code.value = invite;
  const join = make('button', 'Join room', invite ? 'gold' : '');
  const error = scratch('');
  error.setAttribute('role', 'alert');
  error.hidden = true;
  join.onclick = () => {
    const id = cleanCode(code.value);
    if (!validCode(id)) {
      error.hidden = false;
      error.textContent = 'Enter the 12 characters from your host.';
      return;
    }
    online(route, nick.value, id);
  };
  const shared = action('Pass & play', () => localPlayers(route), !invite);
  const host = action('Host online', () => online(route, nick.value));
  const options = action('Change course', () => library(selected?.id));
  modal(
    'Multiplayer',
    scratch('Stroke play · 2–4 golfers · ' + describe(route)),
    ...(!invite ? [shared, options] : []),
    nick,
    ...(!invite ? [host] : []),
    code,
    join,
    error,
    scratch(
      'Online rooms share nicknames and shot inputs with the group. Keep the tab open. Friends can join until you tee off.',
    ),
    action('Back'),
  );
}
function localPlayers(route) {
  const inputs = Array.from({ length: 4 }, (_, i) => input('Player ' + (i + 1), 'Player ' + (i + 1)));
  const count = make('select', '');
  count.setAttribute('aria-label', 'Number of players');
  count.append(...[2, 3, 4].map((i) => option(i + ' players', i)));
  count.onchange = () => inputs.forEach((el, i) => (el.hidden = i >= +count.value));
  count.onchange();
  modal(
    'Pass & play',
    scratch(describe(route) + ' · Take turns after each stroke.'),
    count,
    ...inputs,
    action(
      'Tee off',
      () =>
        startMatch(
          inputs.slice(0, +count.value).map((el, i) => ({ name: playerName(el.value, i), id: String(i) })),
          route,
        ),
      true,
    ),
    action('Back', () => multiplayer(route)),
  );
}
function online(route, name, code) {
  const lobby = scratch('Connecting…'),
    status = scratch('');
  const startButton = make('button', 'Tee off', 'gold');
  startButton.disabled = true;
  const active = (room = new Room({
    route,
    code,
    name,
    catalog,
    waiting: (r) => {
      if (r !== room || r.started) return;
      status.textContent = r.hostId
        ? describe(r.route) + ' · ' + r.players.length + '/4 golfers'
        : 'Waiting for host…';
      lobby.textContent = r.players
        .map((p, i) => p.name + (i === 0 ? ' (host)' : '') + (p.id === r.me ? ' · you' : ''))
        .join('  /  ');
      startButton.disabled = !r.connected || r.players.length < 2;
    },
    begin: (r) => {
      if (r === room) startMatch(r.players, r.route);
    },
    update: () => {
      if (room === active) pump();
    },
    canPlay: (by, seq) =>
      room === active &&
      !!group &&
      !group.finished &&
      group.seq === seq &&
      group.players[group.turn].id === by,
    fail: (msg) => {
      if (room === active && !group?.finished) {
        home();
        notify(msg);
      }
    },
  }));
  const copy = make('button', 'Copy invite link');
  copy.onclick = async () => {
    const url = new URL(location.pathname, location.origin);
    url.hash = 'room=' + room.code;
    try {
      await navigator.clipboard.writeText(url.href);
      copy.textContent = 'Link copied';
    } catch {
      copy.textContent = 'Share the code above';
    }
  };
  startButton.onclick = () => {
    if (!active.start()) notify('Wait for another golfer to join.');
  };
  const label = make('strong', active.code.match(/.{4}/g).join(' '), 'roomCode');
  modal(
    'Online room',
    label,
    status,
    lobby,
    copy,
    ...(code ? [scratch('Waiting for the host to start.')] : [startButton]),
    action('Leave room', home),
  );
  active.open();
}
$('multi').onclick = () => multiplayer();
$('vsCourse').onclick = () =>
  multiplayer(Array.from({ length: +$('length').value }, (_, j) => [selected.id, +$('first').value + j]));
function startMatch(players, route) {
  trackingRound=usedCamera=false;
  group = newMatch(players, route);
  calibrations.clear();
  $('dialog').close();
  nextPlayer(true);
}
function nextPlayer(fresh, feedback = '') {
  const i = group.turn;
  const r = {
    title: titleOf(group.route),
    route: group.route,
    local: true,
    multi: true,
    card: group.cards[i],
    state: group.states[i] || null,
  };
  if (fresh) {
    preparing = true;
    modal('Heading to the tee', scratch(describe(group.route)), action('Leave match', home));
    enterHole(r);
    return;
  }
  round = r;
  s = r.state || start(h);
  overview = false;
  reset();
  set('feedback', feedback);
  pump();
}
function pump() {
  if (
    !room ||
    !group ||
    group.finished ||
    preparing ||
    scene !== 'game' ||
    !['ready', 'waiting'].includes(mode)
  )
    return;
  const move = room.log[group.seq];
  if (!move) return;
  if ($('dialog').open) $('dialog').close();
  takeTurn(move);
}
function takeTurn(move) {
  const r = play(group, h, move);
  if (!r) {
    home();
    notify('The group got out of sync. Start a new room.');
    return;
  }
  ({ k, angle, power, offset, style } = move);
  $('club').value = k;
  $('shape').value = style;
  $('fill').style.width = power * 100 + '%';
  if (overview) overview = false;
  layout();
  animateShot(r);
}
function landMatch(r) {
  const player = group.players.findIndex((_, i) => group.cards[i] === round.card);
  const name = group.players[player].name;
  const msg =
    name +
    ' · ' +
    (r.holed
      ? label(r.state.strokes, h.par)
      : r.state.done
        ? 'Stroke limit'
        : r.drop
          ? 'Penalty +1'
          : Math.round(r.travel) + ' yd · ' + r.lie);
  if (r.holed) tone(940, 0.24);
  else tone(r.drop ? 115 : 330, 0.12);
  if (group.finished) {
    send({bba:'stats',action:'finish'});
    mode = 'complete';
    // Leave the final input available for peers finishing the previous animation.
    const old = room;
    room = null;
    if (old) setTimeout(() => old.close(false), 15000);
    groupCard(true);
    return;
  }
  const next = group.route[group.index];
  nextPlayer(next[0] !== h.id || next[1] !== h.i, msg);
}
function groupCard(final = false) {
  const { players, cards, index, states, route } = group;
  const table = make('table', '', 'matchTable');
  const row = (tag, cells) => {
    const tr = make('tr', '');
    for (const cell of cells) tr.append(make(tag, cell));
    table.append(tr);
  };
  row('th', ['Hole', ...players.map((p, i) => 'P' + (i + 1))]);
  for (let j = 0; j < Math.min(index + 1, route.length); j++)
    row('td', [route[j][1] + 1, ...cards.map((c, i) => c[j]?.strokes ?? (states[i]?.strokes || 0) + '*')]);
  row('th', ['Score', ...cards.map((c) => signed(toPar(c)))]);
  const names = scratch(players.map((p, i) => 'P' + (i + 1) + ' · ' + p.name).join('  /  '));
  const winning = final ? winners(group) : [];
  const heading = final
    ? winning.length > 1
      ? 'Tie · ' + winning.map((p) => p.name).join(' & ')
      : winning[0].name + ' wins!'
    : 'Scorecard';
  modal(
    heading,
    names,
    table,
    scratch(final ? 'Final scores to par' : '* Current hole · score includes completed holes'),
    ...(final
      ? [
          action('Clubhouse', home, true),
          action('Another match', () => {
            home();
            multiplayer(route);
          }),
        ]
      : [action('Return to play', null, true)]),
  );
}

function begin(r) {
  trackingRound=usedCamera=false;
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
    if (r.multi && room && !c.terrain && !id.startsWith('COMM-')) {
      cache.delete(id);
      throw Error('Course terrain is needed to keep online shots in sync.');
    }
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
    if (r.multi) {
      preparing = false;
      pump();
    }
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
  style = 'normal';
  targetDistance = null;
  ({ k, angle } = hint(h, s));
  mode = 'ready';
  set('feedback', '');
  ready();
}
function ready() {
  if (group) h.seat = group.turn;
  if (cam.armed()) cam.disarm('Aim changed · arm again');
  setTurn();
  cancelAnimationFrame(raf);
  set('map', overview ? 'Tee view' : 'Map');
  $('map').setAttribute('aria-pressed', overview);
  const remaining = dist(s.ball, h.pin);
  set('hole', h.name);
  $('hole').append(make('small', 'Hole ' + (h.i + 1) + ' · Par ' + h.par + ' · Shot ' + (s.strokes + 1)));
  set('score', round.card.length + 1 + '/' + round.route.length + ' · ' + signed(toPar(round.card)));
  set('distance', remaining < 15 ? Math.round(remaining * 3) + ' ft' : Math.round(remaining) + ' yd');
  const delta = Math.round(remainingRise(h, s));
  set('lie', s.lie + (delta ? ' · ' + (delta > 0 ? '↑' : '↓') + Math.abs(delta) + ' ft' : ''));
  if (k === 8) style = 'normal';
  $('shape').value = style;
  $('club').replaceChildren(
    ...clubs.map(([name], i) => {
      const n = plan(h, s, i, style).max;
      return option(name + ' · ' + (i === 8 ? Math.round(n * 3) + ' ft' : Math.round(n) + ' yd'), i);
    }),
  );
  $('club').value = k;
  set('hit', k === 8 ? 'Putt' : 'Swing');
  set('instructions', 'Target · ' + Math.round(shotPlan().goal * 100) + '%');
  $('target').style.left = shotPlan().goal * 100 + '%';
  $('cursor').style.left = $('fill').style.width = '0%';
  $('hit').disabled = !isMine();
  if (!isMine()) {
    set('hit', 'Wait');
    set('instructions', 'Watching');
  }
  lock(false);
  pose = 0;
  flight = null;
  layout();
}
function lock(value) {
  const waiting = mode === 'waiting';
  $('scout').disabled = mode !== 'scout' && (value || !isMine());
  value = value || !isMine();
  for (const b of all('.aim button, #club, #map, #camera, #perspective')) b.disabled = value;
  $('shape').disabled = value || k === 8;
  $('score').disabled = mode === 'flight' || waiting;
  $('pause').disabled = mode === 'flight';
}
let scoutTime = 0;
function endScout() {
  cancelAnimationFrame(raf);
  mode = 'ready';
  set('scout', 'Flyover');
  $('tools').classList.remove('scouting');
  ready();
}
$('scout').onclick = () => {
  if (mode === 'scout') {
    endScout();
    return;
  }
  if (!canHit() || !in3D()) return;
  cam.stop();
  mode = 'scout';
  lock(true);
  $('hit').disabled = true;
  $('tools').classList.add('scouting');
  set('scout', 'Back to ball');
  set('feedback', '');
  set('instructions', 'Hole flyover');
  const begin = performance.now(),
    duration = clamp(h.length * 15, 4200, 8800);
  const fly = (t) => {
    if (mode !== 'scout') return;
    if (t - begin > duration + 800) {
      endScout();
      return;
    }
    scoutTime = motion.matches ? 0.55 : clamp((t - begin) / duration, 0, 1);
    draw();
    if (!motion.matches) raf = requestAnimationFrame(fly);
  };
  fly(begin);
};
function draw() {
  if (mode === 'scout' && in3D()) {
    three.scout(view.ctx, h, scoutTime);
    return;
  }
  if (in3D()) three.render(view.ctx, h, s, k, angle, flight, pose, style, motion.matches, shotPlan().goal);
  else view.render(h, s, k, angle, flight, pose, style, shotPlan().goal);
}
function layout() {
  if (scene !== 'game' || !h || s?.done || !$('links').clientHeight) return;
  const base = overview ? Math.atan2(h.pin[1] - h.tee[1], h.pin[0] - h.tee[0]) : angle;
  $('fairway3d').hidden = !in3D();
  $('scout').hidden = !in3D();
  $('perspective').hidden = overview;
  set('perspective', in3D() ? 'Classic' : '3D');
  if (in3D()) {
    const canvas = $('links');
    canvas.height = canvas.clientWidth < 620 ? 600 : 540;
    canvas.width = Math.max(1, Math.round((canvas.height * canvas.clientWidth) / canvas.clientHeight));
    try {
      three.layout(h, s, base);
    } catch (e) {
      console.warn(e);
      loseView();
      return;
    }
  } else {
    view.layout(h, s, base, overview);
    enableView();
  }
  if (!document.body.classList.contains('demo') && !s.done) {
    const result = shot(h, s, k, angle, shotPlan().goal, 0, style);
    const carry = dist(s.ball, result.land);
    const slope = k === 8 ? greenRead(h, s) : null;
    const read =
      slope && Math.abs(slope.breakYards) > 0.12
        ? (slope.breakYards < 0 ? ' ↷ R ' : ' ↶ L ') + Math.round(Math.abs(slope.breakYards) * 36) + ' in'
        : ' · straight';
    set(
      'caddie',
      k === 8
        ? result.drop
          ? 'Penalty · ' + result.lie
          : Math.round(result.travel * 3) + ' ft' + read
        : Math.round(carry) + ' yd carry · ' + (result.drop ? '⚠ ' : '') + result.lie,
    );
    $('caddie').classList.toggle('warn', result.drop);
  }
  $('wind').querySelector('b').style.transform = 'rotate(' + (base - h.wind.angle - Math.PI / 2) + 'rad)';
  const pace = k === 8 ? greenRead(h, s).pace : 1;
  $('wind').querySelector('span').textContent =
    k === 8 ? (pace > 1.025 ? 'Downhill' : pace < 0.975 ? 'Uphill' : 'Putting') : h.wind.speed + ' mph';
  $('wind').querySelector('b').hidden = k === 8;
  draw();
}
new ResizeObserver(layout).observe($('links'));
function adjust(dir) {
  if (cam.armed()) cam.disarm('Aim changed · arm again');
  if (mode !== 'ready') return;
  const step = dir * (k === 8 ? 0.013 : 0.033);
  angle = norm(angle + step);
  set('feedback', '');
  layout();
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
  targetDistance = null;
  k = +$('club').value;
  ready();
};
$('links').onpointerdown = (e) => {
  if (!canHit() || e.button !== 0) return;
  const aim = (in3D() ? three : view).aim(e.clientX, e.clientY);
  if (aim.yards < 0.4) return;
  if (cam.armed()) cam.disarm('Aim changed · arm again');
  angle = norm(aim.angle);
  if (overview) {
    targetDistance = aim.yards;
    if (dist(move(s.ball, aim.yards, angle), h.pin) < Math.max(3, h.length * 0.016)) {
      targetDistance = null;
      angle = k === 8 ? hint(h, s).angle : Math.atan2(h.pin[1] - s.ball[1], h.pin[0] - s.ball[0]);
    }
    ready();
    return;
  }
  set('feedback', '');
  layout();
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
      'Power ' + Math.round(value * 100) + '% / ' + Math.round(shotPlan().goal * 100) + '%',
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
  if (scene !== 'game' || $('dialog').open || !isMine() || !['ready', 'power', 'aim'].includes(mode)) return;
  if (cam.active()) cam.stop();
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
    const goal = shotPlan().goal;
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
let trackingRound=false, usedCamera=false;
function strike(camera=false) {
  if(!trackingRound) {
    trackingRound=true;
    send({bba:'stats',action:'start',mode:room?'online':group?'local':'solo'});
  }
  if(camera===true&&!usedCamera) {
    usedCamera=true;
    send({bba:'stats',action:'camera'});
  }
  if (Math.abs(offset) < 0.082) offset = 0;
  if (group) {
    cam.stop();
    const move = { seq: group.seq, by: group.players[group.turn].id, k, angle, power, offset, style };
    if (room) {
      mode = 'waiting';
      lock(true);
      $('hit').disabled = true;
      set('hit', 'Sync…');
      if (!room.submit(move)) {
        reset();
        notify('Waiting for the room. Please try again.');
      }
    } else takeTurn(move);
    return;
  }
  animateShot(shot(h, s, k, angle, power, offset, style));
}
function animateShot(r) {
  mode = 'flight';
  lock(true);
  $('hit').disabled = true;
  set('hit', '•••');
  const start = performance.now(),
    delay = motion.matches ? 0 : 390;
  const duration = motion.matches ? 170 : clamp(540 + Math.sqrt(r.travel) * 116, 650, 2540);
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
  if (group) {
    landMatch(r);
    return;
  }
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
  send({bba:'stats',action:'hole',strokes:s.strokes});
  if(end)send({bba:'stats',action:'finish'});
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
  if (group) return groupCard();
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
  if (mode === 'flight' || mode === 'complete' || preparing) return;
  if (mode === 'scout') endScout();
  if (mode === 'waiting') {
    modal(
      'Syncing shot',
      scratch('Waiting for a reply from the host.'),
      action('Wait', null, true),
      action('Leave match', home),
    );
    return;
  }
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
    action(
      group
        ? room
          ? 'Leave & end match'
          : 'End match'
        : round.design
          ? 'Back to designer'
          : round.local
            ? 'Leave practice'
            : 'Save & exit',
      () => {
        persist();
        if (round.design) designer();
        else home();
      },
    ),
  );
}
$('pause').onclick = pause;
$('score').onclick = () => {
  if (mode === 'scout') endScout();
  if (mode !== 'ready') {
    mode = 'ready';
    ready();
  }
  card('Scorecard');
};
$('dialog').oncancel = (e) => {
  if ((mode === 'complete' && scene === 'game') || preparing) e.preventDefault();
  else if (room && !room.started) home();
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'scout') endScout();
  if (document.hidden && scene === 'game' && ['power', 'aim'].includes(mode)) pause();
});
document.addEventListener('keydown', (e) => {
  if ($('dialog').open || e.target.tagName === 'INPUT' || document.body.classList.contains('demo')) return;
  if (e.key === 'Escape') {
    if (mode === 'scout') {
      endScout();
      return;
    }
    if (scene === 'game') pause();
    else if (scene === 'library' || scene === 'designer') home();
    return;
  }
  if (scene !== 'game' || preparing) return;
  if (mode === 'scout' && e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) endScout();
    return;
  }
  if (e.code === 'Space' && !['arm', 'camOff'].includes(e.target.id)) {
    e.preventDefault();
    if (!e.repeat) hit();
    return;
  }
  if (!canHit() || e.target.tagName === 'SELECT') return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    adjust(e.key === 'ArrowLeft' ? 1 : -1);
  }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    targetDistance = null;
    k = clamp(k + (e.key === 'ArrowUp' ? -1 : 1), 0, 8);
    ready();
  }
  if (e.key.toLowerCase() === 'm' && !e.repeat) $('map').click();
});
window.addEventListener('pagehide', () => room?.close());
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
  const drive = shot(h, s, k, angle, shotPlan().goal);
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
  if(window.parent!==window){await enterHole({title:'Gift practice',route:TOUR,local:true,card:[],state:null});return}
  const code = cleanCode(new URLSearchParams(location.hash.slice(1)).get('room'));
  if (validCode(code)) multiplayer(TOUR, code);
  else if (id && catalog.has(id)) library(id);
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

const host='https://live.bigbangarcade.com';
window.addEventListener('message',({source,origin,data})=>{
 if(origin!==host||source!==parent||data?.source!=='gift-lab')return;
 let result='Wait for a solo practice shot';
 if(canHit()&&!group&&!room&&round.local&&!round.ranked){
  if(data.action==='Reset aim'){reset();result='Suggested aim restored'}
  if(data.action==='Left'||data.action==='Right'){
   angle=norm(angle+(data.action==='Left'?-1:1)*Math.PI/36);ready();result=data.action+' 5°';
  }
 }
 parent.postMessage({type:'effect',result},host)
});
window.golfReady.then(()=>{if($('count').textContent!=='Courses unavailable')parent.postMessage({type:'lab-ready'},host)});
