import { setup, plan, shot, points, dist } from './engine.js';

export function hint(h, s) {
  let { angle, k } = setup(h, s);
  const direct = shot(h, s, k, angle, plan(h, s, k).goal);
  // A water penalty returns the ball to its previous position. Suggest a
  // different line before an accurate player can repeat a losing shot.
  if (
    k !== 8 &&
    !direct.holed &&
    (direct.drop || direct.lie === 'Sand' || dist(direct.end, h.pin) >= dist(s.ball, h.pin))
  ) {
    let best = Infinity;
    const base = angle;
    const options = [k, k + 1, k + 2, k + 3, k + 4].filter((c) => c <= 7);
    for (const delta of [0, -0.09, 0.09, -0.17, 0.17, -0.28, 0.28, -0.4, 0.4, -0.6, 0.6]) {
      for (const club of options) {
        const t = base + delta,
          p = plan(h, s, club).goal;
        const result = shot(h, s, club, t, p);
        const cost =
          dist(result.end, h.pin) +
          (result.drop ? 2000 : result.lie === 'Sand' ? 40 : result.lie === 'Rough' ? 12 : 0);
        if (cost < best) {
          best = cost;
          k = club;
          angle = t;
        }
      }
    }
  }
  return { k, angle };
}
export const toPar = (card) => card.reduce((sum, r) => sum + r.strokes - r.par, 0);
export const signed = (n) => (n === 0 ? 'E' : (n > 0 ? '+' : '') + n);
const validRow = (v, pair) =>
  v &&
  pair &&
  v.id === pair[0] &&
  v.i === pair[1] &&
  Number.isInteger(v.par) &&
  v.par >= 2 &&
  v.par <= 7 &&
  Number.isInteger(v.strokes) &&
  v.strokes > 0 &&
  v.strokes <= v.par + 5 &&
  (v.holed === true || (v.holed === false && v.strokes === v.par + 5));
export function validSave(r, catalog) {
  return !!(
    r &&
    !r.local &&
    typeof r.title === 'string' &&
    r.title.length < 180 &&
    Array.isArray(r.route) &&
    r.route.length > 0 &&
    r.route.length <= 36 &&
    r.route.every(
      (v) =>
        Array.isArray(v) &&
        v.length === 2 &&
        v[0] !== 'local' &&
        Number.isInteger(v[1]) &&
        v[1] >= 0 &&
        v[1] < catalog.get(v[0])?.holes,
    ) &&
    Array.isArray(r.card) &&
    r.card.length < r.route.length &&
    r.card.every((v, i) => validRow(v, r.route[i])) &&
    (!r.ranked || (r.ranked === true && typeof r.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.day))) &&
    (r.state === null ||
      (r.state &&
        Array.isArray(r.state.ball) &&
        r.state.ball.length === 2 &&
        r.state.ball.every((x) => Number.isFinite(x) && Math.abs(x) <= 50200) &&
        ['Tee', 'Fairway', 'Green', 'Rough', 'Sand'].includes(r.state.lie) &&
        Number.isInteger(r.state.strokes) &&
        r.state.strokes >= 0 &&
        r.state.strokes < 12 &&
        r.state.done === false))
  );
}
export function scoreRound(round, dailyRoute, day) {
  if (
    round.ranked !== true ||
    round.local ||
    round.day !== day ||
    dailyRoute.length !== 3 ||
    JSON.stringify(round.route) !== JSON.stringify(dailyRoute) ||
    round.card.length !== dailyRoute.length ||
    !round.card.every((v, i) => validRow(v, dailyRoute[i]))
  )
    return null;
  return points(round.card);
}
export function summary(r) {
  const n = r.card.reduce((a, row) => a + row.strokes, 0);
  return n + (n === 1 ? ' shot · ' : ' shots · ') + signed(toPar(r.card)) + ' to par';
}
