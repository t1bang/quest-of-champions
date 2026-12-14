import { cueGesture, pullShot } from './touch.js?v=touch-1';
import { pool, step, launch, dt, clamp, lowest, placeCue } from './simulation.js?v=party-1';
import { poolPainter, rackColor } from './felt.js?v=touch-1';

export function mountPool(root, kind, { store, cues, classic, versus, onStart, finish }) {
  const key = 'bba-physics-v1-pool';
  let m = pool(),
    best = Number(store.get(key)) || 0,
    paused = false,
    stroke = 0,
    drag = null,
    lastShot = null,
    replay = null,
    dirty = true,
    pending = null,
    wide,
    draw,
    raf,
    last = 0,
    acc = 0,
    padPress = true;
  const ctl = new AbortController(),
    options = { signal: ctl.signal };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.className = 'hall';
  root.innerHTML = `
    <div class="match-bar">
      <div class="hall-switch" aria-label="Game mode">
        <button data-mode="solo" aria-pressed="true">Solo · 12 shots</button>
        <button data-mode="duel" aria-pressed="false">9-ball · 2P</button>
      </div>
      <div class="hall-score"></div>
    </div>
    <div class="hall-table">
      <canvas tabindex="0" aria-label="Pool table. Tap to aim, pull back from white to shoot."></canvas>
      <div class="hall-end" hidden><strong></strong><span></span></div>
      <b class="hall-tag" hidden>REPLAY · ½×</b>
    </div>
    <div class="hall-console">
      <div class="hall-rack" aria-label="Balls on the table">${Array.from({ length: 9 }, (_, i) => `<b style="--ball:${rackColor(i + 1)}">${i + 1}</b>`).join('')}</div>
      <div class="hall-info" role="status"></div>
      <div class="hall-group">
        <div class="hall-row">
          <span>Fine aim</span>
          <button data-fine="-1" aria-label="Aim counterclockwise">↶</button>
          <button data-fine="1" aria-label="Aim clockwise">↷</button>
        </div>
        <div class="hall-row spin"><span>Spin</span>
          <button data-spin="-1">Draw</button><button data-spin="0">Stun</button><button data-spin="1">Follow</button>
        </div>
      </div>
      <label class="hall-power">Power <input type="range" min="0" max="100" value="90" aria-label="Power"><output></output></label>
      <div class="hall-buttons"><button class="fire"></button><button data-replay>Replay</button><button data-pause>Pause</button></div>
      <details><summary>Rules &amp; controls</summary>
        <p>Solo · Sink all nine in any order in 12 shots. Each ball earns 100, scratches cost 50, and each unused shot earns 50 on a clear. Best scores stay on this device.</p>
        <p>9-ball · Pass this device. Hit the lowest ball first, then pocket a ball or reach a rail. Make a ball to keep shooting. A legal nine wins, even on a combo. A foul gives your opponent ball in hand and returns the nine if it fell.</p>
        <p>Tap the cloth to aim. Pull back from white and release, or set power and press Shoot. Gold shows the object line, blue the cue’s exit or bank, red a wrong first ball or scratch risk. Lines show direction, not distance. Draw pulls back, follow rolls forward, stun stops on a straight hit.</p>
        <p>Use arrows to aim and set power, Shift for fine aim, Space to shoot and P to pause. A controller uses the left stick and A. With ball in hand, move white with a tap or arrows, then lock it.</p>
        <button data-classic>Classic</button> <button data-vs>Classic challenge</button>
      </details>
    </div>`;
  const $ = (s) => root.querySelector(s),
    all = (s) => [...root.querySelectorAll(s)];
  const canvas = $('canvas'),
    action = $('.fire'),
    power = $('input'),
    pause = $('[data-pause]'),
    recap = $('[data-replay]');
  const modes = all('[data-mode]'),
    spins = all('[data-spin]'),
    fine = all('[data-fine]'),
    rack = all('.hall-rack b');
  const info = $('.hall-info'),
    label = $('.hall-score'),
    end = $('.hall-end'),
    tag = $('.hall-tag'),
    out = $('output');
  const set = (el, text) => {
    if (el.textContent !== text) el.textContent = text;
  };
  const ready = () => !paused && !replay && !stroke && m.phase === 'aim';
  const playing = () => stroke || m.phase === 'moving' || replay;
  const orient = () => {
    cancelDrag();
    const landscape = matchMedia('(min-width: 761px), (orientation: landscape)').matches;
    if (landscape !== wide) {
      wide = landscape;
      draw = poolPainter(canvas, wide, () => {
        dirty = true;
      });
      dirty = true;
    }
  };
  function update() {
    const model = replay || m;
    const over = m.phase === 'over',
      aiming = ready() && !m.inHand;
    const n = lowest(model);
    set(
      label,
      model.duel
        ? model.winner
          ? 'P' + model.winner + ' wins'
          : 'P' + model.player + ' · Hit ' + (model.phase === 'moving' ? model.target : n) + ' first'
        : model.score + ' pts · ' + model.shots + ' left',
    );
    for (const el of modes) {
      const selected = (el.dataset.mode === 'duel') === m.duel;
      el.setAttribute('aria-pressed', String(selected));
      el.disabled = !!playing() || paused;
      set(el, pending === el ? 'New rack?' : el.dataset.mode === 'duel' ? '9-ball · 2P' : 'Solo · 12 shots');
    }
    for (const el of spins) {
      el.disabled = !aiming;
      el.setAttribute('aria-pressed', String(+el.dataset.spin === m.english));
    }
    for (const el of fine) el.disabled = !ready();
    rack.forEach((el, i) => {
      el.classList.toggle('down', !!model.balls.find((b) => b.id === i + 1).gone);
      el.classList.toggle('next', model.duel && n === i + 1);
    });
    const intro = m.duel
      ? 'Pass the device. Hit 1 first. Sink 9 legally to win.'
      : 'Tap to aim. Pull back from white to shoot, or use Shoot.';
    set(
      info,
      paused
        ? 'Game paused'
        : replay
          ? 'Last shot · Half speed'
          : pending
            ? 'Tap again to replace this game.'
            : drag?.pull
              ? drag.release
                ? 'Release to shoot · Slide back to cancel'
                : 'Pull back to shoot · Lift to cancel'
              : playing()
                ? m.combo
                  ? m.combo + ' down!'
                  : 'Shot in motion…'
                : m.note || intro,
    );
    power.disabled = !aiming;
    power.value = Math.round(m.power * 100);
    if (power.style.getPropertyValue('--charge') !== power.value + '%')
      power.style.setProperty('--charge', power.value + '%');
    set(out, power.value + '%');
    action.disabled = paused || !!playing();
    set(
      action,
      over && !replay
        ? 'Play again'
        : replay
          ? 'Replay…'
          : playing()
            ? 'Rolling…'
            : m.inHand
              ? 'Lock white'
              : !m.count
                ? 'Break'
                : 'Shoot',
    );
    pause.disabled = over && !replay;
    set(pause, paused ? 'Resume' : 'Pause');
    recap.disabled = !lastShot || !!stroke || m.phase === 'moving' || paused;
    set(recap, replay ? 'End replay' : 'Replay');
    tag.hidden = !replay;
    end.hidden = !paused && (!over || !!replay);
    if (!end.hidden) {
      set(
        end.firstElementChild,
        paused
          ? 'Paused'
          : m.duel
            ? 'Player ' + m.winner + ' wins'
            : m.sunk === 9
              ? 'Table cleared'
              : 'Rack over',
      );
      set(
        end.lastElementChild,
        paused
          ? 'Press Resume'
          : m.duel
            ? 'Nine down · ' + m.count + ' shots'
            : m.score + ' points · Best ' + best,
      );
    }
  }
  function cancelDrag() {
    if (drag) {
      m.aim = drag.angle;
      m.power = drag.original;
      if (drag.placement) {
        Object.assign(m.balls[0], drag.placement);
        m.note = drag.note;
      }
    }
    drag = null;
    dirty = true;
  }
  function reset(duel) {
    cancelDrag();
    m = pool(duel);
    lastShot = replay = pending = null;
    stroke = acc = 0;
    dirty = true;
  }
  modes.forEach(
    (el) =>
      (el.onclick = () => {
        const duel = el.dataset.mode === 'duel';
        if (duel === m.duel) {
          pending = null;
          dirty = true;
          return;
        }
        if (m.count && m.phase !== 'over' && pending !== el) {
          pending = el;
          dirty = true;
          return;
        }
        reset(duel);
      }),
  );
  function fire() {
    if (paused || playing() || drag) return;
    if (m.phase === 'over') {
      reset(m.duel);
      return;
    }
    if (m.inHand) {
      m.inHand = false;
      m.note = 'Cue set · Hit ' + lowest(m) + ' first';
      dirty = true;
      return;
    }
    pending = null;
    drag = null;
    cues.unlock();
    lastShot = structuredClone(m);
    stroke = reduced ? 0.001 : 0.115;
    acc = 0;
    dirty = true;
  }
  action.onclick = fire;
  canvas.oncontextmenu = (e) => e.preventDefault();
  function toggle() {
    if (m.phase === 'over' && !replay) return;
    cancelDrag();
    paused = !paused;
    acc = 0;
    dirty = true;
  }
  pause.onclick = toggle;
  recap.onclick = () => {
    cancelDrag();
    pending = null;
    if (replay) replay = null;
    else if (lastShot) {
      replay = structuredClone(lastShot);
      launch(replay);
    }
    dirty = true;
    acc = 0;
  };
  if (classic) {
    $('[data-classic]').onclick = classic;
    $('[data-vs]').onclick = versus;
  } else all('details button').forEach((el) => (el.hidden = true));
  function adjust(x, y) {
    if (!ready() || drag) return;
    if (m.inHand) {
      const b = m.balls[0];
      placeCue(m, b.x + (wide ? y : x) * 300, b.y + (wide ? -x : y) * 300);
    } else {
      m.aim += x;
      m.power = clamp(m.power - y, 0, 1);
    }
    pending = null;
    dirty = true;
  }
  for (const el of fine) el.onclick = () => adjust(+el.dataset.fine * 0.003, 0);
  for (const el of spins)
    el.onclick = () => {
      if (drag) return;
      m.english = +el.dataset.spin;
      dirty = true;
    };
  power.oninput = () => {
    if (drag) {
      dirty = true;
      return;
    }
    m.power = +power.value / 100;
    dirty = true;
  };
  function coords(e) {
    const r = canvas.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height;
    return wide ? [462 * y, 746 * (1 - x)] : [462 * x, 746 * y];
  }
  function point(e) {
    if (!ready() || drag?.id !== e.pointerId) return;
    const [x, y] = coords(e),
      b = m.balls[0],
      dx = x - b.x,
      dy = y - b.y;
    if (m.inHand) {
      m.note = placeCue(m, x, y)
        ? 'Good spot · Lock white to aim'
        : 'Choose open felt away from the pockets.';
    } else if (drag.pull) {
      const shot = pullShot(drag, x, y);
      drag.release = !!shot;
      if (shot) {
        m.aim = shot.aim;
        m.power = shot.power;
      } else {
        m.power = drag.original;
        m.aim = drag.angle;
      }
    } else if (Math.hypot(dx, dy) > 6) m.aim = Math.atan2(dx, -dy);
    dirty = true;
  }
  canvas.onpointerdown = (e) => {
    if (!ready() || drag || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = coords(e),
      b = m.balls[0];
    const scale = canvas.getBoundingClientRect().width / (wide ? 746 : 462);
    const grip = cueGesture(scale, e.pointerType === 'touch');
    // Leave adjacent object balls available as explicit tap-to-aim targets.
    const distance = Math.hypot(x - b.x, y - b.y);
    const nearerBall = m.balls.some(
      (ball) => ball.id && !ball.gone && Math.hypot(x - ball.x, y - ball.y) < distance,
    );
    drag = {
      ...grip,
      placement: m.inHand ? { x: b.x, y: b.y } : null,
      note: m.note,
      x,
      y,
      id: e.pointerId,
      pull: !m.inHand && !nearerBall && distance < grip.radius,
      angle: m.aim,
      original: m.power,
    };
    pending = null;
    point(e);
  };
  canvas.onpointermove = point;
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    point(e);
    const shoot = drag.release;
    drag = null;
    dirty = true;
    if (shoot) fire();
  };
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    if (drag?.id === e.pointerId) cancelDrag();
  };
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.metaKey || e.altKey || e.ctrlKey || drag) return;
      const k = e.key;
      if (k === ' ' || k === 'Enter') {
        if (e.target.matches('button,summary') && e.target !== action) return;
        e.preventDefault();
        if (!e.repeat) fire();
      } else if (k.toLowerCase() === 'p') {
        if (!e.repeat) toggle();
      } else if (k.startsWith('Arrow') && e.target !== power) {
        e.preventDefault();
        adjust(
          ((k === 'ArrowRight') - (k === 'ArrowLeft')) * (e.shiftKey ? 0.002 : 0.021),
          ((k === 'ArrowDown') - (k === 'ArrowUp')) * (e.shiftKey ? 0.005 : 0.03),
        );
      }
    },
    options,
  );
  const blur = () => {
    if (!paused) toggle();
  };
  window.addEventListener('blur', blur, options);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) blur();
    },
    options,
  );
  window.addEventListener('resize', orient, options);
  function controller(delta) {
    let pad;
    try {
      pad = Array.from(navigator.getGamepads?.() || []).find((p) => p?.mapping === 'standard');
    } catch {
      return;
    }
    if (!pad || drag) return;
    const pressed = pad.buttons[0]?.pressed;
    if (pressed && !padPress) paused ? toggle() : fire();
    padPress = pressed;
    const axis = (n) => (Math.abs(pad.axes[n]) > 0.17 ? pad.axes[n] : 0);
    if (axis(0) || axis(1)) adjust(axis(0) * delta * 1.65, axis(1) * delta * 0.74);
  }
  function frame(now) {
    const delta = last ? clamp((now - last) / 1000, 0, 0.1) : 0;
    last = now;
    controller(delta);
    if (!paused && stroke) {
      stroke = Math.max(0, stroke - delta);
      m.strike = (1 - stroke / 0.115) ** 2;
      if (!stroke) {
        m.strike = 0;
        if (!m.duel && !m.count) m.record = [];
        launch(m);
        if (m.count === 1) onStart?.(m);
      }
      dirty = true;
    }
    if (!paused && (m.phase === 'moving' || replay)) {
      const active = replay || m;
      acc += delta * (replay ? 0.5 : 1);
      while (acc >= dt) {
        if (active.sound) {
          cues.play(active.sound);
          active.sound = '';
        }
        step(active);
        acc -= dt;
        if (active.phase === 'moving') continue;
        if (active.sound) {
          cues.play(active.sound);
          active.sound = '';
        }
        acc = 0;
        if (replay) replay = null;
        else if (m.phase === 'over') {
          if (!m.duel) {
            best = Math.max(m.score, best);
            store.set(key, best);
          }
          finish(m.score,m);
        }
        break;
      }
      dirty = true;
    }
    if (dirty) {
      draw(replay || m, drag?.pull);
      update();
      dirty = false;
    }
    raf = requestAnimationFrame(frame);
  }
  orient();
  update();
  raf = requestAnimationFrame(frame);
  return () => {
    ctl.abort();
    cancelAnimationFrame(raf);
  };
}
