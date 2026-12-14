// SPDX-License-Identifier: MIT
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  readCourse,
  buildHole,
  start,
  shot,
  setup,
  greenRead,
  frameAt,
  plan,
  dist,
} from '../games/golf/engine.js';
import { decodeTerrain } from '../games/golf/landscape.js';
import { newMatch, play, winners, validRoute, validShot } from '../games/golf/match.js';
import { roomCode, validCode, cleanCode, Room } from '../games/golf/room.js';
import { grip, Swing, baseline } from '../games/golf/swing.js';
import { webcam } from '../games/golf/webcam.js';

const route = [
  ['TEST', 0],
  ['TEST', 1],
];
const catalog = new Map([['TEST', { holes: 2 }]]);
function hole(i = 0) {
  const course = readCourse({
    name: 'Training',
    version: 1,
    holes: [0, 1].map(() => ({
      line: [
        [0, 0],
        [300, 0],
      ],
      par: 4,
    })),
  });
  const h = buildHole(course, i, 'TEST');
  h.wind.speed = 0;
  return h;
}
const turn = (m, k = 0, power = 1) => ({
  seq: m.seq,
  by: m.players[m.turn].id,
  k,
  angle: 0,
  power,
  offset: 0,
  style: 'normal',
});

test('a four-player round skips finished players, alternates the opening tee and rejects duplicate shots', () => {
  const m = newMatch(
    ['A', 'B', 'C', 'D'].map((id) => ({ id })),
    route,
  );
  const h = hole(),
    v = turn(m);
  assert.equal(play(m, h, { ...v, by: 'B' }), null);
  assert.equal(play(m, h, { ...v, offset: Infinity }), null);
  assert.equal(play(m, hole(1), v), null);
  assert(play(m, h, v));
  assert.equal(play(m, h, v), null);
  assert.equal(m.turn, 1);
  assert.equal(m.states[1], undefined);
  play(m, h, turn(m, 7, 0.2));
  while (!m.finished) {
    const current = hole(m.index);
    const s = m.states[m.turn] || start(current),
      { k, angle } = setup(current, s);
    if (m.index === 0 && m.cards[0].length) assert.notEqual(m.turn, 0);
    if (m.index === 1 && !m.states.length) assert.equal(m.turn, 1);
    assert(play(m, current, { ...turn(m, k, plan(current, s, k).goal), angle }));
    assert(m.seq < 60);
  }
  assert.deepEqual(
    m.cards.map((c) => c.length),
    [2, 2, 2, 2],
  );
  assert.deepEqual(
    winners(m).map((p) => p.id),
    ['A', 'C', 'D'],
  );
  assert.equal(play(m, h, turn(m)), null);
});

test('room inputs reject invalid courses, numeric overflow and unknown shot types', () => {
  assert(validRoute(route, catalog));
  assert(validCode(cleanCode(roomCode().toLowerCase())));
  assert(!validCode('BAD-CODE'));
  assert(!validCode('/'.repeat(12)));
  for (const r of [[], [['TEST', 2]], [['../TEST', 1]], [['local', 0]], [['TEST', 0.5]], null])
    assert(!validRoute(r, catalog));
  const v = { k: 1, angle: 1, power: 1, offset: 0, style: 'punch' };
  assert(validShot(v));
  for (const change of [
    { style: '__proto__' },
    { k: 9 },
    { angle: Infinity },
    { offset: NaN },
    { power: 1.1 },
  ])
    assert(!validShot({ ...v, ...change }));
});

test('invite room converges after a missed broadcast and repeated guest input', async () => {
  const endpoints = new Map();
  let skip = false;
  const transport = async (code, recv, status) => {
    endpoints.set(recv, code);
    status('SUBSCRIBED');
    return {
      send(p) {
        if (skip && p.type === 'sync') {
          skip = false;
          return;
        }
        for (const [peer, c] of endpoints) if (peer !== recv && code === c) peer(structuredClone(p));
      },
      close() {
        endpoints.delete(recv);
      },
    };
  };
  function join(name, code) {
    let m;
    const room = new Room({
      name,
      code,
      catalog,
      route,
      waiting() {},
      fail: assert.fail,
      begin: (r) => (m = newMatch(r.players, r.route)),
      canPlay: (id, seq) => m.seq === seq && m.players[m.turn].id === id,
      update: (log) => {
        while (m.seq < log.length) assert(play(m, hole(m.index), log[m.seq]));
      },
    });
    room.state = () => m;
    return room;
  }
  const host = join('A'),
    guest = join('B', host.code);
  try {
    await host.open(transport);
    await guest.open(transport);
    assert(host.start());
    const bad = turn(host.state());
    assert(!guest.submit(bad));
    assert(!host.commit(guest.me, { ...bad, by: guest.me }));
    skip = true;
    assert(host.submit(bad));
    assert.equal(guest.state().seq, 0);
    guest.pulse();
    assert.equal(guest.state().seq, 1);
    const v = turn(guest.state());
    assert(guest.submit(v));
    host.receive({ type: 'submit', from: guest.me, move: v });
    assert.equal(host.state().seq, 2);
    assert.deepEqual(guest.state(), host.state());
  } finally {
    host.close(false);
    guest.close(false);
  }
});

test('shape affects flight, wind and roll, and a roll through water costs a stroke', () => {
  const h = hole(),
    s = start(h);
  h.wind = { speed: 10, angle: Math.PI / 2 };
  const low = shot(h, s, 0, 0, 0.9, 0, 'punch'),
    high = shot(h, s, 0, 0, 0.9, 0, 'loft');
  assert(low.height < high.height);
  assert(low.end[1] < high.end[1]);
  assert(dist(low.land, low.end) > dist(high.land, high.end));
  h.wind.speed = 0;
  h.ground.water = [
    [
      [252, -2],
      [258, -2],
      [258, 2],
      [252, 2],
    ],
  ];
  const r = shot(h, s, 0, 0, 1);
  assert(r.drop);
  assert.equal(r.state.strokes, 2);
  assert.deepEqual(r.state.ball, s.ball);
  assert(r.end[0] >= 252 && r.end[0] < 258);
});

test('green break affects the path and the suggested aim compensates', () => {
  const h = hole(),
    s = { ...start(h), lie: 'Green', ball: [285, 0] };
  h.terrain = { height: ([x, y]) => (x + y) * 0.035 };
  const { breakYards, pace } = greenRead(h, s);
  assert(breakYards < -0.4 && pace < 1);
  const { angle, k } = setup(h, s);
  assert.equal(k, 8);
  assert(angle > 0);
  const { goal } = plan(h, s, k);
  assert(!shot(h, s, k, 0, goal).holed);
  const r = shot(h, s, k, angle, goal);
  assert(r.holed);
  assert(frameAt(r, 0.4).p[1] > 0.1);
  assert.deepEqual(frameAt(r, 1).p, h.pin);
  assert.throws(() => decodeTerrain({ x: 0, y: 0, w: 2, h: 2, step: 1, z: '', trees: '' }), /Truncated/);
});

const pose = (x, y = 0) => {
  const p = [];
  for (const [id, a, b] of [
    [11, -0.1, 0.25],
    [12, 0.1, 0.25],
    [23, -0.07, 0.55],
    [24, 0.07, 0.55],
    [15, 0.225 * x - 0.015, 0.55 + 0.3 * y],
    [16, 0.225 * x + 0.015, 0.55 + 0.3 * y],
  ])
    p[id] = { x: 0.5 + a, y: b, visibility: 0.96 };
  return p;
};
function sequence(sign = 1, size = 1) {
  return [...Array(12).fill(0), 0.23, 0.45, 0.75, 0.97, 1, 0.95, 0.71, 0.3, 0.07, -0.15, -0.4, -0.6].map(
    (x) => pose(x * sign * size),
  );
}
test('a stable address, backswing and impact work in either direction and at putt scale', () => {
  for (const side of [1, -1])
    for (const putt of [false, true]) {
      const detector = new Swing({ putt }),
        a = sequence(side, putt ? 0.26 : 1);
      const shots = [...a, ...a].map((p, i) => detector.frame(i * 50, grip(p))).filter(Boolean);
      assert.equal(shots.length, 1);
      assert(shots[0].power > 0.65 && shots[0].power <= 1);
    }
  const lost = pose(0);
  lost[15].visibility = 0.2;
  assert.equal(grip(lost), null);
  assert.equal(grip([]), null);
  assert.equal(baseline([0.9, 2.5, 0.81]), 0.9);
});
test('partial motion, tracking gaps, one-hand movement and jitter never take a stroke', () => {
  for (const a of [
    sequence().slice(12),
    sequence().map((p, i) => (i >= 16 && i <= 20 ? [] : p)),
    sequence(1, 0.06),
    sequence().map((p) => {
      p[16].x = 0.94;
      return p;
    }),
  ]) {
    const d = new Swing();
    assert.equal(a.map((p, i) => d.frame(i * 60, grip(p))).filter(Boolean).length, 0);
  }
});

test('calibration is score-free, one arm yields one shot, hidden tabs and late permissions stop the stream', async (t) => {
  const doc = new EventTarget();

  const stubs = { document: doc, window: Object.assign(new EventTarget(), { isSecureContext: true }) };
  let cameraCalls = 0,
    stops = 0,
    closes = 0,
    frame,
    late,
    failModel = false,
    point;
  const stream = {
    getTracks: () => [
      {
        stop() {
          stops++;
        },
      },
    ],
    getVideoTracks: () => [new EventTarget()],
  };
  const mediaDevices = {
    getUserMedia: async (options) => {
      assert.equal(options.audio, false);
      cameraCalls++;
      if (cameraCalls === 2) return new Promise((resolve) => (late = resolve));
      if (cameraCalls === 3) throw Object.assign(Error(), { name: 'NotAllowedError' });
      return stream;
    },
  };
  const video = {
    play: async () => {},
    videoWidth: 640,
    videoHeight: 480,
    readyState: 4,
    requestVideoFrameCallback: (cb) => {
      frame = cb;
      return 1;
    },
    cancelVideoFrameCallback: () => {},
  };
  const canvas = { getContext: () => new Proxy({}, { get: () => () => {} }) };
  const nodes = {
    liveCam: { querySelector: (k) => (k === 'video' ? video : canvas) },
    phase: {},
    camera: {},
    camOff: {},
    arm: { blur() {} },
  };
  const saved = {};
  for (const [k, v] of Object.entries({ ...stubs, navigator: { mediaDevices } })) {
    saved[k] = Object.getOwnPropertyDescriptor(globalThis, k);
    Object.defineProperty(globalThis, k, { configurable: true, value: v });
  }
  t.after(() => {
    for (const [k, v] of Object.entries(saved)) {
      if (v) Object.defineProperty(globalThis, k, v);
      else delete globalThis[k];
    }
  });
  let scale,
    shots = 0,
    clock = 0,
    message;
  const cam = webcam({
    $: (k) => nodes[k],
    getShot: () => ({ putt: false, goal: 1 }),
    read: () => scale,
    save: (x) => (scale = x),
    notify: (s) => (message = s),
    hit() {
      shots++;
    },
    modelLoader: async () => {
      if (failModel) throw Error();
      return {
        detectForVideo: () => ({ landmarks: [point] }),
        close() {
          closes++;
        },
      };
    },
  });
  const swing = () => {
    for (const p of sequence()) {
      point = p;
      video.currentTime = ++clock / 20;
      frame(clock * 50);
    }
  };
  await cam.open(true);
  swing();
  swing();
  swing();
  assert.equal(shots, 0);
  assert(Math.abs(scale - 1) < 0.001);
  nodes.arm.onclick();
  swing();
  swing();
  assert.equal(shots, 1);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert(!cam.active());
  assert.equal(stops, 1);
  doc.hidden = false;
  const pending = cam.open();
  await Promise.resolve();
  cam.stop();
  late(stream);
  await pending;
  assert.equal(stops, 2);
  await cam.open();
  assert.match(message, /blocked/);
  assert(!cam.active());
  assert.equal(closes, 3);
  failModel = true;
  await cam.open();
  assert.equal(cameraCalls, 3);
  assert(!cam.active());
});
