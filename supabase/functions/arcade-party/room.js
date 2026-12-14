import { check, startMatch, takeTurn, verifyRun, modes } from '../../../party/rules.js';

export function code() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(9)), (x) => abc[x % 32]).join('');
}
function member(u, now) {
  return { id: u.id, name: u.name, friends: u.friends, seen: now, ready: false, vote: '' };
}
export function create(u, cmd, now) {
  const host = member(u, now);
  if (cmd.action === 'publish') {
    const score = verifyRun(cmd.mode, cmd.shots);
    return { type: 'challenge', owner: host, mode: cmd.mode, score, results: [], created: now };
  }
  return {
    type: 'room',
    host: u.id,
    players: [host],
    created: now,
    bus: crypto.randomUUID(),
    blocked: [],
    mode: 'nine',
    game: null,
  };
}
export function apply(r, u, cmd, now) {
  const id = u.id,
    a = cmd.action,
    out = { finish: [], ref: null, changed: true };
  if (r.type === 'challenge') {
    if (a === 'read' || a === 'join') {
      out.changed = false;
      return out;
    }
    check(a === 'answer' && r.owner.id !== id, 'Send this to a friend');
    const score = verifyRun(r.mode, cmd.shots);
    const old = r.results.find((p) => p.id === id);
    check(old || r.results.length < 64, 'Challenge full');
    if (old) old.score = Math.max(old.score, score);
    else r.results.push({ id, name: u.name, score });
    r.results.sort((x, y) => y.score - x.score);
    out.ref = r.owner.id;
    out.finish = [id, r.owner.id];
    return out;
  }
  check(!r.blocked.includes(id), 'This invitation is closed');
  const g = r.game,
    active = g && !g.over;
  let p = r.players.find((p) => p.id === id);
  if (a === 'join' && !p) {
    r.players = r.players.filter(
      (x) => now - x.seen < 120000 || (active && g.seats.some((s) => s.id === x.id)),
    );
    check(r.players.length < 8, 'Party full · eight people max');
    const invited = r.players.find((x) => x.id === cmd.ref);
    out.ref = invited?.id || r.host;
    p = member(u, now);
    r.players.push(p);
  }
  check(p, 'Join the party first');
  const refreshed = now - p.seen >= 10000;
  if (refreshed || a !== 'sync') Object.assign(p, { seen: now, name: u.name, friends: u.friends });
  let transferred = false;
  if (!r.players.some((x) => x.id === r.host && now - x.seen < 45000)) {
    r.host = r.players.find((x) => now - x.seen < 30000)?.id || id;
    transferred = true;
  }
  const host = () => check(id === r.host, 'Only the host can do this');
  const index = g?.seats.findIndex((s) => s.id === id);
  if (a === 'sync' || a === 'join') {
    out.changed = a === 'join' || refreshed || transferred;
    return out;
  }
  if (a === 'leave' || a === 'kick') {
    if (a === 'kick') {
      host();
      check(cmd.target !== id && r.blocked.length < 64, 'Start a new party');
    }
    const target = a === 'leave' ? id : cmd.target;
    check(
      r.players.some((x) => x.id === target),
      'Player left',
    );
    if (a === 'kick') r.blocked.push(target);
    r.players = r.players.filter((x) => x.id !== target);
    if (r.host === target) r.host = r.players[0]?.id || null;
    if (active && g.seats.some((x) => x.id === target)) r.game = null;
    if (!r.players.length) r.closed = true;
  } else if (a === 'host') {
    host();
    check(
      r.players.some((x) => x.id === cmd.target && now - x.seen < 45000),
      'Player unavailable',
    );
    r.host = cmd.target;
  } else if (a === 'vote' || a === 'select') {
    check(Object.hasOwn(modes, cmd.mode), 'Unknown game');
    if (a === 'select') {
      host();
      r.mode = cmd.mode;
    } else p.vote = cmd.mode;
  } else if (a === 'ready') {
    check(!active, 'Match in progress');
    p.ready = cmd.ready === true;
  } else if (a === 'start') {
    host();
    check(!active, 'Already playing');
    const ready = r.players.filter((x) => x.ready && now - x.seen < 45000);
    const n = modes[r.mode].sizes.filter((n) => n <= ready.length).at(-1);
    check(n, 'Need more ready players');
    const seats = ready.slice(0, n).map(({ id, name }) => ({ id, name }));
    r.game = startMatch(r.mode, seats);
    r.game.started = now;
    for (const x of r.players) {
      x.ready = false;
      x.vote = '';
    }
  } else if (a === 'back') {
    host();
    check(g && cmd.match === g.id, 'Game changed');
    r.game = null;
  } else if (a === 'shot' || a === 'goal' || a === 'confirm') {
    check(active && cmd.match === g.id && cmd.seq === g.seq && index >= 0, 'Match changed · refresh');
    if (a === 'shot') {
      const { aim, power, hook, offset, english, x, y } = cmd.shot || {};
      takeTurn(g, index, { aim, power, hook, offset, english, x, y });
    } else {
      check(g.game === 'hockey', 'Wrong table');
      if (a === 'goal') {
        check(index === 0 && [0, 1].includes(cmd.side) && g.pending == null, 'Invalid point');
        g.pending = cmd.side;
        g.pendingAt = now;
      } else {
        check(index === 1 && [0, 1].includes(cmd.side) && g.pending === cmd.side, 'Point not agreed');
        g.goals[cmd.side]++;
        delete g.pending;
        g.seq++;
        if (g.goals[cmd.side] === 5) {
          g.over = true;
          g.winners = [g.seats[cmd.side].id];
        }
      }
    }
    if (g.over && now - g.started >= 10000 && g.seq >= 2) out.finish = g.seats.map((x) => x.id);
  } else throw Error('Unknown action');
  return out;
}
