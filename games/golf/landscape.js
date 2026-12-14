// Compact terrain is a separate, optional download. All dimensions are yards.
import { clamp, dist, hash, random, move, bearing, mix, offLine, lieAt } from './engine.js';

function unpack(s, signed) {
  const bytes = atob(s),
    data = new (signed ? Int16Array : Uint16Array)(bytes.length / 2);
  for (let i = 0; i < data.length; i++)
    data[i] = bytes.charCodeAt(i * 2) | (bytes.charCodeAt(i * 2 + 1) << 8);
  return data;
}
export function decodeTerrain(raw) {
  const { x, y, w, h, step } = raw;
  if (
    ![x, y, w, h, step].every(Number.isInteger) ||
    w < 2 ||
    h < 2 ||
    w > 160 ||
    h > 160 ||
    step <= 0 ||
    typeof raw.z !== 'string' ||
    typeof raw.trees !== 'string' ||
    raw.z.length > 80000 ||
    raw.trees.length > 150000
  )
    throw Error('Invalid landscape');
  const z = unpack(raw.z, true),
    trees = unpack(raw.trees, false);
  if (z.length !== w * h || trees.length % 4) throw Error('Truncated landscape');
  for (let j = 0; j < h; j++) for (let i = 1; i < w; i++) z[j * w + i] += z[j * w + i - 1];
  function height([a, b]) {
    const u = clamp((a - x) / step, 0, w - 1),
      v = clamp((b - y) / step, 0, h - 1);
    const i = Math.min(w - 2, Math.floor(u)),
      j = Math.min(h - 2, Math.floor(v)),
      dx = u - i,
      dy = v - j,
      o = i + j * w;
    return (
      ((z[o] * (1 - dx) + z[o + 1] * dx) * (1 - dy) + (z[o + w] * (1 - dx) + z[o + w + 1] * dx) * dy) * 0.25
    );
  }
  return { x, y, w, h, step, trees, height, source: raw.source };
}
export function biome(h) {
  const p = h.place || '';
  if (/Arizona|Nevada/.test(p)) return 'desert';
  if (/Florida|Gulf Shores|Hilton Head|Myrtle Beach|Sea Island|Kiawah/.test(p)) return 'palms';
  if (/Pinehurst|Southern Pines|Aberdeen|North Carolina|Georgia/.test(p)) return 'pines';
  if (
    /Nebraska/.test(p) ||
    /Sand Valley|Whistling Straits|Bandon|Sand Hills|Shinnecock|National Golf Links/i.test(h.name)
  )
    return 'dunes';
  if (/Colorado|Vermont|New Hampshire|West Virginia/.test(p)) return 'mountain';
  if (/New Brunswick|Maine|Minnesota|Wisconsin|Michigan/.test(p) || h.id === 'ELM') return 'autumn';
  return 'park';
}
export function surface(h) {
  const src = h.terrain;
  if (src) {
    const offset = src.height(h.tee);
    // Smooth high-frequency relief around the cup. A 14–35 yd grid cannot resolve the break of a real putt.
    const pin = src.height(h.pin) - offset;
    return (p) => {
      const z = src.height(p) - offset;
      const a = clamp((dist(p, h.pin) - 5) / 16, 0, 1);
      return pin + (z - pin) * a * a * (3 - 2 * a);
    };
  }
  return (p) => (h.rise / 3) * clamp(1 - dist(h.pin, p) / Math.max(1, dist(h.pin, h.tee)), 0, 1);
}
export function forest(h) {
  const seed = random(hash(h.id + '-woods-' + h.i)),
    plants = [],
    style = biome(h);
  const add = (p, height, r, pine) => {
    if (dist(p, h.pin) < 20 || dist(p, h.tee) < 12 || offLine(p, h.line) < 12) return;
    const t = lieAt(h, p);
    if (t !== 'Rough' && t !== 'Out') return;
    const kind =
      style === 'palms' && seed() < 0.5
        ? 'palm'
        : (style === 'pines' && seed() < 0.83) || pine
          ? 'pine'
          : 'oak';
    plants.push({ p, height: clamp(height, 4, 26), r: clamp(r, 1.8, 8), kind, shade: seed() });
  };
  const src = h.terrain;
  if (src?.trees.length) {
    const xs = h.line.map((p) => p[0]),
      ys = h.line.map((p) => p[1]),
      xmin = Math.min(...xs) - 210,
      xmax = Math.max(...xs) + 210,
      ymin = Math.min(...ys) - 210,
      ymax = Math.max(...ys) + 210;
    for (let i = 0; i < src.trees.length; i += 4) {
      const x = src.x + src.trees[i] * 2,
        y = src.y + src.trees[i + 1] * 2;
      if (x < xmin || x > xmax || y < ymin || y > ymax) continue;
      const packed = src.trees[i + 3];
      add([x, y], src.trees[i + 2], packed % 64, packed >= 64);
    }
  } else {
    const n = style === 'dunes' ? 32 : style === 'desert' ? 42 : 300;
    for (let i = 0; i < n; i++) {
      const j = Math.floor(seed() * (h.line.length - 1)),
        a = h.line[j],
        b = h.line[j + 1];
      const p = move(
        mix(a, b, seed()),
        (seed() > 0.5 ? 1 : -1) * (26 + seed() * 100),
        bearing(a, b) + Math.PI / 2,
      );
      add(p, 7 + seed() * 13, 2 + seed() * 4, seed() > 0.68);
    }
  }
  return plants;
}
