// Texture loading never blocks input. Each table draws its base materials immediately.
const cache = new Map();
export function texture(name, paint) {
  if (!cache.has(name)) {
    const img = new Image();
    img.decoding = 'async';
    img.src = new URL('../assets/sports/' + name + '.webp', import.meta.url).href;
    cache.set(
      name,
      (img.decode
        ? img.decode()
        : new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
          })
      )
        .then(() => img)
        .catch(() => null),
    );
  }
  cache.get(name).then((img) => {
    if (img) paint(img);
  });
}
export function surface(w, h, scale = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  return c;
}
export function blend(g, ...colors) {
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
  return g;
}
export function spot(c, x, y, w, h, color) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  c.fillStyle = blend(c.createRadialGradient(0, 0, 0, 0, 0, 1), color, color.slice(0, 7) + '00');
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
export function dot(c, x, y, r, col, h = r) {
  c.beginPath();
  c.ellipse(x, y, r, h, 0, 0, 2 * Math.PI);
  c.fillStyle = col;
  c.fill();
}
export function bar(c, x, y, w, h, col, r = 0) {
  c.fillStyle = col;
  if (!r) c.fillRect(x, y, w, h);
  else {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
}
export function beam(c, x, y, w, h, color) {
  c.save();
  c.shadowBlur = 15;
  c.shadowColor = color;
  bar(c, x, y, w, h, color, 2);
  bar(c, x, y, w, h, color, 2);
  c.shadowBlur = 0;
  bar(c, x + w * 0.25, y + h * 0.25, w * 0.5, h * 0.5, '#ffffffcc', 1);
  c.restore();
}
export function sparks(c, x, y, age, color, length = 54, count = 12) {
  if (age < 0 || age >= 1) return;
  c.save();
  c.translate(x, y);
  c.globalAlpha = 1 - age;
  c.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4,
      dx = Math.cos(angle),
      dy = Math.sin(angle);
    const d = (0.16 + 0.84 * age) * length * (0.55 + 0.45 * Math.cos(i * 19.8));
    c.beginPath();
    c.moveTo(dx * d, dy * d);
    c.lineTo(dx * (d + 10 * (1 - age)), dy * (d + 10 * (1 - age)));
    c.lineWidth = i % 3 ? 1.6 : 3;
    c.strokeStyle = i % 3 ? color : '#fffbd1';
    c.stroke();
  }
  c.restore();
}
