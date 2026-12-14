import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES } from '../config.js';
import {
  newRound,
  shoot,
  advance,
  flight,
  FLIGHT,
  lane,
  target,
  rim,
  judge,
  rackOf,
  isGold,
} from '../games/basketball-slam/physics.js';

test('a shot released before the buzzer counts once, even after a slow frame', () => {
  const r = newRound();
  advance(r, 29.99);
  assert.equal(shoot(r), true);
  assert.equal(shoot(r), false);
  r.ball.x = rim(r.time + FLIGHT);
  assert.equal(advance(r, 0.2), undefined);
  assert.equal(r.done, false);
  assert.equal(advance(r, 1).points, 3);
  assert.equal(r.done, true);
  assert.equal(r.score, 3);
  assert.equal(advance(r, 1), undefined);
  assert.equal(shoot(r), false);
  assert.equal(r.score, 3);
});

test('the 30 second solo and passing game still use the same two and three point zones', () => {
  const r = newRound();
  assert.equal(shoot(r), true);
  assert.ok(Math.abs(flight(0, FLIGHT).y - 0.36) < 1e-10);
  assert.equal(advance(r, 0.64).points, 2);
  assert.equal(advance(r, 0.3), undefined);
  assert.equal(r.hits, 1);
  assert.ok(shoot(r));
  assert.equal(advance(r, 1).made, false);
  assert.equal(r.streak, 0);
  assert.equal(judge(rim(20 + FLIGHT), 20).points, 3);
  assert.equal(judge(rim(20 + FLIGHT), 20).made, true);
  advance(r, 30);
  assert.equal(shoot(r), false);
});

test('all 25 balls are hittable, gold balls count double and last shots stay on the correct hoop', () => {
  const r = newRound(true);
  advance(r, 40);
  assert.equal(r.done, false);
  for (let i = 0; i < 25; i++) {
    let waited = 0;
    while (Math.abs(lane(r.time) - target(r.time + FLIGHT, i)) > 0.045) {
      advance(r, 1 / 60);
      assert.ok(++waited < 240, 'no playable window on shot ' + i);
    }
    assert.ok(shoot(r));
    assert.equal(r.ball.index, i);
    assert.equal(rackOf(r.ball.index), Math.floor(i / 5));
    assert.equal(isGold(i), i % 5 === 4);
    const result = advance(r, 0.63);
    assert.equal(result.made, true);
    assert.equal(result.points, i % 5 === 4 ? 2 : 1);
    assert.equal(r.done, false);
    assert.equal(shoot(r), false);
    assert.equal(advance(r, 0.26), undefined);
  }
  assert.equal(r.done, true);
  assert.equal(r.score, 30);
  assert.equal(r.hits, 25);
  assert.equal(r.bestStreak, 25);
  assert.equal(shoot(r), false);
  assert.equal(r.results.length, 25);
  assert.deepEqual(newRound(true).results, []);
});

test('every miss uses a ball and the last miss closes Rack Rush', () => {
  const r = newRound(true);
  for (let i = 0; i < 25; i++) {
    assert.ok(shoot(r));
    r.ball.x = 0.19;
    assert.equal(advance(r, 1).made, false);
  }
  assert.equal(r.done, true);
  assert.equal(r.hits, 0);
  assert.equal(r.results.length, 25);
  assert.equal(r.score, 0);
});

test('Basketball Slam registration matches the arcade and only appends missing entries', () => {
  const sql = readFileSync(
    new URL('../supabase/migrations/20261214011000_basketball_slam.sql', import.meta.url),
    'utf8',
  );
  const registration = JSON.parse(sql.match(/'(\{"id":"bslam"[\s\S]*?\})'::jsonb/)[1]);
  const game = GAMES.find((g) => g.id === 'bslam');
  for (const key of Object.keys(game)) assert.deepEqual(registration[key], game[key], key);
  assert.equal(registration.status, 'playable');
  assert.match(sql, /and not \(content->'games' @> '\[\{"id":"bslam"\}\]'/);
});
