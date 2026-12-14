// SPDX-License-Identifier: MIT
// Face-on motion in torso lengths. Nothing here requires video or a network.
import { clamp, dist, mix } from './engine.js';
export function grip(points, aspect = 4 / 3) {
  const body = [11, 12, 15, 16, 23, 24].map((i) => points?.[i]);
  if (
    body.some(
      (p) =>
        !p ||
        !Number.isFinite(p.x + p.y) ||
        !(p.visibility >= 0.48) ||
        p.x < 0.01 ||
        p.x > 0.99 ||
        p.y < 0.01 ||
        p.y > 0.99,
    )
  )
    return null;
  const [l, r, a, b, x, y] = body.map((p) => [p.x * aspect, p.y]);
  const shoulders = mix(l, r, 0.5),
    hips = mix(x, y, 0.5),
    hands = mix(a, b, 0.5);
  const unit = dist(shoulders, hips);
  if (unit < 0.13 || shoulders[1] >= hips[1] || dist(a, b) > unit * 0.68) return null;
  return [(hands[0] - hips[0]) / unit, (hands[1] - hips[1]) / unit];
}
export function baseline(tries) {
  return clamp([...tries].sort((a, b) => a - b)[1], 0.45, 2.35);
}
export class Swing {
  constructor({ putt = false, reference = 1.12 } = {}) {
    this.putt = putt;
    this.ref = putt ? 0.32 : clamp(reference, 0.45, 2.35);
    this.reset();
  }
  reset(message = 'Hands together at your waist') {
    this.stage = 'set';
    this.message = message;
    this.home = null;
    this.last = null;
    this.peak = 0;
    this.samples = 0;
  }
  frame(t, p) {
    if (this.stage === 'hit') return;
    if (this.last != null && (t - this.last > 260 || t <= this.last)) this.reset('Hold still to reset');
    if (!p) {
      if (this.last === null || t - this.last > 135) this.reset('Show shoulders, hips and hands');
      return;
    }
    this.last = t;
    if (this.stage === 'set') {
      if (Math.abs(p[0]) > 0.49 || p[1] < -0.3 || p[1] > 0.84) {
        this.reset();
        return;
      }
      if (!this.home || dist(this.home, p) > (this.putt ? 0.092 : 0.138)) {
        this.home = p;
        this.since = t;
        this.samples = 0;
      }
      this.samples++;
      this.home = mix(this.home, p, 0.18);
      this.message = 'Hold still…';
      if (t - this.since >= 430 && this.samples >= 5) {
        this.stage = 'ready';
        this.message = this.putt ? 'Make a short putt' : 'Swing when ready';
      }
      return;
    }
    const dx = p[0] - this.home[0],
      dy = p[1] - this.home[1];
    const reach = Math.hypot(dx, dy * 0.76);
    if (this.stage === 'ready') {
      if (Math.abs(dx) < (this.putt ? 0.075 : 0.16)) return;
      this.side = Math.sign(dx);
      this.began = t;
      this.stage = 'back';
      this.samples = 0;
    }
    const side = dx * this.side;
    if (t - this.began > 2850 || (this.putt && Math.abs(dy) > 0.57)) {
      this.reset('Reset at your waist');
      return;
    }
    if (side > 0 && reach > this.peak) {
      this.top = t;
      this.peak = reach;
    }
    if (this.stage === 'back') {
      this.samples++;
      this.message = 'Follow through';
      if (side <= 0 && this.peak < (this.putt ? 0.12 : 0.34)) {
        this.reset();
        return;
      }
      if (this.peak >= (this.putt ? 0.12 : 0.34) && reach < this.peak * 0.87) this.stage = 'down';
      // A quick strike can cross the entire zone between two frames.
      if (side <= 0 && this.peak >= (this.putt ? 0.12 : 0.34)) this.stage = 'down';
    }
    if (this.stage !== 'down' || side > -(this.putt ? 0.025 : 0.05)) return;
    const back = this.top - this.began,
      down = t - this.top;
    if (this.samples < 2 || back + down < 125 || down > 950 || Math.abs(dy) > 0.95) {
      this.reset('Try a smooth swing');
      return;
    }
    const ratio = (back + 100) / Math.max(65, down);
    const tempo = ratio < 1 ? 'Slow return' : ratio > 4 ? 'Quick return' : 'In rhythm';
    const pace = clamp((this.putt ? 270 : 310) / Math.max(90, down), 0.62, 1.42);
    const power = clamp((this.peak / this.ref) * (0.79 + 0.21 * pace), 0.04, 1);
    const error = this.putt
      ? 0
      : clamp(dy * 0.33 + clamp((ratio - 2.5) * 0.044, -0.16, 0.16), -0.45, 0.45) * this.side;
    this.stage = 'hit';
    return { power, error, tempo, reach: this.peak, ratio };
  }
}
