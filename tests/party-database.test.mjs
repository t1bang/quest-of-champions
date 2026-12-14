import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
test('referee and Postgres commit one revision, replay scores and qualify once', async (t) => {
  const db = new PGlite();
  const sql = readFileSync('supabase/migrations/20261214130300_arcade_parties.sql', 'utf8');
  await db.exec(`create role anon; create role authenticated; create role service_role;create schema bba_private;
create table bba_private.players(pid text primary key,name text,created_at timestamptz);
create function bba_private.authorized_player(b jsonb) returns bba_private.players language sql as $$select p from bba_private.players p where pid=b->>'pid' and b->>'key'='guest'$$;
insert into bba_private.players values ('a','Host',now()-interval '2 days'),('b','Guest',now());
${sql}`);
  let handler;
  const originalFetch = globalThis.fetch;
  t.after(async () => {
    globalThis.fetch = originalFetch;
    delete globalThis.Deno;
    await db.close();
  });
  globalThis.Deno = {
    env: {
      get: (key) =>
        ({
          SUPABASE_URL: 'https://qa.invalid',
          SUPABASE_SERVICE_ROLE_KEY: 'server-only',
          SUPABASE_ANON_KEY: 'guest-anon',
        })[key],
    },
    serve: (fn) => {
      handler = fn;
    },
  };
  await import('../supabase/functions/arcade-party/index.js');
  globalThis.fetch = async (url, { body, headers }) => {
    const data = JSON.parse(body);
    const auth = url.endsWith('identity');
    assert.equal(headers.apikey, auth ? 'guest-anon' : 'server-only');
    const params = auth
      ? [JSON.stringify(data.p_body)]
      : [
          data.p_code,
          data.p_actor,
          data.p_rev ?? null,
          data.p_state ? JSON.stringify(data.p_state) : null,
          data.p_ref ?? null,
          data.p_finish ?? [],
        ];
    const q = auth
      ? 'select public.bba_party_identity($1) result'
      : 'select public.bba_party_store($1,$2,$3,$4,$5,$6) result';
    const result = await db.query(q, params);
    return Response.json(result.rows[0].result);
  };
  let code;
  const send = async (pid, action, params = {}, status = 200, origin = 'https://bigbangarcade.com') => {
    const req = new Request('https://qa.invalid', {
      method: 'POST',
      headers: { Origin: origin, Authorization: 'Bearer eyJtest.test.test' },
      body: JSON.stringify({ pid, key: 'guest', code, action, ...params }),
    });
    const r = await handler(req);
    if (status === 403) {
      assert.equal(r.status, status);
      return;
    }
    const data = await r.json();
    assert.equal(r.status, status, JSON.stringify(data).slice(0, 160));
    return data;
  };
  await send('a', 'create', { key: 'not-a-guest' }, 400);
  await send('a', 'create', {}, 403, 'https://other.invalid');
  let r = await send('a', 'create');
  code = r.code;
  const other = await send('b', 'join', { ref: r.me.id });
  assert.equal(other.state.players.length, 2);
  await Promise.all([send('a', 'ready', { ready: true }), send('b', 'ready', { ready: true })]);
  await send('a', 'select', { mode: 'lanes' });
  r = await send('a', 'start');
  const shot = { aim: 0.01, power: 0.92, hook: 0 };
  while (!r.state.game.over) {
    const { turn, seq, id } = r.state.game;
    const player = turn ? 'b' : 'a';
    r = await send(player, 'shot', { seq, match: id, shot });
    await send(player, 'shot', { seq, match: id, shot }, 400);
  }
  assert.equal(r.state.game.seq, 12);
  console.log('PASS concurrent ready, 12 legitimate rolls, stale requests refused, shared result');
  const c = await send('b', 'join');
  assert.deepEqual(r.state.game, c.state.game);
  const challenge = await send('b', 'publish', { mode: 'bowling', shots: Array(6).fill(shot) });
  code = challenge.code;
  await send('b', 'answer', { shots: Array(6).fill(shot) }, 400);
  await send('a', 'answer', { shots: Array(6).fill(shot) });
  await send('a', 'answer', { shots: Array(6).fill(shot) });
  const aa = await send('a', 'profile'),
    bb = await send('b', 'profile');
  assert.equal(aa.me.points, 25);
  assert.equal(bb.me.points, 25);
  assert.equal(aa.me.friends, 1);
  console.log('PASS guest identity, reconnect, challenge replay, self-score blocked, idempotent +25/+25');
  await db.exec('set role anon');
  await assert.rejects(db.query('select * from bba_private.party_store'));
  await assert.rejects(db.query("select public.bba_party_store('TEST',gen_random_uuid())"));
  console.log('PASS unprivileged users cannot access private room records or commit state directly');
});
