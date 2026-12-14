// SPDX-License-Identifier: MIT
// A course is generated only when the player visits that hole. The map and
// tabletop view remain available without WebGL.
import * as T from '../../vendor/three/three.module.min.js';
import { hash, random, dist, move, mix, clamp, frameAt, shot, bearing, norm } from './engine.js';
import { biome, surface, forest } from './landscape.js';
const pi = Math.PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  up = V(0, 1, 0);
const smooth = (t) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};
const colors = {
  park: ['#427849', '#7fbe52', '#254936', '#417939', '#76a438', '#408bbd'],
  autumn: ['#5c8448', '#90bc58', '#824026', '#e2752a', '#deaf38', '#6493bf'],
  desert: ['#c09861', '#89b952', '#405d41', '#607848', '#99a349', '#388ac1'],
  dunes: ['#b0a264', '#8abb56', '#37684b', '#466847', '#8c9939', '#4a9ac2'],
  palms: ['#548849', '#80c556', '#15604b', '#359037', '#9abc3c', '#329cd5'],
  pines: ['#487449', '#76ae4f', '#144134', '#2e6a45', '#4d8439', '#5489b8'],
  mountain: ['#477d59', '#84b550', '#1f4c43', '#367054', '#769849', '#407fb4'],
};
function release(root) {
  const trash = new Set();
  root.traverse((o) => {
    if (o.geometry) trash.add(o.geometry);
    if (o.material) {
      trash.add(o.material);
      if (o.material.map) trash.add(o.material.map);
    }
    if (o.isInstancedMesh) trash.add(o);
  });
  trash.forEach((item) => item.dispose());
  root.clear();
}
// Paint at a fixed budget once per hole. UVs and the lie tests use identical coordinates.
function turf(h, cx, cy, span, palette) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 2048;
  const c = cv.getContext('2d'),
    scale = 2048 / span,
    rng = random(hash(h.id + 'grass' + h.i));
  c.fillStyle = palette[0];
  c.fillRect(0, 0, 2048, 2048);
  // Subtle changes in turf color help read the shape of open ground.
  for (let j = 0; j < 355; j++) {
    const x = rng() * 2048,
      y = rng() * 2048,
      r = 25 + rng() * 138;
    const tint = c.createRadialGradient(x, y, 0, x, y, r);
    tint.addColorStop(0, j % 3 ? '#d5db7316' : '#06372922');
    tint.addColorStop(1, '#56713400');
    c.fillStyle = tint;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.setTransform(scale, 0, 0, -scale, 1024 - cx * scale, 1024 + cy * scale);
  const poly = (pts) => {
    c.beginPath();
    for (const pt of pts) c.lineTo(...pt);
    c.closePath();
  };
  const fill = (color) => {
    c.fillStyle = color;
    c.fill();
  };
  const edge = (color, w) => {
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke();
  };
  const disk = (p, r) => {
    c.beginPath();
    c.arc(p[0], p[1], r, 0, 2 * pi);
  };
  const mow = (base, dir, step) => {
    fill(base);
    c.save();
    c.clip();
    c.translate(cx, cy);
    c.rotate(dir);
    c.fillStyle = '#ebffbe2d';
    for (let j = -span; j < span; j += 2 * step) c.fillRect(j, -span, step, span * 2);
    c.restore();
  };
  const a = bearing(h.tee, h.pin);
  c.lineJoin = c.lineCap = 'round';
  if (h.fallback) {
    c.beginPath();
    for (const p of h.line) c.lineTo(...p);
    edge('#518646', 42);
    edge(palette[1], 37);
  }
  for (const p of h.ground.fairway) {
    poly(p);
    edge('#385f3366', 6);
    edge('#669d4a', 3);
    mow(palette[1], a + 0.49, 8);
  }
  for (const p of h.ground.green) {
    poly(p);
    edge('#4b8942', 4);
    edge('#94c957', 2);
    mow('#a8d65e', a - 0.54, 4);
  }
  for (const p of h.ground.bunker) {
    poly(p);
    edge('#30492d', 2.5);
    edge('#c9a05e', 1.65);
    fill('#f5d994');
    c.save();
    c.clip();
    c.translate(0.9, 0.85);
    poly(p);
    fill('#ffe6ae');
    c.restore();
  }
  for (const p of h.ground.water) {
    poly(p);
    edge('#305839', 4);
    edge('#b4d99a', 2);
    edge('#74cccb', 1);
    fill('#22849b');
    c.save();
    c.clip();
    c.resetTransform();
    for (let j = 0; j < 4400; j++) {
      c.fillStyle = j % 2 ? '#81e6ed88' : '#18628d99';
      c.fillRect(rng() * 2048, rng() * 2048, 4 + rng() * 20, 1.7);
    }
    c.restore();
  }
  disk(h.pin, 8);
  mow('#a9d763', a - 0.54, 4);
  c.save();
  c.translate(...h.tee);
  c.rotate(bearing(h.tee, h.line[1]));
  c.beginPath();
  c.roundRect(-4, -4.8, 10, 9.6, 1);
  edge('#497933', 1.1);
  fill('#7cb149');
  c.fillStyle = '#d9eb8d2b';
  for (let i = -4; i < 6; i += 2) c.fillRect(i, -4.7, 1, 9.4);
  c.restore();
  c.resetTransform();
  for (let j = 0; j < 100000; j++) {
    c.fillStyle = j % 2 ? '#ffffcc1a' : '#062d2919';
    c.fillRect(rng() * 2048, rng() * 2048, 1 + rng() * 3, 1 + rng() * 1.5);
  }
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function stamp(shapes, group) {
  for (const [key, list] of Object.entries(shapes)) {
    if (!list.length) continue;
    const geo =
      key === 'stem'
        ? new T.CylinderGeometry(0.55, 1, 1, 6)
        : key === 'pine'
          ? new T.ConeGeometry(1, 1, 8)
          : key === 'shade'
            ? new T.CircleGeometry(1, 13).rotateX(-pi / 2)
            : new T.IcosahedronGeometry(1, key === 'cloud' ? 1 : 0);
    const mat =
      key === 'shade'
        ? new T.MeshBasicMaterial({ transparent: true, opacity: 0.26, depthWrite: false })
        : key === 'cloud'
          ? new T.MeshBasicMaterial({ fog: false })
          : new T.MeshStandardMaterial({ flatShading: true, roughness: 1 });
    const batch = new T.InstancedMesh(geo, mat, list.length);
    const d = new T.Object3D();
    list.forEach(([p, x, y, z, tint, yaw = 0, roll = 0], i) => {
      d.position.copy(p);
      d.scale.set(x, y, z);
      d.rotation.set(0, yaw, roll);
      d.updateMatrix();
      batch.setMatrixAt(i, d.matrix);
      batch.setColorAt(i, new T.Color(tint));
    });
    batch.frustumCulled = false;
    group.add(batch);
    if (key !== 'cloud' && key !== 'shade') {
      batch.userData.placement = batch.instanceMatrix.array.slice();
    }
  }
}
function foliage(h, position, group, palette, style) {
  const items = { stem: [], shade: [], pine: [], oak: [], cloud: [] };
  const rng = random(hash(h.id + '-' + h.i));
  const bushes = forest(h);
  for (const { p, height: H, r, kind, shade } of bushes) {
    const point = position(p),
      { x, y, z } = point;
    const at = (a, b, d) => V(x + a, y + b, z + d);
    const green = palette[shade < 0.22 ? 2 : shade < 0.7 ? 3 : 4];
    items.stem.push([at(0, H * 0.36, 0), 0.16 + r * 0.048, H * 0.8, 0.16 + r * 0.048, '#63432c']);
    items.shade.push([at(-r * 0.32, 0.08, r * 0.4), r * 1.3, 1, r, '#11291d']);
    if (kind === 'pine') {
      for (let j = 0; j < 3; j++)
        items.pine.push([
          at(0, H * (0.46 + j * 0.174), 0),
          r * (1 - 0.23 * j),
          H * 0.49,
          r * (1 - 0.23 * j),
          j === 0 ? '#184335' : j === 1 ? '#236044' : '#3b8051',
          shade * pi,
        ]);
    } else if (kind === 'palm') {
      for (let j = 0; j < 8; j++)
        items.oak.push([
          at(r * 0.63 * Math.cos(j * 0.785), H * 0.8, r * 0.63 * Math.sin(j * 0.785)),
          r * 0.86,
          0.49,
          r * 0.31,
          j % 2 ? green : '#539943',
          -j * 0.785,
          -0.29,
        ]);
    } else {
      const size = Math.min(H * 0.34, r * 1.28);
      items.oak.push([at(0, H * 0.61, 0), r * 1.15, size * 1.28, r * 1.12, palette[2], rng() * pi]);
      for (let j = 0; j < 4; j++) {
        const a = j * 1.56 + shade;
        items.oak.push([
          at(Math.cos(a) * r * 0.51, H * 0.74 + rng() * size * 0.49, Math.sin(a) * r * 0.53),
          r * 0.83,
          size * 0.87,
          r * 0.82,
          j === 0 ? palette[4] : green,
          rng() * pi,
        ]);
      }
    }
  }
  for (let i = 0; i < 16; i++) {
    const t = i * 2.38,
      origin = position(h.tee);
    const alt = 90 + rng() * 120;
    for (let j = 0; j < 8; j++)
      items.cloud.push([
        V(
          origin.x + Math.cos(t) * 840 + (j - 4) * 27,
          alt + rng() * 21,
          origin.z + Math.sin(t) * 840 + rng() * 50,
        ),
        40 + rng() * 45,
        14 + rng() * 22,
        58,
        j === 0 ? '#ffeed6' : '#fff9e7',
      ]);
  }
  stamp(items, group);
}
function mesh(group, geo, color, lit = true) {
  const o = new T.Mesh(
    geo,
    lit ? new T.MeshStandardMaterial({ color, flatShading: true }) : new T.MeshBasicMaterial({ color }),
  );
  group.add(o);
  return o;
}
function makeGolfer(root) {
  const g = new T.Group();
  root.add(g);
  const part = (col, p, w, ht, d, box = false) => {
    const m = mesh(g, box ? new T.BoxGeometry(1, 1, 1) : new T.SphereGeometry(1, 12, 9), col);
    m.scale.set(w, ht, d);
    m.position.set(...p);
    return m;
  };
  const bone = (col, r) => {
    const m = mesh(g, new T.CylinderGeometry(r, r * 0.93, 1, 9), col);
    if (col === red) sleeves.push(m);
    return (a, b) => {
      m.position.copy(a).lerp(b, 0.5);
      m.scale.y = a.distanceTo(b);
      m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
    };
  };
  const blue = '#173556',
    skin = '#bd754b',
    red = '#eb3628',
    white = '#fff5df';
  const legs = [],
    arms = [],
    sleeves = [];
  for (let side of [-1, 1]) {
    legs.push([bone(blue, 0.106), bone('#214363', 0.085)]);
    arms.push([bone(red, 0.091), bone(skin, 0.063)]);
    const shoe = part(white, [-0.83, 0.075, side * 0.32], 0.201, 0.081, 0.109);
    shoe.rotation.z = -0.07;
    part('#102838', [-0.83, 0.028, side * 0.32], 0.19, 0.022, 0.1, true);
  }
  const pelvis = part(blue, [-0.89, 0.966, 0], 0.2, 0.166, 0.236);
  const belt = part('#fcf1d6', [-0.89, 1.026, 0], 0.195, 0.049, 0.225);
  const shirt = part(red, [-0.78, 1.266, 0], 0.214, 0.352, 0.308);
  const head = part(skin, [-0.6, 1.73, 0], 0.158, 0.202, 0.166);
  const cap = part('#f32e1c', [-0.6, 1.846, 0], 0.187, 0.126, 0.194);
  const visor = part(white, [-0.48, 1.811, 0], 0.21, 0.023, 0.188);
  const hair = part('#391e1c', [-0.69, 1.756, 0], 0.124, 0.138, 0.166);
  const grip = part(white, [0, 0, 0], 0.084, 0.091, 0.074);
  const shaft = bone('#cedfea', 0.014),
    handle = bone('#192936', 0.026);
  const headClub = part('#1d2735', [0, 0, 0], 0.095, 0.057, 0.064);
  const shadow = mesh(g, new T.CircleGeometry(1, 22).rotateX(-pi / 2), '#152d20', false);
  shadow.scale.set(0.52, 1, 0.32);
  shadow.material.transparent = true;
  shadow.material.opacity = 0.36;
  shadow.position.set(-1, 0.024, 0.16);
  const colors = ['#ed3920', '#00bcc1', '#fdbf2c', '#a873ff'];
  function pose(t, putt, seat) {
    for (const garment of [cap, shirt, ...sleeves]) garment.material.color.set(colors[seat] || red);
    const back =
      t < 0.43 ? smooth(t / 0.43) : t < 0.68 ? 1 - smooth((t - 0.43) / 0.25) : -smooth((t - 0.68) / 0.32);
    const a = back * (putt ? 0.23 : 2.25),
      turn = back * (putt ? 0.13 : 1.14);
    const shift = back * (putt ? 0.018 : 0.12);
    const hub = V(-0.69, 1.515, shift);
    shirt.rotation.set(turn * 0.18, turn, -0.33);
    shirt.position.z = shift * 0.55;
    pelvis.position.z = belt.position.z = shift * 0.35;
    for (const o of [head, cap, visor, hair]) o.position.z = shift * 0.51;
    const hand = V(-0.327, hub.y - 0.657 * Math.cos(a), shift + 0.657 * Math.sin(a));
    grip.position.copy(hand);
    const arc = a + back * (putt ? 0.02 : 1.06);
    const end = V(0, hand.y - 0.797 * Math.cos(arc), hand.z + 0.797 * Math.sin(arc));
    headClub.position.copy(end);
    shaft(hand, end);
    handle(hand, hand.clone().lerp(end, 0.2));
    for (let i = 0; i < 2; i++) {
      const side = 2 * i - 1;
      const shoulder = hub
        .clone()
        .add(V(side * Math.sin(turn) * 0.22, side * 0.075 * back, side * 0.22 * Math.cos(turn)));
      const elbow = shoulder
        .clone()
        .lerp(hand, 0.48)
        .add(V(-0.053, -0.044, side * 0.073));
      arms[i][0](shoulder, elbow);
      arms[i][1](elbow, hand);
      const hip = V(-0.9, 0.951, side * 0.12 + shift * 0.35),
        knee = V(-0.81, 0.54, side * 0.227 + shift * 0.52);
      legs[i][0](hip, knee);
      legs[i][1](knee, V(-0.9, 0.09, side * 0.32));
    }
  }
  return { g, pose };
}

export class TourView {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    this.camera = new T.PerspectiveCamera(46, 1, 0.04, 1800);
    this.scene = new T.Scene();
    this.scene.fog = new T.FogExp2('#ffefd4', 0.00295);
    this.scene.add(new T.HemisphereLight('#fffbee', '#9ac5ca', 1.68));
    const sun = new T.DirectionalLight('#ffedca', 2.03);
    sun.position.set(70, 95, -55);
    this.scene.add(sun);
    this.root = new T.Group();
    this.scene.add(this.root);
    this.actor = makeGolfer(this.scene);
    this.line = new T.Line(
      new T.BufferGeometry(),
      new T.LineBasicMaterial({ color: '#ffffd4', transparent: true, opacity: 0.93, depthTest: false }),
    );
    this.line.frustumCulled = false;
    this.line.renderOrder = 5;
    this.scene.add(this.line);
    this.ray = new T.Raycaster();
  }
  build(h) {
    this.h = h;
    release(this.root);
    const elev = surface(h),
      style = biome(h),
      palette = colors[style];
    this.canvas.style.background = 'linear-gradient(' + palette[5] + ',#91d9f2 25%,#ffefcd 49%,#a9bb8a 80%)';
    const origin = h.tee;

    const xs = h.line.map((p) => p[0]),
      ys = h.line.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2,
      cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const span = Math.max(
      395,
      Math.max(...xs) - Math.min(...xs) + 390,
      Math.max(...ys) - Math.min(...ys) + 390,
    );
    const geo = new T.PlaneGeometry(span, span, 176, 176).rotateX(-pi / 2);
    const pts = geo.attributes.position;
    for (let i = 0; i < pts.count; i++) {
      const a = cx + pts.getX(i),
        b = cy - pts.getZ(i);
      const flat = smooth((dist([a, b], origin) - 6) / 4);
      pts.setXYZ(i, a - origin[0], elev([a, b]) * flat, origin[1] - b);
    }
    geo.computeVertexNormals();
    // Match the ball, golfer and markings to the same triangles used for rendering.
    this.xyz = (p, high = 0) => {
      const u = clamp(((p[0] - cx) / span + 0.5) * 176, 0, 176),
        v = clamp((0.5 - (p[1] - cy) / span) * 176, 0, 176);
      const i = Math.min(175, Math.floor(u)),
        j = Math.min(175, Math.floor(v)),
        a = u - i,
        b = v - j,
        o = i + j * 177;
      const ground =
        a + b < 1
          ? pts.getY(o) * (1 - a - b) + pts.getY(o + 1) * a + pts.getY(o + 177) * b
          : pts.getY(o + 178) * (a + b - 1) + pts.getY(o + 1) * (1 - b) + pts.getY(o + 177) * (1 - a);
      return V(p[0] - origin[0], ground + high, origin[1] - p[1]);
    };
    const ground = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ map: turf(h, cx, cy, span, palette), side: T.DoubleSide, roughness: 1 }),
    );
    this.ground = ground;
    this.root.add(ground);
    // Smooth bends for the scouting camera. Keep the playing line unchanged.
    const route = h.line.filter((p, i) => i === 0 || dist(h.line[i - 1], p) > 0.01).map((p) => this.xyz(p));
    this.scoutLine = new T.CatmullRomCurve3(route);
    // Low wooded ridges beyond the playable area.
    const rnd = random(hash(h.id + style));
    for (let j = 0; j < 2; j++) {
      const wall = [],
        r = span * 0.72 + 150 + j * 132,
        side = style === 'mountain' ? 115 : 29;
      const rim = [];
      for (let i = 0; i < 120; i++) {
        const a = (i * 2 * pi) / 120;
        rim.push([
          cx - origin[0] + r * Math.cos(a),
          elev([cx, cy]) +
            13 +
            j * 16 +
            side * (0.34 + 0.3 * Math.sin(5 * a) + 0.16 * Math.cos(a * 12) + rnd() * 0.23),
          origin[1] - cy + r * Math.sin(a),
        ]);
      }
      for (let i = 0; i < 120; i++) {
        const a = rim[i],
          b = rim[(i + 1) % 120],
          c = [a[0], -300, a[2]],
          d = [b[0], -300, b[2]];
        wall.push(...a, ...b, ...c, ...b, ...d, ...c);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(wall, 3));
      const ridge = mesh(this.root, geo, j ? '#6598a0' : '#486d62', false);
      ridge.material.side = T.DoubleSide;
      ridge.material.fog = false;
    }
    foliage(h, this.xyz, this.root, palette, style);
    const flag = this.xyz(h.pin);
    const stick = mesh(this.root, new T.CylinderGeometry(0.036, 0.034, 2.6, 8), '#ffffff', false);
    stick.position.copy(flag).y += 1.3;
    const cloth = mesh(this.root, new T.BoxGeometry(0.84, 0.5, 0.035), '#fc2428', false);
    cloth.position.copy(flag).add(V(0.42 * Math.cos(h.wind.angle), 2.35, -0.42 * Math.sin(h.wind.angle)));
    cloth.rotation.y = h.wind.angle;
    const cup = mesh(this.root, new T.CylinderGeometry(0.16, 0.16, 0.045, 18), '#192927', false);
    cup.position.copy(flag).y += 0.021;
    for (const side of [-1, 1]) {
      const o = mesh(this.root, new T.SphereGeometry(0.125, 9, 6), side < 0 ? '#e4422a' : '#eff6ed');
      o.position.copy(this.xyz(move(h.tee, side * 2.4, bearing(h.tee, h.line[1]) + pi / 2), 0.09));
    }
  }
  layout(h, s, angle) {
    if (this.h !== h) this.build(h);
    const { clientWidth: w, clientHeight: ht } = this.canvas;
    const dpi = Math.min(window.devicePixelRatio || 1, 1.45, Math.sqrt(1760000 / (w * ht || 1)));
    this.renderer.setSize(Math.max(1, Math.floor(w * dpi)), Math.max(1, Math.floor(ht * dpi)), false);
    this.camera.aspect = w / Math.max(1, ht);
    this.camera.fov = w < ht ? 55 : 44;
    this.camera.updateProjectionMatrix();
    this.heading = angle;
    this.actor.g.position.copy(this.xyz(s.ball, 0.028));
    this.actor.g.rotation.y = angle - pi / 2;
    if (this.ball !== s.ball || this.woodland !== h) {
      this.woodland = h;
      const base = this.xyz(s.ball);
      for (const batch of this.root.children) {
        const data = batch.userData.placement;
        if (!data) continue;
        const live = batch.instanceMatrix.array;
        for (let n = 0; n < data.length; n += 16) {
          const near = Math.hypot(data[n + 12] - base.x, data[n + 14] - base.z) < 10;
          live[n + 13] = near ? -300 : data[n + 13];
        }
        batch.instanceMatrix.needsUpdate = true;
      }
    }
    this.ball = s.ball;
  }
  aim(x, y) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(
      { x: ((x - r.left) / r.width) * 2 - 1, y: 1 - (2 * (y - r.top)) / r.height },
      this.camera,
    );
    const hit = this.ray.intersectObject(this.ground)[0];
    if (!hit) return { yards: 0 };
    const p = [hit.point.x + this.h.tee[0], this.h.tee[1] - hit.point.z];
    return { angle: bearing(this.ball, p), yards: dist(this.ball, p) };
  }
  scout(ctx, h, progress) {
    const cam = this.camera,
      path = this.scoutLine;
    const W = ctx.canvas.width,
      H = ctx.canvas.height;
    const p = smooth(progress);
    const wide = cam.aspect > 1.35;
    const back = clamp(h.length * 0.14, 27, wide ? 72 : 55);
    const here = path.getPointAt(p),
      next = path.getPointAt(Math.min(1, p + 0.1)),
      prev = path.getPointAt(Math.max(0, p - 0.09));
    const forward = next.sub(prev);
    forward.y = 0;
    forward.normalize();
    const side = V(-forward.z, 0, forward.x);
    const eye = here
      .clone()
      .addScaledVector(forward, -back)
      .addScaledVector(side, back * (0.18 - 0.47 * p));
    eye.y += back * (0.75 + 0.75 * Math.sin(pi * p)) + 10;
    const target = here.clone().addScaledVector(forward, back * 0.54 * (1 - p));
    const below = this.xyz([eye.x + h.tee[0], h.tee[1] - eye.z]);
    eye.y = Math.max(eye.y, below.y + 20);
    cam.position.copy(eye);
    cam.lookAt(target);
    cam.updateMatrixWorld();
    this.actor.g.visible = false;
    this.line.visible = false;
    this.renderer.render(this.scene, cam);
    ctx.clearRect(0, 0, W, H);
    const pin = this.xyz(h.pin, 2.8).project(cam);
    if (pin.z > -1 && pin.z < 1) {
      const x = (1 + pin.x) * W * 0.5,
        y = (1 - pin.y) * H * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 27);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
      ctx.lineTo(x + 19, y - 21);
      ctx.lineTo(x, y - 15);
      ctx.fillStyle = '#f42b2a';
      ctx.fill();
    }
  }
  render(ctx, h, s, k, angle, flight, phase, style, reduce, goal) {
    const cv = ctx.canvas,
      W = cv.width,
      H = cv.height,
      shotData = flight?.shot;
    const forward = V(Math.cos(angle), 0, -Math.sin(angle)),
      side = V(Math.sin(angle), 0, Math.cos(angle));
    const origin = this.xyz(s.ball),
      d = dist(s.ball, h.pin);
    const putt = k === 8,
      advance = putt ? 3.85 : 6.3;
    const eye = origin.clone().addScaledVector(forward, -advance).addScaledVector(side, 0.58);
    eye.y += putt ? 2.48 : 2.51;
    const center = origin.clone().addScaledVector(forward, putt ? 5 : 14);
    center.y += putt
      ? -0.01
      : 0.61 + clamp((this.xyz(move(s.ball, 35, angle)).y - origin.y) * 0.34, -1.3, 1.2);
    const pt = flight ? frameAt(shotData, flight.t) : { p: s.ball, z: 0 };
    // Keep the flight parabola independent of bumps on the ground.
    const position = (p, t, r) => {
      const v = this.xyz(p.p, 0.067);
      if (!r) return v;
      if (t < 0.76 && !r.putt) {
        const u = t / 0.76;
        v.y = Math.max(v.y, origin.y * (1 - u) + this.xyz(r.land).y * u + p.z + 0.067);
      } else v.y += p.z;
      return v;
    };
    const ballPos = position(pt, flight?.t, shotData);
    if (flight && !reduce) {
      const t = flight.t,
        amt = smooth((t - 0.09) / 0.4);
      const back = clamp(shotData.travel * 0.128, putt ? 2.9 : 6, 27);
      const airborne = ballPos
        .clone()
        .addScaledVector(forward, -back)
        .addScaledVector(side, putt ? 0.5 : back * 0.19);
      airborne.y += putt ? 2.75 : back * 0.48 + 4;
      const chase = ballPos.clone().addScaledVector(forward, Math.min(5, 0.15 * back));
      eye.lerp(airborne, amt);
      center.lerp(chase, amt);
    }
    const underEye = this.xyz([eye.x + h.tee[0], h.tee[1] - eye.z]);
    eye.y = Math.max(eye.y, underEye.y + 1.12);
    this.camera.position.copy(eye);
    this.camera.lookAt(center);
    this.camera.updateMatrixWorld();
    this.actor.g.visible = !flight || flight.t < 0.28 || reduce;
    this.actor.pose(phase, putt, h.seat);
    const trail = [];
    if (flight)
      for (let j = 0; j <= 24; j++) {
        const time = clamp(flight.t - 0.19 + (j * 0.19) / 24, 0, 1);
        const p = frameAt(shotData, time);
        trail.push(position(p, time, shotData));
      }
    this.line.visible = !!flight;
    if (flight) {
      this.line.geometry.setFromPoints(trail);
      this.line.geometry.attributes.position.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera);
    ctx.clearRect(0, 0, W, H);
    const screen = (p) => {
      const q = p.clone().project(this.camera);
      return [W * 0.5 * (1 + q.x), H * 0.5 * (1 - q.y), q.z > -1 && q.z < 1];
    };
    const [bx, by, bv] = screen(ballPos);
    const circle = (x, y, r, col) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * pi);
      ctx.fillStyle = col;
      ctx.fill();
    };
    if (bv) {
      const [x, y] = screen(this.xyz(pt.p, 0.014));
      ctx.fillStyle = '#0e292479';
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 2, 0, 0, 2 * pi);
      ctx.fill();
      const size = flight ? 4 : clamp(H * 0.008, 3, 6);
      circle(bx, by, size + 1.1, '#16283e');
      circle(bx, by, size, '#fcffff');
    }
    if (flight) return;
    const [px, py, pv] = screen(this.xyz(h.pin, 2.7));
    const inView = pv && px > 14 && px < W - 16 && py > 0 && py < H;
    if (inView && d > 14) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - 23);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.lineTo(px + 17, py - 18);
      ctx.lineTo(px, py - 12);
      ctx.fillStyle = '#f42b2a';
      ctx.fill();
    } else if (!inView && d > 14) {
      const l = norm(bearing(s.ball, h.pin) - angle) > 0;
      ctx.fillStyle = '#133c39';
      ctx.font = '12px Bungee';
      ctx.textAlign = l ? 'left' : 'right';
      ctx.fillText(l ? '◀ PIN' : 'PIN ▶', l ? 6 : W - 6, H * 0.46);
    }
    const path = shot(h, s, k, angle, goal, 0, style);
    if (putt || d < 24) {
      ctx.lineWidth = 0.65;
      ctx.strokeStyle = '#13441f66';
      for (let i = -9; i <= 9; i++) {
        for (const horizontal of [false, true]) {
          ctx.beginPath();
          let started = false;
          for (let j = -9; j <= 9; j++) {
            const [x, y, v] = screen(
              this.xyz([h.pin[0] + (horizontal ? i : j), h.pin[1] + (horizontal ? j : i)], 0.01),
            );
            if (v) {
              if (started) ctx.lineTo(x, y);
              else ctx.moveTo(x, y);
              started = true;
            }
          }
          ctx.stroke();
        }
      }
    }
    // Project a preview of the shot including wind and roll.
    for (let i = 1; i <= 33; i++) {
      const f = frameAt(path, i / 33),
        [x, y, v] = screen(position(f, i / 33, path));
      if (v) {
        circle(x, y, 2, '#163b3e88');
        circle(x, y, 1.21, path.drop ? '#ff824f' : '#fffac8');
      }
    }
    const [tx, ty, tv] = screen(this.xyz(path.end, 0.09));
    if (tv) {
      ctx.strokeStyle = path.drop ? '#ff6539' : '#ffde44';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 9, 4, 0, 0, 2 * pi);
      ctx.stroke();
    }
  }
  dispose() {
    release(this.scene);
    this.renderer.dispose();
  }
}
