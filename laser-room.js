import {
  advanceMatch,
  createMatch,
  tag,
  free,
  visible,
  distance,
  speed,
  seconds,
  winScore,
  pads,
} from './laser-arena.js?v=crew-1';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const codeFor = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => alphabet[n % 32]).join('');
export const cleanCode = (s) =>
  String(s || '')
    .toUpperCase()
    .replace(/[\s-]/g, '');
export const validCode = (s) => typeof s === 'string' && /^[A-HJ-NP-Z2-9]{10}$/.test(s);
const validId = (id) => typeof id === 'string' && /^[a-zA-Z0-9-]{6,48}$/.test(id);
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const bounded = (n, max) => Number.isFinite(n) && n >= 0 && n <= max;
const short = (s) =>
  (typeof s === 'string' ? s : '')
    .replace(/[^a-z0-9 _-]/gi, '')
    .trim()
    .slice(0, 14) || 'Player';
const teamOf = (roster) =>
  roster.filter((p) => !p.team).length <= roster.filter((p) => p.team).length ? 0 : 1;
const safeOutfit = (fit) => {
  const out = {};
  for (const slot of ['hat', 'eyes', 'shirt', 'pants', 'shoes', 'chain', 'belt', 'rings', 'fangs', 'hand']) {
    if (typeof fit?.[slot] === 'string' && /^[a-z0-9-]{1,32}$/.test(fit[slot])) out[slot] = fit[slot];
  }
  return out;
};
function person(id, profile, team) {
  return {
    id,
    team,
    name: short(profile?.name),
    av: {
      skin: integer(profile?.av?.skin, 0, 4) ? profile.av.skin : 2,
      hair: integer(profile?.av?.hair, 0, 4) ? profile.av.hair : 1,
      hc: integer(profile?.av?.hc, 0, 5) ? profile.av.hc : 0,
    },
    fit: safeOutfit(profile?.fit),
  };
}
function validRoster(list) {
  return (
    Array.isArray(list) &&
    list.length > 0 &&
    list.length <= 6 &&
    new Set(list.map((p) => p?.id)).size === list.length &&
    list.every((p) => validId(p?.id) && integer(p.team, 0, 1)) &&
    [0, 1].every((side) => list.filter((p) => p.team === side).length <= 3)
  );
}
export function hostGame(id, profile, side = 0) {
  return { id, roster: [person(id, profile, side)], state: null, seq: 0, inbox: new Map() };
}
export function chooseTeam(room, id, team) {
  const member = room.roster.find((p) => p.id === id);
  if (room.state || !member || !integer(team, 0, 1) || room.roster.filter((p) => p.team === team).length >= 3)
    return false;
  member.team = team;
  return true;
}
export function inputPacket(from, seq, life, pos, ray) {
  return {
    type: 'input',
    from,
    seq,
    life,
    x: Math.round(pos.x),
    z: Math.round(pos.z),
    ...(ray ? { ray } : {}),
  };
}
export function accept(room, msg, now) {
  if (!msg || !validId(msg.from) || msg.from === room.id) return false;
  const id = msg.from,
    m = room.state;
  const entry = room.inbox.get(id);
  if (msg.type === 'join' && !m && !entry && room.roster.length < 6) {
    const requested =
      integer(msg.side, 0, 1) && room.roster.filter((p) => p.team === msg.side).length < 3
        ? msg.side
        : teamOf(room.roster);
    room.roster.push(person(id, msg.profile, requested));
    room.inbox.set(id, { seen: now, seq: 0, move: now });
    return true;
  }
  if (!entry) return false;
  if (msg.type === 'leave') {
    remove(room, id);
    return true;
  }
  if (msg.type === 'team' && !m) return chooseTeam(room, id, msg.team);
  if (msg.type === 'join' || msg.type === 'beat') {
    entry.seen = now;
    return true;
  }
  if (msg.type !== 'input' || !m || m.done || !integer(msg.seq, 1, 1e7) || msg.seq <= entry.seq) return false;
  const p = m.players.find((p) => p.id === id);
  if (!p || p.bot || msg.life !== p.life) return false;
  entry.seen = now;
  entry.seq = msg.seq;
  if (m.countdown || p.down) return false;
  const limit = speed * (p.rush ? 1.5 : 1) * Math.min(0.6, Math.max(0.1, (now - entry.move) / 1000)) + 32;
  if (
    !Number.isFinite(msg.x) ||
    !Number.isFinite(msg.z) ||
    !free(msg.x, msg.z) ||
    distance(p, msg) > limit ||
    !visible(p, msg, 32, 32, 1)
  )
    return false;
  if (distance(p, msg) > 0) entry.move = now;
  p.x = msg.x;
  p.z = msg.z;
  if (msg.ray) tag(m, p, msg.ray);
  return true;
}
function remove(room, id) {
  room.inbox.delete(id);
  room.roster = room.roster.filter((p) => p.id !== id);
  const q = room.state?.players.find((p) => p.id === id);
  if (q) {
    q.bot = true;
    q.name = 'CPU';
    q.path = null;
  }
}
export function expire(room, now) {
  for (const [id, entry] of room.inbox) if (now - entry.seen > 6000) remove(room, id);
}

// The host owns the clock, tags, respawns, totals and pickups. Only the
// host sends state. Guests send position and aim on their own turns.
export function snapshot(room) {
  const m = room.state;
  const packet = { type: 'state', from: room.id, seq: ++room.seq, roster: room.roster };
  if (!m) return packet;
  packet.state = {
    time: m.time,
    countdown: m.countdown,
    score: m.score,
    done: m.done,
    pads: m.pads,
    players: m.players.map(
      ({ id, team, slot, bot, name, x, z, life, points, tags, best, streak, down, guard, rush, double }) => ({
        id,
        team,
        slot,
        bot,
        name,
        x: Math.round(x),
        z: Math.round(z),
        life,
        points,
        tags,
        best,
        streak,
        down,
        guard,
        rush,
        double,
      }),
    ),
    events: m.events.slice(-5),
  };
  return packet;
}
function goodEvent(e) {
  if (!e || !integer(e.seq, 1, 1e7) || typeof e.from !== 'string' || e.from.length > 48) return false;
  if (e.type === 'boost') return integer(e.pad, 0, pads.length - 1);
  return (
    ['tag', 'guard', 'miss'].includes(e.type) &&
    integer(e.team, 0, 1) &&
    [e.dx, e.dy, e.dz].every((n) => Number.isFinite(n) && Math.abs(n) < 1.01) &&
    free(e.x, e.z, 0) &&
    bounded(e.len, 5000) &&
    (e.type === 'miss' || typeof e.to === 'string') &&
    (e.type !== 'tag' || integer(e.gain, 1, 2))
  );
}
function goodState(m) {
  return (
    m &&
    bounded(m.time, seconds) &&
    bounded(m.countdown, 3) &&
    typeof m.done === 'boolean' &&
    Array.isArray(m.score) &&
    m.score.length === 2 &&
    m.score.every((n) => integer(n, 0, winScore + 1)) &&
    Array.isArray(m.pads) &&
    m.pads.length === pads.length &&
    m.pads.every((n) => bounded(n, 15)) &&
    Array.isArray(m.events) &&
    m.events.length <= 5 &&
    m.events.every(goodEvent) &&
    Array.isArray(m.players) &&
    m.players.length === 6 &&
    new Set(m.players.map((p) => p?.id)).size === 6 &&
    m.players.every(
      (p) =>
        p &&
        typeof p.id === 'string' &&
        p.id.length <= 48 &&
        integer(p.team, 0, 1) &&
        integer(p.slot, 0, 2) &&
        typeof p.bot === 'boolean' &&
        Number.isFinite(p.x) &&
        Number.isFinite(p.z) &&
        free(p.x, p.z, 0) &&
        integer(p.life, 0, 100) &&
        [p.tags, p.points, p.streak, p.best].every((n) => integer(n, 0, 50)) &&
        [p.rush, p.double, p.guard, p.down].every((n) => bounded(n, 8)),
    ) &&
    new Set(m.players.map((p) => p.team * 3 + p.slot)).size === 6
  );
}
export function readSnapshot(session, msg) {
  if (
    !msg ||
    msg.type !== 'state' ||
    !validId(msg.from) ||
    msg.from === session.id ||
    (session.host && session.host !== msg.from) ||
    !integer(msg.seq, 1, 1e7) ||
    msg.seq <= session.seq ||
    !validRoster(msg.roster) ||
    msg.roster[0].id !== msg.from
  )
    return null;
  if (!msg.roster.some((p) => p.id === session.id))
    return {
      error: msg.state
        ? 'This match has already started.'
        : msg.roster.length === 6
          ? 'All six places are taken.'
          : '',
    };
  if (
    msg.state &&
    (!goodState(msg.state) ||
      !msg.roster.every((member) =>
        msg.state.players.some((p) => p.id === member.id && p.team === member.team && !p.bot),
      ))
  )
    return null;
  if (session.playing && !msg.state) return null;
  session.seq = msg.seq;
  session.host = msg.from;
  const roster = msg.roster.map((p) => person(p.id, p, p.team));
  if (msg.state) {
    session.playing = true;
    for (const p of msg.state.players) p.name = short(p.name);
  }
  return { roster, state: msg.state || null };
}

// Only invited browsers subscribe to the disposable match channel. No
// public presence messages, account credentials or prize transactions.
export function connectTeam({
  sb,
  code,
  id,
  profile,
  hosting,
  side,
  onLobby,
  onFrame,
  onError,
  clock = () => performance.now(),
}) {
  if (!validCode(code)) throw Error('Check the room code.');
  const host = hosting ? hostGame(id, profile, side) : null;
  const guest = { id, seq: 0 };
  let closed = false,
    joined = false,
    last = clock(),
    lastPacket = last,
    seq = 0,
    sent = 0,
    timer;
  const ch = sb.channel('bba-laser-v1-' + code, { config: { broadcast: { self: false } } });
  function send(type, fields = {}) {
    if (joined && !closed)
      ch.send({ type: 'broadcast', event: 'team', payload: { type, from: id, ...fields } }).catch(() => {});
  }
  function fail(message) {
    if (closed) return;
    close();
    onError(message);
  }
  function close() {
    if (closed) return;
    if (joined) send(host ? 'close' : 'leave');
    closed = true;
    clearInterval(timer);
    Promise.resolve(sb.removeChannel(ch)).catch(() => {});
  }
  function sync() {
    onLobby(host.roster);
    send('state', snapshot(host));
  }
  function receive({ payload: msg }) {
    if (closed || !joined || !msg) return;
    if (host) {
      if (accept(host, msg, clock()) && !host.state && msg.type !== 'beat') sync();
    } else {
      if (guest.host && msg.from === guest.host && msg.type === 'close')
        return fail('The host ended this match.');
      const packet = readSnapshot(guest, msg);
      if (!packet) return;
      if (packet.error) return fail(packet.error);
      if (!packet.roster) return;
      lastPacket = clock();
      if (packet.state) onFrame(packet.state, packet.roster);
      else onLobby(packet.roster);
    }
  }
  function tick() {
    if (closed) return;
    const now = clock();
    if (!joined) {
      if (now - last > 9000) fail('Could not connect. Check your connection or play against bots.');
      return;
    }
    if (host) {
      const count = host.roster.length;
      expire(host, now);
      if (count !== host.roster.length && !host.state) sync();
      const m = host.state;
      if (m) {
        let dt = Math.min((now - last) / 1000, 0.6);
        while (dt > 0 && !m.done) {
          advanceMatch(m, Math.min(dt, 0.05));
          dt -= 0.05;
        }
        onFrame(m, host.roster);
        if (now - sent >= 140 || m.done) {
          send('state', snapshot(host));
          sent = now;
          if (m.done) {
            clearInterval(timer);
            timer = setTimeout(close, 900);
          }
        }
      } else if (now - sent > 1200) {
        send('state', snapshot(host));
        sent = now;
      }
    } else {
      if (now - lastPacket > 9000)
        return fail('Room unavailable. Check the code and keep the host in the game.');
      if (now - sent > 1200) {
        send(guest.host ? 'beat' : 'join', guest.host ? {} : { profile, side });
        sent = now;
      }
    }
    last = now;
  }
  ch.on('broadcast', { event: 'team' }, receive);
  timer = setInterval(tick, 50);
  ch.subscribe((status) => {
    if (closed) return;
    if (status === 'SUBSCRIBED') {
      joined = true;
      lastPacket = last = clock();
      if (host) sync();
      else send('join', { profile, side });
    } else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(status))
      fail('Party connection lost. Create a new room or play with bots.');
  });
  return {
    close,
    choose(team) {
      if (host) {
        if (chooseTeam(host, id, team)) sync();
      } else send('team', { team });
    },
    start() {
      if (host && joined && !closed && !host.state) {
        host.state = createMatch(host.roster);
        last = clock();
        onFrame(host.state, host.roster);
        send('state', snapshot(host));
      }
    },
    input(pos, life, ray) {
      if (host) return;
      send('input', inputPacket(id, ++seq, life, pos, ray));
    },
  };
}
