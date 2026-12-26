// Big Bang Arcade — real-time 3D room (WebGL, no libraries).
// Lit 3D cabinets, coloured point lights, glossy reflective floor, neon glow.
import { makeProps } from './lobby-props.js?v=art-1';
import { cedarCabinet } from './cedar-cabinet.js?v=cedar-1';
import { customCabinets } from './cabs.js?v=golf-1';
import { drawBoard } from './darts-rules.js';
import { buildExtra, PLAN, BOOKS } from './rooms2.js?v=crew-2';

const VS = `attribute vec3 aP;attribute vec3 aN;attribute vec2 aU;uniform mat4 uVP;uniform mat4 uM;varying vec3 vP;varying vec3 vN;varying vec2 vU;
void main(){vec4 w=uM*vec4(aP,1.);vP=w.xyz;vN=mat3(uM)*aN;vU=aU;gl_Position=uVP*w;}`;
const FS = `precision highp float;varying vec3 vP;varying vec3 vN;varying vec2 vU;uniform sampler2D uT;uniform vec3 uEye;uniform vec3 uLP[18];uniform vec3 uLC[18];
uniform vec3 uTint;uniform float uEmis;uniform float uSpec;uniform float uAlpha;uniform float uMirror;
void main(){if(uMirror>0.5&&vP.y<0.)discard;vec4 t=texture2D(uT,vU);if(t.a<0.04)discard;vec3 n=normalize(vN);vec3 v=normalize(uEye-vP);if(dot(n,v)<0.)n=-n;
vec3 lit=vec3(.27,.18,.18);vec3 sp=vec3(0.);
for(int i=0;i<18;i++){vec3 d=uLP[i]-vP;float r2=dot(d,d);vec3 l=d*inversesqrt(r2);float a=1./(1.+r2/160000.);lit+=uLC[i]*max(dot(n,l),0.)*a;sp+=uLC[i]*pow(max(dot(n,normalize(l+v)),0.),48.)*a;}
vec3 c=t.rgb*uTint*mix(lit,vec3(1.),uEmis)+sp*uSpec;float f=smoothstep(1000.,3400.,length(uEye-vP))*.55;c=mix(c,vec3(.09,.025,.03),f*(1.-uEmis*.7));
gl_FragColor=vec4(c,t.a*uAlpha);}`;

const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const ident = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
const trans = (x, y, z) => { const m = ident(); m[12] = x; m[13] = y; m[14] = z; return m; };
const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };

// Floor plan, shared with app.js (movement and routes): main room half-width, back wall, front wall, Big Box,
// then the East Wing doorway half-width + centre, far wall, back wall and front wall.
// The Arena sits west of the lounge: AX = its far (west) wall, AZ0/AZ1 = north and south walls, ADZ/ADW = doorway centre and half-width in the lounge's west wall.
export const DIMS = { HW: 1200, HD: 1100, ZF: 900, BZ: -100, WD: 200, WZ: -100, WX: 2800, WZ0: -900, WZ1: 700, AX: -2100, AZ0: 920, AZ1: 1880, ADZ: 1100, ADW: 150, BW: 1500, BD: 2100, CX: 2000, CZ0: 920, CZ1: 1880, CDZ: 1100, CDW: 150 };   // C* = the Club, east of the lounge (mirror of the Arena)

export function buildRoom(canvas, GAMES, PRIZES, handlers, MACHINES = [], opts = {}) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: !!opts.wallVideo, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
  const U = {}; for (const n of ['uVP', 'uM', 'uT', 'uEye', 'uLP', 'uLC', 'uTint', 'uEmis', 'uSpec', 'uAlpha', 'uMirror']) U[n] = gl.getUniformLocation(prog, n);
  const A = ['aP', 'aN', 'aU'].map(n => gl.getAttribLocation(prog, n));

  // ---------- textures (drawn on 2D canvases) ----------
  const BIG = "Bungee,Impact,'Arial Black',sans-serif", PIX = "'Press Start 2P',monospace";
  function tex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), t = gl.createTexture();
    const up = () => {
      draw(x, w, h); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const wr = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
    };
    up(); t.redraw = up; return t;
  }
  const white = tex(4, 4, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 4, 4); });
  const glowT = tex(128, 128, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  const rgb = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const mats = [], MODELS = [];
  const mat = (t, o = {}) => { const m = { t, blend: !!o.blend, v: [], tint: o.tint ? rgb(o.tint) : [1, 1, 1], emis: o.emis || 0, spec: o.spec == null ? 0.25 : o.spec, glow: !!o.glow, floor: !!o.floor, dyn: o.dyn || null }; mats.push(m); return m; };
  const solids = {}; const solid = (c, emis = 0, spec) => solids[c + emis] || (solids[c + emis] = mat(white, { tint: c, emis, spec }));
  // Stand-in furniture: boxes in materials tagged with a name (.fb). When the finished model of that name arrives (see
  // "finished 3D models" below) these are hidden; if it never arrives they simply stay.
  const fbs = {}; const fb = (name, c, emis = 0, spec) => fbs[name + c + emis] || (fbs[name + c + emis] = Object.assign(mat(white, { tint: c, emis, spec }), { fb: name }));
  const glows = {}; const glowM = c => glows[c] || (glows[c] = mat(glowT, { tint: c, emis: 1, glow: true }));
  const text = (x, s, cx, y, font, fill, stroke) => { x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; if (stroke) { x.lineWidth = 8; x.strokeStyle = stroke; x.lineJoin = 'round'; x.strokeText(s, cx, y); } x.fillStyle = fill; x.fillText(s, cx, y); };
  const fitText = (x, s, cx, y, size, maxW, fill, stroke, fam = BIG) => { let f = size; do { x.font = `${f}px ${fam}`; f -= 2; } while (x.measureText(s).width > maxW && f > 8); text(x, s, cx, y, x.font, fill, stroke); };
  const neon = (s, color, w = 512, h = 128) => mat(tex(w, h, (x) => { x.clearRect(0, 0, w, h); x.shadowColor = color; x.shadowBlur = 22; fitText(x, s, w / 2, h / 2, h * 0.62, w - 40, '#fff', color); x.shadowBlur = 0; fitText(x, s, w / 2, h / 2, h * 0.62, w - 40, '#fff'); }), { emis: 1, spec: 0, blend: true });
  const images = {};
  const img = (src, cb) => { let e = images[src]; if (!e) { e = images[src] = { im: new Image(), ok: false, cbs: [] }; e.im.onload = () => { e.ok = true; e.cbs.forEach(f => f()); }; e.im.src = src; } if (cb) e.ok ? cb() : e.cbs.push(cb); return e; };
  const drawFit = (x, e, dx, dy, dw, dh, cover) => { if (!e.ok) return; const iw = e.im.naturalWidth || 300, ih = e.im.naturalHeight || 400, s = (cover ? Math.max : Math.min)(dw / iw, dh / ih), w = iw * s, h = ih * s; x.save(); x.beginPath(); x.rect(dx, dy, dw, dh); x.clip(); x.drawImage(e.im, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h); x.restore(); };
  const withImg = (src, w, h, draw, repeat) => { const e = img(src), t = tex(w, h, (x, W, H) => draw(x, W, H, e), repeat); img(src, t.redraw); return t; };

  // ---------- geometry ----------
  // mirX: while set, everything is built as its mirror image in the plane x = mirX (the closet's looking-glass copy)
  let mirX = null;
  const tf = (T, p) => { const c = Math.cos(T.th || 0), s = Math.sin(T.th || 0), X = T.x + p[0] * c + p[2] * s; return [mirX == null ? X : 2 * mirX - X, p[1], T.z - p[0] * s + p[2] * c]; };
  function quad(m, T, a, b, c, d, uv = [0, 0, 1, 1]) { // a=top-left b=top-right c=bottom-right d=bottom-left
    const [A_, B_, C_, D_] = [a, b, c, d].map(p => tf(T, p));
    const e1 = [B_[0] - A_[0], B_[1] - A_[1], B_[2] - A_[2]], e2 = [D_[0] - A_[0], D_[1] - A_[1], D_[2] - A_[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1;
    const put = (p, u, v) => m.v.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, u, v);
    if (uv.length === 8) {
      for (const i of [0,1,2,0,2,3]) put([A_,B_,C_,D_][i],uv[2*i],uv[2*i+1]);
      return;
    }
    const [u0, v0, u1, v1] = uv;
    put(A_, u0, v0); put(B_, u1, v0); put(C_, u1, v1); put(A_, u0, v0); put(C_, u1, v1); put(D_, u0, v1);
  }
  function box(m, T, x0, x1, y0, y1, z0, z1, f = {}) {
    quad(f.front || m, T, [x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]);
    quad(f.back || m, T, [x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0]);
    quad(f.left || m, T, [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0]);
    quad(f.right || m, T, [x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1]);
    quad(f.top || m, T, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]);
  }
  const glow = (c, T, cx, cy, z, w, h) => quad(glowM(c), T, [cx - w / 2, cy + h / 2, z], [cx + w / 2, cy + h / 2, z], [cx + w / 2, cy - h / 2, z], [cx - w / 2, cy - h / 2, z]);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const cabinetLights = new Map();
  const lights = []; const light = (T, p, c, k = 1) => { if (mirX != null) return; lights.push({ cabinet: cabinetLights.get(T), p: tf(T, p), c: rgb(c).map(v => v * k), d: 0 }); };

  // ---------- room shell ----------
  const O = { x: 0, z: 0 }, { HW, HD, ZF, BZ, WD, WZ, WX, WZ0, WZ1 } = DIMS, CH = 560, LW = 800; // LW = lounge half-width
  const floorT = tex(512, 512, (x, w) => {
    x.fillStyle = '#160406'; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#300a0c' : '#220608'; x.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); }
    x.strokeStyle = 'rgba(255,42,60,.55)'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, w); x.moveTo(0, i * 128); x.lineTo(w, i * 128); x.stroke(); }
    [['#ffc93a', 64, 64], ['#3ea8ff', 320, 192], ['#35e06f', 192, 448], ['#ff4fd8', 448, 320]].forEach(([c, a, b]) => { x.fillStyle = c; x.beginPath(); x.moveTo(a, b - 16); x.lineTo(a + 16, b); x.lineTo(a, b + 16); x.lineTo(a - 16, b); x.fill(); });
  }, true);
  const wallT = tex(512, 512, (x, w) => {
    const g = x.createLinearGradient(0, 0, 0, w); g.addColorStop(0, '#380a10'); g.addColorStop(.6, '#5a101a'); g.addColorStop(1, '#240609'); x.fillStyle = g; x.fillRect(0, 0, w, w);
    x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 4; i++) x.fillRect(i * 128, 0, 6, w);
    x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 4; i++) x.fillRect(i * 128 + 6, 0, 3, w);
    x.fillStyle = '#ffc93a'; x.fillRect(0, 26, w, 10); x.fillStyle = '#ff7a4a'; x.fillRect(0, 44, w, 4); x.fillStyle = '#0c0405'; x.fillRect(0, w - 40, w, 40); x.fillStyle = '#ffc93a'; x.fillRect(0, w - 44, w, 4);
  }, true);
  const ceilT = tex(256, 256, (x, w) => { x.fillStyle = '#120404'; x.fillRect(0, 0, w, w); x.strokeStyle = '#300b0d'; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, w - 4); x.fillStyle = '#fff3d6'; x.fillRect(48, 104, 160, 48); }, true);
  const floorM = mat(floorT, { floor: true, spec: 0.5 }), wallM = mat(wallT, { spec: 0.1 }), ceilM = mat(ceilT, { emis: 0.55, spec: 0 });
  quad(floorM, O, [-HW, 0, -HD], [HW, 0, -HD], [HW, 0, ZF], [-HW, 0, ZF], [0, 0, HW / 100, (ZF + HD) / 200]);
  quad(ceilM, O, [-HW, CH, ZF], [HW, CH, ZF], [HW, CH, -HD], [-HW, CH, -HD], [0, 0, HW / 200, (ZF + HD) / 400]);
  const DW = 150, CW = DIMS.BW, CZ = -HD - DIMS.BD; // doorway half-width, back room half-width, back room end
  const arenaFloor = () => tex(512, 512, (x, w) => { x.fillStyle = '#180507'; x.fillRect(0, 0, w, w); x.strokeStyle = '#330a10'; x.lineWidth = 4; for (let k = 0; k <= 8; k++) { x.beginPath(); x.moveTo(k * 64, 0); x.lineTo(k * 64, w); x.moveTo(0, k * 64); x.lineTo(w, k * 64); x.stroke(); } }, true);
  const wall = (x0, z0, x1, z1) => quad(wallM, O, [x0, CH, z0], [x1, CH, z1], [x1, 0, z1], [x0, 0, z0], [0, 0, Math.hypot(x1 - x0, z1 - z0) / 400, 1]);
  // a wall along x or z with doorways cut in it: gaps = [[centre along the wall, half-width]], a header over each
  const DH = 350;
  function wallG(m, x0, z0, x1, z1, gaps = [], h = CH) {
    const alongX = z0 === z1, a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, dir = Math.sign(a1 - a0) || 1, Pt = a => alongX ? [a, z0] : [x0, a];
    const seg = (a, b, y0, y1) => { if (Math.abs(b - a) < 1) return; const p = Pt(a), q = Pt(b); quad(m, O, [p[0], y1, p[1]], [q[0], y1, q[1]], [q[0], y0, q[1]], [p[0], y0, p[1]], [0, 1 - y1 / CH, Math.abs(b - a) / 400, 1 - y0 / CH]); };
    let at = a0;
    for (const [c, hw] of gaps.slice().sort((p, q) => dir * (p[0] - q[0]))) { seg(at, c - dir * hw, 0, h); seg(c - dir * hw, c + dir * hw, DH, h); at = c + dir * hw; }
    seg(at, a1, 0, h);
  }
  wall(-HW, -HD, -DW, -HD); wall(DW, -HD, HW, -HD);                 // back wall, with the hallway doorway
  wall(-CW, -HD, -HW, -HD); wall(HW, -HD, CW, -HD);                 // the game room is wider than the main floor: the rest of its front wall
  wallG(wallM, -CW, -HD, -CW, CZ, [[-2700, 130]]); wallG(wallM, CW, CZ, CW, -HD, [[-2700, 130]]); wallG(wallM, -CW, CZ, CW, CZ, [[1000, 150]]); // the game room: doors to laser tag, the kid zone and outside
  quad(floorM, O, [-CW, 0, CZ], [CW, 0, CZ], [CW, 0, -HD], [-CW, 0, -HD], [0, 0, CW / 100, (-HD - CZ) / 200]);
  quad(ceilM, O, [-CW, CH, -HD], [CW, CH, -HD], [CW, CH, CZ], [-CW, CH, CZ], [0, 0, CW / 200, (-HD - CZ) / 400]);
  for (const lz of [350, 1050, 1750]) for (const lx of [-750, 0, 750]) light(O, [lx, 470, -HD - lz], '#ffffff', lx ? 0.4 : 0.5);
  wall(HW, ZF, DW, ZF); wall(-DW, ZF, -HW, ZF);                     // front wall, with the lounge doorway
  wallG(wallM, -HW, ZF, -HW, -HD, [[-70, 150], [480, 110]]);       // left wall, with the theater and closet doorways
  wall(HW, -HD, HW, WZ - WD); wall(HW, WZ + WD, HW, ZF);            // right wall, with the East Wing doorway
  light(O, [0, 500, 520], '#ffffff', 0.55); light(O, [-650, 500, -420], '#ffffff', 0.45); light(O, [650, 500, -420], '#ffffff', 0.45);

  const stations = {};
  // Pick the rectangular cabinet footprint rather than a square based on the
  // longest dimension. This also works on the rotated side-wall stations.
  const add = (id, label, T, w, depth, h, open) => {
    const p = tf(T, [0, 0, depth / 2]), c = Math.abs(Math.cos(T.th || 0)), s = Math.abs(Math.sin(T.th || 0));
    const dx = (w*c + depth*s)/2 + 6, dz = (w*s + depth*c)/2 + 6;
    stations[id] = { id, label, x: T.x, z: T.z, w, depth, T, open,
      min: [p[0]-dx, 0, p[2]-dz], max: [p[0]+dx, h, p[2]+dz] };
  };
  const props = makeProps({ mat, white, tex, box, quad, fitText, glow, light });
  const dark = solid('#12121c', 0, 0.5), metal = solid('#2a2a38', 0, 0.8);

  // ---------- game cabinets (classic upright shape; art wraps come from config `cab`) ----------
  function tri(m, T, a, b, c, ua, ub, uc) {
    const [A_, B_, C_] = [a, b, c].map(p => tf(T, p)), e1 = [B_[0] - A_[0], B_[1] - A_[1], B_[2] - A_[2]], e2 = [C_[0] - A_[0], C_[1] - A_[1], C_[2] - A_[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1;
    [[A_, ua], [B_, ub], [C_, uc]].forEach(([p, u]) => m.v.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, u[0], u[1]));
  }
  function sphere(m, T, cx, cy, cz, rad) {
    const pt = (i, j) => { const th = i / 6 * Math.PI, ph = j / 10 * Math.PI * 2; return [cx + rad * Math.sin(th) * Math.cos(ph), cy + rad * Math.cos(th), cz + rad * Math.sin(th) * Math.sin(ph)]; };
    for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) quad(m, T, pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j));
  }
  const imgTex = (src, w, h) => withImg(src, w, h, (x, W, H, e) => { x.fillStyle = '#0c0c14'; x.fillRect(0, 0, W, H); if (e.ok) x.drawImage(e.im, 0, 0, W, H); });
  // side-view outline, [z, y] from the floor up the front to the top-back
  const OUT = [[150, 0], [150, 205], [205, 225], [205, 238], [125, 262], [95, 400], [150, 405], [150, 470], [20, 470], [0, 445]];
  const PARTS = [[[0, 0], [150, 0], [150, 205], [0, 205]], [[0, 205], [150, 205], [205, 225], [205, 238], [125, 262], [0, 262]], [[0, 262], [125, 262], [95, 400], [0, 400]], [[0, 400], [95, 400], [150, 405], [150, 470], [20, 470], [0, 445]]];
  const coinT = imgTex('assets/cabs/versus-coin.jpg', 256, 256);
  // A machine that is a 3D model (config.js `model`): a plain stand-in box until assets/models/<model>.glb loads. [width, height, depth]
  const MCAB = { hoops: [201, 420, 350], punch: [147, 400, 235], whack: [240, 307, 239], cockpit: [290, 290, 275], moto: [170, 326, 333], roller: [150, 240, 334] };
  function modelCab(g, T, soon) {
    const [w, h, d] = MCAB[g.model] || [220, 380, 220];
    box(fb(g.model, '#16161c', 0, 0.5), T, -w / 2, w / 2, 0, h, 0, d); box(fb(g.model, g.color, 1, 0), T, -w / 2 + 12, w / 2 - 12, h * 0.55, h * 0.9, d, d + 3);
    MODELS.push([g.model, [[T, { at: [0, 0, 2], size: g.fit === 'h' ? [null, h, null] : [w, null, null], back: true, ry: g.ry || 0 }]]]);
    quad(neon(g.title.toUpperCase(), g.color, 1024, 128), T, [-150, 552, 5], [150, 552, 5], [150, 496, 5], [-150, 496, 5]); glow(g.color, T, 0, 520, 12, 460, 150);
    if (soon) quad(neon('COMING SOON', '#ffffff', 512, 128), T, [-80, 492, 5], [80, 492, 5], [80, 456, 5], [-80, 456, 5]);
    light(T, [0, 290, d + 120], g.color, 1.0);
    add(g.id, (soon ? 'COMING SOON: ' : 'PLAY ') + g.title.toUpperCase(), T, w, d, h, () => soon ? handlers.soon(g) : handlers.game(g));
  }
  function cabinet(g, T, soon) {
    if (!soon) cabinetLights.set(T, { id: g.id, strength: 0, phase: cabinetLights.size * 1.7 });
    if (g.id === 'cedar') return cedarCabinet(g, T, { quad, mat, solid, imgTex, glow, light, neon, add, handlers, cabinetLights });
    if (g.model) return modelCab(g, T, soon);
    if (g.style && CUSTOM[g.style]) return CUSTOM[g.style](g, T); // custom shapes live in cabs.js
    const c = g.cab, trimC = g.trim || g.color;
    const scr = imgTex(c ? c + '-screen.jpg' : g.art, 512, 512);
    const screen = mat(c ? scr : withImg(g.art, 512, 512, (x, w, h, e) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); if (e.ok) { x.save(); x.scale(1, h / (w * 0.75)); x.globalAlpha = .35; drawFit(x, e, 0, 0, w, w * .75, true); x.globalAlpha = 1; x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 0, w, w * .75); drawFit(x, e, 0, 0, w, w * .75, false); x.restore(); } }), { emis: 1, spec: 0.7 });
    const marq = mat(c ? imgTex(c + '-marquee.jpg', 512, 128) : tex(512, 128, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b070c'); gr.addColorStop(1, g.color); x.fillStyle = gr; x.fillRect(0, 0, w, h); fitText(x, g.title.toUpperCase(), w / 2, h / 2 + 4, 66, w - 36, '#ffc93a', '#000'); }), { emis: 1, spec: 0 });
    const side = mat(c ? imgTex(c + '-side.jpg', 256, 512) : withImg(g.art, 256, 512, (x, w, h, e) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b070c'); gr.addColorStop(1, g.color); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.globalAlpha = .9; drawFit(x, e, 14, 150, w - 28, 230, true); x.globalAlpha = 1; x.strokeStyle = '#000'; x.lineWidth = 6; x.strokeRect(14, 150, w - 28, 230); x.save(); x.translate(w / 2, 86); x.rotate(-0.12); fitText(x, g.title.toUpperCase(), 0, 0, 44, w - 30, '#ffc93a', '#000'); x.restore(); text(x, 'T1', w / 2, 448, `80px ${BIG}`, '#fff', '#000'); }), { emis: 0.55, spec: 0.4 });
    const panel = mat(c ? imgTex(c + '-panel.jpg', 512, 128) : tex(512, 128, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2b070c'); gr.addColorStop(.5, g.color); gr.addColorStop(1, '#2b070c'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 0, w, h); for (const ox of [150, 390]) for (let k = 0; k < 6; k++) { x.fillStyle = '#000'; x.beginPath(); x.arc(ox + (k % 3) * 34, 44 + (k / 3 | 0) * 34, 15, 0, 7); x.fill(); x.fillStyle = k < 3 ? '#ffc93a' : g.color; x.beginPath(); x.arc(ox + (k % 3) * 34, 42 + (k / 3 | 0) * 34, 12, 0, 7); x.fill(); } text(x, 'P1 START      P2 START', w / 2, 112, `10px ${PIX}`, '#fff'); }), { emis: 0.6, spec: 0.5 });
    const base = mat(c ? imgTex(c + '-base.jpg', 512, 128) : tex(512, 128, (x, w, h) => { x.fillStyle = '#0c0c14'; x.fillRect(0, 0, w, h); x.fillStyle = g.color; x.fillRect(0, 0, w, 6); for (let k = 0; k < 16; k++) { const bh = 20 + (k * 37 % 5) * 9; x.globalAlpha = .55; x.fillRect(k * 32 + 2, 62 - bh, 28, bh); } x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 62, w, 66); text(x, '——  BIG BANG ARCADE  ——', w / 2, 96, `17px ${PIX}`, '#ffc93a'); }), { emis: 0.6, spec: 0.3 });
    const coin = mat(c ? imgTex(c + '-coin.jpg', 256, 256) : coinT, { emis: 0.45, spec: 0.6 }), trim = solid(trimC, 0.5, 0.9);
    const P3 = (x, p) => [x, p[1], p[0]], uvS = ([z, y], flip) => {
      // Fit the single-player wrap to the changing depth of the wood, including the recessed screen.
      const depth = !g.singleStick || y === 225 || y === 238 ? 205 : y === 262 ? 125 : y === 400 ? 95 : 150;
      return [flip ? 1 - z / depth : z / depth, 1 - y / 470];
    };
    for (const [sx, flip] of [[-125, false], [125, true]]) for (const part of PARTS) for (let k = 1; k < part.length - 1; k++) tri(side, T, P3(sx, part[0]), P3(sx, part[k]), P3(sx, part[k + 1]), uvS(part[0], flip), uvS(part[k], flip), uvS(part[k + 1], flip));
    const span = (m, lo, hi, x0 = -113, x1 = 113) => quad(m, T, [x0, hi[1], hi[0]], [x1, hi[1], hi[0]], [x1, lo[1], lo[0]], [x0, lo[1], lo[0]]);
    for (let k = 0; k < OUT.length - 1; k++) { span(trim, OUT[k], OUT[k + 1], -125, -113); span(trim, OUT[k], OUT[k + 1], 113, 125); }
    if (g.singleStick) {
      span(dark, OUT[0], OUT[1]);
      span(base, [151, 154], [151, 201]);
      span(coin, [151, 29], [151, 139], -47, 47);
      box(trim, T, -113, 113, 3, 9, 150, 154);
      box(solid(g.color, .95, .4), T, -113, 113, 227, 230, 205, 207);
    } else if (g.frontArt) {
      span(mat(imgTex(g.frontArt, 512, 512), { emis: .55, spec: .5 }), OUT[0], OUT[1]);
      span(coin, [152, 10], [152, 68], -31, 31);
      box(trim, T, -113, 113, 1, 7, 150, 156);
    } else { span(dark, OUT[0], OUT[1]); span(base, [151, 4], [151, 62]); span(coin, [151, 80], [151, 192], -58, 58); }
    span(dark, OUT[1], OUT[2]); span(trim, OUT[2], OUT[3]); span(panel, OUT[3], OUT[4]); span(dark, OUT[4], OUT[5]);
    screen.cabinet = marq.cabinet = cabinetLights.get(T);
    // Load the alternate artwork only after this cabinet is approached.
    // Both passes reuse the same texture. Never upload a new frame per tick.
    const alt = g.shots?.find(src => src !== (c ? c + '-screen.jpg' : g.art));
    if (alt && screen.cabinet) {
      Object.assign(screen.cabinet, { material:screen, original:screen.t, alt, began:null });
    }
    span(screen, [124, 274], [99.5, 391], -97, 97);
    span(dark, OUT[5], OUT[6]); span(marq, OUT[6], OUT[7]); span(dark, OUT[7], OUT[8]); span(dark, OUT[8], OUT[9]);
    for (const jx of (g.singleStick ? [-59] : [-80, 33])) { box(solid('#16161c', 0, 1), T, jx - 3, jx + 3, 250, 280, 160, 166); sphere(solid(g.stickColor || (c && !g.singleStick ? trimC : '#ff2a3c'), 0.35, 1), T, jx, 287, 163, 11); }
    if (g.singleStick) {
      for (const [x, color, radius] of [[6, '#ffb422', 10], [41, '#ff1b88', 10], [79, '#fff4de', 7]]) {
        sphere(metal, T, x, 246, 165, radius + 2);
        sphere(solid(color, .95, .85), T, x, 249, 165, radius);
        glow(color, T, x, 254, 167, radius * 4, radius * 3);
      }
    }
    if (g.frontArt) for (const ox of [-57, 56]) for (let k = 0; k < 6; k++) {
      const bx = ox + k % 3 * 18, bz = 153 + Math.floor(k / 3) * 25, by = 262 - (bz - 125) * .3;
      sphere(solid(k < 3 ? '#ffcf24' : '#ef2638', .5, .9), T, bx, by + 4, bz, 7);
    }
    glow(g.color, T, 0, 330, 135, 420, 330); glow(g.color, T, 0, 438, 160, 420, 150);
    if (soon === 'open') return;
    if (soon) { quad(neon('COMING SOON', '#ffffff', 512, 128), T, [-96, 390, 102], [96, 390, 102], [96, 344, 111.5], [-96, 344, 111.5]); add(g.id, 'COMING SOON: ' + g.title.toUpperCase(), T, 250, 205, 470, () => handlers.soon(g)); return; }
    const showcase = g.id === 'bbvs' || g.id === 'cacheout';
    if (showcase) {
      // Mount the genre sign above the marquee so the sign stays visible on approach.
      box(dark, T, -87, 87, 470, 504, 118, 149);
      quad(neon(g.genre.toUpperCase(), g.color), T, [-84, 503, 150], [84, 503, 150], [84, 471, 150], [-84, 471, 150]);
      glow(g.color, T, 0, 487, 152, 204, 56);
    } else {
      quad(neon(g.genre.toUpperCase(), g.color), T, [-150, 550, 5], [150, 550, 5], [150, 488, 5], [-150, 488, 5]);
      glow(g.color, T, 0, 518, 12, 460, 150);
    }
    light(T, [0, 290, 270], g.color, 1.15);
    add(g.id, 'PLAY ' + g.title.toUpperCase(), T, 250, 205, showcase ? 504 : 470, () => handlers.game(g));
    if (showcase) stations[g.id].pitch = -.094;
  }
  // Back room slots: 0-5 on the side walls (three a side, front to back), 6 and 7 on the end wall either side of the vault.
  const hallPosition = i => i > 5 ? { x: i % 2 ? 520 : -520, z: CZ + 2, th: 0 } : { x: i % 2 ? CW - 2 : 2 - CW, z: -HD - [350, 800, 1250][i >> 1], th: i % 2 ? -Math.PI / 2 : Math.PI / 2 };
  // Cabinet slots: six on the back wall (filled from the centre out), then eight in the East Wing.
  // `style` in config.js swaps the upright cabinet for a custom shape from cabs.js.
  // A game with `room: 'east'` in config.js goes straight to the wing; `hallSlot` still pins one to the hallway.
  const CUSTOM = customCabinets({ white, box, quad, tri, sphere, tex, mat, solid, neon, glow, light, add, text, fitText, BIG, PIX, handlers });
  const BACK = [-680, -345, 365, 720, -1000, 1020].map(x => ({ x, z: 2 - HD, th: 0 }));
  const WING = [1500, 1830, 2170, 2500].flatMap(x => [{ x, z: WZ0 + 2, th: 0 }, { x, z: WZ1 - 2, th: Math.PI }]);
  const takeWing = g => { // the golf bay is two slots wide: it takes the middle pair on the wing's back wall
    const i = WING.findIndex(s => s.x === 1830 && !s.th), j = WING.findIndex(s => s.x === 2170 && !s.th);
    if (g.style === 'golf' && i >= 0 && j > i) { WING.splice(j, 1); WING.splice(i, 1); return { x: 2000, z: WZ0 + 2, th: 0 }; }
    if (g.wingFrontRight) {
      const slot = WING.findIndex(s => s.x === 2500 && s.th === Math.PI);
      if (slot >= 0) return WING.splice(slot, 1)[0];
    }
    if (g.wingBackRight) {
      const slot = WING.findIndex(s => s.x === 2500 && !s.th);
      if (slot >= 0) return WING.splice(slot, 1)[0];
    }
    return WING.shift();
  };
  const place = g => {
    // Main floor, between Credits and High Scores. Keep the lounge doors and all existing slots free.
    if (g.id === 'one') return { x: 620, z: -506, th: 0 };
    if (g.id === 'cacheout') return { x: -815, z: ZF - 2, th: Math.PI };
    if (g.id === 'bbvs') return { x: 815, z: ZF - 2, th: Math.PI };
    return g.hallSlot != null ? hallPosition(g.hallSlot) : (g.room !== 'east' && (g.backRight ? BACK.pop() : BACK.shift())) || takeWing(g) || hallPosition(0);
  };
  GAMES.forEach(g => cabinet(g, place(g)));
  MACHINES.forEach((g, i) => cabinet(g, g.room === 'east' ? place(g) : (g.floor && BACK.shift()) || hallPosition(g.hallSlot ?? i), !g.physics));
  // hallway banner + vault door
  { const B = { x: 0, z: -HD, th: 0 }, bn = neon('BLANKMAN  ←  NOW PLAYING', '#ffcf24', 1024, 128);
    quad(bn, B, [-DW, 545, 2], [DW, 545, 2], [DW, 470, 2], [-DW, 470, 2]); glow('#ff4fd8', B, 0, 508, 8, 420, 170);
    box(dark, B, -DW, DW, 464, 552, -6, 1); quad(neon('MAIN FLOOR  ↑', '#ffcf24', 1024, 128), { x: 0, z: -HD - 2, th: Math.PI }, [-DW, 545, 5], [DW, 545, 5], [DW, 470, 5], [-DW, 470, 5]);   // a header over the door, so the banner isn't seen mirrored from the back room
    const V = { x: 0, z: CZ + 2, th: 0 };
    const vt = tex(512, 512, (x, w) => { x.clearRect(0, 0, w, w); const g2 = x.createRadialGradient(256, 256, 30, 256, 256, 250); g2.addColorStop(0, '#dfe6f2'); g2.addColorStop(.6, '#8d97ab'); g2.addColorStop(1, '#3d4456'); x.fillStyle = '#20242f'; x.beginPath(); x.arc(256, 256, 254, 0, 7); x.fill(); x.fillStyle = g2; x.beginPath(); x.arc(256, 256, 226, 0, 7); x.fill();
      x.strokeStyle = '#2a2f3c'; x.lineWidth = 10; x.beginPath(); x.arc(256, 256, 170, 0, 7); x.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; x.fillStyle = '#20242f'; x.beginPath(); x.arc(256 + Math.cos(a) * 198, 256 + Math.sin(a) * 198, 13, 0, 7); x.fill(); }
      x.lineWidth = 18; x.strokeStyle = '#20242f'; for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI + .4; x.beginPath(); x.moveTo(256 - Math.cos(a) * 120, 256 - Math.sin(a) * 120); x.lineTo(256 + Math.cos(a) * 120, 256 + Math.sin(a) * 120); x.stroke(); } x.beginPath(); x.arc(256, 256, 120, 0, 7); x.stroke(); x.fillStyle = '#ffc93a'; x.beginPath(); x.arc(256, 256, 34, 0, 7); x.fill(); text(x, 'BB', 256, 258, `30px ${BIG}`, '#20242f'); });
    quad(Object.assign(mat(vt, { spec: 1, emis: 0.25, blend: true }), { fb: 'vault' }), V, [-215, 445, 6], [215, 445, 6], [215, 15, 6], [-215, 15, 6]);
    box(fb('vault', '#20242f', 0, 0.9), V, -240, 240, 0, 470, 0, 4); MODELS.push(['vault', [[V, { at: [0, 4, 2], size: [470, 470, null], back: true }]]]);
    quad(neon('BIG BANG VAULT', '#3ea8ff', 1024, 128), V, [-250, 550, 4], [250, 550, 4], [250, 480, 4], [-250, 480, 4]); glow('#3ea8ff', V, 0, 512, 10, 620, 190);
    light(V, [0, 300, 240], '#3ea8ff', 1.1); add('vault', 'OPEN THE BIG BANG VAULT', V, 430, 20, 470, handlers.vault); }

  // ---------- Big Box ----------
  const BB = { x: 0, z: BZ, th: 0 };
  const bbT = tex(512, 512, (x, w, h) => {
    x.fillStyle = '#0b0b12'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffc93a'; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14);
    fitText(x, 'BIG BANG BOX', w / 2, 60, 60, w - 50, '#ffc93a');
    GAMES.forEach((g, i) => { const rows = Math.ceil(GAMES.length / 2), ch = Math.floor(350 / rows), X = 40 + (i % 2) * 222, Y = 104 + (i >> 1) * ch; x.fillStyle = g.color; x.fillRect(X - 4, Y - 4, 218, ch - 9); x.fillStyle = '#000'; x.fillRect(X, Y, 210, ch - 17); drawFit(x, img(g.art), X, Y, 210, ch - 42, true); fitText(x, g.title.toUpperCase(), X + 105, Y + ch - 28, 16, 200, g.color); });
    text(x, 'SELECT YOUR GAME', w / 2, 480, `17px ${PIX}`, '#fff');
  });
  GAMES.forEach(g => img(g.art, bbT.redraw));
  const bbM = mat(bbT, { emis: 0.9, spec: 0.4 });
  box(solid('#1a1a24', 0, 0.8), BB, -130, 130, 0, 290, -130, 130, { front: bbM, back: bbM, left: bbM, right: bbM });
  for (const [ex, ez] of [[-130, -130], [130, -130], [-130, 130], [130, 130]]) box(solid('#ffc93a', 1, 0), BB, ex - 6, ex + 6, 0, 296, ez - 6, ez + 6);
  light(BB, [0, 330, 260], '#ffc93a', 0.9);
  const spinM = mat(tex(512, 128, (x, w, h) => { x.fillStyle = '#ffc93a'; x.fillRect(0, 0, w, h); fitText(x, '★ BIG BANG BOX ★', w / 2, h / 2 + 4, 58, w - 24, '#120405'); }), { emis: 1, spec: 0, dyn: 'spin' });
  { const S = { x: 0, z: 0 }; box(spinM, S, -80, 80, -24, 24, -80, 80); }
  stations.bigbox = { id: 'bigbox', label: 'OPEN THE BIG BANG BOX', x: 0, z: BZ + 130, w: 260, depth: 0, T: { x: 0, z: BZ + 130, th: 0 }, open: handlers.bigbox, min: [-140, 0, BZ - 140], max: [140, 300, BZ + 140] };

  // ---------- other stations ----------
  let scoreRows = [];
  const panel = (w, h, color, draw) => mat(tex(512, 512, (x, W, H) => { x.fillStyle = '#0c0c14'; x.fillRect(0, 0, W, H); x.strokeStyle = color; x.lineWidth = 16; x.strokeRect(8, 8, W - 16, H - 16); draw(x, W, H); }), { emis: 0.85, spec: 0.3 });
  const emoji = (x, s, cx, cy, size) => text(x, s, cx, cy, `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`, '#fff');
  const L = z => ({ x: 2 - HW, z, th: Math.PI / 2 }), R = z => ({ x: HW - 2, z, th: -Math.PI / 2 }), F = x => ({ x, z: ZF - 2, th: Math.PI });

  let T = L(-430), jukeP;
  box(fb('jukebox', '#1a0a1c', 0, 0.6), T, -125, 125, 0, 400, 0, 110, { front: jukeP = panel(250, 400, '#ff4fd8', (x, W) => { x.fillStyle = '#ff4fd8'; x.beginPath(); x.arc(W / 2, 190, 150, Math.PI, 0); x.fill(); x.fillStyle = '#0c0c14'; x.beginPath(); x.arc(W / 2, 190, 118, Math.PI, 0); x.fill(); emoji(x, '🎵', W / 2, 140, 96); text(x, 'JUKEBOX', W / 2, 270, `66px ${BIG}`, '#ff4fd8'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffc93a' : '#3ea8ff'; x.fillRect(70 + i * 48, 330, 36, 90); } text(x, 'BIG BANG MUSIC', W / 2, 462, `16px ${PIX}`, '#fff'); }) });
  jukeP.fb = 'jukebox'; for (const sx of [-131, 131]) box(fb('jukebox', '#ff4fd8', 1, 0), T, sx - 6, sx + 6, 0, 400, 100, 116);
  MODELS.push(['jukebox', [[T, { at: [0, 0, 4], size: [272, 366, 158], back: true }]]]);
  glow('#ff4fd8', T, 0, 220, 130, 480, 520); light(T, [0, 260, 240], '#ff4fd8'); add('jukebox', 'OPEN THE JUKEBOX', T, 274, 162, 400, handlers.jukebox);

  // (the closet is now a room of its own through the doorway here: see rooms2.js)

  T = R(-640);
  box(solid('#1c1608', 0, 0.4), T, -290, 290, 50, 480, 0, 18);
  for (const sy of [150, 290]) box(solid('#ffc93a', 0.35, 1), T, -280, 280, sy - 10, sy, 18, 100);
  PRIZES.filter(p => !p.real).slice(0, 10).forEach((p, i) => { const em = mat(tex(128, 128, (x, w) => { x.clearRect(0, 0, w, w); emoji(x, p.icon, 64, 70, 96); }), { emis: 1, spec: 0, blend: true }), cx = -224 + (i % 5) * 112, y = i < 5 ? 290 : 150; quad(em, T, [cx - 46, y + 96, 60], [cx + 46, y + 96, 60], [cx + 46, y + 4, 60], [cx - 46, y + 4, 60]); });
  quad(neon('PRIZE WALL', '#ffc93a'), T, [-190, 478, 22], [190, 478, 22], [190, 396, 22], [-190, 396, 22]);
  glow('#ffc93a', T, 0, 440, 40, 560, 200); light(T, [0, 300, 260], '#ffc93a', 1.1); add('prizes', 'SHOP THE PRIZE WALL', T, 560, 100, 480, handlers.prizes);

  T = R(480);
  box(metal, T, -160, 160, 110, 450, 0, 30, { front: panel(320, 340, '#35e06f', (x, W) => { emoji(x, '🏆', W / 2, 96, 84); text(x, 'HIGH SCORES', W / 2, 190, `52px ${BIG}`, '#35e06f'); ['1ST', '2ND', '3RD', '4TH'].forEach((s, i) => {
      const r = scoreRows[i], y = 262 + i * 46, col = i ? '#fff' : '#ffc93a';
      if (!r) { text(x, `${s}  ......  ?`, W / 2, y, `20px ${PIX}`, col); return; }
      x.font = `15px ${PIX}`; x.textBaseline = 'middle'; x.fillStyle = col;
      x.textAlign = 'left'; x.fillText(`${s} ${String(r.name).toUpperCase().slice(0, 10)}`, 40, y);
      x.textAlign = 'right'; x.fillText(`LV${r.level || 1} ${Number(r.score).toLocaleString()}`, W - 40, y);
    }); text(x, scoreRows.length ? 'ARCADE RANK · ALL GAMES' : 'WHO RUNS THE ARCADE?', W / 2, 462, `14px ${PIX}`, '#35e06f'); }) });
  const scoreWall = mats[mats.length - 1];     // the wall board is redrawn when real standings arrive (setScores)
  glow('#35e06f', T, 0, 280, 50, 520, 480); light(T, [0, 280, 220], '#35e06f', 0.8); add('scores', 'SEE THE LEADERBOARD', T, 320, 60, 450, handlers.scores);

  T = F(-360);
  box(solid('#2a0a10', 0, 0.5), T, -140, 140, 0, 390, 0, 90, { front: panel(280, 390, '#ff2a3c', (x, W) => { emoji(x, '❤️', W / 2, 150, 130); text(x, 'DONATE', W / 2, 300, `76px ${BIG}`, '#ff2a3c'); text(x, 'KEEP THE ARCADE OPEN', W / 2, 380, `15px ${PIX}`, '#fff'); text(x, 'CASH APP · APPLE PAY', W / 2, 428, `12px ${PIX}`, '#ffc93a'); text(x, 'PAYPAL · VENMO', W / 2, 456, `12px ${PIX}`, '#ffc93a'); }) });
  glow('#ff2a3c', T, 0, 220, 110, 480, 500); light(T, [0, 260, 240], '#ff2a3c', 0.8); add('donate', 'DONATE', T, 280, 90, 390, handlers.donate);

  T = F(360);
  box(solid('#e8e8f0', 0, 0.8), T, -160, 160, 50, 450, 0, 14, { front: panel(320, 400, '#ffffff', (x, W) => { emoji(x, '⭐', W / 2, 84, 70); text(x, 'CREATED BY', W / 2, 160, `20px ${PIX}`, '#fff'); text(x, 'CHUCK CRAWLEY', W / 2, 224, `46px ${BIG}`, '#ffc93a'); text(x, '&', W / 2, 274, `34px ${BIG}`, '#fff'); text(x, 'TONE DA BOSS', W / 2, 326, `50px ${BIG}`, '#ffc93a'); text(x, 'T1 ENTERTAINMENT', W / 2, 400, `16px ${PIX}`, '#ff2a3c'); text(x, 'FOLLOW US', W / 2, 452, `14px ${PIX}`, '#fff'); }) });
  glow('#ffffff', T, 0, 250, 30, 440, 480); light(T, [0, 260, 220], '#ffffff', 0.5); add('credits', 'CREDITS + SOCIALS', T, 320, 40, 450, handlers.credits);

  // ---------- neon + posters ----------
  T = F(0);
  quad(neon('BIG BANG ARCADE', '#ff2a3c', 1024, 128), T, [-330, 520, 4], [330, 520, 4], [330, 436, 4], [-330, 436, 4]); glow('#ff2a3c', T, 0, 478, 10, 860, 220);
  // The video wall: a big screen on the left wall. The page plays the video BEHIND this canvas and the
  // screen is drawn as a see-through window, so cabinets and players in front of it still cover it.
  let holeM = null, holeQuad = null, lastVP = null;
  const setHole = (V, hw, y0, y1) => {     // the theater screen (rooms2.js) is the window the page's video shows through
    holeM = mat(white, {}); holeM.sprite = true; quad(holeM, V, [-hw, y1, 10], [hw, y1, 10], [hw, y0, 10], [-hw, y0, 10]);
    holeQuad = [[-hw, y1, 10], [hw, y1, 10], [hw, y0, 10], [-hw, y0, 10]].map(p => tf(V, p));
  };
  GAMES.filter(g => g.poster && !opts.wallVideo).forEach((g, i) => {
    const P = { x: 2 - HW, z: -820 + i * 260, th: Math.PI / 2 }, pm = mat(withImg(g.poster, 1024, 512, (x, w, h, e) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); drawFit(x, e, 0, 0, w, h, true); }), { emis: 0.8, spec: 0.3 });
    const hw = 105, y0 = 190, hh = hw * 0.5625;
    box(solid(g.color, 1, 0), P, -hw - 6, hw + 6, y0 - 6, y0 + hh * 2 + 6, 0, 6); quad(pm, P, [-hw, y0 + hh * 2, 8], [hw, y0 + hh * 2, 8], [hw, y0, 8], [-hw, y0, 8]);
  });

  // ---------- the lounge (through the doorway in the front wall) ----------
  {
    const LE = 1900, woodT = tex(256, 256, (x, w) => { x.fillStyle = '#3a2416'; x.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#46301d' : '#33200f'; x.fillRect(0, i * 32, w, 30); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect((i * 97) % 200, i * 32, 3, 30); } }, true);
    const woodF = mat(woodT, { floor: true, spec: 0.35 }), wood = mat(woodT, { spec: 0.4 });
    quad(woodF, O, [-LW, 0, ZF], [LW, 0, ZF], [LW, 0, LE], [-LW, 0, LE], [0, 0, 8, 5]);
    quad(ceilM, O, [-LW, CH, LE], [LW, CH, LE], [LW, CH, ZF], [-LW, CH, ZF], [0, 0, 4, 2.5]);
    wall(-LW, LE, -LW, DIMS.ADZ + DIMS.ADW); wall(-LW, DIMS.ADZ - DIMS.ADW, -LW, ZF);       // west wall, with the Arena doorway
    wall(LW, ZF, LW, DIMS.CDZ - DIMS.CDW); wall(LW, DIMS.CDZ + DIMS.CDW, LW, LE);             // east wall, with the Club doorway
    quad(wallM, O, [LW, CH, LE], [-LW, CH, LE], [-LW, 0, LE], [LW, 0, LE], [0, 0, 4, 1]);
    const D2 = { x: 0, z: ZF, th: Math.PI }; quad(neon('LOUNGE + BAR', '#ffb400', 1024, 128), D2, [-DW, 430, 3], [DW, 430, 3], [DW, 372, 3], [-DW, 372, 3]);
    light(O, [0, 480, 1350], '#ffe2b0', 0.8);
    const reg = (id, label, x, z, th, w, lo, hi, open, pitch) => { stations[id] = { id, label, x, z, w, depth: 0, pitch, T: { x, z, th }, open, min: lo, max: hi }; };
    // bar
    const B = { x: 0, z: LE - 2, th: Math.PI };
    const shelf = mat(tex(1024, 512, (x, w, h) => { x.fillStyle = '#1a0f0a'; x.fillRect(0, 0, w, h); for (let row = 0; row < 3; row++) { x.fillStyle = '#5a3a20'; x.fillRect(20, 150 + row * 150, w - 40, 14); for (let k = 0; k < 13; k++) emoji2(x, ['🍾', '🍺', '🥃', '🍷', '🍸'][(k + row * 2) % 5], 70 + k * 74, 100 + row * 150, 84); } }), { emis: 0.9, spec: 0.3 });
    function emoji2(x, s, cx, cy, size) { text(x, s, cx, cy, `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`, '#fff'); }
    shelf.fb = 'backbar'; wood.fb = 'counter';
    box(solid('#1a0f0a', 0, 0.3), B, -330, 330, 0, 400, 0, 14); quad(shelf, B, [-330, 400, 15], [330, 400, 15], [330, 0, 15], [-330, 0, 15]);
    box(wood, B, -340, 340, 0, 125, 150, 205); box(fb('counter', '#0c0c14', 0, 1), B, -346, 346, 125, 134, 144, 211);
    for (const sx of [-240, -80, 80, 240]) { box(fb('stool', '#2a2a38', 0, 0.8), B, sx - 5, sx + 5, 0, 80, 262, 272); box(fb('stool', '#b0202c', 0.2, 0.6), B, sx - 24, sx + 24, 80, 92, 243, 291); }
    quad(neon('BAR', '#ffb400'), B, [-120, 520, 30], [120, 520, 30], [120, 420, 30], [-120, 420, 30]); glow('#ffb400', B, 0, 470, 40, 420, 240);
    light(B, [0, 300, 320], '#ffb400', 1.1); add('bar', 'VISIT THE BAR', B, 700, 210, 400, handlers.bar);
    // couches
    const couch = (id, T) => { const c1 = fb('couch', '#7a1f2b', 0.12, 0.3), c2 = fb('couch', '#5a141e', 0.12, 0.3);
      box(c1, T, -140, 140, 0, 62, 0, 95); box(c2, T, -140, 140, 62, 140, 0, 28); box(c2, T, -160, -140, 0, 100, 0, 95); box(c2, T, 140, 160, 0, 100, 0, 95);
      add(id, 'SIT ON THE COUCH', T, 330, 95, 140, () => handlers.sit(id)); stations[id].seat = tf(T, [0, 0, 70]); };
    couch('couch', { x: -798, z: 1740, th: Math.PI / 2 }); couch('couch2', { x: -570, z: LE - 2, th: Math.PI });
    // darts
    const DT = { x: -798, z: 1480, th: Math.PI / 2 };
    const board = mat(tex(256, 256, (x, w) => drawBoard(x, w)), { emis: 0.8, blend: true, spec: 0 });   // the same board face the darts game scores on
    board.fb = 'cabinet'; box(fb('cabinet', '#2a1a10', 0, 0.3), DT, -90, 90, 200, 400, 0, 8); quad(board, DT, [-75, 375, 10], [75, 375, 10], [75, 225, 10], [-75, 225, 10]);
    quad(neon('DARTS', '#35e06f'), DT, [-90, 505, 4], [90, 505, 4], [90, 450, 4], [-90, 450, 4]); add('darts', 'PLAY DARTS', DT, 220, 10, 420, () => handlers.mini('darts'));
    // Flush-mounted prints above the three machines, clear of the lounge doorways.
    const trim = solid('#241822', .2, .3);
    for (const [id, x, z, th, color] of [
      ['pool', -390, ZF + 2, 0, '#ffc161'],
      ['hockey', 335, ZF + 2, 0, '#38dfff'],
      ['bowling', LW - 2, 1560, -Math.PI / 2, '#ff4e99'],
    ]) {
      const panel = {x, z, th};
      const print = mat(imgTex('assets/sports/' + id + '.webp', 512, 256), {emis:.94, spec:.035});
      box(trim, panel, -166, 166, 205, 377, 0, 4);
      box(solid(color,.83,.05), panel, -163, 163, 208, 374, 4, 5);
      quad(print, panel, [-160,371,6],[160,371,6],[160,211,6],[-160,211,6]);
    }
    // pool table + air hockey
    const table = (id, label, cx, cz, top, rail, side, kind) => { const T0 = { x: cx, z: cz, th: 0 };
      top.fb = id; for (const [lx, lz] of [[-78, -128], [78, -128], [-78, 128], [78, 128]]) box(fb(id, '#12121c', 0, 0.5), T0, lx - 8, lx + 8, 0, 78, lz - 8, lz + 8);
      box(fb(id, rail, 0.1, 0.6), T0, -95, 95, 78, 104, -145, 145); box(top, T0, -84, 84, 100, 106, -134, 134);
      reg(id, label, cx + side * 95, cz, side * Math.PI / 2, 300, [cx - 100, 0, cz - 150], [cx + 100, 115, cz + 150], () => handlers.mini(kind), -0.42); };
    const felt = mat(tex(128, 256, (x, w, h) => { x.fillStyle = '#12703a'; x.fillRect(0, 0, w, h); const bc = ['#ffd23e', '#d2142a', '#3ea8ff', '#111', '#ff7a1a', '#b06cff']; bc.forEach((c, k) => { x.fillStyle = c; x.beginPath(); x.arc(40 + (k % 3) * 24, 60 + (k / 3 | 0) * 24, 9, 0, 7); x.fill(); }); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 200, 9, 0, 7); x.fill(); }), { emis: 0.45, spec: 0.1 });
    table('pool', 'PLAY POOL', -390, 1240, felt, '#4a2a14', 1, 'pool');
    light(O, [0, 380, 1240], '#ffffff', 0.5);
    const hockey = { x: 315, z: 1300, th: 0 };
    props.sports(hockey, {x:690, z:1250, th:Math.PI});
    reg('hockey', 'PLAY AIR HOCKEY', hockey.x - 99, hockey.z, -Math.PI/2, 310,
      [hockey.x-99,0,hockey.z-156], [hockey.x+99,130,hockey.z+156], () => handlers.mini('hockey'), -.52);
    quad(neon('BOWLING', '#3ea8ff'), { x: 798, z: 1560, th: -Math.PI / 2 }, [-150, 470, 4], [150, 470, 4], [150, 400, 4], [-150, 400, 4]);
    reg('bowling', 'GO BOWLING', 690, 1250, Math.PI, 150, [596, 0, 1250], [784, 190, 1896], () => handlers.mini('bowling'), -.36);
    stations.bowling.returnBox = {min:[535,0,1275], max:[591,92,1482]};
    light(O, [690, 260, 1650], '#3ea8ff', 0.7);
    // finished models for this room (each replaces the boxes of the same name once it has loaded)
    const CT1 = { x: -798, z: 1740, th: Math.PI / 2 }, CT2 = { x: -570, z: LE - 2, th: Math.PI };
    MODELS.push(
      ['couch', [[CT1, { at: [0, 0, 50], size: [330, null, null] }], [CT2, { at: [0, 0, 50], size: [330, null, null] }]]],
      ['pool', [[{ x: -390, z: 1240, th: 0 }, { size: [null, 108, 296], long: 'z' }]]],
      ['counter', [[B, { at: [0, 0, 178], size: [696, 136, 70], long: 'x' }]]],
      ['backbar', [[B, { at: [0, 132, 36], size: [650, 268, 44], long: 'x' }]]],
      ['stool', [-240, -80, 80, 240].map((sx, i) => [B, { at: [sx, 0, 268], size: [null, 94, null], ry: i * 0.9 }])],
      ['pin', [[0, 0], [-14, 22], [14, 22], [-28, 44], [0, 44], [28, 44], [-42, 66], [-14, 66], [14, 66], [42, 66]].map(([px, pz]) => [O, { at: [690 + px, 11, 1770 + pz], size: [null, 40, null] }])],
      ['cabinet', [[DT, { at: [0, 186, 42], size: [336, null, null], long: 'x' }]]],
      ['lamp', [[DT, { at: [-250, 330, 30], size: [null, 70, null], ry: -Math.PI / 2 }], [DT, { at: [250, 330, 30], size: [null, 70, null], ry: -Math.PI / 2 }]]],
      ['trophy', [[B, { at: [296, 134, 178], size: [null, 62, null] }]]],
    );
  }

  // ---------- the Arena (through the doorway in the lounge's west wall): where the big bosses fight ----------
  {
    const { AX, AZ0, AZ1, ADZ, ADW } = DIMS, AX0 = -LW, RED = '#ff2a3c', GOLD = '#ffc93a', cx = (AX + AX0) / 2, cz = (AZ0 + AZ1) / 2;
    const arenaT = tex(512, 512, (x, w) => { x.fillStyle = '#1c0609'; x.fillRect(0, 0, w, w); x.strokeStyle = '#380b13'; x.lineWidth = 4; for (let k = 0; k <= 8; k++) { x.beginPath(); x.moveTo(k * 64, 0); x.lineTo(k * 64, w); x.moveTo(0, k * 64); x.lineTo(w, k * 64); x.stroke(); } }, true);
    quad(mat(arenaT, { floor: true, spec: 0.6 }), O, [AX, 0, AZ0], [AX0, 0, AZ0], [AX0, 0, AZ1], [AX, 0, AZ1], [0, 0, (AX0 - AX) / 260, (AZ1 - AZ0) / 260]);
    quad(ceilM, O, [AX, CH, AZ1], [AX0, CH, AZ1], [AX0, CH, AZ0], [AX, CH, AZ0], [0, 0, (AX0 - AX) / 400, (AZ1 - AZ0) / 400]);
    wall(AX, AZ0, AX0, AZ0); wall(AX0, AZ1, AX, AZ1); wall(AX, AZ1, AX, AZ0);
    // the fight ring painted on the floor
    const ringT = mat(tex(512, 512, (x, w) => { x.clearRect(0, 0, w, w); x.strokeStyle = RED; x.lineWidth = 18; x.beginPath(); x.arc(256, 256, 236, 0, 7); x.stroke(); x.strokeStyle = GOLD; x.lineWidth = 6; x.beginPath(); x.arc(256, 256, 200, 0, 7); x.stroke();
      x.fillStyle = 'rgba(255,42,60,.16)'; x.beginPath(); x.arc(256, 256, 196, 0, 7); x.fill(); x.fillStyle = GOLD; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2.5133, b = a + 1.2566; x.beginPath(); x.moveTo(256, 256); x.lineTo(256 + Math.cos(a) * 120, 256 + Math.sin(a) * 120); x.lineTo(256 + Math.cos(b) * 48, 256 + Math.sin(b) * 48); x.fill(); } }), { emis: 0.9, spec: 0, blend: true });
    quad(ringT, O, [cx - 400, 1.5, cz - 400], [cx + 400, 1.5, cz - 400], [cx + 400, 1.5, cz + 400], [cx - 400, 1.5, cz + 400]);
    // signs: over the doorway on the lounge side, and across the far wall
    const D4 = { x: 2 - LW, z: ADZ, th: Math.PI / 2 }; quad(neon('←  THE ARENA', RED, 1024, 128), D4, [-ADW, 520, 3], [ADW, 520, 3], [ADW, 442, 3], [-ADW, 442, 3]); glow(RED, D4, 0, 480, 10, 460, 190);
    const W4 = { x: AX + 2, z: cz, th: Math.PI / 2 };
    quad(neon('THE ARENA', RED, 1024, 128), W4, [-360, 530, 4], [360, 530, 4], [360, 430, 4], [-360, 430, 4]); glow(RED, W4, 0, 480, 10, 900, 240);
    // glowing corner pylons and a loot chest on a plinth
    for (const [px, pz, c] of [[AX + 90, AZ0 + 90, RED], [AX0 - 90, AZ1 - 90, RED], [AX + 90, AZ1 - 90, GOLD], [AX0 - 240, AZ0 + 90, GOLD]]) { box(dark, O, px - 26, px + 26, 0, 30, pz - 26, pz + 26); box(solid(c, 1, 0), O, px - 12, px + 12, 30, 430, pz - 12, pz + 12); }
    box(dark, O, cx - 60, cx + 60, 0, 40, AZ1 - 150, AZ1 - 60); box(fb('chest', GOLD, 0.7, 1), O, cx - 46, cx + 46, 40, 96, AZ1 - 138, AZ1 - 72); box(fb('chest', '#8a5a1e', 0.2, 0.6), O, cx - 50, cx + 50, 96, 106, AZ1 - 142, AZ1 - 68); box(fb('chest', RED, 1, 0), O, cx - 8, cx + 8, 60, 82, AZ1 - 142, AZ1 - 136);
    MODELS.push(['chest', [[O, { at: [cx, 40, AZ1 - 105], size: [124, null, null], ry: Math.PI }]]]);
    light(O, [cx, 480, cz], '#ffffff', 0.7); light(O, [AX + 260, 380, cz], RED, 1); light(O, [AX0 - 260, 380, ADZ], RED, 0.7); light(O, [cx, 300, AZ1 - 200], GOLD, 0.7);
    add('arena', 'ENTER THE ARENA', D4, 300, 10, 530, handlers.arena);
  }

  // ---------- the Club (through the doorway in the lounge's east wall, across from the Arena): dance floor and DJ booth ----------
  {
    const { CX, CZ0, CZ1, CDZ, CDW } = DIMS, PINK = '#ff4fd8', CYAN = '#31d7ff', cx = (LW + CX) / 2, cz = (CZ0 + CZ1) / 2;
    const tileT = tex(512, 512, (x, w) => { const cols = ['#ff2a7a', '#31d7ff', '#ffc93a', '#b06cff', '#35e06f', '#ff7a1a']; x.fillStyle = '#120404'; x.fillRect(0, 0, w, w); for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { x.fillStyle = cols[(r * 5 + k * 3 + ((r * k) % 3)) % cols.length]; x.globalAlpha = 0.5 + ((r * 7 + k * 11) % 5) / 10; x.fillRect(k * 64 + 4, r * 64 + 4, 56, 56); } x.globalAlpha = 1; }, true);
    quad(mat(arenaFloor(), { floor: true, spec: 0.6 }), O, [LW, 0, CZ0], [CX, 0, CZ0], [CX, 0, CZ1], [LW, 0, CZ1], [0, 0, (CX - LW) / 260, (CZ1 - CZ0) / 260]);
    quad(mat(tileT, { emis: 0.85, spec: 0.6, blend: true }), O, [cx - 330, 1.5, cz - 330], [cx + 330, 1.5, cz - 330], [cx + 330, 1.5, cz + 330], [cx - 330, 1.5, cz + 330]);   // the lit dance floor
    quad(ceilM, O, [LW, CH, CZ1], [CX, CH, CZ1], [CX, CH, CZ0], [LW, CH, CZ0], [0, 0, (CX - LW) / 400, (CZ1 - CZ0) / 400]);
    wall(LW, CZ0, CX, CZ0); wall(CX, CZ1, LW, CZ1); wall(CX, CZ0, CX, CZ1);
    // signs: over the doorway on the lounge side, and across the far wall behind the booth
    const D5 = { x: LW - 2, z: CDZ, th: -Math.PI / 2 }; quad(neon('THE CLUB  →', PINK, 1024, 128), D5, [-CDW, 520, 3], [CDW, 520, 3], [CDW, 442, 3], [-CDW, 442, 3]); glow(PINK, D5, 0, 480, 10, 460, 190);
    box(dark, D5, -CDW, CDW, 436, 526, -6, 1); { const D6 = { x: LW + 2, z: CDZ, th: Math.PI / 2 }; quad(neon('←  LOUNGE + BAR', '#ffc93a', 1024, 128), D6, [-CDW, 520, 5], [CDW, 520, 5], [CDW, 442, 5], [-CDW, 442, 5]); }   // a header over the door, so the sign isn't seen mirrored from inside
    const W5 = { x: CX - 2, z: cz, th: -Math.PI / 2 };
    quad(neon('THE CLUB', PINK, 1024, 128), W5, [-360, 530, 4], [360, 530, 4], [360, 430, 4], [-360, 430, 4]); glow(PINK, W5, 0, 480, 10, 900, 240);
    quad(neon('DJ BOOTH', CYAN), W5, [-150, 410, 4], [150, 410, 4], [150, 345, 4], [-150, 345, 4]);
    // the booth on a low stage, speakers either side, a mirror ball over the floor (stand-ins until the models load)
    box(dark, W5, -330, 330, 0, 22, 0, 300); for (const [a, b] of [[-330, -322], [322, 330]]) box(solid(PINK, 1, 0), W5, a, b, 0, 24, 0, 300); box(solid(CYAN, 1, 0), W5, -330, 330, 0, 24, 296, 302);
    box(fb('djbooth', '#16161c', 0, 0.5), W5, -150, 150, 22, 150, 110, 210); box(fb('djbooth', '#0c0c14', 0.1, 0.9), W5, -120, 120, 150, 160, 130, 195); box(fb('djbooth', CYAN, 1, 0), W5, -40, 40, 160, 163, 150, 180);
    for (const sx of [-250, 250]) { box(fb('speaker', '#101016', 0, 0.5), W5, sx - 45, sx + 45, 22, 250, 40, 120); box(fb('speaker', PINK, 1, 0), W5, sx - 36, sx + 36, 40, 240, 120, 123); }
    sphere(fb('disco', '#c8ccd8', 0.5, 1), O, cx, 440, cz, 60);
    for (const [tx, tz] of [[LW + 190, CZ1 - 190], [LW + 430, CZ1 - 150], [LW + 190, CZ0 + 560]]) { box(fb('hightop', '#16161c', 0, 0.6), O, tx - 6, tx + 6, 0, 104, tz - 6, tz + 6); box(fb('hightop', '#5a3a20', 0.1, 0.5), O, tx - 36, tx + 36, 104, 112, tz - 36, tz + 36); }
    light(O, [cx, 470, cz], '#ffffff', 0.55); light(O, [cx - 220, 330, cz - 220], PINK, 1.1); light(O, [cx + 220, 330, cz + 220], CYAN, 1.1); light(W5, [0, 300, 330], '#b06cff', 1); light(O, [LW + 220, 380, CDZ], PINK, 0.7);
    add('club', 'ENTER THE CLUB', D5, 300, 10, 530, handlers.club);
    add('dj', 'STEP UP TO THE DJ BOOTH', { x: CX - 2 - 215, z: cz, th: -Math.PI / 2 }, 330, 10, 300, handlers.dj); stations.dj.zone = 'club';
    MODELS.push(
      ['djbooth', [[W5, { at: [0, 22, 165], size: [310, null, null] }]]],
      ['speaker', [[W5, { at: [-255, 22, 85], size: [null, 240, null] }], [W5, { at: [255, 22, 85], size: [null, 240, null] }], [O, { at: [LW + 110, 0, CZ1 - 110], size: [null, 240, null], ry: Math.PI * 0.75 }], [O, { at: [LW + 110, 0, CZ0 + 600], size: [null, 240, null], ry: Math.PI * 0.5 }]]],
      ['disco', [[O, { at: [cx, 372, cz], size: [null, 186, null] }]]],
      ['hightop', [[LW + 190, CZ1 - 190], [LW + 430, CZ1 - 150], [LW + 190, CZ0 + 560]].map(([tx, tz]) => [O, { at: [tx, 0, tz], size: [null, 114, null] }])],
      ['palm', [[O, { at: [LW - 110, 0, CDZ - CDW - 2], size: [null, 220, null] }], [O, { at: [LW + 62, 0, CDZ + CDW + 110], size: [null, 220, null], ry: Math.PI / 2 }], [O, { at: [-230, 0, ZF - 55], size: [null, 220, null] }], [O, { at: [230, 0, ZF - 55], size: [null, 220, null] }], [O, { at: [CX - 104, 0, CZ0 + 78], size: [null, 220, null] }]]],
    );
  }

  // ---------- the East Wing (through the doorway in the right wall) ----------
  {
    const VI = '#b06cff';
    quad(floorM, O, [HW, 0, WZ0], [WX, 0, WZ0], [WX, 0, WZ1], [HW, 0, WZ1], [0, 0, (WX - HW) / 200, (WZ1 - WZ0) / 200]);
    quad(ceilM, O, [HW, CH, WZ1], [WX, CH, WZ1], [WX, CH, WZ0], [HW, CH, WZ0], [0, 0, (WX - HW) / 400, (WZ1 - WZ0) / 400]);
    wall(HW, WZ0, WX, WZ0); wallG(wallM, WX, WZ0, WX, WZ1, [[WZ,155]]); wall(WX, WZ1, HW, WZ1);
    const D3 = { x: HW, z: WZ, th: -Math.PI / 2 }; quad(neon('EAST WING  →', VI, 1024, 128), D3, [-WD, 520, 3], [WD, 520, 3], [WD, 442, 3], [-WD, 442, 3]); glow(VI, D3, 0, 480, 10, 560, 190);
    const E = { x: WX - 2, z: WZ, th: -Math.PI / 2 };
    quad(neon('BANG STUDIOS', VI, 1024, 128), E, [-330, 530, 4], [330, 530, 4], [330, 440, 4], [-330, 440, 4]); glow(VI, E, 0, 484, 10, 860, 230);
    for(const x of [-155,155])box(solid(VI,.95,0),E,x-4,x+4,0,DH,0,5);
    light(E, [0, 300, 300], VI, 1); light(O, [(HW + WX) / 2, 500, WZ], '#ffffff', 0.6); light(O, [HW + 250, 420, WZ], VI, 0.5);
    // a marked floor pad wherever a wing slot is still free
    const padE = solid(VI, 1, 0), padF = solid('#220a0a', 0, 0.6), openM = neon('OPEN SLOT', VI);
    for (const T of WING) {
      box(padF, T, -125, 125, 0, 8, 0, 205);
      for (const [a, b, c, d] of [[-125, -119, 0, 205], [119, 125, 0, 205], [-125, 125, 199, 205]]) box(padE, T, a, b, 0, 10, c, d);
      quad(openM, T, [-110, 335, 4], [110, 335, 4], [110, 275, 4], [-110, 275, 4]); glow(VI, T, 0, 305, 10, 380, 210);
    }
  }

  // ---------- the expansion: theater, closet, library, laser tag, kid zone, daycare, outside (rooms2.js) ----------
  const { ballM } = buildExtra({ props, box, quad, tri, sphere, tex, mat, solid, fb, neon, glow, light, add, text, fitText, emoji, panel, BIG, PIX, handlers, MODELS, stations, ceilM, wallM, floorM, CH, O, DIMS, opts, white, glowT, wallG, DH,
    setMirror: v => { mirX = v; }, setHole, BOOKS, RY: { shootem: 0, swordcab: 0 } });

  const sprM = mat(white, { emis: 0.75, spec: 0 }); sprM.sprite = true; quad(sprM, O, [-0.5, 1, 0], [0.5, 1, 0], [0.5, 0, 0], [-0.5, 0, 0]);
  // ---------- upload ----------
  const buf = gl.createBuffer(); let total = 0; for (const m of mats) { m.start = total; m.n = m.v.length / 8; total += m.n; }
  const data = new Float32Array(total * 8); for (const m of mats) { data.set(m.v, m.start * 8); m.v = null; }
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const useBuf = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(A[i]); gl.vertexAttribPointer(A[i], n, gl.FLOAT, false, 32, o); }); };
  useBuf(buf);

  // ---------- finished 3D models (assets/models/<name>.glb) ----------
  // Small binary glTF files: plain float positions, normals and texture coordinates, one colour picture inside.
  // A model is read once, then baked into the room at each of its places and drawn like any other material.
  async function readGlb(url) {
    const r = await fetch(url); if (!r.ok) throw new Error('no model'); const ab = await r.arrayBuffer(), dv = new DataView(ab);
    if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a model');
    let o = 12, J = null, bin = 0;
    while (o < ab.byteLength) { const len = dv.getUint32(o, true), type = dv.getUint32(o + 4, true); if (type === 0x4e4f534a) J = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, o + 8, len))); else if (type === 0x004e4942) bin = o + 8; o += 8 + len; }
    const READ = { 5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 1], 5126: ['getFloat32', 4, 1] }, WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
    const acc = i => { const a = J.accessors[i], bv = J.bufferViews[a.bufferView], [fn, size, max] = READ[a.componentType], n = WIDTH[a.type], stride = bv.byteStride || n * size, base = bin + (bv.byteOffset || 0) + (a.byteOffset || 0), out = new Float32Array(a.count * n), k = a.normalized ? 1 / max : 1;
      for (let e = 0; e < a.count; e++) for (let c = 0; c < n; c++) out[e * n + c] = dv[fn](base + e * stride + c * size, true) * k; return out; };
    const local = J.nodes.map(nd => { if (nd.matrix) return nd.matrix; const [x, y, z, w] = nd.rotation || [0, 0, 0, 1], [sx, sy, sz] = nd.scale || [1, 1, 1], [tx, ty, tz] = nd.translation || [0, 0, 0];
      return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1]; });
    const v = [];                                                                                  // x y z  nx ny nz  u v, three per triangle
    const walk = (ni, M) => {
      const nd = J.nodes[ni], W = mul(M, local[ni]);
      if (nd.mesh != null) for (const p of J.meshes[nd.mesh].primitives) {
        if (p.mode != null && p.mode !== 4) continue;
        const P_ = acc(p.attributes.POSITION), N_ = p.attributes.NORMAL != null ? acc(p.attributes.NORMAL) : null, T_ = p.attributes.TEXCOORD_0 != null ? acc(p.attributes.TEXCOORD_0) : null, I_ = p.indices != null ? acc(p.indices) : null, count = I_ ? I_.length : P_.length / 3;
        for (let e = 0; e < count; e++) {
          const i = I_ ? I_[e] : e, x = P_[i * 3], y = P_[i * 3 + 1], z = P_[i * 3 + 2], a = N_ ? N_[i * 3] : 0, b = N_ ? N_[i * 3 + 1] : 1, c = N_ ? N_[i * 3 + 2] : 0;
          v.push(W[0] * x + W[4] * y + W[8] * z + W[12], W[1] * x + W[5] * y + W[9] * z + W[13], W[2] * x + W[6] * y + W[10] * z + W[14], W[0] * a + W[4] * b + W[8] * c, W[1] * a + W[5] * b + W[9] * c, W[2] * a + W[6] * b + W[10] * c, T_ ? T_[i * 2] : 0, T_ ? T_[i * 2 + 1] : 0);
        }
      }
      for (const c of nd.children || []) walk(c, W);
    };
    for (const root of J.scenes[J.scene || 0].nodes) walk(root, ident());
    const m0 = (J.materials || [])[0] || {}, pbr = m0.pbrMetallicRoughness || {}, tx = pbr.baseColorTexture ? J.textures[pbr.baseColorTexture.index] : null, src = tx ? (tx.extensions && tx.extensions.EXT_texture_webp ? tx.extensions.EXT_texture_webp.source : tx.source) : null, im = src != null ? J.images[src] : null;
    let t = white;
    if (im && im.bufferView != null) {
      const bv = J.bufferViews[im.bufferView], url2 = URL.createObjectURL(new Blob([new Uint8Array(ab, bin + (bv.byteOffset || 0), bv.byteLength)], { type: im.mimeType || 'image/webp' })), pic = new Image();
      await new Promise((ok, no) => { pic.onload = ok; pic.onerror = no; pic.src = url2; }); URL.revokeObjectURL(url2);
      const pot = n => (n & (n - 1)) === 0; t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
      if (pot(pic.naturalWidth) && pot(pic.naturalHeight)) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < v.length; i += 8) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[i + k]); hi[k] = Math.max(hi[k], v[i + k]); }
    return { v, t, lo, hi, tint: pbr.baseColorFactor ? pbr.baseColorFactor.slice(0, 3) : [1, 1, 1] };
  }
  // places: [[T, { at:[x,y,z] where the middle of its base goes (in T's frame), size:[w,h,d] (leave out the ones that should
  // keep the model's proportions), ry: a turn about its own upright axis first, long:'x'|'z' which way its long side should run }]]
  async function putModel(name, places) {
    const g = await readGlb(`assets/models/${name}.glb`), out = new Float32Array(g.v.length * places.length), cx = (g.lo[0] + g.hi[0]) / 2, cz = (g.lo[2] + g.hi[2]) / 2; let w = 0, sumX = 0, sumZ = 0;
    for (const [T, o] of places) {
      let ry = o.ry || 0, dx = g.hi[0] - g.lo[0], dy = g.hi[1] - g.lo[1], dz = g.hi[2] - g.lo[2];
      if (o.long && (o.long === 'z') !== (dz > dx)) ry += Math.PI / 2;
      const c = Math.cos(ry), s = Math.sin(ry), ex = Math.abs(c) * dx + Math.abs(s) * dz, ez = Math.abs(s) * dx + Math.abs(c) * dz, sz_ = o.size || [], want = [sz_[0] ? sz_[0] / ex : 0, sz_[1] ? sz_[1] / dy : 0, sz_[2] ? sz_[2] / ez : 0], first = want.find(k => k) || 1, S = want.map(k => k || first), at = (o.at || [0, 0, 0]).slice(); if (o.back) at[2] += ez * S[2] / 2;   // back: at[2] is where its back goes (things that stand against a wall)
      const T0 = { x: 0, z: 0, th: T.th || 0 }, base = tf(T, at); sumX += base[0]; sumZ += base[2];
      for (let i = 0; i < g.v.length; i += 8) {
        const x = g.v[i] - cx, y = g.v[i + 1] - g.lo[1], z = g.v[i + 2] - cz, p = tf(T, [at[0] + (x * c + z * s) * S[0], at[1] + y * S[1], at[2] + (-x * s + z * c) * S[2]]);
        const a = g.v[i + 3], b = g.v[i + 4], d = g.v[i + 5], n = tf(T0, [(a * c + d * s) / S[0], b / S[1], (-a * s + d * c) / S[2]]), l = Math.hypot(n[0], n[1], n[2]) || 1;
        out[w++] = p[0]; out[w++] = p[1]; out[w++] = p[2]; out[w++] = n[0] / l; out[w++] = n[1] / l; out[w++] = n[2] / l; out[w++] = g.v[i + 6]; out[w++] = g.v[i + 7];
      }
    }
    const ext = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ext); gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW); useBuf(buf);
    for (const m of mats) if (m.fb === name) m.hide = true;                                         // the boxes it replaces
    mats.push({ t: g.t, blend: false, v: null, tint: g.tint, emis: 0.3, spec: 0.22, glow: false, floor: false, dyn: null, ext, start: 0, n: out.length / 8, at: [sumX / places.length, sumZ / places.length], model: name });
  }
  const modelsReady = Promise.all(MODELS.map(([name, places]) => putModel(name, places).then(() => name, () => null))).then(list => list.filter(Boolean));
  // the shader takes 18 lights; each frame it gets the 18 nearest the player
  const LP = new Float32Array(54), LC = new Float32Array(54);
  // Reuse the original point lights and materials in both reflection and main passes.
  let lastLightTime = 0;
  function setLights(P, time, selected) {
    const calm = reducedMotion.matches;
    const mix = calm ? 1 : 1 - Math.exp(-9 * Math.min(0.1, Math.max(0, time - lastLightTime)));
    lastLightTime = time;
    for (const cab of cabinetLights.values()) {
      cab.strength += ((selected === cab.id ? 1 : 0) - cab.strength) * mix;
      const wave = calm ? 0 : Math.sin(2 * time + cab.phase);
      cab.intensity = 1 + 0.045 * wave + cab.strength * (0.62 + 0.07 * wave);
      if (cab.material) {
        const showing = !calm && selected === cab.id;
        if (showing && !cab.image) cab.image = img(cab.alt);
        if (!showing) cab.began = null;
        else cab.began ??= time;
        if (showing && cab.image.ok && !cab.preview) {
          cab.preview = tex(512, 256, (x,w,h) => {
            x.fillStyle = '#0c0c14'; x.fillRect(0,0,w,h);
            drawFit(x,cab.image,0,0,w,h,false);
          });
        }
        cab.material.t = showing && cab.preview && (time - cab.began) % 5 > 2.5 ? cab.preview : cab.original;
      }
      cab.screen = 0.96 + wave * 0.025 + cab.strength * 0.15;
    }
    for (const l of lights) l.d = (l.p[0] - P.x) ** 2 + (l.p[2] - P.z) ** 2;
    lights.sort((a, b) => a.d - b.d); LP.fill(0); LC.fill(0);
    for (let i = 0; i < 18 && i < lights.length; i++) { LP.set(lights[i].p, i * 3); const power = lights[i].cabinet?.intensity ?? 1; for (let j = 0; j < 3; j++) LC[i * 3 + j] = lights[i].c[j] * power; }
    gl.uniform3fv(U.uLP, LP); gl.uniform3fv(U.uLC, LC);
  }
  gl.uniform1i(U.uT, 0); gl.enable(gl.DEPTH_TEST); gl.clearColor(0.06, 0.015, 0.02, 1);
  const I = ident();
  let fov = 1, asp = 1;
  function resize() {
    const d = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 1.5 : 2) * (window.__scale || 1), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); asp = w / h; fov = asp > 1 ? 1.05 : 1.3;
  }
  const drawSet = (pred, time, mirror) => {
    for (const m of mats) {
      if (!m.n || m.sprite || m.hide || !pred(m)) continue;
      // Leave the sight lines between rooms intact but skip distant prop batches.
      if (m.zone && (m.zone[0]-eyeXZ[0])**2 + (m.zone[1]-eyeXZ[1])**2 > 2500**2) continue;
      if (m.ext) { if ((m.at[0] - eyeXZ[0]) ** 2 + (m.at[1] - eyeXZ[1]) ** 2 > 2900 * 2900) continue; useBuf(m.ext); }   // a finished model: its own vertices; skipped when far away
      gl.uniformMatrix4fv(U.uM, false, m.motion && !reducedMotion.matches ? trans(...m.motion(time)) : m.dyn ? mul(trans(0, 400 + Math.sin(time * 1.6) * 8, BZ), rotY(time * 0.7)) : I);
      gl.bindTexture(gl.TEXTURE_2D, m.t); if (m.cabinet) gl.uniform3f(U.uTint, m.cabinet.screen, m.cabinet.screen, m.cabinet.screen);
      else gl.uniform3fv(U.uTint, m.tint);
      gl.uniform1f(U.uEmis, m.emis * (m.emis === 1 && !m.glow && !m.cabinet && !reducedMotion.matches ? 0.94 + 0.06 * Math.sin(time * 9 + m.start) : 1)); gl.uniform1f(U.uSpec, m.spec);
      gl.drawArrays(gl.TRIANGLES, m.start, m.n); if (m.ext) useBuf(buf);
    }
  };
  let sprites = [], beams = [], balls = [], eyeXZ = [0, 0];
  // One eye: `view`/`proj` are column-major matrices, `eye` the world-space eye, `byaw` the yaw sprites turn to face.
  function drawScene(view, proj, eye, byaw, time, mirrorFloor) {
    const flip = ident(); flip[5] = -1;
    gl.uniform3f(U.uEye, eye[0], eye[1], eye[2]); eyeXZ = [eye[0], eye[2]];
    const pass = (vp, mirror) => {
      gl.uniformMatrix4fv(U.uVP, false, vp); gl.uniform1f(U.uMirror, mirror ? 1 : 0); gl.uniform1f(U.uAlpha, 1);
      gl.disable(gl.BLEND); gl.depthMask(true); drawSet(m => !m.glow && !m.floor && !m.blend, time);
      if (sprites.length) { // other players' avatars and VR labels, always turned to face the camera
        const c = Math.cos(byaw), s = Math.sin(byaw); gl.uniform3fv(U.uTint, sprM.tint); gl.uniform1f(U.uEmis, sprM.emis); gl.uniform1f(U.uSpec, 0);
        for (const sp of sprites) { const m = ident(); m[0] = c * sp.w; m[2] = s * sp.w; m[5] = sp.h; m[8] = -s; m[10] = c; m[12] = sp.x; m[13] = sp.y || 0; m[14] = sp.z; gl.uniformMatrix4fv(U.uM, false, m); gl.bindTexture(gl.TEXTURE_2D, sp.tex); gl.drawArrays(gl.TRIANGLES, sprM.start, 6); }
      }
      if (balls.length) { // loose basketballs
        gl.bindTexture(gl.TEXTURE_2D, ballM.t); gl.uniform3fv(U.uTint, ballM.tint); gl.uniform1f(U.uEmis, 0.22); gl.uniform1f(U.uSpec, 0.25);
        for (const b of balls) { const sc = ident(); sc[0] = sc[5] = sc[10] = b.r; gl.uniformMatrix4fv(U.uM, false, mul(trans(b.x, b.y, b.z), mul(rotY(b.a || 0), mul(rotX((b.a || 0) * 1.3), sc)))); gl.drawArrays(gl.TRIANGLES, ballM.start, ballM.n); }
      }
      if (beams.length && !mirror) { // VR pointer rays: a thin strip from the controller, turned toward the eye
        gl.bindTexture(gl.TEXTURE_2D, white); gl.uniform1f(U.uEmis, 1); gl.uniform1f(U.uSpec, 0);
        for (const bm of beams) {
          const d = bm.d, e = [eye[0] - bm.o[0], eye[1] - bm.o[1], eye[2] - bm.o[2]];
          let r = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]; const rl = Math.hypot(r[0], r[1], r[2]) || 1, w = bm.w || 3;
          const m = ident(); m[0] = r[0] / rl * w; m[1] = r[1] / rl * w; m[2] = r[2] / rl * w; m[4] = d[0] * bm.len; m[5] = d[1] * bm.len; m[6] = d[2] * bm.len; m[12] = bm.o[0]; m[13] = bm.o[1]; m[14] = bm.o[2];
          gl.uniform3fv(U.uTint, bm.c || [1, 1, 1]); gl.uniformMatrix4fv(U.uM, false, m); gl.drawArrays(gl.TRIANGLES, sprM.start, 6);
        }
      }
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); drawSet(m => m.blend, time);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false); drawSet(m => m.glow, time); gl.depthMask(true);
    };
    if (mirrorFloor) { pass(mul(proj, mul(view, flip)), true); gl.clear(gl.DEPTH_BUFFER_BIT); } // the room mirrored below the floor
    gl.uniformMatrix4fv(U.uVP, false, mul(proj, view)); gl.uniform1f(U.uMirror, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(U.uAlpha, mirrorFloor ? 0.74 : 1); drawSet(m => m.floor, time); // glossy floor over it
    pass(mul(proj, view), false);
    if (holeM && mirrorFloor) { // cut the video window: only where the screen is the nearest thing
      gl.disable(gl.BLEND); gl.depthMask(false); gl.colorMask(false, false, false, true); gl.uniformMatrix4fv(U.uM, false, I); gl.bindTexture(gl.TEXTURE_2D, white); gl.uniform1f(U.uAlpha, 0);
      gl.drawArrays(gl.TRIANGLES, holeM.start, 6); gl.uniform1f(U.uAlpha, 1); gl.depthMask(true);
    }
  }
  // where the video wall is on screen right now: 4 corners in CSS pixels (TL, TR, BR, BL), or null when it is behind you
  function videoQuad() {
    if (!holeQuad || !lastVP) return null;
    const out = [];
    for (const p of holeQuad) { const m = lastVP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; if (w < 1) return null;
      out.push([((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * 0.5 + 0.5) * innerWidth, (0.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * 0.5) * innerHeight]); }
    return out;
  }
  function render(P, time, spr, rays, selected) {
    sprites = spr || []; beams = rays || [];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); resize();
    const view = mul(mul(rotX(-P.pitch), rotY(P.yaw)), trans(-P.x, -P.eye, -P.z)), proj = persp(fov, asp, 8, 8000);
    setLights(P, time, selected); gl.colorMask(true, true, true, true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (holeM) gl.colorMask(true, true, true, false); // nothing but the video window may change the canvas's transparency
    lastVP = mul(proj, view);
    drawScene(view, proj, [P.x, P.eye, P.z], P.yaw, time, true);
    gl.colorMask(true, true, true, true);
  }

  // ---------- VR (WebXR immersive-vr) ----------
  // The room is drawn in its own units; XRU of them make one metre (a 300-unit eye line is about 1.65 m).
  const XRU = 182, XREYE = 300;
  let xrFloor = true;
  const xrBase = P => xrFloor ? 0 : XREYE; // 'local' space starts at head height, 'local-floor' at the floor
  // a point / direction in the headset's reference space -> room coordinates, for a player rig standing at P
  const xrPoint = (p, P) => { const c = Math.cos(P.yaw), s = Math.sin(P.yaw), x = p.x * XRU, z = p.z * XRU; return [c * x - s * z + P.x, p.y * XRU + xrBase(P), s * x + c * z + P.z]; };
  const xrDir = (m, P) => { const c = Math.cos(P.yaw), s = Math.sin(P.yaw), x = -m[8], y = -m[9], z = -m[10], l = Math.hypot(x, y, z) || 1; return [(c * x - s * z) / l, y / l, (s * x + c * z) / l]; };
  async function xrBegin(session) {
    if (gl.makeXRCompatible) await gl.makeXRCompatible();
    await session.updateRenderState({ baseLayer: new XRWebGLLayer(session, gl), depthNear: 0.05, depthFar: 60 });
    let ref; try { ref = await session.requestReferenceSpace('local-floor'); xrFloor = true; } catch { ref = await session.requestReferenceSpace('local'); xrFloor = false; }
    return ref;
  }
  // a controller pose -> { o, d } ray in room coordinates
  const xrRay = (pose, P) => ({ o: xrPoint(pose.transform.position, P), d: xrDir(pose.transform.matrix, P) });
  // draws both eyes; returns the head in room coordinates, or null when the headset has no pose this frame
  function renderXR(frame, ref, P, time, spr, rays) {
    const pose = frame.getViewerPose(ref), layer = frame.session.renderState.baseLayer; if (!pose || !layer) return null;
    sprites = spr || []; beams = rays || [];
    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const sc = ident(); sc[0] = sc[5] = sc[10] = 1 / XRU;
    const rig = mul(sc, mul(rotY(P.yaw), trans(-P.x, -xrBase(P), -P.z)));
    const hp = xrPoint(pose.transform.position, P), hd = xrDir(pose.transform.matrix, P), head = { x: hp[0], y: hp[1], z: hp[2], yaw: Math.atan2(hd[0], -hd[2]), dir: hd };
    setLights({ x: head.x, z: head.z }, time, null);
    for (const v of pose.views) {
      const vp = layer.getViewport(v); if (!vp || !vp.width) continue;
      gl.viewport(vp.x, vp.y, vp.width, vp.height);
      drawScene(mul(v.transform.inverse.matrix, rig), v.projectionMatrix, xrPoint(v.transform.position, P), head.yaw, time, false);
    }
    return head;
  }
  function pickRay(o, d) {
    let best = null, bt = 1e9;
    for (const s of Object.values(stations)) for (const hit of s.parts || (s.returnBox ? [s, s.returnBox] : [s])) {
      if (['studio','steps','encore','laser'].includes(s.room2)) {
        const r=PLAN.rooms[s.room2];if(o[0]<r.x0||o[0]>r.x1||o[2]<r.z0||o[2]>r.z1)continue;
      }
      if (hit.tap && !hit.inside(o[0],o[2])) continue;
      let t0 = 0, t1 = 1e9;
      for (let i = 0; i < 3; i++) { const inv = 1 / (d[i] || 1e-9); let a = (hit.min[i] - o[i]) * inv, b = (hit.max[i] - o[i]) * inv; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
      if (t0 <= t1 && t0 < bt) { bt = t0; best = hit.tap ? hit : s; }
    }
    return best ? { s: best, t: bt } : null;
  }
  // which station is under a screen point?
  function pick(px, py, P) {
    const t = Math.tan(fov / 2), cx = (px / innerWidth * 2 - 1) * t * asp, cy = (1 - py / innerHeight * 2) * t;
    const cp = Math.cos(P.pitch), sp = Math.sin(P.pitch);
    const vy = cy * cp + sp, vz = -cp + cy * sp, cs = Math.cos(P.yaw), sn = Math.sin(P.yaw);
    const d = [cx * cs - vz * sn, vy, cx * sn + vz * cs], o = [P.x, P.eye, P.z];
    const h = pickRay(o, d); return h ? h.s : null;
  }
  const hfov = () => 2 * Math.atan(Math.tan(fov / 2) * asp);
  resize();
  const hideFb = (name, hide) => { for (const m of mats) if (m.fb === name && !m.gone) m.hide = !!hide; };
  return { modelsReady, videoQuad, stations, setBalls: list => { balls = list || []; }, hideFb, render, pick, pickRay, xrBegin, xrRay, renderXR, hfov, vfov: () => fov, tex, freeTex: t => gl.deleteTexture(t), setScores: rows => { scoreRows = Array.isArray(rows) ? rows.slice(0, 4) : []; if (scoreWall && scoreWall.t && scoreWall.t.redraw) scoreWall.t.redraw(); } };
}
