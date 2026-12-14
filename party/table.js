import { step, dt, clamp, placeCue } from '../physics/simulation.js?v=party-1';
import { renderer } from '../physics/draw.js?v=touch-1';
import { poolPainter } from '../physics/felt.js?v=party-1';
import { board, tip, shoot } from './rules.js';
import { rink } from './rink.js';
export function mountTable(root, game, index, send, emit, cues, settled) {
  if (game.game === 'hockey') return rink(root, game, index, send, emit, cues);
  const pool = game.game === 'pool',
    $ = (s) => root.querySelector(s);
  function control(key, title, min, max, step = 0.01) {
    return `<label>${title} <output></output><input type="range" data-k="${key}" aria-label="${title}" min="${min}" max="${max}" step="${step}"></label>`;
  }
  root.innerHTML = `<div class="pt-board"><canvas aria-label="${pool ? 'Pool table' : 'Bowling lane'}"></canvas><aside>
    <strong data-turn role="status"></strong><p data-coach></p>
    <fieldset>${control('aim', 'Aim', pool ? -Math.PI : -1, pool ? Math.PI : 1, 0.001)}
    ${control('power', 'Power', 0, 1)}
    ${pool ? control('english', 'Spin', -1, 1) : control('hook', 'Hook', -1, 1) + control('offset', 'Start', -105, 105, 1)}
    <button data-advice>Coach tip</button><button data-lock>Lock white</button><button class="pt-go" data-fire>${pool ? 'Shoot' : 'Bowl'}</button></fieldset>
    <p data-note></p></aside></div>`;
  const canvas = $('canvas'),
    inputs = [...root.querySelectorAll('[data-k]')];
  let stopped = false,
    m,
    dirty = true,
    raf,
    last,
    acc = 0,
    busy = false,
    locked = true,
    animation = null;
  const invalidate = () => (dirty = true);
  const draw = pool ? poolPainter(canvas, false, invalidate) : renderer(canvas, 'bowling', invalidate);
  function hud() {
    const mine = game.turn === index && !game.over;
    $('[data-turn]').textContent = animation
      ? 'Shot in play'
      : game.over
        ? 'Final score'
        : mine
          ? 'Your turn'
          : game.seats[game.turn].name + ' to play';
    $('[data-coach]').textContent =
      animation || game.over
        ? ''
        : locked
          ? tip({ ...game, boards: game.boards.map((b, i) => (i === (pool ? 0 : game.turn) ? m : b)) })
          : 'Tap the felt to place white.';
    $('fieldset').hidden = animation ? game.last.index !== index : !mine;
    $('fieldset').style.visibility = animation ? 'hidden' : '';
    $('fieldset').disabled = busy;
    $('[data-advice]').hidden = !locked;
    $('[data-fire]').hidden = !locked;
    $('[data-lock]').hidden = locked;
    $('[data-note]').textContent = animation
      ? ''
      : [game.last?.note, pool ? '' : 'Frame ' + m.frames.length + ' / 3'].filter(Boolean).join(' · ');
    for (const el of inputs) {
      const k = el.dataset.k;
      el.value = m[k];
      el.previousElementSibling.value =
        k === 'aim' && pool
          ? ((m[k] * 180) / Math.PI).toFixed(1) + '°'
          : k === 'offset'
            ? m[k]
            : Math.round(m[k] * 100) + '%';
    }
    dirty = true;
  }
  function reset() {
    animation = null;
    m = structuredClone(board(game));
    locked = !m.inHand;
    hud();
  }
  function update(next) {
    const prev = game;
    game = next;
    if (game.seq === prev.seq) return;
    if (game.seq !== prev.seq + 1 || !game.last) return reset();
    animation = structuredClone(board(prev));
    shoot(animation, game.last.shot);
    acc = 0;
    hud();
  }
  for (const input of inputs)
    input.oninput = () => {
      m[input.dataset.k] = +input.value;
      hud();
    };
  $('[data-advice]').onclick = async () => {
    if (busy || animation || !locked || game.turn !== index) return;
    const seq = game.seq;
    const cancel = () => stopped || game.seq !== seq;
    const button = $('[data-advice]');
    button.disabled = true;
    $('[data-coach]').textContent = 'Trying practice shots…';
    try {
      const { advise } = await import('./coach.js');
      if (cancel()) return;
      const result = await advise(structuredClone(m), cancel);
      if (!cancel())
        $('[data-coach]').textContent = result?.reason || 'No clean direct line. Try a bank off the rail.';
    } catch {
      if (!cancel()) hud();
    } finally {
      button.disabled = false;
    }
  };
  $('[data-lock]').onclick = () => {
    locked = true;
    m.inHand = false;
    hud();
  };
  $('[data-fire]').onclick = async () => {
    if (busy || index !== game.turn || animation || game.over) return;
    cues.unlock();
    busy = true;
    hud();
    const { aim, power, english, hook, offset } = m;
    const cue = m.balls?.[0];
    try {
      await send('shot', {
        match: game.id,
        seq: game.seq,
        shot: { aim, power, english, hook, offset, x: cue?.x, y: cue?.y },
      });
    } finally {
      busy = false;
      hud();
    }
  };
  let pointer = null;
  canvas.onpointerdown = (e) => {
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    aim(e);
  };
  canvas.onpointermove = (e) => {
    if (pointer === e.pointerId) aim(e);
  };
  canvas.onlostpointercapture = () => (pointer = null);
  function aim(e) {
    if (index !== game.turn || busy || game.over || animation) return;
    const box = canvas.getBoundingClientRect(),
      x = (e.clientX - box.left) / box.width,
      y = (e.clientY - box.top) / box.height;
    if (pool) {
      if (!locked) {
        if (!placeCue(m, 462 * x, 746 * y)) return;
      } else m.aim = Math.atan2(462 * x - m.balls[0].x, m.balls[0].y - 746 * y);
    } else m.aim = clamp(((x - 0.5) * 480 - m.offset - m.hook * 86) / 180, -1, 1);
    hud();
  }
  function loop(now) {
    if (animation) {
      acc += Math.min(0.1, (now - last) / 1000 || 0);
      while (acc >= dt && animation) {
        step(animation);
        acc -= dt;
        if (animation.sound) {
          cues.play(animation.sound);
          animation.sound = '';
        }
        if (animation.phase !== 'moving') {
          reset();
          settled(game);
          if (stopped) return;
        }
      }
      dirty = true;
    }
    if (dirty) {
      draw(animation || m, false);
      dirty = false;
    }
    last = now;
    raf = requestAnimationFrame(loop);
  }
  reset();
  raf = requestAnimationFrame(loop);
  return {
    update,
    playing: () => !!animation,
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
    },
  };
}
