// Bounded look-ahead. No player identity, remote service or changes to the live model.
import { step, holes, legalBall, clamp } from '../physics/simulation.js?v=party-1';
import { shoot } from './rules.js';
function* plans(m) {
  if (m.kind === 'bowling') {
    const center = m.pins.reduce((x, p) => x + p.x, 0) / m.pins.length;
    for (const shift of [0, 14, -14, 26, -26]) {
      for (const hook of [0, 0.32, -0.32]) {
        const aim = clamp((center + shift - hook * 82) / 178, -1, 1);
        yield { aim: Math.round(aim * 1000) / 1000, power: 0.91, hook, offset: 0 };
      }
    }
  } else {
    const cue = m.balls[0];
    const targets = m.balls.filter((b) => b.id && !b.gone && legalBall(m, b.id));
    const angle = (x, y) => Math.atan2(x - cue.x, cue.y - y);
    for (const b of targets) yield { aim: angle(b.x, b.y), power: m.count ? 0.6 : 0.95, english: 0 };
    // Aim the cue center one diameter behind the object ball on a pocket line.
    for (const [x, y] of holes)
      for (const b of targets) {
        const dx = x - b.x,
          dy = y - b.y,
          d = Math.hypot(dx, dy);
        if ((b.x - cue.x) * dx + (b.y - cue.y) * dy <= 0 || d < 1) continue;
        yield { aim: angle(b.x - (32 * dx) / d, b.y - (32 * dy) / d), power: 0.61, english: 0 };
      }
  }
}
export async function advise(m, cancel = () => false) {
  if (!m || m.phase !== 'aim' || m.inHand || !['bowling', 'pool'].includes(m.kind)) return null;
  let best = null,
    count = 0,
    last = performance.now();
  for (const plan of plans(m)) {
    if (++count > 24 || cancel()) break;
    const copy = structuredClone(m);
    shoot(copy, plan);
    for (let t = 0; t < 920 && copy.phase === 'moving'; t++) step(copy);
    let rank, reason;
    if (m.kind === 'bowling') {
      const pins = copy.frames[m.frames.length - 1].at(-1);
      rank = pins;
      reason = `Try ${Math.round(plan.aim * 100)} aim, ${Math.round(plan.hook * 100)} hook from center. The preview knocked down ${pins}.`;
    } else {
      if (copy.inHand || !copy.first || (copy.winner && copy.winner !== m.player)) continue;
      rank = copy.winner ? 100 : copy.player === m.player ? 10 + copy.combo : 0;
      reason = `Aim for ${copy.first} at ${((plan.aim * 180) / Math.PI).toFixed(1)}°. ${mapResult(copy, m.player)}`;
    }
    if (!best || rank > best.rank)
      best = { rank, plan, reason: reason + ' Power ' + Math.round(plan.power * 100) + '%.' };
    if (rank >= 100 || (m.kind === 'bowling' && rank === m.pins.length)) break;
    if (performance.now() - last > 8) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      last = performance.now();
    }
  }
  return cancel() ? null : best;
}
function mapResult(m, player) {
  return m.winner
    ? 'Winning line in preview.'
    : m.player === player
      ? 'Keeps your turn in preview.'
      : 'Clean contact in preview.';
}
