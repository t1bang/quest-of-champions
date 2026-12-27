// hub.t1bang.com, the Cloudflare Pages project "t1bang-hub".
// The hub's files live in hub/ and go out with the arcade at bigbangarcade.com/hub/. This passes them along, so a push to
// main updates the hub too. The hub from before December 2026 stays at /classic/.
const HUB = 'https://bigbangarcade.com/hub/', CLASSIC = 'https://cruizin.chucksi.com/hub/';
const POLICY = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; media-src data: blob:; manifest-src 'self'; connect-src 'self' https://tdjvnhuygpobdcmhlcms.supabase.co https://bba-hub-analyst.tinyprompters.workers.dev; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
export default {
  async fetch(request) {
    const url = new URL(request.url); if (!['GET', 'HEAD'].includes(request.method)) return new Response('Not allowed', { status: 405 });
    if (url.pathname === '/classic') return Response.redirect(url.origin + '/classic/', 302);
    const classic = url.pathname.startsWith('/classic/'), base = classic ? CLASSIC : HUB, to = new URL(base + url.pathname.slice(classic ? 9 : 1) + url.search);
    if (!to.href.startsWith(base)) return new Response('Not found', { status: 404 });
    const ask = new Headers(); for (const k of ['accept', 'if-none-match', 'if-modified-since']) if (request.headers.has(k)) ask.set(k, request.headers.get(k));
    const r = await fetch(to, { method: request.method, headers: ask, redirect: 'follow' }), h = new Headers();
    for (const k of ['content-type', 'etag', 'last-modified']) if (r.headers.has(k)) h.set(k, r.headers.get(k));
    h.set('cache-control', r.ok || r.status === 304 ? 'private, no-cache' : 'no-store'); h.set('x-robots-tag', 'noindex, nofollow'); h.set('x-content-type-options', 'nosniff'); h.set('referrer-policy', 'strict-origin-when-cross-origin'); h.set('strict-transport-security', 'max-age=31536000');
    if (!classic) h.set('content-security-policy', POLICY);
    return new Response([204, 304].includes(r.status) || request.method === 'HEAD' ? null : r.body, { status: r.status, headers: h });
  },
};
