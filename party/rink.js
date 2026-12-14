import { tick, serve, newMatch, STEP } from '../air-hockey.js?v=party-1';
import { arenaPainter } from '../physics/arena.js?v=party-1';
import { renderScale, malletY } from '../physics/touch.js?v=touch-1';
// The first striker simulates the puck, the other sends only a bounded target.
// A point freezes the rink until both seats confirm it through the referee.
export function rink(root, g, i, send, emit, cues) {
  root.innerHTML =
    '<div class="pt-board"><canvas aria-label="Air hockey rink"></canvas><aside><strong role="status"></strong><p>Drag the near striker. First to five wins.</p></aside></div>';
  const cv = root.querySelector('canvas'),
    ctx = cv.getContext('2d'),
    status = root.querySelector('strong');
  const scale = renderScale(),
    paint = arenaPainter(scale, () => {});
  cv.width = 440 * scale;
  cv.height = 640 * scale;
  ctx.scale(scale, scale);
  ctx.translate(20, 20);
  let m,
    raf,
    seen = 0,
    sent = 0,
    last = 0,
    acc = 0,
    seq = 0,
    prev = -1,
    lock = false,
    wait = 0,
    stop = false,
    point = null;
  const keys = new Set(),
    ctl = new AbortController();
  function init() {
    m = newMatch();
    [m.you, m.them] = g.goals;
    m.remote = { x: 200, y: 94 };
    m.serve = g.seq % 2 ? -1 : 1;
    point = null;
    acc = 0;
    if (g.pending != null && i === 0) {
      point = g.pending;
      m.puck.y = point === 0 ? -16 : 616;
      m.phase = 'point';
    }
    wait = performance.now() + 1150;
  }
  init();
  let target = { x: 200, y: 506 },
    pointer;
  const aim = (e) => {
    const box = cv.getBoundingClientRect();
    target.x = 400 * ((1.1 * (e.clientX - box.left)) / box.width - 0.05);
    target.y = (640 * (e.clientY - box.top)) / box.height - 20;
    if (e.pointerType === 'touch') target.y = malletY(target.y, box.height);
  };
  cv.onpointerdown = (e) => {
    cues.unlock();
    pointer = e.pointerId;
    cv.setPointerCapture(pointer);
    aim(e);
  };
  cv.onpointermove = (e) => {
    if (e.pointerId === pointer) aim(e);
  };
  cv.onlostpointercapture = () => (pointer = null);
  addEventListener(
    'keydown',
    (e) => {
      if (e.key.startsWith('Arrow')) {
        keys.add(e.key);
        e.preventDefault();
      }
    },
    { signal: ctl.signal },
  );
  addEventListener('keyup', (e) => keys.delete(e.key), { signal: ctl.signal });
  const stream = crypto.randomUUID();
  let source = '';
  function receive(p) {
    if (p.match !== g.id || p.round !== g.seq || p.i !== (i === 0 ? 1 : 0) || g.over || !Array.isArray(p.v))
      return;
    if (p.v.length !== (i === 0 ? 2 : 6) || !p.v.every((n) => Number.isFinite(n) && Math.abs(n) <= 1000))
      return;
    if (source === p.stream && p.seq <= prev) return;
    source = p.stream;
    prev = p.seq;
    seen = performance.now();
    const [x, y, a, b, c, d] = p.v;
    if (i === 0) m.remote = { x: 400 - x, y: 600 - y };
    else {
      Object.assign(m.player, { x, y });
      Object.assign(m.cpu, { x: a, y: b });
      Object.assign(m.puck, { x: c, y: d });
      m.phase = p.started ? 'live' : 'ready';
      if (p.end === 0 || p.end === 1) point = p.end;
    }
  }
  let retry = 0;
  async function settle(now) {
    if (lock || now < retry || g.over || i < 0) return;
    const agreed =
      point === g.pending && Math.abs(m.puck.x - 200) < 83 && (point === 0 ? m.puck.y < -15 : m.puck.y > 615);
    const action =
      i === 0 && point != null && g.pending == null
        ? 'goal'
        : i === 1 && g.pending != null && agreed
          ? 'confirm'
          : null;
    if (!action) return;
    lock = true;
    retry = now + 1800;
    try {
      await send(action, { match: g.id, seq: g.seq, side: g.pending ?? point });
    } finally {
      lock = false;
    }
  }
  function loop(now) {
    const delta = Math.min(0.05, (now - last) * 0.001);
    last = now;
    const connected = seen > 0 && now - seen < 1800;
    if (!g.over && i >= 0) {
      target.x = Math.max(
        27,
        Math.min(373, target.x + delta * 560 * (keys.has('ArrowRight') - keys.has('ArrowLeft'))),
      );
      target.y = Math.max(
        327,
        Math.min(573, target.y + delta * 560 * (keys.has('ArrowDown') - keys.has('ArrowUp'))),
      );
      if (i === 0 && connected && now > wait && point == null && g.pending == null) {
        m.target = target;
        serve(m);
        acc += delta;
        while (acc >= STEP) {
          tick(m);
          acc -= STEP;
          if (m.event === 'hit') cues.play('select');
          if (m.event === 'goal' || m.event === 'against') {
            point = Number(m.event === 'against');
            break;
          }
        }
      }
      if (now - sent >= 50) {
        sent = now;
        emit({
          match: g.id,
          round: g.seq,
          i,
          stream,
          seq: ++seq,
          started: m.phase !== 'ready',
          end: point,
          v: i ? [target.x, target.y] : [m.player.x, m.player.y, m.cpu.x, m.cpu.y, m.puck.x, m.puck.y],
        });
      }
      settle(now);
    }
    const label = g.over
      ? 'Final'
      : g.pending != null || point != null
        ? 'Goal!'
        : !connected
          ? 'Waiting for both strikers…'
          : m.phase === 'ready'
            ? 'Get ready…'
            : i === -1
              ? 'Watching'
              : i
                ? 'You’re blue'
                : 'You’re red';
    if (status.textContent !== label) status.textContent = label;
    ctx.save();
    if (i === 1) {
      ctx.translate(400, 600);
      ctx.rotate(Math.PI);
    }
    paint(ctx, m, false, [], null);
    ctx.restore();
    if (!stop) raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
  return {
    receive,
    update(next) {
      const old = g;
      g = next;
      if (old.seq !== g.seq) {
        cues.play('cabinet');
        init();
      }
    },
    stop() {
      stop = true;
      ctl.abort();
      cancelAnimationFrame(raf);
    },
  };
}
