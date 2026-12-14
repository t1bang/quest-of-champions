import test from 'node:test';
import assert from 'node:assert/strict';
import { cueGesture, pullShot, laneStroke, malletY } from '../physics/touch.js';
import { swipe, bowling, roller } from '../physics/simulation.js';

test('pool retains a 44 pixel touch diameter and ignores thumb jitter at every table scale', () => {
  for (const scale of [0.27, 0.5, 0.82, 1, 1.3]) {
    const grip = { x: 30, y: 80, ...cueGesture(scale, true) };
    assert.ok(grip.radius * scale >= 22 - 1e-6);
    assert.equal(pullShot(grip, 30, 80 + 9 / scale), null);
    const hit = pullShot(grip, 30, 80 + grip.threshold + grip.travel);
    assert.ok(hit.power > 0.999);
    assert.equal(hit.aim, 0);
    assert.equal(pullShot(grip, 30, 80), null);
  }
  assert.deepEqual(cueGesture(0.27, false), { radius: 24, threshold: 14, travel: 112 });
});
test('lane swipes preserve aim, reject small touches, and reach full power within a thumb stroke', () => {
  for (const [make, units] of [
    [bowling, 740],
    [roller, 820],
  ]) {
    for (const height of [190, 252, 364, 485, 760]) {
      const m = make(),
        other = make();
      assert.equal(laneStroke(60, 15, height, units), null);
      assert.equal(laneStroke(5, -100, height, units), null);
      assert.equal(swipe(m, ...laneStroke(12, 150, height, units)), true);
      assert.equal(m.power, 1);
      swipe(other, 24, 300);
      assert.ok(Math.abs(other.aim - m.aim) < 1e-6);
      swipe(m, ...laneStroke(0, 50, height, units));
      assert.ok(m.power > 0 && m.power < 1);
    }
  }
});
test('air hockey mallet stays visible above a finger and reaches the back rail', () => {
  for (const h of [220, 380, 650]) {
    assert.ok(malletY(452, h) < 432);
    assert.ok(malletY(589, h) >= 573);
    assert.ok(malletY(360, h) <= 327);
    for (let y = 320; y < 606; y++) assert.ok(malletY(y, h) < malletY(y + 1, h));
  }
});
