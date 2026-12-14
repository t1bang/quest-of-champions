// SPDX-License-Identifier: MIT
import { start, shot, styles } from './engine.js';
import { toPar } from './round.js';

export function validRoute(route, catalog) {
  return (
    Array.isArray(route) &&
    route.length > 0 &&
    route.length <= 36 &&
    route.every(
      (pair) =>
        Array.isArray(pair) &&
        pair.length === 2 &&
        typeof pair[0] === 'string' &&
        pair[0] !== 'local' &&
        Number.isInteger(pair[1]) &&
        pair[1] >= 0 &&
        pair[1] < catalog.get(pair[0])?.holes,
    )
  );
}
export function newMatch(players, route) {
  if (players.length < 2 || players.length > 4) throw Error('Choose two to four players.');
  return {
    players,
    route,
    turn: 0,
    index: 0,
    seq: 0,
    cards: players.map(() => []),
    states: [],
    finished: false,
  };
}
export function validShot(v) {
  return (
    !!v &&
    Number.isInteger(v.k) &&
    v.k >= 0 &&
    v.k <= 8 &&
    Number.isFinite(v.angle) &&
    Math.abs(v.angle) <= Math.PI * 2 &&
    Number.isFinite(v.power) &&
    v.power >= 0 &&
    v.power <= 1 &&
    Number.isFinite(v.offset) &&
    Math.abs(v.offset) <= 1 &&
    typeof v.style === 'string' &&
    Object.hasOwn(styles, v.style)
  );
}
// Only inputs are transmitted. Each peer resolves the same shot on its own course.
export function play(m, h, move) {
  const i = m.turn;
  if (
    m.finished ||
    move?.seq !== m.seq ||
    move?.by !== m.players[i].id ||
    !validShot(move) ||
    h.id !== m.route[m.index][0] ||
    h.i !== m.route[m.index][1]
  )
    return null;
  const { k, angle, power, offset, style } = move;
  const r = shot(h, m.states[i] || start(h), k, angle, power, offset, style);
  m.states[i] = r.state;
  m.seq++;
  if (r.state.done)
    m.cards[i].push({ id: h.id, i: h.i, strokes: r.state.strokes, par: h.par, holed: r.holed });
  if (m.players.every((_, j) => m.states[j]?.done)) {
    m.index++;
    m.finished = m.index === m.route.length;
    m.turn = m.index % m.players.length;
    m.states = [];
  } else {
    do {
      m.turn = (m.turn + 1) % m.players.length;
    } while (m.states[m.turn]?.done);
  }
  return r;
}
export function winners(m) {
  const scores = m.cards.map(toPar);
  return m.players.filter((_, i) => scores[i] === Math.min(...scores));
}
export function playerName(v, i) {
  return (
    String(v || '')
      .replace(/[^\p{L}\p{N} ._'-]/gu, '')
      .trim()
      .slice(0, 16) || 'Player ' + (i + 1)
  );
}
