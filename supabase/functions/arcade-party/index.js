import { apply, create, code } from './room.js';
// Keep verify_jwt enabled. A valid gateway token is required even for guests.
// Only explicitly configured browser origins receive access.
const origins = (
  Deno.env.get('ARCADE_PARTY_ORIGINS') || 'https://bigbangarcade.com,https://www.bigbangarcade.com'
)
  .split(',')
  .map((x) => x.trim());
const common = {
  Vary: 'Origin',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};

const url = Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/';
const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const anon = Deno.env.get('SUPABASE_ANON_KEY');
async function rpc(method, body, user) {
  const key = user ? anon : service;
  const response = await fetch(url + method, {
    method: 'POST',
    headers: { apikey: key, Authorization: user || 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    if (user) throw Error('Check your player name or sign in again');
    if (response.status === 400) throw Error('Wait a few seconds and retry');
    throw Error('Party service unavailable');
  }
  return response.json();
}
Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  if (!origin || !origins.includes(origin)) return new Response(null, { status: 403 });
  const headers = { ...common, 'Access-Control-Allow-Origin': origin };
  const reply = (x, status = 200) => Response.json(x, { headers, status });
  const failure = (error, status = 400) => reply({ error }, status);
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return failure('Use POST', 405);
  try {
    if (+req.headers.get('content-length') > 12000) return failure('Request too large');
    const text = await req.text();
    if (text.length > 12000) return failure('Request too large');
    const cmd = JSON.parse(text);
    // Authorize with the existing player function using an unprivileged request.
    // Supabase sessions use JWT, guests prove their pid + key. Never trust a client-supplied id.
    const token = req.headers.get('authorization') || '';
    if (!/^Bearer eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return failure('Missing session', 401);
    const u = await rpc(
      'bba_party_identity',
      { p_body: { pid: cmd.pid, key: cmd.key } },
      cmd.key ? 'Bearer ' + anon : token,
    );
    if (!u?.id) return failure('Choose a nickname', 401);
    if (cmd.action === 'profile') return reply({ me: u });
    const fresh = ['create', 'publish'].includes(cmd.action);
    const room = fresh ? code() : cmd.code;
    if (typeof room !== 'string' || !/^[A-Z2-9]{9}$/.test(room))
      return failure('Enter a nine-character code');
    const db = (params = {}) => rpc('bba_party_store', { p_code: room, p_actor: u.id, ...params });
    for (let retry = 0; retry < 5; retry++) {
      const row = fresh ? { rev: 0, state: create(u, cmd, Date.now()) } : await db();
      if (!row || row.state.closed) return failure('Invite expired or closed', 404);
      const r = row.state;
      const out = fresh ? { changed: true } : apply(r, u, cmd, Date.now());
      const written = out.changed
        ? await db({ p_rev: row.rev, p_state: r, p_ref: out.ref, p_finish: out.finish || [] })
        : row;
      if (!written) continue;
      if (cmd.action === 'leave') return reply({ left: true });
      delete r.blocked;
      return reply({
        code: room,
        me: u,
        rev: written.rev,
        state: cmd.action === 'sync' && cmd.rev === written.rev ? null : r,
      });
    }
    return failure('Room busy · try again', 409);
  } catch (e) {
    return failure(e instanceof SyntaxError ? 'Malformed request' : e.message || 'Party service unavailable');
  }
});
