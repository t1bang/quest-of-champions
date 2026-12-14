// SPDX-License-Identifier: MIT
import { validRoute, validShot, playerName } from './match.js';
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const roomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => alphabet[n % 32]).join('');
export const validCode = (c) => typeof c === 'string' && /^[A-HJ-NP-Z2-9]{12}$/.test(c);
export const cleanCode = (c) =>
  String(c || '')
    .replace(/[\s-]/g, '')
    .toUpperCase();

// A transient channel for a trusted group of friends. No accounts, public
// matchmaking, ranked scores, database writes, video or pose landmarks.
export async function connect(code, receive, status) {
  if (!validCode(code)) throw Error('Invalid invite');
  const [{ createClient }, { SOCIAL_AUTH }] = await Promise.all([
    import('../../vendor/supabase.js'),
    import('../../config.js'),
  ]);
  const sb = createClient(SOCIAL_AUTH.url, SOCIAL_AUTH.key, {
    auth: {
      storageKey: 'golf-' + crypto.randomUUID(),
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const channel = sb.channel('bba-golf-v2-' + code, { config: { broadcast: { self: false, ack: true } } });
  channel.on('broadcast', { event: 'golf' }, ({ payload }) => receive(payload)).subscribe(status);
  return {
    async send(packet) {
      try {
        return (await channel.send({ type: 'broadcast', event: 'golf', payload: packet })) === 'ok';
      } catch {
        return false;
      }
    },
    async close() {
      try {
        await sb.removeChannel(channel);
      } finally {
        sb.realtime.disconnect();
      }
    },
  };
}
const validId = (id) => typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id);
function roster(players) {
  return (
    Array.isArray(players) &&
    players.length >= 1 &&
    players.length <= 4 &&
    players.every(
      (p, i) => validId(p?.id) && typeof p.name === 'string' && playerName(p.name, i) === p.name,
    ) &&
    new Set(players.map((p) => p.id)).size === players.length
  );
}
export class Room {
  constructor({ code, name, route, catalog, waiting, begin, update, fail, canPlay }) {
    this.host = !code;
    this.code = code || roomCode();
    this.me = crypto.randomUUID();
    this.name = playerName(name, this.host ? 0 : 1);
    this.route = route;
    this.catalog = catalog;
    this.waiting = waiting;
    this.begin = begin;
    this.update = update;
    this.fail = fail;
    this.canPlay = canPlay;
    this.hostId = this.host ? this.me : null;
    this.players = this.host ? [{ id: this.me, name: this.name }] : [];
    this.log = [];
    this.seen = new Map();
    this.last = Date.now();
    this.started = false;
  }
  async open(transport = connect) {
    try {
      this.connection = await transport(
        this.code,
        (p) => this.receive(p),
        (status) => {
          if (this.closed) return;
          this.connected = status === 'SUBSCRIBED';
          if (this.connected) queueMicrotask(() => this.pulse());
        },
      );
      if (this.closed) {
        await this.connection.close();
        return;
      }
      this.timer = setInterval(() => this.pulse(), 3600);
      this.pulse();
    } catch {
      this.end('Online play is unavailable. Try pass-and-play.');
    }
  }
  send(type, fields = {}) {
    if (this.closed || !this.connection || !this.connected) return;
    return this.connection.send({ type, from: this.me, ...fields });
  }
  sync() {
    this.send('sync', { players: this.players, route: this.route, started: this.started, log: this.log });
  }
  start() {
    if (!this.host || this.players.length < 2 || this.started || !this.connected) return false;
    this.started = true;
    this.sync();
    this.begin(this);
    return true;
  }
  pulse() {
    if (this.closed || !this.connection) return;
    const now = Date.now();
    if (!this.connected) {
      this.offlineAt ??= now;
      if (now - this.offlineAt > 26000) this.end('Lost connection to the group.');
      return;
    }
    this.offlineAt = null;
    if (this.host) {
      for (const p of this.players.slice(1)) {
        if (now - this.seen.get(p.id) > 55000) this.depart(p.id);
      }
      if (!this.started) {
        this.waiting(this);
        this.sync();
      } else this.send('beat', { seq: this.log.length });
    } else {
      if (now - this.last > (this.hostId ? 55000 : 18500)) {
        this.end('Room unavailable. Check the code and keep the host online.');
        return;
      }
      this.send('join', { name: this.name, seq: this.log.length, started: this.started });
      if (this.pending) this.send('submit', { move: this.pending });
    }
  }
  depart(id) {
    if (!this.players.some((p) => p.id === id)) return;
    if (this.started) {
      this.end('A player left the match.');
      return;
    }
    this.players = this.players.filter((p) => p.id !== id);
    this.seen.delete(id);
    this.sync();
    this.waiting(this);
  }
  submit(move) {
    if (
      !this.started ||
      this.closed ||
      this.pending ||
      !validShot(move) ||
      move.seq !== this.log.length ||
      move.by !== this.me
    )
      return false;
    if (this.host) return this.commit(this.me, move);
    this.pending = move;
    this.send('submit', { move });
    return true;
  }
  commit(id, v) {
    if (
      !this.started ||
      !validShot(v) ||
      v.by !== id ||
      v.seq !== this.log.length ||
      !this.canPlay(id, v.seq)
    )
      return false;
    const { by, seq, k, angle, power, offset, style } = v;
    this.log.push({ by, seq, k, angle, power, offset, style });
    this.sync();
    this.update(this.log);
    return true;
  }
  receive(p) {
    if (this.closed || !validId(p?.from) || p.from === this.me) return;
    const { type, from } = p;
    if (this.host) {
      const member = this.players.some((q) => q.id === from);
      if (type === 'join') {
        if (!member) {
          if (this.started || this.players.length >= 4) {
            this.send('full', { to: from });
            return;
          }
          if (typeof p.name !== 'string' || p.name.length > 16) return;
          this.players.push({ id: from, name: playerName(p.name, this.players.length) });
          this.waiting(this);
        }
        this.seen.set(from, Date.now());
        if (!member || p.seq !== this.log.length || p.started !== this.started) this.sync();
      } else if (member && type === 'bye') this.depart(from);
      else if (member && type === 'submit') this.commit(from, p.move);
      return;
    }
    if (this.hostId && from !== this.hostId) return;
    if (type === 'full' && p.to === this.me) return this.end('This room is full or already playing.');
    if (type === 'bye' && from === this.hostId) return this.end('The host closed the room.');
    if (type === 'beat' && from === this.hostId) {
      this.last = Date.now();
      if (p.seq !== this.log.length || !this.started)
        this.send('join', { name: this.name, seq: this.log.length, started: this.started });
      return;
    }
    if (
      type !== 'sync' ||
      !roster(p.players) ||
      p.players[0].id !== from ||
      !p.players.some((q) => q.id === this.me) ||
      !validRoute(p.route, this.catalog) ||
      !Array.isArray(p.log) ||
      p.log.length > p.route.length * 48 ||
      p.log.length < this.log.length ||
      typeof p.started !== 'boolean' ||
      (p.started && p.players.length < 2) ||
      (!p.started && (p.log.length || this.started))
    )
      return;
    if (
      this.started &&
      (JSON.stringify(this.players) !== JSON.stringify(p.players) ||
        JSON.stringify(this.route) !== JSON.stringify(p.route))
    )
      return;
    if (!p.log.every((v, j) => validShot(v) && v.seq === j && p.players.some((q) => q.id === v.by))) return;
    this.hostId = from;
    this.players = p.players;
    this.route = p.route;
    this.last = Date.now();
    const fresh = !this.started && p.started;
    this.started = p.started;
    this.log = p.log;
    if (this.pending && this.pending.seq < this.log.length) this.pending = null;
    if (fresh) this.begin(this);
    if (this.started) this.update(this.log);
    else this.waiting(this);
  }
  end(message) {
    if (this.closed) return;
    this.close();
    this.fail(message);
  }
  close(tell = true) {
    if (this.closed) return;
    const sent = tell && this.send('bye');
    this.closed = true;
    clearInterval(this.timer);
    Promise.resolve(sent)
      .finally(() => this.connection?.close())
      .catch(() => {});
  }
}
