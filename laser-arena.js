// The room builder, walking, tag tests and route planner share these dimensions.
export const bounds = { x0: -5480, x1: -1500, z0: -3150, z1: -1350 };
export const teams = [
  { name: 'VOLT', color: '#39ecff', icon: '◆', rgb: [0.18, 0.92, 1] },
  { name: 'PULSE', color: '#ff509a', icon: '▲', rgb: [1, 0.25, 0.57] },
];
export const centerX = (bounds.x0 + bounds.x1) / 2;
const half = [
  [-2210, -2890, -2140, -2530, 325],
  [-2210, -1970, -2140, -1610, 325],
  [-2740, -2580, -2410, -2510, 185],
  [-2740, -1990, -2410, -1920, 185],
  [-2990, -3040, -2910, -2720, 260],
  [-2990, -1780, -2910, -1460, 260],
  [-3180, -2410, -3090, -2090, 334],
  [-3600, -2800, -3380, -2730, 215],
  [-3600, -1770, -3380, -1700, 215],
];
const mirror = ([x, z, X, Z, h]) => [2 * centerX - X, z, 2 * centerX - x, Z, h];
export const barriers = [...half, ...half.slice(0, 7).map(mirror), [-1810, -2580, -1590, -2520, 116]];
export const pads = [
  { x: -3490, z: -2250, kind: 'double', label: '2×', color: '#ffce43' },
  { x: -2560, z: -2250, kind: 'rush', label: 'RUSH', color: '#57ffae' },
  { x: -4420, z: -2250, kind: 'rush', label: 'RUSH', color: '#57ffae' },
  { x: -3490, z: -2950, kind: 'shield', label: 'GUARD', color: '#ad91ff' },
  { x: -3490, z: -1540, kind: 'shield', label: 'GUARD', color: '#ad91ff' },
];
export const targets = [
  [-2129, 235, -2710],
  [-2129, 235, -1780],
  [-2580, 275, -3130],
  [-2580, 245, -1370],
  [-3076, 240, -2250],
  [-2785, 185, -2040],
  [-2770, 205, -2480],
  [-3490, 330, -3130],
  [-3490, 330, -1370],
  [-3904, 240, -2250],
  [-4400, 275, -3130],
  [-4400, 245, -1370],
  [-4850, 235, -2710],
  [-4850, 235, -1780],
  [-5460, 245, -2250],
];
export const spawns = [
  [
    [-1850, -2250],
    [-1840, -2940],
    [-1840, -1560],
  ],
  [
    [-5130, -2250],
    [-5140, -2940],
    [-5140, -1560],
  ],
];
export const seconds = 75;
export const winScore = 18;
export const speed = 430;
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const inside = (x, z) =>
  x >= bounds.x0 + 110 && x <= bounds.x1 - 110 && z >= bounds.z0 + 110 && z <= bounds.z1 - 110;
export const free = (x, z, r = 30) =>
  inside(x, z) && !barriers.some(([a, b, c, d]) => x > a - r && x < c + r && z > b - r && z < d + r);

// Axis-aligned intersection in arena space. Include the light strip on top.
export function wallDistance(o, d, limit = 5000, padding = 0) {
  let best = limit;
  for (const [x, z, X, Z, h] of barriers) {
    const lo = [x - padding, 0, z - padding],
      hi = [X + padding, h + 6, Z + padding];
    let a = 0,
      b = best;
    for (let j = 0; j < 3; j++) {
      const t = (lo[j] - o[j]) / (d[j] || 1e-9),
        u = (hi[j] - o[j]) / (d[j] || 1e-9);
      a = Math.max(a, Math.min(t, u));
      b = Math.min(b, Math.max(t, u));
      if (a > b) break;
    }
    if (a <= b) best = a;
  }
  return best;
}
export function visible(a, b, eye = 260, y = 155, padding = 0) {
  const v = [b.x - a.x, y - eye, b.z - a.z];
  return wallDistance([a.x, eye, a.z], v, 1, padding) >= 1;
}
export function aim(a, b) {
  const v = [b.x - a.x, (b.y ?? 155) - 260, b.z - a.z],
    d = Math.hypot(...v) || 1;
  return v.map((n) => n / d);
}
export function viewRay(yaw, pitch, dx = 0, dy = 0) {
  const up = dy * Math.cos(pitch) + Math.sin(pitch),
    forward = Math.cos(pitch) - dy * Math.sin(pitch);
  const l = Math.hypot(dx, up, forward);
  return [
    (dx * Math.cos(yaw) + forward * Math.sin(yaw)) / l,
    up / l,
    (dx * Math.sin(yaw) - forward * Math.cos(yaw)) / l,
  ];
}
// A queue of corners around the panels allows bots to use all three lanes.
const clear = (a, b) => visible(a, b, 35, 35, 31);
let graph;
function buildGraph() {
  const nodes = [];
  for (const [x, z, X, Z] of barriers)
    for (const u of [x - 54, X + 54])
      for (const v of [z - 54, Z + 54]) {
        if (free(u, v, 36)) nodes.push({ x: u, z: v, edges: [] });
      }
  for (let i = 0; i < nodes.length; i++)
    for (let j = 0; j < i; j++) {
      if (!clear(nodes[i], nodes[j])) continue;
      const d = distance(nodes[i], nodes[j]);
      nodes[i].edges.push([j, d]);
      nodes[j].edges.push([i, d]);
    }
  return nodes;
}
export function route(a, b) {
  if (clear(a, b)) return [b];
  const nodes = (graph ??= buildGraph());
  const costs = nodes.map((p) => (clear(a, p) ? distance(a, p) : Infinity));
  const prev = nodes.map(() => -1),
    used = new Set();
  let end = -1,
    price = Infinity;
  while (used.size < nodes.length) {
    let i = -1,
      best = price;
    for (let k = 0; k < nodes.length; k++)
      if (!used.has(k) && costs[k] < best) {
        best = costs[k];
        i = k;
      }
    if (i < 0) break;
    used.add(i);
    const p = nodes[i],
      value = best + distance(p, b);
    if (value < price && clear(p, b)) {
      price = value;
      end = i;
    }
    for (const [k, d] of p.edges)
      if (costs[k] > best + d) {
        costs[k] = best + d;
        prev[k] = i;
      }
  }
  if (end < 0) return [];
  const result = [b];
  for (let j = end; j !== -1; j = prev[j]) result.unshift({ x: nodes[j].x, z: nodes[j].z });
  return result;
}

export function player(id, name, team, slot, bot = false) {
  const [x, z] = spawns[team][slot];
  return {
    id,
    name,
    team,
    slot,
    x,
    z,
    bot,
    points: 0,
    tags: 0,
    streak: 0,
    best: 0,
    down: 0,
    guard: 0,
    rush: 0,
    double: 0,
    cool: 0,
    life: 0,
  };
}
export function createMatch(roster, random = Math.random) {
  const players = [];
  for (let team = 0; team < 2; team++) {
    const squad = roster.filter((p) => p.team === team);
    for (let i = 0; i < 3; i++) {
      const human = squad[i],
        n = team * 3 + i;
      players.push(
        player(
          human?.id ?? 'bot' + n,
          human?.name ?? ['RIO', 'JET', 'BEA', 'ECHO', 'ACE', 'LUX'][n],
          team,
          i,
          !human,
        ),
      );
    }
  }
  return {
    players,
    random,
    score: [0, 0],
    time: seconds,
    countdown: 3,
    pads: pads.map(() => 0),
    events: [],
    event: 0,
    done: false,
  };
}
function notify(m, type, props) {
  m.events.push({ seq: ++m.event, type, ...props });
  if (m.events.length > 10) m.events.shift();
}
export function awardPads(m) {
  for (const p of m.players) {
    if (p.down) continue;
    pads.forEach((a, i) => {
      if (m.pads[i] || distance(p, a) > 98) return;
      m.pads[i] = 14;
      p[a.kind === 'shield' ? 'guard' : a.kind] = a.kind === 'shield' ? 6 : 8;
      notify(m, 'boost', { from: p.id, pad: i });
    });
  }
}
export function tag(m, p, d) {
  if (
    m.done ||
    m.countdown ||
    !p ||
    p.down ||
    p.cool > 0 ||
    !Array.isArray(d) ||
    d.length !== 3 ||
    !d.every(Number.isFinite) ||
    Math.abs(Math.hypot(...d) - 1) > 0.015
  )
    return false;
  p.cool = p.rush ? 0.17 : 0.36;
  let hit = null;
  const origin = [p.x, 260, p.z];
  let len = wallDistance(origin, d);
  for (const other of m.players) {
    if (p.team === other.team || other.down) continue;
    const vx = other.x - p.x,
      vz = other.z - p.z,
      flat = d[0] ** 2 + d[2] ** 2;
    if (flat < 0.0001) continue;
    const t = (vx * d[0] + vz * d[2]) / flat;
    const y = 260 + t * d[1],
      miss = Math.hypot(vx - d[0] * t, vz - d[2] * t);
    if (t <= 0 || t > len || miss > 78 || y < 10 || y > 279 || !visible(p, other, 260, y)) continue;
    hit = other;
    len = t;
  }
  const props = {
    from: p.id,
    team: p.team,
    x: p.x,
    z: p.z,
    dx: d[0],
    dy: d[1],
    dz: d[2],
    len: Math.min(len, 4500),
  };
  if (!hit) {
    notify(m, 'miss', props);
    return true;
  }
  props.to = hit.id;
  if (hit.guard > 0) {
    notify(m, 'guard', props);
    return true;
  }
  const gain = p.double > 0 ? 2 : 1;
  p.points += gain;
  p.tags++;
  p.best = Math.max(p.best, ++p.streak);
  hit.down = 2.6;
  hit.streak = 0;
  hit.rush = hit.double = 0;
  hit.path = null;
  m.score[p.team] += gain;
  notify(m, 'tag', { ...props, gain });
  if (m.score[p.team] >= winScore) m.done = true;
  return true;
}

function cpu(m, p, dt) {
  const foes = m.players
    .filter((q) => q.team !== p.team && !q.down)
    .sort((a, b) => distance(a, p) - distance(b, p));
  const foe = foes.find((q) => distance(p, q) < 1750 && visible(p, q));
  p.think = (p.think || 0) - dt;
  if (foe) {
    if (p.focus !== foe.id) {
      p.focus = foe.id;
      p.cool = Math.max(p.cool, 0.76 + m.random() * 0.7);
    }
    if (p.cool <= 0) {
      const wobble = () => (m.random() - 0.5) * (210 + distance(p, foe) * 0.22);
      tag(m, p, aim(p, { x: foe.x + wobble(), z: foe.z + wobble(), y: 135 + wobble() * 0.35 }));
      p.cool = (p.rush ? 0.6 : 1.3) + m.random() * 0.75;
    }
  } else p.focus = '';
  if (p.think <= 0 || !p.path?.length) {
    const lane = [-2250, -2950, -1550][p.slot];
    const dest =
      foe && distance(p, foe) < 540
        ? { x: p.x, z: Math.max(-3000, Math.min(-1490, p.z + (m.random() - 0.5) * 550)) }
        : m.time > 69
          ? { x: centerX + (p.team ? 360 : -360), z: lane }
          : foes.length && m.random() < 0.68
            ? foes[0]
            : pads[Math.floor(m.random() * pads.length)];
    p.path = route(p, free(dest.x, dest.z, 35) ? { x: dest.x, z: dest.z } : pads[0]);
    p.think = 1.3 + m.random() * 1.1;
  }
  const point = p.path[0];
  if (!point) return;
  const diff = distance(p, point);
  if (diff < 8) {
    p.path.shift();
    return;
  }
  const step = Math.min(1, (dt * (p.rush ? 315 : 204)) / diff);
  p.x += (point.x - p.x) * step;
  p.z += (point.z - p.z) * step;
}
export function advanceMatch(m, dt) {
  if (m.done || !Number.isFinite(dt) || dt <= 0) return;
  if (m.countdown > 0) {
    m.countdown = Math.max(0, m.countdown - dt);
    return;
  }
  m.time = Math.max(0, m.time - dt);
  if (m.time <= 0) {
    m.done = true;
    return;
  }
  m.pads = m.pads.map((t) => Math.max(0, t - dt));
  for (const p of m.players) {
    for (const k of ['guard', 'double', 'rush', 'cool']) p[k] = Math.max(0, p[k] - dt);
    if (p.down > 0) {
      p.down = Math.max(0, p.down - dt);
      if (!p.down) {
        [p.x, p.z] = spawns[p.team][p.slot];
        p.guard = 2;
        p.cool = 0.3;
        p.life++;
      }
    } else if (p.bot) cpu(m, p, dt);
    if (m.done) return;
  }
  awardPads(m);
}
