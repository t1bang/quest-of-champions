import test from 'node:test';
import assert from 'node:assert/strict';
import {
  pool,
  guide,
  lowest,
  trace,
  placeCue,
  step,
  launch,
  bowling,
  roller,
  litRing,
  swipe,
  claw,
  clawRead,
} from '../physics/simulation.js';
import { newMatch, tick, serve } from '../air-hockey.js';

function play(m) {
  assert.equal(launch(m), true);
  for (let i = 0; i < 1060 && m.phase !== 'aim' && m.phase !== 'over'; i++) step(m);
  assert.ok(m.phase === 'aim' || m.phase === 'over');
}
function layout(positions) {
  const m = pool(true);
  m.aim = Math.PI / 2;
  m.power = 0.42;
  for (const p of m.balls) {
    const pos = positions[p.id || 0];
    if (!pos) {
      p.gone = true;
      m.sunk++;
    } else [p.x, p.y] = pos;
  }
  return m;
}

test('nine-ball legal combination wins and a shot at the nine out of order is a foul', () => {
  const m = layout({ 0: [112, 373], 1: [207, 373], 9: [289, 373] });
  assert.equal(guide(m).target.id, 1);
  play(m);
  assert.equal(m.winner, 1);
  assert.equal(m.phase, 'over');
  assert.equal(launch(m), false);
  assert.equal(m.score, 0);
  const foul = layout({ 0: [112, 373], 1: [206, 218], 9: [289, 373] });
  play(foul);
  assert.equal(foul.first, 9);
  assert.equal(foul.winner, 0);
  assert.equal(foul.balls.find((b) => b.id === 9).gone, false);
  assert.equal(foul.player, 2);
  assert.equal(foul.inHand, true);
  assert.equal(launch(foul), false);
  for (const xy of [
    [206, 218],
    [60, 373],
    [55, 130],
    [200, 700],
  ])
    assert.equal(placeCue(foul, ...xy), false);
  assert.equal(placeCue(foul, 245, 499), true);
  foul.inHand = false;
  assert.equal(placeCue(foul, 130, 180), false);
});
test('miss, scratch and no rail give ball in hand, while a clean pot keeps control', () => {
  for (const [power, reason] of [
    [0, /No contact/],
    [0.16, /No rail/],
  ]) {
    const m = layout({ 0: [110, 373], 1: [227, 373], 9: [270, 255] });
    m.power = power;
    play(m);
    assert.equal(m.player, 2);
    assert.equal(m.inHand, true);
    assert.match(m.note, reason);
  }
  const s = layout({ 0: [222, 373], 1: [206, 206], 9: [110, 126] });
  assert.deepEqual(guide(s).pocket, [418, 373]);
  play(s);
  assert.equal(s.inHand, true);
  assert.equal(s.balls[0].gone, false);
  assert.match(s.note, /Scratch/);
  const keep = layout({ 0: [112, 373], 1: [207, 373], 9: [275, 290] });
  play(keep);
  assert.equal(keep.player, 1);
  assert.equal(keep.inHand, false);
  assert.equal(lowest(keep), 9);
});
test('spin changes the leave, and replaying an independent snapshot preserves the match', () => {
  const ends = [-1, 0, 1].map((spin) => {
    const m = layout({ 0: [112, 373], 1: [207, 373], 9: [275, 290] });
    m.english = spin;
    const replay = structuredClone(m);
    play(m);
    const result = structuredClone(m);
    play(replay);
    assert.deepEqual(replay, result);
    assert.deepEqual(m, result);
    return m.balls[0].x;
  });
  assert.ok(ends[0] < ends[1] - 20 && ends[2] > ends[1] + 20);
});
test('cut and bank guides respect the first blocker, pockets, and the nearest cushion', () => {
  const m = layout({ 0: [165, 417], 1: [270, 400], 9: [350, 385] });
  const g = guide(m);
  assert.equal(g.target.id, 1);
  assert.ok(Math.abs(Math.hypot(g.x - 270, g.y - 400) - 32) < 1e-5);
  const bank = trace(m, m.balls[0], 0, -1);
  assert.equal(bank.y, 60);
  assert.equal(bank.vertical, false);
  play(m);
  assert.equal(m.first, 1);
});
test('bowling rewards pocket aim and swipes require a deliberate forward stroke', () => {
  const m = bowling();
  play(m);
  assert.equal(m.score, 8);
  const other = bowling();
  assert.equal(swipe(other, 0, 14), false);
  assert.equal(other.power, 0.83);
  assert.equal(swipe(other, 11, 262), true);
  play(other);
  assert.equal(other.frames[0][0], 10);
  assert.equal(swipe(claw(), 5, 100), false);
});
test('Spotlight changes lanes and rewards consecutive hits without changing Original scoring', () => {
  const m = roller(true);
  assert.equal(litRing(m).value, 50);
  m.power = 1;
  play(m);
  assert.equal(m.score, 200);
  assert.equal(m.streak, 1);
  assert.equal(litRing(m).x, -138);
  m.aim = -0.75;
  m.power = 1;
  play(m);
  assert.equal(m.score, 475);
  assert.equal(m.streak, 2);
  m.aim = 0;
  m.power = 0.95;
  play(m);
  assert.equal(m.streak, 0);
  assert.equal(m.score, 515);
  const classic = roller();
  classic.power = 1;
  play(classic);
  assert.equal(classic.score, 50);
});
test('the claw starts between prizes and reports when a target has settled', () => {
  const m = claw(1);
  play(m);
  assert.equal(m.score, 0);
  m.aim = 168;
  step(m);
  assert.match(clawRead(m), /Swinging/);
  for (let i = 0; i < 240; i++) step(m);
  assert.match(clawRead(m), /Steady/);
  play(m);
  assert.equal(m.score, 1);
});
test('hockey levels change keeper speed, rally resets on serve and the best rally survives', () => {
  const speeds = ['Chill', 'Arcade', 'Pro'].map((d) => {
    const m = newMatch(d);
    serve(m);
    Object.assign(m.puck, { x: 16, y: 315, vx: -480, vy: 20 });
    tick(m);
    assert.ok(m.banked);
    const speed = Math.hypot(m.cpu.vx, m.cpu.vy);
    Object.assign(m.puck, { x: 200, y: 465, vx: 0, vy: 260 });
    tick(m);
    assert.equal(m.rally, 1);
    assert.equal(m.banked, false);
    Object.assign(m.puck, { x: 16, y: 315, vx: -480, vy: 20 });
    tick(m);
    Object.assign(m.puck, { x: 200, y: -13, vx: 0, vy: -420 });
    tick(m);
    assert.ok(m.bankGoal);
    for (let i = 0; i < 136; i++) tick(m);
    assert.equal(m.rally, 0);
    assert.equal(m.longest, 1);
    return speed;
  });
  assert.ok(speeds[2] > speeds[1] && speeds[1] > speeds[0]);
});
