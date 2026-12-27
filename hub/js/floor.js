// The arcade in miniature: every game is a machine on the floor and every little person is a player.
// createFloor(canvas, { games, onPick }) draws it and returns the controls the page uses. It knows nothing about where
// the numbers come from: setCrowd({ golf: 3 }) puts three people at the golf machine.
import * as THREE from '../vendor/three.js';

const INK = '#1f1235', CREAM = '#fff4dc';
const SHIRTS = ['#ffffff', '#ff5a4d', '#ffc21a', '#38c6b4', '#5b8cff', '#ff8ac2', '#a6e05a', '#ff9540', '#c8b6ff', '#2b2140'];
const HAIR = ['#1d1210', '#1d1210', '#3a2216', '#6b3f1f', '#0f0c18', '#a5632a', '#ff5a8a', null];
const SKINS = ['#f3c9a4', '#d89f72', '#a86b43', '#7a4a2c', '#5a3420', '#e8b48a'];
const UP = new THREE.Vector3(0, 1, 0);
const rand = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 2147483646; return h + 1; };

// ---------- a tiny geometry builder: triangles with a colour and a place in the art atlas ----------
class Build {
  constructor(atlas) { this.p = []; this.n = []; this.c = []; this.u = []; this.at = atlas; this.white = [(atlas.w - 8) / atlas.w, 1 - 8 / atlas.h]; this.m = new THREE.Matrix4(); }
  place(x, z, turn = 0, y = 0, s = 1) { this.m.makeRotationY(turn).setPosition(x, y, z); if (s !== 1) this.m.scale(new THREE.Vector3(s, s, s)); return this; }
  tri(a, b, c, col, ua, ub, uc) {
    const A = new THREE.Vector3(...a).applyMatrix4(this.m), B = new THREE.Vector3(...b).applyMatrix4(this.m), C = new THREE.Vector3(...c).applyMatrix4(this.m);
    const N = B.clone().sub(A).cross(C.clone().sub(A)).normalize(), k = col.isColor ? col : new THREE.Color(col);
    for (const [v, w] of [[A, ua], [B, ub], [C, uc]]) { this.p.push(v.x, v.y, v.z); this.n.push(N.x, N.y, N.z); this.c.push(k.r, k.g, k.b); const q = w || this.white; this.u.push(q[0], q[1]); }
  }
  quad(a, b, c, d, col, rect) {                     // a top-left, b bottom-left, c bottom-right, d top-right as seen from the front
    let ua, ub, uc, ud;
    if (rect) { const [x, y, w, h] = rect, X = v => (x + v * w) / this.at.w, Y = v => 1 - (y + v * h) / this.at.h; ua = [X(.01), Y(.01)]; ub = [X(.01), Y(.99)]; uc = [X(.99), Y(.99)]; ud = [X(.99), Y(.01)]; }
    this.tri(a, b, c, col, ua, ub, uc); this.tri(a, c, d, col, ua, uc, ud);
  }
  box(x, y, z, w, h, d, col, top) {                 // centre x and z, bottom y
    const X0 = x - w / 2, X1 = x + w / 2, Y1 = y + h, Z0 = z - d / 2, Z1 = z + d / 2, t = top || col;
    this.quad([X0, Y1, Z1], [X0, y, Z1], [X1, y, Z1], [X1, Y1, Z1], col); this.quad([X1, Y1, Z1], [X1, y, Z1], [X1, y, Z0], [X1, Y1, Z0], col);
    this.quad([X1, Y1, Z0], [X1, y, Z0], [X0, y, Z0], [X0, Y1, Z0], col); this.quad([X0, Y1, Z0], [X0, y, Z0], [X0, y, Z1], [X0, Y1, Z1], col);
    this.quad([X0, Y1, Z0], [X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], t);
  }
  cyl(x, y, z, r, h, col, n = 14, r2 = r, top) {
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      this.quad([x + ca * r2, y + h, z + sa * r2], [x + ca * r, y, z + sa * r], [x + cb * r, y, z + sb * r], [x + cb * r2, y + h, z + sb * r2].map(v => v), col);
      this.tri([x, y + h, z], [x + cb * r2, y + h, z + sb * r2], [x + ca * r2, y + h, z + sa * r2], top || col);
    }
  }
  disc(x, y, z, r, col, n = 20, face = 'z') {      // a flat round face looking toward +z
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = t => face === 'z' ? [x + Math.cos(t) * r, y + Math.sin(t) * r, z] : [x + Math.cos(t) * r, y, z - Math.sin(t) * r]; this.tri([x, y, z], P(a), P(b), col); }
  }
  ball(x, y, z, r, col, n = 8) {
    for (let i = 0; i < n; i++) for (let j = 0; j < n / 2; j++) {
      const P = (a, b) => { const t = a / n * 6.2832, f = b / (n / 2) * 3.1416; return [x + r * Math.sin(f) * Math.cos(t), y + r * Math.cos(f), z + r * Math.sin(f) * Math.sin(t)]; };
      this.quad(P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), P(i, j), col);
    }
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); return g; }
  get count() { return this.p.length / 3; }
}

// ---------- the machines ----------
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const PROFILE = [[.02, 0], [.02, 2.98], [.98, 2.98], [1.06, 2.46], [.70, 2.36], [.94, 1.46], [1.36, 1.24], [1.36, 1.08], [1.10, .98], [1.10, 0]];   // side view of an upright cabinet: [forward, up]
function upright(b, g, col, uv) {                  // b.solid is lit by the room, b.glow is not (screens and marquees)
  const W = .78, P = PROFILE, S = b.solid, G = b.glow, dark = mix(col, INK, .62), lit = mix(col, '#ffffff', .18);
  const face = (i, m, c, rect) => { const [z0, y0] = P[i], [z1, y1] = P[i + 1]; m.quad([-W, y0, z0], [-W, y1, z1], [W, y1, z1], [W, y0, z0], c, rect); };
  face(1, S, lit); face(2, G, '#ffffff', uv.m); face(3, S, INK); face(4, G, '#ffffff', uv.s); face(5, S, mix(col, '#ffffff', .55)); face(6, S, lit); face(7, S, dark); face(8, S, dark);
  S.quad([W, 2.98, .02], [W, 0, .02], [-W, 0, .02], [-W, 2.98, .02], dark);
  for (const side of [1, -1]) {                    // the painted sides, cut to the cabinet's outline
    const x = W * side, [ux, uy, uw, uh] = uv.d, U = ([z, y]) => [(ux + (side > 0 ? 1 - z / 1.36 : z / 1.36) * uw) / S.at.w, 1 - (uy + (1 - y / 2.98) * uh) / S.at.h];
    for (const [i, j, k] of [[0, 9, 8], [0, 8, 5], [8, 7, 6], [8, 6, 5], [0, 5, 1], [5, 4, 1], [4, 3, 1], [3, 2, 1]]) {
      const T = [P[i], P[j], P[k]].map(q => [x, q[1], q[0]]), Q = [P[i], P[j], P[k]].map(U);
      side > 0 ? S.tri(T[0], T[2], T[1], '#ffffff', Q[0], Q[2], Q[1]) : S.tri(T[0], T[1], T[2], '#ffffff', Q[0], Q[1], Q[2]);
    }
  }
  S.box(-.36, 1.3, 1.14, .05, .2, .05, INK); S.ball(-.36, 1.55, 1.14, .085, '#ff3b30', 8);       // stick and buttons
  for (const [i, c] of ['#ffd23e', '#38c6b4', '#ff5a4d'].entries()) S.cyl(.06 + i * .2, 1.3, 1.17 - (i % 2) * .06, .07, .06, c, 10);
  S.quad([-.2, .72, 1.112], [-.2, .2, 1.112], [.2, .2, 1.112], [.2, .72, 1.112], mix(dark, '#000000', .35)); S.box(-.08, .5, 1.12, .05, .1, .02, '#ffc21a'); S.box(.08, .5, 1.12, .05, .1, .02, '#ffc21a');
}
function phone(b, g, col, uv) {                    // LIVE games are giant phones in front of a ring light
  const S = b.solid, G = b.glow, W = .72, H = 2.5, y = .36, z = .5;
  S.cyl(0, 0, .3, .52, .1, '#ffffff', 18); S.box(0, .1, .3, .16, .4, .16, '#ffffff');
  S.box(0, y, z, W * 2, H, .16, '#241a3a', '#3a2d58');
  G.quad([-W + .07, y + H - .09, z + .084], [-W + .07, y + .09, z + .084], [W - .07, y + .09, z + .084], [W - .07, y + H - .09, z + .084], '#ffffff', uv.p);
  const R = 1.34, r = .12, cy = 1.64, N = 32;
  for (let i = 0; i < N; i++) {
    const a = i / N * 6.2832, c = (i + 1) / N * 6.2832, P = (t, rr, zz) => [Math.cos(t) * rr, cy + Math.sin(t) * rr, zz];
    G.quad(P(c, R + r, .18), P(c, R - r, .18), P(a, R - r, .18), P(a, R + r, .18), '#ffffff');
    S.quad(P(a, R + r, .18), P(a, R + r, .04), P(c, R + r, .04), P(c, R + r, .18), '#cfc6ea');
  }
}
const wood = '#d89a5b', steel = '#c9c4da';
const PROPS = {
  pool(S) { S.box(0, .5, 0, 2.5, .22, 1.4, '#8a4b26'); S.box(0, .7, 0, 2.2, .04, 1.1, '#1f9d62'); for (const [x, z] of [[-1, -.5], [1, -.5], [-1, .5], [1, .5]]) S.box(x, 0, z, .18, .5, .18, '#6d3819'); [['#ffd23e', .5, .1], ['#ff5a4d', .68, -.06], ['#5b8cff', .62, .22], ['#ffffff', -.6, 0], ['#2b2140', .8, .12]].forEach(([c, x, z]) => S.ball(x, .8, z, .075, c, 6)); },
  hockey(S) { S.box(0, .5, 0, 2.3, .22, 1.3, '#ff5a4d'); S.box(0, .7, 0, 2.05, .04, 1.05, '#f4f8ff'); S.box(0, .745, 0, .05, .005, 1.05, '#ff5a4d'); S.box(-.9, 0, 0, .2, .5, .9, INK); S.box(.9, 0, 0, .2, .5, .9, INK); S.cyl(-.6, .745, .1, .13, .1, '#ff5a4d', 10); S.cyl(.6, .745, -.15, .13, .1, '#5b8cff', 10); S.cyl(.1, .745, .1, .08, .03, INK, 8); },
  darts(S) { S.box(0, 0, 0, 1.3, 2.6, .16, '#7b4526'); S.disc(0, 1.7, .09, .52, INK); S.disc(0, 1.7, .1, .44, '#e8dcc0'); S.disc(0, 1.7, .11, .3, '#d9262b'); S.disc(0, 1.7, .12, .17, '#1f9d62'); S.disc(0, 1.7, .13, .07, '#d9262b'); },
  bowling(S) { S.box(0, 0, 0, 1.1, .12, 4.4, INK, '#e9b873'); for (const [x, z] of [[0, -1.6], [-.17, -1.85], [.17, -1.85], [-.33, -2.05], [0, -2.05], [.33, -2.05]]) { S.cyl(x, .12, z, .07, .26, '#ffffff', 8, .05); S.ball(x, .45, z, .06, '#ffffff', 6); } S.ball(.05, .29, 1.2, .17, '#5b3bd6', 10); S.box(-.62, 0, 0, .12, .16, 4.4, '#ff5a4d'); S.box(.62, 0, 0, .12, .16, 4.4, '#ff5a4d'); },
  roller(S) { S.box(0, 0, .35, 1.2, .5, 1.9, '#5b3bd6', wood); S.box(0, 0, -.85, 1.2, 1.5, .5, '#5b3bd6'); S.quad([-.52, 1.44, -.8], [-.52, .5, -.35], [.52, .5, -.35], [.52, 1.44, -.8], '#ffd23e'); for (const [y, z, r] of [[.75, -.46, .2], [1.0, -.58, .13], [1.24, -.69, .09]]) S.box(0, y, z, r * 2, .05, .09, INK); S.box(0, 1.5, -.95, 1.2, .5, .1, '#ff8ac2'); },
  claw(S) { S.box(0, 0, 0, 1.3, .85, 1.2, '#ff8ac2'); for (const [x, z] of [[-.6, -.55], [.6, -.55], [-.6, .55], [.6, .55]]) S.box(x, .85, z, .08, 1.35, .08, '#ffffff'); S.box(0, 2.2, 0, 1.36, .42, 1.26, '#e2487d'); [['#ffd23e', -.3, .1], ['#38c6b4', .1, -.2], ['#5b8cff', .3, .2], ['#ff5a4d', -.1, .3], ['#ffffff', -.35, -.3], ['#ff9540', .36, -.18]].forEach(([c, x, z]) => S.ball(x, 1.02, z, .19, c, 8)); S.box(.1, 1.75, 0, .04, .45, .04, steel); S.ball(.1, 1.7, 0, .1, steel, 6); },
  shootem(S) { S.box(0, 0, .3, 1.5, .5, 1.8, '#ff9540', INK); S.box(0, 0, -.7, 1.5, 2.7, .12, '#ffffff'); S.box(0, 1.75, -.62, .8, .6, .04, '#ff5a4d'); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; S.box(Math.cos(a) * .24, 1.72, -.34 + Math.sin(a) * .24, .09, .05, .09, '#ff5a4d'); } S.ball(-.3, .62, .5, .15, '#ff8c2e', 8); S.ball(.25, .62, .8, .15, '#ff8c2e', 8); },
  lasertag(S) { S.box(-.95, 0, 0, .3, 2.6, .5, '#241a3a'); S.box(.95, 0, 0, .3, 2.6, .5, '#241a3a'); S.box(0, 2.3, 0, 2.2, .5, .5, '#241a3a'); S.box(-.78, .3, .26, .06, 1.9, .02, '#c7fa63'); S.box(.78, .3, .26, .06, 1.9, .02, '#c7fa63'); S.box(0, 2.45, .26, 1.4, .1, .02, '#c7fa63'); S.box(0, 0, 0, 1.6, .03, .5, '#4a3a78'); },
  bot(S) { S.box(0, 0, 0, 1.4, .8, 1.1, '#5aa82e'); S.box(0, .8, 0, 1.3, .06, 1, '#2b2140'); for (const [x, z] of [[-.4, -.22], [0, -.22], [.4, -.22], [-.2, .2], [.2, .2]]) { S.cyl(x, .86, z, .14, .1, INK, 8); } S.ball(-.4, 1.05, -.22, .14, '#a6e05a', 8); S.ball(.2, 1.02, .2, .14, '#a6e05a', 8); S.box(0, 0, -.5, 1.4, 2, .12, '#5aa82e'); S.box(0, 1.4, -.42, 1.1, .4, .04, '#ffd23e'); },
  pilot(S) { S.box(0, 0, .1, 1.3, .5, 1.8, '#2f62e0'); S.box(0, .5, -.6, 1.3, 1.2, .4, '#2f62e0'); S.box(0, .85, -.38, 1, .65, .04, '#0e1a3e'); S.box(0, .5, .55, .7, .9, .14, INK); S.box(0, .5, .3, .7, .16, .5, INK); S.box(0, .66, -.15, .08, .3, .08, steel); S.box(0, 1.7, -.6, 1.4, .25, .5, '#ffffff'); },
  peg(S) { S.box(0, 0, 0, 1.4, .7, .6, '#e2487d'); S.box(0, .7, -.15, 1.4, 1.9, .16, '#5b3bd6'); for (let r = 0; r < 5; r++) for (let c = 0; c < 5 - (r % 2); c++) S.ball(-.5 + (r % 2) * .125 + c * .25, 1 + r * .3, -.04, .045, '#ffd23e', 5); S.ball(.1, 2.35, -.02, .09, '#ff5a4d', 7); },
  steps(S) { S.box(0, 0, 0, 2, .14, 1.6, INK); ['#ff5a4d', '#ffd23e', '#38c6b4', '#5b8cff', '#ffffff', '#ff8ac2'].forEach((c, i) => S.box(-.62 + (i % 3) * .62, .14, -.36 + Math.floor(i / 3) * .72, .54, .05, .6, c)); S.box(0, 0, -.95, 2, 1.9, .14, '#e2487d'); S.box(0, 1.05, -.86, 1.6, .7, .02, '#ffd23e'); },
  beats(S) { S.box(0, 0, 0, 1.3, .72, .8, '#2b2140'); for (let i = 0; i < 12; i++) S.box(-.42 + (i % 4) * .28, .72, -.22 + Math.floor(i / 4) * .24, .22, .05, .18, ['#ff5a4d', '#ffd23e', '#38c6b4', '#5b8cff', '#ff8ac2'][i % 5]); },
  keys88(S) { S.box(0, .62, 0, 1.8, .12, .5, INK, '#ffffff'); for (let i = 0; i < 11; i++) if (![2, 6, 9].includes(i)) S.box(-.78 + i * .155, .74, -.08, .07, .04, .28, INK); S.box(-.7, 0, 0, .08, .62, .4, steel); S.box(.7, 0, 0, .08, .62, .4, steel); },
  kit(S) { S.cyl(0, 0, 0, .1, .1, INK, 6); S.cyl(0, .05, .1, .42, .62, '#ff5a4d', 14, .42, '#ffffff'); S.cyl(-.62, .3, .25, .27, .3, '#ffd23e', 12, .27, '#ffffff'); S.cyl(.62, .3, .25, .27, .3, '#38c6b4', 12, .27, '#ffffff'); S.cyl(-.62, 1.05, -.2, .34, .03, '#ffc21a', 14); S.cyl(.62, 1.15, -.2, .34, .03, '#ffc21a', 14); S.box(-.62, 0, -.2, .04, 1.05, .04, steel); S.box(.62, 0, -.2, .04, 1.15, .04, steel); },
  guitar(S) { S.box(0, 0, 0, .7, .08, .5, INK); S.ball(0, .5, .05, .34, '#d9262b', 10); S.ball(0, .92, .05, .25, '#d9262b', 10); S.box(0, 1, .08, .12, 1.15, .08, '#7b4526'); S.box(0, 2.1, .08, .2, .28, .08, INK); },
  vocals(S) { S.cyl(0, 0, 0, .34, .06, INK, 14); S.box(0, .06, 0, .05, 1.35, .05, steel); S.ball(0, 1.52, 0, .16, '#8f88a8', 9); S.cyl(0, 1.3, 0, .06, .18, INK, 8); },
  wax(S) { S.box(0, 0, 0, 1.7, .74, .8, '#ffffff', INK); for (const x of [-.45, .45]) { S.cyl(x, .74, 0, .33, .05, '#0f0a1c', 18); S.cyl(x, .79, 0, .11, .01, '#ff5a4d', 12); } S.box(0, .74, 0, .12, .06, .5, '#ffc21a'); },
  nameless(S) { S.cyl(0, 0, 0, .62, .42, '#8f88a8', 7, .42, '#b3adc8'); S.box(0, .42, 0, .1, 1.05, .05, '#eef3ff'); S.box(0, 1.35, 0, .44, .08, .1, '#ffc21a'); S.box(0, 1.43, 0, .08, .26, .08, '#7b4526'); S.ball(0, 1.75, 0, .08, '#ffc21a', 6); },
};

// Not games: places on the floor that open other parts of the hub.
const PLACES = {
  bar(S) { S.box(0, 0, 0, 3.6, 1.05, .9, '#7b4526', '#ffc21a'); S.box(0, .12, .47, 3.4, .1, .04, '#ffc21a'); S.box(0, 0, -1.25, 3.6, 2.5, .3, '#5a2f1a'); for (let r = 0; r < 2; r++) { S.box(0, 1.25 + r * .62, -1.04, 3.3, .06, .22, '#ffc21a'); for (let i = 0; i < 9; i++) S.cyl(-1.45 + i * .36, 1.31 + r * .62, -1.02, .07, .3, ['#ff5a4d', '#38c6b4', '#ffd23e', '#5b8cff', '#ffffff', '#ff8ac2'][(i * 5 + r * 2) % 6], 7, .05); } for (const x of [-1.2, -.1, 1]) { S.cyl(x, 0, .95, .05, .6, steel, 6); S.cyl(x, .6, .95, .22, .1, '#d9262b', 12); } S.cyl(.3, 0, -.6, .25, 1, '#ffffff', 12, .2); S.ball(.3, 1.24, -.6, .21, '#a86b43', 9); S.ball(.3, 1.34, -.65, .2, '#241018', 9); },
  prizes(S) { S.box(0, 0, 0, 3.6, 1, .8, '#ffffff', '#ffd23e'); for (let i = 0; i < 6; i++) S.box(-1.5 + i * .6, 0, .41, .3, 1, .02, '#ff5a4d'); S.box(0, 0, -1.2, 3.6, 2.7, .24, '#e2487d'); [['#ffd23e', -1.4, 1.9], ['#38c6b4', -.75, 2.05], ['#5b8cff', -.1, 1.9], ['#ffffff', .55, 2.05], ['#ff9540', 1.2, 1.9], ['#a6e05a', -1.1, 1.3], ['#ff5a4d', -.4, 1.3], ['#c8b6ff', .3, 1.3], ['#ffd23e', 1, 1.3]].forEach(([c, x, y]) => { S.ball(x, y, -.98, .22, c, 8); S.ball(x - .13, y + .2, -.96, .08, c, 5); S.ball(x + .13, y + .2, -.96, .08, c, 5); }); S.box(0, 2.7, -1.2, 3.8, .5, .34, '#ffd23e'); S.box(-1.1, 1, 0, .5, .32, .3, '#38c6b4'); S.box(.9, 1, .05, .4, .4, .4, '#ff5a4d'); S.box(.9, 1, .26, .1, .4, .01, '#ffffff'); },
  stage(S) { S.cyl(0, 0, 0, 2.5, .28, '#ffffff', 36, 2.5, '#6fe3ff'); S.cyl(0, .28, 0, 2.05, .05, '#2f5bff', 36, 2.05, '#2f5bff'); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + .4; S.box(1.05 + Math.cos(a) * .26, .33, .9 + Math.sin(a) * .26, .06, 1.1, .06, '#241a3a'); } S.box(1.05, 1.42, .9, .42, .36, .62, '#241a3a'); S.cyl(1.05, 1.5, .9, .1, .2, '#241a3a', 8); S.box(1.05, 1.78, .9, .12, .12, .3, '#ff3b30'); S.box(-.9, .33, -.6, 1.5, .34, .62, '#ff5a8a'); S.box(-.9, .67, -.84, 1.5, .5, .16, '#ff5a8a'); },
};

// ---------- where everything stands ----------
const T = Math.PI / 2;
const MAIN_ROOM = { x0: -12.4, x1: 11.6, z0: -8.6, z1: 8 }, LIVE_ROOM = { x0: -7.8, x1: 7.2, z0: -6, z1: 5.2 };
export function layout(games) {
  const spots = {}, cab = games.filter(g => g.site === 'main'), live = games.filter(g => g.site === 'live' && !g.page);
  cab.slice(0, 9).forEach((g, i) => spots[g.id] = { room: 'main', x: -9.2 + i * 2.32, z: -8.35, turn: 0, r: 1.3 });
  cab.slice(9, 15).forEach((g, i) => spots[g.id] = { room: 'main', x: -12.15, z: -5.3 + i * 2.32, turn: T, r: 1.3 });
  const at = (id, x, z, turn = 0, r = 1.3) => spots[id] = { room: 'main', x, z, turn, r };
  at('pool', -6.6, -2.2, 0, 1.7); at('hockey', -2.9, -2.2, 0, 1.6); at('bowling', 10.4, -.4, 0, 1.6); at('darts', 8, -3, 0, 1); at('roller', 5.6, -2.5, 0, 1.2); at('claw', 3.4, -2.6, 0, 1.1); at('shootem', .8, -2.4, 0, 1.2);
  at('lasertag', -7.6, 1.6, 0, 1.4); at('bot', -4.7, 1.7, 0, 1.1); at('pilot', -2.4, 1.6, 0, 1.1); at('peg', 0, 1.8, 0, 1.1); at('steps', 3, 2.1, 0, 1.4); at('nameless', 6.6, 2.2, 0, .9);
  at('wax', -9.6, 5.4, 0, 1.2); at('beats', -7.4, 5.6, 0, 1); at('keys88', -5.2, 5.6, 0, 1.1); at('kit', -3, 5.3, 0, 1.1); at('guitar', -1.1, 5.4, 0, .8); at('vocals', .3, 5.6, 0, .8);
  spots.bar = { room: 'main', x: 3.9, z: 6.1, turn: 0, r: 1.9, place: true }; spots.prizes = { room: 'main', x: 8.7, z: 5.6, turn: 0, r: 1.9, place: true }; spots.stage = { room: 'live', x: 1.2, z: 1.2, turn: 0, r: 2.4, place: true };
  live.slice(0, 6).forEach((g, i) => spots[g.id] = { room: 'live', x: -5.2 + i * 2.42, z: -5.7, turn: 0, r: 1.4 });
  live.slice(6, 11).forEach((g, i) => spots[g.id] = { room: 'live', x: -7.5, z: -2.7 + i * 2.05, turn: T, r: 1.4 });
  return spots;
}

export async function createFloor(canvas, { games, onPick = () => {}, onHover = () => {}, base = '.' }) {
  const [atlas, img] = await Promise.all([fetch(base + '/art/atlas.json').then(r => r.json()), new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY' }).loadAsync(base + '/art/atlas.webp'), document.fonts.load('40px "Tilt Warp"', 'BIG BANG')]);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-10, 10, 10, -10, -120, 200), rig = { x: 0, y: 0, zoom: 1, wide: true };
  const map = new THREE.Texture(img); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4; map.needsUpdate = true;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const group = { main: new THREE.Group(), live: new THREE.Group() }; scene.add(group.main, group.live);
  const spots = layout(games), byId = Object.fromEntries(games.map(g => [g.id, g]));

  // ---- textures drawn here: carpet, walls, signs, soft light ----
  const draw = (w, h, fn, repeat) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const carpet = (bg, cols, seed) => draw(512, 512, (x, w) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, w); const r = rand(seed); x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 0; i < 46; i++) {
      const X = r() * w, Y = r() * w, a = r() * 6.28, s = 9 + r() * 15, c = cols[i % cols.length], kind = i % 5;
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]]) {
        x.save(); x.translate(X + dx, Y + dy); x.rotate(a); x.fillStyle = x.strokeStyle = c; x.lineWidth = 6;
        if (kind === 0) { x.beginPath(); x.arc(0, 0, s * .45, 0, 6.29); x.fill(); }
        else if (kind === 1) { x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(-s / 2, -s, 0, 0); x.quadraticCurveTo(s / 2, s, s, 0); x.stroke(); }
        else if (kind === 2) { x.beginPath(); x.moveTo(0, -s * .7); x.lineTo(s * .65, s * .5); x.lineTo(-s * .65, s * .5); x.closePath(); x.fill(); }
        else if (kind === 3) { x.beginPath(); x.arc(0, 0, s * .5, 0, 6.29); x.stroke(); }
        else { x.beginPath(); x.moveTo(-s * .7, 0); x.lineTo(s * .7, 0); x.stroke(); }
        x.restore();
      }
    }
  }, true);
  const lit = new THREE.MeshLambertMaterial({ map, vertexColors: true }), glow = new THREE.MeshBasicMaterial({ map, vertexColors: true });
  const soft = draw(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });

  // ---- rooms ----
  function room(G, R, o) {
    const w = R.x1 - R.x0, d = R.z1 - R.z0, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, H = o.h;
    const shape = new THREE.Shape(), rr = 1.1, X = w / 2 + .55, Z = d / 2 + .55;
    shape.moveTo(-X + rr, -Z); shape.lineTo(X - rr, -Z); shape.quadraticCurveTo(X, -Z, X, -Z + rr); shape.lineTo(X, Z - rr); shape.quadraticCurveTo(X, Z, X - rr, Z); shape.lineTo(-X + rr, Z); shape.quadraticCurveTo(-X, Z, -X, Z - rr); shape.lineTo(-X, -Z + rr); shape.quadraticCurveTo(-X, -Z, -X + rr, -Z);
    const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .8, bevelEnabled: false, curveSegments: 10 }), new THREE.MeshLambertMaterial({ color: o.slab })); slab.rotation.x = -Math.PI / 2; slab.position.set(cx, -.86, cz); slab.receiveShadow = true; G.add(slab);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: o.carpet })); o.carpet.repeat.set(w / 7, d / 7); floor.rotation.x = -Math.PI / 2; floor.position.set(cx, 0, cz); floor.receiveShadow = true; G.add(floor);
    const wall = (len, x, z, turn) => {
      const t = draw(1024, 256, (c, W, HH) => { c.fillStyle = o.wall; c.fillRect(0, 0, W, HH); let y = HH * .16; for (const [k, hh] of o.stripes) { c.fillStyle = k; c.fillRect(0, y, W, hh); y += hh; } c.fillStyle = o.skirt; c.fillRect(0, HH - 16, W, 16); });
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, H, .3), [0, 1, 2, 3, 4, 5].map(i => new THREE.MeshLambertMaterial(i === 4 ? { map: t } : { color: i === 2 ? o.cap : o.wall })));
      m.position.set(x, H / 2, z); m.rotation.y = turn; m.receiveShadow = true; m.castShadow = true; G.add(m);
    };
    wall(w + .3, cx, R.z0 - .15, 0); wall(d, R.x0 - .15, cz, T);
    const sign = draw(1024, 200, (c, W, HH) => { c.textAlign = 'center'; c.textBaseline = 'middle'; let f = 168; do c.font = `${f -= 4}px "Tilt Warp"`; while (c.measureText(o.sign).width > W - 40); for (let i = 12; i > 0; i--) { c.fillStyle = o.signShade; c.fillText(o.sign, W / 2 + i, HH / 2 + i); } c.fillStyle = o.signInk; c.fillText(o.sign, W / 2, HH / 2); });
    const sw = o.signW, s = new THREE.Mesh(new THREE.PlaneGeometry(sw, sw * 200 / 1024), new THREE.MeshBasicMaterial({ map: sign, transparent: true })); s.position.set(o.signX, H + sw * .085, R.z0 - .1); G.add(s);
    return { cx, cz, w, d };
  }
  const dim = {
    main: room(group.main, MAIN_ROOM, { h: 3.7, slab: '#ffffff', wall: '#e5382f', cap: '#ff7a5c', skirt: '#9c1d22', stripes: [['#ff8a3d', 22], ['#ffc21a', 22], [CREAM, 22]], carpet: carpet('#33204f', ['#ff6a5a', '#ffc21a', '#3fd0be', '#7da2ff', '#ff9ccc'], 11), sign: 'BIG BANG ARCADE', signInk: '#ffffff', signShade: '#7a1420', signW: 16, signX: -.4 }),
    live: room(group.live, LIVE_ROOM, { h: 3.7, slab: '#ffffff', wall: '#2f5bff', cap: '#7f9dff', skirt: '#1b3bb8', stripes: [['#6fe3ff', 16], ['#ffffff', 16]], carpet: carpet('#17306f', ['#6fe3ff', '#ffffff', '#ff8ac2', '#c7fa63'], 29), sign: 'LIVE', signInk: '#ffffff', signShade: '#12307f', signW: 9, signX: -.3 }),
  };

  // ---- machines ----
  const parts = { main: { solid: new Build(atlas), glow: new Build(atlas) }, live: { solid: new Build(atlas), glow: new Build(atlas) } }, screens = {}, picks = [];
  const pickMat = new THREE.MeshBasicMaterial({ visible: false });
  for (const g of [...games, ...Object.keys(PLACES).map(id => ({ id, place: true, color: '#ffffff' }))]) {
    const s = spots[g.id]; if (!s) continue;
    const b = parts[s.room], uv = atlas.uv[g.id], from = b.glow.count;
    const k = g.place ? 1 : uv ? 1.14 : 1.12; b.solid.place(s.x, s.z, s.turn, 0, k); b.glow.place(s.x, s.z, s.turn, 0, k);
    let h = 3.3;
    if (uv && uv.p) phone(b, g, g.color, uv); else if (uv) upright(b, g, g.color, uv); else if (g.place) { PLACES[g.id](b.solid); h = g.id === 'stage' ? 1.4 : 2.6; } else if (PROPS[g.id]) { PROPS[g.id](b.solid); h = ['darts', 'claw', 'shootem', 'lasertag', 'peg', 'guitar'].includes(g.id) ? 2.6 : 1.7; } else { b.solid.box(0, 0, .5, 1.4, 2.4, 1, g.color); }
    screens[g.id] = { room: s.room, from, to: b.glow.count };
    const deep = uv ? .7 : 0, pick = new THREE.Mesh(new THREE.BoxGeometry(uv ? 2 : s.r * 1.7, h, uv ? 1.7 : s.r * 1.5), pickMat);
    pick.position.set(s.x + Math.sin(s.turn) * deep, h / 2, s.z + Math.cos(s.turn) * deep); pick.rotation.y = s.turn; pick.userData.id = g.id; group[s.room].add(pick); picks.push(pick);
    s.top = h; s.front = g.place ? 1.4 : uv ? 1.95 : g.id === 'bowling' ? 2.6 : g.id === 'darts' ? 1.2 : s.r + .1; s.deep = deep;
  }
  const glowMesh = {};
  for (const k of ['main', 'live']) {
    const a = new THREE.Mesh(parts[k].solid.geo(), lit); a.castShadow = a.receiveShadow = true; group[k].add(a);
    glowMesh[k] = new THREE.Mesh(parts[k].glow.geo(), glow); group[k].add(glowMesh[k]);
  }
  // ---- light on the carpet in front of each machine, and a ring under the one that is selected ----
  const pools = {}, poolGeo = new THREE.PlaneGeometry(1, 1);
  for (const id in spots) {
    const s = spots[id]; if (s.place) continue; const m = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ map: soft, color: mix((byId[id] || {}).color || '#ffffff', '#ffffff', .35), transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2;
    const f = s.front * .75; m.position.set(s.x + Math.sin(s.turn) * f, .02, s.z + Math.cos(s.turn) * f); m.scale.set(4.4, 4.4, 1); m.renderOrder = 1; group[s.room].add(m); pools[id] = m;
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.visible = false; ring.renderOrder = 2; scene.add(ring);

  // ---- light ----
  const sky = new THREE.HemisphereLight('#ffffff', '#b98ad0', 2.1), sun = new THREE.DirectionalLight('#fff3da', 2.3); sun.position.set(-13, 28, 15); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 3; scene.add(sky, sun, sun.target);
  const DAY = { sky: new THREE.Color('#ffffff'), ground: new THREE.Color('#c79bdc'), sun: new THREE.Color('#fff3da') }, NIGHT = { sky: new THREE.Color('#8f8cff'), ground: new THREE.Color('#3b2466'), sun: new THREE.Color('#a9b4ff') };
  let light = 1;                                    // 1 = daytime, 0 = the middle of the night
  function setLight(v) { light = Math.max(0, Math.min(1, v)); sky.color.lerpColors(NIGHT.sky, DAY.sky, light); sky.groundColor.lerpColors(NIGHT.ground, DAY.ground, light); sky.intensity = .85 + 1.35 * light; sun.color.lerpColors(NIGHT.sun, DAY.sun, light); sun.intensity = .45 + 1.85 * light; paintPools(); wake(); }

  // ---- people ----
  const MAX = 260, bodyG = new THREE.CapsuleGeometry(.23, .42, 4, 10), headG = new THREE.SphereGeometry(.2, 12, 10), hairG = new THREE.SphereGeometry(.215, 12, 8, 0, 6.2832, 0, 1.75), blobG = new THREE.CircleGeometry(.32, 14);
  const flat = c => new THREE.MeshLambertMaterial({ color: c || '#ffffff' });
  const bodies = new THREE.InstancedMesh(bodyG, flat(), MAX), heads = new THREE.InstancedMesh(headG, flat(), MAX), hairs = new THREE.InstancedMesh(hairG, flat(), MAX), blobs = new THREE.InstancedMesh(blobG, new THREE.MeshBasicMaterial({ color: '#12081f', transparent: true, opacity: .28, depthWrite: false }), MAX);
  for (const m of [bodies, heads, hairs, blobs]) { m.frustumCulled = false; m.count = 0; scene.add(m); } blobs.renderOrder = 1.5;
  const crowd = [], want = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), col = new THREE.Color();
  const door = r => r === 'live' ? [LIVE_ROOM.x1 + 1.2, LIVE_ROOM.z1 - 2] : [MAIN_ROOM.x1 + 1.2, MAIN_ROOM.z1 - 2.2];
  function stand(id, n) {                           // the nth place to stand in front of a machine
    const s = spots[id], r = rand(hash(id + n)); r(); let row = 0, i = n, cap = 1; while (i >= cap) { i -= cap; row++; cap = Math.min(5, row + 1); }
    const side = (i - (cap - 1) / 2) * .68 + (r() - .5) * .16, out = s.front + .15 + row * .58 + (r() - .5) * .14, c = Math.cos(s.turn), k = Math.sin(s.turn);
    return [s.x + side * c + out * k, s.z - side * k + out * c, s.turn + Math.PI];
  }
  function setCrowd(counts, { walk = false } = {}) {
    for (const id in pools) {
      const n = Math.max(0, Math.round(counts[id] || 0)), mine = crowd.filter(p => p.id === id && !p.leaving); want[id] = n;
      for (let i = mine.length; i < n && crowd.length < MAX; i++) {
        const [x, z, turn] = stand(id, i), r = rand(hash(id + 'p' + i + crowd.length)); r(); const d = door(spots[id].room);
        const p = { id, room: spots[id].room, tx: x, tz: z, turn, shirt: SHIRTS[Math.floor(r() * SHIRTS.length)], skin: SKINS[Math.floor(r() * SKINS.length)], hair: HAIR[Math.floor(r() * HAIR.length)], tall: .9 + r() * .22, beat: r() * 6.28, size: walk ? 1 : 0, x, z };
        if (walk && !reduced.matches) { p.x = d[0]; p.z = d[1]; }
        crowd.push(p);
      }
      for (let i = mine.length - 1; i >= n; i--) { const p = mine[i]; p.leaving = true; if (walk && !reduced.matches) [p.tx, p.tz] = door(p.room); }
    }
    paintPools(); wake();
  }
  let share = {};
  function setHeat(v) { share = v; paintPools(); wake(); }          // 0-1 per game: how brightly its patch of carpet and its screen are lit
  function paintPools() {
    for (const id in pools) {
      const h = Math.max(0, Math.min(1, share[id] || 0)); pools[id].material.opacity = h ? (.2 + .6 * h) * (1.15 - .45 * light) : 0; const k = 3.4 + 2.6 * h; pools[id].scale.set(k, k, 1);
      const s = screens[id]; if (!s || s.to === s.from) continue; const c = glowMesh[s.room].geometry.attributes.color, v = h ? 1 : .36; for (let i = s.from; i < s.to; i++) c.setXYZ(i, v, v, v); c.needsUpdate = true;
    }
  }
  const moving = [];
  function people(dt, t) {
    let n = 0; moving.length = 0;
    for (let i = crowd.length - 1; i >= 0; i--) {
      const p = crowd[i], G = group[p.room].position, dx = p.tx - p.x, dz = p.tz - p.z, far = Math.hypot(dx, dz), step = 5.2 * dt; let hop = 0, face = p.turn;
      if (far > .02) { const k = Math.min(1, step / far); p.x += dx * k; p.z += dz * k; hop = far > .1 ? Math.abs(Math.sin(t * 11 + p.beat)) * .13 : 0; if (far > .1) face = Math.atan2(dx, dz); moving.push(p); }
      if (p.leaving) { if (far < .05 || p.size < 1) p.size -= dt * 5; if (p.size <= 0) { crowd.splice(i, 1); continue; } moving.push(p); } else if (p.size < 1) { p.size = Math.min(1, p.size + dt * 5); moving.push(p); }
      const bob = reduced.matches || hop ? 0 : Math.sin(t * 2.6 + p.beat) * .025, s = p.size * (p.size < 1 ? 1 + .25 * Math.sin(p.size * 3.14) : 1);
      Q.setFromAxisAngle(UP, face); S3.set(s, s * p.tall * (1 + bob), s); V.set(p.x + G.x, (.46 * p.tall + hop) * s, p.z + G.z); M.compose(V, Q, S3); bodies.setMatrixAt(n, M); bodies.setColorAt(n, col.set(p.shirt));
      V.y = (1.0 * p.tall + hop + bob * .5) * s; S3.set(s, s, s); M.compose(V, Q, S3); heads.setMatrixAt(n, M); heads.setColorAt(n, col.set(p.skin));
      if (p.hair) { V.y += .035 * s; M.compose(V, Q, S3); } else M.makeScale(0, 0, 0); hairs.setMatrixAt(n, M); hairs.setColorAt(n, col.set(p.hair || '#000'));
      Q.setFromAxisAngle(V.set(1, 0, 0), -T); V.set(p.x + G.x, .03, p.z + G.z); S3.setScalar(s * (1 - hop)); M.compose(V, Q, S3); blobs.setMatrixAt(n, M); n++;
    }
    for (const m of [bodies, heads, hairs, blobs]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    return moving.length > 0;
  }

  // ---- trails: arcs from one machine to the ones its players went to next ----
  const trail = new THREE.Group(), trailMat = new THREE.MeshBasicMaterial({ color: '#ffffff' }), knob = new THREE.SphereGeometry(.2, 12, 8); scene.add(trail);
  const above = id => { const s = spots[id]; if (!s) return null; const G = group[s.room].position; return new THREE.Vector3(s.x + G.x, s.top + .25, s.z + G.z); };
  function setTrails(from, list = []) {
    for (const m of [...trail.children]) { if (m.geometry !== knob) m.geometry.dispose(); trail.remove(m); }
    const a = above(from), most = Math.max(1, ...list.map(x => x[1])); if (a) for (const [to, n] of list) { const b = above(to); if (!b || to === from) continue; const mid = a.clone().lerp(b, .5); mid.y += 1.4 + a.distanceTo(b) * .26; trail.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 30, .045 + .1 * n / most, 7), trailMat)); const k = new THREE.Mesh(knob, trailMat); k.position.copy(b); trail.add(k); }
    wake();
  }

  // ---- camera ----
  let W = 1, H = 1, base0 = 20, elev = .62, left = 0;        // left: pixels kept clear for the words beside the model
  function frame() {
    const wide = (W - left) / H > 1.02; if (wide !== rig.wide || !rig.set) {
      rig.wide = wide; rig.set = true; elev = wide ? .6 : .74;
      group.live.position.set(wide ? 18.6 : 9.6, 0, wide ? -9.4 : 19.4); renderer.shadowMap.needsUpdate = true;
      sun.target.position.set(group.live.position.x / 2, 0, group.live.position.z / 2); sun.position.copy(sun.target.position).add(V.set(-13, 28, 15)); const c = sun.shadow.camera; c.left = -30; c.right = 30; c.top = 30; c.bottom = -30; c.near = 1; c.far = 80; c.updateProjectionMatrix();
    }
    const dir = V.set(Math.cos(elev) * Math.SQRT1_2, Math.sin(elev), Math.cos(elev) * Math.SQRT1_2); cam.position.copy(dir).multiplyScalar(60); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    const inv = cam.matrixWorldInverse, box = [1e9, -1e9, 1e9, -1e9], P = new THREE.Vector3();
    for (const [R, G, h] of [[MAIN_ROOM, group.main, 5.6], [LIVE_ROOM, group.live, 5.4]]) for (const x of [R.x0 - .8, R.x1 + .7]) for (const z of [R.z0 - .8, R.z1 + .7]) for (const y of [-.8, x < 0 || z < 0 ? h : 0]) { P.set(x + G.position.x, y, z + G.position.z).applyMatrix4(inv); box[0] = Math.min(box[0], P.x); box[1] = Math.max(box[1], P.x); box[2] = Math.min(box[2], P.y); box[3] = Math.max(box[3], P.y); }
    const bw = (box[1] - box[0]) / 2, bh = (box[3] - box[2]) / 2, a = (W - left) / H, pad = 1.02; base0 = Math.max(bh, bw / a) * pad; rig.cx = (box[0] + box[1]) / 2 - left * base0 / H; rig.cy = (box[2] + box[3]) / 2; aim();
  }
  function aim() {
    const h = base0 / rig.zoom, w = h * W / H, lim = (v, m) => Math.max(-m, Math.min(m, v)); rig.x = lim(rig.x, Math.max(0, base0 * W / H - w) + (rig.zoom > 1 ? 3 : 0)); rig.y = lim(rig.y, Math.max(0, base0 - h) + (rig.zoom > 1 ? 3 : 0));
    cam.left = rig.cx + rig.x - w; cam.right = rig.cx + rig.x + w; cam.top = rig.cy + rig.y + h; cam.bottom = rig.cy + rig.y - h; cam.updateProjectionMatrix(); wake();
  }
  function resize() { const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return; W = r.width; H = r.height; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(W, H, false); frame(); }
  const seen = new ResizeObserver(resize); seen.observe(canvas);

  // ---- touch, mouse and keys ----
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), down = new Map(); let gesture = null;
  const hit = e => { const r = canvas.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, cam); const h = ray.intersectObjects(picks, false)[0]; if (h) return h.object.userData.id;
    let best = null, near = e.pointerType === 'touch' ? 30 : 14; for (const id in spots) { const p = api.at(id, -.9), d = p ? Math.hypot(p.x - (e.clientX - r.left), p.y - (e.clientY - r.top)) : 99; if (d < near) { near = d; best = id; } } return best; };   // a finger that just misses still counts
  const zoomAt = (z, cx, cy) => { const r = canvas.getBoundingClientRect(), old = rig.zoom, nz = Math.max(1, Math.min(5, z)), nx = (cx - r.left) / r.width * 2 - 1, ny = 1 - (cy - r.top) / r.height * 2, h0 = base0 / old, h1 = base0 / nz; rig.x += nx * (h0 - h1) * W / H; rig.y += ny * (h0 - h1); rig.zoom = nz; aim(); };
  const on = (t, f, o) => canvas.addEventListener(t, f, o);
  on('pointerdown', e => { down.set(e.pointerId, [e.clientX, e.clientY]); if (down.size === 1) gesture = { x: e.clientX, y: e.clientY, rx: rig.x, ry: rig.y, moved: false }; if (down.size === 2) { const [a, b] = [...down.values()]; gesture = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), zoom: rig.zoom, moved: true }; } });
  on('pointermove', e => {
    if (!down.has(e.pointerId)) { if (e.pointerType === 'mouse') { const id = hit(e); canvas.style.cursor = id ? 'pointer' : 'grab'; onHover(id, e.clientX, e.clientY); } return; }
    down.set(e.pointerId, [e.clientX, e.clientY]); if (!gesture) return;
    if (gesture.pinch && down.size === 2) { const [a, b] = [...down.values()]; zoomAt(gesture.zoom * Math.hypot(a[0] - b[0], a[1] - b[1]) / gesture.pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return; }
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y; if (!gesture.moved && Math.hypot(dx, dy) < 7) return; gesture.moved = true; onHover(null);
    const k = 2 * base0 / rig.zoom / H; rig.x = gesture.rx - dx * k; rig.y = gesture.ry + dy * k; aim(); if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId);
  });
  const up = e => { const g = gesture; down.delete(e.pointerId); if (e.type === 'pointerup' && g && !g.moved && !down.size) onPick(hit(e)); if (!down.size) gesture = null; };
  on('pointerup', up); on('pointercancel', up); on('pointerleave', e => { if (!down.size) onHover(null); });
  on('wheel', e => { if (!(e.ctrlKey || e.metaKey || rig.zoom > 1 || canvas.dataset.free)) return; e.preventDefault(); zoomAt(rig.zoom * Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); }, { passive: false });

  // ---- drawing: only while something changes, or gently while people are on the floor ----
  let running = true, last = 0, until = 0, raf = 0;
  const wake = () => { until = performance.now() + 400; if (running && !raf) raf = requestAnimationFrame(tick); };
  function tick(now) {
    raf = 0; if (!running) return; const dt = Math.min(.05, (now - last) / 1000 || .016), idle = now > until;
    if (idle && now - last < 48) { raf = requestAnimationFrame(tick); return; }        // about 20 frames a second is plenty for a gentle bob
    last = now; const busy = people(dt, now / 1000); if (busy) until = now + 200; api.onDraw && api.onDraw(); renderer.render(scene, cam);
    if (!idle || (crowd.length && !reduced.matches)) raf = requestAnimationFrame(tick);
  }
  const api = {
    setCrowd, setHeat, setLight, setTrails, resize, spots, setLeft(v) { if (v !== left) { left = v; frame(); } },
    select(id) { const s = spots[id]; ring.visible = !!s; if (s) { const G = group[s.room].position, k = Math.max(1.5, s.r * 1.25); ring.position.set(s.x + Math.sin(s.turn) * (s.deep || 0) + G.x, .04, s.z + Math.cos(s.turn) * (s.deep || 0) + G.z); ring.scale.set(k, k, 1); } wake(); },
    at(id, up = 0) { const s = spots[id]; if (!s) return null; const G = group[s.room].position, p = new THREE.Vector3(s.x + G.x + Math.sin(s.turn) * .5, s.top + .3 + up, s.z + G.z + Math.cos(s.turn) * .5).project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, on: Math.abs(p.x) < 1 && Math.abs(p.y) < 1 }; },
    focus(id, zoom = 2.6) { const s = spots[id]; if (!s) return; const G = group[s.room].position, p = new THREE.Vector3(s.x + G.x, 1.2, s.z + G.z).applyMatrix4(cam.matrixWorldInverse); rig.zoom = zoom; rig.x = p.x - rig.cx; rig.y = p.y - rig.cy; aim(); },
    zoom(k) { const r = canvas.getBoundingClientRect(); zoomAt(rig.zoom * k, r.left + r.width / 2, r.top + r.height / 2); }, reset() { rig.zoom = 1; rig.x = rig.y = 0; aim(); }, get zoomed() { return rig.zoom > 1.01; },
    play(on) { running = on; if (on) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } },
    draw() { people(.016, performance.now() / 1000); renderer.render(scene, cam); }, settle() { for (const p of crowd) { p.x = p.tx; p.z = p.tz; p.size = p.leaving ? 0 : 1; } api.draw(); },
    destroy() { running = false; cancelAnimationFrame(raf); seen.disconnect(); renderer.dispose(); },
  };
  setLight(1); resize(); return api;
}
