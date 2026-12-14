import { test } from 'node:test';
import assert from 'node:assert/strict';

// Run the actual menu, input, clock, score bridge and restart code in isolation.
// A deterministic clock avoids waiting through two full 30-second turns.
test('Rack Rush, replay and passing rounds never submit to the solo leaderboard', async (t) => {
  const saved = new Map([['slam-muted', '1']]),
    messages = [],
    elements = new Map(),
    events = new Map();
  const gradient = { addColorStop() {} };
  const context = new Proxy(
    {},
    { get: (_target, key) => (String(key).startsWith('create') ? () => gradient : () => {}) },
  );
  function element(id) {
    if (!elements.has(id)) elements.set(id, { id, dataset: {}, focus() {}, getContext: () => context });
    return elements.get(id);
  }
  let now = 0,
    frame;
  const globals = {
    window: {},
    parent: {
      postMessage(data, origin) {
        assert.equal(origin, 'https://arcade.test');
        messages.push(data);
      },
    },
    location: { search: '', origin: 'https://arcade.test' },
    matchMedia: () => ({ matches: false }),
    document: {
      createElement: () => element('surface'),
      getElementById: element,
      hasFocus: () => false,
      addEventListener: (key, fn) => events.set(key, fn),
    },
    localStorage: { getItem: (key) => saved.get(key), setItem: (key, value) => saved.set(key, value) },
    innerWidth: 390,
    innerHeight: 744,
    devicePixelRatio: 1,
    performance: { now: () => now },
    requestAnimationFrame: (callback) => {
      frame = callback;
    },
    addEventListener: (key, fn) => events.set(key, fn),
  };
  for (const [key, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else delete globalThis[key];
    });
  }
  await import('../games/basketball-slam/slam.js');
  const step = (ms) => {
    now += ms;
    frame(now);
  };
  const click = (id) => element(id).onclick();
  const shoot = () => element('court').onpointerdown({ isPrimary: true, button: 0, preventDefault() {} });
  const title = () => element('title').textContent;
  const posts = () => messages.filter((msg) => msg.bba === 'score');
  assert.equal(title(), 'BASKETBALL SLAM');
  click('rack');
  globalThis.innerWidth = 245;
  globalThis.innerHeight = 431;
  events.get('resize')();
  shoot();
  step(1000);
  assert.equal(element('announcement').textContent, '+1   SWISH! · 1 point');
  click('pause');
  step(60000);
  assert.equal(title(), 'TIMEOUT');
  click('primary');
  for (let i = 1; i < 25; i++) {
    assert.equal(element('menu').hidden, true);
    shoot();
    step(1000);
  }
  assert.equal(title(), 'NEW RACK RECORD');
  const record = saved.get('slam-racks-best');
  assert.ok(record > 0);
  assert.equal(saved.has('slam-best'), false);
  assert.equal(element('breakdown').innerHTML.match(/<span>/g).length, 5);
  click('primary');
  step(31000);
  assert.equal(element('menu').hidden, true);
  assert.equal(element('breakdown').hidden, true);
  click('pause');
  click('secondary');
  assert.equal(title(), 'BASKETBALL SLAM');
  assert.match(element('record').textContent, new RegExp('Best ' + record + '/30'));
  click('secondary');
  shoot();
  step(31000);
  assert.equal(title(), 'PASS TO PLAYER 2');
  click('primary');
  step(31000);
  assert.equal(title(), 'PLAYER 1 WINS');
  assert.deepEqual(posts(), []);
  click('secondary');
  click('primary');
  shoot();
  step(31000);
  assert.equal(title(), 'FINAL BUZZER');
  assert.equal(saved.get('slam-best'), 2);
  assert.equal(saved.get('slam-racks-best'), record);
  assert.deepEqual(posts(), [{ bba: 'score', v: 1, game: 'bslam', score: 2 }]);
});
