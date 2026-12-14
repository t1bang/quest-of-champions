import test from 'node:test';
import assert from 'node:assert/strict';
import { create, apply, code } from '../supabase/functions/arcade-party/room.js';
import { invitation } from '../party/client.js';
import { board, pick, verifyRun, shoot, tip } from '../party/rules.js';
import { step, eightBall, legalBall } from '../physics/simulation.js';
import { tick, newMatch, serve } from '../air-hockey.js';
import QR from '../vendor/qrcode.js';

const people = Array.from({ length: 10 }, (_, i) => ({
  id: crypto.randomUUID(),
  name: 'Guest ' + i,
  friends: 0,
}));
const shot = { aim: 0.01, power: 0.92, hook: 0 };
function room(n = 2, mode = 'lanes') {
  const r = create(people[0], {}, 0);
  const doIt = (i, action, data = {}, now = 10) => apply(r, people[i], { action, ...data }, now);
  for (let i = 1; i < n; i++) doIt(i, 'join');
  doIt(0, 'select', { mode });
  const play = (count = n) => {
    for (let i = 0; i < count; i++) doIt(i, 'ready', { ready: true });
    doIt(0, 'start');
    return r.game;
  };
  return { r, doIt, play };
}
test('invite is a bounded room code, never a login credential', () => {
  const c = code();
  assert.match(c, /^[A-Z2-9]{9}$/);
  assert.equal(invitation('#party=' + c).code, c);
  assert.equal(invitation('#challenge=' + c).challenge, true);
  assert.equal(invitation('#access_token=hello'), null);
  assert.equal(invitation('#party=<button>'), null);
  const qr = QR(0, 'M');
  qr.addData('https://bigbangarcade.com/#party=' + c);
  qr.make();
  assert.match(qr.createSvgTag(4, 16), /<svg/);
});
test('8 people maximum, handoff, blocked re-entry, explicit leave and stale host election', () => {
  const { r, doIt } = room(8);
  assert.throws(() => doIt(8, 'join'), /full/);
  assert.throws(() => doIt(3, 'start'), /host/);
  assert.throws(() => doIt(9, 'sync'), /Join/);
  doIt(0, 'host', { target: people[2].id });
  doIt(2, 'kick', { target: people[3].id });
  assert.throws(() => doIt(3, 'join'), /closed/);
  doIt(8, 'join');
  doIt(2, 'leave');
  assert.equal(r.host, people[0].id);
  doIt(4, 'sync', {}, 47000);
  assert.equal(r.host, people[4].id);
  assert.equal(people[4].id, doIt(9, 'join', { ref: people[4].id }, 47005).ref);
});
test('group picker respects capacity and votes, spectator cannot modify a turn', () => {
  const { r, doIt, play } = room(5);
  assert.equal(pick(r.players.slice(0, 3)), 'lanes');
  doIt(2, 'vote', { mode: 'nine' });
  assert.equal(pick(r.players), 'nine');
  const g = play();
  assert.equal(g.seats.length, 4);
  assert.throws(() => doIt(4, 'shot', { match: g.id, seq: 0, shot }), /changed/);
  assert.throws(() => doIt(1, 'shot', { match: g.id, seq: 0, shot }), /Not your/);
  assert.throws(() => doIt(0, 'shot', { match: g.id, seq: 0, shot: { ...shot, aim: Infinity } }));
  doIt(0, 'shot', { match: g.id, seq: 0, shot });
  assert.throws(() => doIt(0, 'shot', { match: g.id, seq: 0, shot }), /changed/);
  assert.throws(() => doIt(0, 'shot', { match: 'old', seq: 1, shot }), /changed/);
  doIt(0, 'join');
  assert.equal(r.game.seq, 1);
});
for (const [mode, n] of [
  ['lanes', 2],
  ['lanes', 3],
  ['lanes', 4],
  ['teams', 4],
]) {
  test(mode + ' · ' + n + ' seats complete, fill balls, result and rematch', () => {
    const { r, doIt, play } = room(n, mode);
    let g = play(),
      finish;
    while (!g.over) {
      assert.ok(g.seq < 30);
      const index = g.turn;
      const s = { ...shot, aim: index % 2 === 0 ? 0.01 : 1 };
      const before = structuredClone(board(g));
      shoot(before, s);
      while (before.phase === 'moving') step(before);
      finish = doIt(index, 'shot', { match: g.id, seq: g.seq, shot: s }, 15000 + g.seq * 5000).finish;
      assert.deepEqual(g.boards[index].frames, before.frames);
    }
    assert.equal(finish.length, n);
    assert.ok(g.boards.every((b) => b.frames.length === 3));
    if (mode === 'teams') assert.deepEqual(g.winners, [people[0].id, people[2].id]);
    for (let i = 0; i < n; i++) doIt(i, 'ready', { ready: true }, 180000);
    doIt(0, 'start', {}, 180001);
    assert.notEqual(g.id, r.game.id);
    assert.equal(r.game.seq, 0);
  });
}
for (const mode of ['nine', 'eight']) {
  test(mode + ' · doubles rotate, a foul gives ball in hand, illegal placement refused', () => {
    const { play, doIt } = room(4, mode),
      g = play();
    const take = (i, s) => doIt(i, 'shot', { match: g.id, seq: g.seq, shot: s });
    take(0, { aim: 1.5, power: 0 });
    assert.equal(g.turn, 1);
    assert.equal(board(g).inHand, true);
    assert.match(tip(g), /place/);
    assert.throws(() => take(1, { aim: 0, power: 1, x: 231, y: 242 }), /open/);
    take(1, { aim: 1.5, power: 0, x: 200, y: 500 });
    assert.equal(g.turn, 2);
    assert.equal(board(g).balls.length, mode === 'nine' ? 10 : 16);
  });
}
test('eight-ball stays illegal until the group is cleared', () => {
  const m = eightBall();
  assert.equal(legalBall(m, 8), false);
  m.solids = 1;
  assert.equal(legalBall(m, 11), false);
  for (const p of m.balls) if (p.id < 8) p.gone = true;
  assert.equal(legalBall(m, 8), true);
});
test('hockey clamps a human second striker and records each mutually confirmed goal once', () => {
  const m = newMatch();
  m.remote = { x: 999, y: 500 };
  serve(m);
  for (let i = 0; i < 80; i++) tick(m);
  assert.ok(m.cpu.x <= 373 && m.cpu.y <= 273 && m.cpu.x > 250);
  const { play, doIt } = room(2, 'ice'),
    g = play();
  for (let k = 0; k < 5; k++) {
    const cmd = { match: g.id, seq: k, side: 0 };
    assert.throws(() => doIt(1, 'confirm', cmd));
    doIt(0, 'goal', cmd);
    assert.throws(() => doIt(0, 'goal', cmd));
    assert.throws(() => doIt(0, 'confirm', cmd));
    doIt(1, 'confirm', cmd, 25000);
    assert.throws(() => doIt(1, 'confirm', cmd));
  }
  assert.deepEqual(g.goals, [5, 0]);
  assert.equal(g.over, true);
});
test('shared scores are replayed, forged and incomplete runs rejected and best retained', () => {
  const shots = Array(6).fill(shot);
  const r = create(people[0], { action: 'publish', mode: 'bowling', score: 9000, shots }, 0);
  assert.equal(r.score, 24);
  assert.throws(() => verifyRun('bowling', [shot]));
  assert.throws(() => verifyRun('pool', Array(13).fill(shot)));
  assert.throws(() => apply(r, people[0], { action: 'answer', shots }, 1));
  const first = apply(r, people[1], { action: 'answer', shots }, 2);
  assert.equal(first.ref, people[0].id);
  apply(r, people[1], { action: 'answer', shots: Array(6).fill({ ...shot, aim: 1 }) }, 3);
  assert.equal(r.results.length, 1);
  assert.equal(r.results[0].score, 24);
  for (const [kind, count] of [
    ['pool', 12],
    ['roller', 9],
    ['classicRoll', 9],
  ])
    assert.ok(verifyRun(kind, Array(count).fill(shot)) >= 0);
});
test('guest bridge refuses other origins, invalid roles and unverified identities', async (t) => {
  const { default: guest } = await import('../api/party-guest.js');
  const original = process.env.BBA_PARTY_ANON_JWT;
  const before = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = before;
    if (original === undefined) delete process.env.BBA_PARTY_ANON_JWT;
    else process.env.BBA_PARTY_ANON_JWT = original;
  });
  let status,
    requests = 0;
  const res = {
    setHeader() {},
    status(n) {
      status = n;
      return this;
    },
    json(data) {
      return data;
    },
  };
  const req = {
    method: 'POST',
    headers: { origin: 'https://bigbangarcade.com', host: 'bigbangarcade.com' },
    body: { pid: 'c'.repeat(16), key: 'e'.repeat(32), action: 'create' },
  };
  const fakeJwt = (role) =>
    'eyJtest.' + Buffer.from(JSON.stringify({ role })).toString('base64url') + '.fake';
  globalThis.fetch = async () => {
    requests++;
    return Response.json({}, { status: 401 });
  };
  await guest({ ...req, headers: { origin: 'https://other.invalid' } }, res);
  assert.equal(status, 403);
  process.env.BBA_PARTY_ANON_JWT = fakeJwt('service_role');
  await guest(req, res);
  assert.equal(status, 503);
  assert.equal(requests, 0);
  process.env.BBA_PARTY_ANON_JWT = fakeJwt('anon');
  await guest(req, res);
  assert.equal(status, 403);
  assert.equal(requests, 1);
  globalThis.fetch = async (url, init) => {
    if (url.endsWith('/bba_party_identity')) return Response.json({ id: 'qa' });
    assert.ok(url.endsWith('/functions/v1/arcade-party'));
    assert.equal(init.headers.Authorization, 'Bearer ' + fakeJwt('anon'));
    return Response.json({ verified: true });
  };
  assert.deepEqual(await guest(req, res), { verified: true });
  assert.equal(status, 200);
});

test('coach simulates options without changing the table or firing a shot', async () => {
  const { advise } = await import('../party/coach.js');
  for (const mode of ['lanes', 'eight', 'nine']) {
    const { play } = room(2, mode),
      g = play();
    const before = structuredClone(g);
    const help = await advise(board(g));
    assert.ok(help?.reason.includes('Power'), mode);
    assert.deepEqual(before, g);
    assert.equal(await advise(board(g), () => true), null);
    const m = structuredClone(board(g));
    shoot(m, help.plan);
    while (m.phase === 'moving') step(m);
    if (mode === 'lanes') assert.equal(m.frames[0][0], help.rank);
    else assert.equal(m.inHand, false);
  }
});
