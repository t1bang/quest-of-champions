// Paint the bleachers, lighting and hardwood once per resize. The hoop,
// net, throws and live scoreboard can then move independently of the crowd.
export function arena(width, height, size, dpr) {
  const layer = document.createElement('canvas');
  layer.width = Math.round(width * dpr);
  layer.height = Math.round(height * dpr);
  const ctx = layer.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.translate(width / 2, (height - size) / 2);
  ctx.scale(size, size);
  const half = width / size / 2,
    edge = (height / size - 1) / 2;
  const rect = (x, y, w, h, fill) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  };
  const polygon = (points, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  };
  function gradient(y, y2, stops) {
    const g = ctx.createLinearGradient(0, y, 0, y2);
    for (const [at, color] of stops) g.addColorStop(at, color);
    return g;
  }
  function stripe(x, y, X, Y, line, color) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(X, Y);
    ctx.lineWidth = line;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  const glow = (x, y, r, color) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    rect(x - r, y - r, r * 2, r * 2, g);
  };
  let seed = 23;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  rect(
    -half,
    -edge,
    2 * half,
    1 + 2 * edge,
    gradient(0.08, 0.57, [
      [0, '#05051a'],
      [0.65, '#352145'],
      [1, '#6e2541'],
    ]),
  );
  glow(0, 0.35, 0.45, '#795389');
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    for (let i = 0; i < half + 0.1; i += 0.135) stripe(i, 0.37, i * 1.9, -0.08, 0.006, '#473152');
    for (let i = 0; i < half + 0.15; i += 0.07) stripe(i, 0.37, i * 1.37, 0.13, 0.002, '#241932');
    for (let i = 0; i < half + 0.1; i += 0.45) {
      const x = i + 0.25;
      polygon(
        [
          [x, 0.16],
          [x + 0.08, 0.16],
          [x + 0.24, 0.57],
          [x - 0.24, 0.57],
        ],
        gradient(0.16, 0.57, [
          [0, '#ffdc8d21'],
          [1, '#ffae6b00'],
        ]),
      );
      glow(x + 0.04, 0.16, 0.17, '#ee704fbb');
      for (let k = 0; k < 7; k++) rect(x + k * 0.014, 0.151, 0.011, 0.009, '#fff8ca');
    }
    stripe(0.012, 0.305, half, 0.305, 0.007, '#ff4940');
    stripe(0.012, 0.313, half, 0.313, 0.002, '#ffbf72');
    for (let i = 0.395; i < half - 0.044; i += 0.18) {
      const x = i,
        color = i < 0.5 ? '#bf2438' : '#472652';
      polygon(
        [
          [x - 0.047, 0.115],
          [x + 0.047, 0.115],
          [x + 0.047, 0.247],
          [x, 0.277],
          [x - 0.047, 0.247],
        ],
        '#d99254',
      );
      polygon(
        [
          [x - 0.043, 0.115],
          [x + 0.043, 0.115],
          [x + 0.043, 0.244],
          [x, 0.271],
          [x - 0.043, 0.244],
        ],
        color,
      );
      ctx.save();
      ctx.translate(x, 0.21);
      ctx.scale(side, 1);
      ctx.fillStyle = '#ffdda4';
      ctx.font = 'italic 900 .042px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(side === 1 ? '23' : '01', 0, 0);
      ctx.restore();
      rect(x - 0.024, 0.15, 0.048, 0.004, '#ffdbad');
      rect(x - 0.024, 0.223, 0.048, 0.004, '#ffdbad');
    }
    ctx.restore();
  }
  const palette = ['#5b354c', '#191933', '#e46462', '#38436d', '#ac454e', '#328e96', '#f8b553'];
  for (let row = 0; row < 9; row++) {
    const y = 0.33 + row * 0.026;
    const unit = 0.012 + 0.0016 * row;
    rect(-half, y, 2 * half, 0.02, row === 4 ? '#c62a3a' : '#1b1230');
    if (row === 4) {
      rect(-half, y + 0.003, 2 * half, 0.002, '#ff9245');
      continue;
    }
    for (let x = -half + random() * unit; x < half; x += unit * 1.18) {
      const py = y - random() * 0.009;
      const color = palette[Math.floor(random() * palette.length)];
      rect(x, py, unit, unit * 0.74, color);
      rect(
        x + 0.27 * unit,
        py - 0.53 * unit,
        unit * 0.5,
        unit * 0.54,
        random() > 0.5 ? '#ae6660' : '#392138',
      );
      rect(x + 0.21 * unit, py - 0.59 * unit, unit * 0.61, unit * 0.23, '#200e27');
      if (random() > 0.77) stripe(x, py, x - 0.006, py - unit * 0.8, 0.003, color);
      if (random() > 0.96) rect(x, py, 0.003, 0.003, '#ffebaa');
    }
  }
  rect(
    -half,
    0.32,
    2 * half,
    0.25,
    gradient(0.32, 0.57, [
      [0, '#100f2f88'],
      [0.65, '#17082052'],
      [1, '#11071bc9'],
    ]),
  );
  rect(-half, 0.557, 2 * half, 0.016, '#210912');
  rect(-half, 0.56, 2 * half, 0.005, '#ffce65');
  // Perspective planks and the painted key. Court lines converge to the same vanishing point.
  const floor = 0.575,
    bottom = 1 + edge,
    scale = (y) => 1 + (y - floor) * 3.9;
  rect(
    -half,
    floor,
    2 * half,
    bottom - floor,
    gradient(floor, bottom, [
      [0, '#9c392a'],
      [0.36, '#d86a37'],
      [0.72, '#fa994c'],
      [1, '#a13b2a'],
    ]),
  );
  for (let y = floor; y < bottom; ) {
    const Y = y + 0.015 * scale(y),
      a = scale(y),
      b = scale(Y);
    for (let x = -half - 0.22 + random() * 0.19; x < half; x += 0.2) {
      polygon(
        [
          [x * a, y],
          [(x + 0.2) * a, y],
          [(x + 0.2) * b, Y],
          [x * b, Y],
        ],
        random() > 0.5 ? '#ffcf6b14' : '#3c081a13',
      );
    }
    rect(-half, y, half * 2, 0.0015, '#61242442');
    y = Y;
  }
  for (const sign of [-1, 1]) {
    const x = sign * 0.142;
    polygon(
      [
        [x, floor],
        [x * scale(0.77), 0.77],
        [0, 0.77],
        [0, floor],
      ],
      '#a12434b5',
    );
    stripe(x, floor, x * scale(0.77), 0.77, 0.004, '#ffd4a2');
    for (let i = 1; i <= 4; i++) {
      const y = floor + i * 0.033;
      stripe(x * scale(y), y, (x + sign * 0.012) * scale(y), y, 0.004, '#ffcb99');
    }
    for (let n = 0; n < 10; n++) {
      const x = sign * (0.255 + random() * 0.055),
        y = floor + random() * 0.12;
      rect(
        x,
        y,
        0.009 + random() * 0.03,
        0.1 + random() * 0.29,
        gradient(y, 0.99, [
          [0, '#ffe38b14'],
          [1, '#ffe68b00'],
        ]),
      );
    }
  }
  ctx.beginPath();
  ctx.ellipse(0, 0.77, 0.142 * scale(0.77), 0.083, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd6a377';
  ctx.lineWidth = 0.004;
  ctx.stroke();
  stripe(-half, floor, half, floor, 0.005, '#ffdfac');
  rect(
    -half,
    0.83,
    2 * half,
    bottom - 0.83,
    gradient(0.83, bottom, [
      [0, '#30112200'],
      [1, '#35132e77'],
    ]),
  );
  return layer;
}
