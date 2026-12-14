import { renderScale } from './touch.js?v=touch-1';
import { texture, spot } from './sports-art.js?v=art-1';
import { guide, trace, holes, lowest, legalBall } from './simulation.js?v=party-1';
const colors = [
  '#fffdf4',
  '#ffc527',
  '#285dff',
  '#e33936',
  '#a259ec',
  '#fa731b',
  '#21ad71',
  '#a12c43',
  '#1f2633',
  '#ffbe19',
];
const tau = Math.PI * 2;
function circle(c, x, y, r, color, stroke = 0) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  if (stroke) {
    c.lineWidth = stroke;
    c.strokeStyle = color;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function rect(c, x, y, w, h, r, col) {
  c.fillStyle = col;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function path(c, points, color, width = 0) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  if (width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  } else {
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
}
function mix(g, colors) {
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
  return g;
}
const brass = ['#815523', '#f2bc63', '#fff4ba', '#cb8e3e', '#6c411f', '#ffdd82'];
function bed(c, wide, wood) {
  const metal = mix(c.createLinearGradient(0, 0, 460, 690), brass);
  rect(c, 0, 0, 462, 746, 38, '#100907');
  rect(c, 2, 2, 458, 742, 36, metal);
  rect(
    c,
    4,
    4,
    454,
    738,
    35,
    mix(c.createLinearGradient(0, 0, 440, 720), [
      '#512413',
      '#ad5432',
      '#502017',
      '#79331d',
      '#291210',
      '#813920',
    ]),
  );
  c.save();
  c.clip();
  if (wood) {
    c.save();
    c.globalAlpha = 0.92;
    c.translate(462, 0);
    c.rotate(Math.PI / 2);
    c.drawImage(wood, 0, 0, 746, 462);
    c.restore();
    c.globalAlpha = 0.32;
  }
  for (let i = 0; i < 110; i++) {
    const x = i * 0.22;
    c.lineWidth = 0.52;
    c.strokeStyle = i % 3 ? '#310c085a' : '#ffd8982a';
    c.beginPath();
    c.roundRect(x, x, 462 - x * 2, 746 - x * 2, 38 - x);
    c.stroke();
  }
  c.restore();
  rect(c, 22, 22, 418, 702, 22, metal);
  rect(c, 24, 24, 414, 698, 20, '#14100c');
  rect(
    c,
    26,
    26,
    410,
    694,
    18,
    mix(c.createRadialGradient(240, 315, 8, 233, 383, 398), [
      '#209585',
      '#108475',
      '#096a60',
      '#044e48',
      '#062d2c',
    ]),
  );
  // Two pendant lights spill across the felt. Keep the cushion edges in shade.
  c.save();
  c.clip();
  for (const y of [200, 546]) spot(c, 231, y, 215, 217, '#92ffb633');
  for (let i = 0; i < 4; i++) {
    const w = i % 2 ? 746 : 462;
    const h = i % 2 ? 462 : 746;
    c.fillStyle = mix(c.createLinearGradient(0, 43, 0, 98), ['#001816b8', '#02252431', '#06131300']);
    c.fillRect(44, 43, w - 88, 55);
    c.translate(w, 0);
    c.rotate(Math.PI / 2);
  }
  c.restore();
  // Stable cloth grain, painted once per orientation.
  let seed = 73;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (let i = 0; i < 47000; i++) {
    c.fillStyle = i % 2 ? '#b5ffdc12' : '#00111220';
    c.fillRect(44 + rand() * 374, 44 + rand() * 658, 1, 0.7);
  }
  path(c, [44, 549, 418, 549], '#edffd341', 1.25);
  for (const y of [549, 242]) {
    circle(c, 231, y, 5, '#f4f9c88c', 1.5);
    circle(c, 231, y, 1.7, '#fffacf');
  }
  c.save();
  c.translate(231, 373);
  if (wide) c.rotate(-Math.PI / 2);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#b1ffe333';
  c.font = '31px Bungee,Impact,sans-serif';
  c.fillText('BIG BANG', 0, -7);
  c.font = 'bold 12px system-ui';
  c.fillText('P O O L    C L U B', 0, 17);
  for (const s of [-1, 1]) path(c, [s * 60, 17, s * 100, 17], '#b1ffe333', 1.2);
  c.restore();
  function bumper(x, y, angle, length) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    path(
      c,
      [0, 0, length, 0, length - 14, 18, 14, 18],
      mix(c.createLinearGradient(0, 0, 0, 18), ['#097462', '#3cb19a', '#137964', '#005340', '#03302f']),
    );
    path(c, [13, 18, length - 13, 18], '#021e1eb8', 3);
    for (let i = 1; i < 4; i++) {
      const u = length / 2 + (i - 2) * (length > 300 ? 92 : 78);
      path(c, [u - 8, -12, u, -18, u + 8, -12, u, -6], '#391f11');
      path(
        c,
        [u - 7, -12, u, -17, u + 7, -12, u, -7],
        mix(c.createLinearGradient(u - 6, -16, u + 6, -8), brass),
      );
      path(c, [u - 4, -12, u, -15, u + 4, -12, u, -9], '#fff2c4');
    }
    c.restore();
  }
  bumper(61, 26, 0, 340);
  bumper(401, 720, Math.PI, 340);
  for (const y of [62, 391]) {
    bumper(26, y + 293, -Math.PI / 2, 293);
    bumper(436, y, Math.PI / 2, 293);
  }
  for (const [x, y] of holes) {
    circle(c, x, y, 32, mix(c.createLinearGradient(x - 24, y - 24, x + 24, y + 24), brass));
    circle(c, x, y, 29, '#1a0d0c');
    circle(
      c,
      x,
      y,
      27,
      mix(c.createLinearGradient(x, y - 29, x, y + 29), ['#351410', '#b86a43', '#371716']),
      2,
    );
    for (let j = 0; j < 32; j++) {
      const a = (j * tau) / 32;
      circle(c, x + 28 * Math.cos(a), y + 28 * Math.sin(a), 0.62, '#e1b575');
    }
    circle(c, x, y, 24, mix(c.createRadialGradient(x, y, 6, x, y, 24), ['#020609', '#090708', '#2c1f1e']));
    circle(c, x, y, 23, '#080509', 2);
  }
}
function ball(c, b, wide) {
  c.save();
  c.translate(b.x, b.y);
  if (wide) c.rotate(-Math.PI / 2);
  circle(c, 0, 3, 16.8, '#00110e4a');
  circle(c, 0, 1.9, 16, '#00110e9e');
  circle(c, 0, 0, 16, b.id >= 9 ? '#fff8e5' : colors[b.id || 0]);
  c.clip();
  if (b.id >= 9) {
    c.save();
    c.rotate(-0.35 + b.spin * 0.45);
    rect(c, -18, -9, 36, 18, 0, colors[b.id-8]);
    c.restore();
  }
  if (b.id) {
    const travel = Math.min(1, Math.hypot(b.vx, b.vy) / 80);
    c.save();
    c.translate(0, travel * Math.sin(b.spin) * 13);
    c.scale(1, 1 - travel * 0.6);
    circle(c, 0, 0, 9, '#fffdf1');
    c.fillStyle = '#13191f';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 14px Arial,sans-serif';
    c.fillText(b.id, 0, 0.6);
    c.restore();
  }
  circle(
    c,
    0,
    0,
    16,
    mix(c.createRadialGradient(-4, -6, 2, -3, -5, 22), ['#fff0', '#fff0', '#1b102033', '#0b1024ad', '#fff7']),
  );
  c.fillStyle = '#fffd';
  c.beginPath();
  c.ellipse(-6, -10, 5, 2.1, -0.5, 0, tau);
  c.fill();
  circle(c, 8, -9, 1.7, '#fffb');
  c.beginPath();
  c.arc(0, 0, 14, 0.5, 1.25);
  c.strokeStyle = '#ffe3aa83';
  c.lineWidth = 1;
  c.stroke();
  c.restore();
}
function aim(c, m) {
  const a = guide(m),
    b = m.balls[0],
    t = a.target;
  const wrong = m.duel && t && !legalBall(m,t.id);
  function ray(from, to, color, dashes = []) {
    c.save();
    c.setLineDash(dashes);
    const x = to.pocket?.[0] ?? to.x,
      y = to.pocket?.[1] ?? to.y;
    path(c, [from.x, from.y, x, y], color, 2);
    c.restore();
    if (to.pocket) circle(c, x, y, 24, color, 3);
  }
  ray(b, a, a.pocket ? '#ff8690' : '#fffdf1d9', [7, 5]);
  circle(c, a.x, a.y, 16, '#ffffff21');
  circle(c, a.x, a.y, 16, wrong ? '#ff7469' : '#ffffffe0', 1.8);
  if (t) {
    const nx = (t.x - a.x) / 32,
      ny = (t.y - a.y) / 32;
    const d = trace(m, t, nx, ny, [b]);
    ray(t, d, wrong ? '#ff716d' : '#ffdf71');
    const dx = Math.sin(m.aim),
      dy = -Math.cos(m.aim);
    const n = (dx * nx + dy * ny) * (1 - 0.37 * m.english);
    const ux = dx - nx * n,
      uy = dy - ny * n,
      v = Math.hypot(ux, uy);
    if (v > 0.04) {
      const end = trace(m, a, ux / v, uy / v, [t, b]);
      const l = Math.min(Math.hypot(end.x - a.x, end.y - a.y), v * 185);
      ray(a, { x: a.x + (l * ux) / v, y: a.y + (l * uy) / v }, '#85faff', [4, 5]);
    }
  } else if (!a.pocket) {
    const back = trace(
      m,
      a,
      (a.vertical ? -1 : 1) * Math.sin(m.aim),
      (a.vertical ? 1 : -1) * Math.cos(m.aim),
      [b],
    );
    ray(a, back, '#abfeffb0', [3, 6]);
  }
  c.save();
  c.translate(b.x, b.y);
  c.rotate(m.aim);
  const k = 17 + (6 + m.power * 47) * (1 - (m.strike || 0));
  c.translate(0, k);
  c.shadowColor = '#001925ae';
  c.shadowBlur = 4;
  c.shadowOffsetX = 3;
  c.shadowOffsetY = 4;
  path(
    c,
    [-3, 2, 3, 2, 7, 211, -7, 211],
    mix(c.createLinearGradient(-5, 0, 5, 0), ['#975834', '#ffdc9b', '#fff7d4', '#be804b']),
  );
  c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0;
  rect(c, -3, 0, 6, 4, 1, '#7ec6dc');
  rect(c, -3, 4, 6, 8, 0, '#fff1dc');
  path(
    c,
    [-5, 120, 0, 146, 5, 120, 7, 211, -7, 211],
    mix(c.createLinearGradient(-7, 0, 7, 0), ['#200c12', '#973828', '#34141b']),
  );
  for (const y of [147, 153, 199, 205]) rect(c, -6.7, y, 13.4, 3, 0, '#edc072');
  c.restore();
}
export function poolPainter(canvas, wide, invalidate) {
  const base = document.createElement('canvas'),
    w = wide ? 746 : 462,
    h = wide ? 462 : 746;
  const scale = renderScale();
  canvas.width = base.width = w * scale;
  canvas.height = base.height = h * scale;
  const ctx = canvas.getContext('2d'),
    back = base.getContext('2d');
  function setup(c) {
    c.scale(scale, scale);
    if (wide) {
      c.translate(746, 0);
      c.rotate(Math.PI / 2);
    }
  }
  setup(back);
  bed(back, wide);
  texture('walnut', (img) => {
    bed(back, wide, img);
    invalidate?.();
  });
  return (m, pulling) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0);
    ctx.save();
    setup(ctx);
    if (m.phase === 'aim') {
      if (m.duel && !m.eight) {
        const p = m.balls.find((p) => p.id === lowest(m));
        if (p) circle(ctx, p.x, p.y, 20, '#ffe88b', 2);
      }
      if (m.inHand) circle(ctx, m.balls[0].x, m.balls[0].y, 22, '#9bfff2', 2);
      else aim(ctx, m);
      if (pulling) {
        const white = m.balls[0];
        circle(ctx, white.x, white.y, 22, '#97ffde', 2);
        ctx.beginPath();
        ctx.arc(white.x, white.y, 26, -Math.PI / 2, tau * m.power - Math.PI / 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffd263';
        ctx.stroke();
      }
    }
    if (m.phase === 'moving')
      for (const d of m.drops) {
        const t = (m.elapsed - d.at) / 0.23;
        if (t > 1) continue;
        const [x, y] = d.hole;
        ctx.save();
        ctx.translate(d.x + (x - d.x) * t, d.y + (y - d.y) * t);
        ctx.scale(1 - t, 1 - t);
        ball(ctx, { x: 0, y: 0, id: d.id, spin: t * 3, vx: 160, vy: 0 }, wide);
        ctx.restore();
        circle(ctx, x, y, 24 + 15 * t, `rgba(255,220,120,${1 - t})`, 2);
      }
    for (const b of m.balls) if (!b.gone) ball(ctx, b, wide);
    ctx.restore();
  };
}
export function rackColor(n) {
  return colors[n];
}
