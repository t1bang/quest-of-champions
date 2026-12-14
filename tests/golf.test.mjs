// SPDX-License-Identifier: MIT
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { GAMES, MACHINES } from '../config.js';
import { GAME_SERVICES } from '../game-services.js';
import handler from '../api/arcade.js';
import {
  readCourse,
  buildHole,
  start,
  shot,
  plan,
  dist,
  label,
  TOUR,
  daily,
  frameAt,
  lieAt,
} from '../games/golf/engine.js';
import { decodeTerrain } from '../games/golf/landscape.js';
import { validSave, hint, scoreRound } from '../games/golf/round.js';
import { exportDraft, validDraft, newDraft } from '../games/golf/course-maker.js';

const root = new URL('../games/golf/', import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL(name + '.json', root), 'utf8'));
const list = read('courses/index');
const index = new Map(list.map((r) => [r.id, r]));

test('Golf is a single playable East Wing bay with a local launch target', () => {
  const games = [...GAMES, ...MACHINES].filter((g) => g.id === 'golf');
  assert.equal(games.length, 1);
  assert.ok(GAMES.includes(games[0]));
  const [g] = games;
  assert.equal(g.room, 'east');
  assert.equal(g.style, 'golf');
  assert.equal(g.play, 'games/golf/');
  for (const file of [g.play + 'index.html', g.art, ...g.shots])
    assert.ok(existsSync(new URL('../' + file, import.meta.url)));
  assert.equal(GAME_SERVICES.golf.progress, false);
  for (const [id, i] of TOUR) assert.ok(index.get(id).holes > i);
  assert.equal(new Set(TOUR.map((p) => p[0])).size, 5);
  assert.equal(index.get('DR097').tour, 'https://crcc.chuckcrawley.com/');
  assert.equal(index.get('ELM').tour, 'https://elmcrest.chuckcrawley.com/');
  assert.equal(index.get('DR097').sim, 'https://golf.chucksi.com/DR097/');
});

test('all indexed courses have distinct routes, correct scorecards and a winnable shot sequence', (t) => {
  assert.equal(list.length, index.size);
  assert.deepEqual(
    readdirSync(new URL('courses/', root))
      .filter((n) => n.endsWith('.json') && n !== 'index.json')
      .sort(),
    list.map((r) => r.id + '.json').sort(),
  );
  const seen = new Set();
  let holes = 0;
  for (const r of list) {
    assert.match(r.id, /^[A-Z0-9-]+$/);
    const raw = read('courses/' + r.id),
      c = readCourse(raw);
    if (!r.id.startsWith('COMM-')) c.terrain = decodeTerrain(read('terrain/' + r.id));
    for (const key of ['id', 'name', 'architect', 'place', 'notes', 'sim', 'tour'])
      assert.deepEqual(raw[key], r[key]);
    assert.equal(c.holes.length, r.holes);
    assert.equal(
      c.holes.reduce((a, h) => a + h.par, 0),
      r.par,
    );
    for (const dest of [r.sim, r.tour].filter(Boolean)) {
      const url = new URL(dest);
      assert.equal(url.protocol, 'https:');
      assert.ok(
        [
          'golf.chucksi.com',
          'elmcrest.chuckcrawley.com',
          'crcc.chuckcrawley.com',
          'architect-golf-preview.tinyprompters.workers.dev',
        ].includes(url.hostname),
      );
    }
    const key = JSON.stringify(c.holes.map((h) => h.line));
    assert.ok(!seen.has(key), r.id + ' duplicates another routing');
    seen.add(key);
    for (let i = 0; i < r.holes; i++) {
      const h = buildHole(c, i, r.id);
      assert.ok(Number.isFinite(h.rise));
      let s = start(h),
        last;
      for (let j = 0; j < h.par + 5 && !s.done; j++) {
        const { k, angle } = hint(h, s),
          { goal } = plan(h, s, k);
        last = shot(h, s, k, angle, goal);
        assert.ok(last.state.ball.every(Number.isFinite));
        assert.ok(dist(frameAt(last, 1).p, last.end) < 1e-6);
        s = last.state;
      }
      assert.ok(s.done && last.holed, r.id + ' #' + (i + 1) + ' hit the stroke limit');
      holes++;
    }
  }
  assert.ok(holes >= 6197);
  for (const id of ['DR303', 'DR115']) assert.ok(index.get(id).notes.includes('partial layout'));
  assert.ok(!index.has('DR250'));
  assert.match(index.get('DR252').notes.join(' '), /unconfirmed/);
  t.diagnostic(
    list.length + ' layouts, ' + holes + ' holes finished under standard wind with on-target inputs.',
  );
});

test('water, rough, bunkers, boundaries, the cup and the stroke limit have distinct outcomes', () => {
  const course = readCourse({
    version: 1,
    name: 'Island',
    holes: [
      {
        par: 4,
        line: [
          [0, 0],
          [400, 0],
        ],
      },
    ],
    water: [
      [
        [230, -12],
        [290, -12],
        [290, 12],
        [230, 12],
      ],
    ],
    bunker: [
      [
        [35, -5],
        [60, -5],
        [60, 5],
        [35, 5],
      ],
    ],
  });
  const h = buildHole(course, 0);
  h.wind.speed = 0;
  const s = start(h),
    r = shot(h, s, 0, 0, 1);
  assert.equal(r.lie, 'Water');
  assert.equal(r.state.strokes, 2);
  assert.equal(r.drop, true);
  assert.deepEqual(r.state.ball, s.ball);
  assert.ok(frameAt(r, 0.35).z > 0);
  assert.equal(lieAt(h, [50, 0]), 'Sand');
  assert.equal(lieAt(h, [100, 40]), 'Rough');
  assert.equal(shot(h, s, 0, Math.PI / 2, 1).lie, 'Out');
  const { k, angle } = hint(h, r.state);
  assert.equal(shot(h, r.state, k, angle, plan(h, r.state, k).goal).drop, false);
  const limit = shot(h, { ...s, strokes: 8 }, 0, 0, 1);
  assert.ok(limit.state.done && !limit.holed);
  assert.equal(limit.state.strokes, 9);
  const green = { ...s, ball: [398, 0], lie: 'Green', strokes: 2 };
  const putt = shot(h, green, 8, 0, plan(h, green, 8).goal);
  assert.ok(putt.holed);
  assert.equal(label(putt.state.strokes, h.par), 'Birdie');
  assert.throws(() => shot(h, putt.state, 8, 0, 1), /complete/);
});

test('daily challenge is reproducible, ignores order, and rejects practice, partial and stale results', () => {
  const day = '2026-12-13',
    route = daily(list, day);
  assert.deepEqual(route, daily([...list].reverse(), day));
  assert.equal(new Set(route.map(([id]) => id)).size, 3);
  const card = route.map(([id, i]) => {
    const par = read('courses/' + id).holes[i].par;
    return { id, i, par, strokes: par, holed: true };
  });
  const round = { ranked: true, day, route, card };
  assert.equal(scoreRound(round, route, day), 1000);
  for (const change of [
    { ranked: false },
    { day: '2026-12-12' },
    { local: true },
    { card: card.slice(1) },
    { route: TOUR },
    { card: [{ ...card[0], strokes: 0 }, ...card.slice(1)] },
    { card: [...card].reverse() },
  ]) {
    assert.equal(scoreRound({ ...round, ...change }, route, day), null);
  }
  const save = { ...round, title: 'Daily Three', card: card.slice(0, 1), state: null };
  assert.ok(validSave(save, index));
  for (const change of [
    { state: { ball: [null, 0], strokes: 1, lie: 'Fairway' } },
    { route: [['ELM', 18]] },
    { route: [['missing', 1]] },
    { card },
    { local: true },
    { card: [{ ...card[0], par: 999 }] },
  ])
    assert.equal(validSave({ ...save, ...change }, index), false);
});

test('the arcade API rejects invalid golf scores before contacting storage', async () => {
  for (const score of [0, 499, 1000.1, '500', 1601]) {
    let status, body;
    const res = {
      status(n) {
        status = n;
        return this;
      },
      json(data) {
        body = data;
      },
    };
    await handler({ method: 'POST', query: { a: 'earn' }, body: { game: 'golf', why: 'score', score } }, res);
    assert.equal(status, 400);
    assert.match(body.error, /Invalid golf score/);
  }
});

test('local courses accept the starter, discard links and reject malformed or oversized geometry', () => {
  const good = read('starter');
  assert.equal(readCourse({ ...good, tour: 'data:x', sim: 'https://example.org' }).sim, undefined);
  for (const bad of [
    null,
    {},
    { ...good, holes: [] },
    { ...good, holes: Array(37).fill(good.holes[0]) },
    {
      ...good,
      holes: [
        {
          line: [
            [0, 0],
            [0, 0],
          ],
          par: 4,
        },
      ],
    },
    {
      ...good,
      green: [
        [
          [0, 0],
          [0, 1],
          [Infinity, 0],
        ],
      ],
    },
    {
      ...good,
      holes: [
        {
          line: [
            [0, 0],
            [1, 100],
          ],
          par: 2,
          rise: 999,
        },
      ],
    },
    { ...good, water: [Array(2049).fill([0, 0])] },
  ]) {
    assert.throws(() => readCourse(bad));
  }
});

test('designer exports a playable 18-hole course, keeping adjacent hazards separate', () => {
  const draft = newDraft();
  assert.ok(validDraft(draft));
  assert.throws(() => exportDraft(draft), /tee/);
  draft.holes = Array.from({ length: 18 }, () => ({
    par: 4,
    marks: [
      { kind: 'route', xy: [205, 30] },
      { kind: 'route', xy: [230, 230] },
      { kind: 'route', xy: [205, 440] },
      { kind: 'water', xy: [152, 110] },
      { kind: 'bunker', xy: [209, 416] },
    ],
  }));
  const c = readCourse(JSON.parse(JSON.stringify(exportDraft(draft))));
  assert.equal(c.holes.length, 18);
  assert.equal(c.water.length, 18);
  for (let i = 0; i < 18; i++) {
    const h = buildHole(c, i);
    assert.equal(h.ground.water.length, 1);
    let s = start(h),
      res;
    while (!s.done) {
      const { k, angle } = hint(h, s);
      res = shot(h, s, k, angle, plan(h, s, k).goal);
      s = res.state;
    }
    assert.ok(res.holed);
  }
  draft.holes[1].marks[0].xy = [1, 690];
  assert.ok(!validDraft(draft));
});
