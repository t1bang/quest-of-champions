import {
  newRound,
  advance,
  shoot,
  flight,
  FLIGHT,
  lane,
  target,
  rackOf,
  isGold,
  ZONE,
  RACK_SIZE,
  RACKS,
  TOTAL,
} from './physics.js?v=racks-1';
import { arena } from './arena.js?v=racks-1';
const $ = (id) => document.getElementById(id);
const canvas = $('court'),
  c = canvas.getContext('2d'),
  menu = $('menu');
const demo = location.search === '?demo';
const post = (bba, props = {}) => {
  if (!demo) window.bbaTrack?.({ bba, ...props });
  if (!demo && parent !== window) parent.postMessage({ bba, v: 1, game: 'bslam', ...props }, location.origin);
};
let r = newRound(),
  phase = 'ready',
  player = 1,
  first = 0,
  best = 0,
  muted = false;
try {
  best = Number(localStorage.getItem('slam-best')) || 0;
  muted = localStorage.getItem('slam-muted') === '1' || localStorage.getItem('bba-mute') === 'true';
} catch {}
let rackBest = 0,
  background,
  mode = 'solo';
try {
  rackBest = Math.min(30, Math.max(0, Number(localStorage.getItem('slam-racks-best')) || 0));
} catch {}
let audio,
  song,
  last = performance.now(),
  lastShot = -5,
  message = '',
  flash = -2,
  W,
  H,
  S;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function sound() {
  $('sound').textContent = muted ? 'SOUND OFF' : 'SOUND ON';
  if (demo || muted || phase !== 'play') {
    song?.pause();
    return;
  }
  if (!song) {
    song = new Audio('../../assets/audio/slam.mp3');
    song.loop = true;
    song.volume = 0.24;
  }
  song.play().catch(() => {});
  try {
    audio ||= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch {}
}
function beep(hz, end, len, delay = 0) {
  if (demo || muted || !audio) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime + delay;
  o.type = 'triangle';
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(end, t + len);
  g.gain.setValueAtTime(0.13, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + len);
}
function panel(state, title, info, primary, secondary = '') {
  phase = state;
  menu.hidden = false;
  $('rack').hidden = state !== 'ready';
  $('breakdown').hidden = true;
  $('announcement').textContent = '';
  $('record').textContent = '25 balls · Gold counts double' + (rackBest ? ' · Best ' + rackBest + '/30' : '');
  $('pause').hidden = true;
  $('title').textContent = title;
  $('info').textContent = info;
  $('primary').textContent = primary;
  $('secondary').hidden = !secondary;
  $('secondary').textContent = secondary;
  sound();
  post('status', { playing: false });
}
function ready() {
  player = 1;
  mode = 'solo';
  r = newRound();
  flash = -2;
  panel(
    'ready',
    'BASKETBALL SLAM',
    'Tap or press Space in the green zone. Beat the 30-second clock or pass the court to a friend.',
    'SOLO',
    '2 PLAYERS',
  );
}
function start(resume = false) {
  if (!resume) {
    post('stats',{action:'start',mode});
    r = newRound(mode === 'rack');
    lastShot = -5;
    flash = -2;
  }
  canvas.focus({ preventScroll: true });
  phase = 'play';
  menu.hidden = true;
  $('breakdown').hidden = true;
  $('breakdown').textContent = '';
  $('pause').hidden = false;
  last = performance.now();
  sound();
  post('status', { playing: true, input: true });
}
function finish() {
  post('stats',{action:'finish',score:r.score,hits:r.hits,shots:r.shots,streak:r.bestStreak});
  const stats = r.score + ' PTS  •  ' + r.hits + '/' + r.shots + ' made  •  Best streak ' + r.bestStreak;
  if (mode === 'rack') {
    const improved = r.score > rackBest;
    if (improved) {
      rackBest = r.score;
      try {
        localStorage.setItem('slam-racks-best', rackBest);
      } catch {}
    }
    panel(
      'over',
      r.score === 30 ? 'PERFECT 30' : improved ? 'NEW RACK RECORD' : 'RACK RUSH',
      stats + '  •  Device best ' + rackBest + '/30',
      'PLAY AGAIN',
      'MENU',
    );
    const breakdown = $('breakdown');
    breakdown.hidden = false;
    breakdown.innerHTML = Array.from({ length: RACKS }, (_, i) => {
      const points = r.results.slice(i * RACK_SIZE, (i + 1) * RACK_SIZE).reduce((sum, n) => sum + n, 0);
      return '<span>RACK ' + (i + 1) + '<b>' + points + '/6</b></span>';
    }).join('');
  } else if (mode === 'solo') {
    if (r.score > best) {
      best = r.score;
      try {
        localStorage.setItem('slam-best', best);
      } catch {}
    }
    if (r.score) post('score', { score: r.score });
    panel('over', 'FINAL BUZZER', stats + '  •  Record on this device ' + best, 'PLAY AGAIN', 'MENU');
  } else if (player === 1) {
    first = r.score;
    player = 2;
    panel(
      'pass',
      'PASS TO PLAYER 2',
      'Player 1 scored ' + first + '. Take your turn on the same court.',
      'START P2',
      'MENU',
    );
  } else
    panel(
      'over',
      first === r.score ? 'TIE GAME' : 'PLAYER ' + (first > r.score ? 1 : 2) + ' WINS',
      'Player 1  •  ' + first + '     /     Player 2  •  ' + r.score,
      'REMATCH',
      'MENU',
    );
}
function primary() {
  if (phase === 'pause') return start(true);
  if (phase === 'over') player = 1;
  start();
}
function togglePause() {
  if (phase === 'play')
    panel(
      'pause',
      'TIMEOUT',
      r.racks
        ? 'Five racks of five. The gold ball is worth two. Aim for green as the hoop moves.'
        : 'Tap the court, press Space or use the bottom controller button to shoot.',
      'RESUME',
      'MENU',
    );
  else if (phase === 'pause') start(true);
}
function trigger() {
  if (phase !== 'play') return;
  if (shoot(r)) {
    beep(240, 75, 0.13);
    post('status', { playing: true, input: true });
  }
}
$('primary').onclick = primary;
$('secondary').onclick = () => {
  if (phase === 'ready') {
    mode = 'duel';
    player = 1;
    start();
  } else ready();
};
$('rack').onclick = () => {
  if (phase === 'ready') {
    mode = 'rack';
    player = 1;
    start();
  }
};
$('pause').onclick = togglePause;
$('sound').onclick = () => {
  muted = !muted;
  try {
    localStorage.setItem('slam-muted', muted ? '1' : '0');
  } catch {}
  sound();
};
canvas.onpointerdown = (e) => {
  if (e.isPrimary && e.button === 0) {
    e.preventDefault();
    trigger();
  }
};
addEventListener('keydown', (e) => {
  if (e.repeat || demo) return;
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  if (e.code === 'Space' || e.code === 'Enter') {
    if (e.target.tagName === 'BUTTON' && (phase !== 'play' || e.code === 'Enter')) return;
    e.preventDefault();
    phase === 'play' ? trigger() : primary();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && phase === 'play') togglePause();
});
let held = true,
  pauseHeld = true,
  rackHeld = true,
  duelHeld = true;
function controller() {
  let pad;
  try {
    pad = Array.from(navigator.getGamepads?.() || []).find((p) => p?.mapping === 'standard');
  } catch {
    return;
  }
  if (!pad) return;
  const a = pad.buttons[0]?.pressed,
    p = pad.buttons[9]?.pressed;
  const x = pad.buttons[2]?.pressed,
    y = pad.buttons[3]?.pressed;
  if (phase === 'ready' && x && !rackHeld) $('rack').click();
  else if (phase === 'ready' && y && !duelHeld) $('secondary').click();
  else if (a && !held) phase === 'play' ? trigger() : primary();
  rackHeld = x;
  duelHeld = y;
  if (p && !pauseHeld) togglePause();
  held = a;
  pauseHeld = p;
}
function resize() {
  W = innerWidth;
  H = innerHeight;
  S = Math.min(H, W / 0.6);
  const d = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(W * d);
  canvas.height = Math.round(H * d);
  c.setTransform(d, 0, 0, d, 0, 0);
  background = arena(W, H, S, d);
}
function box(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function line(x, y, X, Y, color, width = 2) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.stroke();
}
function oval(x, y, w, h, color, stroke = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
  if (stroke) {
    c.strokeStyle = color;
    c.lineWidth = stroke;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function text(str, x, y, size, color = '#fff', align = 'center') {
  c.fillStyle = color;
  c.font = '1000 ' + size + 'px system-ui';
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(str, x, y);
}
function ball(x, y, R, spin, gold = false) {
  c.save();
  c.translate(x, y);
  c.rotate(spin);
  const g = c.createRadialGradient(-R * 0.35, -R * 0.5, 0, 0, 0, R);
  g.addColorStop(0, gold ? '#ffffd5' : '#ffcc66');
  g.addColorStop(0.47, gold ? '#ffe83d' : '#ff8127');
  g.addColorStop(1, gold ? '#d58400' : '#ba3216');
  if (gold) {
    c.shadowColor = '#ffef7a';
    c.shadowBlur = R * 0.5;
  }
  oval(0, 0, R, R, g);
  oval(0, 0, R, R, '#2a101d', R * 0.075);
  c.shadowBlur = 0;
  c.clip();
  line(-R, 0, R, 0, '#40151b', R * 0.075);
  line(0, -R, 0, R, '#40151b', R * 0.075);
  for (const sign of [-1, 1]) oval(R * 1.15 * sign, 0, 0.7 * R, 1.08 * R, '#40151b', R * 0.07);
  c.restore();
}

function rackMeter(index, cx, y) {
  const start = rackOf(index) * RACK_SIZE;
  const dx = Math.min(W * 0.085, S * 0.053);
  for (let i = 0; i < RACK_SIZE; i++) {
    const x = cx + (i - 2) * dx;
    const points = r.results[start + i],
      gold = isGold(start + i);
    const color = points === 0 ? '#ff7870' : points ? '#72f3cf' : gold ? '#ffda50' : '#c4b0b8';
    oval(x, y, dx * 0.32, dx * 0.32, '#260f25');
    oval(x, y, dx * 0.32, dx * 0.32, color, index === start + i ? 3 : 1);
    text(points === 0 ? '×' : points ? '✓' : gold ? '2' : '1', x, y, dx * 0.4, color);
  }
}
function draw(t) {
  const index = r.racks ? Math.min(TOTAL - 1, r.ball?.index ?? r.shots) : undefined;
  const gold = r.racks && isGold(index);
  const center = W / 2,
    top = (H - S) / 2,
    X = center + target(t, index) * S,
    Y = top + 0.36 * S;
  c.drawImage(background, 0, 0, W, H);
  const scored = t - flash < 0.43 && message.startsWith('+');
  if (scored && !reduced.matches) {
    const u = (t - flash) / 0.43;
    c.save();
    c.globalAlpha = 1 - u;
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      const x = X + Math.cos(angle) * S * (0.09 + u * 0.115),
        y = Y + Math.sin(angle) * S * (0.052 + u * 0.105) + u * u * S * 0.08;
      box(x, y, S * 0.01, S * 0.01, i % 2 ? '#ffdd49' : '#70ffdd');
    }
    c.restore();
  }
  const w = S * 0.36,
    h = S * 0.182,
    b = Y - h - S * 0.012;
  box(X - w / 2 - 4, b - 4, w + 8, h + 8, '#100e21');
  box(X - w / 2, b, w, h, scored ? '#66ffdd' : gold ? '#ffff94' : '#ffd561');
  box(X - w / 2 + 4, b + 4, w - 8, h - 8, '#212443');
  text(
    r.racks ? 'RACK   ' + (rackOf(index) + 1) + ' / 5' : 'BIG BANG',
    X,
    b + h * 0.25,
    S * 0.032,
    gold ? '#ffdf44' : '#fff4cd',
  );
  c.lineWidth = 3;
  c.strokeStyle = '#ffebc7';
  c.strokeRect(X - S * 0.068, Y - S * 0.096, S * 0.136, S * 0.082);
  const a = S * 0.078,
    shake =
      t - flash < 0.25 && message.startsWith('+') && !reduced.matches
        ? S * 0.02 * Math.sin((t - flash) * 12)
        : 0;
  for (let i = -4; i <= 4; i++)
    for (const j of [-1, 1]) {
      line(X + (a * i) / 4, Y, X + a * (i * 0.13 + j * 0.19) + shake, Y + S * 0.092, '#e9e5fb', 1.5);
    }
  oval(X, Y, a, 0.015 * S, '#ff5c20', S * 0.011);
  const bll = r.ball;
  if (bll) {
    const age = t - bll.release,
      pos = flight(bll.x, age);
    let y = pos.y,
      x = pos.x;
    if (bll.result && !bll.result.made && Math.abs(bll.result.error) < 0.117) {
      const d = age - FLIGHT;
      y = 0.36 - 0.7 * d + 3 * d * d;
      x += Math.sign(bll.result.error) * d * 0.55;
    }
    if (!reduced.matches && age <= FLIGHT) {
      for (let i = 5; i > 0; i--) {
        const prior = age - i * 0.018;
        if (prior < 0) continue;
        const trace = flight(bll.x, prior);
        oval(
          center + x * S,
          top + trace.y * S,
          trace.radius * S * 0.62,
          trace.radius * S * 0.62,
          gold ? '#ffdf4b55' : '#ff8b4c44',
        );
      }
    }
    ball(center + x * S, top + y * S, pos.radius * S, age * 9, gold);
    if (age < FLIGHT + 0.08) {
      c.beginPath();
      c.ellipse(X, Y, a, 0.015 * S, 0, 0, Math.PI);
      c.strokeStyle = '#ff722d';
      c.lineWidth = S * 0.011;
      c.stroke();
    }
  }
  if (phase === 'play' && !bll) {
    const x = center + lane(t) * S,
      y = top + 0.82 * S;
    const aim = target(t + FLIGHT, index);
    const good = Math.abs(lane(t) - aim) <= ZONE;
    box(center - 0.25 * S, y - 3, 0.5 * S, 6, '#37172a');
    const guide = center + aim * S;
    box(guide - ZONE * S, y - 6, ZONE * 2 * S, 12, '#62ffd7');
    for (const sign of [-1, 1]) box(guide + sign * ZONE * S - 1.5, y - 0.043 * S, 3, 0.086 * S, '#62ffd7');
    oval(x, y + 0.066 * S, 0.067 * S, 0.012 * S, '#39172a77');
    if (good) oval(x, y, 0.071 * S, 0.071 * S, '#77ffe5', 4);
    ball(x, y, 0.062 * S, t * 2.2, gold);
  }
  if (phase === 'play') {
    const font = Math.max(13, S * 0.026);
    const hint = r.racks
      ? gold
        ? 'GOLD BALL   •   2 PTS'
        : rackOf(index) >= 3
          ? 'LEAD THE HOOP'
          : 'TAP IN THE GREEN'
      : t >= 20
        ? 'FINAL 10   •   3 PTS'
        : 'TAP IN THE GREEN';
    const mid = top + 0.653 * S;
    // Leave the path clear during both the release and the drop through the net.
    if (!bll) {
      box(center - font * 5.9, mid - font * 0.86, font * 11.8, font * 1.72, '#2a0d22de');
      text(
        t - flash < 0.74 ? message : hint,
        center,
        mid,
        font,
        scored ? '#79fadc' : gold ? '#ffdf4e' : '#fff4db',
      );
    }
    if (r.racks) rackMeter(index, center, top + 0.951 * S);
    else text('TAP  /  SPACE  /  A', center, top + 0.95 * S, font, '#fff5c7');
    if (!bll && r.streak >= 2) text(r.streak + ' IN A ROW', center, top + 0.515 * S, font, '#ffe951');
  }
  const bar = Math.max(Math.min(50, H * 0.15), top + S * 0.113);
  box(0, 0, W, bar, '#0c0d20');
  box(0, bar - 3, W, 3, '#ffcd45');
  const size = Math.min(28, Math.max(15, W * 0.045), S * 0.052);
  const stacked = W < 310;
  const startX = Math.max(8, W * 0.034);
  const second = stacked ? startX : W < 490 ? Math.max(startX + size * 4.2, W * 0.28) : W * 0.43;
  const counterY = bar * (stacked ? 0.68 : 0.5);
  text(
    (mode === 'duel' ? 'P' + player : 'PTS') + '  ' + String(r.score).padStart(2, '0'),
    startX,
    bar * (stacked ? 0.29 : 0.5),
    size,
    '#ffdc54',
    'left',
  );
  if (r.racks)
    text(
      'BALL ' + (index + 1) + '/25',
      second,
      counterY,
      stacked ? Math.min(size * 0.82, W * 0.05) : Math.min(size * 0.82, W * 0.035),
      gold ? '#ffdf44' : '#fff',
      'left',
    );
  else
    text(
      '0:' + String(Math.ceil(Math.max(0, 30 - t))).padStart(2, '0'),
      second,
      counterY,
      size,
      t >= 20 ? '#ff655e' : '#fff',
      'left',
    );
}
function tick(now) {
  const dt = Math.max(0, (now - last) / 1000);
  last = now;
  if (demo) {
    if (!reduced.matches && now - lastShot < 40) {
      requestAnimationFrame(tick);
      return;
    }
    lastShot = now;
    const time = reduced.matches ? 0 : (now / 1000) % 2;
    r.ball = { x: 0, release: 0, result: null };
    draw(time * 0.46);
    if (!reduced.matches) requestAnimationFrame(tick);
    return;
  }
  if (!document.hidden && document.hasFocus()) controller();
  if (phase === 'play') {
    const result = advance(r, dt);
    if (result) {
      flash = r.time;
      message = result.made
        ? '+' + result.points + '   SWISH!'
        : result.error > 0
          ? 'WIDE RIGHT'
          : 'WIDE LEFT';
      $('announcement').textContent = message + ' · ' + r.score + (r.score === 1 ? ' point' : ' points');
      if (result.made) {
        beep(660, 660, 0.12);
        beep(990, 990, 0.18, 0.08);
        if (r.racks && result.points === 2) beep(1320, 1320, 0.18, 0.14);
      } else beep(150, 66, 0.15);
    }
    if (r.done) finish();
  }
  draw(r.time);
  requestAnimationFrame(tick);
}
resize();
addEventListener('resize', resize);
if (demo) {
  menu.hidden = true;
  $('controls').hidden = true;
} else {
  $('primary').disabled = $('secondary').disabled = false;
  ready();
}
canvas.dataset.ready = 'yes';
requestAnimationFrame(tick);
