import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createMatch,
  advanceMatch,
  pads,
  free,
  visible,
  route,
  spawns,
  aim,
  viewRay,
  tag,
  seconds,
  winScore,
  awardPads,
  barriers,
} from '../laser-arena.js';
import {
  accept,
  chooseTeam,
  hostGame,
  readSnapshot,
  snapshot,
  validCode,
  cleanCode,
  expire,
  inputPacket,
} from '../laser-room.js';
import { PLAN } from '../rooms2.js';
import { EMOTES, samplePose } from '../avatar.js';
import { WEAR, PRIZES } from '../prizes.js';

const six = Array.from({ length: 6 }, (_, i) => ({
  id: 'user00' + i,
  team: i < 3 ? 0 : 1,
  name: 'Player ' + (i + 1),
}));
const battle = () => {
  const m = createMatch(six);
  advanceMatch(m, 3);
  return m;
};
test('Every spawn has walkable routes through the shared room geometry to every pad', () => {
  for (const [x, z, X, Z] of barriers) {
    assert.ok(PLAN.solids.some(([a, b, c, d]) => a === x && b === z && c === X && d === Z));
  }
  for (const [x, z] of spawns.flat())
    for (const pad of pads) {
      assert.ok(free(x, z));
      let a = { x, z };
      const path = route(a, pad);
      assert.equal(path.at(-1), pad);
      for (const b of path) {
        assert.ok(visible(a, b, 32, 32, 30));
        assert.ok(free(b.x, b.z));
        a = b;
      }
    }
});
test('All-bot teams play a full match with a countdown and bounded event history', () => {
  let seed = 52;
  const m = createMatch([], () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  assert.deepEqual(
    m.players.map((p) => p.team),
    [0, 0, 0, 1, 1, 1],
  );
  assert.equal(tag(m, m.players[0], [-1, 0, 0]), false);
  advanceMatch(m, 3);
  assert.equal(m.time, seconds);
  for (let i = 0; i <= seconds * 20 && !m.done; i++) {
    advanceMatch(m, 0.05);
    assert.ok(m.players.every((p) => free(p.x, p.z, 28)));
    assert.ok(m.events.length <= 10);
  }
  assert.ok(m.done && (m.time === 0 || Math.max(...m.score) >= winScore));
  assert.ok(m.score.every((n) => n > 0));
  const time = m.time;
  advanceMatch(m, 0.5);
  assert.equal(m.time, time);
  for (const team of [0, 1])
    assert.equal(
      m.score[team],
      m.players.filter((p) => p.team === team).reduce((s, p) => s + p.points, 0),
    );
});
test('An uneventful round times out cleanly and cannot score after the buzzer', () => {
  const m = battle();
  advanceMatch(m, seconds);
  assert.ok(m.done);
  assert.equal(m.time, 0);
  assert.equal(tag(m, m.players[0], viewRay(0, 0)), false);
  assert.deepEqual(m.score, [0, 0]);
});
test('Cover and team membership block points. Nearest rival is tagged once and gets a protected respawn', () => {
  const m = battle(),
    [a, b, , r, s] = m.players;
  assert.equal(visible(a, r), false);
  tag(m, a, aim(a, r));
  assert.equal(m.events.at(-1).type, 'miss');
  advanceMatch(m, 0.4);
  tag(m, a, aim(a, b));
  assert.equal(b.down, 0);
  advanceMatch(m, 0.4);
  Object.assign(r, { x: a.x - 430, z: a.z });
  Object.assign(s, { x: a.x - 640, z: a.z });
  const ray = viewRay(-Math.PI / 2, 0);
  assert.ok(tag(m, a, ray));
  assert.ok(r.down);
  assert.equal(s.down, 0);
  assert.equal(tag(m, a, ray), false);
  assert.equal(tag(m, r, aim(r, a)), false);
  assert.equal(a.tags, 1);
  assert.deepEqual(m.score, [1, 0]);
  advanceMatch(m, 2.7);
  assert.equal(r.life, 1);
  assert.equal(r.guard, 2);
  assert.deepEqual([r.x, r.z], spawns[1][0]);
  Object.assign(r, { x: a.x - 430, z: a.z });
  tag(m, a, ray);
  assert.equal(m.events.at(-1).type, 'guard');
  assert.equal(a.tags, 1);
});
test('Rush, Guard and 2× have independent durations, cooldowns and scoring', () => {
  const m = battle(),
    [a, b, c, r] = m.players;
  for (const [p, i] of [
    [a, 0],
    [b, 1],
    [c, 3],
  ]) {
    Object.assign(p, { x: pads[i].x, z: pads[i].z });
  }
  awardPads(m);
  assert.deepEqual([a.double, b.rush, c.guard], [8, 8, 6]);
  assert.equal(m.events.length, 3);
  awardPads(m);
  assert.equal(m.events.length, 3);
  tag(m, b, [0, 0, 1]);
  assert.equal(b.cool, 0.17);
  Object.assign(r, { x: a.x, z: a.z + 310 });
  tag(m, a, aim(a, r));
  assert.equal(a.tags, 1);
  assert.equal(a.points, 2);
  advanceMatch(m, 8);
  assert.deepEqual([a.double, b.rush, c.guard], [0, 0, 0]);
  assert.ok(m.pads[1] > 0);
  advanceMatch(m, 6);
  assert.equal(b.rush, 8);
  m.score[0] = winScore - 1;
  Object.assign(r, { x: a.x, z: a.z + 310 });
  tag(m, a, aim(a, r));
  assert.ok(m.done);
  assert.equal(m.score[0], winScore + 1);
});
test('Invites, team size, session capacity and nicknames are validated', () => {
  assert.ok(validCode(cleanCode(' abcdE-FGHJ2 ')));
  assert.ok(!validCode('OOOOOOOOOO'));
  const room = hostGame('host001', { name: 'Player', email: 'ignored', key: 'ignored' });
  for (const { id } of six.slice(0, 5)) {
    assert.ok(
      accept(
        room,
        {
          type: 'join',
          from: id,
          profile: { name: '<test/>', fit: { shirt: 'tag-volt', extra: 'ignored' } },
          side: 0,
        },
        0,
      ),
    );
  }
  assert.equal(room.roster.filter((p) => p.team === 0).length, 3);
  assert.equal(room.roster.length, 6);
  assert.equal(room.roster[1].name, 'test');
  assert.deepEqual(room.roster[1].fit, { shirt: 'tag-volt' });
  assert.equal(chooseTeam(room, 'host001', 1), false);
  assert.equal(accept(room, { type: 'join', from: six[5].id }, 0), false);
  assert.equal(JSON.stringify(snapshot(room)).includes('ignored'), false);
});
test('Host checks travel, sequence, membership, life and disconnect fallback', () => {
  const room = hostGame('host001', {}),
    id = 'guest001';
  assert.ok(accept(room, { type: 'join', from: id }, 10));
  room.state = createMatch(room.roster);
  advanceMatch(room.state, 3);
  const p = room.state.players.find((p) => p.id === id);
  assert.equal(chooseTeam(room, id, 0), false);
  assert.equal(accept(room, inputPacket('missing1', 1, 0, p), 200), false);
  assert.equal(accept(room, inputPacket(id, 1, 0, { x: 1000, z: -2400 }), 200), false);
  assert.equal(accept(room, inputPacket(id, 2, 99, p), 200), false);
  const step = inputPacket(id, 3, 0, { x: p.x + 50, z: p.z }, [1, 0, 0]);
  assert.ok(accept(room, step, 300));
  assert.equal(accept(room, step, 400), false);
  assert.equal(p.x, step.x);
  assert.equal(room.state.events.at(-1).from, id);
  expire(room, 6301);
  assert.ok(p.bot);
  assert.equal(room.roster.length, 1);
  assert.equal(accept(room, { type: 'join', from: id }, 6410), false);
});
test('Guests ignore invalid, replayed and out-of-order snapshots', () => {
  const room = hostGame('host001', {}),
    session = { id: 'guest001', seq: 0 };
  accept(room, { type: 'join', from: session.id }, 0);
  const first = snapshot(room);
  assert.ok(readSnapshot(session, first));
  assert.equal(readSnapshot(session, first), null);
  room.state = createMatch(room.roster);
  const next = snapshot(room);
  assert.equal(readSnapshot(session, { ...next, from: 'fake0001' }), null);
  for (const bad of [null, [], [{ name: 'broken' }], Array(6).fill(next.state.players[0])]) {
    assert.equal(readSnapshot(session, { ...next, state: { ...next.state, players: bad } }), null);
  }
  assert.ok(readSnapshot(session, next).state);
  assert.equal(readSnapshot(session, { ...first, seq: 10 }), null);
});
test('New emotes use distinct frames. All five free items match the cloud wardrobe and stay out of paid prizes', () => {
  assert.equal(EMOTES.length, 9);
  for (const name of ['run', 'breathe', 'salute', 'cheer', 'skate']) {
    const poses = Array.from({ length: 12 }, (_, i) => samplePose(name + ':' + i));
    assert.ok(new Set(poses.map((p) => JSON.stringify(p))).size >= 6);
    assert.ok(poses.every((p) => Number.isFinite(p.nod)));
  }
  assert.equal(samplePose('salute:4').wink, true);
  assert.equal(samplePose('cheer:6').joy, true);
  const gear = WEAR.filter((w) => w.id.startsWith('tag-'));
  const sql = readFileSync(
    new URL('../supabase/migrations/20261214014500_laser_crew.sql', import.meta.url),
    'utf8',
  );
  assert.equal(gear.length, 5);
  for (const w of gear) {
    assert.equal(w.cost, 0);
    assert.ok(!PRIZES.some((p) => p.id === w.id));
    assert.ok(sql.includes("('" + w.id + "', '" + w.name + "', '" + w.slot + "', 0)"));
  }
});
