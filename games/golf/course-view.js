// An oblique, pixel-art view. Project the same local yards used in the lie tests.
import {
  clamp,
  random,
  hash,
  bearing,
  dist,
  move,
  mix,
  norm,
  offLine,
  lieAt,
  frameAt,
  plan,
} from './engine.js';

const tau = 2 * Math.PI;
function paint(c, color) {
  c.fillStyle = color;
  c.fill();
}
function oval(c, x, y, rx, ry, color) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, tau);
  paint(c, color);
}
function path(c, p, color, w, close = false) {
  c.beginPath();
  for (const [x, y] of p) c.lineTo(x, y);
  if (close) c.closePath();
  if (w) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  } else paint(c, color);
}
function tree(c, x, y, size, n, pine, fade) {
  c.save();
  c.translate(x, y);
  c.scale(size / 32, size / 32);
  c.globalAlpha = fade;
  oval(c, -4, 0, 12, 1.8, '#12392855');
  c.fillStyle = '#493f24';
  c.fillRect(-1, -18, 2.5, 18);
  const pal =
    n > 0.61 ? ['#093f33', '#14623d', '#378741', '#79af3d'] : ['#103f38', '#146441', '#438a37', '#90b342'];
  if (pine) {
    for (let j = 0; j < 4; j++) {
      const v = -3 - j * 5,
        w = 10 - j * 1.8;
      path(
        c,
        [
          [-w, v],
          [0, v - 15],
          [w, v],
          [0, v - 1],
        ],
        pal[0],
      );
      path(
        c,
        [
          [0, v - 15],
          [w, v],
          [w * 0.4, v - 2],
          [w * 0.3, v - 1],
          [-1, v - 6],
        ],
        pal[j === 3 ? 3 : 2],
      );
    }
  } else {
    oval(c, 0, -17, 11, 10, pal[0]);
    for (let j = 0; j < 10; j++) {
      const u = Math.cos(j * 2.4) * 8,
        v = Math.sin(j * 2.4) * 6 - 20;
      oval(c, u, v, 6, 6, pal[u > 0 ? 1 : 0]);
      oval(c, u + 1, v - 2, 4.8, 4, pal[u > 0 ? 2 : 1]);
      c.fillStyle = pal[u > 0 ? 3 : 2];
      c.fillRect(u + 2, v - 6, 3, 1.5);
    }
  }
  c.restore();
}
function sky(c, W, Y, r) {
  const sky = c.createLinearGradient(0, 0, 0, Y);
  sky.addColorStop(0, '#2998e5');
  sky.addColorStop(0.76, '#87dcf1');
  sky.addColorStop(1, '#fff4b8');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, Y + 3);
  for (let i = 0; i < 9; i++) {
    const x = r() * W,
      y = (0.25 + r() * 0.65) * Y,
      w = 12 + r() * 27;
    for (let j = 0; j < 5; j++)
      oval(
        c,
        x + j * w * 0.48,
        y - w * (j === 2 ? 0.42 : 0.16),
        w * 0.67,
        w * (j === 2 ? 0.64 : 0.31),
        '#fffce5',
      );
    oval(c, x + w, y + 1, w * 1.84, w * 0.11, '#daf5f7');
  }
  for (let j = 0; j < 3; j++) {
    const p = [[0, Y + 2]];
    for (let x = 0; x <= W + 10; x += 7)
      p.push([x, Y - 7 - (2 - j) * 9 - Math.sin(x / (69 - j * 10) + j) * 8 - r() * (2 + j * 2)]);
    p.push([W, Y + 2]);
    path(c, p, ['#699fac', '#4b927a', '#297459'][j]);
  }
  for (let x = 0; x < W; x += 4) tree(c, x, Y + 1, 7 + 15 * r(), r(), r() > 0.55, 0.8);
}
function golfer(c, bx, by, phase, left = false) {
  // Articulated backswing, impact and follow-through around the planted feet.
  c.save();
  c.translate(bx, by);
  if (left) c.scale(-1, 1);
  const swing =
    phase < 0.45 ? phase / 0.45 : phase < 0.68 ? 1 - (phase - 0.45) / 0.23 : -(phase - 0.68) / 0.32;
  const shift = Math.sin(swing * 1.5) * -4;
  c.translate(-25, 0);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  oval(c, -7, 1, 27, 3, '#0d362958');
  const hip = [shift * 0.4, -23],
    shoulder = [5 + shift, -41 + Math.abs(swing) * 2],
    head = [shoulder[0] + 4, shoulder[1] - 8];
  for (const side of [-1, 1]) {
    const foot = [side * 8, -2],
      knee = [side * 6 + 3 + shift * 0.6, -12];
    path(c, [hip, knee, foot], '#092638', 10);
    path(c, [hip, knee, foot], side < 0 ? '#1f4558' : '#39617a', 6);
    path(
      c,
      [
        [foot[0] - 2, -2],
        [foot[0] + 5, -2],
      ],
      '#132b38',
      6,
    );
    path(
      c,
      [
        [foot[0] - 2, -2],
        [foot[0] + 5, -2],
      ],
      '#fffbe4',
      3.5,
    );
  }
  path(c, [hip, shoulder], '#10283b', 19);
  path(c, [hip, shoulder], '#e63a31', 15);
  path(c, [[hip[0] + 4, -25], shoulder], '#ff793a', 4);
  path(
    c,
    [
      [hip[0] - 7, -23],
      [hip[0] + 7, -23],
    ],
    '#ffe9a9',
    2,
  );
  const [x, y] = head;
  oval(c, x, y, 7, 7.5, '#302337');
  oval(c, x + 2, y + 1, 5.7, 5.3, '#be6137');
  c.fillStyle = '#ffb365';
  c.fillRect(x + 5, y, 3, 3);
  oval(c, x, y - 4, 7, 4.2, '#e02d32');
  c.fillStyle = '#fff6d5';
  c.fillRect(x - 6, y - 5, 12, 2);
  c.fillRect(x - 2, y - 3, 13, 2);
  const grip = move(shoulder, 19, 1.13 + swing * 1.97);
  const end = move(grip, 26, 1.1 + swing * 2.72);
  path(c, [grip, end], '#143341', 2.5);
  path(c, [grip, end], '#c6e7e7', 1);
  path(c, [end, [end[0] + 4, end[1] - 1]], '#203744', 4);
  for (const side of [-1, 1]) {
    let from = [shoulder[0] + side * 4, shoulder[1]],
      mid = mix(from, grip, 0.52);
    mid[0] += side * 3;
    path(c, [from, mid, grip], '#462938', 6);
    path(c, [from, mid, grip], '#ef9354', 4);
    path(c, [from, mix(from, mid, 0.6)], '#ff5538', 7);
  }
  oval(c, ...grip, 3, 3, '#fffadc');
  c.restore();
}

export class CourseView {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.back = document.createElement('canvas');
    this.bg = this.back.getContext('2d', { alpha: false });
    this.map = false;
  }
  layout(h, s, angle, overview = false) {
    this.map = overview;
    const { clientWidth: w, clientHeight: ht } = this.cv;
    this.H = this.cv.height = this.back.height = w < 620 ? 560 : 440;
    this.W = this.cv.width = this.back.width = Math.round((this.H * w) / Math.max(ht, 1));
    const W = this.W,
      H = this.H,
      origin = s.ball,
      d = dist(origin, h.pin);
    this.heading = angle;
    const Z = H * 0.31;
    this.teeY = H * 0.815;
    const u = Math.cos(angle),
      v = Math.sin(angle);
    const local = (p) => [
      (p[0] - origin[0]) * v - (p[1] - origin[1]) * u,
      (p[0] - origin[0]) * u + (p[1] - origin[1]) * v,
    ];
    const forward = clamp(d, 12, 390);
    const focus = forward * 0.48,
      span = Math.max(27, forward * 0.68),
      ratio = Math.min(W / span, (0.92 * H) / (forward * 0.6));
    if (overview) {
      const points = h.line.concat([origin]).map(local);
      const xs = points.map((p) => p[0]),
        ys = points.map((p) => p[1]);
      const x = (Math.min(...xs) + Math.max(...xs)) / 2,
        y = (Math.min(...ys) + Math.max(...ys)) / 2;
      const scale = Math.min(
        W / (Math.max(...xs) - Math.min(...xs) + 95),
        (H * 0.84) / (Math.max(...ys) - Math.min(...ys) + 55),
      );
      this.project = (p, z = 0) => {
        const [a, b] = local(p);
        return [W * 0.5 + (a - x) * scale, H * 0.5 - (b - y) * scale - z * 0.2];
      };
      this.unproject = (a, b) => [x + (a - W * 0.5) / scale, y + (H * 0.5 - b) / scale];
      this.scale = () => scale;
    } else {
      this.scale = (y) => (ratio * (focus + forward * 0.5)) / (focus + Math.max(y, -focus * 0.83));
      this.project = (p, z = 0) => {
        const [a, b] = local(p),
          k = focus / (focus + Math.max(b, -focus * 0.83));
        return [W * 0.5 + a * this.scale(b), Z + (this.teeY - Z) * k - z * this.scale(b) * 0.8];
      };
      this.unproject = (a, b) => {
        const y = clamp(focus * ((this.teeY - Z) / Math.max(1, b - Z) - 1), -focus * 0.8, 600);
        return [(a - W * 0.5) / this.scale(y), y];
      };
    }
    this.local = local;
    this.terrain(h, forward, Z);
  }
  aim(x, y) {
    const r = this.cv.getBoundingClientRect(),
      [a, b] = this.unproject(((x - r.left) * this.W) / r.width, ((y - r.top) * this.H) / r.height);
    return { angle: this.heading + Math.atan2(-a, b), yards: Math.hypot(a, b) };
  }
  terrain(h, d, Z) {
    const { bg: c, W, H, project: P, local, map } = this;
    const rand = random(hash(h.id + '/' + h.i));
    c.fillStyle = '#398442';
    c.fillRect(0, 0, W, H);
    if (!map) sky(c, W, Z, rand);
    c.save();
    c.beginPath();
    c.rect(0, map ? 0 : Z, W, H);
    c.clip();
    const turf = c.createLinearGradient(0, Z, 0, H);
    turf.addColorStop(0, '#90b949');
    turf.addColorStop(0.25, '#579c3e');
    turf.addColorStop(1, '#307f3c');
    c.fillStyle = turf;
    c.fillRect(0, 0, W, H);
    const polygon = (p, color, edge) => {
      const pts = p.map((q) => P(q));
      if (
        pts.every((a) => a[1] < 0) ||
        pts.every((a) => a[1] > H) ||
        pts.every((a) => a[0] < 0) ||
        pts.every((a) => a[0] > W)
      )
        return;
      if (edge) path(c, pts, edge, 3, true);
      path(c, pts, color);
    };
    const ellipse = (center, rx, ry) =>
      Array.from({ length: 24 }, (_, j) => [
        center[0] + rx * Math.cos((j * tau) / 24),
        center[1] + ry * Math.sin((j * tau) / 24),
      ]);
    if (h.fallback) {
      for (let i = 1; i < h.line.length; i++) {
        const a = h.line[i - 1],
          b = h.line[i],
          t = bearing(a, b);
        polygon(
          [move(a, 19, t + 1.571), move(b, 19, t + 1.571), move(b, 19, t - 1.571), move(a, 19, t - 1.571)],
          '#94ce47',
        );
        polygon(ellipse(b, 19, 19), '#94ce47');
      }
    }
    for (const p of h.ground.fairway) polygon(p, '#94ce47', '#488e38');
    for (const p of h.ground.green) polygon(p, '#b0e752', '#72ac31');
    polygon(ellipse(h.tee, 6, 6), '#89d044', '#3e8d36');
    for (let i = 0; i < 31; i += 2) {
      const y = (i) => (map ? (H * i) / 31 : Z + (H - Z) * (i / 31) ** 1.82);
      c.fillStyle = '#ffffa716';
      c.fillRect(0, y(i), W, y(i + 1) - y(i));
    }
    for (const p of h.ground.bunker) polygon(p, '#f9dd93', '#a88a44');
    for (const p of h.ground.water) polygon(p, '#269fcd', '#155e77');
    polygon(ellipse(h.pin, 8, 8), '#b7e958');
    for (let j = 0; j < W * 4; j++) {
      const x = rand() * W,
        y = map ? rand() * H : Z + (H - Z) * rand();
      c.fillStyle = j % 2 ? '#ffffff1d' : '#204e191c';
      c.fillRect(x, y, 1 + rand() * 2, 1);
    }
    if (d < 35 && !map) {
      for (let i = -16; i <= 16; i++) {
        const draw = (a, b) => path(c, [P(a), P(b)], '#285a3240', 0.7);
        const [x, y] = h.pin;
        draw([x + i, y - 16], [x + i, y + 16]);
        draw([x - 16, y + i], [x + 16, y + i]);
      }
    }
    // Decorative woodland stays off mapped playing surfaces and the central sightline.
    const trees = [];
    if (d >= 35 || map)
      for (let j = 0; j < 680; j++) {
        const i = Math.floor(rand() * (h.line.length - 1)),
          a = h.line[i],
          b = h.line[i + 1];
        const p = move(
          mix(a, b, rand()),
          (rand() < 0.5 ? -1 : 1) * (27 + rand() * 77),
          bearing(a, b) + Math.PI / 2,
        );
        const [x, y] = P(p),
          [l, f] = local(p);
        if (
          x < -35 ||
          x > W + 35 ||
          y < 0 ||
          y > H + 32 ||
          (!map && (f < 0 || Math.abs(l) < 20)) ||
          offLine(p, h.line) < 23
        )
          continue;
        const size = clamp(this.scale(f) * (8 + rand() * 8), 4, map ? 19 : 73);
        if (lieAt(h, p) === 'Rough') trees.push([x, y, size, rand(), rand() > 0.72, map ? 0.88 : 1]);
      }
    trees.sort((a, b) => a[1] - b[1]);
    for (const t of trees) tree(c, ...t);
    if (!map) {
      const haze = c.createLinearGradient(0, Z, 0, Z + H * 0.15);
      haze.addColorStop(0, '#e4f1baaa');
      haze.addColorStop(1, '#f9ffba00');
      c.fillStyle = haze;
      c.fillRect(0, Z, W, H * 0.15);
    }
    c.restore();
  }
  render(h, s, k, angle, flight, phase) {
    const { ctx: c, W, H, project: P, map } = this;
    c.drawImage(this.back, 0, 0);
    const [fx, fy] = P(h.pin),
      [x, y] = P(s.ball);
    if (map) {
      c.setLineDash([3, 4]);
      path(
        c,
        h.line.map((p) => P(p)),
        '#ffffff55',
        1.5,
      );
      c.setLineDash([]);
    }
    const visible = fx > 8 && fx < W - 14 && fy > 10 && fy < H - 4;
    if (visible) {
      const pole = map ? 17 : clamp(21 + 100 / (dist(s.ball, h.pin) + 1), 24, 50);
      oval(c, fx, fy, 4, 1.6, '#123427');
      path(
        c,
        [
          [fx, fy],
          [fx, fy - pole],
        ],
        '#13352b',
        2.8,
      );
      path(
        c,
        [
          [fx, fy],
          [fx, fy - pole],
        ],
        '#fffbd1',
        1.5,
      );
      path(
        c,
        [
          [fx, fy - pole],
          [fx + pole * 0.66, fy - pole * 0.78],
          [fx, fy - pole * 0.56],
        ],
        '#e7263b',
      );
    } else {
      const left = norm(bearing(s.ball, h.pin) - this.heading) > 0;
      c.fillStyle = '#092939';
      c.font = '12px Bungee';
      c.textAlign = left ? 'left' : 'right';
      c.fillText(left ? '◀ PIN' : 'PIN ▶', left ? 8 : W - 8, H * 0.43);
    }
    if (!flight) {
      const { max, goal } = plan(h, s, k);
      const target = move(s.ball, max * goal, angle),
        [tx, ty] = P(target);
      c.setLineDash([3, 4]);
      path(
        c,
        [
          [x, y],
          [tx, ty],
        ],
        '#183938bb',
        2,
      );
      c.setLineDash([]);
      c.beginPath();
      c.ellipse(tx, ty, 8, 4, 0, 0, tau);
      c.strokeStyle = '#faffed';
      c.lineWidth = 1.6;
      c.stroke();
      c.fillStyle = '#ffe842';
      c.fillRect(tx - 2, ty - 2, 4, 4);
    }
    if (!map) golfer(c, x, y, phase);
    if (!flight) {
      oval(c, x - 1, y + 2, 5, 2, '#16402866');
      oval(c, x, y, 3.2, 3.2, '#ecf9ff');
      return;
    }
    const { shot: r, t } = flight,
      pt = frameAt(r, t);
    const tail = [];
    for (let i = 0; i <= 20; i++) {
      const prev = frameAt(r, Math.max(0, t - 0.38 + i * 0.019));
      tail.push(P(prev.p, prev.z));
    }
    path(c, tail, '#fdfdbcaa', 2);
    const [bx, by] = P(pt.p, pt.z);
    oval(c, ...P(pt.p), 4, 1.7, '#13432c8c');
    oval(c, bx, by, 4.2, 4.2, '#0b2735aa');
    oval(c, bx, by, 3.2, 3.2, '#fff');
  }
}
