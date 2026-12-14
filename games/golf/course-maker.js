// The editor and the game both use local yards with north pointing up.
// Each designed hole gets its own strip of land in a shared course file.
import { clamp, dist, move, bearing, readCourse } from './engine.js';

export const emptyHole = () => ({ par: 4, marks: [] });
export const newDraft = () => ({ name: '', holes: [emptyHole()] });
export function validDraft(v) {
  return (
    v &&
    typeof v.name === 'string' &&
    v.name.length <= 60 &&
    Array.isArray(v.holes) &&
    v.holes.length >= 1 &&
    v.holes.length <= 18 &&
    v.holes.every(
      (h) =>
        h &&
        [3, 4, 5].includes(h.par) &&
        Array.isArray(h.marks) &&
        h.marks.length <= 40 &&
        h.marks.every(
          (m) =>
            m &&
            ['route', 'bunker', 'water'].includes(m.kind) &&
            Array.isArray(m.xy) &&
            m.xy.length === 2 &&
            m.xy.every((x, i) => Number.isFinite(x) && x >= 0 && x <= [360, 600][i]),
        ),
    )
  );
}
const route = (h) => h.marks.filter((m) => m.kind === 'route').map((m) => m.xy);
const yards = (line) => line.slice(1).reduce((n, p, i) => n + dist(p, line[i]), 0);
const oval = (p, rx, ry) =>
  Array.from({ length: 14 }, (_, i) => {
    const a = (i * Math.PI) / 7;
    return [p[0] + rx * Math.cos(a), p[1] + ry * Math.sin(a)];
  });
function shapes(h, offset = 0) {
  const shift = ([x, y]) => [x + offset, y];
  const line = route(h).map(shift);
  const ground = { water: [], bunker: [], fairway: [], green: [] };
  for (const m of h.marks) {
    if (m.kind === 'water') ground.water.push(oval(shift(m.xy), 32, 24));
    if (m.kind === 'bunker') ground.bunker.push(oval(shift(m.xy), 14, 10));
  }
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i],
      t = bearing(a, b) + Math.PI / 2;
    ground.fairway.push([move(a, 18, t), move(b, 18, t), move(b, -18, t), move(a, -18, t)], oval(b, 18, 18));
  }
  if (line.length >= 2) ground.green.push(oval(line.at(-1), 15, 14));
  return { ground, line };
}
function problem(h) {
  const line = route(h);
  if (line.length === 0) return 'Tap the grid to place your tee.';
  if (line.length === 1) return 'Tap again to place the pin.';
  if (dist(line[0], line.at(-1)) < 10) return 'Move the pin at least 10 yards from the tee.';
  if (yards(line) > 1600) return 'Keep the route within 1,600 yards.';
  return '';
}
export function exportDraft(draft) {
  if (!validDraft(draft)) throw Error('Invalid course draft.');
  const raw = {
    version: 1,
    name: draft.name.trim() || 'My course',
    place: 'Course designer',
    architect: 'Community',
    holes: [],
    fairway: [],
    green: [],
    water: [],
    bunker: [],
  };
  draft.holes.forEach((h, i) => {
    if (problem(h)) throw Error('Hole ' + (i + 1) + ' · ' + problem(h));
    const { ground, line } = shapes(h, (i % 6) * 700);
    const shift = ([x, y]) => [Math.round(x), Math.round(y) + Math.floor(i / 6) * 900];
    for (const layer in ground) raw[layer].push(...ground[layer].map((p) => p.map(shift)));
    raw.holes.push({ par: h.par, line: line.map(shift) });
  });
  readCourse(raw);
  return raw;
}

export function mountDesigner({ screen, storage, practice, notify, home }) {
  const $ = (id) => document.getElementById(id);
  const cv = $('draftMap'),
    ctx = cv.getContext('2d');
  const cached = storage('draft');
  let draft = validDraft(cached) ? cached : newDraft(),
    index = 0,
    tool = 'route';
  const current = () => draft.holes[index];
  const save = () => storage('draft', draft);
  function draw() {
    const h = current(),
      { ground, line } = shapes(h);
    ctx.setTransform(2, 0, 0, -2, 0, 1200);
    ctx.fillStyle = '#175f44';
    ctx.fillRect(0, 0, 360, 600);
    ctx.strokeStyle = '#ffffff29';
    ctx.lineWidth = 0.7;
    for (let x = 0; x <= 360; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 600);
      ctx.stroke();
    }
    for (let y = 0; y <= 600; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(360, y);
      ctx.stroke();
    }
    for (const [kind, color] of [
      ['fairway', '#81bf50'],
      ['bunker', '#ffdb86'],
      ['water', '#2fa8eb'],
      ['green', '#c0ed69'],
    ]) {
      ctx.fillStyle = color;
      for (const shape of ground[kind]) {
        ctx.beginPath();
        for (const point of shape) ctx.lineTo(...point);
        ctx.fill();
      }
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f7ffcf';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    for (const p of line) ctx.lineTo(...p);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const [i, [x, y]] of line.entries()) {
      ctx.beginPath();
      ctx.arc(x, y, i === 0 ? 6 : 4, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
    }
    if (line.length >= 2) {
      const [x, y] = line.at(-1);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 28);
      ctx.stroke();
      ctx.fillStyle = '#ff3e33';
      ctx.fillRect(x, y + 15, 18, 13);
    }
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.textAlign = 'center';
    ctx.font = '15px Bungee, sans-serif';
    ctx.fillStyle = '#e5ffd2';
    if (!line.length) ctx.fillText('Tap to place a tee', 180, 300);
    $('draftHelp').textContent =
      problem(h) ||
      (tool === 'route'
        ? 'Each new tap moves the pin and keeps the previous point as a bend.'
        : 'Tap to add ' + (tool === 'water' ? 'a pond.' : 'a bunker.'));
    $('draftYards').textContent = Math.round(yards(line)) + ' yd · 50 yd grid';
    $('draftUndo').disabled = !h.marks.length;
    $('draftNew').disabled = !!problem(h) || draft.holes.length >= 18;
    $('draftDrop').disabled = draft.holes.length === 1 && !h.marks.length;
    for (const btn of document.querySelectorAll('[data-brush]'))
      btn.setAttribute('aria-pressed', btn.dataset.brush === tool);
    const invalid = draft.holes.some((v) => problem(v));
    $('draftTest').disabled = invalid;
    $('draftExport').disabled = invalid;
  }
  function refresh() {
    $('draftHole').replaceChildren(...draft.holes.map((_, i) => new Option('Hole ' + (i + 1), i)));
    $('draftHole').value = index;
    $('draftPar').value = current().par;
    tool = 'route';
    draw();
  }
  cv.onpointerdown = (e) => {
    if (e.button !== 0) return;
    const rect = cv.getBoundingClientRect();
    const x = clamp(Math.round((360 * (e.clientX - rect.left)) / rect.width), 0, 360);
    const y = clamp(Math.round(600 * (1 - (e.clientY - rect.top) / rect.height)), 0, 600);
    const h = current();
    if (h.marks.length >= 40) return notify('Up to 40 marks per hole. Undo a mark to continue.');
    if (tool === 'route') {
      const next = route(h).concat([[x, y]]);
      if (yards(next) > 1600 || (next.length > 1 && dist(next.at(-2), next.at(-1)) < 2))
        return notify('Place the next point 2 or more yards away. Keep the hole under 1,600 yards.');
    }
    h.marks.push({ kind: tool, xy: [x, y] });
    save();
    draw();
  };
  for (const b of document.querySelectorAll('[data-brush]'))
    b.onclick = () => {
      tool = b.dataset.brush;
      draw();
    };
  $('draftUndo').onclick = () => {
    current().marks.pop();
    save();
    draw();
  };
  $('draftHole').onchange = (e) => {
    index = Number(e.target.value);
    refresh();
  };
  $('draftNew').onclick = () => {
    draft.holes.push(emptyHole());
    index = draft.holes.length - 1;
    save();
    refresh();
  };
  $('draftDrop').onclick = () => {
    if (!confirm('Remove hole ' + (index + 1) + ' from your design?')) return;
    draft.holes.splice(index, 1);
    if (!draft.holes.length) draft.holes.push(emptyHole());
    index = Math.min(index, draft.holes.length - 1);
    save();
    refresh();
  };
  $('draftName').oninput = (e) => {
    draft.name = e.target.value;
    save();
  };
  $('draftPar').onchange = (e) => {
    current().par = Number(e.target.value);
    save();
    draw();
  };
  function apply(fn) {
    try {
      fn(exportDraft(draft));
    } catch (e) {
      notify(e.message);
    }
  }
  $('draftTest').onclick = () => apply(practice);
  $('draftExport').onclick = () =>
    apply((raw) => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(raw, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = (raw.name.replace(/[^a-z0-9_-]+/gi, '-') || 'course') + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    });
  $('draftHome').onclick = home;
  return () => {
    screen('designer');
    $('draftName').value = draft.name;
    refresh();
  };
}
