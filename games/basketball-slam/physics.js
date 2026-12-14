// Positions are fractions of the court height. An in-flight shot always belongs
// to its original rack, even when the render loop skips the scoring frame.
export const FLIGHT = 0.62;
export const ZONE = 0.048;
export const RACK_SIZE = 5;
export const RACKS = 5;
export const TOTAL = RACK_SIZE * RACKS;
export const rackOf = (index) => Math.min(RACKS - 1, Math.floor(index / RACK_SIZE));
export const isGold = (index) => index % RACK_SIZE === RACK_SIZE - 1;
export const rim = (t) => (t <= 20 ? 0 : 0.128 * Math.sin((t - 20) * 2.45));
// Untimed practice keeps the last speed of the timed game. Continue at
// the derivative at 30s so a long break never makes the next ball unplayable.
export const lane = (t) => 0.205 * Math.sin(t <= 30 ? t * (2.45 + 0.018 * t) : 30 * 2.99 + (t - 30) * 3.53);

export function target(t, index) {
  if (index == null) return rim(t);
  switch (rackOf(index)) {
    case 0:
      return 0;
    case 1:
      return -0.105;
    case 2:
      return 0.105;
    case 3:
      return 0.086 * Math.sin(t * 1.6);
    default:
      return 0.128 * Math.sin(t * 2.45);
  }
}
export function flight(x, age) {
  const u = age / FLIGHT;
  return { x, y: 0.82 - 0.46 * u - 1.58 * u * (1 - u), radius: 0.062 - 0.032 * Math.min(1, u) };
}
export function judge(x, release, index) {
  const error = x - target(release + FLIGHT, index);
  const points = index == null ? (release >= 20 ? 3 : 2) : isGold(index) ? 2 : 1;
  return { error, made: Math.abs(error) <= ZONE, points };
}
export function newRound(racks = false) {
  return {
    racks,
    results: [],
    time: 0,
    score: 0,
    shots: 0,
    hits: 0,
    streak: 0,
    bestStreak: 0,
    ball: null,
    done: false,
  };
}
function outOfShots(r) {
  return r.racks ? r.shots >= TOTAL : r.time >= 30;
}
export function shoot(r) {
  if (r.done || outOfShots(r) || r.ball) return false;
  r.ball = { x: lane(r.time), release: r.time, index: r.racks ? r.shots : null, result: null };
  r.shots++;
  return true;
}
export function advance(r, dt) {
  if (r.done) return;
  r.time += dt;
  const b = r.ball;
  let result;
  if (b && !b.result && r.time >= b.release + FLIGHT) {
    result = b.result = judge(b.x, b.release, b.index);
    r.results.push(result.made ? result.points : 0);
    if (result.made) {
      r.score += result.points;
      r.hits++;
      r.bestStreak = Math.max(r.bestStreak, ++r.streak);
    } else r.streak = 0;
  }
  if (b && r.time >= b.release + 0.85) r.ball = null;
  r.done = outOfShots(r) && !r.ball;
  return result;
}
