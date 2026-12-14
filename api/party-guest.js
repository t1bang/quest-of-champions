// Guest bridge for a project with anonymous Auth disabled. The ONLY deployment
// credential accepted here is the legacy anon-role JWT, never service_role.
// Forward to the fixed referee only after verifying the guest's existing profile.
import { SOCIAL_AUTH } from '../config.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const fail = (status, error) => res.status(status).json({ error });
  if (req.method !== 'POST') return fail(405, 'Use POST');
  const origin = req.headers?.origin;
  if (
    !['https://bigbangarcade.com', 'https://www.bigbangarcade.com'].includes(origin) ||
    origin !== 'https://' + req.headers.host
  )
    return fail(403, 'Use the arcade website');
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (
      !body ||
      typeof body !== 'object' ||
      JSON.stringify(body).length > 12000 ||
      !/^[0-9a-f]{16}$/.test(body.pid) ||
      !/^[0-9a-f]{32}$/.test(body.key)
    )
      return fail(400, 'Check your guest profile');
    const jwt = process.env.BBA_PARTY_ANON_JWT;
    if (!jwt || JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url')).role !== 'anon')
      return fail(503, 'Guest parties are unavailable. Try your arcade account.');
    const options = { method: 'POST', signal: AbortSignal.timeout(9500) };
    const check = await fetch(SOCIAL_AUTH.url + '/rest/v1/rpc/bba_party_identity', {
      ...options,
      headers: { apikey: SOCIAL_AUTH.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_body: { pid: body.pid, key: body.key } }),
    });
    if (!check.ok || !(await check.json())?.id) return fail(403, 'Check your guest profile');
    const response = await fetch(SOCIAL_AUTH.url + '/functions/v1/arcade-party', {
      ...options,
      headers: {
        apikey: SOCIAL_AUTH.key,
        'Content-Type': 'application/json',
        Origin: origin,
        Authorization: 'Bearer ' + jwt,
      },
      body: JSON.stringify(body),
    });
    return res.status(response.status).json(await response.json());
  } catch {
    return fail(503, 'Party service unavailable');
  }
}
