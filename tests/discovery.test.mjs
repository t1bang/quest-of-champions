import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../config.js';
import { TITLES } from '../encore.js';
import { matches, filterPicks, selections } from '../discovery.js';

const catalog = [
  ...GAMES,
  ...Object.entries(TITLES).map(([id, title]) => ({ id, title })),
  { id: 'hockey', title: 'AIR HOCKEY', group: 'Arcade Physics' },
];
function mock() {
  const map = new Map();
  return {
    get: (key) => structuredClone(map.get(key)),
    set: (key, value) => map.set(key, structuredClone(value)),
  };
}
test('alias, room and genre search handle punctuation, case and multiple terms', () => {
  for (const [query, id] of [
    ['AirHockey', 'hockey'],
    ['piano', 'keys88'],
    ['PHYSICS puck', 'hockey'],
    ['sports Hoops', 'bslam'],
    ['elmcrest', 'golf'],
    ['T1 vÉrsus', 'vendetta'],
    ['drum-set', 'kit'],
  ]) {
    assert.deepEqual(
      catalog.filter((item) => matches(query, item)).map((g) => g.id),
      [id],
    );
  }
  assert.equal(catalog.filter((g) => matches('  ', g)).length, catalog.length);
  assert.equal(
    catalog.some((g) => matches('catapult', g)),
    false,
  );
});
test('one favorite per game, isolated by player, with stable recent order and a max of eight', () => {
  const store = mock();
  const guest = selections(store, null, catalog);
  assert.ok(guest.toggle('bslam'));
  assert.ok(!guest.toggle('fake'));
  assert.equal(guest.recent.length, 0);
  for (const game of GAMES) guest.played(game.id);
  guest.played('bslam');
  guest.played('bslam');
  guest.played('unknown');
  const fresh = selections(store, null, catalog);
  assert.equal(fresh.recent.length, 8);
  assert.equal(new Set(fresh.recent).size, 8);
  assert.equal(fresh.recent[0], 'bslam');
  assert.deepEqual(
    filterPicks(catalog, fresh, 'recent', 'sports').map((g) => g.id),
    ['bslam', 'golf'],
  );
  assert.deepEqual(
    filterPicks(catalog, fresh, 'favorites', 'hoops').map((g) => g.id),
    ['bslam'],
  );
  const player = selections(store, 'account', catalog);
  assert.equal(player.favorites.size, 0);
  assert.equal(player.recent.length, 0);
  assert.ok(fresh.toggle('bslam'));
  assert.equal(fresh.favorites.size, 0);
});
test('unknown saved items, malformed storage, and disabled persistence never break browsing', () => {
  const store = mock();
  store.set('bba-picks-v1:guest', { favorites: '?', recent: [null, 'script', 'hockey', 'hockey', 123] });
  assert.deepEqual(selections(store, '', catalog).recent, ['hockey']);
  const readOnly = selections({ get: () => null, set: () => {} }, '', catalog);
  assert.equal(readOnly.toggle('hockey'), false);
  assert.equal(filterPicks(catalog, readOnly, 'favorites', '').length, 1);
});
