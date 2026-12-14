import { surface, blend, spot, dot, bar, beam, sparks, texture } from './sports-art.js?v=art-1';
const ice = '#3edfff',
  red = '#ff305f',
  gold = '#ffb726';
const TAU = Math.PI * 2;
function ring(c, x, y, r, color, width = 1) {
  c.lineWidth = width;
  c.strokeStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
}

function rink(c, carbon) {
  c.save();
  c.translate(20, 20);
  bar(c, -20, -20, 440, 640, '#050a18');
  if (carbon) {
    c.globalAlpha = 0.83;
    c.drawImage(carbon, -20, -20, 440, 640);
    c.globalAlpha = 1;
  }
  c.save();
  c.beginPath();
  c.rect(0, 0, 400, 600);
  c.clip();
  bar(
    c,
    0,
    0,
    400,
    600,
    blend(
      c.createLinearGradient(0, 0, 0, 600),
      '#052962ef',
      '#061e43d9',
      '#101637e6',
      '#2b1338e6',
      '#540e30df',
    ),
  );
  for (let i = 0; i < 2; i++) {
    const x = i * 400;
    spot(c, x, 138, 99, 260, '#159fff42');
    spot(c, x, 480, 72, 270, '#ff144540');
    for (const y of [83, 518]) spot(c, x, y, 46, 17, '#f8ffff3b');
  }
  // Perforations, reflections and the centre badge are baked once.
  for (let x = 4; x < 400; x += 8)
    for (let y = 4; y < 600; y += 8) {
      dot(c, x, y + 0.65, 0.94, '#b5efff2b');
      dot(c, x, y, 0.85, '#00071f9e');
    }
  for (const [y, tint, s] of [
    [0, ice, 1],
    [600, red, -1],
  ]) {
    c.save();
    c.translate(0, y);
    c.scale(1, s);
    spot(c, 200, 0, 178, 100, tint + '35');
    ring(c, 200, 0, 110, tint + 'b0', 2);
    ring(c, 200, 0, 103, tint + '52');
    bar(c, 0, 31, 400, 1, tint + '60');
    for (const x of [77, 323]) {
      ring(c, x, 172, 26, tint + '95', 2);
      for (const f of [-1, 1]) bar(c, x + f * 30 - 3, 171, 6, 2, tint + '9e');
      dot(c, x, 172, 5, tint + '90');
    }
    bar(c, 0, 243, 400, 2, tint + '62');
    for (let i = 0; i < 4; i++)
      for (const x of [22, 378]) {
        c.strokeStyle = tint + '80';
        c.lineWidth = 2;
        const a = i * 13 + 110;
        c.beginPath();
        c.moveTo(x - 5, a);
        c.lineTo(x, a + 4);
        c.lineTo(x + 5, a);
        c.stroke();
      }
    c.restore();
  }
  bar(c, 0, 299, 400, 2, '#e6edff78');
  dot(c, 200, 300, 63, '#131b3c');
  ring(c, 200, 300, 63, '#cbd9ff8e', 2);
  ring(c, 200, 300, 56, '#bacdff3c', 1);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#aec3ff91';
  c.font = '28px Bungee, sans-serif';
  c.fillText('BBA', 200, 300);
  for (const y of [278, 322]) bar(c, 183, y, 34, 1.5, '#a3eeff80');
  c.restore();
  for (const [top, col] of [
    [true, ice],
    [false, red],
  ]) {
    c.save();
    if (!top) {
      c.translate(400, 600);
      c.rotate(Math.PI);
    }
    for (const side of [0, 1]) {
      c.save();
      if (side) {
        c.translate(400, 0);
        c.scale(-1, 1);
      }
      const metal = blend(
        c.createLinearGradient(-17, 0, -1, 0),
        '#171933',
        '#47496d',
        '#141631',
        '#070b23',
        '#565a7c',
      );
      bar(c, -18, -17, 18, 315, metal, 4);
      bar(c, -15, -17, 135, 17, '#292c48', 5);
      beam(c, -10, -11, 128, 4, col);
      beam(c, -11, -11, 4, 306, col);
      for (const y of [12, 97, 202, 282]) {
        bar(c, -18, y - 5, 17, 10, '#050d26', 3);
        dot(c, -10, y, 3, '#827fa3');
        dot(c, -10, y, 1.7, '#151633');
      }
      bar(c, 0, 0, 116, 1, col);
      c.restore();
    }
    bar(c, 118, -18, 164, 18, '#010410', 4);
    for (let i = 0; i < 15; i++) bar(c, 128 + i * 10, -14, 5, 7, col + 'b0', 1);
    for (const x of [119, 281]) {
      dot(c, x, 0, 6, col);
      dot(c, x, 0, 3, '#eefaff');
    }
    c.restore();
  }
  c.restore();
}

// Project the overhead lamps onto a bevel and grip at the same radius as the collision disc.
function striker(blue) {
  const c = surface(120, 120, 2);
  const tint = blue ? ice : red,
    body = blue ? '#0b74ff' : '#ff1038',
    deep = blue ? '#040c67' : '#710616';
  c.translate(60, 60);
  spot(c, 0, 1, 53, 53, tint + '68');
  dot(c, 0, 6, 28, '#00051791', 26);
  dot(c, 0, 0, 27, deep);
  dot(c, 0, -2, 26, blend(c.createLinearGradient(-21, -18, 21, 22), '#fff', tint, body, deep, tint));
  ring(c, 0, -2, 25, '#fffc', 1);
  dot(c, 0, -2, 21, deep);
  dot(c, 0, -1, 20, blend(c.createRadialGradient(4, 7, 0, 3, 7, 27), tint, body, deep));
  ring(c, 0, -1, 19.5, tint, 1.5);
  dot(c, 0, -1, 14, deep);
  dot(c, 0, -1, 12, tint);
  bar(c, -11, -11, 22, 14, blend(c.createLinearGradient(-11, 0, 11, 0), deep, body, tint, body, deep), 5);
  dot(c, 0, -9, 11, blend(c.createRadialGradient(-5, -15, 1, 0, -8, 12), '#fff', tint, body, deep), 10);
  dot(c, -4, -14, 3, '#ffffffb5', 1.6);
  return c.canvas;
}
export function arenaPainter(scale, invalidate) {
  const back = surface(440, 640, scale),
    cold = striker(true),
    hot = striker(false);
  rink(back);
  texture('carbon', (img) => {
    rink(back, img);
    invalidate();
  });
  return (c, m, paused, trail, flash) => {
    c.drawImage(back.canvas, -20, -20, 440, 640);
    for (const [d, img] of [
      [m.player, hot],
      [m.cpu, cold],
    ])
      c.drawImage(img, d.x - 60, d.y - 60, 120, 120);
    const { x, y } = m.puck;
    if (m.phase !== 'over' && m.phase !== 'point') {
      c.save();
      c.lineCap = 'round';
      trail.forEach(([u, v], i) => {
        const [a, b] = trail[i + 1] || [x, y];
        c.strokeStyle = `rgba(255,165,28,${0.045 * (i + 1)})`;
        c.lineWidth = 2 + i * 2;
        c.beginPath();
        c.moveTo(u, v);
        c.lineTo(a, b);
        c.stroke();
      });
      c.restore();
      spot(c, x, y, 36, 36, '#ffb62490');
      dot(c, x, y + 3, 15, '#11091a');
      dot(c, x, y, 15, gold);
      ring(c, x, y, 14, '#fff6b1', 1.6);
      dot(
        c,
        x,
        y,
        12,
        blend(c.createLinearGradient(x - 11, y - 12, x + 10, y + 10), '#afa7ac', '#25233a', '#07050b'),
      );
      ring(c, x, y, 8.5, '#c5cad163');
      dot(c, x, y, 3, '#ffd46d');
    }
    if (flash) {
      if (flash.goal)
        spot(c, 200, flash.y < 300 ? 0 : 600, 250, 240, flash.y < 300 ? '#38e9ff9a' : '#ff165b9a');
      sparks(c, flash.x, flash.y, flash.age, gold, flash.goal ? 170 : 56, flash.goal ? 32 : 12);
    }
    const title = m.remote ? '' : paused
      ? 'PAUSED'
      : m.phase === 'ready'
        ? 'TAP TO SERVE'
        : m.phase === 'over'
          ? m.you > m.them
            ? 'YOU WIN'
            : 'CPU WINS'
          : m.phase === 'point'
            ? m.serve < 0
              ? m.bankGoal
                ? 'BANK SHOT!'
                : 'GOAL!'
              : 'CPU SCORES'
            : '';
    if (!title) return;
    const col = m.phase === 'point' && m.serve > 0 ? red : ice;
    bar(c, 51, 264, 298, 72, '#060a20f5', 9);
    beam(c, 74, 333, 252, 2, col);
    c.font = '26px Bungee, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff6dc';
    c.fillText(title, 200, 300);
  };
}
