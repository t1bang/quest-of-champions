import { barriers, pads, teams, centerX } from './laser-arena.js?v=crew-2';

export function decorateArena({ R, flat, box, solid, quad, O, N, S, W, E, glow, light, sign, fitText, CH }) {
  const { x0, x1, z0, z1 } = R.laser;
  const shell = solid('#0d1125', 0.25, 0.6),
    frame = solid('#30395c', 0.25, 0.6);
  const trim = teams.map((t) => solid(t.color, 1, 0));
  const logo = teams.map((t) =>
    flat(
      256,
      128,
      (x, w, h) => {
        x.fillStyle = '#0e1026';
        x.fillRect(0, 0, w, h);
        x.fillStyle = t.color;
        x.fillRect(0, 0, w, 5);
        x.fillRect(0, h - 5, w, 5);
        for (let i = 0; i < 6; i++) x.fillRect(20 + i * 39, 102, 22, 4);
        fitText(x, t.name, w / 2, 59, 66, 200, t.color);
      },
      { emis: 0.96, spec: 0 },
    ),
  );
  const addPanel = (T, material, hw, y, h, d) =>
    quad(material, T, [-hw, y + h, d], [hw, y + h, d], [hw, y - h, d], [-hw, y - h, d]);
  barriers.slice(0, -1).forEach(([x, z, X, Z, h], i) => {
    const side = i === 7 ? 0 : i === 8 ? 1 : (x + X) / 2 > centerX ? 0 : 1;
    const color = teams[side].color,
      lit = trim[side];
    const horiz = X - x > Z - z;
    box(shell, O, x, X, 0, h, z, Z);
    box(lit, O, x - 2, X + 2, h, h + 6, z - 2, Z + 2);
    box(lit, O, x - 1, X + 1, 5, 10, z - 1, Z + 1);
    for (const dir of [1, -1]) {
      const T = horiz
        ? dir > 0
          ? N((x + X) / 2, Z)
          : S((x + X) / 2, z)
        : dir > 0
          ? W(X, (z + Z) / 2)
          : E(x, (z + Z) / 2);
      const hw = Math.max(X - x, Z - z) / 2;
      for (const end of [-1, 1]) {
        const u = end * (hw - 12);
        box(frame, T, u - 10, u + 10, 0, h, 0, 5);
        box(lit, T, u - 4, u + 4, h * 0.23, h * 0.83, 5, 8);
        for (let k = 0; k < 3; k++) {
          const j = end * (hw - 37 - k * 10);
          box(lit, T, j - 2, j + 2, h * 0.27, h * 0.27 + 20 - k * 4, 1, 4);
        }
      }
      addPanel(T, logo[side], Math.min(hw * 0.5, 80), h * 0.56, Math.min(hw * 0.25, 40), 2);
      glow(color, T, 0, h + 3, 7, hw * 2, 54);
    }
  });
  // Suspended runway gates, overhead rails, and a separate lane stripe
  // on the floor. Their posts stay against the walls, outside play.
  for (let i = 0; i < 7; i++) {
    const x = x1 - 265 - i * 575,
      lit = trim[+(x < centerX)];
    for (const z of [z0 + 10, z1 - 10]) {
      box(frame, O, x - 28, x + 28, 0, CH, z - 10, z + 10);
      box(lit, O, x - 5, x + 5, 8, CH - 8, z - 12, z + 12);
    }
    box(frame, O, x - 20, x + 20, CH - 24, CH, z0, z1);
    for (const offset of [0, 520, -520])
      box(lit, O, x - 7, x + 7, CH - 30, CH - 24, -2420 + offset, -2080 + offset);
  }
  for (const side of [0, 1]) {
    const { name, color } = teams[side],
      start = side ? x0 : centerX,
      end = side ? centerX : x1;
    const lit = trim[side];
    sign(name + '  /  BASE', color, side ? W(x0 + 6, -2250) : E(x1 - 6, -2250), 270, 407);
    sign(name, color, N((start + end) / 2, z0 + 11), 205, 400);
    sign(name, color, S((start + end) / 2, z1 - 11), 205, 400);
    for (const z of [-3070, -1428, -2060, -2440]) {
      box(lit, O, start + 10, end - 10, 1, 3, z - 3, z + 3);
      box(lit, O, start + 10, end - 10, CH - 38, CH - 33, z - 5, z + 5);
    }
    const bx = side ? x0 + 350 : x1 - 350;
    for (const z of [-2250, -2940, -1560]) {
      box(lit, O, bx - 100, bx + 100, 1, 3, z - 72, z + 72);
      box(shell, O, bx - 94, bx + 94, 3, 5, z - 66, z + 66);
    }
    light(O, [bx, 250, -2250], color, 1.1);
    light(O, [(start + end) / 2, 300, -2250], color, 0.85);
  }
  sign('MIDLINE', '#ffc93a', N(centerX, z0 + 14), 177, 412);
  sign('MIDLINE', '#ffc93a', S(centerX, z1 - 14), 177, 412);
  const amber = solid('#ffce43', 0.95, 0);
  for (let z = z0 + 26; z < z1 - 10; z += 80) box(amber, O, centerX - 4, centerX + 4, 2, 3, z, z + 45);
  for (const [i, pad] of pads.entries()) {
    const { x, z, color, label } = pad;
    const mat = flat(
      256,
      256,
      (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#090b20';
        ctx.beginPath();
        ctx.arc(128, 128, 121, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 10;
        ctx.stroke();
        ctx.setLineDash([20, 6]);
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(128, 128, 106, 0, Math.PI * 2);
        ctx.stroke();
        fitText(ctx, label, 128, 128, 74, 174, color);
      },
      { emis: 1, spec: 0 },
    );
    mat.fb = 'power-' + i;
    const T = N(x, z);
    quad(mat, T, [-105, 8, -105], [105, 8, -105], [105, 8, 105], [-105, 8, 105]);
    light(T, [0, 84, 0], color, 0.6);
  }
}
