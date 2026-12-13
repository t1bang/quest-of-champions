// Court coordinates use the full height as one unit. The ball crosses the rim
// from above at exactly FLIGHT seconds, even when rendering skips a frame.
export const FLIGHT = 0.62;
export const rim = t => t <= 20 ? 0 : 0.128 * Math.sin((t - 20) * 2.45);
export const lane = t => 0.205 * Math.sin(t * (2.45 + 0.018 * t));
export function flight(x, age) {
  const u = age / FLIGHT;
  return { x, y: 0.82 - 0.46 * u - 1.58 * u * (1 - u), radius: 0.062 - 0.032 * Math.min(1,u) };
}
export function judge(x, release) {
  const error = x - rim(release + FLIGHT);
  return { error, made: Math.abs(error) <= 0.048, points: release >= 20 ? 3 : 2 };
}
export function newRound() {
  return { time:0, score:0, shots:0, hits:0, streak:0, bestStreak:0, ball:null, done:false };
}
export function shoot(r) {
  if (r.done || r.time >= 30 || r.ball) return false;
  r.ball = { x:lane(r.time), release:r.time, result:null };
  r.shots++;
  return true;
}
export function advance(r, dt) {
  if (r.done) return;
  r.time += dt;
  const b = r.ball;
  if (b && !b.result && r.time >= b.release + FLIGHT) {
    b.result = judge(b.x,b.release);
    if (b.result.made) {
      r.score += b.result.points;
      r.hits++;
      r.bestStreak = Math.max(r.bestStreak, ++r.streak);
    } else r.streak = 0;
  }
  if (b && r.time >= b.release + 0.85) r.ball = null;
  r.done = r.time >= 30 && !r.ball;
}
