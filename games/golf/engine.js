// Game coordinates are in yards. Angles in radians, rise in feet.
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const bearing = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
export const move = (a, r, t) => [a[0] + r * Math.cos(t), a[1] + r * Math.sin(t)];
export const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const norm = (t) => Math.atan2(Math.sin(t), Math.cos(t));
export const clubs = [
  ['Driver', 270],
  ['3 Wood', 227],
  ['4 Iron', 194],
  ['6 Iron', 167],
  ['8 Iron', 140],
  ['PW', 109],
  ['SW', 75],
  ['Chip', 38],
  ['Putter', 24],
];
export const TOUR = [
  ['DR097', 0],
  ['ELM', 2],
  ['ELLIS', 4],
  ['GARDNER', 7],
  ['TWIN-PINES', 17],
];
export function hash(text) {
  let n = 2166136261;
  for (const ch of text) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  return n >>> 0;
}
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function daily(list, day) {
  const rand = random(hash(day)),
    bag = [...list].sort((a, b) => (a.id < b.id ? -1 : 1));
  return Array.from({ length: 3 }, () => {
    const [c] = bag.splice(Math.floor(rand() * bag.length), 1);
    return [c.id, Math.floor(rand() * c.holes)];
  });
}
export function readCourse(raw) {
  const require = (ok, msg) => {
    if (!ok) throw new Error(msg);
  };
  const title = (v) => typeof v === 'string' && v.trim() && v.length <= 140;
  require(raw?.version === 1 && title(raw.name), 'Use a version 1 course with a name.');
  require(Array.isArray(raw.holes) &&
    raw.holes.length >= 1 &&
    raw.holes.length <= 36, 'Include 1 to 36 holes.');
  let vertices = 0;
  function path(p, min, max) {
    require(Array.isArray(p) &&
      p.length >= min &&
      p.length <= max &&
      (vertices += p.length) <= 45000 &&
      p.every(
        (a) =>
          Array.isArray(a) && a.length === 2 && a.every((x) => Number.isFinite(x) && Math.abs(x) <= 50000),
      ), 'Check the point arrays. Use local x, y coordinates in yards.');
    return p;
  }
  const c = {
    name: raw.name,
    place: title(raw.place) ? raw.place : 'Local course',
    architect: title(raw.architect) ? raw.architect : 'Community',
  };
  c.holes = raw.holes.map((h, i) => {
    const line = path(h?.line, 2, 64);
    const len = line.slice(1).reduce((s, v, j) => s + dist(v, line[j]), 0);
    require(dist(line[0], line.at(-1)) >= 10 &&
      len <= 1600 &&
      Number.isInteger(h.par) &&
      h.par >= 2 &&
      h.par <= 7 &&
      (h.rise === undefined ||
        (Number.isFinite(h.rise) && Math.abs(h.rise) <= 600)), 'Check par, length and elevation on hole ' +
      (i + 1) +
      '.');
    return { line, par: h.par, rise: h.rise ?? 0 };
  });
  for (const k of ['fairway', 'water', 'bunker', 'green']) {
    const polys = raw[k] ?? [];
    require(Array.isArray(polys) && polys.length <= 2000, 'Check ' + k + ' polygons.');
    c[k] = polys.map((p) => path(p, 3, 2048));
  }
  return c;
}
export function inside(p, poly) {
  const [x, y] = p;
  let yes = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i],
      [c, d] = poly[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) yes = !yes;
  }
  return yes;
}
export function offLine(p, line) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1],
      dx = line[i][0] - x,
      dy = line[i][1] - y;
    const u = clamp(((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    best = Math.min(best, Math.hypot(p[0] - x - u * dx, p[1] - y - u * dy));
  }
  return best;
}
export function buildHole(c, i, id = 'local', seed = 'open') {
  const info = c.holes[i],
    { line } = info,
    tee = line[0],
    pin = line.at(-1);
  const length = line.slice(1).reduce((s, q, j) => s + dist(line[j], q), 0);
  const x = line.map((p) => p[0]),
    y = line.map((p) => p[1]);
  const left = Math.min(...x) - 130,
    right = Math.max(...x) + 130,
    bottom = Math.min(...y) - 130,
    top = Math.max(...y) + 130;
  const near = (poly) =>
    !(
      poly.every((p) => p[0] < left) ||
      poly.every((p) => p[0] > right) ||
      poly.every((p) => p[1] < bottom) ||
      poly.every((p) => p[1] > top)
    );
  const ground = {};
  for (const k of ['fairway', 'green', 'bunker', 'water']) ground[k] = c[k].filter(near);
  const fallback = !ground.fairway.some((poly) => poly.some((p) => offLine(p, line) < 30));
  const rnd = random(hash(id + '-' + i + '-' + seed));
  return {
    ...info,
    tee,
    pin,
    length,
    ground,
    fallback,
    id,
    i,
    name: c.name,
    wind: { speed: Math.floor(rnd() * 11), angle: rnd() * Math.PI * 2 },
  };
}
export function lieAt(h, p) {
  if (dist(p, h.pin) < 8) return 'Green';
  if (offLine(p, h.line) > 105) return 'Out';
  for (const [k, label] of [
    ['water', 'Water'],
    ['bunker', 'Sand'],
    ['green', 'Green'],
    ['fairway', 'Fairway'],
  ])
    if (h.ground[k].some((poly) => inside(p, poly))) return label;
  if (h.fallback && offLine(p, h.line) < 19) return 'Fairway';
  return 'Rough';
}
export function start(h) {
  return { ball: h.tee, lie: 'Tee', strokes: 0, done: false };
}
export function capacity(h, s, k) {
  const yards = clubs[k][1];
  if (k === 8) return Math.max(3, Math.min(yards, dist(s.ball, h.pin) * 1.38));
  const penalty = s.lie === 'Sand' ? (k >= 6 ? 0.88 : 0.6) : s.lie === 'Rough' ? 0.87 : 1;
  return clamp(1 - (h.rise / 3 / h.length) * 0.85, 0.76, 1.24) * penalty * yards;
}
// Use the next bend on long doglegs, direct aim for approaches.
export function setup(h, s) {
  const d = dist(s.ball, h.pin);
  let k = d < 21 ? 8 : 0;
  if (k !== 8)
    for (let i = 7; i >= 0; i--)
      if (capacity(h, s, i) >= d * 0.997) {
        k = i;
        break;
      }
  let target = h.pin;
  if (d > capacity(h, s, k) * 1.08) {
    target = h.line.slice(1).find((p) => dist(p, h.pin) < d - 50 && dist(p, s.ball) > 80) || h.pin;
  }
  return { k, angle: bearing(s.ball, target) };
}
export function plan(h, s, k) {
  const max = capacity(h, s, k);
  return { max, goal: Math.min(1, dist(s.ball, h.pin) / max) };
}
export function shot(h, s, k, angle, power, error = 0) {
  if (s.done) throw new Error('Hole is complete.');
  const putt = k === 8,
    distance = capacity(h, s, k) * clamp(power, 0.035, 1);
  const bend = clamp(error, -1, 1) * (putt ? 0.12 : 0.23);
  const a = angle + bend,
    wind = putt ? 0 : h.wind.speed * (distance / 245) ** 1.42 * 1.32;
  const forward = wind * Math.cos(h.wind.angle - a),
    across = wind * Math.sin(h.wind.angle - a);
  const aim = move(s.ball, distance + forward, a);
  let end = move(aim, across, a + Math.PI / 2);
  const land = mix(s.ball, end, putt ? 0 : k > 4 ? 0.97 : 0.917);
  const landLie = lieAt(h, land);
  if (!putt && ['Sand', 'Rough', 'Water'].includes(landLie))
    end = mix(land, end, landLie === 'Rough' ? 0.5 : 0);
  const d = dist(s.ball, h.pin),
    travel = dist(s.ball, end);
  // A putt can cross the cup but lip out at high speed.
  const cups = putt && travel <= d + Math.max(1.25, d * 0.18) && offLine(h.pin, [s.ball, end]) <= 0.39;
  const holed = cups || dist(end, h.pin) < (putt ? 0.47 : 0.85);
  if (holed) end = h.pin;
  const lie = lieAt(h, end),
    drop = lie === 'Water' || lie === 'Out';
  const strokes = Math.min(h.par + 5, s.strokes + (drop ? 2 : 1));
  const done = holed || strokes >= h.par + 5;
  const state = { ball: drop ? s.ball : end, lie: drop ? s.lie : lie, strokes, done };
  return {
    state,
    from: s.ball,
    end,
    land,
    putt,
    drop,
    holed,
    lie,
    travel: dist(s.ball, end),
    height: putt ? 0 : Math.max(3, Math.min(36, distance * (k >= 5 ? 0.24 : 0.15))),
  };
}
export function frameAt(r, t) {
  const flight = r.putt ? 0 : 0.76;
  if (t < flight) {
    const x = t / flight;
    return { p: mix(r.from, r.land, x), z: r.height * 4 * x * (1 - x) };
  }
  const u = (t - flight) / (1 - flight),
    k = 1 - (1 - u) ** 2;
  return {
    p: mix(r.land, r.end, k),
    z: r.putt || r.drop ? 0 : Math.abs(Math.sin(u * 6.28)) * r.height * 0.075 * (1 - u),
  };
}
export const label = (strokes, par) =>
  strokes === 1
    ? 'Hole in one!'
    : { '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' }[
        strokes - par
      ] || (strokes > par ? '+' : '') + (strokes - par) + ' to par';
export const points = (scores) =>
  Math.max(0, Math.round(1000 - (100 * scores.reduce((v, s) => v + s.strokes - s.par, 0)) / scores.length));
