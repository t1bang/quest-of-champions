// The same 120 Hz simulation is used to preview a shot and to referee it on the edge.
import { pool, eightBall, bowling, roller, placeCue, step, launch } from '../physics/simulation.js?v=party-1';
export const modes = {
  nine: {
    title: '9-Ball',
    game: 'pool',
    sizes: [2, 4],
    tip: 'Hit the lowest ball first. Sink the nine legally to win.',
  },
  eight: {
    title: '8-Ball',
    game: 'pool',
    sizes: [2, 4],
    tip: 'First legal pot picks your group. Clear it before sinking the eight.',
  },
  lanes: {
    title: 'Bowling',
    game: 'bowling',
    sizes: [2, 3, 4],
    tip: 'Three frames each. A small hook toward the head pin helps.',
  },
  teams: {
    title: 'Team Bowl',
    game: 'bowling',
    sizes: [4],
    tip: 'Alternating seats are teammates. Both scores count.',
  },
  ice: {
    title: 'Air Hockey',
    game: 'hockey',
    sizes: [2],
    tip: 'Drag your striker on the near half. First to five wins.',
  },
};
export const challenges = {
  pool: 'Pool · 12 shots',
  bowling: 'Bowling · 3 frames',
  roller: 'Big Bang Roll · Spotlight',
  classicRoll: 'Big Bang Roll · Classic',
};
export function check(test, message) {
  if (!test) throw Error(message);
}
const num = (x, min, max) => {
  check(Number.isFinite(x) && x >= min && x <= max, 'Invalid shot');
  return x;
};
export function shoot(m, s) {
  check(m.phase === 'aim' && s, 'Wait for your turn');
  m.aim = num(s.aim, m.kind === 'pool' ? -Math.PI : -1, m.kind === 'pool' ? Math.PI : 1);
  m.power = num(s.power, 0, 1);
  if (m.kind === 'pool') {
    m.english = num(s.english ?? 0, -1, 1);
    if (m.inHand) {
      check(
        placeCue(m, s.x, s.y) && Number.isFinite(s.x) && Number.isFinite(s.y),
        'Move white to an open spot',
      );
      m.inHand = false;
    }
  }
  if (m.kind === 'bowling') {
    m.hook = num(s.hook ?? 0, -1, 1);
    m.offset = num(s.offset ?? 0, -110, 110);
  }
  check(launch(m), 'Invalid shot');
}
function settle(m) {
  for (let n = 0; n < 1200 && m.phase === 'moving'; n++) step(m);
  check(['over', 'aim'].includes(m.phase), 'Shot timed out');
  m.trail = [];
  m.drops = [];
  m.sound = '';
}
export function verifyRun(mode, shots) {
  check(Object.hasOwn(challenges, mode) && Array.isArray(shots) && shots.length <= 12, 'Unknown run');
  const m = mode === 'pool' ? pool() : mode === 'bowling' ? bowling() : roller(mode === 'roller');
  for (const s of shots) {
    shoot(m, s);
    settle(m);
  }
  check(m.phase === 'over', 'Finish your game first');
  return m.score;
}
export function startMatch(mode, seats) {
  check(
    Object.hasOwn(modes, mode) && modes[mode].sizes.includes(seats.length),
    'Choose a supported number of ready players',
  );
  const game = modes[mode].game;
  return {
    id: crypto.randomUUID(),
    mode,
    game,
    seats,
    turn: 0,
    seq: 0,
    over: false,
    boards:
      game === 'pool'
        ? [mode === 'nine' ? pool(true) : eightBall()]
        : game === 'bowling'
          ? seats.map(() => bowling())
          : [],
    rotation: [0, 1],
    goals: [0, 0],
    winners: [],
  };
}
export const board = (g) => g.boards[g.game === 'pool' ? 0 : g.turn];
export function takeTurn(g, index, s) {
  check(!g.over && index === g.turn && g.game !== 'hockey', 'Not your shot');
  const m = board(g),
    frame = m.frames?.length,
    side = index % 2;
  shoot(m, s);
  settle(m);
  g.seq++;
  g.last = { index, shot: s, note: m.note };
  if (g.game === 'pool') {
    if (m.winner) {
      g.over = true;
      g.winners = g.seats.filter((_, i) => i % 2 === m.winner - 1).map((p) => p.id);
    } else {
      if (g.seats.length === 4) g.rotation[side] = (index + 2) % 4;
      g.turn = g.rotation[m.player - 1];
    }
  } else if (g.boards.every((b) => b.phase === 'over')) {
    g.over = true;
    let scores = g.boards.map((b) => b.score);
    if (g.mode === 'teams') scores = scores.map((s, i) => s + scores[(i + 2) % 4]);
    g.winners = g.seats.filter((_, i) => scores[i] === Math.max(...scores)).map((p) => p.id);
  } else if (m.frames.length !== frame || m.phase === 'over') {
    do {
      g.turn = (g.turn + 1) % g.seats.length;
    } while (board(g).phase === 'over');
  }
}
export function tip(g) {
  const m = board(g);
  if (g.game === 'pool') {
    if (m.inHand) return 'Tap open felt to place white. Then lock it and aim.';
    if (!m.eight)
      return (
        'Aim for the ' +
        Math.min(...m.balls.filter((b) => b.id && !b.gone).map((b) => b.id)) +
        ' first. Bank the cue or pot a ball.'
      );
    if (m.solids) {
      const solids = m.player === m.solids;
      return m.balls.some((b) => b.id && !b.gone && b.id !== 8 && b.id < 8 === solids)
        ? (solids ? 'Solids · 1–7' : 'Stripes · 9–15') + ' first'
        : 'Clear to shoot the eight!';
    }
  }
  if (g.game === 'bowling' && m.pins.length < 10) {
    const x = m.pins.reduce((sum, p) => sum + p.x, 0) / m.pins.length;
    return (
      m.pins.length +
      ' left · Try a straight shot ' +
      (Math.abs(x) < 12 ? 'down the middle' : x > 0 ? 'to the right' : 'to the left')
    );
  }
  return modes[g.mode].tip;
}
export function pick(players, last) {
  const n = players.filter((p) => p.ready).length || players.length;
  const keys = Object.keys(modes).filter((k) => (n < 2 ? true : modes[k].sizes.includes(Math.min(4, n))));
  return keys.sort((a, b) => rank(b) - rank(a))[0];
  function rank(k) {
    return (
      players.filter((p) => p.vote === k).length * 10 -
      (k === last ? 5 : 0) +
      (k === (n >= 4 ? 'teams' : n === 3 ? 'lanes' : 'ice') ? 2 : 0)
    );
  }
}
